// Site behavior: mobile menu, dark mode, accessibility options, contact form.
// You should not need to edit this file to change text or prices.

(function () {
  var root = document.documentElement;

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  // ---------- Mobile menu ----------
  var sidebar = document.getElementById('sidebar');
  var menuBtn = document.querySelector('.menu-btn');
  var scrim = null;

  function closeMenu() {
    sidebar.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (scrim) { scrim.remove(); scrim = null; }
  }
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function () {
      if (sidebar.classList.contains('open')) { closeMenu(); return; }
      sidebar.classList.add('open');
      menuBtn.setAttribute('aria-expanded', 'true');
      scrim = document.createElement('div');
      scrim.className = 'scrim';
      scrim.addEventListener('click', closeMenu);
      document.body.appendChild(scrim);
      var firstLink = sidebar.querySelector('.nav a');
      if (firstLink) firstLink.focus();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) { closeMenu(); menuBtn.focus(); }
    });
  }

  // ---------- Dark mode ----------
  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    save('theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      var label = b.querySelector('.theme-label');
      if (label) label.textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
    syncSeg();
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  });

  // ---------- Accessibility panel ----------
  var panel = document.getElementById('a11y-panel');
  var a11yBtns = document.querySelectorAll('[data-a11y-open]');

  function syncSeg() {
    if (!panel) return;
    var state = {
      text: root.getAttribute('data-text') || 'normal',
      contrast: root.getAttribute('data-contrast') || 'normal',
      motion: root.getAttribute('data-motion') || 'normal',
      theme: root.getAttribute('data-theme') || 'light'
    };
    panel.querySelectorAll('[data-set]').forEach(function (btn) {
      var parts = btn.getAttribute('data-set').split(':');
      btn.setAttribute('aria-pressed', state[parts[0]] === parts[1] ? 'true' : 'false');
    });
  }

  function openPanel(trigger) {
    panel.hidden = false;
    panel.dataset.trigger = trigger ? '1' : '';
    panel._trigger = trigger;
    syncSeg();
    panel.querySelector('button').focus();
  }
  function closePanel() {
    panel.hidden = true;
    if (panel._trigger) panel._trigger.focus();
  }

  if (panel) {
    a11yBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (panel.hidden) { closeMenuIfMobile(); openPanel(b); } else { closePanel(); }
      });
    });
    panel.querySelector('.a11y-close').addEventListener('click', closePanel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) closePanel();
    });
    panel.querySelectorAll('[data-set]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-set').split(':');
        var key = parts[0], value = parts[1];
        if (key === 'theme') { setTheme(value); return; }
        if (value === 'normal') root.removeAttribute('data-' + key);
        else root.setAttribute('data-' + key, value);
        save(key, value);
        syncSeg();
      });
    });
    var reset = panel.querySelector('[data-reset]');
    if (reset) reset.addEventListener('click', function () {
      root.removeAttribute('data-text');
      root.removeAttribute('data-contrast');
      root.removeAttribute('data-motion');
      save('text', 'normal');
      save('contrast', 'normal');
      save('motion', 'normal');
      setTheme('light');
    });
  }
  function closeMenuIfMobile() {
    if (sidebar && sidebar.classList.contains('open')) closeMenu();
  }

  setTheme(root.getAttribute('data-theme') || 'light');

  // ---------- Contact form (Formspree) ----------
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var fallbackEmail = form.getAttribute('data-fallback-email');
    // Error message with the email address as a backup, so a lead is never stuck.
    var showError = function (text) {
      status.className = 'form-status err';
      status.textContent = text + ' Please email us at ';
      var link = document.createElement('a');
      link.href = 'mailto:' + fallbackEmail;
      link.textContent = fallbackEmail;
      status.appendChild(link);
      status.appendChild(document.createTextNode(' instead.'));
    };
    form.addEventListener('submit', function (e) {
      if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
        e.preventDefault();
        showError('The form is not connected yet.');
        return;
      }
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending...';
      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        if (res.ok) {
          form.reset();
          status.className = 'form-status ok';
          status.textContent = 'Thanks, we\'ll reply within one business day.';
        } else {
          throw new Error('bad response');
        }
      }).catch(function () {
        showError('Sorry, your request didn\'t send.');
      }).finally(function () {
        btn.disabled = false;
      });
    });
  }

  // ---------- Floating dots in the background ----------
  var canvas = document.querySelector('.dots');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d'), dots = [], w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var still = function () {
      return root.getAttribute('data-motion') === 'reduce' ||
        (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    var resize = function () {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, (w * h) / 22000));
      dots = [];
      for (var i = 0; i < n; i++) {
        dots.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + 0.8,
          vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18, a: Math.random() * 0.5 + 0.25 });
      }
    };
    var draw = function () {
      ctx.clearRect(0, 0, w, h);
      var color = root.getAttribute('data-theme') === 'dark' ? '142,166,255' : '47,85,228';
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        if (!still()) {
          d.x += d.vx; d.y += d.vy;
          if (d.x < -5) d.x = w + 5; if (d.x > w + 5) d.x = -5;
          if (d.y < -5) d.y = h + 5; if (d.y > h + 5) d.y = -5;
        }
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + color + ',' + d.a + ')'; ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    resize(); draw();
    window.addEventListener('resize', resize);
  }

  // ---------- Chatbot photo and "Open the chat" buttons ----------
  // The chatbot builder still has its built-in stock photo selected.
  // On this site, show the Vellmarch logo in its place. If a custom photo is
  // uploaded in the chatbot builder later, this finds nothing and does nothing.
  // Buttons marked data-open-chat stay hidden until the chat button has loaded.
  (function () {
    var LOGO_PHOTO = '/assets/vellmarch-avatar-256.png';
    var STOCK = 'img[src$="/avatar-male.png"], img[src$="/avatar-female.png"]';
    var openers = document.querySelectorAll('[data-open-chat]');
    function sync() {
      var imgs = document.querySelectorAll(STOCK);
      for (var i = 0; i < imgs.length; i++) {
        imgs[i].removeAttribute('srcset');
        imgs[i].src = LOGO_PHOTO;
      }
      if (document.getElementById('cwb')) {
        for (var j = 0; j < openers.length; j++) openers[j].hidden = false;
      }
    }
    for (var k = 0; k < openers.length; k++) {
      openers[k].addEventListener('click', function () {
        var launcher = document.getElementById('cwb');
        var chatPanel = document.getElementById('cwp');
        if (!launcher) return;
        if (!(chatPanel && chatPanel.classList.contains('open'))) launcher.click();
        var input = chatPanel && chatPanel.querySelector('textarea, input[type="text"]');
        if (input) setTimeout(function () { input.focus(); }, 150);
      });
    }
    sync();
    if ('MutationObserver' in window) {
      new MutationObserver(sync).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['src']
      });
    }
  })();

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
