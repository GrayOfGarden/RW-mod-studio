// THE SPRITE KIT, part 13: SCULPTURES. A base (cube, cylinder, steps, column, rock...) and on it ANYTHING the other makers can draw:
// a whole creature, a head, a gun, a vehicle, a plant. The figure is a "guest" (spriteface.js): v.figure = { k: 'animal', p, sub: {its own pieces} },
// and any piece of it can be left out (sub.legs.gone), so a bust or a single horn can be a sculpture too. "figure" can be cloned like any piece.
// x = to the right, y = up (0 = the top of the base, where the figures stand), z = towards you. One picture, seen a little from above.
'use strict';
{
  const { box: B, cap: C, cone: K, ball: O, poly: P, tube: T, st: S } = KIT, RAD = Math.PI / 180;
  const N = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0.5)), R = (i, k) => SH.hash(i, k, 131);
  const b = (o = {}) => ({ ck: 'base', ck2: 'base', dim2: 0.72, body: 'b0', ...o });
  // a slab whose top is at y; a cylinder standing up, its top at y
  const slab = (y, h, w, d, o = {}) => B(0, y - h / 2, w * 2, h, b({ d, r: 0.008, ...o }));
  const can = (y, h, r, o = {}) => ({ shape: 'cyl', at: [o.x || 0, y - h / 2, o.z || 0], rot: [90, 0, 0], size: [h / 2, r, r], round: o.round ?? 0.008, taper: o.taper || 0, ...b(), ...(o.body ? { body: o.body } : {}) });
  const W = [0.16, 0.24, 'width', 'ancho', 0.05, 0.42, 0.2], H = (a, z, m) => [a, z, 'height', 'alto', 0.01, 0.6, m];
  const BASES = [
    { id: 'none', t: ['nothing: it stands on the floor', 'nada: está en el suelo'], w: 0.5, b: () => [] },
    { id: 'cube', t: ['a cube', 'un cubo'], w: 2.2, tags: ['stone', 'old'], p: { w: W, h: H(0.12, 0.22, 0.16) }, b: (p) => [slab(0, p.h, p.w, p.w * 0.8)] },
    { id: 'plinth', t: ['a pedestal with mouldings', 'un pedestal con molduras'], w: 2.4, tags: ['royal', 'old', 'stone'], p: { w: W, h: H(0.14, 0.26, 0.2) }, b: (p) => [slab(0, 0.03, p.w * 1.06, p.w * 0.84, { body: 'b1' }), slab(-0.026, p.h - 0.05, p.w * 0.86, p.w * 0.68), slab(-p.h + 0.034, 0.034, p.w * 1.1, p.w * 0.88, { body: 'b2' })] },
    { id: 'cylinder', t: ['a cylinder', 'un cilindro'], w: 2.2, tags: ['calm', 'stone'], p: { w: W, h: H(0.1, 0.22, 0.15) }, b: (p) => [can(0, p.h, p.w)] },
    { id: 'drum', t: ['a round pedestal with edges', 'un pedestal redondo con bordes'], w: 1.6, tags: ['royal', 'holy'], p: { w: W, h: H(0.14, 0.24, 0.19) }, b: (p) => [can(0, 0.03, p.w * 1.04, { body: 'b1' }), can(-0.026, p.h - 0.05, p.w * 0.84), can(-p.h + 0.034, 0.034, p.w * 1.1, { body: 'b2' })] },
    { id: 'steps', t: ['steps', 'escalones'], w: 1.7, tags: ['royal', 'holy', 'old'], p: { w: W, h: H(0.12, 0.2, 0.16), n: [2, 4, 'how many', 'cuántos', 1, 8, 3] }, b: (p) => N(p.n, (i) => slab(-i * p.h / p.n, p.h / p.n + 0.002, p.w * (0.8 + i * 0.6 / p.n), p.w * (0.62 + i * 0.5 / p.n), { body: 'bs' + i, r: 0.005 })) },
    { id: 'column', t: ['a column', 'una columna'], w: 1.5, tags: ['old', 'holy', 'royal'], p: { w: [0.09, 0.15, 'width', 'ancho', 0.04, 0.3, 0.12], h: H(0.26, 0.42, 0.34), n: [5, 8, 'grooves', 'surcos', 0, 14, 6] }, b: (p) => [slab(0, 0.035, p.w * 1.35, p.w * 1.2, { body: 'b1' }), can(-0.03, 0.03, p.w * 1.16, { body: 'b2' }), can(-0.055, p.h - 0.085, p.w * 0.94), ...N(p.n, (i, k) => { const a = (k - 0.5) * 2.5, r = p.w * 0.95; return C(Math.sin(a) * r, -0.075, p.h - 0.13, 0.0035, 0.0035, b({ z: Math.cos(a) * r, a: -90, dim: 0.6, line: false, body: 'bg' + i })); }), slab(-p.h + 0.035, 0.035, p.w * 1.35, p.w * 1.2, { body: 'b3' })] },
    { id: 'plate', t: ['a thin plate', 'una placa fina'], w: 1.4, tags: ['smart', 'space'], p: { w: [0.18, 0.28, 'width', 'ancho', 0.05, 0.45, 0.23], h: H(0.02, 0.05, 0.035) }, b: (p) => [slab(0, p.h, p.w, p.w * 0.7, { r: 0.004 })] },
    { id: 'disc', t: ['a thin disc', 'un disco fino'], w: 1.3, tags: ['calm', 'space'], p: { w: [0.18, 0.28, 'width', 'ancho', 0.05, 0.45, 0.23], h: H(0.02, 0.05, 0.035) }, b: (p) => [can(0, p.h, p.w, { round: 0.004 })] },
    { id: 'rock', t: ['a rough rock', 'una roca sin tallar'], w: 1.7, tags: ['stone', 'beast', 'plant', 'cold'], p: { w: W, h: H(0.1, 0.22, 0.15), a: [0.01, 0.03, 'rough', 'rugosa', 0, 0.06, 0.018] }, b: (p) => [O(0, -p.h * 0.55, p.w * 1.08, p.h * 0.62, b({ d: p.w * 0.85, melt: 0.05, edge: { kind: 'rock', amount: p.a, size: 0.07 } })), B(-p.w * 0.3, -p.h * 0.62, p.w * 1.1, p.h * 0.72, b({ d: p.w * 0.6, a: 9, r: 0.02, melt: 0.05 })), O(p.w * 0.6, -p.h * 0.72, p.w * 0.42, p.h * 0.36, b({ d: p.w * 0.45, melt: 0.05 }))] },
    { id: 'dome', t: ['half a ball', 'media bola'], w: 1, tags: ['calm', 'water', 'space'], p: { w: W, h: H(0.1, 0.18, 0.13) }, b: (p) => [O(0, -p.h, p.w, p.h * 1.04, b({ d: p.w * 0.9 })), { ...slab(-p.h, p.h * 1.3, p.w * 1.4, p.w * 1.4), at: [0, -p.h * 1.66, 0], cut: true }] },
    { id: 'pyramid', t: ['a pyramid cut on top', 'una pirámide cortada'], w: 1.1, tags: ['sun', 'old', 'holy'], p: { w: W, h: H(0.12, 0.24, 0.18), t: [0.3, 0.6, 'narrow above', 'estrecha arriba', 0, 0.9, 0.45] }, b: (p) => [{ shape: 'box', at: [0, -p.h / 2, 0], rot: [90, 0, 0], size: [p.h / 2, p.w * (1 - p.t / 2) * 1.08, p.w * 0.72], taper: -p.t / 2, round: 0.006, ...b() }] },
    { id: 'post', t: ['a pole', 'un poste'], w: 0.9, tags: ['wood', 'scary', 'poor'], p: { w: [0.02, 0.035, 'thickness', 'grosor', 0.006, 0.09, 0.026], h: H(0.3, 0.45, 0.36) }, b: (p) => [can(0.02, p.h, p.w), slab(-p.h + 0.04, 0.03, p.w * 4.2, p.w * 3.6, { body: 'b1' })] },
    { id: 'log', t: ['a cut trunk', 'un tronco cortado'], w: 1.1, tags: ['wood', 'plant', 'poor', 'beast'], p: { w: W, h: H(0.1, 0.2, 0.14) }, b: (p) => [can(0, p.h, p.w), ...N(5, (i, k) => { const a = (k - 0.5) * 2.4, q = p.w * 1.005; return C(Math.sin(a) * q, -0.02 - 0.02 * R(i, 2), p.h * (0.5 + 0.3 * R(i, 1)), 0.0035, 0.0035, b({ z: Math.cos(a) * q, a: -90, dim: 0.6, line: false, body: 'bg' + i })); }), O(0, 0.001, p.w * 0.62, 0.002, b({ d: p.w * 0.62, dim: 0.84, line: false, body: 'br' })), O(0, 0.003, p.w * 0.3, 0.002, b({ d: p.w * 0.3, dim: 0.96, line: false, body: 'bt' }))] },
  ];

  // ------------------------------------------------------------ a person like the ones of the game, dressed with the other makers
  // body, head, hair, beard, two layers of clothes, hat and something in the hand, each one a guest of its own. The clothes of the game are
  // flat drawings, so it looks to the front, to a side or shows its back, and never something in between. Only a guest: not in the lists.
  const layer = (id, x, extra) => {      // the shapes of a maker, already in their colours
    const kit = KIT.get(id), v = Object.assign({}, KIT.guestOf(id, x), extra), G = kit.frame ? kit.frame(v) : {}, doc = { v: 1, kind: id, size: 128, parts: KIT.lists(kit, v, G).flatMap(l => l.list) }; if (kit.after) kit.after(doc, v, G);
    KIT.colour(doc, Object.assign({ pat: 'none' }, x?.sub?.colour || { c: kit.palettes?.[0]?.c || {} }), kit); doc.parts = doc.parts.filter(p => !p.ghost);
    // heads and hair are drawn in greys, because the game paints them: here they take the skin and the hair of the person
    const as = { head: 'main', hair: 'hair', beard: 'hair' }[id], grey = (c) => Math.round(Math.min(1.08, KIT.lum(c || '#ececec') / 236) * 100) / 100; if (as) for (const p of doc.parts) { p.keepK = (id !== 'head' || ['main', 'dark'].includes(p.ck)) && p.ck !== 'line' && p.ck !== 'white' && !(p.shape === 'stamp' && p.ck !== 'main') ? [grey(p.color), p.color2 ? grey(p.color2) : 0] : null; }
    for (const p of doc.parts) for (const k of ['ck', 'ck2', 'ck3', 'ck4', 'dim', 'dim2']) delete p[k]; for (const p of doc.parts) { if (p.keepK) { p.ck = as; p.dim = p.keepK[0]; if (p.keepK[1]) { p.ck2 = as; p.dim2 = p.keepK[1]; } } delete p.keepK; } return doc.parts;
  };
  const LOOKS = { front: [90, [1, 0]], side: [0, [0, 1]], left: [180, [0, -1]], back: [-90, [-1, 0]] }, HEADAT = { Male: [0.027, 0.227], Female: [0.067, 0.227], Thin: [0.06, 0.227], Fat: [0.06, 0.227], Hulk: [0.067, 0.227] };
  const put2 = (list, v, tag, near, by = [0, 0], s = 1) => { const [, t] = LOOKS[v.look?.k] || LOOKS.front; for (const p of list) { KIT.scaleTo(p, s, [t[0] * near + by[0], by[1], t[1] * near]); p.body = p.body === '*' ? `${tag}_all` : `${tag}_${p.body ?? p.id}`; } return list; };
  const headBy = (v) => { const h = HEADAT[v.body?.k] || HEADAT.Male, side = v.look?.k === 'side' || v.look?.k === 'left'; return [side ? h[0] : 0, h[1]]; };
  const wearing = (id, tag, w, near, t, on) => ({ id, guest: id, colours: true, t, w, b: (p, G, v, x) => put2(on === 'body' ? layer(id, x, { fig: v.body?.k || 'Male' }) : layer(id, x), v, tag, near, on === 'body' ? [0, 0] : headBy(v)) });
  const noth = (w) => ({ id: 'none', t: ['nothing', 'nada'], w, b: () => [] });
  // what is in the hand is in front of everything, across the body
  const inHand = (id, t, w, a, s) => ({ id, guest: id, colours: true, t, w, p: { s: [s * 0.9, s * 1.1, 'size', 'tamaño', 0.1, 1.4, s], x: [0.02, 0.06, 'to the side', 'al lado', -0.5, 0.5, 0.04], y: [-0.12, -0.06, 'height', 'altura', -0.5, 0.5, -0.09], a: [a - 8, a + 8, 'tilt', 'inclinación', -180, 180, a] }, b: (p, G, v, x) => {
    const [turn, t] = LOOKS[v.look?.k] || LOOKS.front, M = KIT.m3.MM(KIT.m3.around([0, 1, 0], turn * RAD), KIT.m3.around([0, 0, 1], p.a * RAD)), list = layer(id, x).flatMap(q => q.mirror ? KIT.halves(q) : [q]);
    const across = KIT.m3.MV(KIT.m3.around([0, 1, 0], turn * RAD), [p.x, 0, 0]); for (const q of list) { KIT.rigid(q, M, p.s, [0, 0, 0], [across[0] + t[0] * 0.3, p.y, across[2] + t[1] * 0.3]); delete q.views; q.body = `hand_${q.body ?? q.id}`; } return list; } });
  const BODIES = { Male: ['a man\'s', 'de hombre'], Female: ['a woman\'s', 'de mujer'], Thin: ['thin', 'delgado'], Fat: ['fat', 'gordo'], Hulk: ['huge', 'enorme'] };
  KIT.guests.push({
    id: 'person', icon: '🧍', t: ['Person with clothes and a weapon', 'Persona con ropa y arma'], size: 256, views: ['side'], fill: [0.9, 0.9], patOn: [], order: ['look', 'body', 'head', 'hair', 'beard', 'under', 'over', 'hat', 'hand'],
    colours: { main: ['skin', 'piel'], hair: ['hair', 'pelo'] }, palettes: [['pale skin, brown hair', 'piel clara, pelo castaño', '#e8c4a0', '#6a4428', 3], ['pale skin, blond hair', 'piel clara, pelo rubio', '#eccbaa', '#d8b060', 2], ['pale skin, red hair', 'piel clara, pelo rojo', '#f0ccb0', '#b0522c', 1], ['brown skin, black hair', 'piel morena, pelo negro', '#b98458', '#3a302c', 3], ['dark skin, black hair', 'piel oscura, pelo negro', '#6e4a34', '#2e2826', 3], ['tanned skin, grey hair', 'piel tostada, pelo gris', '#d0a078', '#b4b2ae', 1.4], ['green skin, dark hair', 'piel verde, pelo oscuro', '#8fa860', '#34402c', 0.4], ['blue skin, white hair', 'piel azul, pelo blanco', '#7f9cc0', '#e6e8ec', 0.4]].map(([a, b2, c, h, w]) => ({ t: [a, b2], w, c: { main: c, hair: h } })),
    turnOf: (v) => (LOOKS[v.look?.k] || LOOKS.front)[0],
    places: [
      { id: 'look', t: ['It looks', 'Mira'], kinds: [['front', ['at you', 'hacia ti'], 6], ['side', ['to the right', 'a la derecha'], 2], ['left', ['to the left', 'a la izquierda'], 1.4], ['back', ['away: its back', 'hacia atrás: la espalda'], 0.3]].map(([id, t, w]) => ({ id, t, w, b: () => [] })) },
      { id: 'body', t: ['Body', 'Cuerpo'], kinds: Object.keys(BODIES).map(id => ({ id, t: BODIES[id], w: id === 'Male' || id === 'Female' ? 3 : 1, b: (p, G, v) => { const b2 = KIT.BODY[id], top = b2.f[0][0], bot = b2.f[b2.f.length - 1][0]; return put2(KIT.wrap({ b: b2, top, bot, y0: top, y1: bot, round: 0 }, top, bot, { m: 0, body: 'nk', ck: 'main' }).map(q => ({ ...q })), v, 'nk', 0); } })) },
      { id: 'head', t: ['Head', 'Cabeza'], kinds: [wearing('head', 'hd', 1, 0.1, ['made with the head maker', 'hecha con el creador de cabezas']), noth(0.001)] },
      { id: 'hair', t: ['Hair', 'Pelo'], kinds: [wearing('hair', 'hr', 6, 0.1, ['made with the hair maker', 'hecho con el creador de pelo']), noth(1)] },
      { id: 'beard', t: ['Beard', 'Barba'], kinds: [noth(4), wearing('beard', 'br', 1, 0.1, ['made with the beard maker', 'hecha con el creador de barbas'])] },
      { id: 'under', t: ['Clothes below', 'Ropa de abajo'], kinds: [wearing('clothes', 'c1', 8, 0.03, ['made with the clothes maker', 'hecha con el creador de ropa'], 'body'), noth(1)] },
      { id: 'over', t: ['Clothes on top', 'Ropa de encima'], kinds: [noth(2), wearing('clothes', 'c2', 1, 0.06, ['made with the clothes maker', 'hecha con el creador de ropa'], 'body')] },
      { id: 'hat', t: ['Hat or helmet', 'Sombrero o casco'], kinds: [noth(2), wearing('hat', 'ht', 1.3, 0.11, ['made with the hat maker', 'hecho con el creador de sombreros'])] },
      { id: 'hand', t: ['In its hands', 'En las manos'], kinds: [noth(1.6), inHand('gun', ['a gun of the gun maker', 'un arma del creador de armas'], 2, -18, 0.62), inHand('melee', ['a blade or a hammer', 'una hoja o un martillo'], 1.4, 62, 0.62), inHand('gadget', ['a potion, a tool, a treasure', 'una poción, un aparato, un tesoro'], 0.4, 0, 0.26), inHand('plant', ['a plant', 'una planta'], 0.3, 0, 0.36), inHand('food', ['food', 'comida'], 0.3, 0, 0.26)] },
    ],
  });

  // ------------------------------------------------------------ the figure: another maker
  // [maker, how it is turned (0 = its side, 90 = looking at you), leaning, how high, how probable]
  const GUESTS = [['person', 90, 0, 0.62, 3], ['animal', 50, 0, 0.62, 4], ['insect', 40, 0, 0.46, 1.5], ['mech', 50, 0, 0.62, 1.5], ['head', 62, 0, 0.5, 1.4], ['gun', 0, 0, 0.3, 0.8], ['melee', 0, 90, 0.66, 1.2], ['vehicle', 32, 0, 0.36, 0.5], ['turret', 35, 0, 0.42, 0.3], ['machine', 58, 0, 0.44, 0.3], ['building', 58, 0, 0.4, 0.3], ['nest', 0, 0, 0.44, 0.3], ['tree', 0, 0, 0.66, 0.5], ['plant', 0, 0, 0.5, 0.6], ['rock', 0, 0, 0.36, 0.4],
    ['food', 0, 0, 0.34, 0.3], ['gadget', 0, 0, 0.42, 0.5], ['material', 0, 0, 0.32, 0.2], ['projectile', 0, 90, 0.46, 0.25], ['ammo', 0, 0, 0.4, 0.3], ['icon', 0, 0, 0.44, 0.7], ['hat', 60, 0, 0.32, 0.25], ['clothes', 90, 0, 0.5, 0.2], ['hair', 62, 0, 0.42, 0.1], ['beard', 62, 0, 0.32, 0.05], ['headpart', 70, 0, 0.36, 0.3], ['animalpart', 30, 0, 0.44, 0.5], ['bodypart', 90, 0, 0.48, 0.4]].filter(g => KIT.get(g[0]));
  const first = (kit, v) => { const l = kit.docs || kit.variants; return l && l.length > 1 && kit.variant ? kit.variant(v, 0) : v; };
  /** The shapes of another maker, standing on y = 0: turned, leaning, h high (never wider than w). */
  KIT.figure = (tag, id, x, p, all, wide = 0.86) => {
    const paint = p.how || all, kit = KIT.get(id), v = first(kit, KIT.guestOf(id, x)); if (kit.turnOf) p = { ...p, turn: kit.turnOf(v) }; const G = kit.frame ? kit.frame(v) : {}, doc = { v: 1, kind: id, size: 128, parts: KIT.lists(kit, v, G).flatMap(l => l.list) };
    if (kit.after) kit.after(doc, v, G); KIT.colour(doc, Object.assign({ pat: 'none' }, x?.sub?.colour || { c: kit.palettes?.[0]?.c || {} }), kit);
    const see = Math.abs(Math.sin(p.turn * RAD)) > 0.72 ? (Math.sin(p.turn * RAD) > 0 ? 'front' : 'back') : 'side';      // some pieces are only drawn from one side
    let list = doc.parts.filter(q => !q.views || q.views.includes(see)).flatMap(q => q.mirror ? KIT.halves(q) : [q]); const solid = (l) => l.filter(q => !q.cut && !q.ghost && !q.under && q.shape !== 'stamp' && q.shape !== 'pic'); if (!solid(list).length) return [];
    const { around, MM } = KIT.m3, M = MM(around([1, 0, 0], (p.nod || 0) * RAD), MM(around([0, 0, 1], (p.lean || 0) * RAD), around([0, 1, 0], -p.turn * RAD)));
    for (const q of list) KIT.rigid(q, M, 1, [0, 0, 0], [0, 0, 0]);
    const [lo, hi] = KIT.around(solid(list));
    // a robe is a ball with its lower half cut away: what was cut does not count as feet
    const cuts = list.filter(q => q.cut && q.shape === 'box').map(q => [q.body, KIT.around([q])]), low = Math.min(...solid(list).map(q => { const [a, z] = KIT.around([q]); let y = a[1]; for (const [n, [c0, c1]] of cuts) if ((n === '*' || n === q.body) && c0[1] <= y + 0.01 && c0[0] <= a[0] && c1[0] >= z[0] && c0[2] <= a[2] && c1[2] >= z[2]) y = Math.max(y, Math.min(z[1], c1[1])); return y; })); if (low < hi[1] - 0.02) lo[1] = low;
    const s = Math.min(p.h / Math.max(0.02, hi[1] - lo[1]), wide * Math.max(1, p.h / 0.6) / Math.max(0.02, hi[0] - lo[0])), I = [1, 0, 0, 0, 1, 0, 0, 0, 1], c = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
    // how light the main colour is: in one material the light and the dark of the figure stay, and its colours go
    const lums = solid(list).map(q => KIT.lum(q.color || '#9a9a9a')), top = Math.max(60, ...lums), dim = (col) => Math.round((0.62 + 0.38 * Math.min(1, KIT.lum(col) / top)) * 100) / 100;
    // a shape that cuts all of the figure cuts each of its bodies, and nothing of the base
    const bodies = [...new Set(list.filter(q => q.body !== '*' && q.shape !== 'stamp').map(q => q.body ?? q.id))]; list = list.flatMap(q => q.body === '*' && q.cut ? bodies.map(n => ({ ...JSON.parse(JSON.stringify(q)), body: n })) : [q]);
    for (const q of list) {
      KIT.rigid(q, I, s, c, [p.x || 0, (p.up || 0) - 0.004, p.z || 0]); q.body = `${tag}_${q.body ?? q.id}`; for (const k of ['views', 'place', 'mirror', 'own0', 'mine', 'ghost']) delete q[k]; if (q.edge?.amount) q.edge = { ...q.edge, amount: q.edge.amount * s, size: (q.edge.size ?? 0.04) * s }; if (q.pat?.scale) q.pat = { ...q.pat, scale: q.pat.scale * s };
      for (const [a, k, m] of [['color', 'ck', 'dim'], ['color2', 'ck2', 'dim2'], ['color3', 'ck3'], ['color4', 'ck4']]) { const col = q[a]; delete q[k]; if (m) delete q[m]; if (!col || paint === 'painted') continue; const ink = q.shape === 'stamp' && a === 'color' && KIT.lum(col) < 60; if (ink) continue; if (m) { q[k] = paint === 'two' ? 'metal' : 'main'; q[m] = dim(col); } else delete q[a]; }
      if (paint !== 'painted') { delete q.pat; delete q.grad; q.shine = Math.min(q.shine || 0, 0.35); }
    }
    return list;
  };
  const HOW = { how: { t: ['its colours', 'sus colores'], v: [['', 'like the rest', 'como el resto', 9], ['one', 'one material (greys if it is pale)', 'un material (grises si es pálido)', 0.3], ['two', 'the second material', 'el segundo material', 0.4], ['painted', 'its own colours', 'sus propios colores', 0.4]] } };
  const sliders = (g, k = 1) => ({ h: [g[3] * 0.85 * k, g[3] * 1.12 * k, 'height', 'alto', 0.05, 1.3, g[3] * k], turn: [Math.max(0, g[1] - 25), g[1] + 25, 'turned on its base', 'girada en su base', -180, 180, g[1]], lean: [g[2], g[2], 'leaning to a side', 'inclinada a un lado', -180, 180, g[2]], nod: [0, 0, 'leaning to you', 'inclinada hacia ti', -90, 90, 0], up: [0, 0, 'higher', 'más arriba', -0.4, 0.8, 0] });
  const kinds = (tag, k, w, extra = {}) => GUESTS.map(g => ({ s: HOW, id: g[0], guest: g[0], colours: true, t: [KIT.get(g[0]).t[0].split(' (')[0].toLowerCase(), KIT.get(g[0]).t[1].split(' (')[0].toLowerCase()], w: g[4] * w, p: g[0] === 'person' ? (({ turn, ...rest }) => ({ ...rest, ...extra }))(sliders(g, k)) : { ...sliders(g, k), ...extra }, b: (p, G, v, x) => KIT.figure(tag, g[0], x, p, v.paint?.k || 'one') }));
  const none = (w, t = ['nothing', 'nada']) => ({ id: 'none', t, w, b: () => [] });
  const at = (x, z) => ({ x: [x, x, 'to the side', 'al lado', -0.6, 0.6, x], z: [z, z, 'nearer', 'más cerca', -0.4, 0.4, z] });

  // ------------------------------------------------------------ around it
  const plaque = (G, o = {}) => [B(0, -G.h * 0.5, Math.min(0.24, G.w * 1.1), Math.min(0.075, G.h * 0.5), { ck: 'metal', ck2: 'metal', dim2: 0.7, z: G.front + 0.006, d: 0.008, r: 0.006, body: 'pq', ...o }), ...N(2, (i) => B(0, -G.h * 0.5 + (i ? -1 : 1) * Math.min(0.012, G.h * 0.09), Math.min(0.16, G.w * 0.74), 0.005, { ck: 'metal', dim: 0.5, z: G.front + 0.015, d: 0.003, r: 0.002, line: false, body: 'pl' + i }))];
  const DETAIL = [
    none(4),
    { id: 'plaque', t: ['a plaque with its name', 'una placa con su nombre'], w: 2, tags: ['smart', 'royal', 'social'], when: (v) => !['none', 'plate', 'disc', 'post'].includes(v.base?.k), b: (p, G) => plaque(G) },
    { id: 'candles', t: ['candles around it', 'velas alrededor'], w: 1, tags: ['holy', 'dark', 'fire'], p: { n: [3, 6, 'how many', 'cuántas', 1, 12, 5], h: [0.05, 0.08, 'height', 'alto', 0.02, 0.2, 0.06] }, b: (p, G) => N(p.n, (i, k) => { const x = (k - 0.5) * G.w * 2.7, h = p.h * (0.7 + 0.6 * R(i, 3)), z = G.front * (0.7 + 0.6 * R(i, 4)) + 0.03, y = -G.h; return [C(x, y, h, 0.013, 0.012, { ck: undefined, color: '#ece2c8', color2: '#c9b88e', z, a: 90, body: 'cn' + i }), K(x, y + h + 0.012, 0.03, 0.009, { ck: undefined, color: '#ffc23a', z, a: 90, line: false, shine: 0.9, body: 'cf' + i })]; }) },
    { id: 'flowers', t: ['flowers at its feet', 'flores a sus pies'], w: 1, tags: ['plant', 'calm', 'heal', 'social'], p: { n: [5, 9, 'how many', 'cuántas', 1, 20, 7] }, b: (p, G) => N(p.n, (i, k) => { const x = (k - 0.5) * G.w * 2.5 + (R(i, 5) - 0.5) * 0.03, y = -G.h + 0.02 + R(i, 6) * 0.02, z = G.front + 0.02 + R(i, 7) * 0.05; return [O(x, y - 0.012, 0.034, 0.018, { ck: undefined, color: '#5c8a3e', color2: '#3d6229', z: z - 0.01, d: 0.02, body: 'fl' }), O(x, y + 0.016, 0.026, 0.022, { ck: undefined, color: ['#e8576a', '#f2c23a', '#f0eee4', '#9a6ad0'][Math.floor(R(i, 8) * 4)], z, d: 0.02, line: false, body: 'fw' + i })]; }) },
    { id: 'chain', t: ['a chain around the base', 'una cadena alrededor de la base'], w: 0.8, tags: ['strong', 'dark', 'rusty'], p: { n: [7, 11, 'links', 'eslabones', 3, 20, 9] }, when: (v) => !['none', 'plate', 'disc', 'post'].includes(v.base?.k), b: (p, G) => N(p.n, (i, k) => ({ shape: 'ring', at: [(k - 0.5) * G.w * 2, -G.h * 0.35 - Math.sin(k * Math.PI) * G.h * 0.28, G.front + 0.014], rot: [(k - 0.5) * 60, i % 2 ? 60 : 0, 0], size: [0.018, 0.011, 0.0045], ck: 'metal', body: 'ch' + i })) },
    { id: 'halo', t: ['a ring behind it', 'un aro detrás'], w: 0.8, tags: ['holy', 'sun', 'space', 'royal'], p: { r: [0.16, 0.26, 'size', 'tamaño', 0.05, 0.5, 0.2], y: [0.36, 0.5, 'height', 'altura', 0, 1, 0.42] }, b: (p) => [{ shape: 'ring', at: [0, p.y, -0.2], rot: [0, 0, 0], size: [p.r, p.r, 0.012], ck: 'metal', body: 'ho' }] },
    { id: 'arch', t: ['an arch over it', 'un arco encima'], w: 0.7, tags: ['royal', 'old', 'holy'], p: { w: [0.24, 0.34, 'width', 'ancho', 0.1, 0.6, 0.29], h: [0.6, 0.8, 'height', 'alto', 0.2, 1.3, 0.7] }, b: (p, G) => [T([[-p.w, -G.h, -0.12], [-p.w, p.h * 0.55, -0.12], [-p.w * 0.6, p.h * 0.9, -0.12], [0, p.h, -0.12], [p.w * 0.6, p.h * 0.9, -0.12], [p.w, p.h * 0.55, -0.12], [p.w, -G.h, -0.12]], 0.026, 0.026, b({ body: 'ar' }))] },
    { id: 'rubble', t: ['broken pieces on the floor', 'trozos rotos en el suelo'], w: 1, tags: ['old', 'poor', 'stone', 'rusty'], p: { n: [4, 8, 'how many', 'cuántos', 1, 16, 6] }, b: (p, G) => N(p.n, (i, k) => B((k - 0.5) * G.w * 2.9, -G.h + 0.022, 0.05 + 0.05 * R(i, 1), 0.042 + 0.026 * R(i, 2), b({ z: G.front + 0.01 + 0.06 * R(i, 3), d: 0.03, a: R(i, 4) * 50 - 25, r: 0.006, body: 'rb' + i }))) },
  ];
  const STATE = [
    { id: 'none', t: ['new', 'nueva'], w: 3, b: () => [] },
    { id: 'moss', t: ['with moss', 'con musgo'], w: 1.3, tags: ['plant', 'old', 'water', 'calm'], p: { amount: [0.25, 0.5, 'how much', 'cuánto', 0, 1, 0.35], size: [0.05, 0.1, 'size', 'tamaño', 0.01, 0.3, 0.07] }, b: () => [] },
    { id: 'cracks', t: ['cracked', 'agrietada'], w: 1.4, tags: ['old', 'stone', 'poor', 'scary'], p: { amount: [0.25, 0.5, 'how much', 'cuánto', 0, 1, 0.35], size: [0.08, 0.14, 'size', 'tamaño', 0.02, 0.4, 0.11] }, b: () => [] },
    { id: 'worn', t: ['worn by the years', 'gastada por los años'], w: 1.3, tags: ['old', 'calm'], p: { amount: [0.3, 0.6, 'how much', 'cuánto', 0, 1, 0.4], size: [0.04, 0.08, 'size', 'tamaño', 0.01, 0.3, 0.05] }, b: () => [] },
    { id: 'grain', t: ['wood grain', 'vetas de madera'], w: 0.7, tags: ['wood'], p: { amount: [0.35, 0.6, 'how much', 'cuánto', 0, 1, 0.45], size: [0.04, 0.07, 'size', 'tamaño', 0.01, 0.3, 0.05] }, b: () => [] },
    { id: 'veins', t: ['veins of marble', 'vetas de mármol'], w: 0.8, tags: ['royal', 'holy', 'cold'], p: { amount: [0.2, 0.45, 'how much', 'cuánto', 0, 1, 0.3], size: [0.08, 0.14, 'size', 'tamaño', 0.02, 0.4, 0.11] }, b: () => [] },
  ];
  // the bases that grow under a wide figure: how far its feet reach, to the sides and to the front
  const FITS = ['cube', 'plinth', 'cylinder', 'drum', 'steps', 'plate', 'disc', 'rock', 'log'];
  const widen = (doc, v, G) => {
    if (!FITS.includes(G.k) || v.base?.p?.fit === 'no') return; const feet = doc.parts.filter(p => /(^|_)f[12]_/.test(p.body || '') && !p.cut && p.shape !== 'stamp' && p.shape !== 'pic').map(p => KIT.around([p])).filter(q => q[0][1] < 0.03); if (!feet.length) return;
    const x = Math.max(...feet.map(q => Math.max(-q[0][0], q[1][0]))), z = Math.max(...feet.map(q => Math.max(-q[0][2], q[1][2]))), fx = Math.max(1, Math.min(2.4, (x + 0.012) / (G.w * 0.96))), fz = Math.max(1, Math.min(2.8, (z + 0.012) / (G.front * 0.96))), round = ['cylinder', 'drum', 'disc', 'log'].includes(G.k), f = round ? [Math.max(fx, Math.min(fz, 1.6)), 1, Math.max(fx, Math.min(fz, 1.6))] : [fx, 1, fz]; if (f[0] === 1 && f[2] === 1) return;
    for (const p of doc.parts) if (p.place && KIT.baseId(p.place) === 'base') KIT.grow(p, [0, 0, 0], f); else if (p.place && KIT.baseId(p.place) === 'detail') p.at = [p.at[0] * (/^p[ql]/.test(p.body || '') ? 1 : f[0]), p.at[1], (p.at[2] || 0) * f[2]];
  };
  // the measures of the base, for what goes around it
  const frame = (v) => { const k = v.base?.k || 'none', q = v.base?.p || {}, d = { cube: 0.8, plinth: 0.68, cylinder: 1, drum: 0.84, steps: 1.1, column: 0.94, plate: 0.7, disc: 1, rock: 0.8, dome: 0.9, pyramid: 0.72, post: 1, log: 1 }[k]; return { k, w: k === 'none' ? 0.18 : k === 'post' ? 0.12 : q.w ?? 0.2, h: k === 'none' ? 0 : q.h ?? 0.16, front: k === 'none' ? 0.1 : (q.w ?? 0.2) * d }; };
  KIT.add({
    id: 'statue', icon: '🗿', t: ['Sculpture (anything on a base)', 'Escultura (cualquier cosa sobre una base)'], size: 256, views: ['side'], tilt: 24, sideTilt: 24, line: 0.85, fill: [0.92, 0.95], patOn: [], order: ['base', 'paint', 'figure', 'second', 'detail', 'state'], frame,
    colours: { main: ['the figure', 'la figura'], base: ['the base', 'la base'], metal: ['second material', 'segundo material'], accent: ['details', 'detalles'] },
    places: [
      { id: 'base', t: ['Base', 'Base'], kinds: BASES.map(k => FITS.includes(k.id) ? { ...k, s: { fit: { t: ['if the figure is wider', 'si la figura es más ancha'], v: [['yes', 'it grows to hold its feet', 'crece para que quepan sus pies', 9], ['no', 'it stays this wide', 'se queda así de ancha', 1]] } } } : k) },
      // "someone": the place of a person that the game draws there (Portraits.cs). It is seen while drawing and it is not in the picture
      { id: 'figure', t: ['Figure', 'Figura'], kinds: [...kinds('f1', 1, 1, at(0, 0)), { ...kinds('f1', 1, 1, at(0, 0)).find(k => k.id === 'person'), id: 'someone', w: 0, t: ['somebody of the game (only their place)', 'alguien del juego (solo su sitio)'], b: (p, G, v, x) => KIT.figure('f1', 'person', x, p, v.paint?.k || 'one').map(q => ({ ...q, ghost: true })) }, none(0.001)] },
      { id: 'second', t: ['Another one with it', 'Otra con ella'], kinds: [none(26), ...kinds('f2', 0.62, 0.6, at(0.24, 0.08))].map(k => k.guest ? { ...k, b: (p, G, v, x) => KIT.figure('f2', k.guest, x, p, v.paint?.k || 'one', 0.5) } : k) },
      { id: 'detail', t: ['Around it', 'Alrededor'], swap: true, kinds: DETAIL },
      { id: 'state', t: ['State', 'Estado'], kinds: STATE },
      { id: 'paint', t: ['Material and colours', 'Material y colores'], kinds: [
        { id: 'one', t: ['all of one material', 'todo de un material'], w: 5, b: () => [] },
        { id: 'two', t: ['the figure of the second material', 'la figura del segundo material'], w: 1.4, tags: ['royal'], b: () => [] },
        { id: 'painted', t: ['the figure in its own colours', 'la figura con sus propios colores'], w: 1.1, tags: ['social', 'alien'], b: () => [] }] },
    ],
    palettes: [
      { t: ['pale: the game gives it the colour of its material', 'pálida: el juego le da el color de su material'], w: 4, tags: ['calm', 'stone'], keep: true, c: { main: '#e4e4e2', base: '#d2d2d0', metal: '#b4b4b2', accent: '#f4f4f2' } },
      { t: ['white marble', 'mármol blanco'], w: 1.6, tags: ['royal', 'holy', 'cold'], c: { main: '#e6e2da', base: '#cfcac0', metal: '#d4aa4a', accent: '#f0c45a' } },
      { t: ['granite', 'granito'], w: 1.2, tags: ['stone', 'strong'], c: { main: '#8f8d8a', base: '#76736f', metal: '#a9adb0', accent: '#c4c0b8' } },
      { t: ['sandstone', 'arenisca'], w: 1.2, tags: ['sun', 'old', 'poor'], c: { main: '#c8a676', base: '#a98757', metal: '#b9803c', accent: '#e8d0a0' } },
      { t: ['wood', 'madera'], w: 1.2, tags: ['wood', 'plant', 'poor'], c: { main: '#a5784a', base: '#7d5631', metal: '#8d8f90', accent: '#d8b070' } },
      { t: ['gold', 'oro'], w: 0.9, tags: ['royal', 'sun'], c: { main: '#e0b444', base: '#8c8a86', metal: '#c88a2a', accent: '#ffe48a' } },
      { t: ['old bronze', 'bronce viejo'], w: 1, tags: ['old', 'water', 'rusty'], c: { main: '#5f9484', base: '#6a675f', metal: '#a87c46', accent: '#8cc4b0' } },
      { t: ['jade', 'jade'], w: 0.9, tags: ['mind', 'calm', 'poison'], c: { main: '#5fae7c', base: '#47504a', metal: '#d8b45a', accent: '#a8e4bc' } },
      { t: ['black stone', 'piedra negra'], w: 0.9, tags: ['dark', 'scary', 'fire'], c: { main: '#4a4a50', base: '#35353a', metal: '#b83a34', accent: '#ff5a3c' } },
      { t: ['steel', 'acero'], w: 0.9, tags: ['machine', 'space', 'smart'], c: { main: '#9aa0a6', base: '#5c6066', metal: '#c89a4a', accent: '#6ad0f0' } },
    ],
    after(doc, v, G) {
      if (v.figure?.k === 'someone' && !v.figure.gone) doc.room = true;
      doc.crease = 0.03; widen(doc, v, G); const w = v.state, kind = { moss: 'rust', cracks: 'veins', worn: 'wear', grain: 'grain', veins: 'veins' }[w?.k]; if (!kind) return;
      const color = { moss: '#6d8a44', cracks: '#3c3a38', worn: '#f2f0ea', veins: '#9a948c' }[w.k];
      doc.parts.forEach((p, i) => { if ((p.ck === 'main' || p.ck === 'base' || (p.ck === 'metal' && /^f[12]_/.test(p.body || ''))) && p.shape !== 'stamp' && !p.cut && !p.pat) p.pat = { kind, amount: w.p?.amount ?? 0.4, scale: w.p?.size ?? 0.06, color, seed: i % 7 + 3 }; });
    },
  });
  KIT.GUESTS = GUESTS;
  // it stands next to the buildings in the lists
  const l = KIT.kinds, me = l.splice(l.findIndex(k => k.id === 'statue'), 1)[0]; l.splice(l.findIndex(k => k.id === 'building') + 1, 0, me);
}
