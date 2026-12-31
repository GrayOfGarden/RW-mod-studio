// THE SPRITE MAKER: every skeleton of the kit (spritekit*.js) becomes a recipe of the Maker (maker.js): a line per piece, the
// dice, lock, 12 at once, mix two, theme and strangeness. Every slider of every piece can be changed by hand; then the shape
// editor (shapeedit.js) moves each single shape. It saves the PNGs in Textures and the shapes in Art\shapes, to open them again.
//   SPR.choose()            the window with all kinds of sprite
//   SPR.forCard(kit)        makes the picture of the card that is open
//   SPR.quick(kit, o)       a picture without a window, for the other makers: { base, theme, strange, seed, tweak(res) } -> { tex, cls, set }
'use strict';

const SPR = {
  tx: (a) => Builder.tx(a),
  size: (kit, res) => typeof kit.size === 'function' ? kit.size(res) : kit.size,
  GROUND: [['#6c8064', ['grass', 'hierba']], ['#8a7458', ['soil', 'tierra']], ['#d5dade', ['snow', 'nieve']], ['#8d8b86', ['stone floor', 'suelo de piedra']], ['#2c2d31', ['dark', 'oscuro']]],
  ground: '#6c8064',
  LOOK_T: { '': ['as the game does it', 'como lo hace el juego'], game: ['black outline', 'contorno negro'], none: ['no outline', 'sin contorno'], sketch: ['pencil sketch', 'boceto a lápiz'], pixel: ['pixel art', 'pixel art'], painted: ['painted', 'pintado'], comic: ['thick comic line', 'cómic de línea gruesa'] },
  PAT_T: { none: ['plain', 'liso'], belly: ['lighter below', 'más claro abajo'], spots: ['spots', 'manchas'], stripes: ['stripes', 'rayas'], rust: ['rust', 'óxido'], grain: ['wood grain', 'vetas de madera'], weave: ['cloth', 'tela'], scales: ['scales', 'escamas'], camo: ['camouflage', 'camuflaje'], bricks: ['bricks', 'ladrillos'], wear: ['worn edges', 'bordes gastados'], glow: ['glow', 'brillo'], veins: ['veins', 'venas'], speckle: ['speckles', 'motas'] },
  // which skeletons fit a card, the first one is the usual one
  FOR: { rangedWeapon: ['gun'], meleeWeapon: ['melee'], item: ['material', 'food', 'gadget', 'icon'], food: ['food', 'material', 'plant'], drug: ['gadget', 'food', 'material'], medicine: ['gadget', 'material'], plant: ['plant', 'tree'], animal: ['animal', 'insect', 'mech'], building: ['building', 'joined', 'statue', 'wallart', 'machine', 'turret', 'nest', 'rock', 'tree'], projectile: ['projectile'], apparel: ['clothes', 'hat', 'vehicle'], hair: ['hair'], beard: ['beard'], ability: ['icon'], tattoo: ['tattoo', 'tattooface'], gene: ['icon', 'bodypart', 'headpart', 'tattoo', 'tattooface'], hediff: ['icon', 'bodypart', 'headpart', 'tattoo', 'tattooface'], xenotype: ['icon'] },
  fits: (kind) => (SPR.FOR[kind] || []).filter(k => KIT.get(k)),

  // ------------------------------------------------------------ the pictures of a result
  set: (kit, opt) => ({ look: opt.look || undefined, line: kit.line ?? 1, ink: SPR.inkOf(opt), shade: opt.shade === undefined ? 1 : +opt.shade, tint: !!opt.tint || !!kit.tint, ...(kit.ownColours && Array.isArray(opt.own) ? { own: opt.own } : {}), ...(opt.tone && Object.keys(opt.tone).length ? { tone: opt.tone } : {}) }),
  // things on the hair that keep their own colour: opt.own = [one, two]
  owns: (kit, opt) => (!!kit.ownColours && Array.isArray(opt.own)) || ((!!opt.tint || !!kit.tint) && Object.values(opt.tone || {}).some(t => t?.h && !t.g)),
  // the outlines that were chosen: the thickness of all of them is an option of its own (old codes have it)
  inkW: (opt) => opt.line === undefined || opt.line === '' ? 1 : +opt.line,
  inkOf: (opt) => { const w = SPR.inkW(opt); return w === 1 ? opt.ink : Object.assign({}, opt.ink, { '*': Object.assign({ w }, opt.ink?.['*']) }); },
  lookOf: (kit, opt) => opt.look || kit.look || 'game',
  /** All the pictures of a result: [{ i, view, label, doc }] (three sides, or three amounts, or grown and young...). */
  pics(kit, res, opt = {}) {
    const st = SPR.set(kit, opt), dress = (d) => Object.assign({}, d, { look: opt.look || kit.look || 'game', line: d.lineOwn ?? st.line, shade: d.shadeOwn ?? st.shade, tint: st.tint }), inked = (d) => { const n = dress(d); n.parts = n.parts.map(p => ({ ...p })); if (kit.ownColours) KIT.own(n, st.own); if (st.tone || n.parts.some(p => p.tone)) KIT.tone(n, st.tone || {}, kit); return KIT.inks(n, st.ink); };
    const ds = KIT.docsOf(kit), docs = res._docs ? res._docs.map(inked) : KIT.docs(kit, res, st), T = kit.viewT || { side: ['side', 'lado'], front: ['front', 'frente'], back: ['back', 'espalda'] };
    return ds.flatMap((d, i) => d.views.map(view => ({ i, id: d.id, view, label: !d.t ? T[view] : d.views.length > 1 ? [d.t[0] + ' · ' + T[view][0], d.t[1] + ' · ' + T[view][1]] : d.t, doc: docs[i], under: kit.under ? kit.under(d.id, view, res) : null, clip: kit.clip })));
  },
  // what is under it in the game (the head under the hair, the body under the coat): only to look at, never saved
  unders: new Map(),
  // path@0.6@0.1 = smaller (0.6) and higher (0.1); ^ before it = drawn over the picture, not under it
  under(name) {
    if (SPR.unders.has(name)) return SPR.unders.get(name); const [path, z, up] = name.replace(/^\^/, '').split('@');
    if (z) { const small = Promise.resolve(SPR.under(path)).then(im => { if (!im) return null; const c = document.createElement('canvas'), n = 256; c.width = c.height = n; c.getContext('2d').drawImage(im, n * (0.5 - z / 2), n * (0.5 - z / 2 - (+up || 0)), n * z, n * z); return c; }); SPR.unders.set(name, small); small.then(c => SPR.unders.set(name, c)); return small; }
    const p = (async () => { const r = await api.brain('gameTexture', { path, max: 256 }).catch(() => null); if (!r) return null; const im = new Image(); im.src = 'data:image/png;base64,' + r.png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#e3b48f'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return c; })();
    SPR.unders.set(path, p); p.then(c => SPR.unders.set(path, c)); return p;
  },
  /** Which pictures a result has, without drawing them. */
  spots: (kit, res) => { const ds = KIT.docsOf(kit), T = kit.viewT || { side: ['side', 'lado'], front: ['front', 'frente'], back: ['back', 'espalda'] }; return ds.flatMap((d, i) => d.views.map(view => ({ i, id: d.id, view, label: !d.t ? T[view] : d.views.length > 1 ? [d.t[0] + ' · ' + T[view][0], d.t[1] + ' · ' + T[view][1]] : d.t, under: kit.under ? kit.under(d.id, view, res) : null, clip: kit.clip }))); },
  /** A picture on a canvas with what is under it. */
  show(c, p, o) {
    const x = c.getContext('2d'); if (!p.under?.length) return SPR.paint(c, p.doc, p.view, o);
    const tmp = SPR.canvas(c.width); SPR.paint(tmp, p.doc, p.view, o); const wait = []; x.clearRect(0, 0, c.width, c.height);
    const lay = (top) => { for (const u of p.under) { if ((u[0] === '^') !== top) continue; const im = SPR.under(u); if (im instanceof Promise) wait.push(im); else if (im) x.drawImage(im, 0, 0, c.width, c.height); } };
    lay(false); if (p.clip) { const u = SPR.under(p.under[0]); SPR.onSkin(x, tmp, u instanceof Promise ? null : u); } else x.drawImage(tmp, 0, 0); lay(true); if (wait.length) Promise.all(wait).then(() => { if (c.isConnected) SPR.show(c, p, o); }); return c;
  },
  // a tattoo: the game cuts it to the shape of the body and mixes it with the colour of the skin
  onSkin(x, pic, skin) { const n = x.canvas.width, t = SPR.canvas(n), y = t.getContext('2d'); y.drawImage(pic, 0, 0, n, n); if (skin) for (const [how, im] of [['multiply', skin], ['destination-in', skin], ['destination-in', pic]]) { y.globalCompositeOperation = how; y.drawImage(im, 0, 0, n, n); } x.save(); x.globalAlpha = 0.85; x.drawImage(t, 0, 0); x.restore(); },
  canvas(size, show) { const c = el('canvas', 'sprcv'); c.width = c.height = size; if (show) { c.style.width = c.style.height = show + 'px'; } return c; },
  paint(c, doc, view, o = {}) { const im = SH.render(doc, view, c.width, Object.assign({ base: Math.min(256, doc.size || 128) }, o)); c.getContext('2d').putImageData(new ImageData(im.data, im.w, im.h), 0, 0); return c; },
  // pictures are drawn one after the other, so the window never waits for them
  queue: [], working: false,
  later(c, fn) { SPR.queue.push([c, fn]); if (!SPR.working) { SPR.working = true; setTimeout(SPR.next, 0); } },
  next() { const t0 = performance.now(); while (SPR.queue.length && performance.now() - t0 < 24) { const [c, fn] = SPR.queue.shift(); if (c.isConnected) try { fn(c); } catch (e) { console.error(e); } } if (SPR.queue.length) setTimeout(SPR.next, 0); else SPR.working = false; },
  idle: async () => { while (SPR.working || SPR.queue.length || !DRAW.idle()) await new Promise(r => setTimeout(r, 20)); },

  // ------------------------------------------------------------ your own drawings as pieces
  // src = a path inside the project ("Art/parts/x.png", "Textures/...")
  async loadPic(src) {
    if (!src || SH.pics.has(src)) return SH.pics.get(src);
    if (src.startsWith('mix:')) { await MIX.load(src.slice(4).split('/')[0]); return MIX.pic(src); }   // a piece of the picture mixer
    try {
      const img = new Image(); await new Promise(async (ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/png;base64,' + await api.readBase64(S.project + '\\' + src.replace(/\//g, '\\')); });
      const k = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); SH.pics.set(src, { w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data });
    } catch (e) { return null; }
    return SH.pics.get(src);
  },
  async loadAll(res) { const need = new Set(); for (const k in res) if (res[k]?.own) need.add(res[k].own); for (const d of res._docs || []) for (const p of d.parts) if (p.src) need.add(p.src); for (const s of need) await SPR.loadPic(s); },
  /** Asks for a drawing: one of the project (Art\parts, Textures) or a PNG of the PC (copied to Art\parts). */
  async pickDrawing() {
    const parts = (await api.list(S.project + '\\Art\\parts', '.png').catch(() => [])) || [], tex = (await api.list(S.project + '\\Textures', '.png').catch(() => [])) || [];
    const rel = (p) => p.slice(S.project.length + 1).replace(/\\/g, '/'), box = el('div'); let chosen = null;
    box.appendChild(el('div', 'small dim', PX.tx('A PNG with a transparent background. It becomes one more piece: move it, turn it, make it bigger.', 'Un PNG con el fondo transparente. Será una pieza más: muévelo, gíralo, hazlo más grande.')));
    const g = el('div', 'sprown'); box.appendChild(g);
    for (const p of [...parts, ...tex].slice(0, 160)) { const d = el('div', 'sprownit'), im = el('img'); d.title = rel(p); d.dataset.src = rel(p); api.readBase64(p).then(b => { im.src = 'data:image/png;base64,' + b; }); d.appendChild(im); d.onclick = () => { chosen = rel(p); g.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); }; g.appendChild(d); }
    if (!g.children.length) g.appendChild(el('div', 'small dim', PX.tx('Nothing drawn in this mod yet.', 'Todavía no hay nada dibujado en este mod.')));
    const r = await Builder.modal(PX.tx('My own drawing', 'Mi propio dibujo'), box, [[PX.tx('Use this one', 'Usar este'), () => chosen, 'primary'], [PX.tx('A file of this PC…', 'Un archivo de este PC…'), '@file'], [t('bld.cancel'), null]]);
    if (r === '@file') { const f = await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png'] }] }); return f ? SPR.addDrawing(f) : null; }
    if (r) await SPR.loadPic(r);
    return r || null;
  },
  async addDrawing(file) { const src = 'Art/parts/' + file.split(/[\\/]/).pop().replace(/[^\w.-]+/g, '_'); await api.writeBase64(S.project + '\\' + src.replace(/\//g, '\\'), await api.readBase64(file)); SH.pics.delete(src); await SPR.loadPic(src); return src; },

  // ------------------------------------------------------------ a slider with its number
  slider(label, lo, hi, val, step, live, done, key) {
    const w = el('label', 'sprsl'), r = el('input'), n = el('input'); r.type = 'range'; n.type = 'number'; n.step = 'any';
    const neat = (x) => Math.round(x * 1000) / 1000; r.min = lo; r.max = hi; r.step = step; r.value = val; n.value = neat(val); r.dataset.key = key; n.dataset.key = key + '#n';
    r.oninput = () => { n.value = neat(+r.value); live(+r.value); }; r.onchange = () => done(+r.value);
    n.onchange = () => { if (n.value !== '' && !isNaN(+n.value)) { r.value = n.value; done(+n.value); } };
    const s = el('span', '', label); s.title = label; w.append(s, r, n); return w;
  },
  // the limits of a slider: a good bit further than what the dice uses
  limits([lo, hi, , , a, b]) { if (b !== undefined) return [a, b, Number.isInteger(lo) && Number.isInteger(hi) && b - a >= 2 ? 1 : Math.round((b - a) / 100 * 1e5) / 1e5]; const d = Math.max(hi - lo, Math.abs(hi) * 0.2, 1e-3), int = Number.isInteger(lo) && Number.isInteger(hi) && Math.abs(hi) >= 1; return int ? [lo >= 0 ? Math.max(0, Math.floor(lo - d)) : Math.floor(lo - d), Math.ceil(hi + d * 1.5), 1] : [lo >= 0 ? Math.max(0, lo - d * 1.2) : lo - d * 1.2, hi + d * 1.8, d / 60].map(x => Math.round(x * 1e5) / 1e5); },

  // ------------------------------------------------------------ the recipe of a skeleton
  recipe(kit) {
    const order = kit.order ? kit.order.map(id => kit.places.find(p => p.id === id)).filter(Boolean) : kit.places, name = (pl, k) => pl.kinds.find(x => x.id === k);
    const lineOf = (pl) => ({
      id: pl.id, t: pl.t, when: pl.when ? (s) => !!s.res[pl.id]?.gone || pl.when(KIT.seenBy(s.res, pl.id)) : undefined,
      keep: !!pl.of, gone: (s) => !!s.res[pl.id]?.gone, tools: KIT.canAdd(kit) ? (s, mk) => SPR.pieceTools(kit, pl, s, mk) : undefined,
      // a piece that was taken away stays away; an added one keeps its place
      roll: (c) => { const w = c.res[pl.id], n = KIT.rollPlace(pl, c, c.res); if (w?.gone) n.gone = w.gone; if (pl.of && w) for (const f of ['m', 'on']) if (w[f]) n[f] = w[f]; return n; },
      show: (v0, c) => { const v = KIT.valueOf(c?.res, pl.id) || v0; if (v?.gone) return el('span', 'small dim', PX.tx('deleted', 'borrada')); const k = v && name(pl, v.k); if (!k) return '—'; if (v.own) return '🖌 ' + v.own.split('/').pop(); const d = el('span'); d.append(el('b', '', v.made ? '🧊 ' + PX.tx('made by hand', 'hecho a mano') : SPR.tx(k.t))); if (KIT.posed(v.m)) { const x = el('span', 'sprposed', ' ✥'); x.title = PX.tx('moved, turned or bent', 'movida, girada o doblada'); d.appendChild(x); } if (v.m?.lay) { const x = el('span', 'sprposed', v.m.lay > 0 ? ' ⤒' : ' ⤓'); x.title = v.m.lay > 0 ? PX.tx('brought to the front', 'puesta delante') : PX.tx('sent behind', 'puesta detrás'); d.appendChild(x); } if (v.same) { const x = el('span', 'sprposed', ' 🔗'); x.title = PX.tx('the same as the original', 'igual que el original'); d.appendChild(x); } if (v.made) return d; const ps = Object.entries(k.p || {}); if (ps.length) d.appendChild(el('span', 'small dim', '  ' + ps.map(([key, r]) => `${SPR.tx([r[2], r[3]])} ${kit.scene && r[4] !== undefined && Math.abs(r[5]) <= 2 ? Math.round((v.p?.[key] ?? r[6] ?? r[0]) * 100) + '%' : Number.isInteger(r[0]) && Number.isInteger(r[1]) && Math.abs(r[1]) >= 1 ? v.p?.[key] ?? '' : Math.round(((v.p?.[key] ?? r[0]) - r[0]) / (r[1] - r[0] || 1) * 100) + '%'}`).join(' · '))); return d; },
      edit: (v, c, set) => SPR.editPlace(kit, pl, v || { k: pl.kinds[0].id, p: {} }, c, (n) => set(v?.on && n && !n.on ? Object.assign(n, { on: v.on }) : n)),
    });
    const lines = order.map(lineOf);
    lines.push({ id: 'colour', t: ['Colours', 'Colores'], roll: (c) => KIT.rollColour(kit, c), show: (v) => { const d = el('span'); for (const k in kit.colours) { const s = el('span', 'sprsw'); s.style.background = v.c[k] || '#999'; s.title = SPR.tx(kit.colours[k]); d.appendChild(s); } d.append(' ' + (v.name ? SPR.tx(v.name) : PX.tx('your own', 'tuyos'))); if (v.pat && v.pat !== 'none') d.appendChild(el('span', 'small dim', ' · ' + SPR.tx(SPR.PAT_T[v.pat] || [v.pat, v.pat]))); return d; }, edit: (v, c, set) => SPR.editColour(kit, v, c, set) });
    return {
      id: 'spr_' + kit.id, icon: kit.icon, group: 'sprite', kit, t: kit.t, d: ['', ''], lines,
      linesFor: (st) => KIT.extras(kit, st.res).length ? [...KIT.placesOf(kit, st.res, order).map(pl => pl.of ? lineOf(pl) : lines.find(l => l.id === pl.id)), lines[lines.length - 1]] : lines,
      adder: KIT.canAdd(kit) ? (s) => { const a = SPR.adder(kit, s); if (!kit.scene) return a; const w = el('div'); w.append(SPR.figureAdder(kit), a); return w; } : undefined,
      // a child has the added pieces of one of its parents, all of them
      mixMore: (child, a, b, c) => { const from = c.chance(0.5) ? a : b; for (const k of KIT.extras(kit, child.res)) delete child.res[k]; for (const k of KIT.extras(kit, from)) child.res[k] = MAKER.copy(from[k]); },
      options: [
        ...(kit.ask || []),
        // a drawing on the skin is flat and has no outline: these say nothing there
        ...(kit.onSkin ? [] : [{ id: 'look', t: ['Look', 'Estilo'], def: '', values: Object.entries(SPR.LOOK_T) }]),
        { id: 'big', t: ['Size', 'Tamaño'], def: '1', values: [['1', ['like the game', 'como el juego']], ['2', ['×2', '×2']], ['4', ['×4', '×4']]] },
        ...(kit.onSkin ? [] : [{ id: 'shade', t: ['Shadow', 'Sombra'], def: '1', values: [['0', ['flat', 'plano']], ['0.6', ['soft', 'suave']], ['1', ['normal', 'normal']], ['1.6', ['strong', 'fuerte']]] },
        { id: 'line', def: '1', view: (s) => SPR.inkAll(kit, s) }]),
        { id: 'ink', def: undefined, view: () => null },
        ...(SPR.GAMEPART.includes(kit.id) && !kit.tint ? [{ id: 'game', t: ['The game colours only', 'El juego colorea solo'], def: '', values: [['', ['nothing', 'nada']], ...Object.entries(kit.colours).map(([k, v]) => [k, v])] }] : []),
        ...(kit.mix || kit.onSkin ? [] : [{ id: 'pose', t: ['the dice may also move and bend the pieces', 'los dados también pueden mover y doblar las piezas'], def: false }]),
        ...(kit.ownColours ? [{ id: 'own', def: '', view: (s) => SPR.ownPanel(kit, s) }] : []),
        ...(kit.mix ? [] : [{ id: 'tone', def: undefined, view: (s) => SPR.tonePanel(kit, s) }]),
        { id: 'film', def: undefined, view: (s) => FILM.panel(kit, s) },      // moving pictures (spritefilm.js)
        ...(kit.onSkin ? [] : [{ id: 'tint', t: ['in greys: the game gives it its colour (material, hair, skin)', 'en grises: el juego le da su color (material, pelo, piel)'], def: !!kit.tint }]),
      ],
      prepare: async () => { },
      after: (st) => { delete st.res._docs; KIT.settle(kit, st); },
      title: (res) => { const pl = kit.places[0], k = name(pl, res[pl.id]?.k); return `${SPR.tx(kit.t)}${k ? ': ' + SPR.tx(k.t) : ''}`; },
      card: (res, st) => SPR.card(kit, res, st),
      head: (res, st) => SPR.head(kit, res, st),
      mix: (id, a, b, c) => { if (id === 'colour' || !a || !b || a.k !== b.k || a.own || b.own) return undefined; const o = { k: a.k, p: {} }; for (const k in a.p) { const q = c.rnd(), x = a.p[k] + ((b.p[k] ?? a.p[k]) - a.p[k]) * q; o.p[k] = Number.isInteger(a.p[k]) && Number.isInteger(b.p[k]) ? Math.round(x) : Math.round(x * 1000) / 1000; if (typeof a.p[k] === 'string') o.p[k] = q < 0.5 ? a.p[k] : b.p[k]; } const w = c.rnd() < 0.5 ? a : b, z = w === a ? b : a; for (const f of ['m', 'made', 'from', 'room', 'was', 'sub', 'gone']) if (w[f] || (f === 'sub' && z[f])) o[f] = MAKER.copy(w[f] || z[f]); return o; },
      make: (res, st) => SPR.make(kit, res, st),
      finish: (made, st) => SPR.finish(made, st),
    };
  },
  // ------------------------------------------------------------ the outlines: of everything, and of each piece
  colorIn(label, val, key, live, done) { const l = el('label', 'sprcol'), i = el('input'); i.type = 'color'; i.value = SH.hex(SH.rgb(val)); i.dataset.key = key; i.oninput = () => live(i.value); i.onchange = () => done(i.value); l.append(i, ' ' + label); return l; },
  // changes what is said of a piece ('*' = of all): an empty answer is taken out again
  inkSet(opt, id, key, val) { const all = MAKER.copy(opt.ink || {}), o = all[id] || {}; if (val === undefined || val === '') delete o[key]; else o[key] = val; if (Object.keys(o).length) all[id] = o; else delete all[id]; if (Object.keys(all).length) opt.ink = all; else delete opt.ink; },
  ownPanel(kit, s) {
    const o = s.opt, w = el('span', 'sprink'), T = PX.tx, on = Array.isArray(o.own), l = el('label', 'small'), pick = (i) => kit.vivid[(MAKER.hash('own' + s.seed) + i * 3) % kit.vivid.length];
    l.append(PX.check(on, 'spr#own', (x) => { MAKER.remember(); o.own = x ? [pick(0), pick(1)] : ''; MAKER.draw(); }), ' 🎀 ' + T('what is on it (ties, clips, crowns...) keeps its own colour', 'lo que lleva encima (gomas, horquillas, coronas...) guarda su color')); l.title = T('Without this, everything takes the colour of the hair of each pawn', 'Sin esto, todo toma el color del pelo de cada personaje'); w.appendChild(l);
    if (on) for (const [i, a] of [[0, ['ties and first thing', 'gomas y primera cosa']], [1, ['the other thing', 'la otra cosa']]]) w.appendChild(SPR.colorIn(SPR.tx(a), o.own[i] || o.own[0], 'spr#own#' + i, (v) => { o.own = [...o.own]; o.own[i] = v; SPR.live(); }, (v) => { o.own = [...o.own]; o.own[i] = v; MAKER.draw(); }));
    return w;
  },
  inkAll(kit, s) {
    const o = s.opt, w = el('span', 'sprink'), a = o.ink?.['*'] || {}, T = PX.tx, put = (k, v, live) => { SPR.inkSet(o, '*', k, v); if (live) SPR.live(); else MAKER.draw(); };
    const none = SPR.lookOf(kit, o) === 'none', on = el('label', 'small'); on.append(PX.check(!none, 'spr#ink', (x) => { o.look = x ? (kit.look === 'none' ? 'game' : '') : kit.look === 'none' ? '' : 'none'; MAKER.draw(); }), ' ✒ ' + T('Outline', 'Contorno')); w.appendChild(on); if (none) return w;
    w.append(SPR.slider(T('thickness', 'grosor'), 0, 4, SPR.inkW(o), 0.05, (x) => { o.line = x; SPR.live(); }, (x) => { o.line = x; MAKER.draw(); }, 'spr#ink#w'),
      SPR.colorIn(T('its colour', 'su color'), a.c || '#121212', 'spr#ink#c', (x) => put('c', x, true), (x) => put('c', x)));
    if (a.c) { const b = el('button', 'mini', '↺'); b.dataset.key = 'spr#ink#noc'; b.title = T('the usual colour', 'el color de siempre'); b.onclick = () => put('c', ''); w.appendChild(b); }
    if (kit.mix || Object.values(s.res).some(x => x?.own)) { const l = el('label', 'small'); l.append(PX.check(!!a.on, 'spr#ink#on', (on) => put('on', on || undefined)), ' ' + T('around my own drawings too', 'también alrededor de mis dibujos')); w.appendChild(l); }
    w.append(el('span', 'small', T('between the pieces', 'entre las piezas')), PX.sel([['', T('the usual', 'lo normal')], ['1', T('always', 'siempre')], ['0', T('never (all melted into one)', 'nunca (todo fundido en uno)')]], a.in === undefined ? '' : String(a.in), 'spr#ink#in', (v) => put('in', v === '' ? undefined : +v)));
    if (Object.keys(o.ink || {}).some(k => k !== '*')) { const b = el('button', 'mini', T('the same for every piece', 'igual para todas las piezas')); b.dataset.key = 'spr#ink#same'; b.title = T('forgets what you chose for single pieces', 'olvida lo que elegiste para cada pieza'); b.onclick = () => { const q = o.ink['*']; if (q) o.ink = { '*': q }; else delete o.ink; MAKER.draw(); }; w.appendChild(b); }
    return w;
  },
  inkPlace(kit, pl, v, c) {
    const o = c.opt, T = PX.tx, mine = o.ink?.[pl.id] || {}, all = o.ink?.['*'] || {}, w = el('div', 'sprink'), key = 'spr#' + pl.id + '#ink', put = (k, x, live) => { SPR.inkSet(o, pl.id, k, x); if (live) SPR.live(); else MAKER.draw(); };
    if (SPR.lookOf(kit, o) === 'none') return el('span');
    // one of your own drawings has no line, unless you ask for it
    if (v.own || kit.mix) { const on = !!(mine.on ?? all.on), l = el('label', 'small'); l.append(PX.check(on, key + '#on', (x) => put('on', x === !!all.on ? undefined : x)), ' ' + T('an outline around my drawing', 'un contorno alrededor de mi dibujo')); if (!on) { w.append(el('b', 'small', '✒ ' + T('Outline', 'Contorno')), l); return w; } w.appendChild(l); }
    const usual = all.in ?? (KIT.fused(kit, pl, v, c.res) ? 0 : 1), l = el('label', 'small'); l.title = T('Off: it looks melted into the piece behind it', 'Sin ella parece fundida con la pieza de detrás'); l.append(PX.check((mine.in ?? usual) > 0, key + '#in', (on) => put('in', (on ? 1 : 0) === usual ? undefined : on ? 1 : 0)), ' ' + T('line where it lies over the others', 'línea donde tapa a las demás'));
    w.append(el('b', 'small', '✒ ' + T('Outline', 'Contorno')), l, SPR.slider(T('thickness', 'grosor'), 0, 4, mine.w ?? SPR.inkW(o), 0.05, (x) => put('w', x, true), (x) => put('w', x === SPR.inkW(o) ? undefined : x), key + '#w'), SPR.colorIn(T('its colour', 'su color'), mine.c || all.c || '#121212', key + '#c', (x) => put('c', x, true), (x) => put('c', x)));
    if (Object.keys(mine).length) { const b = el('button', 'mini', '↺'); b.dataset.key = key + '#back'; b.title = T('like the rest', 'como las demás'); b.onclick = () => { delete o.ink[pl.id]; if (!Object.keys(o.ink).length) delete o.ink; MAKER.draw(); }; w.appendChild(b); }
    return w;
  },
  editPlace(kit, pl, v, c, set) {
    const old = MAKER.copy(v), box = el('div', 'spred'), live = (n) => { c.res[pl.id] = n; SPR.live(); }, done = (n) => { c.res[pl.id] = old; set(n); }, key = 'spr#' + pl.id;
    if (pl.of && pl.of !== 'free') { box.appendChild(SPR.samePanel(kit, pl, v, c, set, key)); if (v.same) { const w = KIT.valueOf(c.res, pl.id); if (w.own) { const g = el('div', 'sprsls'); box.appendChild(g); for (const [f, l] of [['dx', ['left / right', 'izquierda / derecha']], ['dy', ['up / down', 'arriba / abajo']]]) g.appendChild(SPR.slider(SPR.tx(l), -0.5, 0.5, v[f] ?? 0, 0.005, (x) => live(Object.assign({}, old, { [f]: x })), (x) => done(Object.assign({}, old, { [f]: x })), `${key}#${f}`)); } else if (!kit.onSkin) box.appendChild(SPR.posePanel(kit, pl, v, c, live, done, set, key)); box.appendChild(SPR.depthPanel(kit, pl, v, c.res, live, done, set, key)); if (!w.own) box.appendChild(SPR.tonePanel(kit, { opt: c.opt, res: c.res }, pl.id)); if (!kit.onSkin) box.appendChild(SPR.inkPlace(kit, pl, w, c)); return box; } }
    const row = el('div', 'whrow'); box.appendChild(row);
    row.appendChild(PX.sel(pl.kinds.filter(k => !k.when || k.when(c.res)).map(k => [k.id, SPR.tx(k.t)]), v.k, key, (k) => { const kd = pl.kinds.find(x => x.id === k); set({ k, p: KIT.params(kd, c), ...(v.m ? { m: v.m } : {}), ...(kd.guest ? { sub: kd.id === 'made' && v.sub || SPR.guestRoll(kit, kd, c) } : {}) }); }));
    const own = el('button', 'mini' + (v.own ? ' active' : ''), '🖌 ' + PX.tx('my own drawing…', 'mi propio dibujo…')); own.dataset.key = key + '#own'; own.onclick = async () => { const src = await SPR.pickDrawing(); if (src) set(Object.assign({}, old, { own: src })); }; if (!kit.onSkin) row.appendChild(own);
    const k0 = pl.kinds.find(x => x.id === v.k), b3 = el('button', 'mini' + (v.made ? ' active' : ''), '🧊 ' + (v.made ? PX.tx('Go on making it in 3D…', 'Seguir haciéndola en 3D…') : PX.tx('Make it in 3D…', 'Hacerla en 3D…'))); b3.dataset.key = key + '#made'; b3.title = PX.tx('add shapes, deform them, fuse them, mirror them: the whole piece by hand', 'añadir formas, deformarlas, fundirlas, reflejarlas: la pieza entera a mano'); b3.onclick = () => SPR.makePiece(kit, pl, v, c, set); if (!v.own && !kit.mix && !kit.onSkin) row.appendChild(b3);
    if (!v.own && !kit.mix && !kit.onSkin && (v.made || k0?.b)) { const b4 = el('button', 'mini', '🧊 ' + PX.tx('from nothing', 'desde cero')); b4.dataset.key = key + '#empty'; b4.onclick = () => SPR.makePiece(kit, pl, v, c, set, true); row.appendChild(b4); }
    if (v.own) {
      const back = el('button', 'mini', PX.tx('back to the shapes', 'volver a las formas')); back.dataset.key = key + '#noown'; back.onclick = () => { const n = MAKER.copy(old); delete n.own; set(n); };
      const fl = el('label', 'small'); fl.append(PX.check(!!v.flip, key + '#flip', (on) => set(Object.assign({}, old, { flip: on }))), ' ' + PX.tx('turned round', 'del revés')); row.append(back, fl);
      const g = el('div', 'sprsls'); box.appendChild(g);
      for (const [f, lo, hi, st, d, l] of [['s', 0.1, 4, 0.02, 1, ['size', 'tamaño']], ['dx', -0.5, 0.5, 0.005, 0, ['left / right', 'izquierda / derecha']], ['dy', -0.5, 0.5, 0.005, 0, ['up / down', 'arriba / abajo']], ['a', -180, 180, 1, 0, ['turn', 'giro']]]) g.appendChild(SPR.slider(SPR.tx(l), lo, hi, v[f] ?? d, st, (x) => live(Object.assign({}, old, { [f]: x })), (x) => done(Object.assign({}, old, { [f]: x })), `${key}#${f}`));
      box.append(SPR.depthPanel(kit, pl, v, c.res, live, done, set, key), SPR.inkPlace(kit, pl, v, c)); return box;
    }
    if (v.made) { const back = el('button', 'mini', PX.tx('back to the ready-made ones', 'volver a las ya hechas')); back.dataset.key = key + '#nomade'; back.onclick = () => { const n = MAKER.copy(old); delete n.made; delete n.from; delete n.room; delete n.was; set(n); }; row.appendChild(back); box.append(SPR.depthPanel(kit, pl, v, c.res, live, done, set, key), SPR.posePanel(kit, pl, v, c, live, done, set, key), SPR.tonePanel(kit, { opt: c.opt, res: c.res }, pl.id), SPR.inkPlace(kit, pl, v, c)); return box; }
    if (pl.kinds.length > 1) box.appendChild(SLIB.tiles(kit, pl, c, set));
    const k = k0; if (k?.guest) box.appendChild(SPR.guestPanel(kit, pl, k, v, c, live, done, set, key)); box.appendChild(SPR.sliders(k, v, live, done, key));
    if (k?.b && kit.onSkin) box.append(SPR.tonePanel(kit, { opt: c.opt, res: c.res }, pl.id)); else if (k?.b) box.append(SPR.depthPanel(kit, pl, v, c.res, live, done, set, key), SPR.posePanel(kit, pl, v, c, live, done, set, key), SPR.tonePanel(kit, { opt: c.opt, res: c.res }, pl.id), SPR.inkPlace(kit, pl, v, c));
    return box;
  },
  editColour(kit, v, c, set) {
    const old = MAKER.copy(v), box = el('div', 'spred'), live = (n) => { c.res.colour = n; SPR.live(); }, done = (n) => { c.res.colour = old; set(n); };
    const r1 = el('div', 'whrow'); box.appendChild(r1);
    r1.append(el('span', 'small', PX.tx('from', 'de')), PX.sel([['', '…'], ...kit.palettes.map((p, i) => [String(i), SPR.tx(p.t)])], '', 'spr#colour#pal', (i) => { if (i === '') return; const p = kit.palettes[+i]; set({ name: p.t, c: Object.assign({}, p.c), pat: p.pat ? p.pat[0] : 'none', patAmount: p.pat?.[1] ?? 0.5, patScale: p.pat?.[2] ?? 0.05, patColor: p.pat?.[3] || '' }); }));
    const col = (label, val, key, put) => { const l = el('label', 'sprcol'), i = el('input'); i.type = 'color'; i.value = val; i.dataset.key = key; i.oninput = () => live(put(i.value)); i.onchange = () => done(put(i.value)); l.append(i, ' ' + label); return l; };
    for (const k in kit.colours) r1.appendChild(col(SPR.tx(kit.colours[k]), SH.hex(SH.rgb(v.c[k])), 'spr#colour#' + k, (x) => { const n = MAKER.copy(old); n.c[k] = x; n.name = null; return n; }));
    if (kit.noPat) return box;      // a pattern would not fit from one cell to the next
    const r2 = el('div', 'whrow'); box.appendChild(r2);
    r2.append(el('span', 'small', PX.tx('pattern', 'dibujo')), PX.sel(SH.PATTERNS.map(p => [p, SPR.tx(SPR.PAT_T[p])]), v.pat || 'none', 'spr#colour#pat', (p) => set(Object.assign({}, old, { pat: p }))));
    if (v.pat && v.pat !== 'none') {
      r2.appendChild(col(PX.tx('its colour', 'su color'), SH.hex(SH.rgb(v.patColor || '#33302c')), 'spr#colour#patColor', (x) => Object.assign({}, old, { patColor: x })));
      const g = el('div', 'sprsls'); box.appendChild(g);
      g.append(SPR.slider(PX.tx('how much', 'cuánto'), 0, 1, v.patAmount ?? 0.5, 0.01, (x) => live(Object.assign({}, old, { patAmount: x })), (x) => done(Object.assign({}, old, { patAmount: x })), 'spr#colour#patAmount'),
        SPR.slider(PX.tx('how big', 'tamaño'), 0.01, 0.25, v.patScale ?? 0.05, 0.002, (x) => live(Object.assign({}, old, { patScale: x })), (x) => done(Object.assign({}, old, { patScale: x })), 'spr#colour#patScale'));
    }
    return box;
  },

  // ------------------------------------------------------------ what you see
  card(kit, res, st) {
    const d = el('div', 'sprcard'); d.style.background = SPR.ground; const list = SPR.shown(kit);
    for (const [k, w] of list) { const c = SPR.canvas(w * (window.devicePixelRatio > 1.4 ? 2 : 1), w); d.appendChild(c); DRAW.put(c, { kit, res, opt: st?.opt || {}, ...SPR.spots(kit, res)[k] }, { ss: 2 }); }
    return d;
  },
  // which pictures a small card shows, and how big
  shown: (kit) => kit.cardPics || kit.variants ? kit.cardPics || [[kit.main ?? 0, 100]] : (kit.views || ['side']).length > 1 ? [[0, 84], [1, 60]] : [[0, 112]],
  head(kit, res, st) {
    const h = el('div', 'sprhead'); h.id = 'sprHead'; h.style.background = SPR.ground;
    const n = KIT.docsOf(kit).reduce((a, d) => a + d.views.length, 0), [W, H0] = MAKER.room(), H = kit.mix ? Math.max(220, H0 - 170) : H0; // the mixer has its sheets above the picture
    // the first one big, the others under it; a kit with many pictures says how big they are, and they all grow the same
    const grow = kit.headPics ? Math.max(0.8, Math.min(1.7, (W - 24) / (kit.headPics.slice(0, 3).reduce((a, q) => a + q[1], 0) + 20))) : 1, many = n > 3 ? Math.min((W - 24) / 2, (H - 30) / Math.ceil(n / 2) - 20, 300) : Math.min((W - 14) / 2, H * 0.38, 280);
    const list = (kit.headPics ? kit.headPics.map(([i, w]) => [i, w * grow]) : Array.from({ length: n }, (_, i) => [i, n === 1 ? Math.min(W, H, 460) : n > 3 ? many : i ? many : Math.min(W, H * 0.55, 400)])).map(([i, w]) => [i, Math.round(Math.max(80, w))]);
    const pics = el('div', 'sprpics'), was = SPR.now?.kit === kit ? SPR.now.cs : []; h.appendChild(pics); SPR.now = { kit, res, st, cs: [] };
    if (kit.sheet) { const w = Math.round(Math.min(W - 14, H * 1.2, 560)), c = SPR.canvas(w), m = WALL.MAP; c.height = Math.round(w * m.length / m[0].length); c.style.width = w + 'px'; c.dataset.key = 'spr#sheet'; pics.appendChild(c); if (SPR.sheetOld) c.getContext('2d').drawImage(SPR.sheetOld, 0, 0, c.width, c.height); SPR.sheetOld = c; SPR.now.sheet = c; list.length = 0; }
    for (const [i, w] of list) {
      const b = el('div', 'sprpic'), big = SPR.canvas(Math.max(96, Math.min(280, w)), w), small = SPR.canvas(Math.min(160, big.width), 44); small.classList.add('sprsmall'); small.title = PX.tx('about the size you see in the game', 'más o menos el tamaño que se ve en el juego');
      b.append(big, el('div', 'sprlab', '')); if (w >= 110) b.insertBefore(small, b.lastChild); pics.appendChild(b); SPR.now.cs.push([big, small, b.lastChild, i]); const o = was[SPR.now.cs.length - 1]; if (o?.[3] === i) { big.getContext('2d').drawImage(o[0], 0, 0, big.width, big.height); small.getContext('2d').drawImage(o[1], 0, 0, small.width, small.height); }
    }
    const side = el('div', 'sprside'), btn = (label, key, fn, tip) => { const x = el('button', '', label); x.dataset.key = 'spr#' + key; x.onclick = fn; if (tip) x.title = tip; side.appendChild(x); return x; };
    if (!kit.onSkin && !kit.sheet) btn('✎ ' + PX.tx('Move the shapes…', 'Mover las formas…'), 'shapes', () => SPR.editShapes(kit, st), PX.tx('every single shape: drag it, change it, add more, put your own drawings in', 'cada forma por separado: arrástrala, cámbiala, añade más, mete tus propios dibujos'));
    if (!kit.sheet) btn('🎨 ' + PX.tx('Paint over it in [Art]', 'Pintar encima en [Arte]'), 'art', () => SPR.toArt(kit, st));
    if (!kit.mix) btn('📚 ' + PX.tx('Ready-made ones…', 'Ya hechos…'), 'lib', () => SLIB.open({ kit: kit.id, target: st.target }), PX.tx('start from a ready-made drawing', 'empezar desde un dibujo ya hecho'));
    if (!kit.mix) btn('📚 ' + PX.tx('Keep as my template', 'Guardar como plantilla mía'), 'keepT', () => SLIB.keepTemplate(kit, st), PX.tx('it goes to the library, for all your mods', 'va a la biblioteca, para todos tus mods'));
    side.appendChild(PX.sel(SPR.GROUND.map(([c, n2]) => [c, SPR.tx(n2)]), SPR.ground, 'spr#ground', (c) => { SPR.ground = c; MAKER.draw(); }));
    if (st.target) side.appendChild(el('div', 'small', '→ ' + st.target.label));
    else side.append(el('div', 'small', PX.tx('Name of the picture', 'Nombre de la imagen')), PX.txt(st.name || '', SPR.nameOf(kit, st), 'spr#name', (v) => { st.name = v; }, '150px'));
    if (res._docs) side.appendChild(el('div', 'small sprhand', PX.tx('Shapes moved by hand. Rolling or a slider starts again from the skeleton (↶ brings yours back).', 'Formas movidas a mano. Tirar o un control empieza otra vez desde el esqueleto (↶ trae las tuyas).')));
    const film = FILM.screen(kit, res, st); if (film) side.prepend(film);
    h.appendChild(side);
    SPR.drawHead(false);
    return h;
  },
  // every picture of the head, by the helpers (drawer.js); quick = small and rough, while a slider moves
  drawHead(quick) {
    const q = SPR.now; if (!q) return Promise.resolve(); const res = quick ? Object.assign({}, q.res, { _docs: undefined }) : q.res, list = SPR.spots(q.kit, res); if (q.sheet) return WALL.draw(q.sheet, q.kit, res, q.st.opt, quick);
    return Promise.all(q.cs.map(([big, small, lab, i]) => { const p = list[i]; lab.textContent = q.cs.length > 1 ? SPR.tx(p.label) : '';
      return DRAW.put(big, { kit: q.kit, res, opt: q.st.opt, ...p }, { ss: quick ? 1 : 2, px: quick ? Math.min(180, big.width) : big.width, live: true, after: () => { const x = small.getContext('2d'); x.clearRect(0, 0, small.width, small.height); x.drawImage(big, 0, 0, small.width, small.height); } }); }));
  },
  // while a slider moves: a quick drawing, one after the other, always of the newest place of the slider
  async live() { if (SPR.liveOn) { SPR.liveAgain = true; return; } SPR.liveOn = true; try { await new Promise(r => requestAnimationFrame(r)); if (SPR.now && MAKER.s) { SPR.now.res = MAKER.copy(MAKER.s.res); await SPR.drawHead(true); } } finally { SPR.liveOn = false; if (SPR.liveAgain) { SPR.liveAgain = false; SPR.live(); } } },
  editShapes(kit, st) {
    const opt = st.opt, docs = st.res._docs ? MAKER.copy(st.res._docs) : MAKER.copy(KIT.docs(kit, st.res, SPR.set(kit, opt))), ds = KIT.docsOf(kit);
    return SHED.open({ title: SPR.tx(kit.t), kit, docs, under: kit.under ? (i, view) => kit.under(ds[i].id, view, st.res) : null, labels: ds.length > 1 ? ds.map(d => SPR.tx(d.t)) : null, done: (d) => { MAKER.remember(); st.res._docs = d; MAKER.draw(); } });
  },
  nameOf: (kit, st) => Builder.camel(SPR.tx(kit.t).split('(')[0]) + (st.seed || ''),

  // ------------------------------------------------------------ saving
  // where each picture goes, and what the card must say. base = "Things/Item/Name/Name"
  paths(kit, base, res) {
    if (kit.sheet) return WALL.paths(base, res);      // walls and fences: 16 pieces on one sheet (spritewall.js)
    if (kit.paths) return kit.paths(base, KIT.docsOf(kit).flatMap(d => d.views.map(view => ({ id: d.id, view }))), res);
    if (kit.variants) {
      const nm = base.split('/').pop(), dir = `${base}_set`, set = [], files = kit.variants.map((s, i) => { const own = /^_[A-Z]/.test(s); if (own) set.push([s === '_Leafless' ? 'plant/leaflessGraphicPath' : 'plant/immatureGraphicPath', dir + s]); return { path: own ? `${dir}${s}/${nm}${s}A` : `${dir}/${nm}${s}`, i }; });
      return { files, tex: dir, cls: kit.multi || 'Graphic_Random', set };
    }
    if ((kit.views || []).length > 1) { const S2 = { front: 'south', side: 'east', back: 'north' }; return { files: kit.views.map((v, i) => ({ path: `${base}_${S2[v]}`, i })), tex: base, cls: 'Graphic_Multi', set: [] }; }
    return { files: [{ path: base, i: 0 }], tex: base, cls: 'Graphic_Single', set: [] };
  },
  // cut = only what lies below that height (0 = the middle)
  png(doc, view, size, cut) {
    doc = SPR.real(doc); let c = SPR.canvas(size); SPR.paint(c, doc, view, { base: Math.min(256, doc.size || size) });
    if (KIT.get(doc.kind)?.turn) { const q = SPR.canvas(size), x = q.getContext('2d'); x.translate(size / 2, size / 2); x.rotate(Math.PI / 2); x.drawImage(c, -size / 2, -size / 2); c = q; }   // drawn upright here, lying down in the game (the line of a laser)
    if (cut !== undefined) c.getContext('2d').clearRect(0, 0, size, Math.round((0.5 - cut) * size)); return c.toDataURL('image/png').split(',')[1]; },
  /** What is really in the picture: without the person that only keeps their place on a base. */
  real: (doc) => doc.room ? Object.assign({}, doc, { room: false, parts: doc.parts.filter(p => !p.ghost) }) : doc,
  /** Which of its sides shows a thing best: the south, but what hangs on a wall is seen from the north. */
  async sides(tex) { const f = /^Things\/Building\//i.test(tex) && SPR.shapeFile(tex); return f && await api.exists(f) && /"kit":\s*"wallart"/.test(await api.read(f).catch(() => '')) ? ['_north', '', '_south', '_east'] : ['', '_south', '_north', '_east']; },
  shapeFile: (tex) => `${S.project}\\Art\\shapes\\${tex.replace(/_Tint$/, '').replace(/[\\/]/g, '__')}.json`,
  // the pictures that end on a card of their own, where only a part may take the colour of the game (colourui.js)
  GAMEPART: ['gun', 'melee', 'material', 'plant', 'tree', 'animal', 'insect', 'mech', 'building', 'statue', 'wallart', 'machine', 'turret', 'nest', 'vehicle', 'rock', 'clothes', 'hat', 'gadget', 'food'],
  /** Writes the PNGs in Textures and the shapes in Art\shapes. */
  async save(kit, res, opt, base, st = {}) {
    await SPR.loadAll(res);
    const where = SPR.paths(kit, base, res), film = FILM.on(opt.film) && FILM.can(kit), size = Math.min(1024, SPR.size(kit, res) * (+opt.big || 1));
    if (film) where.files = Array.from({ length: opt.film.n }, (_, k) => where.files.map(f => k ? { ...f, path: FILM.path(where.tex, f.path, k), k } : f)).flat(); const lists = []; for (const f of where.files) { const k = f.k || 0, list = lists[k] = lists[k] || (film ? FILM.pics(kit, res, opt, k) : SPR.pics(kit, res, opt)), p = list[f.i]; await api.writeBase64(`${S.project}\\Textures\\${f.path.replace(/\//g, '\\')}.png`, f.sheet ? WALL.png(list, size, kit, res) : SPR.png(p.doc, p.view, f.size || size, f.cut)); if (SPR.owns(kit, opt)) await api.writeBase64(`${S.project}\\Textures\\${(f.path + (/_(north|south|east|west)$/.test(f.path) ? 'm' : '_m')).replace(/\//g, '\\')}.png`, f.sheet ? WALL.png(list, size, kit, res, KIT.mask) : SPR.png(KIT.mask(p.doc), p.view, f.size || size, f.cut)); await new Promise(r => setTimeout(r, 0)); }
    await api.write(SPR.shapeFile(where.tex), JSON.stringify({ format: 'rms-shapes', v: 1, kit: kit.id, base, seed: st.seed, theme: st.theme || '', strange: st.strange ?? 0, opt, res }));
    where.own = SPR.owns(kit, opt); return where;
  },
  /** For the other makers: rolls a picture and saves it, without a window. */
  async quick(id, o) {
    const kit = KIT.get(id), r = MAKER.recipes.find(x => x.id === 'spr_' + id), st = Object.assign(MAKER.blank(r), { seed: o.seed ?? MAKER.newSeed(), theme: o.theme || '', strange: o.strange ?? 0.25 }); Object.assign(st.opt, o.opt);
    MAKER.roll(r, st); if (o.tweak) o.tweak(st.res, kit);
    return Object.assign(await SPR.save(kit, st.res, st.opt, o.base, st), { res: st.res, st });
  },
  FOLDER: { gun: 'Item/Weapon', melee: 'Item/Weapon', material: 'Item/Resource', plant: 'Plant', tree: 'Plant', animal: 'Pawn/Animal', insect: 'Pawn/Animal', mech: 'Pawn/Mechanoid', building: 'Building', machine: 'Building/Machine', statue: 'Building/Art', joined: 'Building/Linked', turret: 'Building/Turret', nest: 'Building/Nest', vehicle: 'Vehicle', rock: 'Building', projectile: 'Projectile', beam: 'Projectile', hair: 'Pawn/Humanlike/Hairs', beard: 'Pawn/Humanlike/Beards', clothes: 'Item/Apparel', hat: 'Item/Apparel', head: 'Pawn/Humanlike/Heads', bodypart: 'Pawn/Humanlike/BodyAttachments', headpart: 'Pawn/Humanlike/HeadAttachments', tattoo: 'Pawn/Humanlike/Tattoos', tattooface: 'Pawn/Humanlike/Tattoos', food: 'Item/Food', gadget: 'Item/Gadget', icon: 'Icon', animalpart: 'Pawn/AnimalParts' },
  async make(kit, res, st) {
    const T = st.target, nm = Builder.camel(st.name || SPR.nameOf(kit, st)), base = T ? T.base : `Things/${SPR.FOLDER[kit.id] || 'Item'}/${nm}/${nm}`;
    const w = Object.assign(await SPR.save(kit, res, st.opt, base, st), { res });
    if (T) { await SPR.put(kit, T, w, st.opt); if (typeof TINT !== 'undefined' && T.kind !== 'replace') await TINT.after(T, { kit, res, opt: st.opt, w }); await FILM.after(T, st, kit); }
    const def = T ? T.def : BPART.is(kit) || kit.onSkin ? await BPART.where(kit, st, w) : undefined; return { w, def };
  },
  // tells the card about its new picture
  async put(kit, T, w, opt = {}) {
    if (T.kind === 'replace') return REPL.made(kit, T, w);      // a picture of the game (replacepic.js)
    if (Builder.node?.defName !== T.def) await Builder.select(T.def);
    // the part a hediff draws on the body (lifeui.js)
    if (T.kind === 'bodynode') return kit.onSkin ? BPART.putSkin(kit, T, w, opt) : BPART.put(kit, T, w, opt);
    if (T.kind === 'tattoo') return BPART.putTattoo(kit, T, w);
    if (T.kind === 'beam') return SHOT.putRay(T, w);
    if (T.kind === 'node') { await Builder.edit([{ op: 'set', path: 'renderNodeProperties/li[0]/texPath', value: w.tex }]); if (typeof LIFE !== 'undefined') LIFE.pics.clear(); return; }
    if (T.kind === 'animal') {
      const pk = (Builder.links?.kinds || [])[0]?.defName, o = pk ? await AR.other(pk) : null; if (!o) return;
      const n = Overview.nodes.find(x => x.defName === pk), stages = WhenUI.kids(WhenUI.child(o.el, 'lifeStages'));
      await FormView.applyToFile(n.file, pk, stages.map((_, i) => ({ op: 'set', path: `lifeStages/li[${i}]/bodyGraphicData/texPath`, value: w.tex })));
      await Builder.reload(); return;
    }
    const tn = Builder.texNode(Builder.desc), ops = []; if (!tn) return;
    ops.push({ op: 'set', path: tn.path, value: w.tex });
    const gc = Builder.view.find(Builder.desc.root, 'graphicData/graphicClass'), cur = gc ? (gc.present ? gc.value : gc.inherited) || 'Graphic_Single' : 'Graphic_Single';
    if (/^graphicData/.test(tn.path) && cur !== w.cls && !(T.keepClass)) ops.push({ op: 'set', path: 'graphicData/graphicClass', value: w.cls });
    for (const [p, v] of (kit.sheet ? WALL.set(w.set) : w.set) || []) ops.push({ op: 'set', path: p, value: v });
    // hair with things in their own colour: the game needs to be told to look at the mask
    if (['hair', 'beard'].includes(kit.id)) { const sh = Builder.view.find(Builder.desc.root, 'overrideShaderTypeDef'), has = sh?.present && sh.value; if (w.own && has !== 'CutoutComplex') ops.push({ op: 'set', path: 'overrideShaderTypeDef', value: 'CutoutComplex' }); else if (!w.own && has === 'CutoutComplex') ops.push({ op: 'remove', path: 'overrideShaderTypeDef' }); }
    // the same for things and clothes that take the colour of their material
    else if (/^graphicData/.test(tn.path) && Builder.kind !== 'plant') { const val = (p) => { const q = Builder.view.find(Builder.desc.root, p); return q?.present ? q.value : ''; }, worn = Builder.view.find(Builder.desc.root, 'apparel/wornGraphicPath'), mask = val('apparel/useWornGraphicMask') === 'true'; if (w.own) { ops.push({ op: 'set', path: 'graphicData/shaderType', value: 'CutoutComplex' }); if (worn?.present) ops.push({ op: 'set', path: 'apparel/useWornGraphicMask', value: 'true' }); } else if (val('graphicData/shaderType') === 'CutoutComplex' && !/_Tint$/.test(tn.value || '')) { ops.push({ op: 'remove', path: 'graphicData/shaderType' }); if (mask) ops.push({ op: 'remove', path: 'apparel/useWornGraphicMask' }); } }
    if (kit.paths) await SPR.putParts(kit, T, w, ops);
    if (kit.drawSize) { const q = Builder.view.find(Builder.desc.root, 'size'), z = kit.drawSize(q ? (q.present ? q.value : q.inherited) : null, w.res); if (z) ops.push({ op: 'set', path: 'graphicData/drawSize', value: z }); }
    await Builder.edit(ops);
  },
  /** A turret and a vehicle have more pictures than one: the icon, the top that turns, where it sits. */
  async putParts(kit, T, w, ops) {
    const o = await AR.other(T.def), e = o?.el, icon = w.files.find(f => /_Icon$/.test(f.path)), top = w.files.find(f => /_(Top|Turret)$/.test(f.path)); if (!e) return;
    if (icon) ops.push({ op: 'set', path: 'uiIconPath', value: icon.path });
    if (kit.id === 'turret' && top) { const g = AR.val(AR.child(e, 'building'), 'turretGunDef'), n = g && Overview.nodes.find(x => x.defName === g && !x.official); if (n?.file) try { await FormView.applyToFile(n.file, g, [{ op: 'set', path: 'graphicData/texPath', value: top.path }]); } catch (x) { console.log('turret top ' + x.message); } }
    if (kit.id === 'vehicle') {
      const i = AR.kids(AR.child(e, 'modExtensions')).findIndex(x => /ModExtension_StudioVehicle$/.test(x.getAttribute?.('Class') || '')); if (i < 0) return;
      const x = AR.kids(AR.child(e, 'modExtensions'))[i], P = `modExtensions/li[${i}]/`, size = parseFloat(String(AR.val(AR.child(e, 'graphicData'), 'drawSize') || '2.5').replace('(', '')) || 2.5, at = top ? kit.turretAt(w.res, size) : null;
      const seat = kit.seatCells(w.res, size), rider = kit.open(w.res) ? 'OnTop' : 'Hidden'; if ((AR.val(x, 'rider') || 'OnTop') !== rider) ops.push({ op: 'set', path: P + 'rider', value: rider });
      if (AR.child(x, 'seatAt')) ops.push({ op: 'remove', path: P + 'seatAt' });
      if (seat) { ops.push({ op: 'set', path: P + 'overTexPath', value: w.tex + '_Over' }); for (const q of seat) ops.push({ op: 'addItem', path: P + 'seatAt', value: `(${q[0]}, 0, ${q[1]})` }); } else if (AR.val(x, 'overTexPath')) ops.push({ op: 'remove', path: P + 'overTexPath' });
      if (AR.child(x, 'turretAt')) ops.push({ op: 'remove', path: P + 'turretAt' });
      if (at) { ops.push({ op: 'set', path: P + 'turretTexPath', value: top.path }, { op: 'set', path: P + 'turretSize', value: String(at.size) }); for (const k of ['north', 'east', 'south']) ops.push({ op: 'addItem', path: P + 'turretAt', value: `(${at[k][0]}, 0, ${at[k][1]})` }); } else if (AR.val(x, 'turretTexPath') && !AR.val(x, 'gun')) ops.push({ op: 'remove', path: P + 'turretTexPath' });
    }
  },
  async finish(made) {
    Overview.thumbs.clear(); await Overview.refresh();
    SPR.lastMade = made.w.tex; if (made.def) { WS.show('overview'); await Builder.select(made.def); }
    $('stLibrary').textContent = PX.tx(`Saved: Textures/${made.w.files[0].path}.png${made.w.files.length > 1 ? ` and ${made.w.files.length - 1} more` : ''}. Its shapes are kept in Art\\shapes: you can open them again.`, `Guardado: Textures/${made.w.files[0].path}.png${made.w.files.length > 1 ? ` y ${made.w.files.length - 1} más` : ''}. Sus formas quedan en Art\\shapes: puedes volver a abrirlas.`) + (made.def ? '' : PX.tx(' To put it on something: its card in the overview > Picture > "My sprites".', ' Para ponérselo a algo: su tarjeta en la vista general > Imagen > "Mis sprites".'));
  },
  // the picture (or its three sides) as a drawing in the [Art] tab, to paint over
  async toArt(kit, st) {
    await SPR.loadAll(st.res); const list = SPR.pics(kit, st.res, st.opt), size = Math.min(1024, SPR.size(kit, st.res) * (+st.opt.big || 1)), T = st.target, nm = Builder.camel(st.name || SPR.nameOf(kit, st)), base = T ? T.base : `Things/${SPR.FOLDER[kit.id] || 'Item'}/${nm}/${nm}`, w = SPR.paths(kit, base, st.res);
    const cv = (p) => SPR.paint(SPR.canvas(size), SPR.real(p.doc), p.view); MAKER.close(); WS.show('art'); await new Promise(r => setTimeout(r, 60));
    if (list.length > 1 && !kit.variants && list[0].view === 'side' && list[1].view === 'front' || kit.docs) {
      await Art.newSides({ mode: kit.sidesMode || 'animal', size, animal: '', exportPath: base });
      const by = Object.fromEntries(list.filter(p => p.i === 0).map(p => [p.view, p])), first = cv(by.front); Art.addLayerFromCanvas(first, SPR.tx(kit.t));
      const l = Art.state.doc.layers[Art.state.doc.active]; l.cels[1] = cv(by.side); l.cels[2] = cv(by.back || by.front);
    } else { const k = kit.main ?? 0; Art.newDoc(size, size, nm); Art.addLayerFromCanvas(cv(list[k]), SPR.tx(kit.t)); Art.state.lastExport = w.files[k].path; }
    Art.setTool('brush');
    $('stLibrary').textContent = PX.tx('Paint over it and use Export: it goes to Textures/', 'Pinta encima y usa Exportar: va a Textures/') + w.files[0].path;
  },

  // ------------------------------------------------------------ the ways in
  /** The window with every kind of sprite, each with a sample. */
  choose(target) {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    document.getElementById('sprChoose')?.remove(); Builder.closeMenus();
    const back = el('div', 'mkback'); back.id = 'sprChoose'; back.tabIndex = -1; const win = el('div', 'mkwin sprchoose'); back.appendChild(win);
    back.onkeydown = (e) => { if (e.key === 'Escape') back.remove(); };
    const h = el('div', 'mkhead'), x = el('button', 'mini', '✕'); x.dataset.key = 'sprc#close'; x.onclick = () => back.remove();
    const all = el('button', 'mini', '🎲'); all.title = PX.tx('other samples', 'otras muestras'); all.dataset.key = 'sprc#dice'; all.onclick = () => SPR.choose(target);
    h.append(el('b', '', '🧩 ' + PX.tx('Sprite maker: what do you want to draw?', 'Creador de sprites: ¿qué quieres dibujar?')), el('span', 'spacer'), all, x);
    win.append(h, el('div', 'small dim', PX.tx('It is built with shapes, like the pictures of the game. The dice invents one; then every piece, slider, colour and shape can be changed.', 'Se construye con formas, como las imágenes del juego. El dado inventa uno; luego se puede cambiar cada pieza, control, color y forma.')));
    const lb = el('button', 'primary', '📚 ' + PX.tx('Or start from a ready-made one', 'O empezar desde uno ya hecho')); lb.dataset.key = 'sprc#lib'; lb.style.justifySelf = lb.style.alignSelf = 'start'; lb.onclick = () => { back.remove(); SLIB.open({ target }); }; win.appendChild(lb);
    const g = el('div', 'mkgrid'); win.appendChild(g);
    for (const kit of KIT.kinds) { const r = MAKER.recipes.find(q => q.id === 'spr_' + kit.id), st = Object.assign(MAKER.blank(r), { strange: 0.15 }); MAKER.roll(r, st); const c = el('div', 'mkcard'); c.dataset.kit = kit.id; c.append(SPR.card(kit, st.res, st), el('b', '', SPR.tx(kit.t))); c.onclick = () => { back.remove(); MAKER.open(r.id, { state: st, target }); }; g.appendChild(c); }
    if (KIT.more.length) { const w = el('div', 'whrow mixways'); w.appendChild(el('b', '', '🖌 ' + PX.tx('Or with your own drawings:', 'O con tus propios dibujos:'))); for (const kit of KIT.more) { const b = el('button', '', `${kit.icon} ${SPR.tx(kit.t).split(': ')[1]}`); b.dataset.key = 'sprc#' + kit.id; b.onclick = () => { back.remove(); MAKER.open('spr_' + kit.id, { target }); }; w.appendChild(b); } win.insertBefore(w, g); }
    document.body.appendChild(back); back.focus(); return back;
  },
  /** For the card that is open: opens the shapes its picture was made with, or rolls a new one that fits its name. */
  async forCard(id, isNew) {
    if (KIT.get(id)?.onSkin && Builder.kind !== 'tattoo') return BPART.skinCard(id, isNew);
    if (BPART.is(KIT.get(id))) { const h = KIT.get(id).hangs, l = BodyNodes.nodes(Builder.kind), i = l.findIndex(n => n.parent === h); return i < 0 ? BPART.add(Builder.kind, id) : BPART.open(l[i], i, Builder.kind, isNew); }
    const d = Builder.desc, n = Builder.node, tn = Builder.texNode(d), kind = Builder.kind, label = d.label || n.defName;
    const target = { def: n.defName, kind, label, base: Builder.picBase(d) }, saved = isNew ? null : await SPR.saved();
    if (saved && (!id || saved.kit === id)) return MAKER.open('spr_' + saved.kit, { state: SPR.stateOf(saved), target });
    id = id || SPR.first(kind, d); if (!id) return SPR.choose(target);
    const r = MAKER.recipes.find(x => x.id === 'spr_' + id), st = MAKER.blank(r); st.theme = SPR.themeOf(label + ' ' + ((Builder.view.find(d.root, 'description') || {}).value || ''));
    const get = (p) => { const q = Builder.view.find(d.root, p); return q ? (q.present ? q.value : q.inherited) : undefined; }, said = r.kit.places.map(pl => [pl, SPR.saidKind(pl, label)]).filter(q => q[1]), sure = said.some(q => q[0].id === 'form');
    // the name says what it is ("oak bed", "helmet with horns"): those pieces stay and the dice does the rest
    MAKER.roll(r, st); for (const [pl, k] of said) { st.res[pl.id] = { k: k.id, p: KIT.params(k, MAKER.ctx(st, pl.id)) }; st.lock[pl.id] = true; }
    MAKER.roll(r, st); for (let i = 0; !sure && r.kit.suits && !r.kit.suits(st.res, get) && i < 40; i++) { st.seed = MAKER.newSeed(); MAKER.roll(r, st); }
    for (const [pl] of said) delete st.lock[pl.id];
    if (r.kit.fromCard) r.kit.fromCard(st.res, (p) => { const q = Builder.view.find(d.root, p); return q ? (q.present ? q.value : q.inherited) : undefined; });
    return MAKER.open(r.id, { state: st, target });
  },
  // other words for the same thing, in both languages
  WORDS: { sedan: 'car automobile coche auto carro turismo', pickup: 'camioneta ranchera', van: 'minibus ambulance furgoneta ambulancia', truck: 'lorry camion', jeep: 'todoterreno', racer: 'racing carreras bolido', apc: 'armored armoured transport blindado transporte', cart: 'wagon carriage carro carreta carromato', coffin: 'hearse ataud', pumpkin: 'calabaza', moto: 'motorbike motorcycle bike motocicleta', scooter: 'moped escuter', bicycle: 'bike bicicleta bici', boat: 'canoe rowboat barca bote canoa', ship: 'vessel steamer barco vapor velero', raft: 'balsa', gatling: 'minigun ametralladora', cannon: 'artillery canon', long: 'sniper francotirador', rockets: 'missile rocket cohetes misiles', mortar: 'mortero', flame: 'fire inferno fuego llamas', tesla: 'lightning storm relampago', laser: 'beam rayo', bow: 'ballista balista', harpoon: 'arpon', boiler: 'steam caldera vapor', furnace: 'smelter forge kiln horno fundicion fragua', press: 'prensa', reactor: 'nuclear', vat: 'growth tank cuba', crusher: 'grinder trituradora', belt: 'assembly conveyor cinta cadena', racks: 'server computer servidor ordenador', still: 'brewery distillery alambique destileria', mill: 'molino', scorp: 'scorpion escorpion alacran', wasp: 'hornet bee avispa avispon abeja', moth: 'butterfly polilla mariposa', spider: 'tarantula widow arana', scarab: 'beetle escarabajo', ant: 'hormiga', pede: 'centipede millipede ciempies milpies', fly: 'mosca', locust: 'grasshopper langosta', treads2: 'tank tanque', legs4: 'hound dog sabueso perro', skirt: 'lancer scyther lancero', hover: 'drone floating dron flotante', drill: 'extractor pump bomba taladro miner digger tunneler minero perforador', cross: 'medic nurse paramedic medico enfermera', dome: 'cyclops ciclope', guns: 'gunner artillero', person: 'humanoid human man woman elf folk humano humanoide hombre mujer elfo', hunch: 'goblin gremlin imp kobold monkey ape duende diablillo mono simio', brute: 'ogre troll giant yeti minotaur ogro trol gigante minotauro', bones: 'skeleton undead esqueleto', robot: 'golem automaton android automata androide', centaur: 'centauro', naga: 'lamia mermaid sirena', bench: 'workbench stove smithy bench station mesa taller cocina fogon banco', machine: 'generator engine computer console printer fabricator generador motor ordenador consola fabricador', cabinet: 'shelf rack bookcase estante librero armario', chair: 'stool throne armchair seat taburete trono sillon', lamp: 'light torch lantern lampara farol antorcha', crate: 'chest box coffer trunk baul cofre caja', tank: 'vat silo cistern battery tanque bateria', statue: 'sculpture idol totem escultura idolo', altar: 'shrine santuario', fire: 'campfire brazier hearth hoguera brasero', dish: 'antenna radar antena', pot: 'planter flowerpot maceta', bowl: 'soup stew porridge broth sopa guiso caldo estofado', loaf: 'bread toast', leg: 'chicken pollo', steak: 'meat carne', fruitF: 'apple berry manzana baya', mug: 'beer ale cerveza hidromiel mead', bottle: 'wine vodka whisky vino licor juice zumo', flask: 'elixir potion pocion brebaje', syringe: 'serum injector suero vacuna', kit: 'medkit medicine medicina', device: 'radio scanner tablet escaner', book: 'tome grimoire tomo grimorio', scroll: 'letter map carta mapa', cell: 'pila', grenade: 'bomb bomba', amulet: 'necklace pendant collar colgante', powder: 'dust polvo', robe: 'gown cloak', coat: 'jacket parka duster chaqueta gabardina', armour: 'armor cuirass coraza', helmet: 'helm yelmo', cap: 'beanie boina', crown: 'tiara diadem' },
  /** The kind of the main piece that the name of a card names, or null. */
  saidKind(pl, label) { const cut = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter(w => w.length > 2), few = new Set(['the', 'and', 'with', 'una', 'uno', 'unos', 'unas', 'con', 'los', 'las', 'del', 'para', 'many', 'big', 'long', 'small', 'round', 'like', 'other']), L = cut(label), same = (a, b) => a === b || a + 's' === b || b + 's' === a; let best = null, n = 0; for (const k of pl.kinds) { if (k.id === 'none') continue; const w = [...cut(k.t[0]), ...cut(k.t[1]), ...cut(SPR.WORDS[k.id] || '')].filter(x => !few.has(x)); let q = 0; L.forEach((x, i) => { if (w.some(y => same(x, y))) q = Math.max(q, 1 + i); }); if (q > n) { n = q; best = k; } } return best; },
  // the kind of picture a card most likely wants: what goes on the head is a hat
  first(kind, d) {
    const l = SPR.fits(kind); if (kind === 'tattoo') { const q = Builder.view.find(d.root, 'tattooType'); return q?.value === 'Face' ? 'tattooface' : 'tattoo'; } if (kind === 'animal') return SPR.beast(d) || l[0]; if (kind === 'building' || kind === 'apparel') { const m = SPR.engine(kind, d); if (m) return m; } if (kind !== 'apparel') return l[0]; const g = [0, 1, 2].map(i => { const q = Builder.view.find(d.root, `apparel/bodyPartGroups/li[${i}]`); return q ? (q.present ? q.value : q.inherited) || '' : ''; }).join(' '); return /Head|Eyes|Teeth/.test(g) && !/Torso|Legs/.test(g) ? 'hat' : l[0]; },
  // a building that shoots or works, a thing that is worn but is driven
  engine(kind, d) {
    const g = (p) => { const q = Builder.view.find(d.root, p); return q ? (q.present ? q.value : q.inherited) || '' : ''; }, name = String(d.label || ''), cls = g('thingClass');
    if (kind === 'apparel') return /Apparel_StudioVehicle$/.test(cls) ? 'vehicle' : null;
    if (/\bpaintings?\b|portrait|tapestr|\brelief\b|poster|mosaic|stained glass|\bcuadro\b|retrato|tapiz|relieve|\bcartel\b|vidriera|mosaico/i.test(name) || (cls === 'Building_Art' && g('building/isAttachment') === 'true')) return 'wallart';
    if (cls === 'Building_Art' || /sculpture|\bstatue|\bbust\b|\bidol\b|monument|escultura|estatua|\bbusto\b|[ií]dolo/i.test(name)) return 'statue';
    if (/Turret/.test(cls) || g('building/turretGunDef') || /\bturret|torreta/i.test(name)) return 'turret';
    if (Builder.desc === d && typeof PX !== 'undefined' && AR.compIndex(PX.el(), 'CompProperties_StudioNest') >= 0 || /\bnests?\b|\bhives?\b|cocoon|\beggs?\b|\bflesh|\btumou?r|\bnidos?\b|colmena|capullo|\bhuevos?\b|\bcarne\b|avispero|termitero|\bpanal\b/i.test(name)) return 'nest';
    return /WorkTable/.test(cls) || /machine|engine|furnace|boiler|reactor|generator|\bpress\b|\bdrill\b|refinery|crusher|\bpump\b|smelter|workbench|máquina|motor|horno|caldera|generador|prensa|taladro|refiner|trituradora|bomba de|fundici/i.test(name) || (Builder.desc === d && typeof PX !== 'undefined' && AR.compIndex(PX.el(), 'CompProperties_StudioMachine') >= 0) ? 'machine' : null;
  },
  // an animal that is an insect or a machine, by its name, its body and its flesh
  beast(d) {
    const g = (p) => { const q = Builder.view.find(d.root, p); return q ? (q.present ? q.value : q.inherited) || '' : ''; }, name = String(d.label || ''), body = g('race/body'), flesh = g('race/fleshType');
    if (/mech|\brobot|android|\bdrone\b|automat|mecano|androide|\bdron\b/i.test(name) || flesh === 'Mechanoid' || /_MechBody|^Mechanical|^(Lancer|Scyther|Pikeman)$/.test(body)) return 'mech';
    return /insect|beetle|scarab|spider|scorpion|mantis|locust|cricket|centipede|millipede|\bwasp|hornet|\bmoth\b|\bbees?\b|\bants?\b|larva|termite|roach|\btick\b|\bpede\b|insecto|escarabajo|ara[ñn]a|escorpi|langosta|grillo|ciempi|avispa|polilla|abeja|hormiga|cucaracha|garrapata/i.test(name) || flesh === 'Insectoid' || /^BeetleLike/.test(body) ? 'insect' : null;
  },
  stateOf(o) { const r = MAKER.recipes.find(x => x.id === 'spr_' + o.kit), st = MAKER.blank(r); return Object.assign(st, { seed: o.seed ?? st.seed, theme: o.theme || '', strange: o.strange ?? 0.25, opt: Object.assign(st.opt, o.opt), res: o.res }); },
  // the shapes behind the picture of the open card, if it was made here
  async saved() {
    const tex = await SPR.texOf(); if (!tex) return null; const f = SPR.shapeFile(tex);
    try { if (!(await api.exists(f))) return null; const o = JSON.parse(await api.read(f)); return o.format === 'rms-shapes' && KIT.get(o.kit) ? o : null; } catch (e) { return null; }
  },
  async texOf() { if (Builder.kind === 'animal') return (await SIZEUI.target()).tex || null; const tn = Builder.texNode(Builder.desc); return tn ? (tn.present ? tn.value : tn.inherited) || null : null; },
  // the words of a name that mean something to the dice ("swamp rifle" -> swamp)
  themeOf(text) { const w = String(text).toLowerCase().split(/[^a-záéíóúñü]+/).filter(x => x.length > 3), ok = []; for (const x of w) { const th = TAGS.theme(x); if (th.size && !ok.includes(x)) ok.push(x); if (ok.length > 2) break; } return ok.join(', '); },
  /** The buttons in the picture part of a card. */
  cardButtons(kind) {
    const list = SPR.fits(kind); if (!list.length) return null;
    const w = el('span', 'sprbtns'), b = el('button', '', '🧩 ' + PX.tx('Make it with shapes', 'Hacerlo con formas')); b.dataset.key = 'spr#card'; b.title = PX.tx('invent a picture with the dice and change every piece of it', 'inventa una imagen con el dado y cambia cada pieza'); b.onclick = () => SPR.forCard(); w.appendChild(b);
    SPR.saved().then(o => { if (o && w.isConnected) { b.textContent = '🧩 ' + PX.tx('Open its shapes', 'Abrir sus formas'); const again = el('button', 'mini', '🎲 ' + PX.tx('a new one', 'una nueva')); again.dataset.key = 'spr#cardNew'; again.onclick = () => SPR.forCard(list.includes(o.kit) ? o.kit : null, true); w.appendChild(again); } });
    const lib = el('button', 'mini', '📚'); lib.dataset.key = 'spr#cardLib'; lib.title = PX.tx('start from a ready-made drawing', 'empezar desde un dibujo ya hecho'); lib.onclick = () => { const d = Builder.desc, n = Builder.node; SLIB.open({ kit: SPR.first(Builder.kind, d), target: { def: n.defName, kind: Builder.kind, label: d.label || n.defName, base: Builder.picBase(d) } }); }; w.appendChild(lib);
    if (list.length > 1) { const s = PX.sel([['', '▾'], ...list.map(k => [k, KIT.get(k).icon + ' ' + SPR.tx(KIT.get(k).t)])], '', 'spr#cardKit', (k) => { if (k) SPR.forCard(k, true); }); s.style.width = '46px'; w.appendChild(s); }
    return w;
  },
};
for (const k of KIT.kinds) MAKER.add(SPR.recipe(k));
