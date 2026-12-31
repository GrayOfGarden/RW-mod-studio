// MORE PIECES THAN THE SKELETON HAS: every piece can be cloned (five barrels), added, or taken away; and there is a plain shape
// (box, ball, cylinder...) to add anywhere. Loaded by the window and by the drawing helpers, after spriteface.js.
//   v['barrel~2'] = { k, p, m, ... }      one more barrel. Its number is only a name.
//     same: 'barrel'     it takes its kind and sliders from that one (its place, m, is always its own)
//     on:   'neck~2'     it hangs from that piece and moves with it (a cloned neck brings its head, the head its eyes)
//   v['free~2']                            a plain shape
//   v.stock.gone = 'stock'                 taken away; its numbers are kept, so it can be put back (gone = which one took it away)
'use strict';
{
  const copy = (x) => JSON.parse(JSON.stringify(x));
  KIT.baseId = (id) => String(id ?? '').split('~')[0];
  KIT.isExtra = (id) => String(id).includes('~');
  KIT.canAdd = (kit) => !kit.mix;                 // the picture mixer puts its drawings by itself
  const num = (id) => +String(id).split('~')[1] || 0;

  // ------------------------------------------------------------ the plain shape
  const free = new Map();
  KIT.free = (kit) => {
    if (free.has(kit.id)) return free.get(kit.id);
    const s = () => ({ ck: { t: ['colour', 'color'], v: Object.entries(kit.colours).map(([k, t]) => [k, t[0], t[1]]) } });
    const L = [0.06, 0.2, 'length', 'largo', 0.005, 0.9, 0.14], H = [0.03, 0.1, 'height', 'alto', 0.004, 0.9, 0.06], D = [0.03, 0.08, 'depth', 'fondo', 0.004, 0.6, 0.05], R = [0.03, 0.08, 'size', 'tamaño', 0.004, 0.45, 0.05], N = (a, b, d) => [a, b, 'points', 'puntas', 3, 16, d], TH = [0.006, 0.02, 'thickness', 'grosor', 0.002, 0.12, 0.012];
    const at = (shape, size, p, o = {}) => ({ shape, at: [0, 0, 0], rot: [0, 0, 0], size, ck: p.ck, body: 'free', ...o }), star = (n, r, k) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * (0.5 + i / n), q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
    const pl = { id: 'free', t: ['Shape', 'Forma'], own: () => ({ x: 0, y: 0, w: 0.08, z: 0.05 }), kinds: [
      { id: 'box', t: ['a box', 'una caja'], s: s(), p: { l: L, h: H, d: D, r: [0.004, 0.02, 'round corners', 'esquinas redondas', 0, 0.2, 0.01] }, b: (p) => [at('box', [p.l / 2, p.h / 2, p.d / 2], p, { round: Math.min(p.r, p.l / 2.01, p.h / 2.01, p.d / 2.01) })] },
      { id: 'ball', t: ['a ball', 'una bola'], s: s(), p: { l: L, h: [...H.slice(0, 6), 0.14], d: [...D.slice(0, 6), 0.14] }, b: (p) => [at('ball', [p.l / 2, p.h / 2, p.d / 2], p)] },
      { id: 'cyl', t: ['a cylinder', 'un cilindro'], s: s(), p: { l: L, h: H }, b: (p) => [at('cyl', [p.l / 2, p.h / 2, p.h / 2], p)] },
      { id: 'stick', t: ['a rounded stick', 'un palo redondeado'], s: s(), p: { l: L, a: [0.01, 0.03, 'thick at the start', 'grosor al principio', 0.002, 0.3, 0.02], b: [0.01, 0.03, 'thick at the end', 'grosor al final', 0.002, 0.3, 0.02] }, b: (p) => [at('capsule', [p.l, p.a, p.b], p, { at: [-p.l / 2, 0, 0] })] },
      { id: 'cone', t: ['a cone, a spike', 'un cono, un pincho'], s: s(), p: { l: L, a: [0.01, 0.04, 'thickness', 'grosor', 0.002, 0.35, 0.03] }, b: (p) => [at('cone', [p.l, p.a, 0.002], p, { at: [-p.l / 2, 0, 0] })] },
      { id: 'ring', t: ['a ring', 'un anillo'], s: s(), p: { r: R, h: [0.6, 1.2, 'round to tall', 'de redondo a alto', 0.15, 4, 1], th: TH }, b: (p) => [at('ring', [p.r, p.r * p.h, p.th], p)] },
      { id: 'star', t: ['a star', 'una estrella'], s: s(), p: { r: R, n: N(5, 6, 5), k: [0.35, 0.6, 'how deep', 'cómo de honda', 0.1, 0.98, 0.45] }, b: (p) => [at('poly', [1, 1, 0.012], p, { pts: star(Math.max(3, Math.round(p.n)), p.r, p.k), round: 0.002 })] },
      { id: 'plate', t: ['a flat plate with corners', 'una placa con esquinas'], s: s(), p: { r: R, n: [3, 8, 'corners', 'esquinas', 3, 16, 6], h: [0.5, 1.2, 'wide to tall', 'de ancha a alta', 0.1, 6, 1] }, b: (p) => { const n = Math.max(3, Math.round(p.n)); return [at('poly', [1, p.h, 0.014], p, { pts: Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.5 + 2 * i / n + (n % 2 ? 0 : 1 / n)); return [Math.cos(a) * p.r, Math.sin(a) * p.r]; }), round: 0.003 })]; } },
    ] };
    free.set(kit.id, pl); return pl;
  };

  // ------------------------------------------------------------ which pieces a result has
  const made = new Map();
  /** A piece by its name, also the added ones: 'barrel', 'barrel~2', 'free~3'. */
  KIT.placeOf = (kit, id) => {
    const b = KIT.baseId(id), base = kit.places.find(p => p.id === b) || (b === 'free' ? KIT.free(kit) : null); if (!base || !KIT.isExtra(id)) return base;
    const key = kit.id + '#' + id, was = made.get(key); if (was?.src === base) return was.pl;
    const n = num(id), pl = Object.assign({}, base, { id, of: b, t: b === 'free' ? base.t.map(q => `${q} ${n - 1}`) : base.t.map(q => `${q} ${n}`) }); made.set(key, { src: base, pl }); return pl;
  };
  KIT.extras = (kit, v) => Object.keys(v || {}).filter(k => KIT.isExtra(k) && v[k] && KIT.placeOf(kit, k)).sort((a, b) => num(a) - num(b));
  /** The pieces of the skeleton and the added ones, each after the one it was cloned from. list = in the order of the window. */
  KIT.placesOf = (kit, v, list = kit.places) => { const x = KIT.extras(kit, v); if (!x.length) return list; const has = new Set(list.map(p => p.id)); return [...list.flatMap(p => [p, ...x.filter(k => KIT.baseId(k) === p.id).map(k => KIT.placeOf(kit, k))]), ...x.filter(k => !has.has(KIT.baseId(k))).map(k => KIT.placeOf(kit, k))]; };
  // a piece made by hand remembers which shapes it came from by their names: they get the names of the new piece
  const rename = (x, from, to) => { for (const f of ['made', 'was']) for (const p of x[f] || []) for (const k of ['id', 'src']) if (typeof p[k] === 'string' && p[k].startsWith(from)) { const r = /^\.?(\d+)$/.exec(p[k].slice(from.length)); if (r) p[k] = KIT.partId(to, +r[1] - 1); } return x; };
  KIT.partId = (id, i) => `${id}${KIT.isExtra(id) ? '.' : ''}${i + 1}`;
  /** What a piece is: a clone that follows another one has the kind and the sliders of that one, and a place of its own. */
  KIT.valueOf = (v, id, n = 0) => { const x = v?.[id]; if (!x?.same || x.same === id || n > 20 || !v[x.same]) return x; const o = copy(KIT.valueOf(v, x.same, n + 1)); for (const f of ['m', 'on', 'gone', 'dx', 'dy']) if (x[f] === undefined) delete o[f]; else o[f] = x[f]; o.same = x.same; return rename(o, x.same, id); };
  /** What an added piece is built on: as if it stood in the place of the one it was cloned from (and what it hangs from, too). */
  KIT.seenBy = (v, id) => { if (!KIT.isExtra(id)) return v; const o = Object.assign({}, v); for (let q = id, n = 0; q && KIT.isExtra(q) && n < 9; q = v[q]?.on, n++) o[KIT.baseId(q)] = KIT.valueOf(v, q); return o; };
  /** What a piece hangs from. */
  KIT.parentOf = (kit, v, id) => { const on = v?.[id]?.on; return on && v[on] && !v[on].gone ? on : kit.tree?.[KIT.baseId(id)]; };

  // ------------------------------------------------------------ cloning, adding, taking away
  const empty = (kit, v, id) => { const x = KIT.valueOf(v, id), k = x && KIT.placeOf(kit, id).kinds.find(q => q.id === x.k); return !x || !!x.gone || !(x.own || x.made || k?.b); };
  // a gun has no tree (nothing follows a barrel that is moved), but the clone of a barrel brings its muzzle
  const HANGS = { gun: { muzzle: 'barrel' } }, above = (kit, id) => (HANGS[kit.id] || kit.tree || {})[KIT.baseId(id)];
  /** What is on a piece, and on what is on it. The body, that carries everything, goes alone. */
  KIT.onIt = (kit, v, id) => {
    const b = KIT.baseId(id); if (!KIT.isExtra(id) && kit.id !== 'gun' && !above(kit, id)) return []; const out = [];
    for (const pl of KIT.placesOf(kit, v)) { if (pl.id === id || out.includes(pl.id)) continue; const x = v[pl.id], mine = KIT.isExtra(pl.id) ? x.on === id || (!x.on && !KIT.isExtra(id) && above(kit, pl.id) === b) : !KIT.isExtra(id) && above(kit, pl.id) === b; if (mine && !empty(kit, v, pl.id)) out.push(pl.id, ...KIT.onIt(kit, v, pl.id)); }
    return [...new Set(out)];
  };
  KIT.nextId = (kit, v, id) => { const b = KIT.baseId(id); return `${b}~${Math.max(1, ...KIT.extras(kit, v).filter(k => KIT.baseId(k) === b).map(num)) + 1}`; };
  // how far a clone is put from the one it comes from: beside it, along its thin side, so that it is seen
  const step = (kit, v, id) => { try { const l = KIT.lists(kit, v, kit.frame ? kit.frame(v) : {}).find(q => q.pl.id === id)?.list.filter(p => !p.cut && p.shape !== 'stamp' && p.shape !== 'pic') || []; if (!l.length) return [0, -0.05]; const [lo, hi] = KIT.around(l), w = hi[0] - lo[0], h = hi[1] - lo[1], q = (x) => Math.round(Math.max(0.015, Math.min(0.12, x)) * 1000) / 1000; return h <= w ? [0, -q(h)] : [-q(w), 0]; } catch (e) { return [0, -0.05]; } };
  const shift = (kit, x, [dx, dy], pl) => {
    if (x.own) { x.dx = (x.dx || 0) + dx; x.dy = (x.dy || 0) + dy; return; }
    if (kit.onSkin) { const k = pl.kinds.find(q => q.id === x.k); if (k?.p?.up) { x.p = x.p || {}; x.p.up = Math.round(((x.p.up ?? 0) - 0.05) * 1000) / 1000; } return; }      // on the skin there is no moving, only its own sliders
    const m = x.m && !x.m.off ? x.m : {}; for (const o of [m, m.other && !m.other.off ? m.other : null]) if (o) { o.x = Math.round(((o.x || 0) + dx) * 1000) / 1000; o.y = Math.round(((o.y || 0) + dy) * 1000) / 1000; } x.m = m;
  };
  /** Clones a piece with what is on it. Changes v; returns [[from, to], ...], the piece first. */
  KIT.clone = (kit, v, id, by) => {
    const all = [id, ...KIT.onIt(kit, v, id)], d = by || step(kit, v, id), names = new Map();
    for (const q of all) { const to = KIT.nextId(kit, v, q), x = rename(copy(KIT.valueOf(v, q)), q, to); delete x.same; delete x.gone; delete x.off; if (q === id) shift(kit, x, d, KIT.placeOf(kit, q)); const up = v[q].on || above(kit, q); if (names.has(up)) x.on = names.get(up); else if (v[q].on) x.on = v[q].on; v[to] = x; names.set(q, to); }
    return [...names];
  };
  /** Adds a piece: the empty place of the skeleton is filled first, then there is one more. Returns its name. */
  KIT.addPiece = (kit, v, b, o = {}) => {
    const pl = KIT.placeOf(kit, b), base = v[b], k0 = pl.kinds.find(q => q.id === base?.k && q.b), k = k0 || pl.kinds.find(q => q.b && !q.odd && !q.old && (!q.when || q.when(v))) || pl.kinds.find(q => q.b), p = {};
    for (const f in k.s || {}) p[f] = k.s[f].v[0][0]; for (const f in k.p || {}) { const [lo, hi, , , , , use] = k.p[f], x = use ?? (lo + hi) / 2; p[f] = Number.isInteger(lo) && Number.isInteger(hi) ? Math.round(x) : Math.round(x * 1000) / 1000; }
    if (b !== 'free') { if (base?.gone) { KIT.putBack(v, b); if (!empty(kit, v, b)) return b; } if (empty(kit, v, b)) { v[b] = { k: k.id, p, ...o }; return b; } }
    const to = KIT.nextId(kit, v, b), x = v[to] = { k: k.id, p, ...o };
    if (b === 'free') { try { const l = KIT.lists(kit, Object.assign({}, v, { [to]: undefined }), kit.frame ? kit.frame(v) : {}).flatMap(q => q.list).filter(q => !q.cut && !['stamp', 'pic'].includes(q.shape)); if (l.length) { const [lo, hi] = KIT.around(l), mv = [Math.round((lo[0] + hi[0]) / 2 * 1000) / 1000, Math.round((hi[1] + 0.02) * 1000) / 1000]; if (o.own) { x.dx = mv[0]; x.dy = mv[1]; } else x.m = { x: mv[0], y: mv[1] }; } } catch (e) { } }
    else shift(kit, x, step(kit, v, b), pl);
    return to;
  };
  /** Takes a piece away with what is on it (a neck goes alone: its head stays). One of the skeleton can be put back. */
  KIT.drop = (kit, v, id) => {
    const all = [id, ...(KIT.baseId(id) === 'neck' && !KIT.isExtra(id) ? [] : KIT.onIt(kit, v, id))];
    for (const q in v) if (v[q]?.same && all.includes(v[q].same) && !all.includes(q)) { const x = copy(KIT.valueOf(v, q)); delete x.same; v[q] = x; }      // who followed it goes on as it was
    for (const q of all) if (KIT.isExtra(q)) delete v[q]; else v[q] = Object.assign({}, v[q], { gone: id }); return all;
  };
  KIT.putBack = (v, id) => { for (const q in v) if (v[q]?.gone === id || (q === id && v[q].gone)) { v[q] = Object.assign({}, v[q]); delete v[q].gone; } };
  /** The colour a piece has now, to start from it. */
  KIT.colourOf = (kit, v, id) => { const c = v.colour?.c || {}; try { const l = KIT.lists(kit, v, kit.frame ? kit.frame(v) : {}).find(q => q.pl.id === id)?.list.filter(p => !p.cut && p.shape !== 'pic') || [], solid = l.filter(p => p.shape !== 'stamp' && !['line', 'white'].includes(p.ck)), p = solid.find(q => q.ck && !['dark', 'accent'].includes(q.ck)) || solid[0] || l.find(q => q.color || (q.ck && q.ck !== 'line')), h = p && (p.ck ? c[p.ck] || c[kit.alias?.[p.ck]] : p.color); return SH.hex(SH.rgb(h || c.main || c.metal || '#9a9a9a')); } catch (e) { return '#9a9a9a'; } };
}
