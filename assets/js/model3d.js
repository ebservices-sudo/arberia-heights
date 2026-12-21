/* Arbëria Heights: the apartment in 3D, built from the same plan data as the drawings.
 * It opens as the flat plan seen from above, then the walls rise, the furniture settles
 * and the camera tilts into a three-quarter view. Drag to turn, scroll or pinch to zoom.
 * ES module, loaded only when someone opens an apartment. Three.js is vendored in assets/vendor. */
import * as THREE from '../vendor/three.module.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { EffectComposer } from '../vendor/EffectComposer.js';
import { RenderPass } from '../vendor/RenderPass.js';
import { GTAOPass } from '../vendor/GTAOPass.js';
import { OutputPass } from '../vendor/OutputPass.js';

const P = window.Plans;
const WALL_H = 2.5, CUT_H = 1.15, DOOR_H = 2.1, SILL = 0.85, HEAD = 2.3, EPS = 0.02;
const r2 = v => Math.round(v * 100) / 100;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const back = t => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clamp01 = v => Math.max(0, Math.min(1, v));

/* ---------- textures, drawn once in a canvas (no downloads) ---------- */
function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const oakTex = () => canvasTex(1024, (g, S) => {
  const rnd = rng(11), n = 6, pw = S / n;                 // 6 planks per 1.2 m tile
  for (let i = 0; i < n; i++) {
    let y = -rnd() * 500;
    while (y < S) {
      const len = 420 + rnd() * 520, l = 0.92 + rnd() * 0.12;
      g.fillStyle = `rgb(${Math.round(214 * l)},${Math.round(188 * l)},${Math.round(153 * l)})`;
      g.fillRect(i * pw, y, pw, len);
      for (let k = 0; k < 40; k++) {
        const x = i * pw + rnd() * pw, a = 0.03 + rnd() * 0.07;
        g.strokeStyle = `rgba(120,84,48,${a})`; g.lineWidth = 0.5 + rnd() * 1.6;
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 8 - 4, y + len * .33, x + rnd() * 8 - 4, y + len * .66, x + rnd() * 4 - 2, y + len); g.stroke();
      }
      if (rnd() < .35) { g.fillStyle = 'rgba(110,70,35,.10)'; g.beginPath(); g.ellipse(i * pw + pw * (.3 + rnd() * .4), y + len * rnd(), 5 + rnd() * 6, 12 + rnd() * 10, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(70,48,26,.38)'; g.fillRect(i * pw, y, pw, 1.5);
      y += len;
    }
    g.fillStyle = 'rgba(70,48,26,.32)'; g.fillRect(i * pw, 0, 1.5, S);
  }
});
const stoneTex = () => canvasTex(1024, (g, S) => {
  const rnd = rng(5), n = 2;                              // 2 x 2 tiles of 60 cm per 1.2 m tile
  g.fillStyle = '#cfcac2'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const v = 226 + Math.round(rnd() * 8);
    g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(i * S / n + 3, j * S / n + 3, S / n - 6, S / n - 6);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(150,140,125,${rnd() * .07})`; g.fillRect(i * S / n + rnd() * S / n, j * S / n + rnd() * S / n, 2 + rnd() * 3, 2 + rnd() * 3); }
  }
});
const deckTex = () => canvasTex(512, (g, S) => {
  const rnd = rng(3); g.fillStyle = '#8a8178'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) { const v = 150 + rnd() * 18; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(0, i * S / 8 + 2, S, S / 8 - 4); }
});
const RUG_CANVAS = new Map();   // the woven pattern is drawn once per colour pair, then reused by every rug on every floor
const rugTex = (c1, c2) => {
  const key = c1 + c2; let cv = RUG_CANVAS.get(key);
  if (!cv) { cv = rugTexDraw(c1, c2).image; RUG_CANVAS.set(key, cv); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
};
const rugTexDraw = (c1, c2) => canvasTex(256, (g, S) => {
  const rnd = rng(9); g.fillStyle = c1; g.fillRect(0, 0, S, S);
  // speckle through pixel data (fast) instead of thousands of fillRect calls
  const im = g.getImageData(0, 0, S, S), d = im.data;
  for (let k = 0; k < d.length; k += 4) { const n = (rnd() - .5) * 14; d[k] += n; d[k + 1] += n; d[k + 2] += n; }
  g.putImageData(im, 0, 0);
  g.strokeStyle = c2; g.lineWidth = 5; g.strokeRect(13, 13, S - 26, S - 26);
}, false);
const bgTex = () => canvasTex(512, (g, S) => {
  const r = g.createRadialGradient(S * .5, S * .42, S * .05, S * .5, S * .5, S * .75);
  r.addColorStop(0, '#26303f'); r.addColorStop(.55, '#182030'); r.addColorStop(1, '#0d131d');
  g.fillStyle = r; g.fillRect(0, 0, S, S);
}, false);

const GEO_CACHE = new Map();
/* ---------- small geometry helpers ---------- */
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
function union(iv) {
  iv.sort((p, q) => p[0] - q[0]);
  const out = [];
  iv.forEach(([a, b]) => { const l = out[out.length - 1]; if (l && a <= l[1] + EPS) l[1] = Math.max(l[1], b); else out.push([a, b]); });
  return out;
}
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

export function mount(container, layout, unitNo, opts = {}) {
  performance.mark('m3-start');
  let shadowDirty = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  // one apartment, or (unitNo == null) the whole floor: every apartment, the core, all balconies
  const floorMode = unitNo == null;
  const units = floorMode ? layout.units : [layout.units.find(u => u.no === unitNo)];
  const unit = units[0];
  const unionBox = list => { const bs = list.map(u => P.unitBox(u, true)); const x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), x1 = Math.max(...bs.map(b => b.x + b.w)), y1 = Math.max(...bs.map(b => b.y + b.h)); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };

  /* renderer */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: floorMode, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', floorMode ? '3D model of floor ' + (opts.floor || '') : '3D model of apartment ' + (opts.id || ''));

  const scene = new THREE.Scene();
  // the floor is drawn on a clear canvas, so the page's own night backdrop runs straight through behind it
  const bg = floorMode ? null : bgTex(); scene.background = bg; if (floorMode) renderer.setClearColor(0x000000, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture; scene.environmentIntensity = 0.42;

  /* materials */
  const std = (color, roughness = .8, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness }, extra));
  // real material textures (made for this site), loaded once; the model redraws when they arrive
  const texBase = new URL('../img/', import.meta.url).href;
  const loader = new THREE.TextureLoader();
  const ld = (name, mirror) => { const t = loader.load(texBase + 'tex-' + name + '.jpg', () => { dirty = true; kick(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; return t; };
  const oak = ld('oak', true), stone = ld('stone'), deck = ld('deck', true), walnutT = ld('walnut', true), whiteoakT = ld('whiteoak', true), linenT = ld('linen');
  linenT.repeat.set(3, 3);
  const M = {
    wall: std(0xf1efea, .9), cap: std(0xc9c4bc, .95), skirt: std(0xffffff, .5), plinth: std(0xe6e2da, 1),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xe6f1f4, roughness: .03, metalness: 0, transparent: true, opacity: .22, depthWrite: false, envMapIntensity: 2, clearcoat: 1 }),
    frame: std(0xa3a5a8, .35, { metalness: .6 }), rail: std(0xc9cbce, .3, { metalness: .7 }),
    oakWood: std(0xffffff, .55, { map: walnutT }), oakLight: std(0xffffff, .6, { map: whiteoakT }), walnut: std(0xffffff, .5, { map: walnutT }),
    lacquer: std(0xefece6, .38), counter: std(0xdcd8d0, .22), black: std(0x1f1f20, .35, { metalness: .2 }),
    ceramic: std(0xfafaf8, .14), steel: std(0x9c9c9a, .3, { metalness: .8 }),
    linen: std(0xffffff, .95, { map: linenT }), duvet: std(0xf4efe6, .95, { map: linenT }), sofa: std(0xe4dccf, 1, { map: linenT }), sofaDark: std(0x8f877b, 1),
    sage: std(0x93a08a, 1), clay: std(0xc08b6c, 1), ink: std(0x3f4a56, 1),
    leaf: std(0x5d7a4c, .8, { flatShading: true }), leaf2: std(0x48653c, .8, { flatShading: true }), pot: std(0xd8cfc2, .7),
    mirror: std(0xeef2f4, .04, { metalness: 1 }),
    water: std(0xdde8eb, .1),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff1da, emissive: 0xffd9a0, emissiveIntensity: .9, roughness: 1 }),
    floorOak: null, floorStone: null, deck: std(0xffffff, .8, { map: deck })
  };
  M.floorOak = std(0xffffff, .48, { map: oak }); M.floorStone = std(0xffffff, .3, { map: stone });

  const root = new THREE.Group(); scene.add(root);
  const walls = new THREE.Group(); root.add(walls);
  const furn = new THREE.Group(); root.add(furn);
  const geoms = new Set();
  const mesh = (geo, mat, x, y, z, cast = true) => { geoms.add(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
  // identical parts share one geometry (chairs, legs, cushions repeat dozens of times on a floor); the cache lives for the page
  const q = v => Math.round(v * 1000);
  const shared = (key, make) => { let g = GEO_CACHE.get(key); if (!g) { g = make(); GEO_CACHE.set(key, g); } return g; };
  const RSEG = floorMode ? 2 : 3, CSEG = floorMode ? 14 : 28;
  const box = (w, h, d, mat, x, y, z, cast) => mesh(shared('b' + q(w) + ',' + q(h) + ',' + q(d), () => new THREE.BoxGeometry(w, h, d)), mat, x, y, z, cast);
  const rbox = (w, h, d, mat, x, y, z, r = .04, cast) => { const rr = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); return mesh(shared('r' + RSEG + ',' + q(w) + ',' + q(h) + ',' + q(d) + ',' + q(rr), () => new RoundedBoxGeometry(w, h, d, RSEG, rr)), mat, x, y, z, cast); };
  const cyl = (rt, rb, h, mat, x, y, z, seg = 28) => { const sg = Math.min(seg, CSEG); return mesh(shared('c' + q(rt) + ',' + q(rb) + ',' + q(h) + ',' + sg, () => new THREE.CylinderGeometry(rt, rb, h, sg)), mat, x, y, z); };
  // a piece of furniture: a group placed at its footprint, so it can pop in from its own base
  const piece = (cx, cz) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); furn.add(g); return g; };
  const add = (g, m) => { m.position.x -= g.position.x; m.position.z -= g.position.z; g.add(m); return m; };

  /* ---------- footprint, slab, floors ---------- */
  const bb = floorMode ? unionBox(units) : P.unitBox(unit, true), ub = floorMode ? { x: 0, y: 0, w: P.W, h: P.D } : P.unitBox(unit, false);
  const cx = ub.x + ub.w / 2, cz = ub.y + ub.h / 2;
  const hitByUnit = {}, floorsByUnit = {};
  units.forEach(u => {
    const shape = new THREE.Shape(u.outline.map(p => new THREE.Vector2(p[0], -p[1])));
    const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: .26, bevelEnabled: false }); slabGeo.rotateX(-Math.PI / 2);
    root.add(mesh(slabGeo, M.plinth, 0, -.265, 0, false));
    if (floorMode) {   // invisible volume per apartment: what the pointer hits
      const hg = new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: false }); hg.rotateX(-Math.PI / 2);
      const hm = mesh(hg, M.plinth, 0, 0, 0, false); hm.visible = false; hm.castShadow = false; hm.userData.unit = u.no; root.add(hm); hitByUnit[u.no] = hm;
    }
  });
  if (floorMode) {   // the core: lobby floor, lifts and stairs as one calm block
    const lob = layout.lobby, C = P.CORE;
    const lg = new THREE.PlaneGeometry(lob.w, lob.h); lg.rotateX(-Math.PI / 2);
    root.add(mesh(lg, std(0xe9e5de, .9), lob.x + lob.w / 2, .003, lob.y + lob.h / 2, false));
    root.add(box(lob.w, .26, lob.h, M.plinth, lob.x + lob.w / 2, -.135, lob.y + lob.h / 2, false));
    root.add(rbox(C.w, 1.15, C.h, std(0xd8d3ca, .9), C.x + C.w / 2, .575, C.y + C.h / 2, .03));
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: .45 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx, -.27, cz); ground.receiveShadow = true; root.add(ground); geoms.add(ground.geometry);
  const poolTex = canvasTex(256, (g, S) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(255,248,236,.16)'); r.addColorStop(.6, 'rgba(255,248,236,.05)'); r.addColorStop(1, 'rgba(255,248,236,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); }, false);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.scale.set(Math.max(bb.w, bb.h) * 2.2, Math.max(bb.w, bb.h) * 2.2, 1); pool.position.set(bb.x + bb.w / 2, -.29, bb.y + bb.h / 2); pool.userData.noAO = true; root.add(pool); geoms.add(pool.geometry);

  const wetRoom = t => t === 'bath' || t === 'store';
  units.forEach(u => { floorsByUnit[u.no] = []; u.rooms.forEach(rm => rm.r.forEach(r => {
    const mat = (wetRoom(rm.t) ? M.floorStone : M.floorOak).clone();
    mat.map = mat.map.clone(); mat.map.needsUpdate = true; const ts = wetRoom(rm.t) ? 1.2 : 1.6; mat.map.repeat.set(r.w / ts, r.h / ts);
    const g = new THREE.PlaneGeometry(r.w, r.h); g.rotateX(-Math.PI / 2);
    root.add(mesh(g, mat, r.x + r.w / 2, .004, r.y + r.h / 2, false)); floorsByUnit[u.no].push(mat);
  })); });

  /* ---------- balconies: deck, glass rail, a plant and two chairs ---------- */
  const W = P.W, D = P.D;
  units.flatMap(u => u.balconies).forEach(b => {
    const r = b.r;
    root.add(box(r.w, .16, r.h, M.plinth, r.x + r.w / 2, -.08 - .03, r.y + r.h / 2, false));
    const dk = M.deck.clone(); dk.map = deck.clone(); dk.map.needsUpdate = true; dk.map.repeat.set(r.w / 1.2, r.h / 1.2);
    const dg = new THREE.PlaneGeometry(r.w - .06, r.h - .06); dg.rotateX(-Math.PI / 2);
    root.add(mesh(dg, dk, r.x + r.w / 2, -.025, r.y + r.h / 2, false));
    const out = [];
    const north = r.y < -EPS, south = r.y + r.h > D + EPS, west = r.x < -EPS, east = r.x + r.w > W + EPS;
    if (north) out.push([r.x, r.y, r.x + r.w, r.y]); if (south) out.push([r.x, r.y + r.h, r.x + r.w, r.y + r.h]);
    if (west) out.push([r.x, r.y, r.x, r.y + r.h]); if (east) out.push([r.x + r.w, r.y, r.x + r.w, r.y + r.h]);
    if (north || south) out.push([r.x, r.y, r.x, r.y + r.h], [r.x + r.w, r.y, r.x + r.w, r.y + r.h]);
    else out.push([r.x, r.y, r.x + r.w, r.y], [r.x, r.y + r.h, r.x + r.w, r.y + r.h]);
    out.forEach(([x1, z1, x2, z2]) => {
      const len = Math.hypot(x2 - x1, z2 - z1); if (len < .2) return;
      const v = x1 === x2, mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      const g = box(v ? .02 : len, .95, v ? len : .02, M.glass, mx, .5, mz, false); g.userData.noAO = true; g.renderOrder = 2; root.add(g);
      root.add(box(v ? .03 : len + .01, .025, v ? len + .01 : .03, M.rail, mx, .99, mz));
    });
    // furnish only proper balconies
    const along = r.w >= r.h, depth = along ? r.h : r.w, length = along ? r.w : r.h;
    if (depth >= 1.35 && length >= 3) {
      const g = piece(r.x + r.w / 2, r.y + r.h / 2);
      const tx = r.x + r.w / 2 + (along ? length * .2 : 0), tz = r.y + r.h / 2 + (along ? 0 : length * .2);
      add(g, cyl(.28, .28, .03, M.black, tx, .72, tz)); add(g, cyl(.025, .025, .7, M.black, tx, .36, tz)); add(g, cyl(.18, .18, .02, M.black, tx, .01, tz));
      [-1, 1].forEach(s => {
        const qx = tx + (along ? s * .62 : 0), qz = tz + (along ? 0 : s * .62);
        add(g, rbox(.46, .05, .46, M.walnut, qx, .45, qz, .02));
        add(g, rbox(along ? .05 : .44, .42, along ? .44 : .05, M.walnut, qx + (along ? s * .21 : 0), .68, qz + (along ? 0 : s * .21), .02));
        [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].forEach(([lx, lz]) => add(g, box(.03, .45, .03, M.black, qx + lx, .22, qz + lz)));
      });
      plant(r.x + (along ? .45 : r.w / 2), r.y + (along ? r.h / 2 : .45), .8);
    }
  });

  /* ---------- walls: every edge on a line, unioned, openings cut ---------- */
  const lines = new Map();
  const addEdge = (v, c, a, b, t) => {
    const key = (v ? 'v' : 'h') + r2(c); if (!lines.has(key)) lines.set(key, { v, c: r2(c), iv: [], t: 0 });
    const L = lines.get(key); L.iv.push([Math.min(a, b), Math.max(a, b)]);
    const env = (v && (Math.abs(c) < EPS || Math.abs(c - W) < EPS)) || (!v && (Math.abs(c) < EPS || Math.abs(c - D) < EPS));
    L.t = Math.max(L.t, env ? .3 : t);
  };
  const allRooms = units.flatMap(u => u.rooms);
  allRooms.forEach(rm => rm.r.forEach(r => {
    addEdge(false, r.y, r.x, r.x + r.w, .1); addEdge(false, r.y + r.h, r.x, r.x + r.w, .1);
    addEdge(true, r.x, r.y, r.y + r.h, .1); addEdge(true, r.x + r.w, r.y, r.y + r.h, .1);
  }));
  units.forEach(u => { const o = u.outline;
    for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; if (Math.abs(p[0] - q[0]) < EPS) addEdge(true, p[0], p[1], q[1], .2); else addEdge(false, p[1], p[0], q[0], .2); } });
  const ops = [];
  units.forEach(u => {
    u.doors.forEach(d => ops.push({ v: d.v, c: d.c, a: Math.min(d.a, d.b), b: Math.max(d.a, d.b), door: true, main: d.main }));
    u.open.forEach(d => ops.push({ v: d.v, c: d.c, a: Math.min(d.a, d.b), b: Math.max(d.a, d.b), pass: true }));
  });
  allRooms.forEach(rm => windowsOf(rm).forEach(w => ops.push(w)));
  const capped = [M.wall, M.wall, M.cap, M.wall, M.wall, M.wall];
  const sheer = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1, transparent: true, opacity: .82, side: THREE.DoubleSide });
  const doorOps = ops.filter(op => op.door || op.pass);
  // walls are rebuilt at a new height when the visitor switches between cut-away and full walls
  function buildWalls(H) {
    walls.children.slice().forEach(m => { walls.remove(m); m.geometry.dispose(); geoms.delete(m.geometry); });
    lines.forEach(L => {
      union(L.iv).forEach(([a, b]) => {
        const mine = ops.filter(op => op.v === L.v && Math.abs(op.c - L.c) < .05);
        splitRun(a, b, mine).forEach(pc => {
          const len = pc.b - pc.a + (pc.full ? L.t : 0), mid = (pc.a + pc.b) / 2;
          const place = (y0, y1) => {
            const h = y1 - y0; if (h <= .01) return;
            const m = L.v ? box(L.t, h, len, capped, L.c, y0 + h / 2, mid) : box(len, h, L.t, capped, mid, y0 + h / 2, L.c);
            m.userData.base = y0; walls.add(m);
          };
          if (pc.full) place(0, H);
          else if (pc.op.door || pc.op.pass) {
            place(pc.op.pass ? 2.3 : DOOR_H, H);
            if (pc.op.door) {   // slim door frame
              const fl = pc.b - pc.a, ft = L.t + .02, fh = Math.min(DOOR_H, H);
              [[pc.a + .02], [pc.b - .02]].forEach(([p]) => walls.add(L.v ? box(ft, fh, .04, M.lacquer, L.c, fh / 2, p) : box(.04, fh, ft, M.lacquer, p, fh / 2, L.c)));
              if (H > DOOR_H) { const top = L.v ? box(ft, .04, fl, M.lacquer, L.c, DOOR_H - .02, mid) : box(fl, .04, ft, M.lacquer, mid, DOOR_H - .02, L.c); walls.add(top); }
            }
          } else if (pc.op.win) {
            const hd = Math.min(HEAD, H), gh = hd - SILL;
            place(0, SILL); place(HEAD, H);
            const fl = pc.b - pc.a;
            const gl = L.v ? box(.025, gh, fl, M.glass, L.c, (SILL + hd) / 2, mid, false) : box(fl, gh, .025, M.glass, mid, (SILL + hd) / 2, L.c, false);
            gl.userData.noAO = true; gl.renderOrder = 2; walls.add(gl);
            // frame: sill, head, jambs and one mullion
            const fr = (w, h, d, x, y, z) => walls.add(L.v ? box(d, h, w, M.frame, L.c, y, z) : box(w, h, d, M.frame, x, y, L.c));
            fr(fl, .05, .07, mid, SILL + .025, mid); if (H >= HEAD) fr(fl, .05, .07, mid, HEAD - .025, mid); else fr(fl, .03, .075, mid, hd - .015, mid);
            fr(.05, gh, .07, pc.a + .025, (SILL + hd) / 2, pc.a + .025); fr(.05, gh, .07, pc.b - .025, (SILL + hd) / 2, pc.b - .025);
            if (fl > 1.6) fr(.04, gh, .06, mid, (SILL + hd) / 2, mid);
            walls.add(L.v ? box(L.t + .08, .03, fl, M.counter, L.c, SILL + .015, mid) : box(fl, .03, L.t + .08, M.counter, mid, SILL + .015, L.c));
          }
        });
      });
    });

    /* skirting along every room edge (skips door and passage openings) */
    allRooms.forEach(rm => rm.r.forEach(r => {
      [[false, r.y, r.x, r.x + r.w, 1], [false, r.y + r.h, r.x, r.x + r.w, -1], [true, r.x, r.y, r.y + r.h, 1], [true, r.x + r.w, r.y, r.y + r.h, -1]].forEach(([v, c, a, b, s]) => {
        const L = lines.get((v ? 'v' : 'h') + r2(c)), t = L ? L.t / 2 : .05;
        splitRun(a, b, doorOps.filter(op => op.v === v && Math.abs(op.c - c) < .05)).forEach(pc => {
          if (!pc.full || pc.b - pc.a < .15) return;
          const len = pc.b - pc.a, mid = (pc.a + pc.b) / 2, off = c + s * (t + .006);
          const m = v ? box(.012, .07, len, M.skirt, off, .035, mid, false) : box(len, .07, .012, M.skirt, mid, .035, off, false);
          m.userData.base = 0; walls.add(m);
        });
      });
    }));
    /* sheer curtains beside the windows of living rooms and bedrooms */
    if (H > 2) allRooms.filter(rm => rm.t === 'living' || rm.t === 'bed').forEach(rm => windowsOf(rm).forEach(w => {
      const inward = w.c < .1 ? 1 : -1, off = w.c + inward * (.3 / 2 + .14);
      [w.a - .1, w.b + .1].forEach((p, i) => {
        const g = new THREE.BoxGeometry(w.v ? .05 : .42, HEAD - .05, w.v ? .42 : .05, 1, 1, 1);
        const m = w.v ? mesh(g, sheer, off, (HEAD - .05) / 2 + .02, p + (i ? -.12 : .12)) : mesh(g, sheer, p + (i ? -.12 : .12), (HEAD - .05) / 2 + .02, off);
        m.castShadow = false; m.userData.noAO = true; walls.add(m);
      });
    }));
    walls.children.forEach(m => { m.userData.y0 = m.position.y; });
    shadowDirty = true;
  }
  let wallH = opts.fullWalls ? WALL_H : CUT_H;
  buildWalls(wallH);

  performance.mark('m3-walls');
  /* ---------- furniture, built from the plan's footprints ---------- */
  const inRoom = (x, y) => { for (const rm of allRooms) for (const r of rm.r) if (x >= r.x - EPS && x <= r.x + r.w + EPS && y >= r.y - EPS && y <= r.y + r.h + EPS) return { rm, r }; return null; };
  const groups = new Map();
  units.flatMap(u => u.furn).forEach(p => { if (!p.f) return; if (!groups.has(p.grp)) groups.set(p.grp, []); groups.get(p.grp).push(p); });
  const used = [];   // footprints, so plants find a free corner
  const center = r => [r.x + r.w / 2, r.y + r.h / 2];

  function chair(x, z, dx, dz, mat = M.walnut, seat = M.sofa) {   // dx,dz: direction the chair faces
    const g = piece(x, z);
    add(g, rbox(.44, .06, .44, seat, x, .46, z, .025));
    const bx = x - dx * .2, bz = z - dz * .2;
    add(g, rbox(dz ? .42 : .04, .4, dx ? .42 : .04, mat, bx, .72, bz, .015));
    [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([lx, lz]) => add(g, box(.03, .44, .03, mat, x + lx, .22, z + lz)));
  }
  function plant(x, z, s = 1) {
    const g = piece(x, z);
    add(g, cyl(.17 * s, .13 * s, .38 * s, M.pot, x, .19 * s, z));
    const rnd = rng(Math.round(x * 97 + z * 13));
    for (let i = 0; i < 7; i++) {
      const geo = new THREE.IcosahedronGeometry((.15 + rnd() * .12) * s, 1);
      const a = rnd() * 6.3, rr = rnd() * .16 * s;
      add(g, mesh(geo, i % 2 ? M.leaf : M.leaf2, x + Math.cos(a) * rr, (.55 + rnd() * .55) * s, z + Math.sin(a) * rr));
    }
  }
  function lamp(x, z, y0) {
    const g = piece(x, z);
    add(g, cyl(.06, .07, .03, M.black, x, y0 + .015, z)); add(g, cyl(.012, .012, .28, M.black, x, y0 + .16, z));
    add(g, cyl(.1, .13, .17, M.lamp, x, y0 + .36, z));
  }

  groups.forEach(list => {
    const f = list[0].f, base = list.find(p => p.gi === 0);
    if (!base || base.k !== 'rect' && f !== 'wc') return;
    if (f === 'bed') {
      const r = base, [bx, bz] = center(r);
      const pil = list.filter(p => p.gi > 0 && p.k === 'rect' && p.rx === .08), stands = list.filter(p => p.gi > 0 && p.k === 'rect' && !p.rx);
      const pc = pil.length ? pil.reduce((s, p) => [s[0] + p.x + p.w / 2, s[1] + p.y + p.h / 2], [0, 0]).map(v => v / pil.length) : [bx, r.y];
      const alongX = r.w > r.h, hx = alongX ? Math.sign(pc[0] - bx) || 1 : 0, hz = alongX ? 0 : Math.sign(pc[1] - bz) || 1;
      const L = alongX ? r.w : r.h, Wd = alongX ? r.h : r.w;
      const g = piece(bx, bz);
      const sz = (l, w) => alongX ? [l, w] : [w, l];
      let [w, d] = sz(L, Wd); add(g, rbox(w, .26, d, M.oakWood, bx, .18, bz, .03));
      [w, d] = sz(L - .06, Wd - .06); add(g, rbox(w, .22, d, M.linen, bx, .41, bz, .06));
      const dl = L * .68; [w, d] = sz(dl, Wd + .04);
      add(g, rbox(w, .09, d, M.duvet, bx - hx * (L - dl) / 2, .55, bz - hz * (L - dl) / 2, .045));
      [w, d] = sz(.42, Wd + .06); add(g, rbox(w, .1, d, M.sage, bx - hx * (L / 2 - .38), .57, bz - hz * (L / 2 - .38), .04));
      pil.forEach(p => { const [px, pz] = center(p); [w, d] = sz(.36, alongX ? p.h : p.w); add(g, rbox(w, .15, d, M.linen, px, .62, pz, .07)); });
      [w, d] = sz(.08, Wd + .14); add(g, rbox(w, 1.05, d, M.sofaDark, bx + hx * (L / 2 + .02), .525, bz + hz * (L / 2 + .02), .03));
      { const rt = rugTex('#cfc7ba', '#b3a893'), rug = std(0xffffff, 1, { map: rt }); const [rw, rd] = sz(1.7, Wd + 1.1); const rg = new THREE.PlaneGeometry(rw, rd); rg.rotateX(-Math.PI / 2); root.add(mesh(rg, rug, bx - hx * .75, .012, bz - hz * .75, false)); }
      stands.forEach(p => { const [sx, sz2] = center(p); const s = piece(sx, sz2); add(s, rbox(p.w, .5, p.h, M.oakWood, sx, .25, sz2, .02)); lamp(sx, sz2, .5); used.push(p); });
      used.push(r);
    } else if (f === 'wardrobe') {
      const r = base, [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, 2.25, r.h, M.oakLight, x, 1.125 + .02, z, .015));
      const n = Math.max(1, Math.round(Math.max(r.w, r.h) / .6));
      for (let i = 1; i < n; i++) {
        const t = i / n;
        if (r.w > r.h) [r.y - .002, r.y + r.h + .002].forEach(zz => add(g, box(.012, 2.15, .006, M.walnut, r.x + r.w * t, 1.14, zz)));
        else [r.x - .002, r.x + r.w + .002].forEach(xx => add(g, box(.006, 2.15, .012, M.walnut, xx, 1.14, r.y + r.h * t)));
      }
      used.push(r);
    } else if (f === 'sofa') {
      const r = base, bk = list.find(p => p.gi === 1), [x, z] = center(r), g = piece(x, z);
      const [kx, kz] = center(bk), alongX = r.w > r.h, L = alongX ? r.w : r.h;
      const nx = alongX ? 0 : Math.sign(x - kx), nz = alongX ? Math.sign(z - kz) : 0;   // facing direction
      add(g, rbox(r.w, .3, r.h, M.sofa, x, .24, z, .05));
      add(g, box(r.w - .08, .08, r.h - .08, M.black, x, .04, z));
      add(g, rbox(bk.w, .5, bk.h, M.sofa, kx, .55, kz, .07));
      [-1, 1].forEach(s => {
        const ax = alongX ? x + s * (L / 2 - .09) : x, az = alongX ? z : z + s * (L / 2 - .09);
        add(g, rbox(alongX ? .18 : r.w, .58, alongX ? r.h : .18, M.sofa, ax, .39, az, .06));
      });
      const n = Math.max(2, Math.round((L - .36) / .9)), cl = (L - .4) / n;
      for (let i = 0; i < n; i++) {
        const t = -L / 2 + .2 + cl * (i + .5), sx = alongX ? x + t : x + nx * .08, sz2 = alongX ? z + nz * .08 : z + t;
        add(g, rbox(alongX ? cl - .02 : r.w - .34, .14, alongX ? r.h - .34 : cl - .02, M.sofa, sx, .45, sz2, .06));
      }
      [-1, 1].forEach((s, i) => {
        const t = s * (L / 2 - .45), px = alongX ? x + t : kx + nx * .2, pz = alongX ? kz + nz * .2 : z + t;
        const c = add(g, rbox(alongX ? .42 : .14, .4, alongX ? .14 : .42, i ? M.clay : M.sage, px, .68, pz, .06)); c.rotation[alongX ? 'x' : 'z'] = (alongX ? nz : -nx) * -.25;
      });
      used.push(r);
    } else if (f === 'table' || f === 'desk') {
      const r = base, [x, z] = center(r), g = piece(x, z), top = f === 'desk' ? .75 : .76;
      add(g, rbox(r.w, .04, r.h, f === 'desk' ? M.oakWood : M.oakWood, x, top - .02, z, .012));
      [[r.x + .07, r.y + .07], [r.x + r.w - .07, r.y + .07], [r.x + .07, r.y + r.h - .07], [r.x + r.w - .07, r.y + r.h - .07]].forEach(([lx, lz]) => add(g, box(.035, top - .04, .035, M.black, lx, (top - .04) / 2, lz)));
      list.filter(p => p.gi > 0 && p.k === 'rect').forEach(p => {
        const [qx, qz] = center(p), dx = x - qx, dz = z - qz;
        const hor = Math.abs(dx) > Math.abs(dz);
        chair(qx, qz, hor ? Math.sign(dx) : 0, hor ? 0 : Math.sign(dz), M.walnut, f === 'desk' ? M.sofaDark : M.sofa);
      });
      if (f === 'table' && r.w * r.h > 1) {   // pendant
        const pg = piece(x, z);
        add(pg, cyl(.004, .004, .9, M.black, x, 2.08, z, 6));
        const sh = add(pg, mesh(new THREE.SphereGeometry(.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.ceramic, x, 1.62, z)); sh.castShadow = false;
        add(pg, mesh(new THREE.CircleGeometry(.15, 24).rotateX(Math.PI / 2), M.lamp, x, 1.62, z));
        const vase = piece(x, z); add(vase, cyl(.06, .05, .22, M.ceramic, x + (r.w > r.h ? .3 : 0), top + .11, z + (r.w > r.h ? 0 : .3)));
      }
      used.push(r);
    } else if (f === 'coffee') {
      const r = base, [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, .06, r.h, M.walnut, x, .36, z, .02));
      add(g, rbox(r.w - .14, .3, r.h - .14, M.oakWood, x, .17, z, .03));
      add(g, rbox(.24, .05, .18, M.ink, x - r.w * .15, .415, z, .01));
      // rug, aligned with the sofa nearest to the table
      let best = null, bd = 1e9; groups.forEach(l2 => { if (l2[0].f === 'sofa') { const s = l2.find(p => p.gi === 0), [sx, sz2] = center(s), dd = Math.hypot(sx - x, sz2 - z); if (dd < bd) { bd = dd; best = s; } } });
      const alongX = best ? best.w > best.h : r.w > r.h, L = best ? Math.max(best.w, best.h) + .3 : 2.4;
      const rw = alongX ? L : 1.9, rh = alongX ? 1.9 : L;
      const rt = rugTex('#d9d0c1', '#b8ab96'), rm = std(0xffffff, 1, { map: rt });
      const rg = new THREE.PlaneGeometry(rw, rh); rg.rotateX(-Math.PI / 2);
      root.add(mesh(rg, rm, x, .012, z, false));
      used.push(r);
    } else if (f === 'kitchen') {
      const r = base, [x, z] = center(r), g = piece(x, z), alongX = r.w > r.h;
      const hit = inRoom(x, z), R = hit ? hit.r : r;
      let bx = 0, bz = 0;   // direction of the wall behind the counter
      if (alongX) bz = (r.y - R.y) < (R.y + R.h - (r.y + r.h)) ? -1 : 1; else bx = (r.x - R.x) < (R.x + R.w - (r.x + r.w)) ? -1 : 1;
      add(g, box(r.w - (alongX ? 0 : .06), .1, r.h - (alongX ? .06 : 0), M.black, x - bx * .03, .05, z - bz * .03));
      add(g, box(r.w, .78, r.h, M.lacquer, x, .49, z));
      add(g, box(r.w + (alongX ? 0 : .02), .04, r.h + (alongX ? .02 : 0), M.counter, x - bx * .01, .9, z - bz * .01));
      const L = alongX ? r.w : r.h, n = Math.max(1, Math.round(L / .6));
      for (let i = 1; i < n; i++) { const t = -L / 2 + L * i / n; add(g, alongX ? box(.006, .74, .01, M.cap, x + t, .49, z - bz * (r.h / 2 + .002)) : box(.01, .74, .006, M.cap, x - bx * (r.w / 2 + .002), .49, z + t)); }
      // hob + sink from the plan symbols
      const hobs = list.filter(p => p.k === 'ell'); if (hobs.length) { const hx = hobs.reduce((s, p) => s + p.cx, 0) / hobs.length, hz = hobs.reduce((s, p) => s + p.cy, 0) / hobs.length; add(g, box(.58, .01, .5, M.black, hx, .925, hz)); }
      const sink = list.find(p => p.k === 'rect' && p.gi > 0); if (sink) { const [sx, sz2] = center(sink); add(g, box(sink.w, .012, sink.h, M.steel, sx, .924, sz2)); add(g, cyl(.015, .015, .3, M.steel, sx + bx * .2, 1.05, sz2 + bz * .2, 10)); }
      // wall cabinets above
      const ud = .36;
      add(g, box(alongX ? r.w : ud, .7, alongX ? ud : r.h, M.lacquer, alongX ? x : x + bx * (r.w / 2 - ud / 2), 1.85, alongX ? z + bz * (r.h / 2 - ud / 2) : z));
      used.push(r);
    } else if (f === 'wc') {
      const tank = list.find(p => p.k === 'rect'), bowl = list.find(p => p.k === 'ell'); if (!tank || !bowl) return;
      const [tx, tz] = center(tank), g = piece(tx, tz);
      add(g, rbox(tank.w + .02, .8, tank.h + .02, M.ceramic, tx, .4 + .02, tz, .03));
      const b = add(g, cyl(1, .78, .38, M.ceramic, bowl.cx, .2, bowl.cy, 32)); b.scale.set(bowl.rx, 1, bowl.ry);
      const lid = add(g, cyl(1, 1, .03, M.ceramic, bowl.cx, .405, bowl.cy, 32)); lid.scale.set(bowl.rx, 1, bowl.ry);
    } else if (f === 'basin') {
      const r = base, e = list.find(p => p.k === 'ell'), [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, .34, r.h, M.oakWood, x, .63, z, .02));
      add(g, rbox(r.w + .02, .06, r.h + .02, M.ceramic, x, .83, z, .02));
      if (e) {
        const dx = Math.sign(r2(x - e.cx)), dz = Math.sign(r2(z - e.cy));   // towards the wall
        const wx = x + dx * r.w / 2, wz = z + dz * r.h / 2;
        add(g, box(dz ? r.w : .02, .7, dx ? r.h : .02, M.mirror, dx ? wx + dx * .0 : x, 1.5, dz ? wz : z));
        add(g, cyl(.012, .012, .16, M.steel, e.cx + dx * .14, .94, e.cy + dz * .14, 10));
      }
      used.push(r);
    } else if (f === 'tub') {
      const r = base, [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, .55, r.h, M.ceramic, x, .275, z, .07));
      add(g, rbox(r.w - .16, .02, r.h - .16, M.water, x, .5, z, .05));
    } else if (f === 'shower') {
      const r = base, [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, .05, r.h, M.counter, x, .025, z, .015));
      const hit = inRoom(x, z), R = hit ? hit.r : r;
      const gaps = [[r.y - R.y, 'n'], [R.y + R.h - r.y - r.h, 's'], [r.x - R.x, 'w'], [R.x + R.w - r.x - r.w, 'e']].filter(q => q[0] > .1).sort((p, q) => q[0] - p[0]).slice(0, 1);
      gaps.forEach(([, s]) => {
        const v = s === 'w' || s === 'e', px = s === 'w' ? r.x : s === 'e' ? r.x + r.w : x, pz = s === 'n' ? r.y : s === 's' ? r.y + r.h : z;
        const gl = add(g, box(v ? .015 : r.w, 2, v ? r.h : .015, M.glass, px, 1.03, pz, false)); gl.userData.noAO = true; gl.renderOrder = 2;
        add(g, box(v ? .03 : r.w, .03, v ? r.h : .03, M.steel, px, 2.03, pz));
      });
      add(g, cyl(.11, .11, .015, M.steel, x, 2.1, z));
    } else if (f === 'washer') {
      const r = base, [x, z] = center(r), g = piece(x, z);
      add(g, rbox(r.w, .85, r.h, M.lacquer, x, .425, z, .02));
      const hit = inRoom(x, z), R = hit ? hit.r : r;
      const sides = [[r.y - R.y, 0, -1], [R.y + R.h - r.y - r.h, 0, 1], [r.x - R.x, -1, 0], [R.x + R.w - r.x - r.w, 1, 0]].sort((p, q) => q[0] - p[0])[0];
      const dr = add(g, cyl(.2, .2, .02, M.black, x + sides[1] * r.w / 2, .5, z + sides[2] * r.h / 2, 28)); dr.rotation[sides[1] ? 'z' : 'x'] = Math.PI / 2;
      used.push(r);
    }
  });
  // a plant in a free corner of each living room and the largest bedroom
  units.forEach(unit => unit.rooms.filter(rm => rm.t === 'living' || rm.t === 'bed').forEach((rm, idx) => {
    const r = rm.r.slice().sort((p, q) => q.w * q.h - p.w * p.h)[0], m = .38;
    const corners = [[r.x + m, r.y + m], [r.x + r.w - m, r.y + m], [r.x + m, r.y + r.h - m], [r.x + r.w - m, r.y + r.h - m]];
    const free = corners.find(([px, pz]) => !used.some(u => px > u.x - .35 && px < u.x + u.w + .35 && pz > u.y - .35 && pz < u.y + u.h + .35)
      && !unit.doors.concat(unit.open).some(d => (d.v ? Math.abs(px - d.c) < 1.2 && pz > Math.min(d.a, d.b) - .6 && pz < Math.max(d.a, d.b) + .6 : Math.abs(pz - d.c) < 1.2 && px > Math.min(d.a, d.b) - .6 && px < Math.max(d.a, d.b) + .6)));
    if (free && (rm.t === 'living' || idx < 2)) plant(free[0], free[1], rm.t === 'living' ? 1.15 : .85);
  }));

  performance.mark('m3-furn');
  /* ---------- baked contact shadows: soft darkening where walls and furniture meet the floor ---------- */
  const aoMat = (() => {
    const PX = Math.min(floorMode ? 20 : 40, 2048 / Math.max(bb.w, bb.h, 1)), mg = .5;
    const X0 = bb.x - mg, Z0 = bb.y - mg, Wc = Math.ceil((bb.w + mg * 2) * PX), Hc = Math.ceil((bb.h + mg * 2) * PX);
    const N = Wc * Hc, wallA = new Float32Array(N), furnA = new Float32Array(N), mask = new Uint8Array(N);
    const fill = (arr, x0, z0, x1, z1, v) => {
      const a = Math.max(0, Math.floor((x0 - X0) * PX)), b = Math.min(Wc, Math.ceil((x1 - X0) * PX)), c = Math.max(0, Math.floor((z0 - Z0) * PX)), d = Math.min(Hc, Math.ceil((z1 - Z0) * PX));
      for (let j = c; j < d; j++) for (let i = a; i < b; i++) { const k = j * Wc + i; arr[k] = Math.max(arr[k], v); }
    };
    const bx = new THREE.Box3();
    walls.children.forEach(m => { if (m.userData.noAO || m.userData.base !== 0 || !Array.isArray(m.material)) return; bx.setFromObject(m); fill(wallA, bx.min.x, bx.min.z, bx.max.x, bx.max.z, 1); });
    furn.children.forEach(g => { bx.setFromObject(g); const h = bx.max.y - Math.max(0, bx.min.y); if (h < .12) return; fill(furnA, bx.min.x + .03, bx.min.z + .03, bx.max.x - .03, bx.max.z - .03, h > 1.2 ? .95 : h > .6 ? .7 : .55); });
    units.forEach(u => { u.rooms.forEach(rm => rm.r.forEach(r => fill(mask, r.x, r.y, r.x + r.w, r.y + r.h, 1))); u.balconies.forEach(b => fill(mask, b.r.x, b.r.y, b.r.x + b.r.w, b.r.y + b.r.h, 1)); });
    const blur = (a, rad) => {   // three box passes ≈ gaussian
      const t = new Float32Array(N);
      for (let pass = 0; pass < 3; pass++) {
        for (let j = 0; j < Hc; j++) { let acc = 0; const o = j * Wc; for (let i = -rad; i < Wc; i++) { if (i + rad < Wc) acc += a[o + i + rad]; if (i - rad - 1 >= 0) acc -= a[o + i - rad - 1]; if (i >= 0) t[o + i] = acc / (rad * 2 + 1); } }
        for (let i = 0; i < Wc; i++) { let acc = 0; for (let j = -rad; j < Hc; j++) { if (j + rad < Hc) acc += t[(j + rad) * Wc + i]; if (j - rad - 1 >= 0) acc -= t[(j - rad - 1) * Wc + i]; if (j >= 0) a[j * Wc + i] = acc / (rad * 2 + 1); } }
      }
    };
    blur(wallA, Math.max(2, Math.round(.14 * PX))); blur(furnA, Math.max(1, Math.round(.06 * PX)));
    const cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc;
    const g2 = cv.getContext('2d'), img = g2.createImageData(Wc, Hc);
    for (let k = 0; k < N; k++) { const a = mask[k] ? 1 - (1 - Math.min(1, wallA[k] * 1.3) * .62) * (1 - Math.min(1, furnA[k] * 1.3) * .55) : 0, v = Math.round(a * 255); img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = v; img.data[k * 4 + 3] = 255; }   // alphaMap reads the green channel
    g2.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ color: 0x1a140e, map: null, alphaMap: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const pg = new THREE.PlaneGeometry(Wc / PX, Hc / PX); pg.rotateX(-Math.PI / 2);
    const pm = new THREE.Mesh(pg, mat); pm.position.set(X0 + Wc / PX / 2, .0065, Z0 + Hc / PX / 2); pm.userData.noAO = true; pm.renderOrder = 1; root.add(pm); geoms.add(pg);
    return mat;
  })();

  performance.mark('m3-ao');
  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xfbf8f2, 0xcfc2b0, .38));
  const sun = new THREE.DirectionalLight(0xfff3e4, 3.9);
  const span = Math.max(bb.w, bb.h);
  // sun from the far side and a little to the left of the default view, about 50 degrees up: walls and furniture throw readable shadows towards the viewer
  const camTheta = floorMode ? .32 : Math.atan2((cx < P.W / 2 ? 1 : -1) * .8, cz < P.D / 2 ? 1 : -1), sunTheta = camTheta + Math.PI + .75, sunD = span * 1.1 + 4;
  sun.position.set(cx + Math.sin(sunTheta) * sunD, sunD * 1.15, cz + Math.cos(sunTheta) * sunD); sun.target.position.set(cx, 0, cz);
  sun.castShadow = true; sun.shadow.mapSize.set(floorMode && !coarse ? 4096 : 2048, floorMode && !coarse ? 4096 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera, ext = span * .85 + 2; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = .5; sc.far = span * 4 + 20;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .35); fill.position.set(cx + span, span, cz + span); scene.add(fill);

  /* ---------- camera ---------- */
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 400);
  const target = new THREE.Vector3(bb.x + bb.w / 2, .3, bb.y + bb.h / 2);
  // the free part of the screen (panels may float over the canvas): the model is scaled and shifted to sit in its middle
  let frame = Object.assign({ l: 0, r: 0, t: 0, b: 0 }, opts.frame || {}), frameCur = { ox: 0, oy: 0, z: 1 }, frameAnim = null;
  function frameTarget() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    const fw = Math.max(120, w - frame.l - frame.r), fh = Math.max(120, h - frame.t - frame.b);
    return { ox: (frame.l - frame.r) / 2, oy: (frame.t - frame.b) / 2, z: Math.min(1, Math.min(fw / w, fh / h) * 1.12) };
  }
  function applyFrame(f) {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    camera.zoom = f.z;
    if (Math.abs(f.ox) > .1 || Math.abs(f.oy) > .1) camera.setViewOffset(w, h, -f.ox, -f.oy, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target); controls.enableDamping = true; controls.dampingFactor = .085;
  controls.minPolarAngle = 0; controls.maxPolarAngle = 1.38; controls.zoomSpeed = 1; controls.rotateSpeed = .95;
  controls.enablePan = true; controls.screenSpacePanning = true;
  controls.autoRotateSpeed = .5;
  // look from the core side, towards the windows: the outer walls stay at the back, rooms stay in view
  const ox = cx < W / 2 ? 1 : -1, oz = cz < D / 2 ? 1 : -1;
  const restTheta = floorMode ? .32 : Math.atan2(ox * .8, oz);
  const sph = new THREE.Spherical();
  let aspect = 1;
  function fitDist(polar) {
    // distance that fits the footprint (with balconies) in the view at this tilt
    const vf = THREE.MathUtils.degToRad(camera.fov), hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
    const w = bb.w, h = bb.h * Math.cos(polar * .85) + WALL_H * Math.sin(polar);
    const r = Math.hypot(bb.w, bb.h) * .5;
    const dW = (polar < .2 ? Math.max(w, 0) : r * 2) / 2 / Math.tan(hf / 2), dH = (polar < .2 ? bb.h : h) / 2 / Math.tan(vf / 2);
    return Math.max(dW, dH) * (polar < .2 ? 1.16 : 1.12);
  }
  const view = {
    top: () => ({ phi: .0001, theta: 0, r: fitDist(0) }),
    rest: () => { const ph = floorMode ? .82 : (+localStorage.getItem('m3dPhi') || .74); return { phi: ph, theta: restTheta, r: fitDist(ph) * (floorMode ? .96 : 1) }; },
    // the floor seen from the street, as a thin band, the way it looked on the building
    front: () => ({ phi: 1.49, theta: 0, r: fitDist(.82) * .9 })
  };
  function setCam(s) { sph.set(s.r, Math.max(.0001, s.phi), s.theta); camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(sph)); camera.lookAt(target); }
  controls.minDistance = 3; controls.maxDistance = 60;

  /* ---------- post: soft contact shadows (GTAO), falls back to plain render ---------- */
  let composer = null, gtao = null;
  try {
    // GTAO is off by default: on some GPUs it left a black artefact near the balconies. localStorage.m3dAO = 1 turns it on for testing.
    if (renderer.capabilities.isWebGL2 && localStorage.getItem('m3dAO')) {
      // multisampled target: keeps edges smooth under the AO pass
      const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: coarse ? 2 : 4 });
      composer = new EffectComposer(renderer, rt);
      composer.addPass(new RenderPass(scene, camera));
      gtao = new GTAOPass(scene, camera, 2, 2);
      gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 1;
      gtao.updateGtaoMaterial({ radius: .35, distanceExponent: 1, thickness: 1, scale: 1, samples: coarse ? 8 : 16, distanceFallOff: 1, screenSpaceRadius: false });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: coarse ? 8 : 16 });
      composer.addPass(gtao);
      composer.addPass(new OutputPass());
    }
  } catch (e) { console.warn('AO off', e); composer = null; }

  /* ---------- room names (HTML, follows the model) ---------- */
  const labWrap = document.createElement('div'); labWrap.className = 'm-labs' + (opts.labels === false ? ' off' : '');
  container.appendChild(labWrap);
  const NET = P.NET;
  let labels = floorMode ? [] : unit.rooms.filter(rm => rm.t !== 'hall').map(rm => {
    const big = rm.r.slice().sort((p, q) => q.w * q.h - p.w * p.h)[0];
    let a = 0; rm.r.forEach(q => a += q.w * q.h);
    if (a < 3) return null;
    const el = document.createElement('div'); el.className = 'm-lab';
    el.innerHTML = '<b>' + rm.n + '</b><span>' + (Math.round(a * NET * 10) / 10).toFixed(1).replace(/\.0$/, '') + ' m\u00B2</span>';
    labWrap.appendChild(el);
    return { el, p: new THREE.Vector3(big.x + big.w / 2, 1.0, big.y + big.h / 2) };
  }).filter(Boolean);
  // whole floor: one tag per apartment (type, size, price or status); a click opens it
  let info = opts.info || {}, hot = null, dimmed = {};
  const tags = {};
  if (floorMode) units.forEach(u => {
    const big = u.rooms.filter(rm => rm.t !== 'hall').flatMap(rm => rm.r).sort((p, q) => q.w * q.h - p.w * p.h)[0];
    const el = document.createElement('button'); el.type = 'button'; el.className = 'u-tag';
    el.addEventListener('click', () => opts.onPick && opts.onPick(u.no));
    el.addEventListener('mouseenter', () => setHot(u.no)); el.addEventListener('mouseleave', () => setHot(null));
    labWrap.appendChild(el);
    tags[u.no] = el; labels.push({ el, p: new THREE.Vector3(big.x + big.w / 2, 1.5, big.y + big.h / 2) });
  });
  function paintTags() {
    Object.keys(tags).forEach(no => {
      const t = info[no] || {}, el = tags[no];
      el.className = 'u-tag ' + (t.status || '') + (dimmed[no] ? ' dim' : '') + (+no === hot ? ' hot' : '');
      el.innerHTML = '<b>' + (t.type || '') + '</b><span>' + (t.area || '') + '</span><i>' + (t.note || '') + '</i>';
      el.setAttribute('aria-label', (t.id || '') + ', ' + (t.type || '') + ', ' + (t.area || '') + ', ' + (t.note || ''));
    });
  }
  const TINT = { available: 0x2f7a46, reserved: 0xb07a1c, sold: 0x6a6a66 };
  function setHot(no) {
    if (hot === no) return;
    hot = no;
    Object.keys(floorsByUnit).forEach(k => {
      const on = +k === hot, st = (info[k] || {}).status;
      floorsByUnit[k].forEach(m => { m.emissive.setHex(on ? (TINT[st] || 0x2f7a46) : 0x000000); m.emissiveIntensity = on ? .22 : 0; });
    });
    renderer.domElement.style.cursor = hot != null ? 'pointer' : '';
    paintTags(); dirty = true; kick();
    opts.onHover && opts.onHover(hot);
  }
  if (floorMode) paintTags();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function unitAt(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(Object.values(hitByUnit), false)[0];
    return hit ? hit.object.userData.unit : null;
  }
  let downAt = null;
  const onMove = ev => { if (floorMode && !anim && ev.pointerType !== 'touch') setHot(unitAt(ev)); };
  const onDown = ev => { downAt = [ev.clientX, ev.clientY]; };
  const onUp = ev => { if (!floorMode || !downAt) return; const moved = Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]); downAt = null; if (moved > 6) return; const no = unitAt(ev); if (no != null && opts.onPick) opts.onPick(no); };
  const onLeave = () => { if (floorMode) setHot(null); };
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointerleave', onLeave);
  const tmp = new THREE.Vector3();
  function placeLabels() {
    const w = container.clientWidth, h = container.clientHeight;
    labels.forEach(l => {
      tmp.copy(l.p).project(camera);
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
      l.el.style.transform = 'translate(-50%,-50%) translate(' + ((tmp.x * .5 + .5) * w).toFixed(1) + 'px,' + ((-tmp.y * .5 + .5) * h).toFixed(1) + 'px)';
      l.el.style.opacity = vis ? introLabel : 0;
    });
  }

  /* ---------- size ---------- */
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    aspect = w / h; renderer.setSize(w, h, false); camera.aspect = aspect; frameCur = frameAnim ? frameCur : frameTarget(); applyFrame(frameCur);
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    dirty = true;
  }

  performance.mark('m3-built');
  /* ---------- the pop-up: plan from above → walls rise → camera tilts in ---------- */
  let dirty = true, raf = 0, disposed = false, introLabel = 0;
  // animation clock: a slow frame (shader compile, GC, a busy phone) advances it by at most 34 ms, so motion never jumps
  let vt = 0, lastReal = 0, introEnded = false;
  const DUR = reduce ? 0 : (+localStorage.getItem('m3dDur') || opts.duration || 1900);
  const pieces = furn.children.slice();
  // apartment intro: the apartment arrives closed, with its roof on; the roof lifts away and the rooms are revealed
  let roof = null;
  if (!floorMode && !reduce && (+localStorage.getItem('m3dDur') !== 1)) {
    const rshape = new THREE.Shape(unit.outline.map(p => new THREE.Vector2(p[0], -p[1])));
    const rg = new THREE.ExtrudeGeometry(rshape, { depth: .16, bevelEnabled: false }); rg.rotateX(-Math.PI / 2); geoms.add(rg);
    roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0xa9a39a, roughness: .9, transparent: true }));
    roof.castShadow = false; roof.receiveShadow = true; roof.userData.noAO = true; root.add(roof);
  }
  pieces.forEach((g, i) => { g.userData.d = .32 + (i / Math.max(1, pieces.length)) * .38; });
  let anim = null;   // {from, to, t0, dur, intro}
  function animateTo(to, dur = 900) { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); controls.target.copy(target); anim = { from: { phi: s.phi, theta: s.theta, r: s.radius }, to, t0: vt, dur: reduce ? 0 : dur }; dirty = true; kick(); }
  function roofAt(k) {
    if (!roof) return;
    // the lid rises and slides away from the viewer, tipping back a little, then fades
    const ng = !!opts.noGrow, lift = ease(clamp01((k - (ng ? .04 : .3)) / (ng ? .5 : .42))), op = 1 - clamp01((k - (ng ? .22 : .42)) / .26);
    const away = Math.max(bb.w, bb.h) * .55 * lift;
    roof.position.set(-Math.sin(restTheta) * away, wallH * (ng ? 1 : easeOut(clamp01(k / .62))) + lift * 2.2, -Math.cos(restTheta) * away);
    roof.material.opacity = op; roof.visible = op > .01;
    shadowDirty = true;
  }
  function grow(k) {
    const e = easeOut(clamp01(k / .62)); aoMat.opacity = e; shadowDirty = true;
    roofAt(k);
    walls.children.forEach(m => { m.scale.y = Math.max(.002, e); m.position.y = (m.userData.y0 ?? (m.userData.y0 = m.position.y)) * e; });
    pieces.forEach(g => { const t = clamp01((k - g.userData.d) / .3), s = t <= 0 ? .0001 : back(t); g.scale.setScalar(Math.max(.0001, s)); });
    introLabel = clamp01((k - .75) / .25);
  }
  resize(); setCam(opts.from === 'front' ? view.front() : opts.startView ? Object.assign({ r: fitDist(opts.startView.phi) * 1.25 }, opts.startView) : view.top());
  roofAt(DUR ? 0 : 1);
  if (DUR && !opts.noGrow) { grow(0); controls.enabled = false; } else if (DUR) { grow(1); introLabel = 0; controls.enabled = false; } else { grow(1); setCam(view.rest()); introLabel = 1; }
  function introDone() {
    if (introEnded) return; introEnded = true;
    if (opts.onIntroEnd) setTimeout(opts.onIntroEnd, DUR ? 250 : 400);
  }
  // shaders compile off the main thread where the browser allows it, and the first frame is drawn before anything shows,
  // so the very first moving frame is already a fast one
  let started = false;
  const start = () => {
    if (started || disposed) return;
    const wait = (opts.holdUntil || 0) - performance.now();   // the page may still be growing the panel: show nothing until it has
    if (wait > 16) { setTimeout(start, wait); return; }
    started = true; performance.mark('m3-compiled');
    if (composer) composer.render(); else renderer.render(scene, camera);
    placeLabels();
    requestAnimationFrame(() => {
      if (disposed) return;
      performance.mark('m3-ready'); opts.onReady && opts.onReady();
      if (DUR) { animateTo(opts.restView || view.rest(), DUR); anim.t0 = vt + (opts.from === 'front' ? 0 : 60); anim.intro = true; }
      else introDone();
      kick();
    });
  };
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  if (renderer.compileAsync) { renderer.compileAsync(scene, camera).then(start, start); setTimeout(start, 1500); } else start();

  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { if (anim && anim.intro) { if (!opts.noGrow) grow(1); roofAt(1); introLabel = 1; controls.enabled = true; introDone(); } anim = null; if (controls.autoRotate) { controls.autoRotate = false; } });
  const ro = new ResizeObserver(resize); ro.observe(container);
  let visible = true;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }); io.observe(container);
  function kick() { if (!raf && !disposed) raf = requestAnimationFrame(loop); }
  function loop(now) {
    raf = 0; if (disposed || !started) return;
    vt += lastReal ? Math.min(Math.max(now - lastReal, 0), 34) : 16; lastReal = now; now = vt;
    if (frameAnim) {
      const k = clamp01((now - frameAnim.t0) / frameAnim.dur), e = ease(k), A = frameAnim.from, B = frameTarget();
      frameCur = { ox: A.ox + (B.ox - A.ox) * e, oy: A.oy + (B.oy - A.oy) * e, z: A.z + (B.z - A.z) * e }; applyFrame(frameCur); dirty = true;
      if (k >= 1) frameAnim = null;
    }
    if (anim) {
      const k = anim.dur ? clamp01((now - anim.t0) / anim.dur) : 1, e = ease(Math.max(0, k));
      if (anim.intro && !opts.noGrow) grow(Math.max(0, (now - anim.t0) / anim.dur)); else if (anim.intro) { introLabel = clamp01(((now - anim.t0) / anim.dur - .6) / .4); roofAt(Math.max(0, (now - anim.t0) / anim.dur)); }
      let dt = anim.to.theta - anim.from.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt));
      setCam({ phi: anim.from.phi + (anim.to.phi - anim.from.phi) * e, theta: anim.from.theta + dt * e, r: anim.from.r + (anim.to.r - anim.from.r) * e });
      if (k >= 1 && (!anim.intro || now - anim.t0 > anim.dur)) { if (anim.intro) { grow(1); roofAt(1); controls.enabled = true; introDone(); } anim = null; controls.update(); }
      dirty = true;
    } else if (controls.update()) dirty = true;
    if (controls.autoRotate) dirty = true;
    if (dirty) { dirty = false; if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; } if (composer) composer.render(); else renderer.render(scene, camera); placeLabels(); }
    if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  }
  kick();
  const onVis = () => { if (!document.hidden) kick(); };
  document.addEventListener('visibilitychange', onVis);
  if (opts.spin) controls.autoRotate = true;

  return {
    setFrame(fr, dur = 0) {
      frame = Object.assign({ l: 0, r: 0, t: 0, b: 0 }, fr);
      if (dur && !reduce) frameAnim = { from: Object.assign({}, frameCur), t0: vt, dur };
      else { frameAnim = null; frameCur = frameTarget(); applyFrame(frameCur); }
      dirty = true; kick();
    },
    reset() { controls.autoRotate = false; animateTo(view.rest(), 900); kick(); },
    top() { controls.autoRotate = false; animateTo(view.top(), 900); kick(); },
    setSpin(on) { controls.autoRotate = !!on; dirty = true; kick(); },
    setLabels(on) { labWrap.classList.toggle('off', !on); },
    setFullWalls(on) { wallH = on ? WALL_H : CUT_H; buildWalls(wallH); dirty = true; kick(); },
    setInfo(next) { info = next || {}; paintTags(); dirty = true; kick(); },
    setDimmed(map) { dimmed = map || {}; paintTags(); },
    setHot,
    view() { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); return { phi: s.phi, theta: s.theta }; },
    // fly towards one apartment; resolves when the camera is there
    focus(no, dur = 650) {
      const u = units.find(q => q.no === no); if (!u) return Promise.resolve();
      const b = P.unitBox(u, true), s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const t0 = controls.target.clone(), t1 = new THREE.Vector3(b.x + b.w / 2, .3, b.y + b.h / 2);
      const r0 = s.radius, r1 = Math.max(8, Math.hypot(b.w, b.h) * 1.55 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / 2);
      anim = null; controls.enabled = false; setHot(no);
      return new Promise(res => {
        const start = performance.now();
        (function step(now) {
          const k = clamp01((now - start) / (reduce ? 1 : dur)), e = ease(k);
          controls.target.lerpVectors(t0, t1, e);
          sph.set(r0 + (r1 - r0) * e, s.phi, s.theta); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); camera.lookAt(controls.target);
          renderer.render(scene, camera); placeLabels();
          if (k < 1 && !disposed) requestAnimationFrame(step); else { controls.enabled = true; res({ phi: s.phi, theta: s.theta }); }
        })(start);
      });
    },
    resetView() { controls.enabled = true; setHot(null); animateTo(view.rest(), 700); kick(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
      controls.dispose();
      const mats = new Set(), texs = new Set([oak, stone, deck, walnutT, whiteoakT, linenT, bg].filter(Boolean));
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { mats.add(x); if (x.map) texs.add(x.map); if (x.alphaMap) texs.add(x.alphaMap); }); });
      mats.forEach(m => m.dispose()); texs.forEach(t => t.dispose()); geoms.forEach(g => g.dispose());
      envRT.dispose(); pmrem.dispose();
      if (composer) { composer.dispose && composer.dispose(); gtao && gtao.dispose && gtao.dispose(); }
      renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss();
      renderer.domElement.removeEventListener('pointermove', onMove); renderer.domElement.removeEventListener('pointerdown', onDown); renderer.domElement.removeEventListener('pointerup', onUp); renderer.domElement.removeEventListener('pointerleave', onLeave);
      renderer.domElement.remove(); labWrap.remove();
    }
  };
}
