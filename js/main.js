// Site behavior: mobile menu, header line on scroll, fade-in on scroll,
// contact form, "Open the chat" buttons, chatbot photo, footer year.
(function () {
  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var links = document.getElementById('links');
  if (btn && links) {
    var bar = document.querySelector('.nav');
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      if (bar) bar.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) links.querySelector('a').focus();
    };
    btn.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (links.classList.contains('open') && !btn.offsetWidth) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!links.classList.contains('open')) return;
      if (e.key === 'Escape') { setMenu(false); btn.focus(); return; }
      if (e.key !== 'Tab') return;
      var a = [btn].concat(Array.prototype.filter.call(links.querySelectorAll('a'), function (x) { return x.offsetWidth; }));
      var i = a.indexOf(document.activeElement), n = e.shiftKey ? i - 1 : i + 1;
      e.preventDefault(); a[(n + a.length) % a.length].focus();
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
    // Clear messages next to the field that needs fixing
    form.noValidate = true;
    var el = function (n) { return form.querySelector('[name="' + n + '"]'); };
    function say(input, text) {
      var id = input.id + '-err', p = document.getElementById(id);
      if (!p) { p = document.createElement('p'); p.id = id; p.className = 'ferr'; input.parentNode.appendChild(p); }
      p.textContent = text; input.classList.toggle('bad', !!text);
      if (text) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id); }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      return text ? input : null;
    }
    function check() {
      var mail = el('email').value.trim(), tel = el('phone').value.trim(), digits = tel.replace(/\D/g, '');
      var a = say(el('name'), el('name').value.trim() ? '' : 'Please add your name.');
      var b = say(el('email'), mail ? (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(mail) ? '' : 'This email looks wrong. Example: you@yourbusiness.com') : (tel ? '' : 'Add your email or your WhatsApp number, so I can reply.'));
      var c = say(el('phone'), tel && (digits.length < 7 || digits.length > 15) ? 'Please add the full number with the country code.' : '');
      return a || b || c;
    }
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) { say(e.target, ''); if (e.target.name === 'phone') say(el('email'), ''); } });

    // Coming from "Join the waitlist": say so, and save it as a waitlist request
    var waitlist = location.hash === '#call-agent';
    if (waitlist) {
      el('interest').value = 'AI Call Agent (waitlist)';
      var h = document.querySelector('.page-hero h1'), l = document.querySelector('.page-hero .lead');
      if (h) h.textContent = 'Join the call agent waitlist.';
      if (l) l.textContent = 'An AI that answers your business phone is coming soon. Leave your details and I’ll write to you when it is ready. No cost, no call.';
      var bt = form.querySelector('button[type="submit"]'); if (bt) bt.textContent = 'Join the waitlist';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setHidden('_t', String(loadedAt));
      setHidden('src', store.get('vm_src'));
      setHidden('landing', store.get('vm_landing'));
      setHidden('utm', store.get('vm_utm'));
      var bad = check(); if (bad) { bad.focus(); return; }
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true; submit.classList.add('sending');
      status.className = 'status';
      status.textContent = 'Sending…';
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
          status.className = 'status ok';
          status.textContent = waitlist ? "You’re on the list. I’ll write to you when the call agent is ready." : "Got it. I’ll start on your free demo and reply within one business day.";
          form.reset();
        })
        .catch(function (err) { showError((err && err.msg) || "Sorry, that didn't send."); })
        .finally(function () { submit.disabled = false; submit.classList.remove('sending'); });
    });
  }

  // Chatbot: show the Vellmarch logo instead of the builder's stock photo,
  // and make "Open the chat" buttons work once the chat button has loaded.
  (function () {
    var LOGO = '/assets/vellmarch-avatar-256.png';
    var STOCK = 'img[src$="/avatar-male.png"], img[src$="/avatar-female.png"]';
    var openers = document.querySelectorAll('[data-open-chat]');
    function sync() {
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
