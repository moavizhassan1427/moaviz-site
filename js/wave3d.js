// Monochrome 3D "voice" wave: a field of points rippling like sound, for the call agent section.

const canvas = document.getElementById("wave3d");
const slow = (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""))) || innerWidth < 769;
if (canvas && !slow && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const THREE = await import("/js/three.module.min.js");
  const host = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  cam.position.set(0, 6.5, 13);
  cam.lookAt(0, 0, 0);

  const COLS = 120, ROWS = 46, W = 26, D = 10;
  const n = COLS * ROWS, pos = new Float32Array(n * 3), base = new Float32Array(n * 2);
  let k = 0;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = (i / (COLS - 1) - 0.5) * W, z = (j / (ROWS - 1) - 0.5) * D;
    base[k * 2] = x; base[k * 2 + 1] = z; pos[k * 3] = x; pos[k * 3 + 2] = z; k++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.055, transparent: true, opacity: 0.85, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);

  let mx = 0, my = 0, visible = false, t0 = performance.now();
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }).observe(host);

  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener("resize", size); size();

  function loop() {
    if (!visible) return;
    const t = (performance.now() - t0) / 1000;
    for (let q = 0; q < n; q++) {
      const x = base[q * 2], z = base[q * 2 + 1];
      // a "voice" envelope travelling left to right, plus slow swell
      const env = Math.exp(-Math.pow((x - ((t * 4) % 34 - 17)) / 5, 2));
      const y = Math.sin(x * 1.3 + t * 2.2) * 0.35 * (0.4 + env * 2.2) * Math.cos(z * 0.45)
              + Math.sin(z * 0.9 + t * 0.8) * 0.18;
      pos[q * 3 + 1] = y;
    }
    geo.attributes.position.needsUpdate = true;
    pts.rotation.y += ((mx * 0.35) - pts.rotation.y) * 0.04;
    cam.position.y += ((6.5 - my * 2) - cam.position.y) * 0.04;
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  }
}
