(function () {
  var THEME_KEY = 'weehs_theme';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var btn = $('[data-theme-toggle]');
    if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }

  function initTheme() {
    var saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'dark' ? 'dark' : 'light');
    var btn = $('[data-theme-toggle]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    });
  }

  function initNav() {
    var nav = $('.nav');
    var toggle = $('[data-nav-toggle]');
    function onScroll() {
      if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      $all('.nav-links a').forEach(function (link) {
        link.addEventListener('click', function () {
          nav.classList.remove('is-open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function initTabs(tabSel, panelSel, attr) {
    var tabs = $all(tabSel);
    if (!tabs.length) return;
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.getAttribute(attr);
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        $all(panelSel).forEach(function (panel) {
          panel.hidden = panel.getAttribute(attr) !== id;
        });
      });
    });
  }

  function initFeed() {
    var toggle = $('[data-feed-toggle]');
    var rows = $all('[data-feed-row]');
    if (!toggle) return;
    toggle.addEventListener('click', function () {
      var on = toggle.classList.toggle('is-on');
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      rows.forEach(function (row) {
        var openOnly = row.getAttribute('data-open') === 'true';
        row.hidden = on ? false : !openOnly;
      });
    });
  }

  function initTilt() {
    if (reduceMotion) return;
    $all('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'rotateY(' + (x * 10) + 'deg) rotateX(' + (-y * 8) + 'deg)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
    $all('[data-tilt-card]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'rotateY(' + (x * 12) + 'deg) rotateX(' + (-y * 10) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  function initYear() {
    $all('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function initEnquiry() {
    var form = $('[data-enquiry-form]');
    if (!form) return;
    var status = $('[data-form-status]', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        organisation: form.organisation.value.trim(),
        product: form.product.value,
        message: form.message.value.trim(),
        consent: form.consent.checked
      };
      if (!data.name || !data.email || !data.organisation || !data.product || !data.message || !data.consent) {
        status.textContent = 'Please complete the required fields and consent.';
        return;
      }
      var leads = [];
      try { leads = JSON.parse(localStorage.getItem('weehs_enquiry') || '[]'); } catch (err) { leads = []; }
      leads.push({ id: 'eq_' + Date.now(), at: new Date().toISOString(), data: data });
      localStorage.setItem('weehs_enquiry', JSON.stringify(leads));
      var subject = encodeURIComponent('WE EHS enquiry — ' + data.product);
      var body = encodeURIComponent(
        'Name: ' + data.name + '\nOrganisation: ' + data.organisation + '\nEmail: ' + data.email +
        '\nPhone: ' + data.phone + '\nPlatform: ' + data.product + '\n\n' + data.message
      );
      status.textContent = 'Opening your email client to send this enquiry to info@weehs.org.';
      window.location.href = 'mailto:info@weehs.org?subject=' + subject + '&body=' + body;
    });
  }

  initTheme();
  initNav();
  initTabs('[data-module-tab]', '[data-module-panel]', 'data-module');
  initTabs('[data-suite-tab]', '[data-suite-panel]', 'data-suite');
  initFeed();
  initTilt();
  initYear();
  initEnquiry();
})();
