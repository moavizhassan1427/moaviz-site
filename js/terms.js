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
