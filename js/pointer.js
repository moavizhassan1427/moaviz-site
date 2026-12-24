// Demo pages: a big hand-drawn arrow that points at the chat button and reacts to scrolling.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = document.createElement('style');
  css.textContent =
    '.cp-wrap{position:fixed;right:110px;bottom:70px;z-index:2147483000;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;' +
    'opacity:0;transform:translateY(20px);transition:opacity .6s cubic-bezier(.16,1,.3,1),transform .6s cubic-bezier(.16,1,.3,1)}' +
    '.cp-wrap.show{opacity:1;transform:none}.cp-wrap.gone{opacity:0;transform:translateY(10px) scale(.96)}' +
    '.cp-label{background:rgba(255,255,255,.9);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:10px 14px;box-shadow:0 10px 30px -18px rgba(25,25,23,.35);font-family:"Playfair Display",Georgia,serif;font-style:italic;font-size:30px;line-height:1.1;color:#191917;text-align:right;margin-right:70px;white-space:nowrap}' +
    '.cp-label small{display:block;font-family:Archivo,system-ui,sans-serif;font-style:normal;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#5f5f5c;margin-top:6px}' +
    '.cp-arrow{width:190px;height:150px;transform-origin:85% 85%;transform:rotate(var(--r,0deg)) translate(var(--x,0px),var(--y,0px));transition:transform .5s cubic-bezier(.34,1.4,.64,1)}' +
    '.cp-arrow path{fill:none;stroke:#191917;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}' +
    '.cp-arrow .line{stroke-dasharray:1;stroke-dashoffset:1}.cp-wrap.show .cp-arrow .line{animation:cpdraw 1s .2s cubic-bezier(.16,1,.3,1) forwards}' +
    '.cp-arrow .head{opacity:0}.cp-wrap.show .cp-arrow .head{animation:cpfade .3s 1.05s forwards}' +
    '.cp-wrap.nudge .cp-arrow{animation:cpnudge 1.6s ease-in-out infinite}' +
    '@keyframes cpdraw{to{stroke-dashoffset:0}}@keyframes cpfade{to{opacity:1}}' +
    '@keyframes cpnudge{0%,100%{translate:0 0}50%{translate:8px 8px}}' +
    '@media (max-width:767px){.cp-wrap{right:78px;bottom:64px}.cp-label{font-size:21px;margin-right:46px}.cp-arrow{width:120px;height:95px}}' +
    '@media (prefers-reduced-motion:reduce){.cp-wrap,.cp-arrow{transition:none!important}.cp-arrow .line{stroke-dashoffset:0!important;animation:none!important}.cp-arrow .head{opacity:1!important;animation:none!important}.cp-wrap.nudge .cp-arrow{animation:none}}';
  document.head.appendChild(css);

  var w = document.createElement('div');
  w.className = 'cp-wrap'; w.setAttribute('aria-hidden', 'true');
  w.innerHTML = '<div class="cp-label">Try the chatbot here<small>Ask it anything, it\'s live</small></div>' +
    '<svg class="cp-arrow" viewBox="0 0 190 150"><path class="line" pathLength="1" d="M20 14 C 70 6, 140 30, 150 80 C 155 105, 160 118, 172 134"/>' +
    '<path class="head" d="M150 128 L172 136 L176 112"/></svg>';
  document.body.appendChild(w);
  var arrow = w.querySelector('.cp-arrow');

  // appear after a moment, then gently nudge toward the button
  setTimeout(function () { w.classList.add('show'); }, 1200);
  setTimeout(function () { if (!w.classList.contains('gone')) w.classList.add('nudge'); }, 2600);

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

  // once the visitor opens the chat, the arrow has done its job: hide it
  function gone() { w.classList.add('gone'); w.classList.remove('nudge'); }
  document.addEventListener('click', function (e) {
    var r = e.clientX > window.innerWidth - 120 && e.clientY > window.innerHeight - 120;
    if (r) gone();
  }, true);
  window.addEventListener('message', function (e) { if (e.data && /open|expand/i.test(JSON.stringify(e.data))) gone(); });
})();
