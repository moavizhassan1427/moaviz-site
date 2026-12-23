// Vellmarch chat widget tweaks: logo avatar instead of stock photo,
// and no greeting popup over the page on phones (round chat button stays).
(function () {
  var LOGO = '/assets/vellmarch-avatar-256.png';
  var STOCK = 'img[src*="avatar-male"], img[src*="avatar-female"]';
  var phone = matchMedia('(max-width:767px)').matches;
  function fix() {
    document.querySelectorAll(STOCK).forEach(function (i) { i.src = LOGO; i.style.objectFit = 'cover'; i.style.background = '#191917'; });
    if (!phone) return;
    var panel = document.getElementById('cwp');
    document.querySelectorAll('body *').forEach(function (el) {
      if (el.id === 'cwb' || el.id === 'cwp' || (panel && panel.contains(el)) || el.dataset.vmHid) return;
      if (/Questions about a website chatbot/i.test(el.textContent || '') && el.children.length < 6) {
        var box = el;
        while (box.parentElement && box.parentElement !== document.body && getComputedStyle(box).position !== 'fixed') box = box.parentElement;
        if (getComputedStyle(box).position === 'fixed' && box.id !== 'cwb' && !(panel && box.contains(panel))) { box.style.display = 'none'; box.dataset.vmHid = '1'; }
      }
    });
  }
  fix();
  new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });
})();
