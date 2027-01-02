// /claude-skills: search the whole skill library. The index is split into small files, so only what a search needs is loaded.
(function () {
  var $ = function (i) { return document.getElementById(i); }, q = $('lb-q'), list = $('lb-l'), count = $('lb-c'), more = $('lb-more'), none = $('lb-none'), box = $('lb-find');
  if (!box) return;
  var V = box.dataset.v, META = null, cache = {}, cat = '', ids = null, shown = 0, run = 0, STEP = 30;
  var STOP = ' the a an and or of to in for on with by is are be as at from this that it its use when user skill skills my me i you your any all into via using not do if can will help want need make claude ';
  var ALSO = { cv: 'resume', resume: 'cv', powerpoint: 'slide', slide: 'presentation', spreadsheet: 'excel', excel: 'spreadsheet', lawyer: 'legal', picture: 'image', photo: 'image', gmail: 'email', advert: 'ad' };
  function get(p) { return cache[p] || (cache[p] = fetch('/library/' + p + '.json?v=' + V).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function (e) { delete cache[p]; throw e; })); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function undo(d) { var o = [], n = 0; for (var i = 0; i < d.length; i++) { n = i ? n + d[i] : d[0]; o.push(n); } return o; }
  function words(s) { return (s.toLowerCase().replace(/[-_/]/g, ' ').match(/[a-z0-9][a-z0-9+#.]*/g) || []).map(function (w) { w = w.replace(/\.+$/, ''); return w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w; }).filter(function (w) { return w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0; }); }
  // One word: ids where it is in the name (strong) and in the description (weak). The last word may still be half typed.
  function look(w, part) {
    var k3 = w.slice(0, 3).replace(/[^a-z0-9]/g, '_'), k2 = w.slice(0, 2).replace(/[^a-z0-9]/g, '_'), k = META.set[k3] ? k3 : META.set[k2] ? k2 : '';
    if (!k) return Promise.resolve({});
    return get('i/' + k).then(function (b) {
      var o = {}, put = function (e, f) { undo(e[0]).forEach(function (i) { o[i] = Math.max(o[i] || 0, 3 * f); }); undo(e[1]).forEach(function (i) { o[i] = Math.max(o[i] || 0, f); }); };
      if (b[w]) put(b[w], 1);
      if (part && w.length > 2 && !b[w]) Object.keys(b).forEach(function (t) { if (t.indexOf(w) === 0) put(b[t], .8); });
      return o;
    });
  }
  function search(s) {
    var w = words(s).slice(0, 6);
    if (!w.length) return cat ? get('s/' + cat).then(undo) : Promise.resolve(null);
    return Promise.all(w.map(function (x, i) { var a = look(x, i === w.length - 1); return ALSO[x] ? Promise.all([a, look(ALSO[x])]).then(function (r) { Object.keys(r[1]).forEach(function (i) { r[0][i] = Math.max(r[0][i] || 0, r[1][i] * .6); }); return r[0]; }) : a; })).then(function (m) {
      var hit = {}, n = {}; m.forEach(function (o) { for (var i in o) { hit[i] = (hit[i] || 0) + o[i]; n[i] = (n[i] || 0) + 1; } });
      var need = w.length, out = [];
      while (need > 0 && !out.length) { for (var i in n) if (n[i] >= need) out.push(+i); need--; }
      out.sort(function (a, b) { return (hit[b] - b / META.n * 2.2) - (hit[a] - a / META.n * 2.2); });
      if (!cat) return out;
      return get('s/' + cat).then(function (d) { var k = {}; undo(d).forEach(function (i) { k[i] = 1; }); return out.filter(function (i) { return k[i]; }); });
    });
  }
  function slug(x) { return x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/^-+|-+$/g, '') || 'skill'; }
  function card(d, c) {
    // d: kind, name, text, maker's project, licence, shelf, where the file is, needs more files
    var repo = c.r[d[3]], lic = c.l[d[4]], at = d[6].split('|'), li = el('li'), t = el('div', 'sk-t'), by = el('p', 'sk-m', 'By '), a = el('a', '', repo.split('/')[0]), b;
    var h3 = el('h3'), link = el('a', '', d[1]); link.href = '/claude-skills/' + repo.split('/')[0].toLowerCase() + '/' + slug(d[1]) + (d[8] ? '-' + d[8] : ''); h3.appendChild(link); t.appendChild(h3); t.appendChild(el('p', '', d[2]));
    a.href = 'https://github.com/' + repo + (at[1] && d[0] === 'b' ? '/blob/HEAD/' + at.slice(1).join('|').split('/').map(encodeURIComponent).join('/') : ''); a.target = '_blank'; a.rel = 'noopener nofollow';
    by.appendChild(a); by.appendChild(el('br')); by.appendChild(document.createTextNode(lic + ' licence'));
    if (d[0] === 'h') { b = el('a', 'sk-d'); b.href = '/claude-skills/files/' + d[1] + '.zip'; b.setAttribute('download', ''); b.appendChild(el('span', '', 'Download')); b.appendChild(el('small', '', 'ZIP')); }
    else if (d[7] && d[0] === 'b') { b = el('a', 'sk-d'); b.href = a.href.replace('/blob/', '/tree/').replace(/\/[^/]*$/, ''); b.target = '_blank'; b.rel = 'noopener nofollow'; b.appendChild(el('span', '', 'Open')); b.appendChild(el('small', '', 'GitHub')); }
    else { b = el('button', 'sk-d'); b.type = 'button'; var s1 = el('span', '', 'Download'), s2 = el('small', '', 'ZIP'); b.appendChild(s1); b.appendChild(s2); b.addEventListener('click', function () { pack(d, repo, lic, at, a.href, b, s1); }); }
    b.appendChild(el('span', 'vh', ' ' + d[1])); li.appendChild(t); li.appendChild(by); li.appendChild(b); return li;
  }
  function pack(d, repo, lic, at, src, btn, label) {
    var enc = function (p) { return p.split('/').map(encodeURIComponent).join('/'); };
    window.vmSkill.save({ name: d[1], slug: slug(d[1]), maker: repo.split('/')[0], lic: lic, src: src, raw: 'https://raw.githubusercontent.com/' + (d[0] === 'a' ? 'majiayu000/claude-skill-registry-data/' + META.sha + '/' + enc(at[0]) + '/SKILL.md' : repo + '/' + at[0] + '/' + enc(at.slice(1).join('|'))) }, btn, label);
  }
  function draw(me) {
    var part = ids.slice(shown, shown + STEP), need = {}; part.forEach(function (i) { need[Math.floor(i / META.c)] = 1; }); more.disabled = true;
    return Promise.all(Object.keys(need).map(function (k) { return get('d/' + k).then(function (c) { need[k] = c; }); })).then(function () {
      if (me !== run) return; var f = document.createDocumentFragment();
      part.forEach(function (i) { var c = need[Math.floor(i / META.c)]; f.appendChild(card(c.i[i % META.c], c)); });
      list.appendChild(f); shown += part.length; more.disabled = false; more.hidden = shown >= ids.length;
    });
  }
  function go() {
    var me = ++run, s = q.value.trim();
    search(s).then(function (r) {
      if (me !== run) return; if (r && !r.length && cat && s) { cat = ''; press(); return go(); } if (!r) { r = []; for (var i = 0; i < META.n; i++) r.push(i); count.textContent = META.n.toLocaleString('en-US') + ' skills'; } else count.textContent = r.length === 1 ? '1 skill' : r.length.toLocaleString('en-US') + ' skills';
      ids = r; shown = 0; list.textContent = ''; none.hidden = r.length > 0; more.hidden = !r.length; return draw(me);
    }).catch(function () { if (me === run) count.textContent = 'The library did not load. Please try again.'; });
    try { sessionStorage.setItem('sk', JSON.stringify([s, cat])); } catch (e) {}
  }
  var btns = [].slice.call(box.querySelectorAll('.sk-f button')); function press() { btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === cat)); }); }
  btns.forEach(function (b) { b.addEventListener('click', function () { cat = b.dataset.f; press(); go(); }); });
  var t; q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(go, 220); });
  box.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(t); go(); });
  more.addEventListener('click', function () { var n = list.children.length; draw(run).then(function () { var x = list.children[n]; if (x) { var f = x.querySelector('a,button'); if (f) f.focus({ preventScroll: true }); } }); });
  document.querySelectorAll('[data-try]').forEach(function (b) { b.addEventListener('click', function () { q.value = b.textContent; cat = ''; press(); go(); }); });
  get('meta').then(function (m) { META = m; m.set = {}; m.i.forEach(function (k) { m.set[k] = 1; }); var p = new URLSearchParams(location.search), h = location.hash.slice(1), n = performance.getEntriesByType('navigation')[0], o = null; try { if (n && n.type === 'back_forward') o = JSON.parse(sessionStorage.getItem('sk')); } catch (e) {} if (o) { q.value = o[0]; cat = o[1]; } else { if (p.get('q')) q.value = p.get('q').slice(0, 80); var w = p.get('shelf') || h; if (m.names.indexOf(w) > -1) cat = w; } press(); go(); }).catch(function () { count.textContent = 'The library did not load. Please refresh the page.'; });
})();
