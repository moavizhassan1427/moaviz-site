// Pricing page: which plan costs less for this many chats?
(function () {
  var r = document.getElementById('chats'); if (!r) return;
  var $ = function (id) { return document.getElementById(id); }, n = new Intl.NumberFormat('en-US');
  var money = function (v) { return '$' + (v % 1 ? v.toFixed(2) : v); };
  function upd() {
    var chats = +r.value, replies = chats * 3;
    var e = 79 + Math.max(0, replies - 1000) * 0.04, g = 149 + Math.max(0, replies - 3000) * 0.04;
    var ess = e <= g, inc = ess ? 1000 : 3000, extra = Math.max(0, replies - inc);
    $('chats-n').textContent = n.format(chats);
    $('plan-name').textContent = ess ? 'Essential' : 'Growth';
    $('plan-cost').textContent = money(ess ? e : g) + ' a month';
    $('plan-why').textContent = 'About ' + n.format(replies) + ' replies. ' + (ess ? 'Essential' : 'Growth') + ' includes ' + n.format(inc) + (extra ? ', plus ' + n.format(extra) + ' extra at $0.04 each.' : '.');
    r.setAttribute('aria-valuetext', n.format(chats) + ' chats');
    r.style.setProperty('--fill', ((chats - r.min) / (r.max - r.min) * 100) + '%');
  }
  r.addEventListener('input', upd); upd();
})();
