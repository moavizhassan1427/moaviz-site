// Calm 3D background for the home hero: floating chat bubbles and soft light.
// Lightweight: no model files, pauses when off-screen, static frame for reduced motion.
const canvas = document.getElementById('hero3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canvas && window.WebGLRenderingContext) {
  // Inline sizing so an old cached stylesheet can never leave it small in a corner.
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '-1', pointerEvents: 'none' });
  if (canvas.parentElement) { canvas.parentElement.style.position = 'relative'; canvas.parentElement.style.isolation = 'isolate'; canvas.parentElement.style.overflow = 'hidden'; }
  import('/js/three.module.min.js').then((THREE) => {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, window.innerWidth < 760 ? 1.25 : 1.75));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 14);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
    const warm = new THREE.PointLight(0xf26b3a, 18, 30); warm.position.set(-5, -3, 6); scene.add(warm);

    const navy = new THREE.MeshPhysicalMaterial({ color: 0x1b2a6b, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.15 });
    const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.8, transmission: 0.0 });
    const orange = new THREE.MeshPhysicalMaterial({ color: 0xf26b3a, roughness: 0.3, clearcoat: 1 });

    // A chat bubble: rounded capsule body + small tail.
    function bubble(mat, w) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, w, 8, 24), mat);
      body.rotation.z = Math.PI / 2; g.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 16), mat);
      tail.position.set(-w / 2 - 0.1, -0.5, 0); tail.rotation.z = 2.4; g.add(tail);
      // three typing dots
      for (let i = -1; i <= 1; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), mat === white ? navy : white);
        d.position.set(i * 0.32, 0, 0.55); d.userData.dot = i; g.add(d);
      }
      return g;
    }
    const items = [
      [bubble(navy, 1.6), 1.8, 2.9, -1.5],
      [bubble(white, 1.2), 5.2, -1.2, -2],
      [bubble(orange, 0.8), 6.4, -2.6, 0.5],
      [bubble(white, 0.9), 6.0, 2.6, -3],
    ];
    items.forEach(([m, x, y, z], i) => { m.position.set(x, y, z); m.userData = { x, y, z, p: i * 1.7 }; scene.add(m); });

    // Soft ring and dust particles
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.03, 12, 120), new THREE.MeshBasicMaterial({ color: 0xf26b3a, transparent: true, opacity: 0.35 }));
    ring.position.set(4, 0, -2); ring.rotation.x = 1.15; scene.add(ring);
    const pts = new THREE.BufferGeometry(); const n = 160; const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = (Math.random() - 0.3) * 18; arr[i * 3 + 1] = (Math.random() - 0.5) * 10; arr[i * 3 + 2] = -Math.random() * 8; }
    pts.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const dust = new THREE.Points(pts, new THREE.PointsMaterial({ color: 0x1b2a6b, size: 0.05, transparent: true, opacity: 0.35 }));
    scene.add(dust);

    let mx = 0, my = 0, visible = true, raf = 0;
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    function resize() {
      const r = canvas.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / Math.max(r.height, 1);
      // On narrow screens move the scene behind/right of text and shrink it.
      const narrow = r.width < 760;
      scene.position.set(narrow ? -2.6 : 2.6, narrow ? -3.2 : 0, narrow ? -4 : 0);
      camera.updateProjectionMatrix();
    }
    resize(); addEventListener('resize', resize);

    const clock = new THREE.Clock();
    function frame() {
      const t = clock.getElapsedTime();
      items.forEach(([m]) => {
        const u = m.userData;
        m.position.y = u.y + Math.sin(t * 0.6 + u.p) * 0.25;
        m.rotation.y = Math.sin(t * 0.4 + u.p) * 0.35 + mx * 0.4;
        m.rotation.x = Math.cos(t * 0.3 + u.p) * 0.12 + my * 0.2;
        m.children.forEach((c) => { if (c.userData.dot !== undefined) c.position.z = 0.55 + Math.max(0, Math.sin(t * 4 - c.userData.dot)) * 0.12; });
      });
      ring.rotation.z = t * 0.08; dust.rotation.y = t * 0.02;
      camera.position.x += (mx * 1.2 - camera.position.x) * 0.04;
      camera.position.y += (-my * 0.8 - camera.position.y) * 0.04;
      camera.lookAt(2, 0, 0);
      renderer.render(scene, camera);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) frame();
    }).observe(canvas);
    canvas.classList.add('ready');
    frame();
  }).catch(() => {});
}
