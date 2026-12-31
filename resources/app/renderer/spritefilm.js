// MOVING PICTURES: a building, a weapon, a projectile or an animal with several pictures (runtime: brain/data/studioevents/Films.cs).
//  - In every sprite maker, "🎞 It moves": which piece moves and how (turns, swings, slides, beats, shakes, burns, lights up, comes and goes). The pictures
//    are made from the drawing itself, one for each moment: nothing has to be drawn twice, and a new roll moves too.
//      opt.film = { n, ticks, order, moves: [{ on: piece | '*', how, much, axis, from, times, shift, color }] }
//  - The card "🎞 It moves" on the thing: how fast, in which order, and WHEN (the conditions of the colours and of the people). Your own PNGs work too.
// Files: the first picture is the usual one (Name.png, or Name_south.png...); the others are Name/f2.png, Name/f3.png (or Name/f2_south.png...).
'use strict';

const FILM = {
  playing: new Set(),
  KITS: ['gun', 'melee', 'gadget', 'projectile', 'building', 'machine', 'statue', 'wallart', 'nest', 'animal', 'insect', 'mech', 'food', 'material', 'rock'],
  KINDS: ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'building', 'projectile', 'animal'],
  // how = [words, slider of "much": lo, hi, step, usual, words, has an axis, has a place it turns around]
  HOW: {
    turn: { t: ['turns round and round', 'da vueltas'], much: [15, 360, 5, 360, ['degrees each round', 'grados por ronda']], axis: true, from: true },
    swing: { t: ['swings to and fro', 'se balancea'], much: [1, 120, 1, 15, ['degrees', 'grados']], axis: true, from: true },
    updown: { t: ['goes up and down', 'sube y baja'], much: [-0.4, 0.4, 0.005, 0.04, ['how far', 'cuánto']] },
    side: { t: ['goes from side to side', 'va de lado a lado'], much: [-0.4, 0.4, 0.005, 0.04, ['how far', 'cuánto']] },
    beat: { t: ['swells and shrinks (breathes, beats)', 'se hincha y encoge (respira, late)'], much: [-0.6, 1, 0.01, 0.08, ['how much', 'cuánto']], from: true },
    shake: { t: ['shakes', 'tiembla'], much: [0.002, 0.08, 0.001, 0.01, ['how much', 'cuánto']] },
    burn: { t: ['burns like a flame', 'arde como una llama'], much: [0.05, 0.8, 0.01, 0.3, ['how lively', 'cómo de viva']] },
    light: { t: ['lights up', 'se ilumina'], much: [0.1, 1, 0.05, 1, ['how much', 'cuánto']], color: '#ffe27a' },
    blink: { t: ['comes and goes', 'aparece y desaparece'], much: [0.1, 0.9, 0.05, 0.5, ['how long it is seen', 'cuánto se ve']] },
  },
  AXIS: { '': ['flat, as you see it', 'plano, como lo ves'], y: ['like a top (around the upright)', 'como una peonza (sobre su vertical)'], z: ['like the wheel of a cart', 'como la rueda de un carro'], x: ['like a drill (around its length)', 'como un taladro (sobre su largo)'] },
  FROM: { mid: ['around its middle', 'sobre su centro'], low: ['from below', 'desde abajo'], top: ['from above', 'desde arriba'], back: ['from its left end', 'desde su lado izquierdo'], front: ['from its right end', 'desde su lado derecho'] },
  ORDER: { Loop: ['round after round', 'una ronda tras otra'], BackForth: ['forward and back', 'adelante y atrás'], Random: ['any of them, like a fire', 'una cualquiera, como el fuego'], OpenClose: ['opens while it is true, and closes after', 'se abre mientras se cumple, y luego se cierra'] },
  // ready ways: [id, icon, words, moves (on: what the name of the piece should say), pictures, ticks, order]
  IDEAS: [
    ['wheel', '⚙️', ['a wheel turns', 'una rueda gira'], [{ on: /wheel|gear|fan|blade|reel|ring|disc|rueda/i, how: 'turn' }], 8, 5, 'Loop'],
    ['blink', '💡', ['a light blinks', 'una luz parpadea'], [{ on: /light|lamp|eye|glow|gem|screen|sight|core|crystal|extra/i, how: 'light' }], 6, 12, 'Loop'],
    ['fire', '🔥', ['it burns', 'arde'], [{ on: /flame|fire|top|extra/i, how: 'burn' }], 6, 7, 'Random'],
    ['breath', '💨', ['all of it breathes', 'todo respira'], [{ on: '*', how: 'beat', much: 0.05, from: 'low' }], 8, 14, 'Loop'],
    ['float', '🎈', ['it floats in the air', 'flota en el aire'], [{ on: '*', how: 'updown', much: 0.035 }], 8, 10, 'Loop'],
    ['engine', '🚂', ['it shakes like an engine', 'tiembla como un motor'], [{ on: '*', how: 'shake', much: 0.008 }], 4, 4, 'Loop'],
    ['wag', '🐕', ['it wags its tail', 'mueve la cola'], [{ on: /tail|cola/i, how: 'swing', much: 25, from: 'front' }], 6, 7, 'Loop', ['animal', 'insect', 'mech']],
    ['flap', '🦋', ['it flaps its wings', 'bate las alas'], [{ on: /wing|ala/i, how: 'swing', much: 35, axis: 'x' }, { on: '*', how: 'updown', much: 0.02, shift: 0.5 }], 6, 4, 'Loop', ['animal', 'insect', 'mech']],
    ['walk', '🐾', ['it moves its legs', 'mueve las patas'], [{ on: /leg|pata/i, how: 'swing', much: 14, axis: 'z', from: 'top' }], 6, 6, 'Loop', ['animal', 'insect', 'mech']],
    ['lid', '📦', ['its top opens', 'se abre por arriba'], [{ on: /lid|top|roof|door|tapa/i, how: 'updown', much: 0.12 }], 5, 5, 'OpenClose', ['building', 'machine', 'nest']],
    ['spin', '🌀', ['all of it spins', 'todo gira'], [{ on: '*', how: 'turn' }], 8, 3, 'Loop', ['projectile', 'gadget', 'melee', 'material']],
  ],
  // when it moves, ready made: [id, icon, words, about the thing, about somebody, for which cards]
  WHEN: [
    ['always', '♾️', ['always', 'siempre'], [], [], () => true], ['power', '🔌', ['with power', 'con electricidad'], ['Powered'], [], (k) => k === 'building'], ['use', '🛠️', ['while it is used', 'mientras se usa'], ['InUse'], [], (k) => k === 'building'],
    ['fuel', '⛽', ['while it has fuel', 'mientras tiene combustible'], ['HasFuel'], [], (k) => k === 'building'], ['near', '🚶', ['when somebody comes near', 'cuando alguien se acerca'], ['PersonNear'], [], (k) => k === 'building'], ['night', '🌙', ['at night', 'de noche'], ['Night'], [], () => true],
    ['held', '✊', ['in somebody\'s hands', 'en las manos de alguien'], ['Held'], [], (k) => /Weapon$/.test(k)], ['fight', '⚔️', ['while they fight', 'mientras luchan'], [], ['InCombat'], (k) => /Weapon$/.test(k) || k === 'animal'], ['walk', '🐾', ['while it walks', 'mientras anda'], [], ['Moving'], (k) => k === 'animal'], ['sleep', '💤', ['while it sleeps', 'mientras duerme'], [], ['Sleeping'], (k) => k === 'animal'],
  ],

  // ------------------------------------------------------------ the moments
  on: (f) => !!f && f.n > 1 && (f.moves || []).length > 0,
  /** Can this maker have it? Only what ends as one picture, or one for each side. */
  can(kit) { if (!kit || !FILM.KITS.includes(kit.id) || kit.onSkin) return false; try { const w = SPR.paths(kit, 'T/T', null); return !w.set.length && (/^Graphic_(Single|Multi)$/.test(w.cls) ? w.files.every(f => f.path === w.tex || /^_(north|south|east|west)$/.test(f.path.slice(w.tex.length))) : /^Graphic_(Random|StackCount)$/.test(w.cls) && w.files.every(f => f.path.startsWith(w.tex + '/'))); } catch (e) { return false; } },
  noise: (seed, i) => { const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; },
  /** The pieces that go with a piece: what hangs from it (the eyes with the head). '*' = all of them. */
  with(kit, res, on, doc) { const all = new Set(doc.parts.map(p => p.place || '')); if (on === '*') return all; const out = new Set(); for (const id of all) for (let q = id, i = 0; q && i < 9; q = KIT.parentOf(kit, res, q), i++) if (q === on) { out.add(id); break; } return out; },
  // the axis as numbers: flat = towards who looks (cam = the camera of that side)
  axis: (a, cam) => a === 'y' ? [0, 1, 0] : a === 'z' ? [0, 0, 1] : a === 'x' ? [1, 0, 0] : cam.t,
  /** One drawing in the moment k: a copy with its pieces moved. */
  frame(kit, res, p, film, k) {
    const doc = MAKER.copy(p.doc), n = film.n, ramp = film.order === 'OpenClose' || film.order === 'BackForth', RAD = Math.PI / 180, cam = SH.camera(p.view, doc.tilt, doc.sideTilt), E = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    film.moves.forEach((m, mi) => {
      const H = FILM.HOW[m.how]; if (!H) return; const set = FILM.with(kit, res, m.on, doc), much = m.much ?? H.much[3], u = ramp ? k / Math.max(1, n - 1) : k / n, w = u * (m.times || 1) + (m.shift || 0), wave = ramp ? u * (m.times || 1) : Math.sin(w * Math.PI * 2);
      const mine = doc.parts.filter(q => set.has(q.place || '')), solid = mine.filter(q => !q.cut && q.shape !== 'stamp' && q.shape !== 'pic'); if (!mine.length) return;
      if (m.how === 'blink') { const seen = ramp ? u < much || u === 0 : k === 0 || ((w % 1) + 1) % 1 < much; if (!seen) doc.parts = doc.parts.filter(q => !set.has(q.place || '')); return; }
      if (m.how === 'light') { const s = much * (ramp ? u : (1 - Math.cos(w * Math.PI * 2)) / 2), c = SH.rgb(m.color || H.color); if (s > 0.001) for (const q of mine) for (const f of ['color', 'color2']) if (q[f] && q.ck !== 'line') q[f] = SH.hex(SH.rgb(q[f]).map((v, i) => Math.round(v + (c[i] - v) * s))); return; }
      const box = KIT.around(solid.length ? solid : mine), mid = [0, 1, 2].map(i => (box[0][i] + box[1][i]) / 2), r = cam.r, end = (s) => mid.map((v, i) => v + r[i] * s * (box[1][i] - box[0][i]) / 2), low = [mid[0], box[0][1], mid[2]];
      const c = { low, top: [mid[0], box[1][1], mid[2]], back: end(-1), front: end(1) }[m.from] || mid, go = (R, s, by) => { doc.parts = doc.parts.flatMap(q => { if (!set.has(q.place || '')) return [q]; const l = q.mirror ? KIT.halves(q) : [q]; return l.map(x => KIT.rigid(x, R, s, c, c.map((v, i) => v + by[i]))); }); };
      const O = [0, 0, 0];
      if (m.how === 'turn' || m.how === 'swing') return go(KIT.m3.around(FILM.axis(m.axis, cam), RAD * much * (m.how === 'turn' ? u * (m.times || 1) + (m.shift || 0) : wave)), 1, O);
      if (m.how === 'updown') return go(E, 1, [0, much * wave, 0]);
      if (m.how === 'side') return go(E, 1, r.map(v => v * much * wave));
      if (m.how === 'beat') return go(E, Math.max(0.05, 1 + much * (ramp ? u : wave)), O);
      if (m.how === 'shake') { const a = k ? FILM.noise(k, mi) : 0, b = k ? FILM.noise(k + 50, mi) : 0; return go(E, 1, r.map((v, i) => v * a * much + (i === 1 ? b * much : 0))); }
      if (m.how === 'burn' && k) { const s = 1 + much * 0.6 * FILM.noise(k, mi + 3), q = KIT.m3.around(FILM.axis('', cam), RAD * 26 * much * FILM.noise(k + 9, mi)); doc.parts = doc.parts.flatMap(x => { if (!set.has(x.place || '')) return [x]; return (x.mirror ? KIT.halves(x) : [x]).map(y => KIT.rigid(y, q, s, low, low)); }); }
    });
    return { ...p, doc };
  },
  /** Every picture of the moment k, like SPR.pics. The size of the drawing on its square is the one of the still picture. */
  pics: (kit, res, opt, k) => { const f = opt.film, l = SPR.pics(kit, res, opt); return FILM.on(f) ? l.map(p => FILM.frame(kit, res, FILM.fit(kit, res, p, f), f, k)) : l; },
  // a piece that moves may leave the square: then all the moments are drawn a little smaller, all of them the same
  reach(doc, view) { const l = doc.parts.filter(q => !q.cut && !q.ghost && q.shape !== 'stamp'); if (!l.length) return 0; const [a, b] = KIT.around(l); let m = 0; for (let i = 0; i < 8; i++) { const q = SH.project(doc, view, [i & 1 ? a[0] : b[0], i & 2 ? a[1] : b[1], i & 4 ? a[2] : b[2]]); m = Math.max(m, Math.abs(q[0]), Math.abs(q[1])); } return m; },
  fit(kit, res, p, film) { const a = FILM.reach(p.doc, p.view); if (!a) return p; let b = a; for (let k = 1; k < film.n; k++) b = Math.max(b, FILM.reach(FILM.frame(kit, res, p, film, k).doc, p.view)); const z = Math.min(1, 1.06 * a / b); if (z > 0.995) return p; const doc = Object.assign({}, p.doc); doc.zoom = (doc.zoom || 1) * z; for (const k of ['ox', 'oy', 'fy', 'by']) if (doc[k]) doc[k] *= z; return { ...p, doc }; },
  // where the pictures of the moment k go (k from 1: f2, f3...)
  // a picture that is a folder (three nests, three amounts) has its other moments in folders beside it: Name_f2, Name_f3...
  path: (tex, file, k) => !k ? file : file.startsWith(tex + '/') ? `${tex}_f${k + 1}${file.slice(tex.length)}` : `${tex}/f${k + 1}${file.slice(tex.length)}`,
  /** Which picture is seen after i steps, as the game does it. */
  at(f, i) { const n = f.n; if (f.order === 'BackForth') { const m = Math.max(1, n * 2 - 2), k = i % m; return k < n ? k : m - k; } if (f.order === 'Random') return Math.floor(Math.abs(FILM.noise(i, 7)) * 0.9999 * n); if (f.order === 'OpenClose') { const m = n * 2 + 8, k = i % m; return k < n ? k : k < n + 4 ? n - 1 : Math.max(0, n * 2 + 3 - k); } return i % n; },

  // ------------------------------------------------------------ in the sprite makers
  names: (kit, res) => { let seen = null; try { seen = new Set(SPR.pics(kit, res, {}).flatMap(p => p.doc.parts.map(q => q.place))); } catch (e) { } return KIT.placesOf(kit, res).filter(pl => { const x = KIT.valueOf(res, pl.id), k = x && pl.kinds.find(q => q.id === x.k); return x && !x.gone && (x.own || x.made || k?.b) && (!seen || seen.has(pl.id)); }); },
  // the piece an idea is about; a kind may say it too (the "wheel" of a gun's body)
  find(kit, res, re) { if (typeof re === 'string') return re; const l = FILM.names(kit, res), word = (pl) => { const x = KIT.valueOf(res, pl.id), k = pl.kinds.find(q => q.id === x?.k); return [pl.id, ...pl.t, k?.id, ...(k?.t || [])].join(' '); }; return (l.find(pl => re.test(pl.id)) || l.find(pl => re.test(word(pl))) || null)?.id || null; },
  idea(kit, res, id) { const q = FILM.IDEAS.find(x => x[0] === id), moves = q[3].map(m => ({ ...m, on: FILM.find(kit, res, m.on) || '*' })); return { n: q[4], ticks: q[5], order: q[6], moves }; },
  // the ideas that find their piece in this drawing
  ideas: (kit, res) => FILM.IDEAS.filter(q => (!q[7] || q[7].includes(kit.id)) && q[3].every(m => FILM.find(kit, res, m.on))),
  roll(kit, st, rnd = Math.random) { const l = FILM.ideas(kit, st.res), q = l[Math.floor(rnd() * l.length)], f = FILM.idea(kit, st.res, q[0]); f.ticks = Math.max(2, Math.round(f.ticks * (0.7 + rnd() * 0.8))); for (const m of f.moves) { const H = FILM.HOW[m.how].much; if (m.how !== 'turn') m.much = Math.round((m.much ?? H[3]) * (0.7 + rnd() * 0.7) * 1000) / 1000; } if (rnd() < 0.35 && l.length > 1) { const z = FILM.idea(kit, st.res, l[Math.floor(rnd() * l.length)][0]).moves[0]; if (!f.moves.some(m => m.how === z.how)) f.moves.push(z); } return f; },
  panel(kit, s) {
    const o = s.opt, T = PX.tx, f = o.film, on = !!f, w = el(on ? 'div' : 'span', 'sprink sprfilm'), put = (fn) => { MAKER.remember(); fn(); MAKER.draw(); }; if (!FILM.can(kit) || s.target && !FILM.KINDS.includes(s.target.kind)) return null;
    const l = el('label', 'small'); l.append(PX.check(on, 'spr#film', (x) => put(() => { if (x) o.film = FILM.idea(kit, s.res, (FILM.ideas(kit, s.res)[0] || FILM.IDEAS[3])[0]); else delete o.film; })), ' 🎞 ' + T('It moves', 'Se mueve')); l.title = T('Several pictures, one after the other: a wheel that turns, a light that blinks, a fire', 'Varias imágenes, una tras otra: una rueda que gira, una luz que parpadea, un fuego'); w.appendChild(l); if (!on) return w;
    const btn = (key, text, tip, fn, cls = '') => { const b = el('button', 'mini' + cls, text); b.dataset.key = 'spr#film#' + key; if (tip) b.title = tip; b.onclick = fn; return b; };
    const top = el('div', 'whrow sprfilmtop'); top.append(btn('dice', '🎲', T('another way of moving', 'otra forma de moverse'), () => put(() => { o.film = FILM.roll(kit, s); }))); for (const q of FILM.ideas(kit, s.res)) top.appendChild(btn('idea#' + q[0], q[1] + ' ' + T(...q[2]), '', () => put(() => { o.film = FILM.idea(kit, s.res, q[0]); }))); w.appendChild(top);
    const pieces = [['*', T('all of it', 'todo')], ...FILM.names(kit, s.res).map(pl => [pl.id, SPR.tx(pl.t)])];
    f.moves.forEach((m, i) => {
      const H = FILM.HOW[m.how], K = i + '#', block = el('div', 'sprmove'), r = el('div', 'whrow'), set = (k, v) => put(() => { if (v === '' || v === undefined) delete m[k]; else m[k] = v; }), live = (k) => (v) => { m[k] = v; FILM.show(); };
      r.append(PX.sel(pieces.some(q => q[0] === m.on) ? pieces : [...pieces, [m.on, '(' + T('not there now', 'ahora no está') + ')']], m.on, 'spr#film#' + K + 'on', (v) => set('on', v)), PX.sel(Object.entries(FILM.HOW).map(([k, q]) => [k, SPR.tx(q.t)]), m.how, 'spr#film#' + K + 'how', (v) => put(() => { m.how = v; delete m.much; delete m.color; })));
      if (H.axis) r.appendChild(PX.sel(Object.entries(FILM.AXIS).map(([k, q]) => [k, SPR.tx(q)]), m.axis || '', 'spr#film#' + K + 'axis', (v) => set('axis', v)));
      if (H.from) r.appendChild(PX.sel(Object.entries(FILM.FROM).map(([k, q]) => [k, SPR.tx(q)]), m.from || 'mid', 'spr#film#' + K + 'from', (v) => set('from', v)));
      if (H.color) r.appendChild(SPR.colorIn(T('its light', 'su luz'), m.color || H.color, 'spr#film#' + K + 'color', live('color'), (v) => set('color', v)));
      r.appendChild(btn(K + 'del', '×', T('take this movement out', 'quitar este movimiento'), () => put(() => { f.moves.splice(i, 1); if (!f.moves.length) delete o.film; }), ' fdel'));
      const g = el('div', 'sprsls'), [lo, hi, st, d, words] = H.much; g.append(SPR.slider(SPR.tx(words), lo, hi, m.much ?? d, st, live('much'), (v) => set('much', v), 'spr#film#' + K + 'much'));
      if (!['shake', 'burn'].includes(m.how)) g.append(SPR.slider(T('times each round', 'veces por ronda'), 1, 6, m.times || 1, 1, live('times'), (v) => set('times', v === 1 ? undefined : v), 'spr#film#' + K + 'times'), SPR.slider(T('starts later', 'empieza más tarde'), 0, 1, m.shift || 0, 0.05, live('shift'), (v) => set('shift', v || undefined), 'spr#film#' + K + 'shift'));
      block.append(r, g); w.appendChild(block);
    });
    const add = el('div', 'whrow'), g = el('div', 'sprsls'); add.append(btn('add', '＋ ' + T('something else moves too', 'también se mueve otra cosa'), '', () => put(() => { f.moves.push({ on: pieces[Math.min(1, pieces.length - 1)][0], how: 'updown' }); })), PX.sel(Object.entries(FILM.ORDER).map(([k, q]) => [k, SPR.tx(q)]), f.order, 'spr#film#order', (v) => put(() => { f.order = v; })));
    g.append(SPR.slider(T('pictures', 'imágenes'), 2, 16, f.n, 1, (v) => { f.n = v; FILM.show(); }, (v) => put(() => { f.n = Math.max(2, Math.min(24, Math.round(v))); }), 'spr#film#n'), SPR.slider(T('each one stays (60 = 1 second)', 'cada una dura (60 = 1 segundo)'), 1, 60, f.ticks, 1, (v) => { f.ticks = v; }, (v) => put(() => { f.ticks = Math.max(1, Math.round(v)); }), 'spr#film#ticks')); w.append(add, g);
    w.appendChild(el('div', 'small dim', T('When it moves (always, with power, while they fight…) is chosen after, on the card "🎞 It moves" of the thing.', 'Cuándo se mueve (siempre, con electricidad, mientras luchan…) se elige después, en la tarjeta «🎞 Se mueve» de la cosa.'))); return w;
  },
  // the little screens beside the drawing: one for each side
  screen(kit, res, st) { if (!FILM.can(kit) || !FILM.on(st?.opt?.film)) { FILM.now = null; return null; } const box = el('div', 'sprfilmshow'), list = SPR.spots(kit, res), old = FILM.now?.kit === kit ? FILM.now.cs : []; FILM.now = { kit, st, cs: list.map((p, i) => { const c = SPR.canvas(110); c.dataset.key = 'spr#film#screen#' + i; if (old[i]) c.getContext('2d').drawImage(old[i], 0, 0); box.appendChild(c); return c; }), run: 0 }; FILM.show(); return box; },
  async show() {
    const q = FILM.now; if (!q) return; const run = ++q.run; await new Promise(r => setTimeout(r, 60)); if (q !== FILM.now || run !== q.run) return; const f = MAKER.copy(q.st.opt.film), all = [], jobs = []; await SPR.loadAll(q.st.res);
    const base = SPR.pics(q.kit, q.st.res, q.st.opt).map(p => FILM.fit(q.kit, q.st.res, p, f)); for (let k = 0; k < f.n; k++) all.push(base.map((p, i) => { if (!q.cs[i]) return null; const m = FILM.frame(q.kit, q.st.res, p, f, k), c = SPR.canvas(110); jobs.push(DRAW.put(c, { doc: m.doc, view: m.view }, { ss: 1, live: true })); return c; })); await Promise.all(jobs); if (q !== FILM.now || run !== q.run) return; q.all = all; q.f = f; q.ready = run; FILM.play(q.cs, all, f, () => q === FILM.now && q.ready === run);
  },
  /** Shows them one after the other, at the speed of the game, until the canvases are gone. */
  play(cs, all, f, still = () => true) {
    const t0 = performance.now(); let last = -1; const id = setInterval(() => { if (!cs.some(c => c?.isConnected)) { if (performance.now() - t0 > 3000) stop(); return; } if (!still()) return stop(); const k = Math.min(all.length - 1, FILM.at({ ...f, n: all.length }, Math.floor((performance.now() - t0) * 0.06 / f.ticks))); if (k === last) return; last = k; cs.forEach((c, i) => { const im = all[k][i]; if (!c || !im) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); const z = Math.min(c.width / im.width, c.height / im.height); x.drawImage(im, (c.width - im.width * z) / 2, (c.height - im.height * z) / 2, im.width * z, im.height * z); c.dataset.frame = k; }); }, 30), stop = () => { clearInterval(id); FILM.playing.delete(id); }; FILM.playing.add(id); return stop;
  },

  // ------------------------------------------------------------ on the card
  comp: () => PX.comp(PX.el(), 'CompProperties_StudioFilm'),
  /** Puts it on the card that is open (or changes how many), or takes it out: f = null. */
  async put(f) {
    const c = FILM.comp(); if (!f) return c && Builder.edit([{ op: 'remove', path: c.P.replace(/\/$/, '') }]); const vals = [['frames', f.n], ['ticks', f.ticks], ['order', f.order]].map(([k, v]) => [k, String(v)]);
    if (c) return Builder.edit(vals.map(([k, v]) => ({ op: 'set', path: c.P + k, value: v }))); const ns = await StudioEventsUI.namespace(), r = await Builder.edit([{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioFilm' }, ...vals.map(([k, v]) => ({ op: 'set', path: 'comps/li[last]/' + k, value: v }))]); await StudioEventsUI.build(); return r;
  },
  /** After the sprite maker has written the pictures of a card. */
  async after(T, st, kit) { if (!FILM.can(kit) || T.def !== Builder.node?.defName || !FILM.KINDS.includes(T.kind)) return; const f = st.opt.film; if (FILM.on(f)) return FILM.put(f); if (FILM.comp()) return FILM.put(null); },
  tex: async () => (await TINT.look(Builder.kind).catch(() => null))?.tex || null,
  /** The pictures there are for a path: [[file of each side], ...], the usual one first. */
  async files(tex) {
    const at = (r) => `${S.project}\\Textures\\${r.replace(/\//g, '\\')}.png`, sides = [], dir = (r) => api.list(at(r).slice(0, -4), '.png').then(l => (l || []).filter(p => !/_m\.png$/i.test(p)).sort()).catch(() => []); if (!await api.exists(at(tex)) && !await api.exists(at(tex + '_south'))) { const a = await dir(tex); if (!a.length) return []; const o = [a]; for (let k = 2; k < 60; k++) { const l = await dir(`${tex}_f${k}`); if (l.length < a.length) break; o.push(l); } return o; } for (const s of ['', '_south', '_east', '_north']) if (await api.exists(at(tex + s))) sides.push(s); if (!sides.length) return []; const out = [sides.map(s => at(tex + s))];
    for (let k = 2; k < 60; k++) { const l = []; for (const s of sides) if (await api.exists(at(`${tex}/f${k}${s}`))) l.push(at(`${tex}/f${k}${s}`)); if (l.length < sides.length) break; out.push(l); } return out;
  },
  /** PNGs of your own as the other pictures. They are sorted by name. */
  async own(list) {
    const tex = await FILM.tex(); if (!tex || !list?.length) return; const files = list.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), had = await FILM.files(tex); if (had[0]?.length > 1) return MAKER.note ? MAKER.note(PX.tx('This one has a picture for each side: make it move in the sprite maker.', 'Esta tiene una imagen por lado: haz que se mueva en el creador de sprites.')) : null;
    for (let i = 0; i < files.length; i++) await api.writeBase64(`${S.project}\\Textures\\${tex.replace(/\//g, '\\')}\\f${i + 2}.png`, await api.readBase64(files[i])); await FILM.put({ n: files.length + 1, ticks: 8, order: 'Loop' });
  },
  async card(card) {
    const T = PX.tx, c = FILM.comp(), kind = Builder.kind, tex = await FILM.tex(), files = tex ? await FILM.files(tex) : [], num = (k, d) => +(AR.val(c?.x, k) ?? d), btn = (key, text, fn, tip) => { const b = el('button', 'mini', text); b.dataset.key = 'film#' + key; if (tip) b.title = tip; b.onclick = fn; return b; };
    if (!tex) return PX.help(card, T('Give it a picture first.', 'Primero dale una imagen.')); const row = el('div', 'tcrow'); row.append(btn('maker', '🎨 ' + T('Make it move in the sprite maker…', 'Hacer que se mueva en el creador de sprites…'), () => SPR.forCard(), T('tick "🎞 It moves" there', 'marca allí «🎞 Se mueve»')));
    if (kind !== 'animal') row.append(btn('own', '🖼️ ' + T('My own PNGs…', 'Mis propios PNG…'), async () => { const f = await api.openFileDialog({ multi: true, filters: [{ name: 'PNG', extensions: ['png'] }] }); return f && FILM.own([].concat(f)); }, T('all the pictures but the first, which is the one it has now', 'todas las imágenes menos la primera, que es la que tiene ahora')));
    if (!c) { card.append(row); if (files.length > 1) card.append(btn('use', '▶ ' + T(`Its picture has ${files.length} moments: make it move`, `Su imagen tiene ${files.length} momentos: hacer que se mueva`), () => FILM.put({ n: files.length, ticks: 8, order: 'Loop' }))); return; }
    const n = num('frames', 4), f = { n: Math.min(n, files.length), ticks: num('ticks', 8), order: AR.val(c.x, 'order') || 'Loop' };
    if (files.length < n) PX.help(card, T(`It says ${n} pictures, but there are ${files.length}: it will move with those.`, `Dice ${n} imágenes, pero hay ${files.length}: se moverá con esas.`));
    const st = el('div', 'tcstage'), side = Math.max(0, files[0]?.length === 1 ? 0 : kind === 'animal' ? 1 : 0), cv = SPR.canvas(150); cv.dataset.key = 'film#pic'; cv.style.background = SPR.ground; st.appendChild(cv); card.append(st, row); (async () => { const all = []; for (const l of files.slice(0, n)) all.push([await TINT.read(l[side])]); if (all.length) FILM.play([cv], all, f); })();
    row.append(btn('off', '✕ ' + T('It does not move any more', 'Que ya no se mueva'), () => { FILM.open = null; return FILM.put(null); }));
    card.append(SPR.slider(T('each picture stays (60 = 1 second)', 'cada imagen dura (60 = 1 segundo)'), 1, 60, f.ticks, 1, (v) => { f.ticks = v; }, (v) => PX.set(c.P + 'ticks', String(Math.max(1, Math.round(v)))), 'film#ticks'));
    PX.row(card, T('in this order', 'en este orden'), PX.sel(Object.entries(FILM.ORDER).map(([k, q]) => [k, SPR.tx(q)]), f.order, 'film#order', (v) => PX.set(c.P + 'order', v))); const tg = el('label', 'small'); tg.append(PX.check(AR.val(c.x, 'together') === 'true', 'film#together', (v) => PX.set(c.P + 'together', v ? 'true' : '')), ' ' + T('all of them at the same time (without it, each one at its own)', 'todas a la vez (sin esto, cada una a su aire)')); card.appendChild(tg);
    if (kind === 'projectile') return PX.help(card, T('A projectile moves all the time while it flies.', 'Un proyectil se mueve todo el tiempo mientras vuela.'));
    PX.sub(card, T('It moves…', 'Se mueve…')); const ideas = el('div', 'tcideas'), things = AR.child(c.x, 'things'), conds = AR.child(c.x, 'conditions'), none = !AR.kids(things).length && !AR.kids(conds).length;
    for (const q of FILM.WHEN.filter(q => q[5](kind))) { const b = btn('when#' + q[0], q[1] + ' ' + T(...q[2]), () => FILM.when(q[0])); if (q[0] === 'always' && none) b.classList.add('active'); ideas.appendChild(b); } card.appendChild(ideas);
    if (kind !== 'animal') TINT.conds(card, things, c.P + 'things', 'film#w', kind); else { card.appendChild(el('div', 'small dim', T('about the place or the hour:', 'sobre el lugar o la hora:'))); TINT.conds(card, things, c.P + 'things', 'film#w', kind); }
    if (kind === 'animal' || /Weapon$/.test(kind)) { card.appendChild(el('div', 'small dim', kind === 'animal' ? T('and about the animal:', 'y sobre el animal:') : T('and about whoever holds it:', 'y sobre quien la empuña:'))); WhenUI.editor(card, conds, c.P + 'conditions', 'film#p'); }
    if (AR.kids(things).length + AR.kids(conds).length > 1) { const l = el('label', 'small'); l.append(PX.check(AR.val(c.x, 'any') === 'true', 'film#any', (v) => PX.set(c.P + 'any', v ? 'true' : '')), ' ' + T('one of them is enough', 'basta con una')); card.appendChild(l); }
    PX.help(card, T('In the rules (🎬) there is an action, "Its picture moves": once, for some hours, or not at all. For example, a chest that opens once when something is stored.', 'En las reglas (🎬) hay una acción, «Su imagen se mueve»: una vez, unas horas, o nada. Por ejemplo, un cofre que se abre una vez al guardar algo.'));
  },
  async when(id) { const q = FILM.WHEN.find(x => x[0] === id), c = FILM.comp(), P = c.P, ops = []; for (const k of ['things', 'conditions']) if (AR.child(c.x, k)) ops.push({ op: 'remove', path: P + k }); for (const [k, l] of [['things', q[3]], ['conditions', q[4]]]) l.forEach((v, i) => ops.push({ op: 'addItem', path: P + k }, { op: 'set', path: `${P}${k}/li[${i}]/kind`, value: v })); return ops.length && Builder.edit(ops); },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.filmCard = { has: () => !!FILM.comp() || FILM.open === Builder.node?.defName, add: () => { FILM.open = Builder.node.defName; SIMPLE.expand('card:film'); return Builder.render(); }, render: (card) => FILM.card(card), remove: () => { FILM.open = null; return FILM.put(null); } };
window.BUILD_CAPS.push({ id: 'film', g: 'colour', special: 'filmCard', t: ['🎞 It moves: a picture with several moments (fire, wheel, light…)', '🎞 Se mueve: una imagen con varios momentos (fuego, rueda, luz…)'], kinds: FILM.KINDS });
for (const k of ['meleeWeapon', 'rangedWeapon', 'building', 'item', 'projectile', 'animal']) SIMPLE.MAP[k]?.adds?.push('film');
