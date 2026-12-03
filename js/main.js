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
      save('text', 'normal');
      save('contrast', 'normal');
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
    form.addEventListener('submit', function (e) {
      if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
        e.preventDefault();
        status.className = 'form-status err';
        status.textContent = 'The form is not connected yet. Please email me instead.';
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
          status.textContent = 'Thanks. I got your message and will reply within one business day.';
        } else {
          throw new Error('bad response');
        }
      }).catch(function () {
        status.className = 'form-status err';
        status.textContent = 'Something went wrong. Please email me directly instead.';
      }).finally(function () {
        btn.disabled = false;
      });
    });
  }

  // Footer year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
