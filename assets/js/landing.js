(function () {
  var SLIDE_MS = 8000;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var slides = Array.prototype.slice.call(document.querySelectorAll('[data-slide]'));
  var rails = Array.prototype.slice.call(document.querySelectorAll('[data-rail]'));
  var index = 0;
  var paused = false;
  var timer = null;
  var touchX = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function setSlide(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach(function (slide, i) {
      slide.classList.toggle('is-active', i === index);
    });
    rails.forEach(function (rail, i) {
      rail.classList.toggle('is-active', i === index);
      rail.classList.toggle('is-done', i < index);
      rail.classList.toggle('is-paused', paused);
      var fill = $('.rail-fill', rail);
      if (fill) {
        fill.style.animation = 'none';
        void fill.offsetWidth;
        fill.style.animation = '';
      }
    });
    var ghost = $('[data-ghost]');
    if (ghost) ghost.textContent = String(index + 1).padStart(2, '0');
    restart();
  }

  function restart() {
    clearTimeout(timer);
    if (paused || reduceMotion || slides.length < 2) return;
    timer = setTimeout(function () { setSlide(index + 1); }, SLIDE_MS);
  }

  function initSlider() {
    if (!slides.length) return;
    $all('[data-rail]').forEach(function (rail, i) {
      rail.addEventListener('click', function () { setSlide(i); });
    });
    var prev = $('[data-prev]');
    var next = $('[data-next]');
    var pause = $('[data-pause]');
    if (prev) prev.addEventListener('click', function () { setSlide(index - 1); });
    if (next) next.addEventListener('click', function () { setSlide(index + 1); });
    if (pause) pause.addEventListener('click', function () {
      paused = !paused;
      pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pause.textContent = paused ? '▶' : '❚❚';
      rails.forEach(function (rail) { rail.classList.toggle('is-paused', paused); });
      restart();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') setSlide(index + 1);
      if (e.key === 'ArrowLeft') setSlide(index - 1);
    });
    var hero = $('.hero');
    if (hero) {
      hero.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
      hero.addEventListener('touchend', function (e) {
        if (touchX == null) return;
        var dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) setSlide(index + (dx < 0 ? 1 : -1));
        touchX = null;
      }, { passive: true });
    }
    setSlide(0);
  }

  function initMenu() {
    var overlay = $('[data-menu]');
    var openBtn = $('[data-menu-open]');
    var closeBtn = $('[data-menu-close]');
    if (!overlay || !openBtn) return;
    function setOpen(on) {
      overlay.classList.toggle('is-open', on);
      overlay.hidden = !on;
      openBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      document.body.style.overflow = on ? 'hidden' : '';
    }
    openBtn.addEventListener('click', function () { setOpen(true); });
    if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
    $all('a', overlay).forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  var CATALOG = {
    'fire-marshal': [
      { src: 'assets/screens/fire-marshal-dashboard.png', caption: 'Fire Marshal — fleet dashboard' },
      { src: 'assets/screens/fire-marshal-add.png', caption: 'Fire Marshal — register an extinguisher' },
      { src: 'assets/screens/fire-marshal-qr.png', caption: 'Fire Marshal — print QR asset tags' }
    ],
    'hecp': [
      { src: 'assets/screens/hecp-dashboard.png', caption: 'HECP LOTO — operations overview' },
      { src: 'assets/screens/hecp-inventory.png', caption: 'HECP LOTO — procedure inventory' },
      { src: 'assets/screens/hecp-procedure.png', caption: 'HECP LOTO — posted lockout procedure' },
      { src: 'assets/screens/hecp-tags.png', caption: 'HECP LOTO — printed energy tags' }
    ],
    'permit-to-work': [
      { src: 'assets/screens/permits-dashboard.png', caption: 'Permit to Work — permit overview' },
      { src: 'assets/screens/permits-detail.png', caption: 'Permit to Work — permit with scan QR' },
      { src: 'assets/screens/permits-list.png', caption: 'Permit to Work — all permits' }
    ],
    'iso-45001-auditor': [
      { src: 'assets/screens/audit-hub.png', caption: 'ISO 45001 Auditor — audit hub' },
      { src: 'assets/screens/audit-workplace.png', caption: 'ISO 45001 Auditor — audit report details' },
      { src: 'assets/screens/audit-capa.png', caption: 'ISO 45001 Auditor — CAPA tracker' }
    ],
    'hira': [
      { src: 'assets/screens/hira-dashboard.png', caption: 'HIRA — Dashboard' },
      { src: 'assets/screens/hira-assessment.png', caption: 'HIRA — Risk Assessment' },
      { src: 'assets/screens/hira-action-tracker.png', caption: 'HIRA — Action Tracker' },
      { src: 'assets/screens/hira-pdf-export.png', caption: 'HIRA — PDF Export' }
    ],
    'ohs-suite': [
      { src: 'assets/screens/fire-marshal-dashboard.png', caption: 'OHS Suite — Fire Marshal module' },
      { src: 'assets/screens/hecp-dashboard.png', caption: 'OHS Suite — HECP LOTO module' },
      { src: 'assets/screens/permits-dashboard.png', caption: 'OHS Suite — Permit to Work module' },
      { src: 'assets/screens/audit-hub.png', caption: 'OHS Suite — ISO 45001 Auditor module' }
    ]
  };

  function renderProduct(id) {
    var shots = CATALOG[id] || [];
    var list = $('[data-thumbs]');
    var img = $('[data-shot]');
    var caption = $('[data-shot-caption]');
    var note = $('[data-shot-note]');
    if (!list || !img) return;
    list.innerHTML = shots.map(function (shot, i) {
      return '<button class="thumb' + (i === 0 ? ' is-active' : '') + '" type="button" data-thumb="' + i + '">' +
        '<img src="' + shot.src + '" alt="">' +
        '<span>' + shot.caption + '</span></button>';
    }).join('');
    function show(i) {
      var shot = shots[i];
      img.src = shot.src;
      img.alt = shot.caption;
      if (caption) caption.textContent = shot.caption;
      $all('[data-thumb]').forEach(function (btn, n) { btn.classList.toggle('is-active', n === i); });
    }
    $all('[data-thumb]').forEach(function (btn) {
      btn.addEventListener('click', function () { show(Number(btn.getAttribute('data-thumb'))); });
    });
    if (note) {
      note.textContent = id === 'ohs-suite'
        ? 'Complete OHS Suite unifies the live module screens under one organisation and site hierarchy.'
        : '';
    }
    if (shots[0]) show(0);
  }

  function initShowcase() {
    var tabs = $all('[data-product-tab]');
    if (!tabs.length) return;
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
        renderProduct(tab.getAttribute('data-product-tab'));
      });
    });
    renderProduct(tabs[0].getAttribute('data-product-tab'));
  }

  function initLightbox() {
    var box = $('[data-lightbox]');
    var img = $('[data-lightbox-img]');
    if (!box || !img) return;
    function open(src, alt) {
      img.src = src;
      img.alt = alt || '';
      box.classList.add('is-open');
      box.hidden = false;
    }
    function close() {
      box.classList.remove('is-open');
      box.hidden = true;
    }
    document.addEventListener('click', function (e) {
      var target = e.target.closest('[data-zoom], .browser img, .float-shot img, .mosaic img, .suite-grid img, [data-shot]');
      if (target && target.tagName === 'IMG') open(target.src, target.alt);
    });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('[data-lightbox-close]')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  }

  function initChapter() {
    var links = $all('.chapter a');
    if (!links.length) return;
    var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
    window.addEventListener('scroll', function () {
      var current = ids[0];
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) current = id;
      });
      links.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
      });
    }, { passive: true });
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || '').trim());
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function initEnquiry() {
    var form = $('[data-enquiry-form]');
    if (!form) return;
    var status = $('[data-form-status]', form);
    var confirmBox = $('[data-enquiry-confirm]', form);
    var submitBtn = $('[data-enquiry-submit]', form);
    var submitHtml = submitBtn ? submitBtn.innerHTML : '';
    var sending = false;
    var ENDPOINT = 'https://formsubmit.co/ajax/info@weehs.org';
    var PHONE = '+91 77939 66625';

    function setStatus(message, kind) {
      if (!status) return;
      status.textContent = message || '';
      status.className = 'form-status' + (kind ? ' is-' + kind : '');
    }

    function setSending(on) {
      sending = on;
      if (!submitBtn) return;
      submitBtn.disabled = on;
      submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
      submitBtn.innerHTML = on ? 'Sending…' : submitHtml;
    }

    function showConfirm(data) {
      if (!confirmBox) return;
      confirmBox.hidden = false;
      confirmBox.innerHTML =
        '<p class="enquiry-confirm-kicker">Enquiry sent</p>' +
        '<h4>WE EHS has your details</h4>' +
        '<dl>' +
          '<div><dt>Name</dt><dd>' + escapeHtml(data.name) + '</dd></div>' +
          '<div><dt>Work email</dt><dd>' + escapeHtml(data.email) + '</dd></div>' +
          '<div><dt>Phone number</dt><dd>' + escapeHtml(data.phone || 'Not provided') + '</dd></div>' +
          '<div><dt>Company / Site</dt><dd>' + escapeHtml(data.organisation) + '</dd></div>' +
          '<div><dt>Platform of interest</dt><dd>' + escapeHtml(data.product) + '</dd></div>' +
          '<div><dt>Message / Requirements</dt><dd>' + escapeHtml(data.message) + '</dd></div>' +
        '</dl>' +
        '<p>We will reply to ' + escapeHtml(data.email) + '. If you need a faster response, call <a href="tel:+917793966625">' + PHONE + '</a>.</p>';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;

      var honeyField = form.elements.namedItem('_honey');
      var honey = honeyField ? String(honeyField.value || '') : '';
      var data = {
        name: form.elements.namedItem('name').value.trim(),
        email: form.elements.namedItem('email').value.trim(),
        phone: form.elements.namedItem('phone').value.trim(),
        organisation: form.elements.namedItem('organisation').value.trim(),
        product: form.elements.namedItem('product').value,
        message: form.elements.namedItem('message').value.trim(),
        consent: form.elements.namedItem('consent').checked
      };

      if (confirmBox) {
        confirmBox.hidden = true;
        confirmBox.innerHTML = '';
      }

      if (!data.name || !data.email || !data.organisation || !data.product || !data.message || !data.consent) {
        setStatus('Please complete the required fields and consent.', 'error');
        return;
      }
      if (!isEmail(data.email)) {
        setStatus('Enter a valid work email address.', 'error');
        return;
      }

      var leads = [];
      try { leads = JSON.parse(localStorage.getItem('weehs_enquiry') || '[]'); } catch (err) { leads = []; }
      leads.push({ id: 'eq_' + Date.now(), at: new Date().toISOString(), data: data });
      localStorage.setItem('weehs_enquiry', JSON.stringify(leads));

      var payload = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        organisation: data.organisation,
        product: data.product,
        message: data.message,
        _subject: 'New WE EHS Enquiry — ' + data.product + ' (' + data.name + ')',
        _replyto: data.email,
        _template: 'table',
        _captcha: 'false',
        _honey: honey
      };

      setSending(true);
      setStatus('Sending your enquiry to WE EHS…', 'pending');

      fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('Enquiry request failed');
        form.reset();
        setStatus('', '');
        showConfirm(data);
        if (confirmBox && confirmBox.scrollIntoView) {
          confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }).catch(function () {
        setStatus('We could not send this enquiry. Please retry, or call ' + PHONE + '.', 'error');
      }).then(function () {
        setSending(false);
      });
    });
  }

  function initYear() {
    $all('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  initSlider();
  initMenu();
  initShowcase();
  initLightbox();
  initChapter();
  initEnquiry();
  initYear();
})();
