// One skill's own page: download, copy the sentence, and show what is inside the file.
(function () {
  var s = JSON.parse(document.getElementById('sp-data').textContent), g = document.getElementById('sp-get'), c = document.getElementById('sp-copy'), box = document.getElementById('sp-file');
  if (g && g.tagName === 'BUTTON') g.addEventListener('click', function () { window.vmSkill.save(s, g, g); });
  c.addEventListener('click', function () { navigator.clipboard.writeText(document.getElementById('sp-say').textContent).then(function () { c.textContent = 'Copied'; setTimeout(function () { c.textContent = 'Copy'; }, 2000); }); });
  window.vmSkill.read(s).then(function (t) { box.textContent = t.replace(/^\ufeff/, '').slice(0, 60000); }).catch(function () { box.parentNode.hidden = true; });
})();
