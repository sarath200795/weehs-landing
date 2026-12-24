/* WE EHS platform operator console.
   Connects to the same Firebase project as suite.weehs.org (weehs-4eb28).
   Public web config only — never the landing-site project weehs-org-site. */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  getMultiFactorResolver,
  TotpMultiFactorGenerator
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  limit
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {
  getFunctions,
  httpsCallable
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-functions.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAsCsy3B6FdvekhRn85lDJ5ongL1AETrUw',
  authDomain: 'weehs-4eb28.firebaseapp.com',
  projectId: 'weehs-4eb28',
  storageBucket: 'weehs-4eb28.firebasestorage.app',
  messagingSenderId: '3108341395',
  appId: '1:3108341395:web:5261b0510248057c966f66'
};

const FUNCTIONS_REGION = 'asia-south1';
const REFUSED = 'That account cannot sign in here.';
const UNAUTHORIZED_DOMAIN =
  'This domain is not authorized for operator sign-in. Add weehs.org under Firebase Console → Authentication → Settings → Authorized domains on project weehs-4eb28, then try again.';
const BLOCKED_REFERRER =
  'Sign-in is blocked for this domain. On project weehs-4eb28, add https://weehs.org/* to the Firebase Web API key HTTP referrer restrictions in Google Cloud Console, and add weehs.org to Firebase Console → Authentication → Settings → Authorized domains.';
const RULES_HINT =
  'This save was refused. Deploy the updated OHSMS firestore.rules so moduleEntitlements can store plan, billingStatus, paymentRef, validUntil, and billingNotes, then try again.';

const MODULES = [
  { key: 'incidents', title: 'Incidents & Investigation', description: 'Report incidents and near-misses, run investigations, track CAPA.' },
  { key: 'hira', title: 'Hazard Identification & Risk Assessment', description: 'Hazard register with a likelihood × severity risk matrix and controls.' },
  { key: 'inspections', title: 'Inspections', description: 'Scheduled inspections and checklist walkthroughs with findings.' },
  { key: 'audit', title: 'Internal Audit', description: 'ISO 45001 audit plans, findings and corrective actions.' },
  { key: 'ptw', title: 'Permit to Work', description: 'Raise, approve and close work permits with QR verification.' },
  { key: 'loto', title: 'Lockout / Tagout (Energy Control)', description: 'Hazardous energy control procedures and lock/tag records.' },
  { key: 'equipment', title: 'Emergency Equipment Inventory', description: 'Fire extinguishers, AEDs, fire-alarm systems and signages.' },
  { key: 'drills', title: 'Mock Drills', description: 'Log fire drills and emergency scenarios with scored checklist reports.' },
  { key: 'committee', title: 'HSE Committee Meetings', description: 'Schedule committee meetings, capture minutes and track actions.' },
  { key: 'training', title: 'Training & Certifications', description: 'Courses, certifications and expiry alerts.' },
  { key: 'documents', title: 'Document Library & SDS', description: 'Versioned policies, SOPs, forms and Safety Data Sheets.' },
  { key: 'emergency', title: 'Emergency Response (FERP)', description: 'Site emergency repository, contacts, evacuation and rescue plans.' },
  { key: 'objectives', title: 'Objectives & Targets', description: 'OH&S KPI scorecard against target at org, region and site level.' },
  { key: 'weather', title: 'Site Weather Risk', description: 'Current conditions at every site read as occupational risk.' },
  { key: 'cctv', title: 'CCTV Inventory & Health', description: 'Cameras, DVRs and network devices as one health chain.' },
  { key: 'stakeholder', title: 'Customer Escalations & Legal Issues', description: 'Customer escalations and the legal matters they turn into.' },
  { key: 'actions', title: 'Central Action Tracker', description: 'Every CAPA and action item across modules.' }
];

const ADDONS = [
  { key: 'odin', title: 'ODIN — warehouse analytics', description: 'FLS audit scores and remediation tickets from a Metabase warehouse. Off unless switched on.' }
];

const STANDARD_KEYS = MODULES.map((m) => m.key);
const ALL_KEYS = STANDARD_KEYS.concat(ADDONS.map((a) => a.key));
const OPT_IN = new Set(['odin']);

const PRESETS = [
  { id: 'fire-marshal', label: 'Fire Marshal', plan: 'individual', keys: ['equipment', 'drills'] },
  { id: 'hecp', label: 'HECP LOTO', plan: 'individual', keys: ['loto'] },
  { id: 'permit-to-work', label: 'Online Permit to Work', plan: 'individual', keys: ['ptw'] },
  { id: 'iso-45001-auditor', label: 'ISO 45001 Auditor', plan: 'individual', keys: ['audit'] },
  { id: 'hira', label: 'HIRA', plan: 'individual', keys: ['hira'] },
  { id: 'ohs-suite', label: 'Full OHS Suite', plan: 'suite', keys: STANDARD_KEYS.slice() }
];

const BILLING_KEYS = ['plan', 'billingStatus', 'paymentRef', 'validUntil', 'billingNotes'];
const PLAN_VALUES = ['individual', 'suite', 'trial', 'custom'];
const STATUS_VALUES = ['active', 'pending_payment', 'trial', 'suspended', 'expired'];

const STATUS_LABEL = {
  active: 'Active',
  suspended: 'Suspended',
  pending: 'Pending approval',
  none: 'No members',
  inactive: 'Inactive'
};

const HOSTING_LABEL = {
  bring: 'Own database',
  'company-cloud': 'Company cloud',
  'weehs-operated': 'WE EHS operated'
};

const AUTH_LABEL = {
  oidc: 'Company OIDC',
  saml: 'Company SAML',
  supabase: 'Supabase Auth'
};

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app, FUNCTIONS_REGION);

const $ = (sel, ctx) => (ctx || document).querySelector(sel);
const $$ = (sel, ctx) => Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
const byId = (id) => document.getElementById(id);

const state = {
  user: null,
  adminUnsub: null,
  entsUnsub: null,
  orgs: [],
  ents: {},
  selected: '',
  draft: null,
  billingDraft: null,
  storedBilling: emptyBilling(),
  tab: 'modules',
  dirRows: null,
  dirError: '',
  resolver: null,
  busy: false
};

function emptyBilling() {
  return { plan: '', billingStatus: '', paymentRef: '', validUntil: '', billingNotes: '' };
}

function show(el, on) {
  if (el) el.hidden = !on;
}

function setText(el, text) {
  if (el) el.textContent = text || '';
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isPermissionDenied(err) {
  const code = err && (err.code || err.status);
  return code === 'permission-denied' || code === 'functions/permission-denied';
}

function loginMessage(err) {
  const code = err && err.code;
  if (code === 'auth/unauthorized-domain') return UNAUTHORIZED_DOMAIN;
  if (code === 'auth/permission-denied-on-the-service.' || code === 'auth/permission-denied-on-the-service') {
    return BLOCKED_REFERRER;
  }
  if (typeof code === 'string' && code.indexOf('requests-from-referer') !== -1) return BLOCKED_REFERRER;
  if (code === 'auth/too-many-requests') return 'Too many attempts. Wait a few minutes and try again.';
  if (code === 'auth/network-request-failed') return 'The network request failed. Check the connection and try again.';
  if (code === 'auth/invalid-verification-code' || code === 'auth/missing-code') return 'That authenticator code is not valid.';
  if (code === 'auth/code-expired' || code === 'auth/totp-challenge-timeout') return 'That authenticator code has expired. Sign in again.';
  return REFUSED;
}

function normalizeEntitlement(data) {
  const stored = data && typeof data.modules === 'object' && data.modules !== null ? data.modules : {};
  const map = {};
  ALL_KEYS.forEach((key) => {
    map[key] = OPT_IN.has(key) ? stored[key] === true : stored[key] !== false;
  });
  return map;
}

function billingFromRaw(raw) {
  const out = emptyBilling();
  if (!raw) return out;
  BILLING_KEYS.forEach((key) => {
    if (typeof raw[key] === 'string') out[key] = raw[key];
  });
  return out;
}

function billingEqual(a, b) {
  return BILLING_KEYS.every((key) => String(a[key] || '') === String(b[key] || ''));
}

function modulesEqual(a, b) {
  return ALL_KEYS.every((key) => Boolean(a && a[key]) === Boolean(b && b[key]));
}

function currentModules() {
  if (state.draft) return state.draft;
  const ent = state.ents[state.selected];
  return ent ? ent.map : normalizeEntitlement(null);
}

function currentBilling() {
  return state.billingDraft || state.storedBilling;
}

function isDirty() {
  if (!state.selected) return false;
  const storedMap = state.ents[state.selected] ? state.ents[state.selected].map : normalizeEntitlement(null);
  const modulesDirty = state.draft !== null && !modulesEqual(state.draft, storedMap);
  const billingDirty = state.billingDraft !== null && !billingEqual(state.billingDraft, state.storedBilling);
  return modulesDirty || billingDirty;
}

function formatWhen(value) {
  if (!value) return '—';
  try {
    const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString();
  } catch (e) {
    return '—';
  }
}

function setView(name) {
  show($('[data-boot]'), name === 'boot');
  show($('[data-login]'), name === 'login');
  show($('[data-app]'), name === 'app');
}

function showLoginError(message) {
  const el = $('[data-login-error]');
  setText(el, message);
  show(el, Boolean(message));
}

function showBanner(message) {
  const el = $('[data-banner]');
  setText(el, message);
  show(el, Boolean(message));
}

function stopAdminWatch() {
  if (state.adminUnsub) {
    state.adminUnsub();
    state.adminUnsub = null;
  }
}

function stopEntitlements() {
  if (state.entsUnsub) {
    state.entsUnsub();
    state.entsUnsub = null;
  }
}

async function refuseSession() {
  stopAdminWatch();
  stopEntitlements();
  state.user = null;
  try { await signOut(auth); } catch (e) { /* already signed out */ }
  setView('login');
  showLoginError(REFUSED);
}

async function admitUser(user) {
  if (!user) {
    stopAdminWatch();
    stopEntitlements();
    state.user = null;
    setView('login');
    return;
  }

  let granted = false;
  try {
    granted = (await getDoc(doc(db, 'platformAdmins', user.uid))).exists();
  } catch (e) {
    granted = false;
  }

  if (!granted) {
    await refuseSession();
    return;
  }

  state.user = user;
  setText($('[data-operator-email]'), user.email || '');
  setView('app');
  showLoginError('');
  watchAdmin(user.uid);
  await loadConsole();
}

function watchAdmin(uid) {
  stopAdminWatch();
  state.adminUnsub = onSnapshot(
    doc(db, 'platformAdmins', uid),
    (snap) => {
      if (!snap.exists()) refuseSession();
    },
    () => refuseSession()
  );
}

async function loadConsole() {
  showBanner('');
  await Promise.all([loadOrgIndex(), watchEntitlements()]);
  if (state.tab === 'orgs') await loadDirectory();
  if (state.tab === 'provisioning') await loadProvisioning();
}

async function loadOrgIndex() {
  const count = $('[data-org-count]');
  setText(count, 'Loading…');
  try {
    const snap = await getDocs(collection(db, 'orgIndex'));
    state.orgs = snap.docs
      .map((d) => {
        const data = d.data() || {};
        if (data.stack === 'own') return null;
        return { id: data.orgId, name: data.name };
      })
      .filter((o) => o && o.id && o.name)
      .sort((a, b) => a.name.localeCompare(b.name));
    renderOrgList();
  } catch (err) {
    state.orgs = [];
    renderOrgList();
    showBanner(isPermissionDenied(err)
      ? 'The organization list could not be read. The operator grant may have been removed.'
      : (err && err.message) || 'Could not load the organization list.');
  }
}

function watchEntitlements() {
  stopEntitlements();
  return new Promise((resolve) => {
    let settled = false;
    state.entsUnsub = onSnapshot(
      collection(db, 'moduleEntitlements'),
      (snap) => {
        const next = {};
        snap.forEach((d) => {
          next[d.id] = { exists: true, raw: d.data(), map: normalizeEntitlement(d.data()) };
        });
        state.ents = next;
        if (state.selected && state.draft === null && state.billingDraft === null) {
          adoptStored(state.selected);
        }
        renderOrgList();
        if (state.selected) renderEditor();
        if (!settled) { settled = true; resolve(); }
      },
      (err) => {
        showBanner(isPermissionDenied(err)
          ? 'Entitlements could not be read. The operator grant may have been removed.'
          : (err && err.message) || 'Could not load entitlements.');
        if (!settled) { settled = true; resolve(); }
      }
    );
  });
}

function adoptStored(orgId) {
  const ent = state.ents[orgId];
  state.storedBilling = billingFromRaw(ent && ent.raw);
  state.draft = null;
  state.billingDraft = null;
}

function renderOrgList() {
  const list = $('[data-org-list]');
  const filter = (($('[data-org-filter]') || {}).value || '').trim().toLowerCase();
  const rows = state.orgs.filter((o) => !filter || o.name.toLowerCase().includes(filter) || o.id.toLowerCase().includes(filter));
  setText($('[data-org-count]'), rows.length + ' organization' + (rows.length === 1 ? '' : 's'));
  if (!rows.length) {
    list.innerHTML = '<li class="platform-empty-row">' + (filter ? 'Nothing matches that search.' : 'No organization has registered yet.') + '</li>';
    return;
  }
  list.innerHTML = rows.map((o) => {
    const ent = state.ents[o.id];
    const map = ent ? ent.map : normalizeEntitlement(null);
    const off = ALL_KEYS.filter((key) => OPT_IN.has(key) ? map[key] !== true : map[key] === false).length;
    const summary = off === 0
      ? (ent ? 'All modules on' : 'All modules on (default)')
      : off + ' of ' + ALL_KEYS.length + ' off';
    return '<li><button type="button" class="platform-org-btn' + (o.id === state.selected ? ' is-active' : '') + '" data-select-org="' + escapeHtml(o.id) + '">' +
      '<strong>' + escapeHtml(o.name) + '</strong><span>' + escapeHtml(summary) + '</span></button></li>';
  }).join('');
}

function selectOrg(orgId) {
  state.selected = orgId;
  adoptStored(orgId);
  renderOrgList();
  renderEditor();
  setTab('modules');
}

function renderEditor() {
  const empty = $('[data-editor-empty]');
  const body = $('[data-editor-body]');
  if (!state.selected) {
    show(empty, true);
    show(body, false);
    return;
  }
  show(empty, false);
  show(body, true);

  const org = state.orgs.find((o) => o.id === state.selected);
  const ent = state.ents[state.selected];
  const map = currentModules();
  const billing = currentBilling();
  const enabled = STANDARD_KEYS.filter((key) => map[key] !== false).length;
  setText($('[data-selected-name]'), (org && org.name) || state.selected);
  setText(
    $('[data-selected-meta]'),
    enabled + ' of ' + STANDARD_KEYS.length + ' modules enabled' +
      (ent && ent.raw && ent.raw.updatedByEmail ? ' · last set by ' + ent.raw.updatedByEmail : '') +
      (ent ? '' : ' · default record')
  );

  const presets = $('[data-presets]');
  presets.innerHTML = PRESETS.map((p) =>
    '<button class="btn btn-outline" type="button" data-preset="' + p.id + '">' + escapeHtml(p.label) + '</button>'
  ).join('');

  BILLING_KEYS.forEach((key) => {
    const input = $('[data-bill="' + key + '"]');
    if (input && document.activeElement !== input && input.value !== (billing[key] || '')) {
      input.value = billing[key] || '';
    }
  });

  renderModuleList($('[data-module-list]'), MODULES, map, false);
  renderModuleList($('[data-addon-list]'), ADDONS, map, true);

  const dirty = isDirty();
  show($('[data-unsaved]'), dirty);
  show($('[data-discard]'), dirty);
  const save = $('[data-save]');
  save.disabled = !dirty || state.busy;
  save.textContent = dirty ? 'Save changes' : 'Saved';
  $('[data-restore]').disabled = state.busy || !ent;
}

function renderModuleList(list, items, map, addon) {
  const stored = state.ents[state.selected] ? state.ents[state.selected].map : normalizeEntitlement(null);
  list.innerHTML = items.map((item) => {
    const on = addon ? map[item.key] === true : map[item.key] !== false;
    const was = addon ? stored[item.key] === true : stored[item.key] !== false;
    const changed = state.draft !== null && on !== was;
    return '<li class="platform-module' + (changed ? ' is-changed' : '') + '">' +
      '<div><strong>' + escapeHtml(item.title) + (changed ? '<span class="changed-tag">changed</span>' : '') + '</strong>' +
      '<p>' + escapeHtml(item.description) + '</p></div>' +
      '<button type="button" class="platform-switch" role="switch" aria-checked="' + on + '" aria-label="' + escapeHtml(item.title) + '" data-toggle="' + item.key + '"><span></span></button>' +
      '</li>';
  }).join('');
}

function setModule(key, on) {
  const next = Object.assign({}, currentModules());
  next[key] = on;
  state.draft = next;
  renderEditor();
}

function setAllModules(on) {
  const next = Object.assign({}, currentModules());
  STANDARD_KEYS.forEach((key) => { next[key] = on; });
  state.draft = next;
  renderEditor();
}

function applyPreset(id) {
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) return;
  const next = {};
  STANDARD_KEYS.forEach((key) => { next[key] = preset.keys.indexOf(key) !== -1; });
  next.odin = currentModules().odin === true;
  state.draft = next;
  const billing = Object.assign({}, currentBilling());
  billing.plan = preset.plan;
  state.billingDraft = billing;
  renderEditor();
}

function readBillingFromForm() {
  const next = emptyBilling();
  BILLING_KEYS.forEach((key) => {
    const input = $('[data-bill="' + key + '"]');
    next[key] = input ? String(input.value || '').trim() : '';
  });
  if (next.paymentRef.length > 120) next.paymentRef = next.paymentRef.slice(0, 120);
  if (next.billingNotes.length > 500) next.billingNotes = next.billingNotes.slice(0, 500);
  if (next.plan && PLAN_VALUES.indexOf(next.plan) === -1) next.plan = '';
  if (next.billingStatus && STATUS_VALUES.indexOf(next.billingStatus) === -1) next.billingStatus = '';
  if (next.validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(next.validUntil)) next.validUntil = '';
  return next;
}

function billingPayload(billing, previousRaw) {
  const payload = {};
  BILLING_KEYS.forEach((key) => {
    const value = billing[key] || '';
    const had = previousRaw && typeof previousRaw[key] === 'string' && previousRaw[key];
    if (value) payload[key] = value;
    else if (had) payload[key] = '';
  });
  return payload;
}

async function saveSelected() {
  if (!state.selected || !state.user) return;
  const errEl = $('[data-save-error]');
  show(errEl, false);
  state.busy = true;
  renderEditor();
  const map = currentModules();
  const billing = currentBilling();
  const previous = state.ents[state.selected] && state.ents[state.selected].raw;
  const modules = {};
  ALL_KEYS.forEach((key) => {
    modules[key] = OPT_IN.has(key) ? map[key] === true : map[key] !== false;
  });
  const payload = Object.assign({
    modules: modules,
    updatedAt: serverTimestamp(),
    updatedBy: state.user.uid,
    updatedByEmail: state.user.email || ''
  }, billingPayload(billing, previous));

  try {
    await setDoc(doc(db, 'moduleEntitlements', state.selected), payload);
    state.draft = null;
    state.billingDraft = null;
    showBanner('Saved.');
  } catch (err) {
    const billingTouched = BILLING_KEYS.some((key) => payload[key] != null);
    const message = isPermissionDenied(err) && billingTouched
      ? RULES_HINT
      : ((err && err.message) || 'Could not save.');
    setText(errEl, message);
    show(errEl, true);
  } finally {
    state.busy = false;
    renderEditor();
  }
}

async function restoreSelected() {
  if (!state.selected) return;
  const errEl = $('[data-save-error]');
  show(errEl, false);
  state.busy = true;
  renderEditor();
  try {
    await deleteDoc(doc(db, 'moduleEntitlements', state.selected));
    state.draft = null;
    state.billingDraft = null;
    state.storedBilling = emptyBilling();
    showBanner('Restored to the full product.');
  } catch (err) {
    setText(errEl, (err && err.message) || 'Could not restore the default.');
    show(errEl, true);
  } finally {
    state.busy = false;
    renderEditor();
  }
}

function setTab(tab) {
  state.tab = tab;
  $$('[data-tab]').forEach((btn) => {
    const on = btn.getAttribute('data-tab') === tab;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('[data-panel]').forEach((panel) => {
    panel.hidden = panel.getAttribute('data-panel') !== tab;
  });
  if (tab === 'orgs' && state.dirRows === null) loadDirectory();
  if (tab === 'provisioning') loadProvisioning();
}

async function loadDirectory() {
  const errorEl = $('[data-dir-error]');
  show(errorEl, false);
  setText($('[data-dir-count]'), 'Loading organizations…');
  $('[data-dir-list]').innerHTML = '';
  try {
    const fn = httpsCallable(functions, 'listPlatformOrganizations');
    const res = await fn();
    const data = res && res.data ? res.data : {};
    state.dirRows = Array.isArray(data.rows) ? data.rows : [];
    state.dirError = '';
    renderDirectory();
  } catch (err) {
    state.dirRows = [];
    const message = isPermissionDenied(err)
      ? 'The directory could not be read. The operator grant may have been removed.'
      : ((err && err.message) || 'Could not load organizations.');
    setText(errorEl, message);
    show(errorEl, true);
    setText($('[data-dir-count]'), '');
  }
}

function renderDirectory() {
  const nameQ = (($('[data-dir-name]') || {}).value || '').trim().toLowerCase();
  const emailQ = (($('[data-dir-email]') || {}).value || '').trim().toLowerCase();
  const rows = (state.dirRows || []).filter((row) => {
    const name = String(row.name || '').toLowerCase();
    const id = String(row.id || '').toLowerCase();
    const emails = (row.admins || []).map((a) => String(a.email || '').toLowerCase()).join(' ');
    if (nameQ && name.indexOf(nameQ) === -1 && id.indexOf(nameQ) === -1) return false;
    if (emailQ && emails.indexOf(emailQ) === -1) return false;
    return true;
  });
  const total = (state.dirRows || []).length;
  setText($('[data-dir-count]'), rows.length === total
    ? total + ' organization' + (total === 1 ? '' : 's')
    : rows.length + ' of ' + total + ' organizations');

  if (!rows.length) {
    $('[data-dir-list]').innerHTML = '<div class="card platform-empty-row">' +
      (total ? 'Nothing matches that search.' : 'No organization has registered yet.') + '</div>';
    return;
  }

  $('[data-dir-list]').innerHTML = rows.map((row) => {
    const status = row.status || 'inactive';
    const admins = row.admins || [];
    const adminHtml = admins.length
      ? '<ul class="platform-admins">' + admins.map((admin) =>
          '<li><strong>' + escapeHtml(admin.name || '—') + '</strong> · ' +
          (admin.email ? '<a href="mailto:' + escapeHtml(admin.email) + '">' + escapeHtml(admin.email) + '</a>' : '—') +
          '</li>'
        ).join('') + '</ul>'
      : '<p class="muted">No admin on file</p>';
    const counts = row.counts || {};
    return '<article class="card platform-org-card">' +
      '<div class="platform-org-card-head"><div><h2>' + escapeHtml(row.name || 'Unnamed organization') + '</h2>' +
      '<p class="platform-org-id">' + escapeHtml(row.id || '') + '</p></div>' +
      '<span class="platform-status is-' + escapeHtml(status) + '">' + escapeHtml(STATUS_LABEL[status] || status) + '</span></div>' +
      '<dl class="platform-meta">' +
      '<div><dt>Created</dt><dd>' + escapeHtml(formatWhen(row.createdAt)) + '</dd></div>' +
      '<div><dt>Last activity</dt><dd>' + escapeHtml(formatWhen(row.lastActivityAt)) + '</dd></div>' +
      '<div><dt>Users</dt><dd>' + escapeHtml(counts.users == null ? '—' : counts.users) + '</dd></div>' +
      '</dl>' + adminHtml +
      '<button class="btn btn-primary" type="button" data-jump-org="' + escapeHtml(row.id || '') + '">Open module access</button>' +
      '</article>';
  }).join('');
}

async function loadProvisioning() {
  const errorEl = $('[data-prov-error]');
  const box = $('[data-prov-list]');
  show(errorEl, false);
  box.innerHTML = '<p class="platform-empty-row">Loading requests…</p>';
  try {
    const snap = await getDocs(query(
      collection(db, 'provisioningRequests'),
      orderBy('createdAt', 'desc'),
      limit(100)
    ));
    const rows = snap.docs.map((d) => Object.assign({ id: d.id }, d.data() || {}))
      .filter((row) => {
        const status = String(row.status || '').toLowerCase();
        return !status || status === 'requested' || status === 'submitted' || status === 'pending' || status === 'live';
      });
    if (!rows.length) {
      box.innerHTML = '<p class="platform-empty-row">No own-database requests.</p>';
      return;
    }
    box.innerHTML = '<table class="platform-table"><thead><tr>' +
      '<th>Organization</th><th>Contact</th><th>Hosting</th><th>Engine</th><th>Sign-in</th><th>Status</th><th>Filed</th>' +
      '</tr></thead><tbody>' + rows.map((row) =>
        '<tr><th scope="row">' + escapeHtml(row.orgName || '—') +
        '<div class="platform-org-id">' + escapeHtml(row.id) + '</div></th>' +
        '<td>' + escapeHtml(row.contactEmail || '—') + '</td>' +
        '<td>' + escapeHtml(HOSTING_LABEL[row.mode] || row.mode || '—') + '</td>' +
        '<td>' + escapeHtml(row.engine || '—') + '</td>' +
        '<td>' + escapeHtml(AUTH_LABEL[row.authMethod] || row.authMethod || '—') + '</td>' +
        '<td><span class="platform-status' + (row.status === 'live' ? ' is-active' : ' is-pending') + '">' + escapeHtml(row.status || 'requested') + '</span></td>' +
        '<td>' + escapeHtml(formatWhen(row.createdAt)) + '</td></tr>'
      ).join('') + '</tbody></table>';
  } catch (err) {
    box.innerHTML = '';
    setText(errorEl, isPermissionDenied(err)
      ? 'Provisioning requests are readable by a platform operator.'
      : ((err && err.message) || 'Could not load provisioning requests.'));
    show(errorEl, true);
  }
}

async function completeMfa(code) {
  const resolver = state.resolver;
  if (!resolver) throw new Error(REFUSED);
  const hint = (resolver.hints || []).find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID);
  if (!hint) throw new Error('This account uses a second factor this console cannot answer.');
  const assertion = TotpMultiFactorGenerator.assertionForSignIn(hint.uid, String(code || '').replace(/\s/g, ''));
  return resolver.resolveSignIn(assertion);
}

function showMfa(on) {
  show($('[data-login-form]'), !on);
  show($('[data-mfa-form]'), on);
}

async function handleLogin(email, password) {
  showLoginError('');
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await admitUser(cred.user);
  } catch (err) {
    if (err && err.code === 'auth/multi-factor-auth-required') {
      state.resolver = getMultiFactorResolver(auth, err);
      showMfa(true);
      const code = byId('op-code');
      if (code) { code.value = ''; code.focus(); }
      return;
    }
    showLoginError(loginMessage(err));
  }
}

function bind() {
  $('[data-login-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = byId('op-email').value.trim();
    const password = byId('op-password').value;
    handleLogin(email, password);
  });

  $('[data-mfa-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoginError('');
    try {
      const cred = await completeMfa(byId('op-code').value);
      state.resolver = null;
      showMfa(false);
      await admitUser(cred.user);
    } catch (err) {
      showLoginError(loginMessage(err));
    }
  });

  $('[data-mfa-cancel]').addEventListener('click', () => {
    state.resolver = null;
    showMfa(false);
    showLoginError('');
  });

  $('[data-sign-out]').addEventListener('click', async () => {
    stopAdminWatch();
    stopEntitlements();
    await signOut(auth);
  });

  $$('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.getAttribute('data-tab')));
  });

  $('[data-org-filter]').addEventListener('input', renderOrgList);
  $('[data-org-list]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-select-org]');
    if (btn) selectOrg(btn.getAttribute('data-select-org'));
  });

  $('[data-editor]').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const key = toggle.getAttribute('data-toggle');
      const on = toggle.getAttribute('aria-checked') === 'true';
      setModule(key, !on);
      return;
    }
    const preset = e.target.closest('[data-preset]');
    if (preset) applyPreset(preset.getAttribute('data-preset'));
  });

  $('[data-enable-all]').addEventListener('click', () => setAllModules(true));
  $('[data-disable-all]').addEventListener('click', () => setAllModules(false));
  $('[data-discard]').addEventListener('click', () => {
    adoptStored(state.selected);
    renderEditor();
  });
  $('[data-save]').addEventListener('click', saveSelected);
  $('[data-restore]').addEventListener('click', restoreSelected);

  $$('[data-bill]').forEach((input) => {
    input.addEventListener('input', () => {
      state.billingDraft = readBillingFromForm();
      renderEditor();
    });
    input.addEventListener('change', () => {
      state.billingDraft = readBillingFromForm();
      renderEditor();
    });
  });

  $('[data-orgs-reload]').addEventListener('click', () => {
    state.dirRows = null;
    loadDirectory();
  });
  $('[data-dir-name]').addEventListener('input', renderDirectory);
  $('[data-dir-email]').addEventListener('input', renderDirectory);
  $('[data-dir-list]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-jump-org]');
    if (btn) selectOrg(btn.getAttribute('data-jump-org'));
  });
  $('[data-prov-reload]').addEventListener('click', loadProvisioning);
}

bind();
setView('boot');
onAuthStateChanged(auth, (user) => {
  admitUser(user);
});
