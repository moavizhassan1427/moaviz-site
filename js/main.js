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

  // Contact form (Formspree)
  var form = document.getElementById('contact-form');
  if (form) {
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
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.className = 'status';
      status.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('bad response');
          form.reset();
          status.className = 'status ok';
          status.textContent = "Got it. We'll reply within one business day.";
        })
        .catch(function () { showError("Sorry, that didn't send."); })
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
