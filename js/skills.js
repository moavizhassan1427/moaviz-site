// /claude-skills: search box, shelf buttons and the wider shelf (more.json). Without JavaScript the picks show and "Show all" opens the plain list.
(function () {
  var box = document.getElementById('sk-find'); if (!box) return;
  var $ = function (i) { return document.getElementById(i); }, q = $('sk-q'), count = $('sk-c'), none = $('sk-none');
  var btns = [].slice.call(box.querySelectorAll('.sk-f button')), cat = '', FIRST = 6, loading = null, loaded = false;
  var also = { excel: 'spreadsheet', powerpoint: 'slides', cv: 'resume', resume: 'cv', outlook: 'email', gmail: 'email', lawyer: 'legal', tax: 'invoice' };
  function norm(t) { return t.toLowerCase().replace(/-/g, ' '); }
  var secs = [].slice.call(document.querySelectorAll('[data-cat]')).map(function (s) {
    var h = norm(s.querySelector('h2').textContent), more = s.querySelector('[data-more]');
    var o = { el: s, id: s.id, h: h, ul: s.querySelector('ul'), more: more, full: false, limit: FIRST, items: [].slice.call(s.querySelectorAll('li')).map(function (li) { return { el: li, text: norm(li.textContent) + ' ' + h }; }) };
    o.total = parseInt(more.textContent.replace(/[^0-9]/g, ''), 10);
    more.addEventListener('click', function (e) { e.preventDefault(); load(function () { var w = words(); if (w.length || o.full) { o.limit += 60; } else { o.full = true; o.limit = 60; } run(); }); });
    return o;
  });
  var all = secs.reduce(function (n, s) { return n + s.total; }, 0);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function make(d, m, lic) {
    var li = el('li'), t = el('div', 'sk-t'), by = el('p', 'sk-m', 'By '), a = el('a', '', m[0]), dl = el('a', 'sk-d'), sp = el('span', '', 'Download');
    t.appendChild(el('h3', '', d[0])); t.appendChild(el('p', '', d[1]));
    a.href = 'https://github.com/' + m[1]; a.target = '_blank'; a.rel = 'noopener'; by.appendChild(a); by.appendChild(el('br')); by.appendChild(document.createTextNode(lic + ' licence'));
    sp.appendChild(el('span', 'vh', ' ' + d[0])); dl.href = '/claude-skills/files/' + d[0] + '.zip'; dl.setAttribute('download', ''); dl.appendChild(sp); dl.appendChild(el('small', '', 'ZIP, ' + d[5]));
    li.appendChild(t); li.appendChild(by); li.appendChild(dl); return li;
  }
  function load(cb) {
    if (loaded) return cb();
    if (loading) { loading.push(cb); return; }
    loading = [cb]; count.textContent = 'Loading the full shelf…';
    fetch('/claude-skills/more.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var by = {}; secs.forEach(function (s) { by[s.id] = s; });
      j.i.forEach(function (d) { var m = j.m[d[2]].split('|'), s = by[j.s[d[4]]]; s.items.push({ data: d, m: m, lic: j.l[d[3]], text: norm(d[0] + ' ' + d[1] + ' ' + m[0]) + ' ' + s.h }); });
      loaded = true; var l = loading; loading = null; l.forEach(function (f) { f(); });
    }).catch(function () { loading = null; location.href = '/claude-skills/all'; });
  }
  function words() { return q.value.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean); }
  function run() {
    var w = words(), n = 0;
    secs.forEach(function (s) {
      var open = !cat || s.id === cat, hits = [], lim = s.limit;
      if (cat && open) lim = Math.max(lim, 60);
      if (open) s.items.forEach(function (i) {
        var ok = w.every(function (x) { return i.text.indexOf(x) > -1 || (also[x] && i.text.indexOf(also[x]) > -1); });
        if (ok) hits.push(i);
      });
      if (w.length) hits.sort(function (a, b) { return score(b, w) - score(a, w); });
      s.items.forEach(function (i) { if (i.el) i.el.hidden = true; });
      hits.slice(0, lim).forEach(function (i) { if (!i.el) i.el = make(i.data, i.m, i.lic); i.el.hidden = false; s.ul.appendChild(i.el); });
      var tot = w.length || loaded ? hits.length : (open ? s.total : 0);
      s.el.hidden = !tot; n += tot;
      var left = tot - Math.min(hits.length, lim); s.more.parentNode.hidden = left <= 0;
      s.more.firstChild.nodeValue = w.length || s.full || cat ? 'Show more (' + left + ' left)' : 'Show all ' + tot;
    });
    count.textContent = n === 1 ? '1 skill' : n.toLocaleString('en-US') + ' skills'; none.hidden = n > 0;
  }
  function score(i, w) { var t = norm(i.data ? i.data[0] : i.el.querySelector('h3').textContent), s = i.data ? 0 : 1; w.forEach(function (x) { if (t.indexOf(x) > -1) s += 2; }); return s; }
  function reset() { secs.forEach(function (s) { s.limit = FIRST; s.full = false; }); }
  function pick(f) { cat = f; reset(); btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f)); }); if (f) load(run); else run(); }
  btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.f); }); });
  var t; q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { reset(); if (q.value.trim()) load(run); else run(); }, 120); });
  $('sk-reset').addEventListener('click', function () { q.value = ''; pick(''); q.focus(); });
  box.hidden = false; run();
  // Shelves without picks fill in as soon as the reader gets near them
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); load(run); } }, { rootMargin: '600px' }); io.observe(box); }
})();
