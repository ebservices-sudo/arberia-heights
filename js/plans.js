/*! © 2026 EB Services. All rights reserved. No copying or reuse without written permission. See LICENSE. */
/* Arbëria Heights: architectural floor plans, drawn in code.
 * Units are metres. North is up. Building plate is 32 x 19 m.
 * Works in the browser (window.Plans) and in Node (module.exports),
 * so the apartment data generator reads the exact same areas the plans show.
 */
(function (root) {
  'use strict';

  var W = 32, D = 19;
  var CORE = { x: 13, y: 6, w: 6, h: 5 };       // stairs + 2 lifts, same on every floor
  var NET = 0.95;                                // net / plate area (walls deducted)

  /* ---------- small helpers ---------- */
  function R(x0, y0, x1, y1) { return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  function area(r) { return r.w * r.h; }
  function r1(v) { return Math.round(v * 10) / 10; }

  /* ---------- furniture (local coords, light grey outlines) ---------- */
  // Each helper returns a list of primitives: {k:'rect',x,y,w,h,rx} | {k:'ell',cx,cy,rx,ry} | {k:'line',x1,y1,x2,y2}
  function bed(r, wall, dbl, along) {
    var bw = dbl ? 1.6 : 0.9, bl = 2.0, out = [], x, y, w, h;
    along = along == null ? 0.5 : along;
    if (wall === 'n' || wall === 's') {
      w = bw; h = bl;
      x = r.x + (r.w - bw) * along;
      y = wall === 'n' ? r.y + 0.05 : r.y + r.h - bl - 0.05;
    } else {
      w = bl; h = bw;
      y = r.y + (r.h - bw) * along;
      x = wall === 'w' ? r.x + 0.05 : r.x + r.w - bl - 0.05;
    }
    out.push({ k: 'rect', x: x, y: y, w: w, h: h, rx: 0.05 });
    // pillows + fold line
    var pw = dbl ? 0.65 : 0.6;
    if (wall === 'n' || wall === 's') {
      var py = wall === 'n' ? y + 0.12 : y + h - 0.12 - 0.4;
      var fy = wall === 'n' ? y + 0.75 : y + h - 0.75;
      if (dbl) { out.push({ k: 'rect', x: x + 0.1, y: py, w: pw, h: 0.4, rx: 0.08 }, { k: 'rect', x: x + w - 0.1 - pw, y: py, w: pw, h: 0.4, rx: 0.08 }); }
      else out.push({ k: 'rect', x: x + (w - pw) / 2, y: py, w: pw, h: 0.4, rx: 0.08 });
      out.push({ k: 'line', x1: x, y1: fy, x2: x + w, y2: fy });
      // nightstands
      var ny = wall === 'n' ? y : y + h - 0.4;
      out.push({ k: 'rect', x: x - 0.5, y: ny, w: 0.42, h: 0.4 });
      if (dbl) out.push({ k: 'rect', x: x + w + 0.08, y: ny, w: 0.42, h: 0.4 });
    } else {
      var px = wall === 'w' ? x + 0.12 : x + w - 0.12 - 0.4;
      var fx = wall === 'w' ? x + 0.75 : x + w - 0.75;
      if (dbl) { out.push({ k: 'rect', x: px, y: y + 0.1, w: 0.4, h: pw, rx: 0.08 }, { k: 'rect', x: px, y: y + h - 0.1 - pw, w: 0.4, h: pw, rx: 0.08 }); }
      else out.push({ k: 'rect', x: px, y: y + (h - pw) / 2, w: 0.4, h: pw, rx: 0.08 });
      out.push({ k: 'line', x1: fx, y1: y, x2: fx, y2: y + h });
      var nx = wall === 'w' ? x : x + w - 0.4;
      out.push({ k: 'rect', x: nx, y: y - 0.5, w: 0.4, h: 0.42 });
      if (dbl) out.push({ k: 'rect', x: nx, y: y + h + 0.08, w: 0.4, h: 0.42 });
    }
    return out;
  }
  function wardrobe(x, y, w, h) {
    var out = [{ k: 'rect', x: x, y: y, w: w, h: h }];
    if (w > h) { for (var i = 1; i < Math.round(w / 0.6); i++) out.push({ k: 'line', x1: x + i * w / Math.round(w / 0.6), y1: y, x2: x + i * w / Math.round(w / 0.6), y2: y + h }); }
    else { for (var j = 1; j < Math.round(h / 0.6); j++) out.push({ k: 'line', x1: x, y1: y + j * h / Math.round(h / 0.6), x2: x + w, y2: y + j * h / Math.round(h / 0.6) }); }
    return out;
  }
  function sofa(x, y, len, facing) {           // facing: direction the seat faces
    var d = 0.9, out = [];
    if (facing === 'n' || facing === 's') {
      out.push({ k: 'rect', x: x, y: y, w: len, h: d, rx: 0.08 });
      var by = facing === 'n' ? y + d - 0.22 : y;
      out.push({ k: 'rect', x: x, y: by, w: len, h: 0.22, rx: 0.05 });
      out.push({ k: 'line', x1: x + len / 2, y1: y, x2: x + len / 2, y2: y + d });
    } else {
      out.push({ k: 'rect', x: x, y: y, w: d, h: len, rx: 0.08 });
      var bx = facing === 'w' ? x + d - 0.22 : x;
      out.push({ k: 'rect', x: bx, y: y, w: 0.22, h: len, rx: 0.05 });
      out.push({ k: 'line', x1: x, y1: y + len / 2, x2: x + d, y2: y + len / 2 });
    }
    return out;
  }
  function table(cx, cy, tw, th, chairsEachLong) {
    var out = [{ k: 'rect', x: cx - tw / 2, y: cy - th / 2, w: tw, h: th, rx: 0.03 }];
    var n = chairsEachLong || 2, cs = 0.42;
    var horiz = tw >= th;
    for (var i = 0; i < n; i++) {
      if (horiz) {
        var px = cx - tw / 2 + tw * (i + 0.5) / n - cs / 2;
        out.push({ k: 'rect', x: px, y: cy - th / 2 - cs - 0.06, w: cs, h: cs, rx: 0.06 });
        out.push({ k: 'rect', x: px, y: cy + th / 2 + 0.06, w: cs, h: cs, rx: 0.06 });
      } else {
        var py = cy - th / 2 + th * (i + 0.5) / n - cs / 2;
        out.push({ k: 'rect', x: cx - tw / 2 - cs - 0.06, y: py, w: cs, h: cs, rx: 0.06 });
        out.push({ k: 'rect', x: cx + tw / 2 + 0.06, y: py, w: cs, h: cs, rx: 0.06 });
      }
    }
    return out;
  }
  function coffee(cx, cy, w, h) { return [{ k: 'rect', x: cx - w / 2, y: cy - h / 2, w: w, h: h, rx: 0.04 }]; }
  function kitchen(x, y, len, wall) {             // counter 0.6 deep against `wall`
    var out = [], d = 0.62, cx, cy, i;
    if (wall === 'n' || wall === 's') {
      var ky = wall === 'n' ? y : y - d;
      out.push({ k: 'rect', x: x, y: ky, w: len, h: d });
      // hob
      cx = x + len * 0.7; cy = ky + d / 2;
      for (i = 0; i < 4; i++) out.push({ k: 'ell', cx: cx + (i % 2 ? 0.14 : -0.14), cy: cy + (i < 2 ? 0.13 : -0.13), rx: 0.08, ry: 0.08 });
      out.push({ k: 'rect', x: x + len * 0.28 - 0.3, y: ky + 0.1, w: 0.6, h: 0.42, rx: 0.06 });
    } else {
      var kx = wall === 'w' ? x : x - d;
      out.push({ k: 'rect', x: kx, y: y, w: d, h: len });
      cx = kx + d / 2; cy = y + len * 0.7;
      for (i = 0; i < 4; i++) out.push({ k: 'ell', cx: cx + (i % 2 ? 0.13 : -0.13), cy: cy + (i < 2 ? 0.14 : -0.14), rx: 0.08, ry: 0.08 });
      out.push({ k: 'rect', x: kx + 0.1, y: y + len * 0.28 - 0.3, w: 0.42, h: 0.6, rx: 0.06 });
    }
    return out;
  }
  function wc(x, y, wall) {                       // x,y = point on wall where the WC sits (centre)
    var out = [];
    if (wall === 'n') { out.push({ k: 'rect', x: x - 0.2, y: y, w: 0.4, h: 0.18 }, { k: 'ell', cx: x, cy: y + 0.45, rx: 0.19, ry: 0.27 }); }
    if (wall === 's') { out.push({ k: 'rect', x: x - 0.2, y: y - 0.18, w: 0.4, h: 0.18 }, { k: 'ell', cx: x, cy: y - 0.45, rx: 0.19, ry: 0.27 }); }
    if (wall === 'w') { out.push({ k: 'rect', x: x, y: y - 0.2, w: 0.18, h: 0.4 }, { k: 'ell', cx: x + 0.45, cy: y, rx: 0.27, ry: 0.19 }); }
    if (wall === 'e') { out.push({ k: 'rect', x: x - 0.18, y: y - 0.2, w: 0.18, h: 0.4 }, { k: 'ell', cx: x - 0.45, cy: y, rx: 0.27, ry: 0.19 }); }
    return out;
  }
  function basin(x, y, wall) {
    if (wall === 'n') return [{ k: 'rect', x: x - 0.3, y: y, w: 0.6, h: 0.45, rx: 0.04 }, { k: 'ell', cx: x, cy: y + 0.24, rx: 0.2, ry: 0.14 }];
    if (wall === 's') return [{ k: 'rect', x: x - 0.3, y: y - 0.45, w: 0.6, h: 0.45, rx: 0.04 }, { k: 'ell', cx: x, cy: y - 0.24, rx: 0.2, ry: 0.14 }];
    if (wall === 'w') return [{ k: 'rect', x: x, y: y - 0.3, w: 0.45, h: 0.6, rx: 0.04 }, { k: 'ell', cx: x + 0.24, cy: y, rx: 0.14, ry: 0.2 }];
    return [{ k: 'rect', x: x - 0.45, y: y - 0.3, w: 0.45, h: 0.6, rx: 0.04 }, { k: 'ell', cx: x - 0.24, cy: y, rx: 0.14, ry: 0.2 }];
  }
  function tub(x, y, w, h) { return [{ k: 'rect', x: x, y: y, w: w, h: h, rx: 0.06 }, { k: 'rect', x: x + 0.08, y: y + 0.08, w: w - 0.16, h: h - 0.16, rx: 0.25 }]; }
  function shower(x, y, s) { return [{ k: 'rect', x: x, y: y, w: s, h: s }, { k: 'line', x1: x, y1: y, x2: x + s, y2: y + s }, { k: 'line', x1: x + s, y1: y, x2: x, y2: y + s }]; }
  function washer(x, y) { return [{ k: 'rect', x: x, y: y, w: 0.6, h: 0.6 }, { k: 'ell', cx: x + 0.3, cy: y + 0.3, rx: 0.2, ry: 0.2 }]; }
  function desk(x, y, w, h) { return [{ k: 'rect', x: x, y: y, w: w, h: h }, { k: 'rect', x: x + w / 2 - 0.22, y: y + h + 0.05, w: 0.44, h: 0.42, rx: 0.08 }]; }
  function cat() { var a = []; for (var i = 0; i < arguments.length; i++) a = a.concat(arguments[i]); return a; }

  /* heights + materials for the 3D model: z = [bottom, top] in metres, m = material.
     The 2D plan ignores these; model3d.js reads them. */
  // every call gets a group id; each primitive keeps its kind (f), group (grp) and index in the group (gi),
  // so the 3D model can build a real bed, sofa or kitchen from the same footprint
  var GRP = 0;
  function tag(fn, rule, kind) { return function () { var out = fn.apply(null, arguments), g = ++GRP; out.forEach(function (o, i) { o.f = kind; o.grp = g; o.gi = i; var t = rule(o, i, out); if (t) { o.z = [t[0], t[1]]; o.m = t[2]; } }); return out; }; }
  var isRect = function (o) { return o.k === 'rect'; };
  bed = tag(bed, function (o, i) { if (!isRect(o)) return null; if (i === 0) return [0, .52, 'linen']; if (o.rx === 0.08) return [.52, .64, 'white']; return [0, .5, 'oak']; }, 'bed');
  wardrobe = tag(wardrobe, function (o, i) { return i === 0 ? [0, 2.2, 'oakLight'] : null; }, 'wardrobe');
  sofa = tag(sofa, function (o, i) { return i === 0 ? [0, .42, 'fabric'] : i === 1 ? [0, .8, 'fabric'] : null; }, 'sofa');
  table = tag(table, function (o, i) { return i === 0 ? [.71, .76, 'oak'] : [0, .46, 'fabricDark']; }, 'table');
  coffee = tag(coffee, function () { return [0, .38, 'oak']; }, 'coffee');
  kitchen = tag(kitchen, function (o, i) { return i === 0 ? [0, .9, 'white'] : null; }, 'kitchen');
  wc = tag(wc, function (o) { return o.k === 'rect' ? [0, .75, 'white'] : [0, .4, 'white']; }, 'wc');
  basin = tag(basin, function (o) { return o.k === 'rect' ? [.8, .88, 'white'] : null; }, 'basin');
  tub = tag(tub, function (o, i) { return i === 0 ? [0, .55, 'white'] : null; }, 'tub');
  shower = tag(shower, function (o, i) { return i === 0 ? [0, .04, 'stone'] : null; }, 'shower');
  washer = tag(washer, function (o, i) { return i === 0 ? [0, .85, 'white'] : null; }, 'washer');
  desk = tag(desk, function (o, i) { return i === 0 ? [.72, .75, 'oak'] : [0, .46, 'fabricDark']; }, 'desk');

  /* ---------- unit templates (local coords, w x h) ----------
   * door: {v:true (vertical wall at x=c) | false (horizontal wall at y=c), c, a, b, side:+1|-1, hinge:'a'|'b'}
   * open: same shape, no leaf (a passage)
   * rooms: {n:name, t:type, r:[rects...]}  type drives windows and labels
   */
  function T1(w, h) {   // 1-bedroom. Exterior: north. Entrance: south wall, right end.
    var lv = R(0, 0, 0.62 * w, 0.64 * h), bd = R(0.62 * w, 0, w, 0.64 * h),
        kt = R(0, 0.64 * h, 0.26 * w, h), ba = R(0.26 * w, 0.64 * h, 0.5 * w, h), hl = R(0.5 * w, 0.64 * h, w, h);
    return {
      type: '1+1', beds: 1, baths: 1,
      rooms: [
        { n: 'Living + dining', t: 'living', r: [lv] },
        { n: 'Bedroom', t: 'bed', r: [bd] },
        { n: 'Kitchen', t: 'kitchen', r: [kt] },
        { n: 'Bath', t: 'bath', r: [ba] },
        { n: 'Hall', t: 'hall', r: [hl] }
      ],
      open: [{ v: false, c: 0.64 * h, a: 0.02 * w, b: 0.26 * w }, { v: false, c: 0.64 * h, a: 0.5 * w + 0.05, b: 0.62 * w - 0.05 }],
      doors: [
        { v: false, c: h, a: w - 1.3, b: w - 0.35, side: -1, hinge: 'b', main: true },
        { v: false, c: 0.64 * h, a: 0.62 * w + 0.15, b: 0.62 * w + 0.95, side: -1, hinge: 'a' },
        { v: true, c: 0.5 * w, a: 0.64 * h + 0.25, b: 0.64 * h + 1.0, side: -1, hinge: 'a' }
      ],
      balconies: [{ r: R(0.06 * w, -1.6, 0.6 * w, 0), n: 'Balcony' }],
      furn: cat(
        sofa(0.12 * w, 0.64 * h - 1.15, 2.3, 'n'), coffee(0.12 * w + 1.15, 0.64 * h - 1.75, 0.9, 0.5),
        table(0.44 * w, 0.64 * h * 0.35, 0.9, 1.4, 2),
        kitchen(0, h, 0.26 * w - 0.05, 's'),
        bed(bd, 'e', true), wardrobe(0.62 * w + 0.05, 0.05, 1.5, 0.6),
        tub(0.26 * w + 0.05, h - 0.75, 1.6, 0.7), wc(0.5 * w - 0.05, 0.64 * h + 0.5 + 0.55, 'e'), basin(0.26 * w + 0.05 + 0.35, 0.64 * h + 0.05, 'n'),
        wardrobe(w - 0.65, 0.64 * h + 0.1, 0.6, 1.3)
      )
    };
  }

  function T2(w, h) {   // 2-bedroom. Exterior: west + south. Entrance: east wall, top.
    var a = 0.55 * w, b = 0.72 * w, q = 0.42 * h, p = 0.2 * h, s = 0.55 * h;
    var b1 = R(0, 0, a, q), ba = R(b, p, w, s), lv = R(0, q, a, h), b2 = R(a, s, w, h);
    return {
      type: '2+1', beds: 2, baths: 1,
      rooms: [
        { n: 'Bedroom', t: 'bed', r: [b1] },
        { n: 'Bath', t: 'bath', r: [ba] },
        { n: 'Living + kitchen', t: 'living', r: [lv] },
        { n: 'Bedroom', t: 'bed', r: [b2] },
        { n: 'Hall', t: 'hall', r: [R(a, 0, w, p), R(a, p, b, s)] }
      ],
      open: [{ v: true, c: a, a: q + 0.08, b: s - 0.08 }],
      doors: [
        { v: true, c: w, a: 0.3, b: 1.25, side: -1, hinge: 'a', main: true },
        { v: true, c: a, a: p + 0.2, b: p + 0.95, side: -1, hinge: 'a' },
        { v: true, c: b, a: p + 0.3, b: p + 1.05, side: 1, hinge: 'a' },
        { v: false, c: s, a: a + 0.12, b: a + 0.92, side: 1, hinge: 'a' }
      ],
      balconies: [{ r: R(-1.6, q + 0.4, 0, h - 0.3), n: 'Balcony' }, { r: R(a + 0.3, h, w - 0.3, h + 1.5), n: 'Balcony' }],
      furn: cat(
        bed(b1, 'w', true), wardrobe(a - 0.65, 0.15, 0.6, 1.8),
        kitchen(0.15, q, a - 0.3, 'n'),
        table(a * 0.42, q + 1.75, 1.6, 0.85, 2),
        sofa(0.08, h - 1.0 - 0.05, 2.4, 'n'), coffee(1.3, h - 1.6, 0.9, 0.5),
        bed(b2, 'e', true), wardrobe(a + 0.08, h - 1.95, 0.6, 1.8),
        tub(w - 0.75, p + 0.05, 0.7, 1.6), wc(b + 0.65, s - 0.05, 's'), basin(b + 1.45, s - 0.05, 's')
      )
    };
  }

  function T3(w, h) {   // 3-bedroom. Exterior: north + west. Entrance: east wall.
    var c1 = 0.38 * w, c2 = 0.58 * w, c3 = 0.5 * w, c4 = 0.8 * w, c5 = 0.84 * w;
    var y1 = 0.42 * h, y2 = 0.64 * h, y3 = 0.74 * h, y4 = 0.78 * h;
    var lv = R(0, 0, c2, y1), ms = R(c2, 0, w, y1), kt = R(c1, y1, c2, y2), en = R(c4, y1, w, y2),
        b2 = R(0, y1, c1, y3), b3 = R(0, y3, c1, h), ba = R(c3, y4, c5, h), ld = R(c5, y4, w, h);
    return {
      type: '3+1', beds: 3, baths: 2,
      rooms: [
        { n: 'Living + dining', t: 'living', r: [lv] },
        { n: 'Bedroom', t: 'bed', r: [ms] },
        { n: 'Kitchen', t: 'kitchen', r: [kt] },
        { n: 'En-suite', t: 'bath', r: [en] },
        { n: 'Bedroom', t: 'bed', r: [b2] },
        { n: 'Bedroom', t: 'bed', r: [b3] },
        { n: 'Bath', t: 'bath', r: [ba] },
        { n: 'Laundry', t: 'store', r: [ld] },
        { n: 'Hall', t: 'hall', r: [R(c2, y1, c4, y2), R(c1, y2, c3, h), R(c3, y2, w, y4)] }
      ],
      open: [{ v: false, c: y1, a: c1 + 0.05, b: c2 - 0.05 }, { v: true, c: c2, a: y1 + 0.25, b: y2 - 0.25 }],
      doors: [
        { v: true, c: w, a: y2 + 0.1, b: y2 + 1.0, side: -1, hinge: 'a', main: true },
        { v: false, c: y1, a: c2 + 0.15, b: c2 + 0.95, side: -1, hinge: 'a' },
        { v: false, c: y1, a: c4 + 0.3, b: c4 + 1.0, side: -1, hinge: 'b' },
        { v: true, c: c1, a: y2 + 0.05, b: y3 - 0.05, side: -1, hinge: 'b' },
        { v: true, c: c1, a: y3 + 0.5, b: y3 + 1.3, side: -1, hinge: 'a' },
        { v: false, c: y4, a: c3 + 0.2, b: c3 + 0.95, side: 1, hinge: 'a' },
        { v: false, c: y4, a: c5 + 0.15, b: w - 0.15, side: 1, hinge: 'b' }
      ],
      balconies: [{ r: R(0.06 * w, -1.8, c2 - 0.2, 0), n: 'Loggia' }, { r: R(-1.5, 0.08 * h, 0, y1 - 0.2), n: 'Balcony' }],
      furn: cat(
        sofa(0.1, y1 - 1.0, 2.6, 'n'), coffee(1.4, y1 - 1.65, 1.0, 0.55),
        table(c2 * 0.66, y1 * 0.36, 1.8, 0.9, 3),
        kitchen(c1, y2, c2 - c1, 's'),
        bed(ms, 'e', true), wardrobe(c2 + 0.1, 0.08, 1.8, 0.6),
        bed(b2, 'w', true), bed(b3, 'w', false, 0.55), wardrobe(c1 - 0.65, y3 + 0.12, 0.6, 0.38 * (h - y3) + 0.4),
        shower(w - 1.0, y1 + 0.05, 0.95), wc(c4 + 0.05, y2 - 0.5, 'w'), basin(w - 0.05, y1 + 1.4, 'e'),
        tub(c3 + 0.05, h - 0.75, 1.6, 0.7), wc(c5 - 0.05, y4 + 0.6, 'e'), basin(c3 + 0.4, y4 + 0.05, 'n'),
        washer(w - 0.7, h - 0.7)
      )
    };
  }

  /* ---------- transforms ---------- */
  function makeTf(rect, mode) {
    var mx = mode === 'mx' || mode === 'r180', my = mode === 'my' || mode === 'r180';
    return {
      p: function (x, y) { return [rect.x + (mx ? rect.w - x : x), rect.y + (my ? rect.h - y : y)]; },
      r: function (r) {
        var a = this.p(r.x, r.y), b = this.p(r.x + r.w, r.y + r.h);
        return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), h: Math.abs(b[1] - a[1]) };
      },
      flip: mx !== my, mx: mx, my: my
    };
  }
  function tfDoor(d, tf) {
    if (d.v) {
      var a = tf.p(d.c, d.a), b = tf.p(d.c, d.b);
      return { v: true, c: a[0], a: a[1], b: b[1], side: d.side * (tf.mx ? -1 : 1), hinge: d.hinge, main: d.main };
    }
    var a2 = tf.p(d.a, d.c), b2 = tf.p(d.b, d.c);
    return { v: false, c: a2[1], a: a2[0], b: b2[0], side: d.side * (tf.my ? -1 : 1), hinge: d.hinge, main: d.main };
  }
  function tfPrim(o, tf) {
    var out;
    if (o.k === 'rect') { out = tf.r(o); out.k = 'rect'; out.rx = o.rx; }
    else if (o.k === 'ell') { var c = tf.p(o.cx, o.cy); out = { k: 'ell', cx: c[0], cy: c[1], rx: o.rx, ry: o.ry }; }
    else { var p1 = tf.p(o.x1, o.y1), p2 = tf.p(o.x2, o.y2); out = { k: 'line', x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] }; }
    out.z = o.z; out.m = o.m; out.f = o.f; out.grp = o.grp; out.gi = o.gi;
    return out;
  }

  function placeTemplate(no, pos, tplFn, rect, mode) {
    var t = tplFn(rect.w, rect.h), tf = makeTf(rect, mode);
    return {
      no: no, pos: pos, type: t.type, beds: t.beds, baths: t.baths,
      outline: [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h]],
      area: rect.w * rect.h,
      rooms: t.rooms.map(function (rm) { return { n: rm.n, t: rm.t, r: rm.r.map(function (q) { return tf.r(q); }) }; }),
      doors: t.doors.map(function (d) { return tfDoor(d, tf); }),
      open: t.open.map(function (d) { return tfDoor(d, tf); }),
      balconies: t.balconies.map(function (b) { return { n: b.n, r: tf.r(b.r) }; }),
      furn: t.furn.map(function (o) { return tfPrim(o, tf); })
    };
  }

  /* ---------- standard layouts ---------- */
  function standard(id, floors, wB, nwH, neH, sD, tpl, label) {
    var mid = W - 2 * wB, units = [];
    var cfg = tpl;  // {nw:[tplFn, mode], ...}
    units.push(placeTemplate(1, 'North-west', cfg.nw[0], R(0, 0, wB, nwH), cfg.nw[1]));
    units.push(placeTemplate(2, 'North', T1, R(wB, 0, W - wB, 6), 'id'));
    units.push(placeTemplate(3, 'North-east', cfg.ne[0], R(W - wB, 0, W, neH), cfg.ne[1]));
    units.push(placeTemplate(4, 'South-east', cfg.se[0], R(W - wB, neH, W, D), cfg.se[1]));
    units.push(placeTemplate(5, 'South', T1, R(wB, D - sD, W - wB, D), 'r180'));
    units.push(placeTemplate(6, 'South-west', cfg.sw[0], R(0, nwH, wB, D), cfg.sw[1]));
    return {
      id: id, floors: floors, label: label, units: units,
      lobby: R(wB, 6, W - wB, D - sD)
    };
  }

  var LAYOUTS = {
    C: standard('C', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], 11.1, 10.716, 11.38, 6,
      { nw: [T3, 'id'], ne: [T3, 'mx'], se: [T2, 'mx'], sw: [T2, 'id'] }, 'Typical floor')
  };

  /* ---------- penthouse layout (floors 15 and 16), drawn in plate coords ---------- */
  (function () {
    var y1 = 14.72, y2 = 10.45, LY = 12.2;
    function U(no, pos, outline, rooms, doors, open, balconies, furn, beds, baths) {
      var a = 0; rooms.forEach(function (rm) { rm.r.forEach(function (q) { a += area(q); }); });
      return { no: no, pos: pos, type: 'PH', beds: beds, baths: baths, outline: outline, area: a, rooms: rooms, doors: doors, open: open, balconies: balconies, furn: furn };
    }
    var p1 = U(1, 'West', [[0, 0], [11.8, 0], [11.8, y1], [0, y1]], [
      { n: 'Living + dining', t: 'living', r: [R(0, 0, 7.2, 7)] },
      { n: 'Bedroom', t: 'bed', r: [R(7.2, 0, 11.8, 4.8)] },
      { n: 'En-suite', t: 'bath', r: [R(9.4, 4.8, 11.8, 7)] },
      { n: 'Hall', t: 'hall', r: [R(7.2, 4.8, 9.4, 7), R(4.6, 7, 11.8, 9.4), R(4.6, 9.4, 6.2, y1)] },
      { n: 'Bedroom', t: 'bed', r: [R(0, 7, 4.6, 10.9)] },
      { n: 'Bedroom', t: 'bed', r: [R(0, 10.9, 4.6, y1)] },
      { n: 'Bath', t: 'bath', r: [R(6.2, 9.4, 9, 12)] },
      { n: 'Dressing', t: 'store', r: [R(9, 9.4, 11.8, 12)] },
      { n: 'Storage + laundry', t: 'store', r: [R(6.2, 12, 11.8, y1)] }
    ], [
      { v: true, c: 11.8, a: 7.6, b: 8.6, side: -1, hinge: 'a', main: true },
      { v: false, c: 4.8, a: 7.4, b: 8.2, side: -1, hinge: 'a' },
      { v: false, c: 4.8, a: 9.95, b: 10.7, side: -1, hinge: 'b' },
      { v: true, c: 4.6, a: 7.5, b: 8.35, side: -1, hinge: 'a' },
      { v: true, c: 4.6, a: 12.3, b: 13.15, side: -1, hinge: 'a' },
      { v: true, c: 6.2, a: 10.0, b: 10.75, side: 1, hinge: 'a' },
      { v: false, c: 9.4, a: 9.6, b: 10.4, side: 1, hinge: 'a' },
      { v: true, c: 6.2, a: 13.0, b: 13.85, side: 1, hinge: 'b' }
    ], [{ v: true, c: 7.2, a: 5.0, b: 6.8 }, { v: false, c: 7, a: 4.8, b: 7.0 }],
      [{ r: R(-2.4, 0.4, 0, 14.2), n: 'Roof terrace' }, { r: R(0.4, -2.4, 11.4, 0), n: 'Roof terrace' }],
      cat(sofa(0.3, 2.0, 2.8, 'e'), sofa(1.4, 5.6, 2.2, 'n'), coffee(2.3, 3.6, 1.0, 1.2),
        table(5.0, 2.2, 0.95, 2.0, 3), kitchen(4.8, 7.0, 2.3, 's'),
        bed(R(7.2, 0, 11.8, 4.8), 'e', true), wardrobe(7.3, 0.08, 1.7, 0.6),
        shower(10.8, 4.85, 0.95), wc(9.45, 6.4, 'w'), basin(9.9, 6.95, 's'),
        bed(R(0, 7, 4.6, 10.9), 'w', true), bed(R(0, 10.9, 4.6, y1), 'w', true),
        tub(6.25, 11.25, 1.6, 0.7), wc(8.95, 9.9, 'e'), basin(6.25, 9.95, 'w'),
        wardrobe(9.1, 11.35, 2.6, 0.6), wardrobe(9.1, 9.5, 0.6, 1.6),
        washer(10.95, 12.1), washer(10.3, 12.1)), 3, 2);

    var p2 = U(2, 'North-east', [[11.8, 0], [W, 0], [W, y2], [20.2, y2], [20.2, 6], [11.8, 6]], [
      { n: 'Bedroom', t: 'bed', r: [R(11.8, 0, 16, 6)] },
      { n: 'Bedroom', t: 'bed', r: [R(16, 0, 22, 4.6)] },
      { n: 'En-suite', t: 'bath', r: [R(22, 0, 24.6, 4.6)] },
      { n: 'Hall', t: 'hall', r: [R(16, 4.6, 24.6, 6), R(20.2, 6, 22, y2)] },
      { n: 'Bath', t: 'bath', r: [R(22, 6, 24.6, 8.6)] },
      { n: 'Storage', t: 'store', r: [R(22, 8.6, 24.6, y2)] },
      { n: 'Living + kitchen', t: 'living', r: [R(24.6, 0, W, 7.2)] },
      { n: 'Bedroom', t: 'bed', r: [R(24.6, 7.2, W, y2)] }
    ], [
      { v: true, c: 20.2, a: 7.0, b: 8.0, side: 1, hinge: 'a', main: true },
      { v: true, c: 16, a: 4.65, b: 5.5, side: -1, hinge: 'b' },
      { v: false, c: 4.6, a: 16.4, b: 17.25, side: -1, hinge: 'a' },
      { v: true, c: 22, a: 2.6, b: 3.4, side: 1, hinge: 'b' },
      { v: false, c: 6, a: 22.4, b: 23.15, side: 1, hinge: 'a' },
      { v: true, c: 22, a: 9.05, b: 9.85, side: 1, hinge: 'a' },
      { v: false, c: 7.2, a: 25.0, b: 25.85, side: 1, hinge: 'a' }
    ], [{ v: true, c: 24.6, a: 4.7, b: 5.95 }],
      [{ r: R(12.2, -2.4, 31.6, 0), n: 'Roof terrace' }, { r: R(W, 0.4, W + 2.4, 10.05), n: 'Roof terrace' }],
      cat(bed(R(11.8, 0, 16, 6), 'w', true, 0.38), wardrobe(15.35, 0.3, 0.6, 2.0),
        bed(R(16, 0, 22, 4.6), 'n', true), wardrobe(19.3, 3.95, 2.5, 0.6),
        shower(23.6, 0.05, 0.95), wc(24.55, 2.6, 'e'), basin(22.05, 1.0, 'w'),
        tub(23.85, 6.05, 0.7, 1.6), wc(22.6, 8.55, 's'), basin(22.05, 7.2, 'w'),
        sofa(29.0, 0.6, 2.8, 'w'), coffee(28.2, 2.0, 0.6, 1.1), table(27.0, 4.6, 1.8, 0.9, 3),
        kitchen(26.6, 7.2, 4.9, 's'),
        bed(R(24.6, 7.2, W, y2), 'e', true), wardrobe(26.4, y2 - 0.65, 1.8, 0.6)), 3, 2);

    var p3 = U(3, 'South', [[0, y1], [11.8, y1], [11.8, LY], [20.2, LY], [20.2, y2], [W, y2], [W, D], [0, D]], [
      { n: 'Bedroom', t: 'bed', r: [R(0, y1, 6.6, D)] },
      { n: 'Hall', t: 'hall', r: [R(6.6, y1, 11.8, 16), R(11.8, LY, 16.4, 13.6), R(11.8, 13.6, 13.2, 16)] },
      { n: 'En-suite', t: 'bath', r: [R(6.6, 16, 9.2, D)] },
      { n: 'Dressing', t: 'store', r: [R(9.2, 16, 11.8, D)] },
      { n: 'Bedroom', t: 'bed', r: [R(11.8, 16, 16.4, D)] },
      { n: 'Bath', t: 'bath', r: [R(13.2, 13.6, 16.4, 16)] },
      { n: 'Living + dining', t: 'living', r: [R(16.4, LY, 26, D)] },
      { n: 'Kitchen', t: 'kitchen', r: [R(20.2, y2, 26, LY)] },
      { n: 'Bedroom', t: 'bed', r: [R(26, y2, W, 15.2)] },
      { n: 'Study', t: 'study', r: [R(26, 15.2, W, D)] }
    ], [
      { v: false, c: LY, a: 12.3, b: 13.3, side: 1, hinge: 'a', main: true },
      { v: true, c: 6.6, a: 15.0, b: 15.85, side: -1, hinge: 'a' },
      { v: true, c: 6.6, a: 17.4, b: 18.15, side: 1, hinge: 'b' },
      { v: false, c: 16, a: 9.6, b: 10.4, side: 1, hinge: 'a' },
      { v: false, c: 16, a: 12.0, b: 12.85, side: 1, hinge: 'a' },
      { v: true, c: 13.2, a: 14.0, b: 14.8, side: 1, hinge: 'a' },
      { v: true, c: 26, a: 13.0, b: 13.85, side: 1, hinge: 'a' },
      { v: true, c: 26, a: 16.0, b: 16.85, side: 1, hinge: 'b' }
    ], [{ v: true, c: 11.8, a: 14.75, b: 15.95 }, { v: true, c: 16.4, a: 12.3, b: 13.5 }, { v: false, c: LY, a: 20.3, b: 25.9 }],
      [{ r: R(0.4, D, 31.6, D + 2.4), n: 'Roof terrace' }, { r: R(W, 10.85, W + 2.4, 18.6), n: 'Roof terrace' }],
      cat(bed(R(0, y1, 6.6, D), 'w', true), wardrobe(4.3, 18.3, 2.2, 0.6),
        tub(6.65, 18.25, 1.6, 0.7), wc(9.15, 16.6, 'e'), basin(7.4, 16.05, 'n'),
        wardrobe(9.3, 16.1, 2.4, 0.6), wardrobe(11.15, 16.8, 0.6, 1.6),
        bed(R(11.8, 16, 16.4, D), 's', true, 0.42), wardrobe(15.75, 16.1, 0.6, 1.4),
        shower(15.4, 13.65, 0.95), wc(13.8, 15.95, 's'), basin(13.25, 14.5, 'w'),
        sofa(17.0, 16.8, 2.8, 'n'), sofa(16.5, 14.0, 2.0, 'e'), coffee(18.4, 15.4, 1.1, 0.6),
        table(23.0, 15.8, 0.95, 2.0, 3), kitchen(20.4, y2, 5.4, 'n'),
        bed(R(26, y2, W, 15.2), 'e', true), wardrobe(26.1, 10.55, 0.6, 1.8),
        desk(26.6, 18.3, 1.6, 0.65), sofa(30.95, 15.8, 2.0, 'w')), 3, 2);

    LAYOUTS.P = { id: 'P', floors: [15, 16], label: 'Penthouse floor', units: [p1, p2, p3], lobby: R(11.8, 6, 20.2, LY) };
  })();

  function layoutForFloor(f) {
    for (var k in LAYOUTS) if (LAYOUTS[k].floors.indexOf(f) >= 0) return LAYOUTS[k];
    return null;
  }
  function unitInfo(layout, unit) {
    var net = Math.round(unit.area * NET);
    var balc = 0; unit.balconies.forEach(function (b) { balc += area(b.r); });
    return { net: net, gross: Math.round(net * 1.16), balcony: r1(balc) };
  }

  /* ---------- SVG rendering ---------- */
  var EPS = 0.02;
  function f(v) { return Math.round(v * 1000) / 1000; }
  function rectSvg(r, cls, extra) { return '<rect x="' + f(r.x) + '" y="' + f(r.y) + '" width="' + f(r.w) + '" height="' + f(r.h) + '"' + (cls ? ' class="' + cls + '"' : '') + (extra || '') + '/>'; }
  function poly(pts) { return pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' '); }

  function primSvg(o) {
    if (o.k === 'rect') return '<rect x="' + f(o.x) + '" y="' + f(o.y) + '" width="' + f(o.w) + '" height="' + f(o.h) + '"' + (o.rx ? ' rx="' + o.rx + '"' : '') + '/>';
    if (o.k === 'ell') return '<ellipse cx="' + f(o.cx) + '" cy="' + f(o.cy) + '" rx="' + o.rx + '" ry="' + o.ry + '"/>';
    return '<line x1="' + f(o.x1) + '" y1="' + f(o.y1) + '" x2="' + f(o.x2) + '" y2="' + f(o.y2) + '"/>';
  }

  function doorSvg(d, isOpen) {
    var gap, lo = Math.min(d.a, d.b), hi = Math.max(d.a, d.b), len = hi - lo, t = 0.5;
    if (d.v) gap = { x: d.c - t / 2, y: lo, w: t, h: len };
    else gap = { x: lo, y: d.c - t / 2, w: len, h: t };
    var s = rectSvg(gap, 'gap');
    // jambs
    if (d.v) s += '<line class="jamb" x1="' + f(d.c - 0.12) + '" y1="' + f(lo) + '" x2="' + f(d.c + 0.12) + '" y2="' + f(lo) + '"/><line class="jamb" x1="' + f(d.c - 0.12) + '" y1="' + f(hi) + '" x2="' + f(d.c + 0.12) + '" y2="' + f(hi) + '"/>';
    else s += '<line class="jamb" x1="' + f(lo) + '" y1="' + f(d.c - 0.12) + '" x2="' + f(lo) + '" y2="' + f(d.c + 0.12) + '"/><line class="jamb" x1="' + f(hi) + '" y1="' + f(d.c - 0.12) + '" x2="' + f(hi) + '" y2="' + f(d.c + 0.12) + '"/>';
    if (isOpen) return s;
    // hinge after transform: 'a' means the jamb at d.a
    var hAt = d.hinge === 'a' ? d.a : d.b, oAt = d.hinge === 'a' ? d.b : d.a;
    var H, L, J;
    if (d.v) { H = [d.c, hAt]; L = [d.c + d.side * len, hAt]; J = [d.c, oAt]; }
    else { H = [hAt, d.c]; L = [hAt, d.c + d.side * len]; J = [oAt, d.c]; }
    var cross = (L[0] - H[0]) * (J[1] - H[1]) - (L[1] - H[1]) * (J[0] - H[0]);
    var sweep = cross > 0 ? 1 : 0;
    s += '<line class="leaf' + (d.main ? ' main' : '') + '" x1="' + f(H[0]) + '" y1="' + f(H[1]) + '" x2="' + f(L[0]) + '" y2="' + f(L[1]) + '"/>';
    s += '<path class="swing" d="M' + f(L[0]) + ' ' + f(L[1]) + ' A' + f(len) + ' ' + f(len) + ' 0 0 ' + sweep + ' ' + f(J[0]) + ' ' + f(J[1]) + '"/>';
    return s;
  }

  // windows on the building envelope, for habitable rooms
  function windowsFor(room) {
    if (['living', 'bed', 'kitchen', 'study'].indexOf(room.t) < 0) return '';
    var s = '';
    room.r.forEach(function (r) {
      var edges = [];
      if (Math.abs(r.y) < EPS) edges.push({ h: true, c: 0, a: r.x, b: r.x + r.w });
      if (Math.abs(r.y + r.h - D) < EPS) edges.push({ h: true, c: D, a: r.x, b: r.x + r.w });
      if (Math.abs(r.x) < EPS) edges.push({ h: false, c: 0, a: r.y, b: r.y + r.h });
      if (Math.abs(r.x + r.w - W) < EPS) edges.push({ h: false, c: W, a: r.y, b: r.y + r.h });
      edges.forEach(function (e) {
        var L = e.b - e.a, max = room.t === 'living' ? 3.6 : 2.0, wl = Math.min(max, L - 1.0);
        if (wl < 0.8) return;
        var n = room.t === 'living' && L > 6.5 ? 2 : 1;
        for (var i = 0; i < n; i++) {
          var mid = e.a + L * (i + 0.5) / n, a = mid - wl / 2, b = mid + wl / 2, t = 0.44;
          if (e.h) {
            s += rectSvg({ x: a, y: e.c - t / 2, w: wl, h: t }, 'win');
            s += '<line class="glass" x1="' + f(a) + '" y1="' + f(e.c - 0.06) + '" x2="' + f(b) + '" y2="' + f(e.c - 0.06) + '"/><line class="glass" x1="' + f(a) + '" y1="' + f(e.c + 0.06) + '" x2="' + f(b) + '" y2="' + f(e.c + 0.06) + '"/>';
          } else {
            s += rectSvg({ x: e.c - t / 2, y: a, w: t, h: wl }, 'win');
            s += '<line class="glass" x1="' + f(e.c - 0.06) + '" y1="' + f(a) + '" x2="' + f(e.c - 0.06) + '" y2="' + f(b) + '"/><line class="glass" x1="' + f(e.c + 0.06) + '" y1="' + f(a) + '" x2="' + f(e.c + 0.06) + '" y2="' + f(b) + '"/>';
          }
        }
      });
    });
    return s;
  }

  function roomLabel(room, small) {
    // label in the largest rect of the room
    var big = room.r.slice().sort(function (p, q) { return area(q) - area(p); })[0];
    var a = 0; room.r.forEach(function (q) { a += area(q); });
    var m2 = r1(a * NET).toFixed(1).replace(/\.0$/, '') + ' m\u00B2';
    var cx = big.x + big.w / 2, cy = big.y + big.h / 2;
    if (a < 3.5 || (small && a < 4.4)) return '<text class="rl sm" x="' + f(cx) + '" y="' + f(cy + 0.12) + '">' + m2 + '</text>';
    var fit = (big.w - 0.5) / (room.n.length * 0.27), st = fit < 1 ? ' style="font-size:' + (0.46 * fit).toFixed(2) + 'px"' : '';   // long name in a narrow room: smaller letters
    return '<text class="rl"' + st + ' x="' + f(cx) + '" y="' + f(cy - 0.08) + '">' + room.n + '</text><text class="ra" x="' + f(cx) + '" y="' + f(cy + 0.42) + '">' + m2 + '</text>';
  }

  function coreSvg(lobby, layoutId) {
    var c = CORE, s = '';
    s += rectSvg(lobby, 'lobby');
    // stairs: two flights, treads
    var sx = c.x + 0.15, sw = 2.9, sy = c.y + 0.15, sh = c.h - 0.3;
    s += rectSvg({ x: c.x, y: c.y, w: 3.2, h: c.h }, 'corewall');
    var g = '';
    for (var i = 0; i <= 12; i++) { var ty = sy + 0.9 + i * (sh - 1.2) / 12; g += '<line x1="' + f(sx) + '" y1="' + f(ty) + '" x2="' + f(sx + sw) + '" y2="' + f(ty) + '"/>'; }
    g += '<line x1="' + f(sx + sw / 2) + '" y1="' + f(sy + 0.9) + '" x2="' + f(sx + sw / 2) + '" y2="' + f(sy + sh - 0.3) + '"/>';
    s += '<g class="stair">' + g + '</g>';
    // lifts
    [[c.x + 3.4, c.y + 0.1], [c.x + 3.4, c.y + 2.6]].forEach(function (p) {
      var L = { x: p[0], y: p[1], w: 2.45, h: 2.3 };
      s += rectSvg(L, 'lift') + '<line class="liftx" x1="' + f(L.x + 0.2) + '" y1="' + f(L.y + 0.2) + '" x2="' + f(L.x + L.w - 0.2) + '" y2="' + f(L.y + L.h - 0.2) + '"/><line class="liftx" x1="' + f(L.x + L.w - 0.2) + '" y1="' + f(L.y + 0.2) + '" x2="' + f(L.x + 0.2) + '" y2="' + f(L.y + L.h - 0.2) + '"/>';
    });
    s += rectSvg({ x: c.x, y: c.y, w: c.w, h: c.h }, 'coreedge');
    s += '<text class="cl" x="' + f(c.x + 1.6) + '" y="' + f(c.y + 0.55) + '">Stairs</text>';
    s += '<text class="cl" x="' + f(c.x + 4.6) + '" y="' + f(c.y + c.h + 0.75) + '">Lifts</text>';
    s += '<text class="cl" x="' + f((lobby.x + lobby.x + lobby.w) / 2) + '" y="' + f(lobby.y + lobby.h - 0.45) + '">Lobby</text>';
    return s;
  }

  function northArrow(x, y) {
    return '<g class="north" transform="translate(' + x + ' ' + y + ')"><circle class="bg" r="1.1"/><circle r="0.9"/><path d="M0 -0.75 L0.34 0.45 L0 0.22 L-0.34 0.45 Z"/><text x="0" y="-1.15">N</text></g>';
  }
  function scaleBar(x, y) {
    var s = '<g class="scale" transform="translate(' + x + ' ' + y + ')"><rect class="bg" x="-0.4" y="-0.35" width="6.3" height="1.5"/>';
    for (var i = 0; i < 5; i++) s += '<rect x="' + i + '" y="0" width="1" height="0.22" class="' + (i % 2 ? 'w' : 'b') + '"/>';
    s += '<text x="0" y="0.75">0</text><text x="5" y="0.75">5 m</text></g>';
    return s;
  }

  /**
   * render(layout, opts)
   *  opts.status: {unitNo: 'available'|'reserved'|'sold'}
   *  opts.ids:    {unitNo: 'A-07-03'}
   *  opts.focus:  unitNo  -> crop to this unit, fade the others
   *  opts.labels: show room labels (default true)
   */
  function render(layout, opts) {
    opts = opts || {};
    var st = opts.status || {}, ids = opts.ids || {}, focus = opts.focus;
    var units = layout.units;
    var fills = '', balc = '', furn = '', walls = '', openings = '', labels = '', hits = '';
    units.forEach(function (u) {
      var cls = 'unit ' + (st[u.no] || 'none') + (focus && focus !== u.no ? ' dim' : '');
      fills += '<polygon class="ufill ' + (st[u.no] || 'none') + '" points="' + poly(u.outline) + '"/>';
      u.balconies.forEach(function (b) {
        balc += rectSvg(b.r, 'balc');
        var cx = b.r.x + b.r.w / 2, cy = b.r.y + b.r.h / 2, vert = b.r.h > b.r.w * 1.4;
        balc += '<text class="bl"' + (vert ? ' transform="rotate(-90 ' + f(cx) + ' ' + f(cy) + ')"' : '') + ' x="' + f(cx) + '" y="' + f(cy + 0.12) + '">' + b.n + '</text>';
      });
      furn += u.furn.map(primSvg).join('');
      u.rooms.forEach(function (rm) {
        rm.r.forEach(function (r) { walls += rectSvg(r, 'iw'); });
        openings += windowsFor(rm);
        if (opts.labels !== false) labels += roomLabel(rm, !focus);
      });
      walls += '<polygon class="uw" points="' + poly(u.outline) + '"/>';
      u.open.forEach(function (d) { openings += doorSvg(d, true); });
      u.doors.forEach(function (d) { openings += doorSvg(d, false); });
      // hit / hover outline layer
      // id label sits above the name in the unit's largest room, so it never collides with walls
      var big = null, ba = 0;
      u.rooms.forEach(function (rm) { rm.r.forEach(function (q) { if (rm.t !== 'hall' && area(q) > ba) { ba = area(q); big = q; } }); });
      var c = [big.x + big.w / 2, big.y + big.h / 2 - 0.62 - 1.25];
      hits += '<g class="' + cls + '" data-unit="' + u.no + '"' + (ids[u.no] ? ' data-id="' + ids[u.no] + '" tabindex="0" role="button"' : '') + '>' +
        '<polygon class="uhit" points="' + poly(u.outline) + '"/>' +
        (ids[u.no] && !focus ? '<text class="uid" x="' + f(c[0]) + '" y="' + f(c[1] + 1.25) + '">' + ids[u.no] + '</text>' : '') +
        '</g>';
    });
    var core = coreSvg(layout.lobby, layout.id);
    var env = '<rect class="ew" x="0" y="0" width="' + W + '" height="' + D + '"/>';
    var vb;
    if (focus) {
      var fu = units.filter(function (u) { return u.no === focus; })[0];
      var xs = [], ys = [];
      fu.outline.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); });
      fu.balconies.forEach(function (b) { xs.push(b.r.x, b.r.x + b.r.w); ys.push(b.r.y, b.r.y + b.r.h); });
      var x0 = Math.min.apply(0, xs) - 1.2, y0 = Math.min.apply(0, ys) - 1.2, x1 = Math.max.apply(0, xs) + 1.2, y1 = Math.max.apply(0, ys) + 2.2;
      vb = [x0, y0, x1 - x0, y1 - y0];
    } else vb = [-3.6, -4.2, W + 7.2, D + 8.4];
    var extras = focus
      ? northArrow(vb[0] + vb[2] - 1.3, vb[1] + 2.2) + scaleBar(vb[0] + 0.6, vb[1] + vb[3] - 1.2)
      : northArrow(W + 2.2, -2.2) + scaleBar(-3.2, D + 3.0);
    return '<svg class="plan' + (focus ? ' focus' : '') + '" viewBox="' + vb.map(f).join(' ') + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opts.title || 'Floor plan') + '">' +
      '<g class="l-fill">' + fills + '</g>' +
      '<g class="l-balc">' + balc + '</g>' +
      '<g class="l-core">' + core + '</g>' +
      '<g class="l-furn">' + furn + '</g>' +
      '<g class="l-walls">' + walls + env + '</g>' +
      '<g class="l-open">' + openings + '</g>' +
      '<g class="l-text">' + labels + '</g>' +
      '<g class="l-units">' + hits + '</g>' +
      (focus ? dimOthers(units, focus) : '') +
      '<g class="l-extra">' + extras + '</g>' +
      '</svg>';
  }

  /* ---------- simple drawings (what visitors see) ---------- */
  function bigRoom(u) {
    var big = null, ba = 0;
    u.rooms.forEach(function (rm) { rm.r.forEach(function (q) { if (rm.t !== 'hall' && area(q) > ba) { ba = area(q); big = q; } }); });
    return big;
  }
  function unitBox(u, withBalc) {
    var xs = [], ys = [];
    u.outline.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); });
    if (withBalc) u.balconies.forEach(function (b) { xs.push(b.r.x, b.r.x + b.r.w); ys.push(b.r.y, b.r.y + b.r.h); });
    var x0 = Math.min.apply(0, xs), y0 = Math.min.apply(0, ys);
    return { x: x0, y: y0, w: Math.max.apply(0, xs) - x0, h: Math.max.apply(0, ys) - y0 };
  }
  /**
   * renderFloor(layout, opts): one floor as clean blocks, one per apartment.
   *  opts.info: {unitNo: {id, type:'2-bed', area:'88 m²', note:'€134,500' | 'Sold', status}}
   */
  function renderFloor(layout, opts) {
    opts = opts || {};
    var info = opts.info || {}, s = '', units = layout.units;
    var lob = layout.lobby, c = CORE;
    s += '<rect class="s-plate" x="0" y="0" width="' + W + '" height="' + D + '"/>';
    units.forEach(function (u) { u.balconies.forEach(function (b) { s += rectSvg(b.r, 's-balc'); }); });
    s += rectSvg(lob, 's-lobby') + rectSvg(c, 's-core');
    s += '<text class="s-cl" x="' + f(c.x + c.w / 2) + '" y="' + f(c.y + c.h / 2 + 0.2) + '">Lifts + stairs</text>';
    units.forEach(function (u, k) {
      var inf = info[u.no] || {}, st = inf.status || 'none';
      var inner = '';
      u.rooms.forEach(function (rm) { rm.r.forEach(function (r) { inner += rectSvg(r, 's-room'); }); });
      var big = bigRoom(u), cx = big.x + big.w / 2, cy = big.y + big.h / 2;
      var lab = inf.type ? '<g class="s-lab" transform="translate(' + f(cx) + ' ' + f(cy) + ')">' +
        '<text class="s-t" y="-0.35">' + inf.type + '</text>' +
        '<text class="s-a" y="0.55">' + inf.area + '</text>' +
        '<text class="s-n" y="1.35">' + inf.note + '</text></g>' : '';
      s += '<g class="s-unit ' + st + '" data-unit="' + u.no + '"' + (inf.id ? ' data-id="' + inf.id + '" tabindex="0" role="button"' : '') + ' style="--k:' + k + '">' +
        '<polygon class="s-fill" points="' + poly(u.outline) + '"/>' + '<g class="s-rooms">' + inner + '</g>' +
        '<polygon class="s-edge" points="' + poly(u.outline) + '"/>' + lab + '</g>';
    });
    s += '<rect class="s-env" x="0" y="0" width="' + W + '" height="' + D + '"/>';
    var vb = [-3, -3.2, W + 6, D + 6.4];
    return '<svg class="splan" viewBox="' + vb.join(' ') + '" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="' + (opts.title || 'Floor plan') + '">' + s +
      northArrow(W + 1.7, -1.6) + '</svg>';
  }
  /**
   * renderUnit(layout, unitNo, opts): one apartment, rooms named, no furniture.
   */
  function renderUnit(layout, no, opts) {
    opts = opts || {};
    var u = layout.units.filter(function (q) { return q.no === no; })[0];
    var floors = '', walls = '', openings = '', labels = '', balc = '';
    u.balconies.forEach(function (b) {
      balc += rectSvg(b.r, 'u-balc');
      var cx = b.r.x + b.r.w / 2, cy = b.r.y + b.r.h / 2, vert = b.r.h > b.r.w * 1.4;
      balc += '<text class="u-bl"' + (vert ? ' transform="rotate(-90 ' + f(cx) + ' ' + f(cy) + ')"' : '') + ' x="' + f(cx) + '" y="' + f(cy + 0.12) + '">' + b.n + ' ' + r1(area(b.r)).toFixed(1).replace(/\.0$/, '') + ' m\u00B2</text>';
    });
    u.rooms.forEach(function (rm) {
      rm.r.forEach(function (r) { floors += rectSvg(r, 'u-fl ' + rm.t); walls += rectSvg(r, 'iw'); });
      openings += windowsFor(rm);
      labels += roomLabel(rm, false);
    });
    walls += '<polygon class="uw" points="' + poly(u.outline) + '"/>';
    u.open.forEach(function (d) { openings += doorSvg(d, true); });
    u.doors.forEach(function (d) { openings += doorSvg(d, false); });
    var b = unitBox(u, true), m = 1.3;
    var vb = [b.x - .6, b.y - 1.6, b.w + 1.2, b.h + 3];   // the compass stands above the plan, the scale below it
    return '<svg class="plan uplan" viewBox="' + vb.map(f).join(' ') + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (opts.title || 'Floor plan') + '">' +
      '<g class="l-balc">' + balc + '</g><g class="l-fl">' + floors + '</g><g class="l-walls">' + walls + '</g><g class="l-open">' + openings + '</g><g class="l-text">' + labels + '</g>' +
      '<g class="l-extra">' + northArrow(vb[0] + vb[2] - 1.15, vb[1] + .85).replace(')">', ') scale(.55)">') + scaleBar(vb[0] + .6, vb[1] + vb[3] - .95) + '</g></svg>';
  }
  function dimOthers(units, focus) {
    return '<g class="l-dim">' + units.filter(function (u) { return u.no !== focus; }).map(function (u) { return '<polygon points="' + poly(u.outline) + '"/>'; }).join('') + '</g>';
  }
  function centroid(pts) {
    // area-weighted centroid; for L/U shapes fall back to the largest room
    var a = 0, cx = 0, cy = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1];
      a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c;
    }
    a /= 2; return [cx / (6 * a), cy / (6 * a)];
  }

  var API = { W: W, D: D, NET: NET, LAYOUTS: LAYOUTS, layoutForFloor: layoutForFloor, unitInfo: unitInfo, render: render, renderFloor: renderFloor, renderUnit: renderUnit, unitBox: unitBox, CORE: CORE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Plans = API;
})(window);
