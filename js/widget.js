// Vellmarch chat widget tweaks: logo avatar instead of stock photo,
// and no greeting popup (#cwblw) over the page on phones. Round chat button stays.
(function () {
  var LOGO = '/assets/vellmarch-avatar-256.png';
  var STOCK = 'img[src*="avatar-male"], img[src*="avatar-female"]';
  var st = document.createElement('style');
  st.textContent = '@media (max-width:767px){#cwblw{display:none!important}} html:not(.vm-pop) #cwblw{display:none!important}';
  function show(){ document.documentElement.classList.add('vm-pop'); }
  setTimeout(show, 20000);
  addEventListener('scroll', function(){ if (scrollY > (document.body.scrollHeight - innerHeight) * 0.5) show(); }, { passive: true });
  document.head.appendChild(st);
  function fix() {
    document.querySelectorAll(STOCK).forEach(function (i) { i.src = LOGO; i.style.objectFit = 'cover'; i.style.background = '#191917'; });
  }
  fix();
  new MutationObserver(fix).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
})();
