// Design terms that need a little script: origin-aware menu, stagger, FAQ combobox.
(function () {
  // 10. Origin-aware animation: menu circle opens from the button that was tapped
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.mb, [data-menu-open], [aria-controls]');
    if (!b) return;
    var r = b.getBoundingClientRect();
    var root = document.documentElement.style;
    root.setProperty('--ox', Math.round(r.left + r.width / 2) + 'px');
    root.setProperty('--oy', Math.round(r.top + r.height / 2) + 'px');
  }, true);

  // 14. Stagger: give list items an index so they reveal one after another
  document.querySelectorAll('.cards, .trades, .proc ol, .ledger, .scenes, .grid, .price-grid').forEach(function (list) {
    list.setAttribute('data-stagger', '');
    Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
  });

  // 17. Combobox: search the FAQ questions, pick one with keyboard or tap, it opens
  var faq = document.querySelector('.faq');
  var items = faq ? faq.querySelectorAll('details') : [];
  if (!items.length) return;
  var box = document.createElement('div');
  box.className = 'qsearch';
  box.innerHTML =
    '<label for="qs-in">Search the questions</label>' +
    '<input id="qs-in" type="text" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="qs-list" placeholder="e.g. price, cancel, WordPress">' +
    '<ul id="qs-list" role="listbox" hidden></ul>';
  faq.insertBefore(box, faq.firstChild);
  var input = box.querySelector('input'), list = box.querySelector('ul'), active = -1, shown = [];
  var data = Array.prototype.map.call(items, function (d) {
    return { el: d, q: d.querySelector('summary').textContent.trim(), t: d.textContent.toLowerCase() };
  });
  function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
  function render() {
    var v = input.value.trim().toLowerCase();
    if (!v) { close(); return; }
    shown = data.filter(function (d) { return v.split(/\s+/).every(function (w) { return d.t.indexOf(w) > -1; }); }).sort(function (a, b) { return (b.q.toLowerCase().indexOf(v) > -1) - (a.q.toLowerCase().indexOf(v) > -1); }).slice(0, 8);
    list.innerHTML = shown.length ? shown.map(function (d, i) {
      return '<li role="option" id="qs-o' + i + '" aria-selected="false">' + d.q.replace(/</g, '&lt;') + '</li>';
    }).join('') : '<li class="none" role="presentation">No match. Ask us on the contact page.</li>';
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); active = -1;
  }
  function mark(i) {
    var opts = list.querySelectorAll('[role="option"]');
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.setAttribute('aria-selected', k === active ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', opts[active].id);
    opts[active].scrollIntoView({ block: 'nearest' });
  }
  function choose(i) {
    var d = shown[i]; if (!d) return;
    input.value = d.q; close();
    items.forEach(function (x) { x.classList.remove('hit'); });
    d.el.open = true; d.el.classList.add('hit');
    d.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { d.el.classList.remove('hit'); }, 2200);
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(); mark(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active < 0 ? 0 : active); }
    else if (e.key === 'Escape') { close(); }
  });
  list.addEventListener('mousedown', function (e) {
    var o = e.target.closest('[role="option"]'); if (!o) return;
    e.preventDefault(); choose(+o.id.replace('qs-o', ''));
  });
  input.addEventListener('blur', function () { setTimeout(close, 120); });
})();

// ---------- High-craft transitions ----------
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. 3D tilt on the hero chat box (desktop mouse only)
  var rt = document.querySelector('.hero .rt'), plate = rt && rt.querySelector('.plate');
  if (plate && !reduce && window.matchMedia('(pointer: fine)').matches) {
    rt.addEventListener('mousemove', function (e) {
      var r = rt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      plate.style.setProperty('--ty', (x * 6).toFixed(2) + 'deg'); plate.style.setProperty('--tx', (-y * 4).toFixed(2) + 'deg');
    });
    rt.addEventListener('mouseleave', function () { plate.style.setProperty('--ty', '0deg'); plate.style.setProperty('--tx', '0deg'); });
  }

  // 2. Number pop-in on the pricing ledger
  var led = document.querySelector('.ledger');
  if (led) {
    led.querySelectorAll('dd').forEach(function (dd, i) {
      var t = dd.firstChild; if (!t || t.nodeType !== 3) return;
      var s = document.createElement('span'); s.className = 'n'; s.textContent = t.textContent; s.style.setProperty('--i', i);
      dd.replaceChild(s, t);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { led.classList.add('pop'); o.disconnect(); } }); }, { threshold: .4 }).observe(led);
    } else led.classList.add('pop');
  }

  // 3 + 7 + 10. Contact form: label swap, drawn tick, shake on errors
  var form = document.getElementById('contact-form');
  if (form) {
    var btn = form.querySelector('button[type="submit"]'), status = document.getElementById('form-status');
    if (btn) {
      var wrap = document.createElement('span'); wrap.className = 'swap';
      var a = document.createElement('span'); a.className = 'a'; while (btn.firstChild) a.appendChild(btn.firstChild);
      var b = document.createElement('span'); b.className = 'b'; b.textContent = 'Sent ✓';
      wrap.appendChild(a); wrap.appendChild(b); btn.appendChild(wrap);
    }
    function shake(el) { if (reduce || !el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    form.addEventListener('invalid', function (e) { e.target.classList.add('bad'); shake(e.target.closest('div') || e.target); }, true);
    form.addEventListener('input', function (e) { e.target.classList.remove('bad'); });
    form.addEventListener('submit', function () { if (btn) btn.classList.add('swapped'); });
    if (status && 'MutationObserver' in window) {
      new MutationObserver(function () {
        if (status.classList.contains('err')) { if (btn) btn.classList.remove('swapped'); shake(status); }
        if (status.classList.contains('ok') && btn) setTimeout(function () { btn.classList.remove('swapped'); }, 2600);
      }).observe(status, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // 11. FAQ search: clear button dissolves the text out
  var qs = document.querySelector('.qsearch');
  if (qs) {
    var inp = qs.querySelector('input'), clr = document.createElement('button');
    clr.type = 'button'; clr.className = 'clr'; clr.setAttribute('aria-label', 'Clear search'); clr.textContent = '×';
    qs.appendChild(clr);
    inp.addEventListener('input', function () { qs.classList.toggle('has', !!inp.value); });
    clr.addEventListener('click', function () {
      inp.classList.add('dissolve');
      setTimeout(function () { inp.value = ''; inp.classList.remove('dissolve'); qs.classList.remove('has'); inp.dispatchEvent(new Event('input')); inp.focus(); }, reduce ? 0 : 250);
    });
  }
})();

// ---------- Micro-interactions ----------
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 2. Letter roll on header links (not the Free demo button)
  if (!reduce) document.querySelectorAll('.hd nav a:not(.cta-b), .links a:not(.btn)').forEach(function (a) {
    var t = a.textContent.trim(); if (!t || a.children.length) return;
    a.setAttribute('aria-label', t);
    a.innerHTML = '<span class="roll" aria-hidden="true">' + t.split('').map(function (c, k) { return '<span style="--k:' + k + '">' + (c === ' ' ? '&nbsp;' : c) + '</span>'; }).join('') + '</span>';
  });
  // 8. Selection hop: marker follows the pointed link
  document.querySelectorAll('.hd nav, .links').forEach(function (nav) {
    var hop = document.createElement('i'); hop.className = 'hop'; nav.appendChild(hop);
    nav.querySelectorAll('a:not(.cta-b):not(.btn)').forEach(function (a) {
      a.addEventListener('mouseenter', function () {
        var n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
        hop.style.width = r.width + 'px'; hop.style.transform = 'translateX(' + (r.left - n.left) + 'px)'; hop.style.opacity = 1;
      });
    });
    nav.addEventListener('mouseleave', function () { hop.style.opacity = 0; });
  });
  // 4. Tracing line: mark cards as they appear
  var lines = document.querySelectorAll('.cards article, .proc li');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .3 });
    lines.forEach(function (l) { io.observe(l); });
  } else lines.forEach(function (l) { l.classList.add('in'); });
  // 10. Pen underline under the hero's italic word
  var em = document.querySelector('.hero h1 em');
  if (em) {
    em.classList.add('pen');
    em.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 8 C 40 3, 80 10, 120 6 S 180 4, 198 7"/></svg>');
  }
})();

// Goal-gradient + Zeigarnik: contact form progress
(function () {
  var f = document.getElementById('contact-form'); if (!f) return;
  var btn = f.querySelector('button[type="submit"]');
  var box = document.createElement('div'); box.className = 'fprog'; box.setAttribute('aria-live', 'polite');
  box.innerHTML = '<span class="bar"><i></i></span><span class="t"></span>';
  btn.parentNode.insertBefore(box, btn);
  var v = function (n) { var e = f.querySelector('[name="' + n + '"]'); return e && e.value.trim(); };
  function upd() {
    var done = [v('name'), v('website'), v('email') || v('phone'), v('industry')].filter(Boolean).length;
    box.style.setProperty('--p', done / 4);
    box.querySelector('.t').textContent = done === 4 ? 'All set. Send it.' : done + ' of 4 done';
  }
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
})();

// Magnetic buttons + button-to-progress
(function () {
  if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.btn.solid, .btn-primary, .cta-b').forEach(function (b) {
      b.classList.add('mag');
      b.addEventListener('mousemove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .15).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + 'px)';
      });
      b.addEventListener('mouseleave', function () { b.style.transform = ''; });
    });
  }
  var f = document.getElementById('contact-form'), st = document.getElementById('form-status');
  if (f && st) {
    var btn = f.querySelector('button[type="submit"]');
    f.addEventListener('submit', function () { btn.classList.add('sending'); });
    new MutationObserver(function () { if (/ok|err/.test(st.className)) setTimeout(function () { btn.classList.remove('sending'); }, 1400); })
      .observe(st, { attributes: true, attributeFilter: ['class'] });
  }
})();
