// /claude-skills: search box and type buttons. Without JavaScript the full list simply shows.
(function () {
  var box = document.getElementById('sk-find'); if (!box) return;
  var q = document.getElementById('sk-q'), count = document.getElementById('sk-c'), none = document.getElementById('sk-none');
  var btns = [].slice.call(box.querySelectorAll('.sk-f button')), cat = '';
  var secs = [].slice.call(document.querySelectorAll('[data-cat]')).map(function (s) {
    return { el: s, items: [].slice.call(s.querySelectorAll('li')).map(function (li) {
      return { el: li, text: (li.textContent + ' ' + s.querySelector('h2').textContent).toLowerCase().replace(/-/g, ' ') };
    }) };
  });
  var also = { excel: 'spreadsheet', powerpoint: 'slides', word: 'word', cv: 'cvs', resume: 'cv', instagram: 'reel', outlook: 'email', gmail: 'email' };
  function run() {
    var words = q.value.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean), n = 0;
    secs.forEach(function (s) {
      var here = 0, open = !cat || s.el.id === cat;
      s.items.forEach(function (i) {
        var ok = open && words.every(function (w) { return i.text.indexOf(w) > -1 || (also[w] && i.text.indexOf(also[w]) > -1); });
        i.el.hidden = !ok; if (ok) here++;
      });
      s.el.hidden = !here; n += here;
    });
    count.textContent = n === 1 ? '1 skill' : n + ' skills'; none.hidden = n > 0;
  }
  function pick(f) { cat = f; btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f)); }); run(); }
  btns.forEach(function (b) { b.addEventListener('click', function () { pick(b.dataset.f); }); });
  q.addEventListener('input', run);
  document.getElementById('sk-reset').addEventListener('click', function () { q.value = ''; pick(''); q.focus(); });
  box.hidden = false; run();
})();
