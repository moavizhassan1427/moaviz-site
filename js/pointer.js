// Demo pages: a big hand-drawn arrow that points at the chat button and reacts to scrolling.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent =
    '.cp-wrap{position:fixed;right:92px;bottom:26px;z-index:2147483000;pointer-events:none;display:flex;flex-direction:row;align-items:center;gap:6px;' +
    'opacity:0;transform:translateY(20px);transition:opacity .6s cubic-bezier(.16,1,.3,1),transform .6s cubic-bezier(.16,1,.3,1)}' +
    '.cp-wrap.show{opacity:1;transform:none}.cp-wrap.gone{opacity:0;transform:translateY(10px) scale(.96)}' +
    '.cp-label{background:rgba(255,255,255,.9);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:10px 14px;box-shadow:0 10px 30px -18px rgba(25,25,23,.35);font-family:"Playfair Display",Georgia,serif;font-style:italic;font-size:30px;line-height:1.1;color:#191917;text-align:right;white-space:nowrap}' +
    '.cp-label small{display:block;font-family:Archivo,system-ui,sans-serif;font-style:normal;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#5f5f5c;margin-top:6px}' +
    '.cp-arrow{width:200px;height:70px;transform-origin:100% 60%;transform:rotate(var(--r,0deg)) translate(var(--x,0px),var(--y,0px));transition:transform .5s cubic-bezier(.34,1.4,.64,1)}' +
    '.cp-arrow path{fill:none;stroke:#191917;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}' +
    '.cp-arrow .line{stroke-dasharray:1;stroke-dashoffset:1}.cp-wrap.show .cp-arrow .line{animation:cpdraw 1s .2s cubic-bezier(.16,1,.3,1) forwards}' +
    '.cp-arrow .head{opacity:0}.cp-wrap.show .cp-arrow .head{animation:cpfade .3s 1.05s forwards}' +
    '.cp-wrap.nudge .cp-arrow{animation:cpnudge 1.6s ease-in-out infinite}' +
    '@keyframes cpdraw{to{stroke-dashoffset:0}}@keyframes cpfade{to{opacity:1}}' +
    '@keyframes cpnudge{0%,100%{translate:0 0}50%{translate:8px 0}}' +
    '@media (max-width:767px){.cp-wrap{right:80px;bottom:30px}.cp-label{font-size:17px;padding:6px 10px}.cp-label small{display:none}.cp-arrow{width:80px;height:34px}}.cp-wrap.dark{opacity:0!important}' +
    '@media (prefers-reduced-motion:reduce){.cp-wrap,.cp-arrow{transition:none!important}.cp-arrow .line{stroke-dashoffset:0!important;animation:none!important}.cp-arrow .head{opacity:1!important;animation:none!important}.cp-wrap.nudge .cp-arrow{animation:none}}';
  document.head.appendChild(css);

  var w = document.createElement('div');
  w.className = 'cp-wrap'; w.setAttribute('aria-hidden', 'true');
  w.innerHTML = '<div class="cp-label">Try the chatbot here<small>Ask it anything, it\'s live</small></div>' +
    '<svg class="cp-arrow" viewBox="0 0 200 70"><path class="line" pathLength="1" d="M6 22 C 60 2, 110 62, 192 40"/>' +
    '<path class="head" d="M174 28 L193 40 L176 54"/></svg>';
  document.body.appendChild(w);
  var arrow = w.querySelector('.cp-arrow');

  // appear after a moment, then gently nudge toward the button
  setTimeout(function () { w.classList.add('show'); }, 1200);
  setTimeout(function () { if (!w.classList.contains('gone')) w.classList.add('nudge'); }, 2600);

  // phones: the screen is small, so the arrow leaves after a few seconds and doesn't cover the text
  if (window.innerWidth < 768) setTimeout(function () { gone(); }, 6000);

  // scroll reaction: the arrow swings with scroll speed, then settles back on the button
  var last = window.scrollY, t;
  window.addEventListener('scroll', function () {
    if (reduce) return;
    var v = Math.max(-40, Math.min(40, window.scrollY - last)); last = window.scrollY;
    w.classList.remove('nudge');
    arrow.style.setProperty('--r', (v * 0.35).toFixed(1) + 'deg');
    arrow.style.setProperty('--y', (-v * 0.6).toFixed(1) + 'px');
    clearTimeout(t);
    t = setTimeout(function () {
      arrow.style.setProperty('--r', '0deg'); arrow.style.setProperty('--y', '0px');
      if (!w.classList.contains('gone')) w.classList.add('nudge');
    }, 160);
  }, { passive: true });

  // hide over the dark footer (black arrow would vanish there)
  var ft = document.querySelector('footer');
  if (ft && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { w.classList.toggle('dark', es[0].isIntersecting); }, { threshold: 0.05 }).observe(ft);

  // once the visitor opens the chat, the arrow has done its job: hide it
  function gone() { w.classList.add('gone'); w.classList.remove('nudge'); }
  document.addEventListener('click', function (e) {
    var r = e.clientX > window.innerWidth - 120 && e.clientY > window.innerHeight - 120;
    if (r) gone();
  }, true);
  window.addEventListener('message', function (e) { if (e.data && /open|expand/i.test(JSON.stringify(e.data))) gone(); });
})();
