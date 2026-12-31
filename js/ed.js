
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover:hover) and (min-width:769px)").matches;
document.documentElement.classList.add("js");

/* split headings into clipped words (line reveal) and paragraphs into words */
function split(el, mode) {
  const walk = (node, out) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        n.textContent.split(/([ \t\n\r]+)/).forEach(t => {
          if (!t) return;
          if (/^[ \t\n\r]+$/.test(t)) { out.push(document.createTextNode(" ")); return; }
          out.push(mode === "lines" ? Object.assign(document.createElement("span"), { className: "ln", innerHTML: `<span>${t}</span>` })
                                    : Object.assign(document.createElement("span"), { className: "wd", textContent: t }));
        });
      } else if (n.nodeType === 1 && n.tagName !== "BR") {
        const c = n.cloneNode(false); c.innerHTML = "";
        if (mode === "lines") { const w = document.createElement("span"); w.className = "ln"; const s = document.createElement("span"); s.appendChild(c); w.appendChild(s); n.textContent.split(/[ \t\n\r]+/).filter(Boolean).forEach((t, k, a) => { c.append(t + (k < a.length - 1 ? " " : "")); }); out.push(w); }
        else { n.textContent.split(/[ \t\n\r]+/).filter(Boolean).forEach((t, k, a) => { const s = document.createElement("span"); s.className = "wd"; s.textContent = t; c.append(s); if (k < a.length - 1) c.append(" "); }); out.push(c); }
      } else out.push(n.cloneNode(true));
    }
  };
  const out = []; walk(el, out); el.innerHTML = ""; out.forEach(n => el.append(n));
  const parts = el.querySelectorAll(mode === "lines" ? ".ln" : ".wd");
  if (mode === "lines") {
    // group by visual line: same offsetTop shares an index
    let line = -1, top = null;
    parts.forEach(p => { const t = p.offsetTop; if (top === null || Math.abs(t - top) > 4) { line++; top = t; } p.firstChild.style.setProperty("--i", line); });
  } else parts.forEach((p, i) => p.style.setProperty("--i", i));
}
document.querySelectorAll("[data-lines]").forEach(el => split(el, "lines"));
document.querySelectorAll("[data-words]").forEach(el => split(el, "words"));

/* reveal once on enter */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0, rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll("[data-r],[data-lines],[data-words]").forEach(el => reduce ? el.classList.add("in") : io.observe(el));

/* hero chat: show bubbles one at a time, about 1s apart, once, "Lead saved" last.
   Starts when the chat is on screen (on load on desktop; on phone when scrolled to). */
document.querySelectorAll(".plate.seq").forEach(pl => {
  const items = [...pl.querySelectorAll(".m, .ok")];
  if (reduce) { items.forEach(i => i.classList.add("on")); return; }
  const play = () => items.forEach((it, i) => setTimeout(() => it.classList.add("on"), 900 + i * 1000));
  const seen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { seen.disconnect(); play(); } }, { threshold: 0.3 });
  seen.observe(pl);
});

/* smooth scroll */
let lenis = null;
if (false) {
  lenis = new Lenis({ smoothWheel: true });
  const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href"); if (id.length < 2) return;
    const t = document.querySelector(id); if (!t) return;
    e.preventDefault(); closeMenu(); lenis.scrollTo(t, { offset: -16 });
  }));
}

/* parallax on scene plates (desktop only) */
const plates = [...document.querySelectorAll(".par")];
function para() {
  if (!fine || reduce) return;
  const vh = innerHeight, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  plates.forEach(p => {
    const r = p.parentElement.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
    p.style.transform = `translateY(${(2.5 - 5 * prog) * rem}px)`;
  });
}
if (lenis) lenis.on("scroll", para); else addEventListener("scroll", para, { passive: true });
para();

/* menu */
const mm = document.getElementById("mm");
function openMenu() { mm.classList.add("open"); mm.setAttribute("aria-hidden", "false"); document.getElementById("mb").setAttribute("aria-expanded", "true"); document.documentElement.style.overflow = "hidden"; lenis && lenis.stop(); mm.querySelector(".x").focus(); }
function closeMenu() { if (!mm.classList.contains("open")) return; mm.classList.remove("open"); document.getElementById("mb").setAttribute("aria-expanded", "false"); mm.setAttribute("aria-hidden", "true"); document.documentElement.style.overflow = ""; lenis && lenis.start(); document.getElementById("mb").focus(); }
document.getElementById("mb").addEventListener("click", openMenu);
mm.querySelector(".x").addEventListener("click", closeMenu);
addEventListener("keydown", e => {
  if (!mm.classList.contains("open")) return;
  if (e.key === "Escape") return closeMenu();
  if (e.key !== "Tab") return;
  const a = [...mm.querySelectorAll("a,button")], i = a.indexOf(document.activeElement), n = e.shiftKey ? i - 1 : i + 1;
  e.preventDefault(); a[(n + a.length) % a.length].focus();
});
mm.querySelectorAll("nav a").forEach((a, i) => a.style.transitionDelay = mm ? `${180 + i * 70}ms` : "");
mm.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));

/* faq */
document.querySelectorAll(".qa").forEach(q => {
  const b = q.querySelector("button"), p = q.querySelector(".pn");
  b.addEventListener("click", () => {
    const on = !q.classList.contains("on");
    q.classList.toggle("on", on); b.setAttribute("aria-expanded", on);
    p.style.height = on ? p.scrollHeight + "px" : "0px"; p.style.opacity = on ? 1 : 0;
  });
});
addEventListener("resize", () => document.querySelectorAll(".qa.on .pn").forEach(p => p.style.height = p.scrollHeight + "px"));
document.querySelectorAll("[data-year]").forEach(e => e.textContent = new Date().getFullYear());

/* hide header while scrolling down, show when scrolling up */
const hd = document.querySelector(".hd"); let lastY = scrollY;
const onY = () => { const y = scrollY; hd.classList.toggle("hide", y > 200 && y > lastY + 2); if (y < lastY - 2 || y < 200) hd.classList.remove("hide"); lastY = y; };
if (lenis) lenis.on("scroll", onY); else addEventListener("scroll", onY, { passive: true });
