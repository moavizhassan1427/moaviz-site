// Site behavior: mobile menu, header line on scroll, fade-in on scroll,
// contact form, "Open the chat" buttons, chatbot photo, footer year.
(function () {
  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var links = document.getElementById('links');
  if (btn && links) {
    btn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Thin line under the header once you scroll
  var nav = document.querySelector('.nav');
  var onScroll = function () { if (nav) nav.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Fade sections in as they come into view
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Remember where this visit started (other site, ad campaign, first page),
  // only for this browser tab, so a lead shows where it came from.
  var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  if (!store.get('vm_landing')) {
    var ref = document.referrer && document.referrer.indexOf(location.host) === -1 ? document.referrer : '';
    var utm = new URLSearchParams(location.search).get('utm_source') || '';
    store.set('vm_landing', location.pathname);
    store.set('vm_src', ref);
    store.set('vm_utm', utm);
  }

  // Contact form: sent to our own server (spam checks + dashboard + email)
  var form = document.getElementById('contact-form');
  if (form) {
    var loadedAt = Date.now();
    var setHidden = function (n, v) { var i = form.querySelector('input[name="' + n + '"]'); if (i) i.value = v || ''; };
    var status = document.getElementById('form-status');
    var fallback = form.getAttribute('data-fallback-email');
    var showError = function (text) {
      status.className = 'status err';
      status.textContent = text + ' Please email ';
      var a = document.createElement('a');
      a.href = 'mailto:' + fallback; a.textContent = fallback;
      status.appendChild(a);
      status.appendChild(document.createTextNode(' instead.'));
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setHidden('_t', String(loadedAt));
      setHidden('src', store.get('vm_src'));
      setHidden('landing', store.get('vm_landing'));
      setHidden('utm', store.get('vm_utm'));
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.className = 'status';
      status.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            if (!res.ok || !data.ok) { var err = new Error('bad'); err.msg = data.error; throw err; }
            if (data.notify && window.whop) {
              try { whop.track('lead', { event_id: 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8), email: String(new FormData(form).get('email') || '') }); } catch (e) {}
            }
            if (data.notify) {
              // Email copy of the lead (the lead is already saved in the dashboard).
              var mail = new FormData(form);
              ['_t', 'src', 'landing', 'utm', '_gotcha'].forEach(function (k) { mail.delete(k); });
              mail.append('_subject', 'New lead: ' + (mail.get('business') || '') + ' (' + (mail.get('name') || '') + ')');
              mail.append('came_from', store.get('vm_src') || store.get('vm_utm') || 'Direct');
              mail.append('dashboard', 'https://vellmarch.com/admin');
              return fetch('https://formspree.io/f/xljnrnld', { method: 'POST', body: mail, headers: { 'Accept': 'application/json' } })
                .catch(function () {});
            }
          });
        })
        .then(function () {
          form.reset();
          status.className = 'status ok';
          status.textContent = "Got it. We'll reply within one business day.";
        })
        .catch(function (err) { showError((err && err.msg) || "Sorry, that didn't send."); })
        .finally(function () { submit.disabled = false; });
    });
  }

  // Chatbot: show the Vellmarch logo instead of the builder's stock photo,
  // and make "Open the chat" buttons work once the chat button has loaded.
  (function () {
    var LOGO = '/assets/vellmarch-avatar-256.png';
    var STOCK = 'img[src$="/avatar-male.png"], img[src$="/avatar-female.png"]';
    var openers = document.querySelectorAll('[data-open-chat]');
    function sync() {
      document.querySelectorAll(STOCK).forEach(function (img) { img.removeAttribute('srcset'); img.src = LOGO; });
      if (document.getElementById('cwb')) openers.forEach(function (o) { o.hidden = false; });
    }
    openers.forEach(function (o) {
      o.addEventListener('click', function () {
        var launcher = document.getElementById('cwb');
        var panel = document.getElementById('cwp');
        if (!launcher) return;
        if (!(panel && panel.classList.contains('open'))) launcher.click();
        var input = panel && panel.querySelector('textarea, input[type="text"]');
        if (input) setTimeout(function () { input.focus(); }, 150);
      });
    });
    sync();
    if ('MutationObserver' in window) {
      new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    }
  })();

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

// Visit stats: tells our own dashboard the page really loaded, how long it stayed
// open and how far it was scrolled. No cookies, nothing sent anywhere else.
(function () {
  if (!navigator.sendBeacon || location.pathname.indexOf('/admin') === 0) return;
  var start = Date.now(), hidden = 0, hiddenAt = 0, maxScroll = 0;
  function scrolled() {
    var h = document.documentElement;
    var p = Math.round((window.scrollY + window.innerHeight) / Math.max(h.scrollHeight, 1) * 100);
    if (p > maxScroll) maxScroll = Math.min(p, 100);
  }
  function send() {
    var open = Date.now() - start - hidden - (hiddenAt ? Date.now() - hiddenAt : 0);
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var data = { p: location.pathname, s: Math.round(open / 1000), d: maxScroll, w: screen.width + 'x' + screen.height,
      z: tz, l: navigator.language || '', wd: navigator.webdriver ? 1 : 0 };
    navigator.sendBeacon('/api/v', new Blob([JSON.stringify(data)], { type: 'text/plain' }));
  }
  window.addEventListener('scroll', scrolled, { passive: true });
  scrolled();
  setTimeout(send, 2500);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); send(); }
    else if (hiddenAt) { hidden += Date.now() - hiddenAt; hiddenAt = 0; }
  });
})();

// Preselect "AI Call Agent (waitlist)" when coming from the waitlist button
(function () {
  if (location.hash !== '#call-agent') return;
  var s = document.getElementById('interest');
  if (s) { s.value = 'AI Call Agent (waitlist)'; }
})();
