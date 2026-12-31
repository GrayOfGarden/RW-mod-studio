// THE POSE OF EACH PIECE: move its base, make the base or the point thicker, make it longer, turn it on the three axes and bend it.
// It works on the shapes a piece came out with (spritekit*.js), so it is the same for a neck, an arm, a lock of hair or a horn.
//   v[place].m = { x, y, z, size, len, base, tip, rs, rt, rr, bend, side, at, sharp, each, off, other: {...} }   (nothing there = as the dice made it)
//     x, y, z = forward, up, to its side (for a pair: apart) · rs, rt, rr = degrees: nods, turns, leans · bend / side = degrees of the whole curve
//     at = where it bends (0 the base, 1 the point) · sharp = 0 a soft curve, 1 an elbow · each = every one on its own base · other = the other side of a pair
// What hangs from a piece follows it (kit.tree: head on neck, eyes on head, a weapon in the hand). KIT.pose changes the lists in place.
'use strict';
{
  const RAD = Math.PI / 180, copy = (x) => JSON.parse(JSON.stringify(x));
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mulS = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a); return l < 1e-9 ? [1, 0, 0] : mulS(a, 1 / l); }, v3 = (p) => [p[0], p[1], p[2] || 0];
  // 3 x 3, row by row, like SH.matrix
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1], MM = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[j + 3] + A[i * 3 + 2] * B[j + 6]); return o; }, MV = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]], TR = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const around = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const angles = (M) => { const b = Math.asin(Math.max(-1, Math.min(1, -M[6]))), q = Math.abs(Math.cos(b)) > 1e-5; return [q ? Math.atan2(M[3], M[0]) : Math.atan2(-M[1], M[4]), b, q ? Math.atan2(M[7], M[8]) : 0].map(a => a / RAD); };
  const LONG = ['capsule', 'cone', 'tube'], world = (p, l) => add(MV(SH.matrix(p.rot), l), v3(p.at));

  const DEF = KIT.POSE = { x: 0, y: 0, z: 0, size: 1, len: 1, base: 1, tip: 1, rs: 0, rt: 0, rr: 0, bend: 0, side: 0, at: 0.5, sharp: 0 };
  const moved = (m) => !!m && Object.keys(DEF).some(k => !['at', 'sharp'].includes(k) && m[k] !== undefined && m[k] !== DEF[k]);
  KIT.posed = (m) => !!m && !m.off && (moved(m) || moved(m.other));

  /** In front or behind: m.lay of a piece, and of the pieces it lies on (the hair goes with its head).
   *  The body takes only what is drawn on it (skin = true): its arms and its neck keep their place, or bringing it forward would change nothing. */
  KIT.layOf = (kit, v, id, skin) => { let n = 0; for (let q = id, i = 0; q && i < 9; q = KIT.parentOf(kit, v, q), i++) if (!i || KIT.parentOf(kit, v, q) || (skin && i === 1)) n += KIT.valueOf(v, q)?.m?.lay || 0; return Math.round(n * 1000) / 1000; };
  /** How deep a piece has to be to cover all the others (way 1) or to be covered by all of them (-1), in every view. */
  KIT.layTo = (kit, v, id, way) => {
    const at = (n) => KIT.lists(kit, Object.assign({}, v, { [id]: Object.assign({}, v[id], { m: Object.assign({ off: true }, v[id]?.m, { lay: n }) }) }), kit.frame ? kit.frame(v) : {}), a0 = at(1), b0 = at(2), mine = new Set(a0.filter((l, i) => l.list.length && b0[i]?.list[0]?.lay !== l.list[0].lay).map(l => l.pl.id)), now = KIT.valueOf(v, id)?.m?.lay || 0; let need = -9;
    for (const d of KIT.docs(kit, v, {})) for (const view of d.views || ['side']) { let a = 9, b = -9, lo = 9, hi = -9; const now3 = SH.prepare(d, view), put = (p, z0, z1) => { if (mine.has(p.place)) { a = Math.min(a, z0); b = Math.max(b, z1); } else { lo = Math.min(lo, z0); hi = Math.max(hi, z1); } }; for (const B of now3.bodies) for (const q of B.parts) if (!q.p.ghost) put(q.p, q.box[0][2], q.box[1][2]); for (const { p, at } of now3.stamps) { const z = now3.C.t[0] * at[0] + now3.C.t[1] * at[1] + now3.C.t[2] * at[2]; put(p, z, z); } if (a < 9 && lo < 9) need = Math.max(need, way > 0 ? hi - a : b - lo); }
    return need > 0 ? Math.round((now + way * (Math.ceil(need * 100) / 100 + 0.01)) * 100) / 100 : now;
  };
  KIT.m3 = { around, MM, MV, angles, centre: (l) => centre(l) };
  /** The same shape on the other side of the middle. */
  KIT.flipZ = (p, tag = 'm') => { const q = copy(p); q.id = p.id + tag; q.mirror = false; q.at = [p.at[0], p.at[1], -(p.at[2] || 0)]; if (p.rot) q.rot = [p.rot[0] || 0, -(p.rot[1] || 0), -(p.rot[2] || 0)]; if (p.shape === 'tube') q.pts = p.pts.map(a => [a[0], a[1], -(a[2] || 0)]); for (const k of ['bend2', 'twist']) if (p[k]) q[k] = -p[k]; if (p.n) q.n = [p.n[0], p.n[1], -p.n[2]]; if (p.up) q.up = [p.up[0], p.up[1], -p.up[2]]; q.split = '-'; return q; };
  const halves = (p) => { const a = copy(p); a.mirror = false; a.split = '+'; return [a, KIT.flipZ(p)]; };

  // the line a long shape follows, in the world
  const line = (p) => { if (p.shape === 'tube') return SH.curve(p.pts, 4).map(q => world(p, q)); const L = p.size[0], b = p.bend || 0; return Array.from({ length: 5 }, (_, i) => { const t = i / 4; return world(p, [L * t, b * L * t * t, 0]); }); };
  const middle = (p) => ['capsule', 'cone'].includes(p.shape) ? world(p, [p.size[0] / 2, 0, 0]) : p.shape === 'tube' || p.shape === 'poly' ? world(p, SH.dist(p).mid || [0, 0, 0]) : v3(p.at);
  const thick = (p) => p.shape === 'tube' ? Math.max(p.size[0], p.size[1] ?? 0, p.size[2] || 0) : Math.max(p.size[1], p.size[2] || 0);
  // the nearest place on a line: [how far along 0..1, the point, how far away]
  const near = (S, x) => { let best = [0, S.pts[0], 1e9]; const P = S.pts; for (let i = 0; i + 1 < P.length; i++) { const e = sub(P[i + 1], P[i]), l2 = dot(e, e) || 1e-12, h = Math.max(0, Math.min(1, dot(sub(x, P[i]), e) / l2)), c = add(P[i], mulS(e, h)), d = len(sub(x, c)); if (d < best[2] - 1e-9) best = [(S.s[i] + (S.s[i + 1] - S.s[i]) * h) / (S.L || 1), c, d]; } return best; };
  const spine = (pts) => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + len(sub(pts[i], pts[i - 1]))); return { pts, s, L: s[s.length - 1] }; };
  const fine = (S, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const u = S.L * i / n; let k = 0; while (k < S.s.length - 2 && S.s[k + 1] < u) k++; const h = (u - S.s[k]) / (S.s[k + 1] - S.s[k] || 1); o.push(add(S.pts[k], mulS(sub(S.pts[k + 1], S.pts[k]), h))); } return spine(o); };
  // how far a group of shapes reaches, along a direction, from a point
  const reach = (list, c, d) => { let r = 0; for (const p of list) { if (p.shape === 'stamp') { r = Math.max(r, dot(sub(v3(p.at), c), d)); continue; } const D = p.shape === 'pic' ? { ext: [p.size[0], p.size[1], 0] } : SH.dist(p), M = SH.matrix(p.rot), m = world(p, D.mid || [0, 0, 0]); let e = 0; for (let i = 0; i < 3; i++) e += Math.abs(M[i] * d[0] + M[i + 3] * d[1] + M[i + 6] * d[2]) * D.ext[i]; r = Math.max(r, dot(sub(m, c), d) + (['ball', 'egg'].includes(p.shape) ? e * 0.8 : e)); } return r; };
  const centre = (list) => { const hi = [1, 0, 0].map((_, i) => { const d = [0, 0, 0]; d[i] = 1; const n = mulS(d, -1); return (reach(list, [0, 0, 0], d) - reach(list, [0, 0, 0], n)) / 2; }); return hi; };

  // ------------------------------------------------------------------------------------------------ which shapes move as one
  // each long shape that starts by itself (a leg, a lock, a horn) and what is joined to it; or the whole piece at once
  const units = (list, each, joint, from) => {
    const solid = list.filter(p => !p.cut && p.shape !== 'stamp'), E = solid.filter(p => LONG.includes(p.shape)); if (!list.length) return [];
    if (joint?.at0 && joint.at1) return [{ parts: list, S: spine([joint.at0, joint.at1]), C: joint.C || joint.at0, solid: true }];
    const U = [];
    for (const p of E) { const l = line(p), a = l[0], u = U.map(q => [q, near(spine(q.line), a)[2]]).filter(([q, d]) => d < q.r * 1.7 + 0.006).sort((x, y) => x[1] - y[1])[0]?.[0]; if (!u) { U.push({ line: l, r: thick(p), parts: [p] }); continue; } u.parts.push(p); const end = u.line[u.line.length - 1]; if (len(sub(a, end)) < u.r + 0.012 && spine(l).L > spine(u.line).L * 0.35) u.line = [...u.line, ...l.slice(1)]; u.r = Math.max(u.r, thick(p) * 0.6); }
    const rest = list.filter(p => !E.includes(p)), big = (p) => p.size[0] * (p.size[1] || 1), only = U.length === 1 && rest.every(p => p.shape === 'stamp' || p.cut || thick(p) < U[0].r * 3.2);
    if (U.length && (each || only)) { for (const p of rest) { const m = middle(p); (p.cut ? U[0] : U.map(q => [q, near(spine(q.line), m)[2]]).sort((x, y) => x[1] - y[1])[0][0]).parts.push(p); } return U.map(u => ({ parts: u.parts, S: spine(u.line), C: joint?.C || u.line[0] })); }
    if (each && !U.length && rest.length > 1) return rest.map(p => { const c = middle(p), r = p.shape === 'stamp' ? p.size[0] : thick(p); return { parts: [p], S: spine([sub(c, [0, r, 0]), add(c, [0, r, 0])]), C: c, solid: true }; });
    // all of it: from the side that looks at what it hangs from, to the other one
    const c = centre(solid.length ? solid : list), roots = U.length > 1 ? mulS(U.reduce((s, u) => add(s, u.line[0]), [0, 0, 0]), 1 / U.length) : null, tips = roots ? mulS(U.reduce((s, u) => add(s, u.line[u.line.length - 1]), [0, 0, 0]), 1 / U.length) : null;
    if (roots && len(sub(tips, roots)) > 0.03) return [{ parts: list, S: spine([roots, tips]), C: joint?.C || roots, solid: true }];
    const way = from ? sub(c, from) : [0, 1, 0], d = len(way) > 0.01 ? unit(way) : [0, 1, 0], up = reach(solid.length ? solid : list, c, d), dn = reach(solid.length ? solid : list, c, mulS(d, -1));
    return [{ parts: list, S: spine([sub(c, mulS(d, Math.max(0.004, dn))), add(c, mulS(d, Math.max(0.004, up)))]), C: joint?.C || sub(c, mulS(d, Math.max(0.004, dn) * 0.85)), solid: true }];
  };

  // ------------------------------------------------------------------------------------------------ the change of one group: a point -> where it goes, how it turns, how it grows
  const change = (u, m0) => {
    const m = Object.assign({}, DEF, m0), S = fine(u.S), P = S.pts, n = P.length - 1, ax = unit(sub(P[n], P[0])), thickAt = (s) => m.base + (m.tip - m.base) * s, soft = m.base === m.tip && m.base === 1 && m.len === 1 && !m.bend && !m.side;
    const R0 = SH.matrix([m.rs, m.rt, m.rr]), shift = [m.x, m.y, m.z], C = u.C;
    if (soft) return { rigid: true, R: R0, size: m.size, C, shift, ax, at: (x) => ({ p: add(add(MV(R0, mulS(sub(x, C), m.size)), C), shift), R: R0, s: m.size, k: 1 }) };
    // it bends up when it lies, forward when it stands; sideways is the other way
    let a1 = sub([0, 0, 1], mulS(ax, ax[2])); a1 = len(a1) < 0.3 ? unit(cross(ax, [0, 1, 0])) : unit(a1); const e2 = cross(a1, ax); if (Math.abs(ax[0]) >= Math.abs(ax[1]) ? e2[1] < 0 : e2[0] < 0) a1 = mulS(a1, -1); let a2 = cross(ax, a1); if (cross(a2, ax)[2] < 0) a2 = mulS(a2, -1);
    const w = 0.5 * (1 - 0.9 * m.sharp), turnAt = (s) => { const q = w > 0.499 && m.at === 0.5 ? s : SH.step(m.at - w, m.at + w, s), q0 = w > 0.499 && m.at === 0.5 ? 0 : SH.step(m.at - w, m.at + w, 0); return q - q0; };
    const rotAt = (s) => MM(around(a2, m.side * RAD * turnAt(s)), around(a1, m.bend * RAD * turnAt(s)));
    // the bent line, built step by step
    const N = [P[0]]; for (let i = 0; i < n; i++) { const e = sub(P[i + 1], P[i]), l = add(e, mulS(ax, dot(e, ax) * (m.len - 1))); N.push(add(N[i], MV(rotAt((i + 0.5) / n), l))); }
    const bent = (x) => { const [s, c] = near(S, x), f = s * n, i = Math.min(n - 1, Math.floor(f)), c2 = add(N[i], mulS(sub(N[i + 1], N[i]), f - i)), R = rotAt(s); return { s, R, p: add(c2, MV(R, mulS(sub(x, c), thickAt(s)))) }; };
    const c0 = bent(C), back = TR(c0.R), R1 = MM(R0, back);
    return { rigid: false, R: R0, size: m.size, C, shift, ax, bend: m.bend, at: (x) => { const q = bent(x); return { p: add(add(MV(R1, mulS(sub(q.p, c0.p), m.size)), C), shift), R: MM(R1, q.R), s: m.size * thickAt(q.s), k: thickAt(q.s), len: m.len }; } };
  };

  // ------------------------------------------------------------------------------------------------ moving one shape
  const grow = (p, s) => { if (s === 1) return; p.size = p.shape === 'poly' || p.shape === 'tube' || p.shape === 'capsule' || p.shape === 'cone' ? p.size.map(v => v * s) : p.size.map(v => v * s); for (const k of ['round', 'melt', 'tol', 'bevel']) if (typeof p[k] === 'number') p[k] *= s; if (p.edge) p.edge = { ...p.edge, amount: (p.edge.amount ?? 0.02) * s, size: (p.edge.size ?? 0.04) * s }; if (p.pat?.scale) p.pat = { ...p.pat, scale: p.pat.scale * s }; };
  const turnTo = (p, R) => { p.rot = angles(MM(R, SH.matrix(p.rot))); if (p.n) p.n = MV(R, p.n); };
  // a mark keeps its angle on the picture (rot[0]) and remembers which way is up now
  const face = (p, R) => { if (p.n) p.n = MV(R, p.n); p.up = MV(R, p.up || [0, 1, 0]); };
  const rigidly = (p, f) => { const q = f(v3(p.at)); p.at = q.p; if (p.shape === 'stamp') face(p, q.R); else turnTo(p, q.R); if (p.shape === 'tube') p.pts = p.pts.map(a => a.map(v => v * q.s)); grow(p, q.s); };
  KIT.scaleTo = (p, s, by) => { if (p.lay) p.lay *= s; rigidly(p, (x) => ({ p: add(mulS(x, s), by), R: I3, s })); return p; };
  /** Turned (R, 3 x 3), made s times bigger around c, and then taken to by. A pair (mirror) must be two shapes first: KIT.halves. */
  KIT.rigid = (p, R, s, c, by) => { if (p.lay) p.lay *= s; rigidly(p, (x) => ({ p: add(MV(R, mulS(sub(x, c), s)), by), R, s })); return p; };
  KIT.halves = halves;
  const bendIt = (p, D) => {
    if (p.cut) return rigidly(p, (x) => ({ p: add(add(MV(D.R, mulS(sub(x, D.C), D.size)), D.C), D.shift), R: D.R, s: D.size }));
    const M = SH.matrix(p.rot), T = TR(M);
    if (p.shape === 'stamp') { const q = D.at(v3(p.at)); p.at = q.p; face(p, q.R); grow(p, q.s); return; }
    if (p.shape === 'tube' || (['capsule', 'cone'].includes(p.shape) && Math.abs((p.squash || 1) - 1) < 0.2)) {
      const L = p.size[0], b = p.bend || 0, src = p.shape === 'tube' ? (p.pts.length < 6 ? SH.curve(p.pts, 3) : p.pts) : [0, 0.25, 0.5, 0.75, 1].map(t => [L * t, b * L * t * t, 0]), w = src.map(q => D.at(world(p, v3(q)))), h = w[Math.floor(w.length / 2)], r = p.shape === 'tube' ? p.size : [p.size[1], p.size[2] ?? p.size[1], 0];
      const s0 = w[0].s, s1 = w[w.length - 1].s; for (const k of ['melt']) if (p[k]) p[k] *= (s0 + s1) / 2; p.shape = 'tube'; p.pts = w.map(q => q.p); p.size = [r[0] * s0, (r[1] ?? r[0]) * s1, (r[2] || 0) * h.s]; p.at = [0, 0, 0]; p.rot = [0, 0, 0]; delete p.bend; delete p.squash; return;
    }
    if (p.shape === 'capsule' || p.shape === 'cone') {   // a flattened one stays what it is, and curves by itself
      const L = p.size[0], b = p.bend || 0, a = D.at(v3(p.at)), z = D.at(world(p, [L, b * L, 0])); let M2 = MM(a.R, M), e = MV(TR(M2), sub(z.p, a.p)); const yaw = Math.atan2(-e[2], e[0]); M2 = MM(M2, around([0, 1, 0], yaw)); e = MV(TR(M2), sub(z.p, a.p)); const X = Math.max(1e-4, e[0]);
      p.at = a.p; p.rot = angles(M2); p.size = [X, p.size[1] * a.s, (p.size[2] ?? p.size[1]) * z.s]; p.bend = e[1] / X; if (p.melt) p.melt *= a.s; return;
    }
    if (p.shape === 'poly') { const m = world(p, SH.dist(p).mid || [0, 0, 0]), q = D.at(m), M2 = MM(q.R, M), t2 = TR(M2), sx = p.size[0] || 1, sy = p.size[1] || 1; p.pts = p.pts.map(a => { const l = MV(t2, sub(D.at(world(p, [a[0] * sx, a[1] * sy, 0])).p, q.p)); return [l[0], l[1], ...a.slice(2)]; }); p.at = q.p; p.rot = angles(M2); p.size = [1, 1, (p.size[2] ?? 0.02) * q.s]; for (const k of ['round', 'melt', 'bevel']) if (p[k]) p[k] *= q.s; return; }
    // round and square ones: longer along the axis, thicker across it, and narrower towards the thin end
    const c = v3(p.at), q = D.at(c), dirs = [0, 1, 2].map(i => Math.abs(M[i] * D.ax[0] + M[i + 3] * D.ax[1] + M[i + 6] * D.ax[2])), L = q.len || 1, sz = [p.size[0], p.size[1], p.size[2] ?? p.size[1]];
    if (dirs[0] > 0.7 && ['ball', 'egg', 'box'].includes(p.shape)) { const x0 = MV(M, [-sz[0] * 0.7, 0, 0]), x1 = mulS(x0, -1), k0 = D.at(add(c, x0)), k1 = D.at(add(c, x1)), tp = (k1.k - k0.k) / 0.7 / 2 / (q.k || 1); if (Math.abs(tp) > 0.01) p.taper = Math.max(-0.9, Math.min(0.9, (p.taper || 0) + tp)); const l = MV(TR(MM(q.R, M)), sub(mulS(add(k0.p, k1.p), 0.5), q.p)); if (Math.abs(l[1]) > 1e-3) p.bend = (p.bend || 0) + l[1] / (sz[0] * 0.49); }
    p.at = q.p; turnTo(p, q.R); const base = q.s / (q.k || 1); p.size = sz.map((v, i) => p.shape === 'pic' && i === 2 ? v : v * base * Math.pow(q.k, 1 - dirs[i] ** 2) * Math.pow(L, dirs[i] ** 2)); if (p.shape === 'pic') p.size.length = 2; for (const k of ['round', 'melt']) if (p[k]) p[k] *= q.s;
  };

  // ------------------------------------------------------------------------------------------------ the whole drawing
  // which pieces hang from which: kit.tree = { head: 'neck', ... }. joints = kit.joints(place, G, v) -> { C, at0, at1 } when the shapes alone don't tell
  const EACH = ['legs', 'arms'];
  KIT.eachOf = (pl, m) => m?.each ?? (pl.each ?? EACH.includes(pl.of || pl.id));
  KIT.pairOf = (list) => { const l = list.filter(p => !p.cut); return l.length > 0 && l.every(p => p.mirror); };
  KIT.pose = (kit, v, G, lists) => {
    const by = new Map(lists.map(l => [l.pl.id, l])), up1 = (id) => KIT.parentOf(kit, v, id), wants = (id) => { for (let q = id, i = 0; q && i < 9; q = up1(q), i++) if (KIT.posed(by.get(q)?.m)) return true; return false; };
    const done = new Map(), out = (id) => {
      if (done.has(id)) return done.get(id); done.set(id, null);
      const l = by.get(id); let up = up1(id), P = null; while (up && !(P = out(up)) && !by.get(up)?.list.length) up = up1(up);   // nothing there (no neck): the next one down
      if (!l || !l.list.length || !wants(id)) return P && !l?.list.length ? (done.set(id, P), P) : null;
      const m = KIT.posed(l.m) ? l.m : null, v1 = l.pl.of ? KIT.seenBy(v, id) : v, joint = kit.joints?.(l.pl.of || id, l.pl.of && kit.frame ? Object.assign({}, G, kit.frame(v1)) : G, v1), host = by.get(up1(id))?.list.filter(p => !p.cut), from = host?.length ? centre(host) : null, pair = KIT.pairOf(l.list), each = KIT.eachOf(l.pl, m) || (!m && l.list.every(p => p.shape === 'stamp'));
      // two sides that go different ways are written out as two
      const skew = (q) => q && ['z', 'rt', 'rr', 'side'].some(k => q[k]), split = P?.skew || (pair ? !!(m && moved(m.other)) || (m?.other && !m.other.off) : skew(m));
      let sides = [l.list]; if (split) { const A = [], B = []; for (const p of l.list) if (p.mirror) { const [a, b] = halves(p); A.push(a); B.push(b); } else A.push(p); sides = pair ? [A, B] : [[...A, ...B]]; }
      const U = []; sides.forEach((list, i) => {
        const mm = !m ? null : pair && i ? (m.other && !m.other.off ? m.other : m) : m, F = i ? { z: -1 } : null;
        // the other side of a pair is thought of as if it were this one, and turned over at the end
        const work = F ? list.map(p => { const q = KIT.flipZ(p, ''); q.split = '-'; return q; }) : list, un = units(work, each, joint, from);
        for (const u of un) { u.D = mm ? change(u, mm) : null; if (u.D) for (const p of u.parts) if (u.D.rigid) rigidly(p, u.D.at); else bendIt(p, u.D); u.flip = !!F; U.push(u); }
        if (F) list.splice(0, list.length, ...un.flatMap(u => u.parts).map(p => { const q = KIT.flipZ(p, ''); q.split = '-'; return q; }));
        if (F) { let k = 0; for (const u of un) { u.parts = list.slice(k, k += u.parts.length); u.C = [u.C[0], u.C[1], -u.C[2]]; } }
      });
      // and all of it goes where the piece it hangs from has gone
      if (P) for (const u of U) { const q = P.at(u.C), f = (x) => ({ p: add(q.p, MV(q.R, mulS(sub(x, u.C), q.size))), R: q.R, s: q.size }); u.P = q; for (const p of u.parts) rigidly(p, f); }
      l.list = sides.flat(); const zf = (x) => [x[0], x[1], -x[2]], FZ = [1, 0, 0, 0, 1, 0, 0, 0, -1];
      const me = { skew: !!(split || P?.skew), at: (x) => {
        let best = U[0], bd = 1e9; if (U.length > 1) for (const u of U) { const d = near(u.S, u.flip ? zf(x) : x)[2] + (Math.sign(x[2] || 0) !== Math.sign(u.C[2] || 0) && u.C[2] ? 0.05 : 0); if (d < bd) { bd = d; best = u; } }
        let r = { p: x, R: I3, size: 1 }; if (best.D) { const q = best.D.at(best.flip ? zf(x) : x); r = { p: best.flip ? zf(q.p) : q.p, R: best.flip ? MM(MM(FZ, q.R), FZ) : q.R, size: best.D.size }; }
        if (best.P) { const q = best.P; r = { p: add(q.p, MV(q.R, mulS(sub(r.p, best.C), q.size))), R: MM(q.R, r.R), size: r.size * q.size }; } return r; } };
      done.set(id, me); return me;
    };
    for (const l of lists) out(l.pl.id);
  };
  /** Where a piece starts, to put another one in its place. */
  KIT.rootOf = (kit, pl, G, v, list, host) => { if (!list.length) return host?.length ? centre(host) : null; const j = kit.joints?.(pl.of || pl.id, G, v); if (j?.C) return j.C; const u = units(list, false, j, host?.length ? centre(host) : null)[0]; return u ? u.C : null; };
  // the dice may move them too, when you ask for it
  KIT.rollPose = (c, pl) => {
    const s = 0.35 + c.strange, r = (a) => Math.round((c.rnd() + c.rnd() - 1) * a * s * 1000) / 1000, m = {}; if (c.rnd() > 0.35 + c.strange * 0.5) return null; const long = ['neck', 'arms', 'legs', 'tail', 'horns', 'ears', 'held', 'hair', 'beard'].includes(pl.id) || EACH.includes(pl.id);
    if (['eyes', 'mouth', 'marks'].includes(pl.id)) { m.x = 0; m.y = r(0.02); m.size = 1 + r(0.4); return m; }
    m.size = Math.max(0.5, 1 + r(0.35)); m.base = Math.max(0.4, 1 + r(0.6)); m.tip = Math.max(0.3, 1 + r(0.7)); if (long) { m.len = Math.max(0.5, 1 + r(0.6)); m.bend = Math.round(r(70)); m.rs = Math.round(r(25)); if (pl.id === 'arms' || pl.id === 'tail') m.side = Math.round(r(30)); } return m;
  };
}
