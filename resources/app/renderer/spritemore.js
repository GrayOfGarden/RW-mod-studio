// THE SPRITE MAKER, MORE CONTROL OVER ONE PIECE: move, turn, thicken and bend it (spritepose.js), hair and beards made with their own
// makers on a creature, and a piece made by hand with shapes in 3D (shapeedit.js). Called from SPR.editPlace (sprites.js).
'use strict';

Object.assign(SPR, {
  // ------------------------------------------------------------ clone, delete, add (spriteclone.js)
  /** Changes the pieces of the result that is open: one step for the undo arrow. */
  pieces(kit, fn) { const s = MAKER.s; MAKER.remember(true); MAKER.editing = fn(s) ?? null; if (MAKER.cur.after) MAKER.cur.after(s); MAKER.draw(); document.querySelector(`#makerWin [data-line="${MAKER.editing}"]`)?.scrollIntoView({ block: 'nearest' }); },
  clone(kit, id) {
    SPR.pieces(kit, (s) => { const names = KIT.clone(kit, s.res, id); for (const f of ['tone', 'ink']) for (const [a, b] of names) if (s.opt[f]?.[a]) { s.opt[f] = MAKER.copy(s.opt[f]); s.opt[f][b] = MAKER.copy(s.opt[f][a]); } return names[0][1]; });
  },
  /** The pieces that have shapes of their own now (more heads or a coat only change others: nothing to clone). */
  shaped(kit, res) { const key = kit.id + JSON.stringify(res), m = SPR.shapedNow; if (m?.key === key) return m.set; let set; try { set = new Set(KIT.lists(kit, res, kit.frame ? kit.frame(res) : {}).filter(l => l.list.length).map(l => l.pl.id)); } catch (e) { set = new Set(Object.keys(res)); } SPR.shapedNow = { key, set }; return set; },
  drop(kit, id) { SPR.pieces(kit, (s) => { for (const q of KIT.drop(kit, s.res, id)) if (KIT.isExtra(q)) { delete s.lock[q]; for (const f of ['tone', 'ink']) if (s.opt[f]?.[q]) { s.opt[f] = MAKER.copy(s.opt[f]); delete s.opt[f][q]; if (!Object.keys(s.opt[f]).length) delete s.opt[f]; } } return null; }); },
  /** The buttons of a line. */
  pieceTools(kit, pl, s, mk) {
    const T = PX.tx, x = KIT.valueOf(s.res, pl.id), k = pl.kinds.find(q => q.id === x?.k); if (!x) return;
    if (x.gone) { mk('↩', 'back', () => SPR.pieces(kit, (q) => { KIT.putBack(q.res, pl.id); return null; }), T('put it back', 'volver a ponerla')); return; }
    if (!x.own && !x.made && !k?.b) return; const mine = !!x.own || SPR.shaped(kit, s.res).has(pl.id), on = KIT.onIt(kit, s.res, pl.id).map(q => SPR.tx(KIT.placeOf(kit, q).t)).join(', '), w = on ? PX.tx(' (with: ', ' (con: ') + on + ')' : '';
    if (mine) mk('⧉', 'clone', () => SPR.clone(kit, pl.id), T('clone: one more like this, that you can move', 'clonar: otra como esta, que puedes mover') + w); mk('🗑', 'drop', () => SPR.drop(kit, pl.id), T('delete this piece', 'borrar esta pieza') + (KIT.baseId(pl.id) === 'neck' && !pl.of ? '' : w));
  },
  /** The line under the pieces: add one more of any kind, a plain shape, or a drawing. */
  adder(kit, s) {
    const T = PX.tx, w = el('div', 'mkline spradd'), v = el('div', 'mkval'), list = kit.places.filter(pl => pl.kinds.some(k => k.b) && (!pl.when || pl.when(s.res)));
    v.appendChild(PX.sel([['', T('choose…', 'elige…')], ...(kit.onSkin ? [] : [['free', '◼ ' + T('a plain shape (box, ball, cylinder, star…)', 'una forma sencilla (caja, bola, cilindro, estrella…)')], ['@own', '🖌 ' + T('my own drawing…', 'mi propio dibujo…')]]), ...list.map(pl => [pl.id, SPR.tx(pl.t)])], '', 'spr#add', async (id) => { if (!id) return; if (kit.scene && KIT.baseId(id) === 'figure') return SPR.addFigure(kit, 'person'); if (id !== '@own') return SPR.pieces(kit, (q) => KIT.addPiece(kit, q.res, id)); const src = await SPR.pickDrawing(); if (src) SPR.pieces(kit, (q) => KIT.addPiece(kit, q.res, 'free', { own: src })); }));
    w.append(el('span', 'mklab', '＋ ' + T('Add a piece', 'Añadir una pieza')), v); return w;
  },
  /** One more figure on the base, beside the others: a person, a creature, a plant, a gun... k = which one ('' = the dice choose) */
  putFigure(kit, v, k) {
    const pl = kit.places.find(p => p.id === 'figure'), on = SPR.figures(kit, v), id = v.figure?.k === 'none' || v.figure?.gone ? 'figure' : KIT.nextId(kit, v, 'figure'), ctx = k ? null : MAKER.ctx(Object.assign({}, MAKER.s, { seed: MAKER.newSeed(), turn: {} }), 'figure'); let x;
    if (k) { const kd = pl.kinds.find(q => q.id === k); x = { k, p: SLIB.mid(kd), sub: SLIB.guestFor(k, null, pl, kd) }; } else { let i = 0; do x = KIT.rollPlace(pl, ctx, v); while ((!x || x.k === 'none') && i++ < 20); }
    const n = on.filter(q => KIT.baseId(q) === 'figure').length; if (n) { x.p.x = Math.round((n % 2 ? 1 : -1) * 0.3 * Math.ceil(n / 2) * 100) / 100; x.p.z = 0.04; } v[id] = x; return id;
  },
  figures: (kit, v) => KIT.placesOf(kit, v).filter(x => ['figure', 'second'].includes(KIT.baseId(x.id)) && v[x.id] && v[x.id].k !== 'none' && !v[x.id].gone).map(x => x.id),
  addFigure(kit, k) { return SPR.pieces(kit, (q) => SPR.putFigure(kit, q.res, k)); },
  /** How many figures there are, with a button for one more (by the dice) and one less. put(change) changes the result. */
  moreFigures(kit, v, put, key) {
    const T = PX.tx, l = SPR.figures(kit, v), w = el('div', 'whrow sprcount'), b = (t, k, tip, fn, off) => { const q = el('button', 'mini', t); q.dataset.key = `${key}#fig#${k}`; q.title = tip; q.disabled = !!off; q.onclick = () => put(fn); w.appendChild(q); };
    w.appendChild(el('span', 'small', T('Figures', 'Figuras'))); b('－', 'less', T('take the last one away', 'quitar la última'), (n) => { const id = l[l.length - 1]; if (KIT.isExtra(id)) for (const q of KIT.drop(kit, n, id)) delete n[q]; else n[id] = { k: 'none', p: {} }; }, l.length < 2);
    w.appendChild(el('b', '', String(l.length))); b('＋ 🎲', 'more', T('one more, chosen by the dice', 'una más, elegida por el dado'), (n) => { SPR.putFigure(kit, n, ''); }, l.length >= 8); return w;
  },
  figureAdder(kit) {
    const T = PX.tx, w = el('div', 'mkline spradd'), v = el('div', 'mkval whrow'), kinds = kit.places.find(p => p.id === 'figure').kinds.filter(k => k.guest); v.appendChild(PX.sel([['', T('choose what…', 'elige qué…')], ...kinds.map(k => [k.id, KIT.get(k.guest).icon + ' ' + SPR.tx(k.t)])], '', 'spr#addfig', (k) => { if (k) SPR.addFigure(kit, k); }));
    v.appendChild(SPR.moreFigures(kit, MAKER.s.res, (fn) => SPR.pieces(kit, (q) => { fn(q.res); return null; }), 'spr')); w.append(el('span', 'mklab', '＋ ' + T('Add a figure', 'Añadir una figura')), v); return w;
  },
  /** A clone may follow the one it came from: change that one and this changes too. */
  samePanel(kit, pl, v, c, set, key) {
    const T = PX.tx, l = el('label', 'small sprsame'), b = kit.places.find(q => q.id === pl.of), src = c.res[b.id]; if (!src || (!v.same && !pl.kinds.find(k => k.id === src.k)?.b && !src.made)) return el('span');
    l.append(PX.check(!!v.same, key + '#same', (on) => { if (on) return set({ same: b.id, k: v.k, p: v.p, ...(v.m ? { m: v.m } : {}), ...(v.on ? { on: v.on } : {}) }); const n = MAKER.copy(KIT.valueOf(c.res, pl.id)); delete n.same; set(n); }), ' 🔗 ' + T('The same as the original: if I change the first one, this one changes too', 'Igual que el original: si cambio la primera, esta también cambia')); return l;
  },

  POSE_T: {
    move: [['Move its base', 'Mover su base'], [['x', ['back ↔ forward', 'atrás ↔ adelante'], -0.35, 0.35, 0.002], ['y', ['down ↕ up', 'abajo ↕ arriba'], -0.35, 0.35, 0.002], ['z', ['to the side', 'hacia el lado'], -0.35, 0.35, 0.002]]],
    size: [['Size and thickness', 'Tamaño y grosor'], [['size', ['size', 'tamaño'], 0.2, 3, 0.01], ['len', ['length', 'largo'], 0.2, 3, 0.01], ['base', ['base: thin ↔ thick', 'base: fina ↔ gruesa'], 0.1, 3, 0.01], ['tip', ['point: thin ↔ thick', 'punta: fina ↔ gruesa'], 0.1, 3, 0.01]]],
    turn: [['Turn', 'Girar'], [['rs', ['down ↔ up', 'abajo ↔ arriba'], -180, 180, 1], ['rt', ['left ↔ right', 'izquierda ↔ derecha'], -180, 180, 1], ['rr', ['lean to a side', 'ladear'], -180, 180, 1]]],
    bend: [['Bend', 'Doblar'], [['bend', ['bend', 'doblar'], -180, 180, 1], ['side', ['bend to the side', 'doblar de lado'], -180, 180, 1], ['at', ['where: base ↔ point', 'dónde: base ↔ punta'], 0, 1, 0.01], ['sharp', ['curve ↔ elbow', 'curva ↔ codo'], 0, 1, 0.01]]],
  },
  // is it a pair (two arms), and are there several of them (four legs, ten locks of hair)?
  poseOf(kit, pl, res) {
    try { const G = kit.frame ? kit.frame(res) : {}, r = Object.assign({}, res, { [pl.id]: Object.assign({}, res[pl.id], { m: undefined }) }), l = KIT.lists(kit, r, G).find(x => x.pl.id === pl.id)?.list || [], solid = l.filter(p => !p.cut); return { any: solid.length > 0, pair: KIT.pairOf(l), many: solid.filter(p => ['tube', 'capsule', 'cone'].includes(p.shape) || p.shape === 'stamp').length > 1 }; } catch (e) { return { any: true, pair: false, many: false }; }
  },
  /** What covers what: every piece can be brought to the front of the others, or sent behind them. */
  depthPanel(kit, pl, v, res, live, done, set, key) {
    const T = PX.tx, box = el('div', 'whrow sprdepth'), cur = v.m?.lay || 0; if (kit.onSkin || (!v.own && !v.made && !v.same && !pl.kinds.find(k => k.id === v.k)?.b)) return el('span');
    const put = (x) => { const n = MAKER.copy(v); n.m = n.m || { off: true }; if (x) n.m.lay = x; else { delete n.m.lay; if (Object.keys(n.m).every(k => k === 'off')) delete n.m; } return n; }, b = (label, k, fn, tip) => { const q = el('button', 'mini', label); q.dataset.key = `${key}#lay#${k}`; q.title = tip; q.onclick = fn; box.appendChild(q); }, far = Math.max(1, Math.ceil(Math.abs(cur) * 2) / 2);
    const s = SPR.slider('⇅ ' + T('behind ↔ in front', 'detrás ↔ delante'), -far, far, cur, 0.005, (x) => live(put(x)), (x) => done(put(x)), key + '#lay'); s.title = T('Which piece covers which. It does not move in the picture.', 'Qué pieza tapa a cuál. No se mueve en la imagen.'); box.appendChild(s);
    b('⤒ ' + T('in front of all', 'delante de todo'), 'top', () => set(put(KIT.layTo(kit, res, pl.id, 1))), T('it covers all the others', 'tapa a todas las demás')); b('⤓ ' + T('behind all', 'detrás de todo'), 'bottom', () => set(put(KIT.layTo(kit, res, pl.id, -1))), T('all the others cover it', 'todas las demás la tapan')); if (cur) b('↺', 'back', () => set(put(0)), T('as it was', 'como estaba')); return box;
  },
  posePanel(kit, pl, v, c, live, done, set, key) {
    const T = PX.tx, box = el('div', 'sprpose'), m = v.m, on = !!m && !m.off, w = SPR.poseOf(kit, pl, c.res); if (!w.any) return el('span');
    const top = el('div', 'whrow'), l = el('label', 'small sprposeon'); l.append(PX.check(on, key + '#pose', (x) => set(Object.assign({}, v, { m: Object.assign({}, m, { off: x ? undefined : true }) }))), ' ✥ ' + T('Move, turn and bend this piece', 'Mover, girar y doblar esta pieza')); top.appendChild(l); box.appendChild(top); if (!on) return box;
    const flag = (k, val, label, tip) => { const q = el('label', 'small'); if (tip) q.title = tip; q.append(PX.check(val, key + '#pose#' + k, (x) => { const n = MAKER.copy(v); if (k === 'other') { if (x) n.m.other = Object.assign({}, n.m.other || Object.fromEntries(Object.entries(n.m).filter(([a]) => a in KIT.POSE)), { off: undefined }); else n.m.other.off = true; } else n.m[k] = x; set(n); }), ' ' + label); top.appendChild(q); };
    const two = m.other && !m.other.off; if (w.many) flag('each', KIT.eachOf(pl, m), T('each one from its own base', 'cada una desde su base'), T('Off: they move as one block', 'Sin esto se mueven en bloque')); if (w.pair) flag('other', !!two, T('each side on its own', 'cada lado por su cuenta'));
    const b = el('button', 'mini', '↺'); b.dataset.key = key + '#pose#back'; b.title = T('as it was', 'como estaba'); b.onclick = () => { const n = MAKER.copy(v); n.m = n.m.lay ? { lay: n.m.lay } : {}; set(n); }; top.appendChild(b);
    let now = MAKER.copy(v); const side = (o, k0, title) => {
      if (title) box.appendChild(el('div', 'small sprposeside', title)); const g = el('div', 'sprposeg'); box.appendChild(g);
      for (const id in SPR.POSE_T) { const [t0, list] = SPR.POSE_T[id], s = el('div', 'sprposes'); s.appendChild(el('b', 'small', SPR.tx(t0))); g.appendChild(s);
        for (const [f, lab, lo, hi, st] of list) { const put = (x) => { now = MAKER.copy(now); const q = o === 'other' ? now.m.other : now.m; if (x === KIT.POSE[f]) delete q[f]; else q[f] = x; return now; }, cur = (o === 'other' ? m.other : m)[f] ?? KIT.POSE[f]; const r = SPR.slider(f === 'z' && w.pair ? T('closer ↔ apart', 'juntos ↔ separados') : SPR.tx(lab), lo, hi, cur, st, (x) => live(put(x)), (x) => done(put(x)), `${key}#pose#${k0}${f}`); const nm = r.firstChild; nm.title = nm.textContent + ' · ' + T('double click on this name: as it was', 'doble clic en este nombre: como estaba'); nm.classList.add('sprback'); nm.ondblclick = (e) => { e.preventDefault(); done(put(KIT.POSE[f])); }; s.appendChild(r); } }      // only the name puts it back: two quick clicks on the number or on its arrows must not
    };
    side('', '', two ? T('The side nearest to you', 'El lado más cercano') : ''); if (two) side('other', 'o#', T('The far side', 'El lado lejano')); return box;
  },

  // ------------------------------------------------------------ hair (or a beard) made with its own maker, on this creature
  guestTab: {},
  /** Everything of the guest by the dice; on a base it brings its colours too. */
  guestRoll(kit, k, c) { const s = KIT.rollGuest(k.guest, c); if (kit.scene) s.colour = KIT.rollColour(KIT.get(k.guest), c); return s; },
  guestPanel(kit, pl, k, v, c, live, done, set, key, wrap = (x) => x) {
    const T = PX.tx, gk = KIT.get(k.guest), sub = KIT.guestOf(k.guest, v), box = el('div', 'sprguest'), tab = gk.places.find(p => p.id === SPR.guestTab[k.guest]) || gk.places[0], put = (id, x) => Object.assign({}, v, { sub: Object.assign({}, sub, { [id]: x }) });
    const ctx = () => { const s = Object.assign({}, MAKER.s, { seed: MAKER.newSeed(), turn: {} }); return MAKER.ctx(s, 'guest'); }, btn = (label, k2, fn, cls, tip) => { const b = el('button', 'mini' + (cls || ''), label); b.dataset.key = `${key}#g#${k2}`; b.onclick = fn; if (tip) b.title = tip; return b; };
    const row = el('div', 'whrow'); row.append(el('b', 'small', gk.icon + ' ' + SPR.tx(gk.t)), btn('🎲 ' + T('all of it', 'entero'), 'roll', () => set(Object.assign({}, v, { sub: SPR.guestRoll(kit, k, ctx()) }))));
    const ready = [...(SLIB.mine?.templates || []).filter(x => x.kit === gk.id).map(x => ({ ...x, t: ['⭐ ' + x.name, '⭐ ' + x.name] })), ...(gk.id === 'person' ? Object.keys(SLIB.PEOPLE).map(n => ({ t: [0, 1].map(i => SLIB.cap(SLIB.PEOPLE[n][i])), res: SLIB.person(n) })) : SLIB.of(gk))]; row.appendChild(PX.sel([['', '📚 ' + T('a ready-made one…', 'uno ya hecho…')], ...ready.map((x, i) => [String(i), SPR.tx(x.t)])], '', key + '#g#ready', (i) => { if (i === '') return; const r = MAKER.copy(ready[+i].res), s = {}; for (const p of gk.places) if (r[p.id]) s[p.id] = r[p.id]; if (kit.scene) s.colour = r.colour; set(Object.assign({}, v, { sub: s })); })); if (gk.palettes?.length > 1 && kit.scene) row.appendChild(PX.sel([['', '🎨 ' + T('its own colours…', 'sus propios colores…')], ...gk.palettes.map((q, i) => [String(i), SPR.tx(q.t)])], '', key + '#g#pal', (i) => { if (i !== '') set(Object.assign({}, v, { p: Object.assign({}, v.p, { how: 'painted' }), sub: Object.assign({}, sub, { colour: SLIB.colour(gk, +i) }) })); })); box.appendChild(row);
    const tabs = el('div', 'whrow'); for (const p of gk.places) tabs.appendChild(btn(SPR.tx(p.t), 'tab#' + p.id, () => { SPR.guestTab[k.guest] = p.id; MAKER.draw(); }, p === tab ? ' active' : '')); tabs.appendChild(btn('🎲', 'rollone', () => set(put(tab.id, KIT.rollPlace(tab, ctx(), sub))), '', T('only this piece', 'solo esta pieza'))); box.appendChild(tabs);
    // any piece can be left out, and one alone can stay: a bust, a horn, the turret of a tank
    if (kit.scene) {
      const gone = (id) => !!sub[id]?.gone, only = gk.places.every(p => p.id === tab.id ? !gone(p.id) : gone(p.id)), all = (f) => { const s = Object.assign({}, sub); for (const p of gk.places) { s[p.id] = Object.assign({}, s[p.id]); if (f(p.id)) s[p.id].gone = 'x'; else delete s[p.id].gone; } set(Object.assign({}, v, { sub: s })); }, line = el('div', 'whrow');
      line.append(btn(gone(tab.id) ? '↩ ' + T('put this piece back', 'poner otra vez esta pieza') : '🗑 ' + T('without this piece', 'sin esta pieza'), 'gone', () => all(id => id === tab.id ? !gone(id) : gone(id))), btn(only ? '↩ ' + T('all of it again', 'otra vez entero') : '✂ ' + T('only this piece', 'solo esta pieza'), 'only', () => all(id => !only && id !== tab.id))); box.appendChild(line);
      for (const p of gk.places) if (gone(p.id)) tabs.querySelector(`[data-key="${CSS.escape(key)}#g#tab#${p.id}"]`)?.classList.add('sprgone');
    }
    const x = sub[tab.id], gk2 = tab.kinds.find(q => q.id === x?.k), grid = el('div', 'slkinds'); box.appendChild(grid);
    for (const q of tab.kinds) { if ((q.when && !q.when(sub)) || (q.old && x?.k !== q.id)) continue; const mine = x?.k === q.id, val = mine ? x : { k: q.id, p: SLIB.mid(q), ...(q.guest && kit.scene ? { sub: SLIB.guestFor(q.guest, x, tab, q) } : {}) }, res = Object.assign({}, c.res, { _docs: undefined, [pl.id]: wrap(put(tab.id, val)) }), d = el('div', 'slkind' + (mine ? ' sel' : '')), at = SLIB.sideFor(kit, pl), cv = DRAW.keep(`${kit.id}#${pl.id}#g#${tab.id}#${q.id}`, SPR.canvas(62 * (window.devicePixelRatio > 1.4 ? 2 : 1), 62)); d.dataset.key = `${key}#g#${tab.id}#is#${q.id}`; d.title = SPR.tx(q.t); d.style.background = SPR.ground; DRAW.put(cv, { kit, res, opt: c.opt || {}, i: at.i, view: tab.id === 'back' ? 'back' : at.view }, { ss: 1 }); d.append(cv, el('span', '', SPR.tx(q.t))); d.onclick = () => set(MAKER.copy(put(tab.id, val))); grid.appendChild(d); }
    if (gk2?.guest && kit.scene) box.appendChild(SPR.guestPanel(kit, pl, gk2, x, c, (n) => live(put(tab.id, n)), (n) => done(put(tab.id, n)), (n) => set(put(tab.id, n)), `${key}#g#${tab.id}`, (n) => wrap(put(tab.id, n))));
    if (gk2) { const g = SPR.sliders(gk2, x, (n) => live(put(tab.id, n)), (n) => done(put(tab.id, n)), `${key}#g#${tab.id}`); if (g.children.length) box.appendChild(g); box.appendChild(SPR.depthPanel(gk, tab, x, sub, (n) => live(put(tab.id, n)), (n) => done(put(tab.id, n)), (n) => set(put(tab.id, n)), `${key}#g#${tab.id}`)); } return box;
  },
  /** The sliders and lists of one kind of piece. */
  sliders(k, v, live, done, key) {
    const g = el('div', 'sprsls'); let now = MAKER.copy(v); const put = (f, x) => { now = MAKER.copy(now); now.p = now.p || {}; now.p[f] = x; return now; };
    for (const f in k?.s || {}) { const s = k.s[f], l = el('label', 'sprsl sprchoice'); l.append(el('span', '', SPR.tx(s.t)), PX.sel(s.v.map(q => [q[0], SPR.tx([q[1], q[2]])]), v.p?.[f] ?? s.v[0][0], `${key}#${f}`, (x) => done(put(f, x)))); g.appendChild(l); }
    for (const f in k?.p || {}) { const [lo, hi, st] = SPR.limits(k.p[f]); g.appendChild(SPR.slider(SPR.tx([k.p[f][2], k.p[f][3]]), lo, hi, v.p?.[f] ?? k.p[f][6] ?? (k.p[f][0] + k.p[f][1]) / 2, st, (x) => live(put(f, x)), (x) => done(put(f, x)), `${key}#${f}`)); }
    return g;
  },

  // ------------------------------------------------------------ a piece made by hand, in 3D
  /** Opens the shape editor for one piece: the rest of the drawing is there, faded. empty = start from nothing. */
  async makePiece(kit, pl, v, c, set, empty) {
    // the piece is edited where it starts, without the turns and bends of its panel: those are put on it afterwards
    const res = MAKER.copy(c.res); delete res._docs; for (const k in res) if (res[k]?.m) delete res[k].m; if (empty) { delete res[pl.id].made; if (!res[pl.id].made && pl.kinds.some(k => k.id === 'none')) res[pl.id] = { k: 'none', p: {} }; }
    await SPR.loadAll(res); const ds = KIT.docsOf(kit), docs = KIT.docs(kit, res, SPR.set(kit, c.opt || {})); let i = docs.findIndex(d => d.parts.some(p => p.place === pl.id)); if (i < 0) i = 0; const doc = docs[i], r2 = ds.length > 1 ? kit.variant(res, i) : res;
    if (empty) doc.parts = doc.parts.filter(p => p.place !== pl.id);
    const G = kit.frame ? kit.frame(r2) : {}, usual = KIT.lists(kit, Object.assign({}, r2, { [pl.id]: Object.assign({}, v, { made: undefined, m: undefined }) }), G), list = usual.find(l => l.pl.id === pl.id)?.list || [], from = KIT.rootOf(kit, pl, G, r2, list, usual.find(l => l.pl.id === KIT.parentOf(kit, r2, pl.id))?.list), mine = new Set(doc.parts.filter(p => p.place === pl.id).map(p => p.id));
    for (const p of doc.parts) if (mine.has(p.id)) { p.body = String(p.body ?? p.id).replace(new RegExp('^' + pl.id + '_'), pl.id + '_'); } else p.lock = true;
    return SHED.open({ title: SPR.tx(kit.t) + ': ' + SPR.tx(pl.t), kit, docs: [doc], only: pl.id, at: from, colours: Object.fromEntries(Object.entries(kit.colours).map(([k, t0]) => [k, [res.colour?.c?.[k] || res.colour?.c?.[kit.alias?.[k]] || '#9a9a9a', t0]])), under: kit.under ? (_, view) => kit.under(ds[i].id, view, res) : null,
      done: ([d]) => { const made = d.parts.filter(p => !p.lock && !p.ghost).map(p => { const q = MAKER.copy(p); q.body = String(q.body ?? q.id).replace(new RegExp('^' + pl.id + '_'), ''); delete q.inkP; delete q.place; delete q.fuse; return q; }); set(Object.assign({}, MAKER.copy(v), made.length ? { made, from: from || undefined, room: KIT.room(list) || undefined, was: empty ? undefined : list.map(KIT.geo), own: undefined } : { made: undefined, from: undefined, room: undefined, was: undefined })); } });
  },
});
