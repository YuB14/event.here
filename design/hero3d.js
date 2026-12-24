/* Adegan 3D hero: tiket yang mengikuti kursor, tersobek saat digulir atau ditekan.
   Di aplikasi asli, bagian ini menjadi satu komponen React Three Fiber. */
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

async function startHero(hero, isPaused) {
  const T = await import(THREE_URL);
  await Promise.all([document.fonts.load("800 90px Anybody"), document.fonts.load("600 30px Geist")]).catch(() => {});
  if (!hero.isConnected) return null;
  const stage = hero.querySelector(".stage"), canvas = hero.querySelector("canvas");
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 60);
  cam.position.z = 14;
  scene.add(new T.HemisphereLight(0xffffff, 0xffb0a0, 2.1));
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 5, 8); scene.add(key);

  /* Bentuk tiket: sudut membulat dengan takik setengah lingkaran di garis sobek. */
  const H = 2.6, R = 0.2, N = 0.22;
  const piece = (w, notchRight) => {
    const s = new T.Shape(), h = H / 2;
    if (notchRight) {
      s.moveTo(R, -h); s.lineTo(w - N, -h); s.absarc(w, -h, N, Math.PI, Math.PI / 2, true); s.lineTo(w, h - N);
      s.absarc(w, h, N, -Math.PI / 2, -Math.PI, true); s.lineTo(R, h); s.absarc(R, h - R, R, Math.PI / 2, Math.PI, false);
      s.lineTo(0, -h + R); s.absarc(R, -h + R, R, Math.PI, Math.PI * 1.5, false);
    } else {
      s.moveTo(N, -h); s.lineTo(w - R, -h); s.absarc(w - R, -h + R, R, -Math.PI / 2, 0, false); s.lineTo(w, h - R);
      s.absarc(w - R, h - R, R, 0, Math.PI / 2, false); s.lineTo(N, h); s.absarc(0, h, N, 0, -Math.PI / 2, true);
      s.lineTo(0, -h + N); s.absarc(0, -h, N, Math.PI / 2, 0, true);
    }
    return s;
  };
  const tex = (w, draw) => {
    const c = document.createElement("canvas"); c.width = w * 256; c.height = H * 256;
    draw(c.getContext("2d"), c.width, c.height);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const build = (w, right, front, back) => {
    const g = new T.Group(), shape = piece(w, right), d = 0.09;
    g.add(new T.Mesh(new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 }), new T.MeshStandardMaterial({ color: CREAM, roughness: 0.6 })));
    [[front, 1], [back, -1]].forEach(([t, dir]) => {
      const f = new T.ShapeGeometry(shape, 20), p = f.attributes.position, uv = f.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, dir > 0 ? p.getX(i) / w : 1 - p.getX(i) / w, p.getY(i) / H + 0.5);
      const m = new T.Mesh(f, new T.MeshStandardMaterial({ map: t, roughness: 0.5, side: dir > 0 ? T.FrontSide : T.BackSide }));
      m.position.z = dir > 0 ? d + 0.024 : -0.024; g.add(m);
    });
    return g;
  };
  const label = (x, s, px, y, size, w = 800, font = "Anybody") => { x.font = `${w} ${size}px ${font}`; x.fillText(s, px, y); };
  const mainFront = tex(4.2, (x, w, h) => {
    x.fillStyle = YELLOW; x.fillRect(0, 0, w, h);
    x.fillStyle = PINK; x.beginPath(); x.arc(w * 0.78, h * 0.72, h * 0.52, 0, 7); x.fill();
    x.fillStyle = CORAL; x.beginPath(); x.arc(w * 0.78, h * 0.72, h * 0.33, 0, 7); x.fill();
    x.fillStyle = INK;
    for (let i = 0; i < 11; i++) { const b = 30 + Math.abs(Math.sin(i * 0.9 + 1)) * 190; x.beginPath(); x.roundRect(w * 0.56 + i * 40, h * 0.72 - b / 2, 20, b, 10); x.fill(); }
    label(x, "SENJA", 60, 190, 150, 900); label(x, "BERSUARA", 60, 318, 112, 900);
    label(x, "Amfiteater Bukit Utara", 64, 420, 38, 600, "Geist"); label(x, "Pintu dibuka 16.00 WIB", 64, 474, 38, 600, "Geist");
    x.fillRect(60, h - 124, 250, 68); x.fillStyle = YELLOW; label(x, "TIKET DEMO", 84, h - 77, 32, 700, "Geist");
  });
  const stubFront = tex(1.5, (x, w, h) => {
    x.fillStyle = CREAM; x.fillRect(0, 0, w, h); x.fillStyle = INK;
    const n = 13, c = 20, ox = (w - n * c) / 2, oy = 84;
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const finder = [[0, 0], [n - 5, 0], [0, n - 5]].find(([a, b]) => q >= a && q < a + 5 && r >= b && r < b + 5);
      const on = finder ? Math.max(Math.abs(q - finder[0] - 2), Math.abs(r - finder[1] - 2)) !== 1 : (r * 7 + q * 11 + r * q) % 5 < 2;
      if (on) x.fillRect(ox + q * c, oy + r * c, c, c);
    }
    x.textAlign = "center"; label(x, "MASUK", w / 2, 442, 72, 900); label(x, "Satu orang", w / 2, 500, 34, 600, "Geist"); label(x, "Bukan tiket asli", w / 2, h - 70, 30, 600, "Geist");
  });
  const plain = (w, a, b) => tex(w, (x, cw, ch) => {
    x.fillStyle = a; x.fillRect(0, 0, cw, ch); x.fillStyle = b;
    for (let r = 0; r < 9; r++) for (let q = 0; q < cw / 80; q++) { x.beginPath(); x.arc(40 + q * 80 + (r % 2) * 40, 40 + r * 76, 11, 0, 7); x.fill(); }
  });
  const ticket = new T.Group(), body = build(4.2, true, mainFront, plain(4.2, PLUM, PINK)), stub = build(1.5, false, stubFront, plain(1.5, PINK, PLUM));
  body.position.x = -2.85; ticket.add(body, stub); scene.add(ticket);

  /* Serpihan kertas: satu InstancedMesh supaya hanya satu draw call. */
  const SMALL = innerWidth < 860, COUNT = SMALL ? 26 : 80, dummy = new T.Object3D();
  const bits = new T.InstancedMesh(new T.BoxGeometry(0.2, 0.12, 0.015), new T.MeshStandardMaterial({ roughness: 0.6 }), COUNT);
  const colors = [SMALL ? CREAM : INK, YELLOW, PINK, CREAM].map((c) => new T.Color(c));
  const P = Array.from({ length: COUNT }, (_, i) => {
    bits.setColorAt(i, colors[i % 4]);
    return { x: SMALL ? (Math.random() - 0.5) * 7 : Math.random() * 11 - 1, // Di desktop, jauhkan dari teks di kiri.
       y: (Math.random() - 0.5) * 11, z: -Math.random() * 6 - 1, s: 0.5 + Math.random(), r: Math.random() * 6, v: 0.15 + Math.random() * 0.35, bx: 0, by: 0 };
  });
  scene.add(bits);

  const home = { x: 0, y: 0, s: 1 };
  const resize = () => {
    const a = hero.getBoundingClientRect(), b = stage.getBoundingClientRect();
    if (!a.width) return;
    renderer.setSize(a.width, a.height, false); cam.aspect = a.width / a.height; cam.updateProjectionMatrix();
    const vh = 2 * cam.position.z * Math.tan((cam.fov * Math.PI) / 360), u = vh / a.height;
    home.x = (b.left + b.width / 2 - a.left - a.width / 2) * u; home.y = -(b.top + b.height / 2 - a.top - a.height / 2) * u;
    home.s = Math.min((b.width * u) / 6.3, (b.height * u) / 4.4);
  };
  const ro = new ResizeObserver(resize); ro.observe(hero); resize();

  let px = 0, py = 0, rx = 0, ry = 0, tear = 0, torn = 0, spin = 0, time = 0, last = 0, seen = true, raf = 0, stop = false;
  const move = (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener("pointermove", move, { passive: true });
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; kick(); }); io.observe(hero);
  document.addEventListener("visibilitychange", kick);

  function frame(now) {
    raf = 0;
    if (stop) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!isPaused()) time += dt;
    const scroll = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / (hero.offsetHeight * 0.7)));
    const k = 1 - Math.exp(-dt * 6);
    rx += (py * 0.22 - rx) * k; ry += (px * 0.42 - ry) * k;
    tear += (Math.max(torn, scroll) - tear) * k; spin *= Math.exp(-dt * 2.2);
    ticket.position.set(home.x, home.y + Math.sin(time * 1.1) * 0.13 + scroll * 1.4, 0);
    ticket.scale.setScalar(home.s);
    ticket.rotation.set(rx + 0.1 + Math.sin(time * 0.7) * 0.05, ry - 0.3 + spin, 0.14 + Math.sin(time * 0.9) * 0.035);
    stub.position.set(1.35 + tear * 0.75, -tear * 0.5, tear * 0.55); stub.rotation.set(tear * 0.25, -tear * 0.5, -tear * 0.42);
    P.forEach((p, i) => {
      p.bx *= Math.exp(-dt * 1.3); p.by *= Math.exp(-dt * 1.3);
      const y = ((((p.y - time * p.v + 6) % 12) + 12) % 12) - 6;
      dummy.position.set(p.x + Math.sin(time * 0.5 + p.r) * 0.35 + p.bx, y + p.by, p.z);
      dummy.rotation.set(time * p.v * 2 + p.r, time * p.v * 1.4, p.r); dummy.scale.setScalar(p.s); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix);
    });
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam); kick();
  }
  function kick() { if (!raf && !stop && seen && !document.hidden && !(isPaused() && frozen())) { raf = requestAnimationFrame(frame); } }
  const frozen = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  last = performance.now(); kick(); hero.classList.add("has3d");
  return {
    tear() { torn = torn ? 0 : 1; spin = torn ? Math.PI * 2 : 0; if (torn) P.forEach((p) => { p.bx = (home.x - p.x) * -0.5 + (Math.random() - 0.5) * 5; p.by = Math.random() * 5; }); kick(); return !!torn; },
    kick,
    dispose() {
      stop = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", kick);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); renderer.dispose();
    },
  };
}
