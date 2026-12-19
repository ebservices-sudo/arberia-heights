/* Arbëria Heights: interactive 3D model of one apartment, built from the same plan data as the drawings.
 * Loaded only when a visitor opens "3D". ES module; Three.js is vendored in assets/vendor. */
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const P = window.Plans;
const WALL_H = 2.7, DOOR_H = 2.1, SILL = 0.9, HEAD = 2.35, LOW_H = 0.35;
const EPS = 0.02;
const r2 = v => Math.round(v * 100) / 100;

/* ---------- procedural textures (no image downloads) ---------- */
function oakTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const plankW = 1024 / 6;                       // 6 planks per texture tile (tile = 1.2 m)
  for (let i = 0; i < 6; i++) {
    let y = -rnd() * 400;
    while (y < 1024) {
      const len = 380 + rnd() * 500, base = 176 + rnd() * 22;
      g.fillStyle = `rgb(${base + 22},${base - 6},${base - 52})`;
      g.fillRect(i * plankW, y, plankW, len);
      for (let k = 0; k < 26; k++) {           // grain
        const x = i * plankW + rnd() * plankW, a = 0.05 + rnd() * 0.08;
        g.strokeStyle = `rgba(110,72,36,${a})`; g.lineWidth = 0.6 + rnd() * 1.4;
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 6 - 3, y + len * .33, x + rnd() * 6 - 3, y + len * .66, x + rnd() * 4 - 2, y + len); g.stroke();
      }
      g.fillStyle = 'rgba(80,55,30,.35)'; g.fillRect(i * plankW, y, plankW, 2);
      y += len;
    }
    g.fillStyle = 'rgba(80,55,30,.28)'; g.fillRect(i * plankW, 0, 2, 1024);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 214 + ((i * 7 + j * 3) % 5) * 2; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- geometry helpers ---------- */
function windowsOf(room) {
  if (!['living', 'bed', 'kitchen', 'study'].includes(room.t)) return [];
  const out = [];
  room.r.forEach(r => {
    const edges = [];
    if (Math.abs(r.y) < EPS) edges.push({ v: false, c: 0, a: r.x, b: r.x + r.w });
    if (Math.abs(r.y + r.h - P.D) < EPS) edges.push({ v: false, c: P.D, a: r.x, b: r.x + r.w });
    if (Math.abs(r.x) < EPS) edges.push({ v: true, c: 0, a: r.y, b: r.y + r.h });
    if (Math.abs(r.x + r.w - P.W) < EPS) edges.push({ v: true, c: P.W, a: r.y, b: r.y + r.h });
    edges.forEach(e => {
      const L = e.b - e.a, max = room.t === 'living' ? 3.6 : 2.0, wl = Math.min(max, L - 1.0);
      if (wl < 0.8) return;
      const n = room.t === 'living' && L > 6.5 ? 2 : 1;
      for (let i = 0; i < n; i++) { const mid = e.a + L * (i + .5) / n; out.push({ v: e.v, c: e.c, a: mid - wl / 2, b: mid + wl / 2, win: true }); }
    });
  });
  return out;
}
// union of 1D intervals
function union(iv) {
  iv.sort((p, q) => p[0] - q[0]);
  const out = [];
  iv.forEach(([a, b]) => { const l = out[out.length - 1]; if (l && a <= l[1] + EPS) l[1] = Math.max(l[1], b); else out.push([a, b]); });
  return out;
}
// subtract openings from a run, return solid pieces and the openings that fall on it
function splitRun(a, b, ops) {
  const pieces = []; let cur = a;
  ops.filter(o => o.b > a + EPS && o.a < b - EPS).sort((p, q) => p.a - q.a).forEach(o => {
    const oa = Math.max(a, o.a), ob = Math.min(b, o.b);
    if (oa > cur + EPS) pieces.push({ a: cur, b: oa, full: true });
    pieces.push({ a: oa, b: ob, op: o });
    cur = Math.max(cur, ob);
  });
  if (b > cur + EPS) pieces.push({ a: cur, b: b, full: true });
  return pieces;
}

export function mount(container, layout, focusNo, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const unit = layout.units.find(u => u.no === focusNo);
  const W = P.W, D = P.D;

  /* renderer + scene */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D model of apartment ' + (opts.id || ''));
  renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6f6f4);
  scene.fog = new THREE.Fog(0xf6f6f4, 38, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;

  /* materials */
  const oakTex = oakTexture(), tileTex = tileTexture();
  const M = {
    wall: new THREE.MeshStandardMaterial({ color: 0xf1efea, roughness: 0.92 }),
    cap: new THREE.MeshStandardMaterial({ color: 0x3d3a36, roughness: 0.85 }),
    ext: new THREE.MeshStandardMaterial({ color: 0xe4ded3, roughness: 0.85 }),
    low: new THREE.MeshStandardMaterial({ color: 0xdedbd5, roughness: 1 }),
    slab: new THREE.MeshStandardMaterial({ color: 0xe9e7e2, roughness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xcfe3ea, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false }),
    frame: new THREE.MeshStandardMaterial({ color: 0x2f2f30, roughness: 0.5, metalness: 0.3 }),
    oakLight: new THREE.MeshStandardMaterial({ color: 0xd9c3a0, roughness: 0.7 }),
    oak: new THREE.MeshStandardMaterial({ color: 0xb98f5e, roughness: 0.6 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xeee8de, roughness: 0.95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.35 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xd9d3c8, roughness: 1 }),
    fabricDark: new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xcdcac3, roughness: 0.5 })
  };
  const floorMat = (r, kind) => {
    const tex = (kind === 'tile' ? tileTex : oakTex).clone(); tex.needsUpdate = true;
    const s = kind === 'tile' ? 0.6 * 4 : 1.2;
    tex.repeat.set(r.w / s, r.h / s);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'tile' ? 0.45 : 0.62 });
  };

  const root = new THREE.Group(); scene.add(root);
  const walls = new THREE.Group(); root.add(walls);
  const furn = new THREE.Group(); root.add(furn);
  const box = (w, h, d, mat, x, y, z, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m;
  };

  /* slab: the whole floor plate, so the apartment sits on its floor */
  const slab = box(W + 0.6, 0.3, D + 0.6, M.slab, W / 2, -0.16, D / 2, false); root.add(slab);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: 0.12 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, -0.32, D / 2); ground.receiveShadow = true; root.add(ground);

  /* floors of the focus unit */
  unit.rooms.forEach(rm => rm.r.forEach(r => {
    const kind = rm.t === 'bath' || rm.t === 'store' ? 'tile' : 'oak';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), floorMat(r, kind));
    m.rotation.x = -Math.PI / 2; m.position.set(r.x + r.w / 2, 0.005, r.y + r.h / 2); m.receiveShadow = true; root.add(m);
  }));
  /* balconies */
  unit.balconies.forEach(b => {
    const r = b.r;
    root.add(box(r.w, 0.14, r.h, M.slab, r.x + r.w / 2, -0.07, r.y + r.h / 2));
    const edges = [];
    if (r.y < -EPS) edges.push([r.x, r.y, r.x + r.w, r.y]);
    if (r.y + r.h > D + EPS) edges.push([r.x, r.y + r.h, r.x + r.w, r.y + r.h]);
    if (r.x < -EPS) edges.push([r.x, r.y, r.x, r.y + r.h]);
    if (r.x + r.w > W + EPS) edges.push([r.x + r.w, r.y, r.x + r.w, r.y + r.h]);
    // short sides
    if (r.y < -EPS || r.y + r.h > D + EPS) { edges.push([r.x, r.y, r.x, r.y + r.h]); edges.push([r.x + r.w, r.y, r.x + r.w, r.y + r.h]); }
    else { edges.push([r.x, r.y, r.x + r.w, r.y]); edges.push([r.x, r.y + r.h, r.x + r.w, r.y + r.h]); }
    edges.forEach(([x1, z1, x2, z2]) => {
      const len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.2) return;
      const g = box(x2 === x1 ? 0.02 : len, 1.0, x2 === x1 ? len : 0.02, M.glass, (x1 + x2) / 2, 0.55, (z1 + z2) / 2, false);
      g.renderOrder = 2; root.add(g);
      root.add(box(x2 === x1 ? 0.05 : len, 0.04, x2 === x1 ? len : 0.05, M.frame, (x1 + x2) / 2, 1.06, (z1 + z2) / 2));
    });
  });

  /* walls: gather every edge per line, union them, cut the openings */
  function buildWalls(units, height, focus) {
    const lines = new Map();
    const add = (v, c, a, b, t) => {
      const key = (v ? 'v' : 'h') + r2(c); if (!lines.has(key)) lines.set(key, { v, c: r2(c), iv: [], t: 0 });
      const L = lines.get(key); L.iv.push([Math.min(a, b), Math.max(a, b)]);
      const onEnv = (v && (Math.abs(c) < EPS || Math.abs(c - W) < EPS)) || (!v && (Math.abs(c) < EPS || Math.abs(c - D) < EPS));
      L.t = Math.max(L.t, onEnv ? 0.36 : t);
    };
    units.forEach(u => {
      u.rooms.forEach(rm => rm.r.forEach(r => {
        add(false, r.y, r.x, r.x + r.w, 0.12); add(false, r.y + r.h, r.x, r.x + r.w, 0.12);
        add(true, r.x, r.y, r.y + r.h, 0.12); add(true, r.x + r.w, r.y, r.y + r.h, 0.12);
      }));
      const o = u.outline;
      for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; if (Math.abs(p[0] - q[0]) < EPS) add(true, p[0], p[1], q[1], 0.22); else add(false, p[1], p[0], q[0], 0.22); }
    });
    const ops = [];
    if (focus) {
      focus.doors.forEach(d => ops.push({ v: d.v, c: d.c, a: Math.min(d.a, d.b), b: Math.max(d.a, d.b), door: true }));
      focus.open.forEach(d => ops.push({ v: d.v, c: d.c, a: Math.min(d.a, d.b), b: Math.max(d.a, d.b), pass: true }));
      focus.rooms.forEach(rm => windowsOf(rm).forEach(w => ops.push(w)));
    }
    const out = [];
    lines.forEach(L => {
      union(L.iv).forEach(([a, b]) => {
        const myOps = ops.filter(o => o.v === L.v && Math.abs(o.c - L.c) < 0.05);
        splitRun(a, b, myOps).forEach(pc => {
          const len = pc.b - pc.a, mid = (pc.a + pc.b) / 2;
          const place = (y0, y1, mat) => {
            const h = y1 - y0; if (h <= 0.01) return;
            const m = L.v ? box(L.t, h, len + (pc.full ? L.t * .0 : 0), mat, L.c, y0 + h / 2, mid) : box(len, h, L.t, mat, mid, y0 + h / 2, L.c);
            m.userData.wall = true; out.push(m);
          };
          const mat = L.t > 0.3 ? M.ext : (height < 1 ? M.low : M.wall);
          if (pc.full) place(0, height, mat);
          else if (pc.op.door || pc.op.pass) { if (height > 1) place(pc.op.pass ? 2.3 : DOOR_H, height, mat); }
          else if (pc.op.win) {
            place(0, SILL, mat); place(HEAD, height, mat);
            // glass + frame
            const gl = L.v ? box(0.03, HEAD - SILL, len, M.glass, L.c, (SILL + HEAD) / 2, mid, false) : box(len, HEAD - SILL, 0.03, M.glass, mid, (SILL + HEAD) / 2, L.c, false);
            gl.renderOrder = 2; out.push(gl);
            const fr = L.v ? box(0.08, 0.05, len, M.frame, L.c, SILL + 0.025, mid) : box(len, 0.05, 0.08, M.frame, mid, SILL + 0.025, L.c);
            out.push(fr);
          }
        });
      });
    });
    return out;
  }
  const others = layout.units.filter(u => u.no !== focusNo);
  buildWalls(others, LOW_H, null).forEach(m => { m.material = M.low; root.add(m); });
  const focusWalls = buildWalls([unit], WALL_H, unit);
  // dark caps on the focus walls read like the poché of the drawing
  focusWalls.forEach(m => {
    if (m.material === M.glass || m.material === M.frame) { walls.add(m); return; }
    m.material = [m.material, m.material, M.cap, m.material, m.material, m.material];
    walls.add(m);
  });
  // core as a low block, for orientation
  root.add(box(6, LOW_H, 5, M.low, 13 + 3, LOW_H / 2, 6 + 2.5));

  /* furniture */
  unit.furn.forEach(o => {
    if (!o.z) return;
    const mat = M[o.m] || M.white, h = o.z[1] - o.z[0];
    let mesh;
    if (o.k === 'rect') mesh = box(o.w, h, o.h, mat, o.x + o.w / 2, o.z[0] + h / 2, o.y + o.h / 2);
    else { mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, 28), mat); mesh.scale.set(o.rx, 1, o.ry); mesh.position.set(o.cx, o.z[0] + h / 2, o.cy); mesh.castShadow = mesh.receiveShadow = true; }
    // table tops get legs
    if (o.m === 'oak' && o.z[0] > 0.6 && o.k === 'rect') {
      [[0.08, 0.08], [o.w - 0.08, 0.08], [0.08, o.h - 0.08], [o.w - 0.08, o.h - 0.08]].forEach(([lx, lz]) => furn.add(box(0.05, o.z[0], 0.05, M.oak, o.x + lx, o.z[0] / 2, o.y + lz)));
    }
    furn.add(mesh);
  });
  // pendant lights over tables and a soft glow, for warmth
  unit.furn.filter(o => o.m === 'oak' && o.z && o.z[0] > 0.6 && o.w * o.h > 1).forEach(o => {
    const cx = o.x + o.w / 2, cz = o.y + o.h / 2;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 24, 1, true), M.frame); shade.position.set(cx, 1.75, cz); furn.add(shade);
    const pl = new THREE.PointLight(0xffd7a8, 1.2, 4, 2); pl.position.set(cx, 1.6, cz); furn.add(pl);
  });

  /* lights */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d1c4, 0.42));
  const sun = new THREE.DirectionalLight(0xffecd2, 2.9);
  sun.position.set(-14, 22, 26); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80;
  sun.target.position.set(W / 2, 0, D / 2); scene.add(sun, sun.target);

  /* camera, framed on the unit */
  const xs = unit.outline.map(p => p[0]), zs = unit.outline.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  const target = new THREE.Vector3(cx, 0.6, cz);
  // look from the side that faces the outside of the plate, so the view lands on the windows' side
  const ox = cx < W / 2 ? -1 : 1, oz = cz < D / 2 ? -1 : 1;
  const rest = new THREE.Vector3(cx + ox * span * 1.3, span * 1.05 + 4, cz + oz * span * 1.5 + 4);
  // tall screens need the camera further back to fit the apartment
  const asp = (container.clientWidth || 1) / (container.clientHeight || 1);
  if (asp < 1.1) rest.sub(target).multiplyScalar(1 + (1.1 - asp) * 1.2).add(target);
  const start = rest.clone().add(new THREE.Vector3(ox * 6, 9, oz * 6));
  camera.position.copy(reduce ? rest : start);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target); controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = 1.32; controls.minDistance = 5; controls.maxDistance = 45;
  controls.enablePan = true; controls.screenSpacePanning = true; controls.zoomSpeed = 0.7;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.35;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  /* build-up animation: walls rise, furniture settles, camera glides in */
  const t0 = performance.now(), DUR = reduce ? 0 : 1700;
  walls.children.forEach((m, i) => { m.userData.y = m.position.y; m.userData.h = m.scale.y; });
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  function intro(now) {
    if (!DUR) return 1;
    const k = Math.min(1, (now - t0) / DUR), e = easeOut(k);
    walls.children.forEach(m => { const g = m.geometry.parameters.height, base = m.userData.y - g / 2; m.scale.y = Math.max(0.001, e); m.position.y = base * e + g * e / 2; });
    furn.children.forEach(m => { m.visible = k > 0.45; });
    camera.position.lerpVectors(start, rest, easeOut(Math.min(1, (now - t0) / (DUR + 500))));
    return k;
  }

  /* size + loop (rests when hidden) */
  function resize() {
    const w = container.clientWidth, h = container.clientHeight || Math.round(w * 0.62);
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  let visible = true, raf = 0, introDone = !DUR;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); });
  io.observe(container);
  function loop(now) {
    raf = 0;
    if (!introDone) introDone = intro(now) >= 1 && (now - t0) > DUR + 500;
    controls.update();
    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  const onVis = () => { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', onVis);

  return {
    reset() { controls.autoRotate = false; camera.position.copy(rest); controls.target.copy(target); controls.update(); },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      Object.values(M).forEach(m => m.dispose()); oakTex.dispose(); tileTex.dispose(); pmrem.dispose();
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
