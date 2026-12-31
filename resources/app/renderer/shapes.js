// THE SHAPE MACHINE: pictures made of solid shapes that melt into each other, like the sprites of the game: flat colours,
// a black line all around, thinner lines where one piece is in front of another, a soft shadow below.
// It only makes pixels (no page, no canvas), so the tests and the tools can use it too: SH.render(doc, view, size) -> { w, h, data }.
//
// The world: x = to the right in the side view (where the thing looks), y = up, z = towards you in the side view.
// The picture is 1 unit wide: from -0.5 to 0.5. A doc:
//   { v: 1, kind, size: 128, look: 'game', line: 1, shade: 1, tint: false, zoom, ox, oy, tilt: degrees seen from above (front / back),
//     parts: [ { id, name, shape, at: [x,y,z], rot: [side, turn, roll] degrees, size: [..], body, melt, mirror, cut, views,
//                color, color2, grad: { from, to, axis }, pat: { kind, color, amount, scale, seed }, edge: { kind, amount, size },
//                shine, flat, line, pts, bend, hide } ] }
// Shapes: ball [rx, ry, rz] · egg [rx, ry, rz] + taper · capsule [length, r1, r2] (along x) · cone [length, r1, r2] · box [w/2, h/2, d/2] + round, taper
//   · poly (pts = a closed drawing) [scale x, scale y, thickness/2] · tube (pts = a curve) [r1, r2] · pic (your own drawing) [w/2, h/2] · stamp (eyes, rivets...) [size, size].
// Parts with the same `body` become one body (melt = how much they flow together); other bodies get a line between them.
'use strict';

const SH = {
  SHAPES: ['ball', 'egg', 'capsule', 'cone', 'box', 'cyl', 'ring', 'poly', 'tube', 'pic', 'stamp'],
  LOOKS: ['game', 'none', 'sketch', 'pixel', 'painted', 'comic'],
  EDGES: ['smooth', 'fur', 'ragged', 'scales', 'rock', 'leaves'],
  PATTERNS: ['none', 'belly', 'spots', 'stripes', 'rust', 'grain', 'weave', 'scales', 'camo', 'bricks', 'wear', 'glow', 'veins', 'speckle'],
  STAMPS: ['dot', 'angry', 'round', 'closed', 'wide', 'mouth', 'teeth', 'rivet', 'screw', 'slot', 'lens', 'cross', 'stitch', 'vent', 'gem', 'nostril', 'heart', 'skull', 'star', 'eye', 'maw'],
  pics: new Map(),          // src -> { w, h, data } of the user's own drawings
  // ------------------------------------------------------------ small helpers
  hash(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; },
  noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), H = SH.hash; return (H(i, j, s) * (1 - a) + H(i + 1, j, s) * a) * (1 - b) + (H(i, j + 1, s) * (1 - a) + H(i + 1, j + 1, s) * a) * b; },
  fbm(x, y, s) { return SH.noise(x, y, s) * 0.55 + SH.noise(x * 2.1, y * 2.1, s + 7) * 0.3 + SH.noise(x * 4.3, y * 4.3, s + 13) * 0.15; },
  // nearest cell: distance to its point and its number (spots, scales, stones)
  cell(x, y, s) { const i = Math.floor(x), j = Math.floor(y); let d = 9, d2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const cx = i + a + 0.15 + 0.7 * SH.hash(i + a, j + b, s), cy = j + b + 0.15 + 0.7 * SH.hash(i + a, j + b, s + 1), q = SH.len(x - cx, y - cy); if (q < d) { d2 = d; d = q; id = SH.hash(i + a, j + b, s + 2); } else if (q < d2) d2 = q; } return [d, id, d2 - d]; },
  step(a, b, x) { const v = Math.max(0, Math.min(1, (x - a) / (b - a))); return v * v * (3 - 2 * v); },
  rgb(c) { if (Array.isArray(c)) return c; const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); const v = m ? parseInt(m[1], 16) : 0x9a9a9a; return [v >> 16, (v >> 8) & 255, v & 255]; },
  hex(c) { return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); },
  mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; },
  matrix(rot) { const [a, b, c] = (rot || [0, 0, 0]).map(v => (v || 0) * Math.PI / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [ca * cb, ca * sb * sc - sa * cc, ca * sb * cc + sa * sc, sa * cb, sa * sb * sc + ca * cc, sa * sb * cc - ca * sc, -sb, cb * sc, cb * cc]; },
  /** The camera of a view: r = right, u = up, t = towards you. */
  // a view may also be { yaw, pitch, ox, oy }: seen from anywhere (0 = the side, 90 = the front)
  as: (view) => typeof view === 'string' ? view : Math.abs(Math.sin(view.yaw * Math.PI / 180)) > 0.72 ? (Math.sin(view.yaw * Math.PI / 180) > 0 ? 'front' : 'back') : 'side',
  offX: (doc, view) => view === 'side' ? doc.ox || 0 : view.ox || 0,
  camera(view, tilt, sideTilt) { if (view.yaw !== undefined) { const a = view.yaw * Math.PI / 180, q = view.pitch * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), t = [Math.sin(a), 0, Math.cos(a)]; return { r: [Math.cos(a), 0, -Math.sin(a)], u: [-t[0] * s, c, -t[2] * s], t: [t[0] * c, s, t[2] * c] }; } const p = (view === 'side' ? (sideTilt ?? 0) : (tilt ?? 0)) * Math.PI / 180, c = Math.cos(p), s = Math.sin(p); return view === 'front' ? { r: [0, 0, -1], u: [-s, c, 0], t: [c, s, 0] } : view === 'back' ? { r: [0, 0, 1], u: [s, c, 0], t: [-c, s, 0] } : { r: [1, 0, 0], u: [0, c, -s], t: [0, s, c] }; },
  project(doc, view, p) { const C = SH.camera(view, doc.tilt, doc.sideTilt), z = doc.zoom || 1; return [(C.r[0] * p[0] + C.r[1] * p[1] + C.r[2] * p[2]) * z + SH.offX(doc, view), (C.u[0] * p[0] + C.u[1] * p[1] + C.u[2] * p[2]) * z + (SH.offY(doc, view))]; },
  offY(doc, view) { return (view.yaw !== undefined ? view.oy : view === 'front' ? doc.fy : view === 'back' ? doc.by : doc.oy) || 0; },
  // a smooth curve through points (Catmull-Rom), n pieces per gap
  curve(pts, n = 5) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2].map(j => { const A = a[j] || 0, B = b[j] || 0, C = c[j] || 0, D = d[j] || 0; return 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); })); } } o.push([0, 1, 2].map(j => pts[pts.length - 1][j] || 0)); return o; },

  // ------------------------------------------------------------ one shape: how far a point is from it (negative = inside)
  /** twist = degrees from one end to the other, bend2 = bent to its side, bulge = fatter (or thinner) in the middle. */
  dist(p) {
    const D = SH.dist0(p), tw = (p.twist || 0) * Math.PI / 180, b2 = p.bend2 || 0, bu = p.bulge || 0; if ((!tw && !b2 && !bu) || p.shape === 'tube') return D;
    const m = D.mid || [0, 0, 0], L = Math.max(1e-4, D.ext[0]), f = D.f, e = D.ext, big = Math.max(e[1], e[2]), fat = 1 + Math.max(0, bu), slow = 1 / (1 + Math.abs(tw) * big / L * 0.5 + Math.abs(b2) * 0.6 + Math.abs(bu) * 0.4);
    return { ...D, ext: tw ? [e[0], Math.hypot(e[1], e[2]) * fat, Math.hypot(e[1], e[2]) * fat + Math.abs(b2) * L] : [e[0], e[1] * fat, e[2] * fat + Math.abs(b2) * L], f(x, y, z) { const q = Math.max(-1, Math.min(1, (x - m[0]) / L)); if (b2) z -= b2 * L * q * q; if (bu) { const k = Math.max(0.2, 1 + bu * (1 - q * q)); y = m[1] + (y - m[1]) / k; z = m[2] + (z - m[2]) / k; } if (tw) { const a = -tw * q / 2, c = Math.cos(a), s = Math.sin(a), Y = y - m[1], Z = z - m[2]; y = m[1] + Y * c - Z * s; z = m[2] + Y * s + Z * c; } return f(x, y, z) * slow; } };
  },
  dist0(p) {
    const s = p.size || [0.1, 0.1, 0.1];
    switch (p.shape) {
      // a body measured in slices from the top down: [height, half width, back, front] (the skin a tattoo lies on)
      case 'prof': { const L = p.prof, n = L.length, y1 = L[0][0], y0 = L[n - 1][0], w = Math.max(...L.map(q => q[1])), a = Math.min(...L.map(q => q[2])), b = Math.max(...L.map(q => q[3]));
        return { ext: [(b - a) / 2, (y1 - y0) / 2, w], mid: [(a + b) / 2, (y0 + y1) / 2, 0], f(x, y, z) { const Y = Math.max(y0, Math.min(y1, y)); let i = 1; while (i < n - 1 && Y < L[i][0]) i++; const A = L[i - 1], B = L[i], k = (A[0] - Y) / (A[0] - B[0] || 1), W = A[1] + (B[1] - A[1]) * k, u = A[2] + (B[2] - A[2]) * k, v = A[3] + (B[3] - A[3]) * k, D = (v - u) / 2, m = (u + v) / 2, d = (Math.sqrt((z / W) ** 2 + ((x - m) / D) ** 2) - 1) * Math.min(W, D), e = Math.abs(y - Y); return (e > 0 ? Math.sqrt(e * e + Math.max(0, d) ** 2) : d) * 0.55; } }; }
      case 'ball': case 'egg': {
        const rx = Math.max(1e-3, s[0]), ry = Math.max(1e-3, s[1]), rz = Math.max(1e-3, s[2] ?? s[1]), tp = p.taper || 0, bend = p.bend || 0;
        return { ext: [rx * (1 + Math.abs(tp)), ry + Math.abs(bend) * rx, rz * (1 + Math.abs(tp))], f(x, y, z) { if (bend) y -= bend * x * x / rx; if (tp) { const k = Math.max(0.25, 1 + tp * x / rx); y /= k; z /= k; } const a = x / rx, b = y / ry, c = z / rz, k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2); return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1; } };
      }
      case 'capsule': case 'cone': {
        const L = Math.max(1e-4, s[0]), r1 = s[1], r2 = p.shape === 'cone' ? (s[2] ?? 0.002) : (s[2] ?? s[1]), bend = p.bend || 0, sq = p.squash || 1;
        // from 0 to L along x, r1 at the start, r2 at the end
        return { ext: [L / 2 + Math.max(r1, r2), Math.max(r1, r2) + Math.abs(bend) * L, Math.max(r1, r2) * sq], mid: [L / 2, 0, 0], f(x, y, z) { if (bend) y -= bend * L * (x / L) * (x / L); if (sq !== 1) z /= sq; const t = x < 0 ? 0 : x > L ? 1 : x / L, dx = x - t * L; return Math.sqrt(dx * dx + y * y + z * z) - (r1 + (r2 - r1) * t); } };
      }
      case 'box': {
        const a = s[0], b = s[1], c = s[2] ?? s[1], r = Math.min(p.round ?? 0.008, a, b, c), tp = p.taper || 0, bend = p.bend || 0, sk = p.skew || 0;
        return { ext: [a + Math.abs(sk) * b, b * (1 + Math.max(0, Math.abs(tp))) + Math.abs(bend) * a, c], f(x, y, z) { if (sk) x -= sk * y; if (bend) y -= bend * x * x / a; let bb = b; if (tp) bb = b * Math.max(0.05, 1 + tp * x / a); const qx = Math.abs(x) - a + r, qy = Math.abs(y) - bb + r, qz = Math.abs(z) - c + r, mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0, mz = qz > 0 ? qz : 0; return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(0, Math.max(qx, qy, qz)) - r; } };
      }
      // a cylinder: half its length along x, how high, how deep; round = its edges
      case 'cyl': { const L = s[0], ry = Math.max(1e-3, s[1]), rz = Math.max(1e-3, s[2] ?? s[1]), r = Math.min(p.round ?? 0.006, L * 0.9, ry * 0.9, rz * 0.9), tp = p.taper || 0, bend = p.bend || 0, k = 1 + Math.abs(tp), mn = Math.min(ry, rz);
        return { ext: [L, ry * k + Math.abs(bend) * L, rz * k], f(x, y, z) { if (bend) y -= bend * x * x / L; if (tp) { const q = Math.max(0.05, 1 + tp * x / L); y /= q; z /= q; } const a = Math.abs(x) - L + r, b = (Math.sqrt((y / ry) ** 2 + (z / rz) ** 2) - 1) * mn + r, ma = a > 0 ? a : 0, mb = b > 0 ? b : 0; return (Math.sqrt(ma * ma + mb * mb) + Math.min(0, Math.max(a, b)) - r) * (tp ? 0.85 : 1); } }; }
      // a ring lying in the x-y plane: how wide, how high, how thick
      case 'ring': { const rx = Math.max(1e-3, s[0]), ry = Math.max(1e-3, s[1]), th = s[2] ?? 0.02, k = Math.min(rx, ry), bend = p.bend || 0;
        return { ext: [rx + th, ry + th + Math.abs(bend) * rx, th], f(x, y, z) { if (bend) y -= bend * x * x / rx; const a = x / rx, b = y / ry, q = Math.sqrt(a * a + b * b), g = Math.sqrt((a / rx) ** 2 + (b / ry) ** 2) || 1e-9, d = q < 1e-6 ? -k : q * (q - 1) / g; return Math.sqrt(d * d + z * z) - th; } }; }
      case 'poly': {
        const sx = s[0] || 1, sy = s[1] || 1, th = s[2] ?? 0.02, r = p.round ?? 0.004, P = (p.curve ? SH.closed(p.pts, 5) : p.pts).map(q => [q[0] * sx, q[1] * sy]), n = P.length, bev = p.bevel || 0;
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
        return { ext: [(x1 - x0) / 2 + r, (y1 - y0) / 2 + r, th + r], mid: [(x0 + x1) / 2, (y0 + y1) / 2, 0], poly: P, f(x, y, z) {
          let d = 1e9, sg = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9))), bx = wx - ex * h, by = wy - ey * h, q = bx * bx + by * by; if (q < d) d = q; const c1 = y >= a[1], c2 = y < b[1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sg = -sg; }
          const e = sg * Math.sqrt(d) - r, w = Math.abs(z) - th;
          if (bev) { const f2 = Math.max(e, w + Math.max(0, 1 + e / bev) * th); return f2 * 0.6; }      // sharp towards the edge, like a blade
          return Math.max(e, w) > 0 && e > 0 && w > 0 ? Math.sqrt(e * e + w * w) : Math.max(e, w); } };
      }
      case 'tube': {
        const r1 = s[0], r2 = s[1] ?? s[0], rm = s[2] || 0, C = SH.curve(p.pts, 5), n = C.length - 1; let b = [9, 9, 9], B = [-9, -9, -9]; for (const q of C) for (let j = 0; j < 3; j++) { b[j] = Math.min(b[j], q[j]); B[j] = Math.max(B[j], q[j]); }
        const R = Math.max(r1, r2, rm), rad = (t) => rm ? (t < 0.5 ? r1 + (rm - r1) * SH.step(0, 0.5, t) : rm + (r2 - rm) * SH.step(0.5, 1, t)) : r1 + (r2 - r1) * t;
        const G = new Float64Array(n * 7); // the pieces of the curve in a row (start, way, 1 / length²): much faster to go through
        for (let i = 0; i < n; i++) { const a = C[i], c = C[i + 1], e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; G.set([a[0], a[1], a[2], e[0], e[1], e[2], 1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] || 1e-9)], i * 7); }
        const o = { ext: [0, 1, 2].map(j => (B[j] - b[j]) / 2 + R), mid: [0, 1, 2].map(j => (B[j] + b[j]) / 2), along: 0, line: C, R, f(x, y, z) { let d = 1e9; for (let i = 0, g = 0; i < n; i++, g += 7) { const ex = G[g + 3], ey = G[g + 4], ez = G[g + 5], wx = x - G[g], wy = y - G[g + 1], wz = z - G[g + 2]; let h = (wx * ex + wy * ey + wz * ez) * G[g + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h; const qx = wx - ex * h, qy = wy - ey * h, qz = wz - ez * h, q2 = qx * qx + qy * qy + qz * qz; if (q2 > (d + R) * (d + R)) continue; const q = Math.sqrt(q2) - rad((i + h) / n); if (q < d) { d = q; o.along = (i + h) / n; } } return d; } };
        return o;
      }
    }
    return { ext: [0.01, 0.01, 0.01], f: () => 1 };
  },
  closed(pts, n) { const o = [], m = pts.length; for (let i = 0; i < m; i++) { const a = pts[(i + m - 1) % m], b = pts[i], c = pts[(i + 1) % m], d = pts[(i + 2) % m]; if (b[2] || c[2]) { o.push([b[0], b[1]]); continue; } for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } return o; },

  // the parts ready for one view: turned into bodies, with their box on the picture
  // the outline of a shape: what the maker says about its piece (inkP), and over it what was said about the shape itself (ink)
  //   w = how thick (1 = like the rest, 0 = none), c = its colour, in = the line where it lies over the others (1 yes, 0 no, -1 not even over itself)
  ink(p) { const a = p.inkP, b = p.ink; return { w: b?.w ?? a?.w ?? 1, c: b?.c ?? a?.c ?? '', in: b?.in ?? a?.in ?? 1 }; },
  prepare(doc, view) {
    const C = SH.camera(view, doc.tilt, doc.sideTilt), bodies = new Map(), stamps = [], all = [], paints = [];
    const add = (p, mz) => {
      if (p.hide || (p.views && !p.views.includes(SH.as(view)))) return;
      // lay = brought to the front (more than 0) or sent behind (less): it goes along the line of sight, so in the picture it stays where it was
      const oz = (p.at[2] || 0) * mz, lay = p.cut || p.paint ? 0 : p.lay || 0, at = [p.at[0] + C.t[0] * lay, p.at[1] + C.t[1] * lay, oz + C.t[2] * lay];
      if (p.shape === 'stamp') { stamps.push({ p, at, mz }); return; }
      const M = SH.matrix(p.rot), D = p.shape === 'pic' ? { ext: [p.size[0], p.size[1], 0.001], f: null } : SH.dist(p), m = D.mid || [0, 0, 0], q = { p, mz, at, M, D, lay, seed: (p.pat?.seed ?? 0) + (p.seed || 0) };
      // the box of the part in the picture
      let a = [9, 9, 9], b = [-9, -9, -9]; const e = p.edge?.kind && p.edge.kind !== 'smooth' ? (p.edge.amount ?? 0.02) : 0, gr = e * 1.15 + 0.004;
      for (let i = 0; i < 8; i++) { const l = [m[0] + (i & 1 ? 1 : -1) * D.ext[0], m[1] + (i & 2 ? 1 : -1) * D.ext[1], m[2] + (i & 4 ? 1 : -1) * D.ext[2]], w = [M[0] * l[0] + M[1] * l[1] + M[2] * l[2] + at[0], M[3] * l[0] + M[4] * l[1] + M[5] * l[2] + at[1], (M[6] * l[0] + M[7] * l[1] + M[8] * l[2]) * mz + at[2]];
        const s = [C.r[0] * w[0] + C.r[1] * w[1] + C.r[2] * w[2], C.u[0] * w[0] + C.u[1] * w[1] + C.u[2] * w[2], C.t[0] * w[0] + C.t[1] * w[1] + C.t[2] * w[2]]; for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], s[j] - gr); b[j] = Math.max(b[j], s[j] + gr); } }
      // a curve on the picture: a ray far from it needs no measuring at all
      if (D.line) q.flat = { R: D.R + gr, l: new Float64Array(D.line.flatMap(l => { const w = [M[0] * l[0] + M[1] * l[1] + M[2] * l[2] + at[0], M[3] * l[0] + M[4] * l[1] + M[5] * l[2] + at[1], (M[6] * l[0] + M[7] * l[1] + M[8] * l[2]) * mz + at[2]]; return [C.r[0] * w[0] + C.r[1] * w[1] + C.r[2] * w[2], C.u[0] * w[0] + C.u[1] * w[1] + C.u[2] * w[2]]; })) };
      q.box = [a, b]; q.sc = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; q.sr = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2];
      q.far = view === 'side' && oz < -0.012 && (mz < 0 || p.split === '-'); q.lum = q.far ? 1 : 0;
      q.c1 = SH.rgb(p.color); q.c2 = p.color2 ? SH.rgb(p.color2) : null; q.pc = p.pat?.color ? SH.rgb(p.pat.color) : null;
      if (p.paint && D.f) { paints.push(q); return; }
      const key = p.shape === 'pic' ? 'pic' + all.length : (p.body || 'p' + (p.id || all.length)) + ((p.mirror || p.split) && !p.join && !(p.fuse && SH.ink(p).in < 1) ? p.split || (mz < 0 ? '-' : '+') : '') + (lay ? '@' + lay : '');
      if (!bodies.has(key)) bodies.set(key, { key, lay, parts: [], cuts: [], box: [[9, 9, 9], [-9, -9, -9]] });
      const B = bodies.get(key); (p.cut ? B.cuts : B.parts).push(q); all.push(q);
      if (!p.cut) { const k = (p.melt || 0) * 0.5; for (let j = 0; j < 3; j++) { B.box[0][j] = Math.min(B.box[0][j], a[j] - k); B.box[1][j] = Math.max(B.box[1][j], b[j] + k); } }
    };
    for (const p of doc.parts) { add(p, 1); if (p.mirror) add(p, -1); }
    const deep = (q, lay) => lay ? { ...q, at: [q.at[0] + C.t[0] * lay, q.at[1] + C.t[1] * lay, q.at[2] + C.t[2] * lay] } : q;
    // a cut with body "*" cuts everything
    const every = bodies.get('*'); if (every) { bodies.delete('*'); for (const B of bodies.values()) B.cuts.push(...every.cuts.map(q => deep(q, B.lay))); }
    // a piece at another depth is a body of its own, with the same cuts as before
    for (const [key, B] of bodies) if (B.lay) { const o = bodies.get(key.slice(0, key.lastIndexOf('@'))); if (o) B.cuts.push(...o.cuts.filter(q => q.p.body !== '*').map(q => deep(q, B.lay))); }
    // a glow (under: true) is painted first, and everything else over it
    return { C, bodies: [...bodies.values()].filter(b => b.parts.length).sort((a, b) => (b.parts[0].p.under ? 1 : 0) - (a.parts[0].p.under ? 1 : 0)), stamps, paints };
  },

  // the rough edge of a part at a point of the picture (how much it sticks out there)
  rough(q, sx, sy) {
    const e = q.p.edge; if (!e || !e.kind || e.kind === 'smooth') return 0;
    const A = e.amount ?? 0.02, z = Math.max(0.006, e.size ?? 0.04), sd = q.seed + 31;
    if (e.kind === 'rock') return A * (SH.cell(sx / z, sy / z, sd)[2] * 0.9 - 0.45) * -1;
    if (e.kind === 'ragged') return A * (SH.fbm(sx / z * 1.6, sy / z * 1.6, sd) * 2.2 - 1.1);
    const dx = (sx - q.sc[0]) / q.sr[0], dy = (sy - q.sc[1]) / q.sr[1], per = Math.PI * (q.sr[0] + q.sr[1]), n = Math.max(5, Math.round(per / z)), u = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * n, i = Math.floor(u) % n, f = u - Math.floor(u), h = SH.hash(i, 5, sd);
    if (e.kind === 'fur') { const down = dx < 0 ? f : 1 - f; return A * ((0.45 + 0.75 * h) * Math.pow(down, 1.4) - 0.25); }       // tufts that hang down
    if (e.kind === 'leaves') return A * ((0.7 + 0.5 * h) * Math.sin(Math.PI * f) - 0.35);
    return A * (0.8 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) - 0.4);                                                        // scales
  },
  // is this point of the picture further from the curve than its thickness?
  away(q, x, y, m) { const l = q.l, r = (q.R + m) ** 2; for (let i = 0; i + 3 < l.length; i += 2) { const ex = l[i + 2] - l[i], ey = l[i + 3] - l[i + 1], wx = x - l[i], wy = y - l[i + 1]; let h = (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9); h = h < 0 ? 0 : h > 1 ? 1 : h; const a = wx - ex * h, b = wy - ey * h; if (a * a + b * b <= r) return false; } return true; },
  len(a, b, c) { return Math.sqrt(a * a + b * b + (c === undefined ? 0 : c * c)); },
  smin(a, b, k) { if (k <= 0) return a < b ? a : b; const h = Math.max(k - Math.abs(a - b), 0) / k; return (a < b ? a : b) - h * h * k * 0.25; },
  local(q, x, y, z, o) { x -= q.at[0]; y -= q.at[1]; z = (z - q.at[2]) * q.mz; const M = q.M; o[0] = M[0] * x + M[3] * y + M[6] * z; o[1] = M[1] * x + M[4] * y + M[7] * z; o[2] = M[2] * x + M[5] * y + M[8] * z; return o; },

  // ------------------------------------------------------------ the colour of a point of a part
  paint(q, l, along, nu, doc, W) {
    if (q.p.tone && W) return SH.tone(q, along, W);
    const p = q.p, e = q.D.ext, m = q.D.mid || [0, 0, 0], u = (l[0] - m[0]) / e[0], v = (l[1] - m[1]) / e[1], w = (l[2] - m[2]) / e[2];
    let c = q.c1;
    if (q.c2) { const g = p.grad || {}, k = g.axis === 'x' ? (p.shape === 'tube' ? along * 2 - 1 : u) : g.axis === 'z' ? w : -v; c = SH.mix(c, q.c2, SH.step(g.from ?? -0.2, g.to ?? 0.6, k)); }
    const t = p.pat; if (!t || !t.kind || t.kind === 'none') return c;
    const am = t.amount ?? 0.5, sc = Math.max(0.004, t.scale ?? 0.05), sd = q.seed + 101, pc = q.pc || SH.mix(c, [30, 26, 24], 0.45);
    // measured on the part, so it stays when you look from another side (x along, y up, z round)
    const X = l[0] / sc, Y = (l[1] + l[2] * 0.6) / sc;
    let k = 0;
    switch (t.kind) {
      case 'belly': k = SH.step(0.75 - am * 1.1, 0.95 - am * 1.1, -v); break;
      case 'spots': { const s = SH.cell(X, Y, sd); k = s[1] < 0.35 + am * 0.6 ? 1 - SH.step(0.2 + 0.22 * am, 0.3 + 0.22 * am, s[0]) : 0; break; }
      case 'stripes': { const wv = SH.noise(Y * 0.5, X * 0.3, sd) * 1.6, f = Math.abs(((p.shape === 'tube' ? along * 6 / (sc * 12) : X * 0.5) + wv * 0.35) % 1); k = SH.step(am * 0.5 + 0.06, am * 0.5, Math.abs(f - 0.5)) * SH.step(-0.9, -0.2, v + 0.3); break; }
      case 'rust': k = SH.step(0.72 - am * 0.42, 0.8 - am * 0.42, SH.fbm(X * 0.6, Y * 0.6, sd)); break;
      case 'grain': { const f = SH.noise(X * 0.12, Y * 1.5 + SH.noise(X * 0.2, Y * 0.3, sd) * 1.2, sd); k = am * 0.9 * SH.step(0.55, 0.72, f); break; }
      case 'weave': k = am * 0.6 * ((Math.floor(X * 1.4) + Math.floor(Y * 1.4)) & 1); break;
      case 'scales': { const row = Math.floor(Y), fx = X + (row & 1) * 0.5, a = fx - Math.floor(fx) - 0.5, b = Y - row; k = am * SH.step(0.1, 0.0, Math.abs(Math.hypot(a, b - 1) - 0.62) - 0.02); break; }
      case 'camo': k = SH.step(0.5, 0.54, SH.fbm(X * 0.45, Y * 0.45, sd) + (am - 0.5) * 0.3); break;
      case 'bricks': { const row = Math.floor(Y), fx = X * 0.5 + (row & 1) * 0.5; k = am * (Math.min(fx - Math.floor(fx), 1 - fx + Math.floor(fx)) < 0.06 || Y - row < 0.12 ? 1 : 0); break; }
      case 'wear': k = SH.step(0.62 - am * 0.35, 0.75 - am * 0.35, SH.fbm(X, Y, sd) * 0.7 + Math.max(Math.abs(u), Math.abs(v)) * 0.32); break;
      case 'glow': k = am * SH.step(1, 0.1, Math.hypot(u, v)) * 1.3; break;
      case 'veins': k = am * 1.4 * SH.step(0.12, 0.03, SH.cell(X * 0.7, Y * 0.7, sd)[2]); break;
      case 'speckle': k = SH.hash(Math.floor(X * 3), Math.floor(Y * 3), sd) < am * 0.25 ? 1 : 0; break;
    }
    return k > 0 ? SH.mix(c, pc, Math.min(1, k)) : c;
  },

  // ------------------------------------------------------------ a piece in colours of its own: flat, from one to another, or a pattern over all of it
  TONES: ['flat', 'grad', 'rainbow', 'mixed', 'stripes', 'rings', 'waves', 'zigzag', 'checks', 'dots', 'spots', 'stars', 'scales', 'camo', 'marble', 'flames', 'veins', 'cracks', 'speckle'],
  tone(q, along, W) {
    if (q.p.tone.al) { const l = q.p.tone.al; along = l[0] + (l[1] - l[0]) * along; }
    const t = q.p.tone, c = t.c, a = c[0] || [200, 200, 200], b = c[1] || a, B = t.box, X = W[0], Y = W[1], Z = W[2], S = Math.max(0.006, t.size ?? 0.06), much = t.much ?? 0.5, soft = Math.max(0.004, t.soft ?? 0.5), at = t.at ?? 0.5, u = (i) => Math.max(0, Math.min(1, ([X, Y, Z][i] - B[0][i]) / Math.max(1e-4, B[1][i] - B[0][i])));
    // where on the way from one end to the other
    const way = (h) => h === 'l' ? (q.p.shape === 'tube' ? along : 1 - u(1)) : h === 'x' ? 1 - u(0) : h === 'z' ? u(2) : h === 'r' ? Math.min(1, Math.hypot(u(0) - 0.5, u(1) - 0.5, u(2) - 0.5) * 1.6) : 1 - u(1);
    const g = (t.ang ?? 0) * Math.PI / 180, side = X * 0.8 + Z, r = Y * Math.cos(g) + side * Math.sin(g), s = side * Math.cos(g) - Y * Math.sin(g), sd = 31 + (t.seed || 0), edge = (d) => SH.step(-soft * 0.35 - 0.02, soft * 0.35 + 0.02, d); let k = 0, o = null;
    switch (t.h) {
      case 'grad': { const w = way(t.a || 'y'); if (c[2]) { const h = Math.max(0.02, Math.min(0.98, at)); o = w < h ? SH.mix(a, b, SH.step(h * (1 - soft), h, w)) : SH.mix(b, c[2], SH.step(h, h + (1 - h) * soft, w)); } else k = SH.step(at - soft / 2, at + soft / 2, w); break; }
      case 'rainbow': { const h = ((way(t.a || 'y') * (0.4 + much * 2.2) + at) % 1) * 6, f = (n) => { const x = (n + h) % 6; return Math.max(0, Math.min(1, x < 3 ? x - 1 : 5 - x)); }, l = KIT.lum(SH.hex(a)) / 255; o = [f(3), f(1), f(5)].map(v => 255 * (0.25 + 0.75 * v) * (0.55 + 0.45 * l)); break; }
      case 'mixed': { const h = SH.hash(t.n, 5, sd); k = h < much ? (c[2] && h < much * 0.4 ? 2 : 1) : 0; if (k === 2) { o = c[2]; k = 0; } break; }
      case 'stripes': k = edge(Math.abs(((r / S) % 1 + 1) % 1 - 0.5) * 2 - (1 - much)); break;
      case 'rings': k = edge(Math.abs(((q.p.shape === 'tube' ? along * 0.35 / S : Y / S) % 1 + 1) % 1 - 0.5) * 2 - (1 - much)); break;
      case 'waves': k = edge(Math.abs((((r + Math.sin(s / S * 3) * S * 0.28) / S) % 1 + 1) % 1 - 0.5) * 2 - (1 - much)); break;
      case 'zigzag': k = edge(Math.abs((((r + (Math.abs(((s / S) % 1 + 1) % 1 - 0.5) * 2 - 0.5) * S * 0.7) / S) % 1 + 1) % 1 - 0.5) * 2 - (1 - much)); break;
      case 'checks': k = (Math.floor(r / S) + Math.floor(s / S)) & 1; break;
      case 'dots': { const row = Math.floor(r / S), x = s / S + (row & 1) * 0.5; k = edge(much * 0.6 - Math.hypot(x - Math.floor(x) - 0.5, r / S - row - 0.5)); break; }
      case 'spots': { const w = SH.cell(s / S, r / S, sd); k = w[1] < 0.35 + much * 0.65 ? edge(0.18 + 0.3 * much - w[0]) : 0; break; }
      case 'stars': { const row = Math.floor(r / S), x = s / S + (row & 1) * 0.5, dx = x - Math.floor(x) - 0.5, dy = r / S - row - 0.5, w = ((Math.atan2(dx, dy) / 1.2566) % 1 + 1) % 1; k = edge(much * 0.75 * (0.45 + 0.55 * Math.abs(w - 0.5) * 2) - Math.hypot(dx, dy)); break; }
      case 'scales': { const row = Math.floor(r / S * 1.3), x = s / S + (row & 1) * 0.5; k = (0.4 + much * 0.6) * SH.step(0.16, 0.02, Math.abs(Math.hypot(x - Math.floor(x) - 0.5, r / S * 1.3 - row - 1) - 0.62)); break; }
      case 'camo': { const f = SH.fbm(s / S * 0.5, r / S * 0.5, sd); k = edge(f - (0.75 - much * 0.5)); if (c[2] && SH.fbm(s / S * 0.5 + 9, r / S * 0.5 + 4, sd) > 0.56) o = c[2]; break; }
      case 'marble': { const f = Math.sin((s / S + SH.fbm(s / S * 0.8, r / S * 0.8, sd) * 7) * 1.4); k = edge(Math.abs(f) - (1 - much)) * 0.9; break; }
      case 'flames': { const w = way(t.a || 'y') + (SH.noise(s / S, 3, sd) - 0.5) * much * 0.9 + (SH.noise(s / S * 2.7, 8, sd) - 0.5) * much * 0.35; if (c[2]) o = w < at ? a : w < at + 0.16 ? b : c[2]; else k = SH.step(at - soft * 0.12, at + soft * 0.12, w); break; }
      case 'veins': k = SH.step(0.05 + 0.2 * much, 0.02 + 0.08 * much, SH.cell(s / S * 0.7 + SH.noise(r / S, s / S, sd) * 0.6, r / S * 0.7, sd)[2]); break;
      case 'cracks': k = SH.step(0.03 + 0.09 * much, 0.02 + 0.05 * much, SH.cell(s / S * 0.6, r / S * 0.6, sd)[2]); break;
      case 'speckle': k = SH.hash(Math.floor(s / S * 5), Math.floor(r / S * 5), sd) < much * 0.45 ? 1 : 0; break;
    }
    if (t.hole && !o && k < 0.5) return null;
    const m = o || (k > 0 ? SH.mix(a, b, Math.min(1, k)) : a); return t.k < 1 ? m.map(v => v * t.k) : m;
  },

  // ------------------------------------------------------------ the picture
  lineWidth(size, base) { const s = base || size; return (s <= 64 ? 2.7 * s / 64 : s <= 128 ? 2.7 + (s - 64) / 64 * 1.0 : 3.7 + (s - 128) / 128 * 0.5) * (size / s); },
  /** Renders a doc from a view ('side' | 'front' | 'back') into size x size pixels. opts: { ss, base, look } */
  render(doc, view = 'side', size = doc.size || 128, opts = {}) {
    const look = opts.look || doc.look || 'game';
    if (look === 'pixel' && !opts.raw) return SH.pixelLook(doc, view, size, opts);
    const ss = opts.ss || (size <= 96 ? 3 : size <= 160 ? 3 : 2), W = size * ss, N = W * W, zoom = doc.zoom || 1, ox = SH.offX(doc, view), oy = SH.offY(doc, view);
    const { C, bodies, stamps, paints } = SH.prepare(doc, view), R = C.r, U = C.u, T = C.t;
    const id = new Int16Array(N), dep = new Float32Array(N).fill(-9), col = new Float32Array(N * 3), nor = new Float32Array(N), inkless = new Uint8Array(N), alpha = new Uint8Array(N), sty = new Uint8Array(N), styles = [{ w: 1, c: '', in: 1, pl: '' }], mine = doc.tint === 'own' ? new Uint8Array(N) : null;
    // the kinds of outline there are in this drawing (0 = the usual one)
    for (const B of bodies) for (const q of B.parts) { const k = SH.ink(q.p), pl = q.p.place || '', near = view === 'side' && !q.far, one = k.in === 0 ? q.p.id : '', m = B.parts.some(o => o.p.fuse && SH.ink(o.p).in < 1); let i = styles.findIndex(s => s.w === k.w && s.c === k.c && s.in === k.in && s.pl === pl && s.near === near && s.one === one && s.m === m); if (i < 0) i = styles.length < 250 ? styles.push({ ...k, pl, near, one, m }) - 1 : 0; q.sty = i; }
    const o = [0, 0, 0], eps = 0.0012, px = 1 / (W * zoom), shade = doc.shade ?? 1, light = look === 'painted';
    // drawings on the skin that lie in the same plane share their way of measuring (hundreds of strokes, one turn)
    const planes = [], PL = doc.skin ? paints.map(z => { if (!z.p.thru) return null; if ((z.M[2] * C.t[0] + z.M[5] * C.t[1] + z.M[8] * z.mz * C.t[2]) < 0.7) return 0; const key = [z.p.rot, z.mz].join(), M = z.M, a = z.at, w = a[2] * z.mz, m = z.D.mid || [0, 0, 0], e = z.D.ext; let i = planes.findIndex(p => p.key === key); if (i < 0) i = planes.push({ key, z: { at: [0, 0, 0], M, mz: z.mz }, o: [0, 0, 0] }) - 1; const x = M[0] * a[0] + M[3] * a[1] + M[6] * w, y = M[1] * a[0] + M[4] * a[1] + M[7] * w; return { i, x, y, d: M[2] * a[0] + M[5] * a[1] + M[8] * w - 9, x0: x + m[0] - e[0], x1: x + m[0] + e[0], y0: y + m[1] - e[1], y1: y + m[1] + e[1] }; }) : null;
    bodies.forEach((B, bi) => {
      const x0 = Math.max(0, Math.floor(((B.box[0][0] * zoom + ox) + 0.5) * W)), x1 = Math.min(W - 1, Math.ceil(((B.box[1][0] * zoom + ox) + 0.5) * W)), y0 = Math.max(0, Math.floor((0.5 - (B.box[1][1] * zoom + oy)) * W)), y1 = Math.min(W - 1, Math.ceil((0.5 - (B.box[0][1] * zoom + oy)) * W));
      const pic = B.parts[0].p.shape === 'pic' ? B.parts[0] : null, P = B.parts, n = P.length, dd = new Float64Array(n), rough = new Float64Array(n), z1 = B.box[1][2], z0 = B.box[0][2], anyRough = P.some(q => q.p.edge?.kind && q.p.edge.kind !== 'smooth');
      if (pic) { SH.drawPic(pic, bi, { W, x0, x1, y0, y1, zoom, ox, oy, C, id, dep, col, nor, inkless, alpha, sty }); return; }
      const cl = P[0].p.clip;
      // only the parts this ray can touch (inside their box, and as far as they melt) are measured: many times faster
      const act = new Int32Array(n); let na = 0; const reach = P.map(q => Math.max(...P.map(z => z.p.melt || 0)) + 0.002);
      const f = (x, y, z) => { let d = 1e9, kd = 1e9, km = 0; for (let a = 0; a < na; a++) { const i = act[a], q = P[i]; SH.local(q, x, y, z, o); const e = q.D.f(o[0], o[1], o[2]) - rough[i]; dd[i] = e; if (q.p.keep) { kd = Math.min(kd, e); km = q.p.melt || 0; } else d = d < 1e8 ? SH.smin(d, e, q.p.melt || 0) : e; } for (const q of B.cuts) { SH.local(q, x, y, z, o); const e = -q.D.f(o[0], o[1], o[2]); if (e > d) d = e; } return kd < 1e8 ? (d < 1e8 ? SH.smin(d, kd, km) : kd) : d; };
      for (let j = y0; j <= y1; j++) {
        const sy = (0.5 - (j + 0.5) / W - oy) / zoom;
        for (let i = x0; i <= x1; i++) {
          const sx = ((i + 0.5) / W - 0.5 - ox) / zoom;
          if (cl && SH.outside(cl, sx, sy)) continue;
          na = 0; let zt = -9, zb = 9; for (let k = 0; k < n; k++) { const b = P[k].box, m = reach[k]; if (sx < b[0][0] - m || sx > b[1][0] + m || sy < b[0][1] - m || sy > b[1][1] + m || (P[k].flat && SH.away(P[k].flat, sx, sy, m))) { dd[k] = 9; continue; } act[na++] = k; if (b[1][2] + m > zt) zt = b[1][2] + m; if (b[0][2] - m < zb) zb = b[0][2] - m; }
          if (!na || zt < dep[j * W + i]) continue;
          if (anyRough) for (let a = 0; a < na; a++) rough[act[a]] = SH.rough(P[act[a]], sx, sy);
          const bx = R[0] * sx + U[0] * sy, by = R[1] * sx + U[1] * sy, bz = R[2] * sx + U[2] * sy, at = j * W + i;
          let t = Math.min(z1, zt), d = 1, hit = false;
          const stop = Math.max(z0, zb, dep[at]);
          for (let k = 0; k < 140 && t >= stop; k++) { d = f(bx + T[0] * t, by + T[1] * t, bz + T[2] * t); if (d < eps) { hit = true; break; } t -= d * 0.92; }
          if (!hit) continue;
          const X = bx + T[0] * t, Y = by + T[1] * t, Z = bz + T[2] * t;
          const X0 = X - T[0] * B.lay, Y0 = Y - T[1] * B.lay, Z0 = Z - T[2] * B.lay;      // the same point before it was brought to the front: patterns and what is painted on it do not change
          // which way the surface looks: up or down on the picture
          const h = 0.004, nu = f(X + U[0] * h, Y + U[1] * h, Z + U[2] * h) - f(X - U[0] * h, Y - U[1] * h, Z - U[2] * h), nr = f(X + R[0] * h, Y + R[1] * h, Z + R[2] * h) - f(X - R[0] * h, Y - R[1] * h, Z - R[2] * h), nt = f(X + T[0] * h, Y + T[1] * h, Z + T[2] * h) - f(X - T[0] * h, Y - T[1] * h, Z - T[2] * h), nl = Math.hypot(nu, nr, nt) || 1, up = nu / nl, ri = nr / nl;
          // the colour: of the nearest part, flowing into the next one where they melt
          f(X, Y, Z); let best = 0; for (let k = 1; k < n; k++) if (dd[k] < dd[best]) best = k;
          let r = 0, g = 0, b = 0, sw = 0;
          for (let k = 0; k < n; k++) { const mk = Math.max(P[k].p.melt || 0, P[best].p.melt || 0) * (P[k].p.soft ?? 0.45); const w = k === best ? 1 : mk > 0 ? Math.max(0, 1 - (dd[k] - dd[best]) / mk) ** 2 : 0; if (w < 0.02) continue; const q = P[k]; SH.local(q, X, Y, Z, o); if (q.D.along !== undefined) q.D.f(o[0], o[1], o[2]); const c = SH.paint(q, o, q.D.along || 0, up, doc, [X0, Y0, Z0]); r += c[0] * w; g += c[1] * w; b += c[2] * w; sw += w; }
          r /= sw; g /= sw; b /= sw;
          // on the skin (tattoos): only what is painted is kept, and a drawing goes straight through to the skin in front of it
          let inked = !doc.skin;
          // a pattern is measured on the picture, so it is not pulled where the body turns away
          const flatW = doc.skin && (view === 'side' ? [X / 0.8, Y, 0] : [0, Y, view === 'back' ? Z + 2.1 : Z]);
          if (doc.skin) for (const q of planes) SH.local(q.z, X, Y, Z, q.o);
          if (doc.skin) for (let zi = 0; zi < paints.length; zi++) { const z = paints[zi], p = z.p; if (PL[zi] === 0) continue; if (p.thru) { const g = PL[zi], l = planes[g.i].o; if (l[0] < g.x0 || l[0] > g.x1 || l[1] < g.y0 || l[1] > g.y1 || l[2] < g.d) continue; o[0] = l[0] - g.x; o[1] = l[1] - g.y; o[2] = 0; if (z.D.f(o[0], o[1], 0) >= 0) continue; } else { SH.local(z, X, Y, Z, o); if (z.D.f(o[0], o[1], o[2]) >= 0) continue; }
            if (p.edgeY) { const [h, way, size, uneven, sd] = p.edgeY, e = h + (SH.noise((X * 0.8 + Z) / size, 3, sd + 5) - 0.5) * uneven * 0.12 + (SH.noise((X * 0.8 + Z) / size * 2.7, 8, sd + 5) - 0.5) * uneven * 0.05; if ((Y - e) * way < 0) continue; }
            if (p.mask && !SH.tone({ p: { shape: 'box', tone: p.mask } }, 0, flatW)) continue; if (p.erase) { inked = false; continue; } const c = SH.paint(z, o, z.D.along || 0, up, doc, p.tone && !['grad', 'flames', 'rainbow'].includes(p.tone.h) ? flatW : [X, Y, Z]); r = c[0]; g = c[1]; b = c[2]; inked = true; }
          else for (const z of paints) { if (sx < z.box[0][0] || sx > z.box[1][0] || sy < z.box[0][1] || sy > z.box[1][1] || (z.p.on ? !z.p.on.includes(String(P[best].p.place).split('~')[0]) : (z.p.lay || 0) !== B.lay)) continue; SH.local(z, X0, Y0, Z0, o); const e = z.D.f(o[0], o[1], o[2]) - SH.rough(z, sx, sy); if (e < 0) { const c = SH.paint(z, o, z.D.along || 0, up, doc, [X0, Y0, Z0]); r = c[0]; g = c[1]; b = c[2]; } }
          const q = P[best], fl = q.p.flat ? 0.25 : 1; let k = 1;
          if (doc.skin) { col[at * 3] = r; col[at * 3 + 1] = g; col[at * 3 + 2] = b; dep[at] = q.p.under ? -8.9 : t; id[at] = bi + 1; inkless[at] = 1; alpha[at] = inked ? 255 : 0; continue; }
          if (light) { const L = up * 0.62 - ri * 0.4 + (nt / nl) * 0.55; k = 0.62 + 0.55 * SH.step(-0.6, 1, L); }
          else {
            k -= 0.3 * shade * fl * SH.step(0.1, 0.8, -up);
            const hi = (q.p.shine ?? 0.25) * SH.step(0.5, 0.85, up); if (hi > 0) { r += (255 - r) * hi * 0.6; g += (255 - g) * hi * 0.6; b += (255 - b) * hi * 0.6; }
          }
          if (q.far) k *= 1 - 0.2 * shade;
          col[at * 3] = r * k; col[at * 3 + 1] = g * k; col[at * 3 + 2] = b * k; dep[at] = q.p.under ? -8.9 : t; id[at] = bi + 1; nor[at] = up; inkless[at] = q.p.line === false ? (q.p.ink0 || 1) : 0; if (mine) mine[at] = q.p.mine ? 1 : 0; sty[at] = q.sty;
          // glass, glow, a trail that fades: see = how much of it is seen, fade = [height where it is whole, height where it is gone]
          alpha[at] = q.p.see === undefined ? 255 : Math.round(255 * q.p.see * (q.p.fade ? Math.max(0, Math.min(1, (sy - q.p.fade[1]) / (q.p.fade[0] - q.p.fade[1]))) : 1));
        }
      }
    });
    const lw = SH.lineWidth(size, opts.base || Math.min(256, doc.size || size)) * ss * (doc.line ?? 1);
    // a ghost (the head under the hair, the body under the coat) hides what is behind it and is not drawn itself
    if (doc.skin) { for (let i = 0; i < N; i++) if (!alpha[i]) id[i] = 0; }
    else if (bodies.some(B => B.parts[0].p.ghost) && !opts.ghosts && !doc.room) { const gh = new Set(bodies.map((B, i) => B.parts[0].p.ghost ? i + 1 : 0).filter(Boolean)); for (let i = 0; i < N; i++) if (gh.has(id[i])) { id[i] = 0; alpha[i] = 0; } }
    SH.drawStamps(stamps, { W, C, zoom, ox, oy, dep, col, id, alpha, lw, lays: bodies.some(B => B.lay) || stamps.some(s => s.p.lay) ? bodies.map(B => B.lay) : null });
    const ink = SH.lines(look, { W, id, dep, col, inkless, sty, styles, lw, px, seed: 5, noOuter: opts.noOuter, crease: doc.crease ?? 0.055 });
    if (light) SH.brush(col, id, W, ss);
    if (look === 'sketch') SH.hatch(col, id, nor, W, ss, ink);
    return SH.shrink({ W, size, ss, col, id, ink, look, tint: doc.tint, mine, alpha, lineColor: doc.lineColor, styles, sty: opts.raw ? sty : null });
  },
  /** clip = [x, y, half width, half height, 0 box | 1 oval | 2 with an arch on top, how much is torn below, tears]: what is out of the frame of a painting is not seen. */
  outside(c, x, y) { const X = Math.abs(x - c[0]), Y = y - c[1]; if (X > c[2] || Math.abs(Y) > c[3]) return true; if (c[5]) { const u = ((x - c[0]) / c[2] + 1) * c[6], i = Math.floor(u), at = (k) => (k % 2 ? 1.6 : 0.3) * (0.5 + SH.hash(k, 4, 77)); if (Y < -c[3] + c[5] * (at(i) + (at(i + 1) - at(i)) * (u - i))) return true; } if (c[4] === 1) return (X / c[2]) ** 2 + (Y / c[3]) ** 2 > 1; const top = c[3] - c[2]; return c[4] === 2 && Y > top && X * X + (Y - top) ** 2 > c[2] * c[2]; },
  // a drawing of the user as one more part
  drawPic(q, bi, g) {
    const im = SH.pics.get(q.p.src); if (!im) return;
    const a = (q.p.rot?.[0] || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), R = g.C.r, U = g.C.u, T = g.C.t, cx = R[0] * q.at[0] + R[1] * q.at[1] + R[2] * q.at[2], cy = U[0] * q.at[0] + U[1] * q.at[1] + U[2] * q.at[2], t = T[0] * q.at[0] + T[1] * q.at[1] + T[2] * q.at[2], rad = Math.hypot(q.p.size[0], q.p.size[1]);
    for (let j = Math.max(0, Math.floor((0.5 - ((cy + rad) * g.zoom + g.oy)) * g.W)); j < Math.min(g.W, (0.5 - ((cy - rad) * g.zoom + g.oy)) * g.W); j++) for (let i = Math.max(0, Math.floor(((cx - rad) * g.zoom + g.ox + 0.5) * g.W)); i < Math.min(g.W, ((cx + rad) * g.zoom + g.ox + 0.5) * g.W); i++) {
      const x = ((i + 0.5) / g.W - 0.5 - g.ox) / g.zoom - cx, y = (0.5 - (j + 0.5) / g.W - g.oy) / g.zoom - cy, u = (x * ca + y * sa) / q.p.size[0] * (q.p.flip ? -1 : 1), v = (-x * sa + y * ca) / q.p.size[1]; if (Math.abs(u) >= 1 || Math.abs(v) >= 1) continue;
      const k = (Math.min(im.h - 1, Math.floor((1 - v) / 2 * im.h)) * im.w + Math.min(im.w - 1, Math.floor((u + 1) / 2 * im.w))) * 4, at = j * g.W + i; if (im.data[k + 3] < 90 || g.dep[at] > t || (q.p.clip && SH.outside(q.p.clip, x + cx, y + cy))) continue;
      const tn = q.p.tintIt ? q.c1 : [255, 255, 255]; for (let c = 0; c < 3; c++) g.col[at * 3 + c] = im.data[k + c] * tn[c] / 255; g.dep[at] = t; g.id[at] = bi + 1; g.nor[at] = 0; g.inkless[at] = q.p.line ? 0 : 1; g.alpha[at] = im.data[k + 3]; g.sty[at] = q.sty;
    }
  },
  // the black lines: all around, and thinner where one body is in front of another
  // each line belongs to the shape in front: its thickness, its colour, and whether it is drawn over the others
  lines(look, g) {
    const { W, id, dep, inkless, sty, styles } = g, ink = new Uint8Array(W * W); if (look === 'none' || g.lw <= 0) return ink;
    const mul = look === 'comic' ? 1.45 : look === 'painted' ? 0.55 : 1;
    const disc = (r) => { const o = []; const n = Math.ceil(r); for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (x * x + y * y <= r * r + 0.2) o.push(x, y); return o; };
    const RO = g.lw * mul / 2, RI = RO * 0.6, DS = styles.map(s => Array.from({ length: 7 }, (_, i) => disc(RO * s.w * (look === 'sketch' ? 0.35 + i * 0.09 : 1)))), DIS = styles.map(s => disc(RI * s.w));
    const seam = (i, j) => { const s = styles[sty[j]]; return s.w > 0 && s.in >= 0 && (s.in > 0 || styles[sty[i]].pl === s.pl); }; let now = 1;
    // a leg that melts into the body has no line where it comes out of it, nor over itself (one leg over another keeps it)
    const melted = (a, b) => a.near && ((a.in === 0 && a.pl !== b.pl) || (b.near && a.one === b.one && (a.m || a.in === 0)));
    const put = (x, y, o) => { for (let k = 0; k < o.length; k += 2) { const a = x + o[k], b = y + o[k + 1]; if (a >= 0 && b >= 0 && a < W && b < W) ink[b * W + a] = now; } };
    const wob = (x, y, s) => (SH.noise(x / (g.lw * 5), y / (g.lw * 5), s) - 0.5) * g.lw * 1.5;
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, a = id[i]; if (!a) continue;
      let out = false, inn = false, of = 0;
      // a flat side seen almost along it goes deeper by the same step in every pixel: that is a slope and not an edge
      const slope = (j) => { const s = dep[j] - dep[i], o = 2 * i - j, q = 2 * j - i; return (id[o] === a && Math.abs(dep[i] - dep[o] - s) < s * 0.25) || (id[q] === a && Math.abs(dep[q] - dep[j] - s) < s * 0.25); };
      for (const j of [i - 1, i + 1, i - W, i + W]) { const b = id[j]; if (b === a) { if (dep[j] - dep[i] > g.crease && !slope(j) && seam(i, j) && !melted(styles[sty[i]], styles[sty[j]])) { inn = true; of = sty[j]; } continue; } if (!b) out = true; else if (dep[j] > dep[i] && !inkless[j] && seam(i, j)) { inn = true; of = sty[j]; } }
      if (out && g.noOuter) continue;
      const D = DS[sty[i]]; if (out && !styles[sty[i]].w) out = false; now = (out ? sty[i] : of) + 1;
      if (out && (!inkless[i] || inkless[i] === 3)) { if (look === 'sketch') { const k = Math.floor(SH.noise(x / (g.lw * 4), y / (g.lw * 4), 3) * 6.9); put(Math.round(x + wob(x, y, 11)), Math.round(y + wob(x, y, 12)), D[k]); if (SH.noise(x / (g.lw * 9), y / (g.lw * 9), 8) > 0.42) put(Math.round(x + wob(x, y, 21) * 1.5), Math.round(y + wob(x, y, 22) * 1.5), D[0]); } else put(x, y, D[0]); }
      else if (inn && inkless[i] !== 1) put(x, y, DIS[of]);       // 2 = no line of its own, but what lies on it has one; 3 = a stroke on something: that keeps its outline
    }
    return ink;
  },
  // is this point of a small drawing under a piece that was brought further to the front? (then it gets none of the usual slack in depth)
  under: (g, k, p, t) => !!g.lays && g.id[k] > 0 && (g.lays[g.id[k] - 1] || 0) > (p.lay || 0) && g.dep[k] > t,
  // eyes, mouths, rivets, sights: small drawings that sit on the surface and turn with the view
  drawStamps(list, g) {
    const { W, C } = g;
    for (const { p, at, mz } of list) {
      const cx = C.r[0] * at[0] + C.r[1] * at[1] + C.r[2] * at[2], cy = C.u[0] * at[0] + C.u[1] * at[1] + C.u[2] * at[2], t = C.t[0] * at[0] + C.t[1] * at[1] + C.t[2] * at[2];
      const X = (cx * g.zoom + g.ox + 0.5) * W, Y = (0.5 - (cy * g.zoom + g.oy)) * W, sz = p.size[0] * g.zoom * W, sq = p.size[1] ? p.size[1] / p.size[0] : 1, i0 = Math.round(Y) * W + Math.round(X);
      if (Y < 0 || X < 0 || Y >= W || X >= W || (p.clip && SH.outside(p.clip, cx, cy))) continue;
      // a drawing that lies on the skin (n = which way that skin looks): narrower where the head turns away, and behind a fringe
      if (p.n) { SH.drawFlat(p, mz, X, Y, t, g); continue; }
      const up = p.up && [p.up[0] * C.r[0] + p.up[1] * C.r[1] + p.up[2] * mz * C.r[2], p.up[0] * C.u[0] + p.up[1] * C.u[1] + p.up[2] * mz * C.u[2]], ul = up && Math.hypot(up[0], up[1]) > 0.2 ? Math.hypot(up[0], up[1]) : 0;
      if (!p.over && !SH.under(g, i0, p, t) && (!g.id[i0] || g.dep[i0] > t + (p.tol ?? 0.05))) continue;                       // behind something
      const side = C.t[2] > 0.5 ? 1 : Math.sign(C.r[2] * at[2]) || 1, a = -(p.rot?.[0] || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), c1 = SH.rgb(p.color || '#141414'), c2 = SH.rgb(p.color2 || '#f4f4f4'), R = Math.ceil(sz * 1.6 * Math.max(1, sq) + 2), pen = Math.max(1.2, g.lw * 0.32);
      for (let y = Math.max(0, Math.floor(Y - R)); y <= Math.min(W - 1, Y + R); y++) for (let x = Math.max(0, Math.floor(X - R)); x <= Math.min(W - 1, X + R); x++) {
        const k = y * W + x; if ((!g.id[k] && !p.over) || SH.under(g, k, p, t)) continue; let ex = x - X, dy = -(y - Y); if (ul) { const q = (ex * up[1] - dy * up[0]) / ul; dy = (ex * up[0] + dy * up[1]) / ul; ex = q; } const dx = ex * (C.t[2] > 0.5 ? 1 : p.kind === 'angry' ? -side : side), u = (dx * ca - dy * sa) / sz, v = (dx * sa + dy * ca) / (sz * sq), pn = pen / sz;
        const s = p.kind === 'eye' ? SH.eye(p.e || {}, u, v, pn, C.t[2] > 0.5 ? 1 : 0.3) : p.kind === 'maw' ? SH.maw(p.e || {}, u, v, pn) : SH.stamp(p.kind || 'dot', u, v, pn); if (!s) continue; const c = s === 1 ? c1 : s === 2 ? c2 : s === 5 ? [255, 255, 255] : s === 4 ? SH.rgb(p.color4 || '#c4605c') : [16, 16, 16];
        g.col[k * 3] = c[0]; g.col[k * 3 + 1] = c[1]; g.col[k * 3 + 2] = c[2]; if (!g.id[k]) { g.id[k] = 32000; g.dep[k] = t; g.alpha[k] = 255; }
      }
    }
  },
  // 0 = nothing, 1 = its colour, 2 = its second colour, 3 = black. u, v from -1 to 1
  drawFlat(p, mz, X, Y, t, g) {
    const { W, C } = g, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n = [p.n[0], p.n[1], p.n[2] * mz], w = p.up ? [p.up[0], p.up[1], p.up[2] * mz] : [0, 1, 0], hand = mz * (p.split === '-' ? -1 : 1), see = dot(n, C.t); if (see < 0.06 && !p.over) return;
    // the drawing's own right (towards the nose) and up, on the skin
    let V = [0, 1, 2].map(i => w[i] - n[i] * dot(w, n)), l = Math.hypot(...V); if (l < 0.05) { V = [1, 0, 0].map((q, i) => q - n[i] * n[0]); l = Math.hypot(...V) || 1; } V = V.map(q => q / l); const U = [V[1] * n[2] - V[2] * n[1], V[2] * n[0] - V[0] * n[2], V[0] * n[1] - V[1] * n[0]].map(q => q * hand);
    let a = dot(U, C.r), b = dot(U, C.u), c = dot(V, C.r), d = dot(V, C.u), D = a * d - b * c; const least = 0.34; if (Math.abs(D) < least) { const k = least / Math.max(Math.abs(D), 0.02), h = Math.hypot(a, b) < Math.hypot(c, d); if (h) { a *= k; b *= k; } else { c *= k; d *= k; } D = a * d - b * c; if (Math.abs(D) < 0.02) return; }
    const sz = p.size[0] * g.zoom * W, sq = (p.size[1] || p.size[0]) / p.size[0], R = Math.ceil(sz * 1.7 * Math.max(1, sq) + 2), pn = Math.max(1.2, g.lw * 0.32) / sz, r = -(p.rot?.[0] || 0) * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r), cols = [0, SH.rgb(p.color || '#141414'), SH.rgb(p.color2 || '#f4f4f4'), [16, 16, 16], SH.rgb(p.color4 || '#9a9a9a'), [255, 255, 255]], tol = (p.tol ?? 0.05) + p.size[0] * 0.6;
    const look = 0.3 + 0.7 * (1 - Math.min(1, Math.abs(n[0] * C.t[0])));      // two eyes that look ahead do not cross from the front
    for (let y = Math.max(0, Math.floor(Y - R)); y <= Math.min(W - 1, Y + R); y++) for (let x = Math.max(0, Math.floor(X - R)); x <= Math.min(W - 1, X + R); x++) {
      const k = y * W + x; if ((!p.over && (!g.id[k] || g.dep[k] > t + tol)) || SH.under(g, k, p, t)) continue; const dx = x - X, dy = Y - y, u0 = (dx * d - dy * c) / D, v0 = (dy * a - dx * b) / D, u = (u0 * ca - v0 * sa) / sz, v = (u0 * sa + v0 * ca) / (sz * sq);
      const s = p.kind === 'eye' ? SH.eye(p.e || {}, u, v, pn, look) : p.kind === 'maw' ? SH.maw(p.e || {}, u, v, pn) : SH.stamp(p.kind || 'dot', u, v, pn); if (!s) continue; const q = cols[s];
      g.col[k * 3] = q[0]; g.col[k * 3 + 1] = q[1]; g.col[k * 3 + 2] = q[2]; if (!g.id[k]) { g.id[k] = 32000; g.dep[k] = t; g.alpha[k] = 255; }
    }
  },
  /** An open mouth: e = { teeth: 'sharp' | 'flat' | 'two' | '', n, tl (how long they are), tongue, curve (+ smiles) }. 1 the inside, 2 teeth, 3 black, 4 the tongue. */
  maw(e, u, v, pn) {
    const y = v - (e.curve || 0) * (u * u - 0.35), d = Math.pow(Math.abs(u), 2.4) + Math.pow(Math.abs(y), 2.4) - 1, r = Math.pow(Math.abs(u) ** 2.4 + Math.abs(y) ** 2.4, 1 / 2.4) - 1, ln = 0.08 + pn * 0.6; if (d >= 0) return r < ln ? 3 : 0;
    const E = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), 1 / 2.4), n = e.n || 5, tl = e.tl ?? 0.6;
    const tooth = (s, k) => { const a = (u * 0.5 + 0.5) * n + k, f = Math.abs(a - Math.floor(a) - 0.5) * 2, h = E - tl * E * (1 - f) * (0.8 + 0.4 * SH.hash(Math.floor(a), s + 5, 9)); return s * y > h; };
    if (e.teeth === 'sharp' && (tooth(1, 0) || tooth(-1, 0.5))) return 2;
    if (e.teeth === 'two' && y > E - 0.75 * E * (1 - Math.abs(Math.abs(u) - 0.5) / 0.2)) return 2;
    if (e.teeth === 'flat') { const a = (u * 0.5 + 0.5) * n, f = Math.abs(a - Math.floor(a) - 0.5) * 2; if (Math.abs(y) < 0.05 + pn * 0.2 || f > 0.9 - pn * 0.35) return 3; return Math.abs(y) < E * 0.92 ? 2 : 1; }
    if (e.tongue && Math.hypot(u / 0.62, (y + 0.75) / 0.62) < 1) return 4; return 1;
  },
  /** An eye made to measure: e = { shape, pupil, lash, open, low, slant, iris, look, glint }. u goes towards the nose. 1 iris, 2 the white, 3 black, 5 the light in it. */
  eye(e, u, v, pn, turn = 1) {
    const r = Math.hypot(u, v), open = e.open ?? 1, sl = e.slant || 0, top = open >= 0.99 && !sl ? 9 : 2 * open - 1 - Math.abs(sl) * ((sl > 0 ? u : -u) * 0.75 + 0.25), low = e.low ? 2 * e.low - 1 : -9;
    let d = e.shape === 'almond' ? Math.max(Math.hypot(u, v + 0.42), Math.hypot(u, v - 0.42)) - 1.084 : e.shape === 'half' ? Math.max(r - 1, v - 0.25) : e.shape === 'square' ? Math.max(Math.abs(u), Math.abs(v)) - 0.86 + 0.1 * Math.min(Math.abs(u), Math.abs(v)) : r - 1;
    const tall = e.shape === 'almond' ? 0.664 : e.shape === 'half' ? 0.25 : e.shape === 'square' ? 0.8 : 1, T = top < 9 ? top * tall : 9; d = Math.max(d, T < 9 ? v - T + 0.3 * u * u * Math.max(0.3, open) : -9, low > -9 ? low * tall - v : -9);
    const ln = 0.1 + pn * 0.55, edge = v > Math.min(T, tall) * 0.5 - 0.1 ? ln * 1.5 : ln * 0.75;
    if (d >= 0) {
      if (d < edge) return 3; if (e.lash && e.lash !== 'no') { const y = Math.min(T, tall) - 0.9, sg = (ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, h = Math.max(0, Math.min(1, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(u - ax - ex * h, v - ay - ey * h) < ln * (1.2 - 0.6 * h); }; if (sg(-0.8, 0.45 + y * 0.6, -1.45, 0.85 + y * 0.6) || (e.lash !== 'one' && sg(-0.5, 0.75 + y, -0.95, 1.25 + y)) || (e.lash === 'many' && (sg(-0.1, 0.9 + y, -0.3, 1.5 + y) || sg(-0.9, 0.1 + y * 0.4, -1.55, 0.3 + y * 0.4)))) return 3; } return 0;
    }
    const cx = (e.look || 0) * turn, cy = e.shape === 'half' ? -0.3 : 0, x = u - cx, y = v - cy, q = Math.hypot(x, y), ir = e.iris ?? 0.6, k = Math.min(1, ir), P = e.pupil || 'round';
    if ((e.glint ?? 1) && ir > 0.01 && P !== 'none' && Math.hypot(x - 0.3 * k, y - 0.34 * k) < 0.17 * (e.glint ?? 1) * Math.max(0.7, k)) return 5;
    if (P === 'all') return 3; if (q > ir) return q < ir + pn * 0.35 && ir < 1 && ir > 0.01 ? 3 : 2;
    switch (P) {
      case 'none': return 1; case 'slit': return Math.abs(x) < 0.2 * k * Math.sqrt(Math.max(0, 1 - (y / (0.92 * k)) ** 2)) + pn * 0.1 ? 3 : 1; case 'bar': return Math.abs(y) < 0.2 * k && Math.abs(x) < 0.66 * k ? 3 : 1;
      case 'star': return SH.stamp('star', x / (0.62 * k), y / (0.62 * k), 0) ? 3 : 1; case 'heart': return SH.stamp('heart', x / (0.6 * k), y / (0.6 * k), 0) ? 3 : 1; case 'cross': return Math.min(Math.abs(x), Math.abs(y)) < 0.13 * k && q < 0.7 * k ? 3 : 1;
      case 'ring': return Math.abs(q - 0.62 * k) < 0.12 * k || q < 0.22 * k ? 3 : 1; case 'dots': return [90, 210, 330].some(a => Math.hypot(x - Math.cos(a * 0.01745) * 0.4 * k, y - Math.sin(a * 0.01745) * 0.4 * k) < 0.19 * k) ? 3 : 1;
      default: return q < 0.48 * k ? 3 : 1;
    }
  },
  stamp(kind, u, v, pn) {
    const r = Math.hypot(u, v), seg = (ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, h = Math.max(0, Math.min(1, ((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(u - ax - ex * h, v - ay - ey * h); };
    switch (kind) {
      case 'dot': return r < 1 ? 1 : 0;
      case 'angry': return Math.hypot(u, v + 0.15) < 0.85 && v < 0.25 - u * 0.55 ? 1 : seg(-0.9, 0.75, 0.9, -0.2) < 0.16 + pn * 0.5 ? 3 : 0;
      case 'round': return r < 1 + pn && r >= 1 ? 3 : Math.hypot(u - 0.2, v) < 0.45 ? 1 : r < 1 ? 2 : 0;
      case 'wide': return Math.hypot(u - 0.15, v) < 0.3 ? 3 : Math.hypot(u, v) < 0.92 ? 1 : r < 1.05 + pn ? 3 : 0;
      case 'closed': return Math.abs(Math.hypot(u, v - 0.5) - 0.95) < 0.12 + pn * 0.6 && v < 0.15 ? 1 : 0;
      case 'mouth': return Math.abs(v + 0.35 * (1 - u * u)) < 0.1 + pn * 0.5 && Math.abs(u) < 1 ? 1 : 0;
      case 'teeth': { if (Math.abs(u) > 1 || Math.abs(v) > 0.45) return 0; const f = Math.abs(((u + 1) * 2.5) % 1 - 0.5) * 2; return Math.abs(v) > 0.45 - pn * 0.8 ? 3 : v > 0.35 - f * 0.75 ? 2 : 3; }
      case 'rivet': return r < 0.75 ? (u * -0.5 + v * 0.8 > 0.2 ? 2 : 1) : r < 0.8 + pn ? 3 : 0;
      case 'screw': return r < 0.8 ? (Math.abs(u * 0.7 + v * 0.7) < 0.18 ? 3 : 1) : r < 0.85 + pn ? 3 : 0;
      case 'slot': return Math.abs(u) < 1 && Math.abs(v) < 0.4 ? 1 : 0;
      case 'lens': return r < 0.7 ? (Math.hypot(u + 0.22, v - 0.25) < 0.2 ? 2 : 1) : r < 1 ? 3 : 0;
      case 'cross': return Math.min(Math.abs(u), Math.abs(v)) < 0.16 && r < 1 ? 1 : 0;
      case 'stitch': return Math.abs(v) < 0.14 + pn * 0.3 && Math.abs(((u + 1) * 3) % 1 - 0.5) < 0.3 && Math.abs(u) < 1 ? 1 : 0;
      case 'vent': return Math.abs(u) < 1 && Math.abs(v) < 0.8 && Math.abs((((v + 0.8) / 1.6 * 3) % 1) - 0.5) < 0.22 ? 1 : 0;
      case 'gem': { const d = Math.abs(u) * 0.9 + Math.abs(v); return d < 0.8 ? (v > 0.1 && u < 0.1 ? 2 : 1) : d < 0.95 + pn ? 3 : 0; }
      case 'nostril': return Math.hypot(u * 0.8, v) < 0.6 ? 1 : 0;
      case 'heart': { const a = Math.abs(u) * 1.1, b = v * 1.1 + 0.15; return (a * a + (b - Math.sqrt(a) * 0.75) ** 2) < 0.75 ? 1 : 0; }
      case 'star': { const k = Math.PI / 5, a = Math.atan2(u, v), q = Math.abs(((a % (2 * k)) + 3 * k) % (2 * k) - k), hi = 0.98, lo = 0.42; return Math.hypot(u, v) < hi * lo * Math.sin(k) / (hi * Math.sin(q) + lo * Math.sin(k - q)) ? 1 : 0; }
      case 'skull': { const h = Math.hypot(u, v - 0.2) < 0.8 || (Math.abs(u) < 0.42 && v > -0.95 && v < 0); if (!h) return 0; return Math.hypot(Math.abs(u) - 0.33, v - 0.15) < 0.23 || (Math.abs(u) < 0.08 && Math.abs(v + 0.2) < 0.12) || (v < -0.55 && Math.abs((Math.abs(u) * 5) % 1 - 0.5) < 0.12) ? 3 : 1; }
    }
    return 0;
  },
  // painted: strokes of the brush in the colour
  brush(col, id, W, ss) { for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!id[i]) continue; const k = 0.9 + 0.2 * SH.noise(x / (ss * 7) + y / (ss * 9), (y - x * 0.35) / (ss * 1.5), 4); for (let c = 0; c < 3; c++) col[i * 3 + c] *= k; } },
  // sketch: paler, with pencil strokes in the shadow
  hatch(col, id, nor, W, ss, ink) { for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!id[i]) continue; for (let c = 0; c < 3; c++) col[i * 3 + c] = col[i * 3 + c] * 0.62 + 250 * 0.38; const d = -nor[i]; if (d > 0.05 && ((x + y + Math.floor(SH.noise(x / 20, y / 20, 2) * 4)) % Math.round(ss * 4)) < ss * (0.7 + d * 0.5)) for (let c = 0; c < 3; c++) col[i * 3 + c] *= 0.6; } },
  // from the big buffer to the picture; grey when the game is going to tint it
  shrink(g) {
    const { W, size, ss, col, id, ink } = g, out = new Uint8ClampedArray(size * size * 4), lc = SH.rgb(g.lineColor || (g.look === 'sketch' ? '#2c2a2a' : '#121212')), lcs = (g.styles || [{}]).map(s => s.c ? SH.rgb(s.c) : lc);
    let mean = 0; const al = g.alpha, me = g.mine;      // mine = the parts that keep their own colour (a clip on the hair)
    if (g.tint) { let s = 0, n = 0; const L = new Float32Array(W * W); for (let i = 0; i < W * W; i++) if (id[i] && !me?.[i]) { const v = col[i * 3] * 0.3 + col[i * 3 + 1] * 0.59 + col[i * 3 + 2] * 0.11; L[i] = v; s += v; n++; } mean = n ? 232 / Math.max(40, s / n) : 1; mean = Math.min(mean, 3); for (let i = 0; i < W * W; i++) if (id[i] && !me?.[i]) { const v = Math.min(255, L[i] * mean); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v; } }
    const n2 = ss * ss;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let r = 0, gg = 0, b = 0, a = 0;
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) {
        const k = (y * ss + j) * W + x * ss + i;
        if (ink[k]) { const lc = lcs[ink[k] - 1]; if (g.look === 'painted' && id[k]) { r += col[k * 3] * 0.35; gg += col[k * 3 + 1] * 0.35; b += col[k * 3 + 2] * 0.35; } else { r += lc[0]; gg += lc[1]; b += lc[2]; } a++; }
        else if (id[k]) { const A = al ? al[k] / 255 : 1; r += col[k * 3] * A; gg += col[k * 3 + 1] * A; b += col[k * 3 + 2] * A; a += A; }
      }
      const o = (y * size + x) * 4; if (a) { out[o] = r / a; out[o + 1] = gg / a; out[o + 2] = b / a; out[o + 3] = 255 * a / n2; }
    }
    if (g.look === 'none') SH.darkEdge(out, size);
    // for pixel art: which outline each pixel would have
    if (g.sty) { const st = new Uint8Array(size * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let k = 0; k < n2; k++) { const i = (y * ss + ((k / ss) | 0)) * W + x * ss + k % ss; if (id[i]) { st[y * size + x] = g.sty[i]; if (g.sty[i]) break; } } return { w: size, h: size, data: out, sty: st, styles: g.styles }; }
    return { w: size, h: size, data: out };
  },
  // no outline: the edge is only a little darker, like the game's plants
  darkEdge(d, n) { const a = new Uint8ClampedArray(n * n); for (let i = 0; i < n * n; i++) a[i] = d[i * 4 + 3]; const w = Math.max(1, Math.round(n / 64)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!a[i]) continue; let m = 255; for (const [q, r] of [[w, 0], [-w, 0], [0, w], [0, -w]]) { const X = x + q, Y = y + r; m = Math.min(m, X < 0 || Y < 0 || X >= n || Y >= n ? 0 : a[Y * n + X]); } if (m < 200) { const k = 0.62 + 0.38 * m / 255; for (let c = 0; c < 3; c++) d[i * 4 + c] *= k; } } },
  // pixel art: small, few colours, whole pixels, a line of one pixel
  pixelLook(doc, view, size, opts) {
    const cells = Math.max(16, Math.min(size, doc.cells || (size <= 64 ? 32 : 64))), a = SH.render(Object.assign({}, doc, { line: 0.6 }), view, cells, Object.assign({}, opts, { raw: true, look: 'flat', ss: 4, base: cells, noOuter: true })), d = a.data, out = new Uint8ClampedArray(size * size * 4), lv = 5;
    const solid = new Uint8Array(cells * cells), q = (v) => Math.round(v / 255 * (lv * 2)) * 255 / (lv * 2);
    for (let i = 0; i < cells * cells; i++) { solid[i] = d[i * 4 + 3] > 110 ? 1 : 0; for (let c = 0; c < 3; c++) d[i * 4 + c] = q(d[i * 4 + c]); }
    const edge = (i) => { const X = i % cells, Y = (i / cells) | 0; for (const [ok, j] of [[X, i - 1], [X < cells - 1, i + 1], [Y, i - cells], [Y < cells - 1, i + cells]]) if (ok && solid[j]) { const s = a.styles[a.sty[j]]; if (s.w > 0) return SH.rgb(s.c || doc.lineColor || '#141414'); } return null; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = Math.floor(y * cells / size) * cells + Math.floor(x * cells / size), o = (y * size + x) * 4; if (!solid[i]) { const c = edge(i); if (c) { out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; } continue; } out[o] = d[i * 4]; out[o + 1] = d[i * 4 + 1]; out[o + 2] = d[i * 4 + 2]; out[o + 3] = 255; }
    return { w: size, h: size, data: out };
  },
  /** Fits the drawing to the picture: `w`, `h` = how much of the picture it may fill (0..1). Changes doc.zoom / ox / oy. */
  fit(doc, w = 0.88, h = 0.88) {
    const views = doc.views || ['side']; doc.zoom = 1; doc.ox = doc.oy = doc.fy = doc.by = 0; let z = 9; const boxes = {};
    for (const v of views) {
      const { bodies } = SH.prepare(doc, v); let a = [9, 9], b = [-9, -9]; for (const B of bodies) for (let j = 0; j < 2; j++) { a[j] = Math.min(a[j], B.box[0][j]); b[j] = Math.max(b[j], B.box[1][j]); } if (a[0] > b[0]) continue;
      // the boxes are generous: look at a small picture of it for the real limits
      const half = Math.max(b[0] - a[0], b[1] - a[1], 0.02) / 2 * 1.1, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, n = 72, t = Object.assign({}, doc, { zoom: 0.5 / half, line: 0, look: 'comic0', tint: false, ox: v === 'side' ? -cx * 0.5 / half : 0, oy: -cy * 0.5 / half, fy: -cy * 0.5 / half, by: -cy * 0.5 / half }), im = SH.render(t, v, n, { ss: 1, raw: true });
      let x0 = n, x1 = -1, y0 = n, y1 = -1; for (let i = 0; i < n * n; i++) if (im.data[i * 4 + 3] > 0) { const x = i % n, y = (i / n) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) continue; const k = 2 * half / n, cX = v === 'side' ? cx : 0, B = [(x0 - n / 2) * k + cX, (x1 + 1 - n / 2) * k + cX, (n / 2 - y1 - 1) * k + cy, (n / 2 - y0) * k + cy]; boxes[v] = B;
      const wide = v === 'side' && !doc.pivot ? B[1] - B[0] : 2 * Math.max(Math.abs(B[0]), Math.abs(B[1])); z = Math.min(z, w / wide, h / (doc.pivot ? 2 * Math.max(Math.abs(B[2]), Math.abs(B[3])) : B[3] - B[2]));
    }
    if (z > 8.9) z = 1; doc.zoom = z; if (doc.pivot) return doc;   // it turns around its middle (a turret): the middle stays in the middle
    if (boxes.side) { doc.ox = -(boxes.side[0] + boxes.side[1]) / 2 * z; doc.oy = -(boxes.side[2] + boxes.side[3]) / 2 * z; }
    if (boxes.front) doc.fy = -(boxes.front[2] + boxes.front[3]) / 2 * z; if (boxes.back) doc.by = -(boxes.back[2] + boxes.back[3]) / 2 * z;
    return doc;
  },
  /** The part under a point of the picture (for clicking), or null. */
  at(doc0, view, sx, sy) { const doc = Object.assign({}, doc0, { parts: doc0.parts.filter(p => !p.ghost) });
    const z = doc.zoom || 1, x = (sx - SH.offX(doc, view)) / z, y = (sy - SH.offY(doc, view)) / z, { C, bodies, stamps, paints } = SH.prepare(doc, view), o = [0, 0, 0]; let best = null, bt = -9;
    for (const s of stamps) { const c = SH.project(doc, view, s.at); if (Math.hypot(c[0] - sx, c[1] - sy) < Math.max(0.012, s.p.size[0] * z * 1.2)) return s.p; }
    for (const B of [...bodies, { parts: paints, cuts: [] }]) for (const q of [...B.parts, ...B.cuts]) { if (x < q.box[0][0] || x > q.box[1][0] || y < q.box[0][1] || y > q.box[1][1]) continue;
      if (!q.D.f) { const t = C.t[2] * q.at[2]; if (t > bt) { bt = t; best = q.p; } continue; }
      let t = q.box[1][2]; for (let k = 0; k < 40 && t > q.box[0][2]; k++) { SH.local(q, C.r[0] * x + C.u[0] * y + C.t[0] * t, C.r[1] * x + C.u[1] * y + C.t[1] * t, C.r[2] * x + C.u[2] * y + C.t[2] * t, o); const d = q.D.f(o[0], o[1], o[2]); if (d < 0.004) { if (t > bt) { bt = t; best = q.p; } break; } t -= Math.max(0.002, d * 0.9); } }
    return best;
  },
};
if (typeof module !== 'undefined') module.exports = SH;
