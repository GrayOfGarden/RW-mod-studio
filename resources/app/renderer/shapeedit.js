// THE SHAPE EDITOR: every single shape of a sprite. Drag it on the picture (side, front or back: the other views follow), turn it,
// make it bigger, bend it, change its colour, its pattern and its edge, make it a hole, mirror it, add more, or put your own
// drawing in. SHED.open({ title, kit, docs: [doc...], labels, done(docs) }).
'use strict';

const SHED = {
  tx: (a) => Builder.tx(a),
  SHAPE_T: { ball: ['ball', 'bola'], egg: ['egg', 'huevo'], capsule: ['stick with round ends', 'palo de puntas redondas'], cone: ['cone, horn', 'cono, cuerno'], box: ['box', 'caja'], cyl: ['cylinder', 'cilindro'], ring: ['ring', 'aro'], poly: ['flat drawing with corners', 'dibujo plano con esquinas'], tube: ['tube, tentacle, hair', 'tubo, tentáculo, pelo'], pic: ['my own drawing', 'mi propio dibujo'], stamp: ['mark (eye, screw…)', 'marca (ojo, tornillo…)'] },
  STAMP_T: { dot: ['dot', 'punto'], angry: ['angry eye', 'ojo enfadado'], round: ['round eye', 'ojo redondo'], closed: ['closed eye', 'ojo cerrado'], wide: ['big eye', 'ojo grande'], mouth: ['mouth', 'boca'], teeth: ['teeth', 'dientes'], rivet: ['rivet', 'remache'], screw: ['screw', 'tornillo'], slot: ['slot', 'ranura'], lens: ['lens', 'lente'], cross: ['cross', 'cruz'], stitch: ['stitch', 'puntada'], vent: ['vent', 'rejilla'], gem: ['gem', 'gema'], nostril: ['nostril', 'agujero de nariz'], heart: ['heart', 'corazón'], skull: ['skull', 'calavera'], star: ['star', 'estrella'], eye: ['eye made to measure', 'ojo a medida'], maw: ['open mouth', 'boca abierta'] },
  ICON: { ball: '⬤', egg: '🥚', capsule: '💊', cone: '▲', box: '◼', cyl: '🛢', ring: '◯', tube: '〰', poly: '⬟' },
  LONG: ['capsule', 'cone'], ROUND: ['ball', 'egg', 'box', 'cyl', 'ring'],
  EDGE_T: { smooth: ['smooth', 'liso'], fur: ['fur', 'pelo'], ragged: ['ragged', 'roto'], scales: ['scales', 'escamas'], rock: ['rock', 'roca'], leaves: ['leaves', 'hojas'] },
  // the names of the numbers in `size`
  SIZE_T: { ball: [['length', 'largo'], ['height', 'alto'], ['depth', 'fondo']], egg: [['length', 'largo'], ['height', 'alto'], ['depth', 'fondo']], capsule: [['length', 'largo'], ['start', 'principio'], ['end', 'final']], cone: [['length', 'largo'], ['start', 'principio'], ['tip', 'punta']], box: [['length', 'largo'], ['height', 'alto'], ['depth', 'fondo']], cyl: [['length', 'largo'], ['height', 'alto'], ['depth', 'fondo']], ring: [['wide', 'ancho'], ['high', 'alto'], ['thickness', 'grosor']], poly: [['stretch across', 'estirar a lo ancho'], ['stretch up', 'estirar a lo alto'], ['depth', 'fondo']], tube: [['start', 'principio'], ['end', 'final'], ['middle (0 = none)', 'mitad (0 = nada)']], pic: [['width', 'ancho'], ['height', 'alto']], stamp: [['size', 'tamaño'], ['height', 'alto']] },
  copy: (x) => JSON.parse(JSON.stringify(x)),
  get doc() { return SHED.e.docs[SHED.e.i]; },
  get part() { return SHED.doc.parts.find(p => p.id === SHED.e.sel) || null; },

  // ------------------------------------------------------------ the window
  open(o) {
    document.getElementById('shedWin')?.remove();
    const back = el('div', 'mkback'); back.id = 'shedWin'; back.tabIndex = -1; const win = el('div', 'mkwin shedwin'); back.appendChild(win); document.body.appendChild(back); back.focus();
    SHED.e = { ...o, docs: SHED.copy(o.docs), i: 0, sel: null, more: [], sym: SHED.e0?.sym ?? false, free: { yaw: 40, pitch: 18 }, undo: [], redo: [], group: false, list: true, point: -1 };
    for (const d of SHED.e.docs) SHED.names(d);
    back.onkeydown = SHED.key;
    SHED.draw(); return back;
  },
  // every shape needs a name of its own
  names(d) { const seen = new Set(); d.parts.forEach((p, i) => { while (!p.id || seen.has(p.id)) p.id = 'x' + i + '_' + Math.floor(Math.random() * 1e5); seen.add(p.id); if (p.body === undefined) p.body = p.id; }); },
  close() { document.getElementById('shedWin')?.remove(); SHED.e0 = SHED.e; SHED.e = null; },
  mark() { const e = SHED.e; e.undo.push(JSON.stringify({ i: e.i, doc: SHED.doc })); if (e.undo.length > 80) e.undo.shift(); e.redo = []; },
  step(from, to) { const e = SHED.e, x = from.pop(); if (!x) return; const o = JSON.parse(x); to.push(JSON.stringify({ i: o.i, doc: e.docs[o.i] })); e.docs[o.i] = o.doc; e.i = o.i; SHED.draw(); },
  undo() { SHED.step(SHED.e.undo, SHED.e.redo); }, redo() { SHED.step(SHED.e.redo, SHED.e.undo); },
  key(ev) {
    const e = SHED.e; if (!e || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) && ev.target.type !== 'range') { if (ev.key === 'Escape') ev.target.blur(); ev.stopPropagation(); return; }
    const k = ev.key.toLowerCase(), ctrl = ev.ctrlKey || ev.metaKey; let did = true;
    if (ctrl && k === 'z') SHED.undo(); else if (ctrl && k === 'y') SHED.redo(); else if (ctrl && k === 'd') SHED.twin(); else if (k === 'delete' || k === 'backspace') SHED.remove(); else if (k === 'escape') { if (e.sel) { e.sel = null; SHED.draw(); } else SHED.cancel(); }
    else if (/^arrow/.test(k) && SHED.part) { const s = ev.shiftKey ? 0.02 : 0.004; SHED.mark(); SHED.shift(k === 'arrowleft' ? -s : k === 'arrowright' ? s : 0, k === 'arrowup' ? s : k === 'arrowdown' ? -s : 0, 0); SHED.draw(); }
    else did = false;
    if (did) { ev.preventDefault(); } ev.stopPropagation();
  },
  async cancel() { if (SHED.e.undo.length) { const r = await Builder.modal(PX.tx('Close without keeping the changes?', '¿Cerrar sin guardar los cambios?'), el('div'), [[PX.tx('Keep them', 'Guardarlos'), 'keep', 'primary'], [PX.tx('Close without them', 'Cerrar sin ellos'), 'no'], [PX.tx('Go on', 'Seguir'), null]]); if (!r) return; if (r === 'keep') return SHED.ok(); } SHED.close(); },
  ok() { const e = SHED.e, docs = e.docs; SHED.close(); e.done(docs); },

  draw() {
    const e = SHED.e, win = document.querySelector('#shedWin .shedwin'); if (!e || !win) return;
    const keep = [win.querySelector('.shedlist')?.scrollTop || 0, win.querySelector('.shedprops')?.scrollTop || 0]; win.innerHTML = '';
    const btn = (label, key, fn, cls, tip) => { const b = el('button', cls || '', label); b.dataset.key = 'she#' + key; b.onclick = fn; if (tip) b.title = tip; return b; };
    const h = el('div', 'mkhead'); h.append(el('b', '', '✎ ' + e.title));
    if (e.docs.length > 1) e.docs.forEach((_, i) => h.appendChild(btn(e.labels?.[i] || String(i + 1), 'doc' + i, () => { e.i = i; e.sel = null; SHED.draw(); }, 'mini' + (i === e.i ? ' active' : ''))));
    const g = el('label', 'small'); g.title = PX.tx('move, turn and scale all the shapes of a piece (the whole head, all the horns) at once', 'mover, girar y escalar todas las formas de una pieza (la cabeza entera, todos los cuernos) a la vez'); g.append(PX.check(e.group, 'she#group', (on) => { e.group = on; SHED.draw(); }), ' ' + PX.tx('whole pieces', 'piezas enteras'));
    h.append(el('span', 'spacer'), g, btn('↶', 'undo', () => SHED.undo(), 'mini', 'Ctrl+Z'), btn('↷', 'redo', () => SHED.redo(), 'mini', 'Ctrl+Y'), btn('⤢ ' + PX.tx('Fit', 'Encajar'), 'fit', () => { SHED.mark(); SH.fit(SHED.doc, ...(e.kit?.fill || [0.9, 0.9])); SHED.draw(); }, 'mini', PX.tx('make it fill the picture', 'que llene la imagen')), btn('✕', 'close', () => SHED.cancel(), 'mini'));
    win.appendChild(h);
    const main = el('div', 'shedmain'); win.appendChild(main);
    // left: the shapes
    const left = el('div', 'shedleft'); main.appendChild(left);
    const add = PX.sel([['', '＋ ' + PX.tx('add a shape', 'añadir una forma')], ...SH.SHAPES.filter(s => s !== 'stamp').map(s => [s, SHED.tx(SHED.SHAPE_T[s])]), ...SH.STAMPS.map(s => ['#' + s, '• ' + SHED.tx(SHED.STAMP_T[s])])], '', 'she#add', (v) => { if (v) SHED.add(v); }); left.append(add, btn('📚 ' + PX.tx('a ready-made part…', 'una parte ya hecha…'), 'lib', () => SLIB.open({ kit: e.kit?.id, take: (q) => SLIB.put(q) }), '', PX.tx('any barrel, horn, wing, wheel… of any kind of drawing', 'cualquier cañón, cuerno, ala, rueda… de cualquier clase de dibujo')));
    // the usual shapes at a click, and what is done to the chosen ones
    const bar = el('div', 'shedbar'); for (const s in SHED.ICON) bar.appendChild(btn(SHED.ICON[s], 'new#' + s, () => SHED.add(s), 'mini', '＋ ' + SHED.tx(SHED.SHAPE_T[s]))); left.appendChild(bar);
    const sy = el('label', 'small'); sy.title = PX.tx('what you add comes twice, one at each side', 'lo que añades sale dos veces, una a cada lado'); sy.append(PX.check(e.sym, 'she#sym', (on) => { e.sym = on; }), ' ⇋ ' + PX.tx('new shapes on both sides', 'formas nuevas en los dos lados')); if ((SHED.doc.views || []).length > 1) left.appendChild(sy);
    const ms = SHED.mates(), act = el('div', 'shedbar'), fused = ms.some(p => SHED.kin(p).length > 1); if (ms.length) act.append(btn('🔗 ' + PX.tx('Fuse', 'Fundir'), 'fuse', () => SHED.fuse(), 'mini' + (ms.length < 2 ? ' off' : ''), PX.tx('the chosen shapes become one body, without lines between them (Ctrl + click chooses several)', 'las formas elegidas pasan a ser un solo cuerpo, sin líneas entre ellas (Ctrl + clic elige varias)')), btn('✂ ' + PX.tx('Separate', 'Separar'), 'split', () => SHED.split(), 'mini' + (fused ? '' : ' off'), PX.tx('each one on its own again', 'cada una por su cuenta otra vez')), ...((SHED.doc.views || []).length > 1 ? [btn('⇋ ' + PX.tx('Other side', 'Al otro lado'), 'otherside', () => SHED.across(), 'mini', PX.tx('to the other side of the body', 'al otro lado del cuerpo'))] : [])); left.appendChild(act);
    left.appendChild(el('div', 'small dim', ms.length > 1 ? PX.tx(`${ms.length} shapes chosen`, `${ms.length} formas elegidas`) : PX.tx('Ctrl + click: choose several', 'Ctrl + clic: elegir varias')));
    const list = el('div', 'shedlist'); left.appendChild(list);
    for (const p of SHED.doc.parts) {
      if (p.ghost || p.lock) continue;
      const r = el('div', 'shedit' + (p.id === e.sel || e.more.includes(p.id) ? ' sel' : e.group && SHED.part && p.place === SHED.part.place ? ' near' : '') + (p.hide ? ' off' : '')); r.dataset.part = p.id;
      const sw = el('span', 'sprsw'); sw.style.background = p.shape === 'pic' ? 'repeating-linear-gradient(45deg,#777,#777 3px,#aaa 3px,#aaa 6px)' : p.color || '#999';
      const eye = el('span', 'shedeye', p.hide ? '◌' : '●'); eye.title = PX.tx('show or hide', 'mostrar u ocultar'); eye.onclick = (ev) => { ev.stopPropagation(); SHED.mark(); p.hide = !p.hide; SHED.draw(); };
      r.append(eye, sw, el('span', 'shedname', (p.cut ? '✂ ' : p.paint ? '🖌 ' : '') + (SHED.kin(p).length > 1 ? '🔗 ' : '') + (p.name || SHED.tx(SHED.SHAPE_T[p.shape])))); r.onclick = (ev) => { SHED.choose(p.id, ev.ctrlKey || ev.metaKey || ev.shiftKey); SHED.draw(); }; list.appendChild(r);
    }
    // middle: the views
    const mid = el('div', 'shedviews'), views = SHED.doc.views || ['side']; main.appendChild(mid); mid.classList.toggle('one', views.length === 1); mid.style.background = SPR.ground; e.cs = [];
    const T = { side: ['side', 'lado'], front: ['front', 'frente'], back: ['back', 'espalda'] };
    for (const v of views) { const w = el('div', 'shedview'), D = views.length > 1 ? 300 : 520, c = SPR.canvas(D), o = SPR.canvas(D); o.className = 'shedover'; o.dataset.view = v; w.append(c, o); if (views.length > 1) w.appendChild(el('div', 'sprlab', SHED.tx(T[v]))); mid.appendChild(w); e.cs.push({ v, c, o, D }); SHED.hands(e.cs[e.cs.length - 1]); }
    // and one more, from anywhere: drag the empty part to go round it
    { const w = el('div', 'shedview shedfree'), D = 300, c = SPR.canvas(D), o = SPR.canvas(D); o.className = 'shedover shedoverfree'; o.dataset.view = 'free'; o.onwheel = (ev) => { ev.preventDefault(); e.near = Math.max(0.5, Math.min(5, (e.near || 1) * (ev.deltaY < 0 ? 1.12 : 0.89))); SHED.soon(); }; w.append(c, o, el('div', 'sprlab', '↻ ' + PX.tx('drag to go round it, wheel = nearer', 'arrastra para rodearlo, rueda = más cerca'))); mid.appendChild(w); e.cs.push({ v: 'free', c, o, D }); SHED.hands(e.cs[e.cs.length - 1]); }
    // right: what the chosen shape is like
    const right = el('div', 'shedprops'); main.appendChild(right); SHED.props(right);
    const foot = el('div', 'mkbar'); foot.append(el('span', 'small dim', PX.tx('Drag a shape. ● corner = size, ○ above = turn, small squares = its points. Arrows move it, Ctrl+D copies it, Delete removes it.', 'Arrastra una forma. ● esquina = tamaño, ○ arriba = giro, cuadritos = sus puntos. Las flechas la mueven, Ctrl+D la copia, Supr la quita.')), el('span', 'spacer'), btn('✔ ' + PX.tx('Keep it', 'Guardarlo'), 'ok', () => SHED.ok(), 'primary mkmake')); win.appendChild(foot);
    list.scrollTop = keep[0]; right.scrollTop = keep[1];
    SHED.paint();
  },
  // ------------------------------------------------------------ drawing (quick while dragging, then once more in full)
  paint(fast) {
    const e = SHED.e; if (!e) return; clearTimeout(e.timer); for (const q of e.cs) SHED.over(q);
    if (fast && e.flying) { e.again = true; return; }
    const shown = SHED.shown(), all = Promise.all(e.cs.map(q => { const v = SHED.view(q.v); return DRAW.put(q.c, { doc: v.yaw === undefined ? shown : Object.assign({}, shown, { zoom: v.zoom }), view: v, under: e.under && q.v !== 'free' ? e.under(e.i, q.v) : null }, { ss: fast ? 1 : 2, px: fast ? 120 : q.D > 400 ? 256 : 192, live: true, smooth: SHED.doc.look !== 'pixel' }); }));
    if (!fast) return all; e.flying = true; all.finally(() => { e.flying = false; if (SHED.e !== e) return; if (e.again) { e.again = false; SHED.paint(true); } else e.timer = setTimeout(() => SHED.paint(), 160); });
  },
  soon() { const e = SHED.e; if (e.wait) return; e.wait = true; requestAnimationFrame(() => { e.wait = false; if (SHED.e === e) SHED.paint(true); }); },
  // the rest of the drawing, when one piece is made by hand: faded, and out of reach
  shown() { const d = SHED.doc; if (!d.parts.some(p => p.lock)) return d; const f = (c) => c && SH.hex(SH.mix(SH.rgb(c), SH.rgb(SPR.ground), 0.5)); return Object.assign({}, d, { parts: d.parts.map(p => p.lock ? Object.assign({}, p, { color: f(p.color), color2: f(p.color2), pat: undefined, ink: { w: 0.35, c: '#55585c' } }) : p) }); },
  // the camera of a view: the free one looks at the middle of the drawing (or of the piece that is being made)
  view(v) {
    if (v !== 'free') return v; const e = SHED.e, C = SH.camera(e.free), key = JSON.stringify([e.i, SHED.doc.parts.length]); if (e.midKey !== key) { const l = SHED.doc.parts.filter(p => !p.ghost && !p.cut && !p.paint); e.midKey = key; e.mid = l.length ? KIT.m3.centre(l) : [0, 0, 0]; e.zoom3 = Math.min(SHED.doc.zoom || 1, 4) * 0.86; }
    const z = e.zoom3 * (e.near || 1), m = e.mid; return { ...e.free, zoom: z, ox: -(C.r[0] * m[0] + C.r[1] * m[1] + C.r[2] * m[2]) * z, oy: -(C.u[0] * m[0] + C.u[1] * m[1] + C.u[2] * m[2]) * z };
  },
  vdoc(v) { return v.yaw === undefined ? SHED.doc : Object.assign({}, SHED.doc, { zoom: v.zoom }); },
  spot(q, p) { const v = SHED.view(q.v); return SHED.px(q, SH.project(SHED.vdoc(v), v, p)); },
  px: (q, s) => [(s[0] + 0.5) * q.D, (0.5 - s[1]) * q.D],
  // the box of a shape on a view, in the picture's units
  box(p, v0) {
    const v = SHED.view(v0), d = SHED.vdoc(v), z = d.zoom || 1; if (p.shape === 'stamp') { const c = SH.project(d, v, p.at), r = p.size[0] * z; return [c[0] - r, c[1] - r, c[0] + r, c[1] + r]; }
    const b = SH.prepare(Object.assign({}, d, { parts: [Object.assign({}, p, { mirror: false, cut: false, paint: false, hide: false, views: null, melt: 0 })] }), v).bodies[0]?.box; if (!b) return null;
    const ox = SH.offX(d, v), oy = SH.offY(d, v); return [b[0][0] * z + ox, b[0][1] * z + oy, b[1][0] * z + ox, b[1][1] * z + oy];
  },
  // the points of a tube or a flat drawing, in the world
  worldPts(p) { const M = SH.matrix(p.rot), k = p.shape === 'poly' ? [p.size[0] || 1, p.size[1] || 1] : [1, 1]; return p.pts.map(q => { const x = q[0] * k[0], y = q[1] * k[1], z = p.shape === 'poly' ? 0 : q[2] || 0; return [M[0] * x + M[1] * y + M[2] * z + p.at[0], M[3] * x + M[4] * y + M[5] * z + p.at[1], M[6] * x + M[7] * y + M[8] * z + (p.at[2] || 0)]; }); },
  over(q) {
    const x = q.o.getContext('2d'), p = SHED.part, e = SHED.e; x.clearRect(0, 0, q.D, q.D); q.h = null; if (!p) return;
    if (e.group || e.more.length) for (const o of SHED.mates()) { const b = SHED.box(o, q.v); if (!b) continue; const [ax, ay] = SHED.px(q, [b[0], b[3]]), [bx, by] = SHED.px(q, [b[2], b[1]]); x.strokeStyle = 'rgba(232,195,123,.35)'; x.strokeRect(ax, ay, bx - ax, by - ay); }
    const b = SHED.box(p, q.v); if (!b) return; const [ax, ay] = SHED.px(q, [b[0], b[3]]), [bx, by] = SHED.px(q, [b[2], b[1]]), [cx, cy] = SHED.spot(q, p.at);
    x.lineWidth = 1.5; x.strokeStyle = '#e8c37b'; x.setLineDash([5, 4]); x.strokeRect(ax, ay, bx - ax, by - ay); x.setLineDash([]);
    q.h = { size: [bx, by], turn: q.v === 'back' ? null : [(ax + bx) / 2, Math.max(9, ay - 22)], pts: [] };
    const dot = (X, Y, r, fill) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = '#1a1a1a'; x.stroke(); };
    dot(bx, by, 6, '#e8c37b'); if (q.h.turn) { x.beginPath(); x.moveTo((ax + bx) / 2, ay); x.lineTo(...q.h.turn); x.strokeStyle = '#e8c37b'; x.stroke(); dot(...q.h.turn, 6, '#26282c'); x.strokeStyle = '#e8c37b'; x.stroke(); }
    x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(cx - 5, cy); x.lineTo(cx + 5, cy); x.moveTo(cx, cy - 5); x.lineTo(cx, cy + 5); x.stroke();
    if (p.pts && (p.shape === 'tube' || q.v === 'side')) SHED.worldPts(p).forEach((w, i) => { const [X, Y] = SHED.spot(q, w); q.h.pts.push([X, Y]); x.fillStyle = i === e.point ? '#ff8a5a' : '#fff'; x.fillRect(X - 4, Y - 4, 8, 8); x.strokeStyle = '#1a1a1a'; x.strokeRect(X - 4, Y - 4, 8, 8); });
  },
  mates() { const p = SHED.part, m = SHED.e.more; return !p ? [] : m.length ? SHED.doc.parts.filter(o => o === p || m.includes(o.id)) : SHED.e.group && p.place ? SHED.doc.parts.filter(o => o.place === p.place && !o.lock) : [p]; },
  // one more shape, or only this one
  choose(id, more) { const e = SHED.e; e.point = -1; if (!more || !e.sel) { e.sel = id; e.more = []; return; } if (id === e.sel) { e.sel = e.more.shift() || null; return; } const i = e.more.indexOf(id); if (i >= 0) e.more.splice(i, 1); else e.more.push(id); },
  // the shapes that are one body with this one
  kin: (p) => p.shape === 'stamp' || p.shape === 'pic' || p.paint || p.cut || !p.body || p.body === '*' ? [p] : SHED.doc.parts.filter(o => o.body === p.body && !o.cut && !o.paint && o.shape !== 'stamp'),
  fuse() { const l = SHED.mates().filter(p => !['stamp', 'pic'].includes(p.shape) && !p.cut && !p.paint); if (l.length < 2) { $('stLibrary').textContent = PX.tx('Choose two or more shapes: Ctrl + click', 'Elige dos o más formas: Ctrl + clic'); return; } SHED.mark(); const b = l[0].body, mid = l.some(p => !p.mirror), size = Math.min(...l.map(p => Math.max(...p.size.filter(x => x > 0)))); for (const p of l) for (const o of SHED.kin(p)) { o.body = b; if (!(o.melt > 0.004)) o.melt = Math.round(Math.min(0.06, size * 0.35) * 1000) / 1000; if (mid && o.mirror) o.join = true; } SHED.draw(); },
  split() { const l = SHED.mates().flatMap(p => SHED.kin(p)); if (!l.length) return; SHED.mark(); for (const p of l) { p.body = p.id; p.melt = 0; delete p.join; } SHED.draw(); },
  across() { const l = SHED.mates(); if (!l.length) return; SHED.mark(); for (const p of l) { const q = KIT.flipZ(p, ''); q.mirror = p.mirror; delete q.split; Object.assign(p, q); } SHED.draw(); },
  // a step on a view, in the world (the front and the back are seen a little from above)
  world(v, dx, dy) { if (v === 'free') { const c = SH.camera(SHED.e.free), z = SHED.view(v).zoom; return [0, 1, 2].map(i => (c.r[i] * dx + c.u[i] * dy) / z); } const z = SHED.doc.zoom || 1, c = Math.max(0.4, Math.cos((SHED.doc.tilt || 0) * Math.PI / 180)); dx /= z; dy /= z; return v === 'side' ? [dx, dy, 0] : v === 'front' ? [0, dy / c, -dx] : [0, dy / c, dx]; },
  shift(x, y, z) { for (const o of SHED.mates()) o.at = [o.at[0] + x, o.at[1] + y, (o.at[2] || 0) + z]; },
  hands(q) {
    const e = SHED.e, at = (ev) => { const r = q.o.getBoundingClientRect(), X = (ev.clientX - r.left) * q.D / r.width, Y = (ev.clientY - r.top) * q.D / r.height; return [X, Y, X / q.D - 0.5, 0.5 - Y / q.D]; }, near = (a, X, Y, d) => a && Math.hypot(a[0] - X, a[1] - Y) < d;
    q.o.onpointerdown = (ev) => {
      const [X, Y, sx, sy] = at(ev), p = SHED.part, h = q.h; let mode = null, k = -1; q.o.setPointerCapture?.(ev.pointerId); document.getElementById('shedWin').focus();
      if (p && h) { k = h.pts.findIndex(a => near(a, X, Y, 9)); mode = k >= 0 ? 'point' : near(h.turn, X, Y, 11) ? 'turn' : near(h.size, X, Y, 11) ? 'size' : null; }
      if (mode === 'point') { e.point = k; }
      const free = q.v === 'free', V = SHED.view(q.v), many = ev.ctrlKey || ev.metaKey || ev.shiftKey, hit = mode || ev.button === 2 ? null : SH.at(Object.assign({}, SHED.vdoc(V), { parts: SHED.doc.parts.filter(o => !o.lock && (!o.cut || o.id === e.sel)) }), V, sx, sy);
      // the free view: the empty part turns the camera
      if (free && !mode && !hit) { const f0 = { ...e.free }; let went = false; q.o.onpointermove = (e2) => { const [A, B] = at(e2); if (Math.hypot(A - X, B - Y) > 2) went = true; e.free = { yaw: ((f0.yaw - (A - X) * 0.7) % 360 + 360) % 360, pitch: Math.max(-85, Math.min(85, f0.pitch + (B - Y) * 0.6)) }; SHED.soon(); }; q.o.onpointerup = q.o.onpointercancel = () => { q.o.onpointermove = q.o.onpointerup = null; if (!went && e.sel) { e.sel = null; e.more = []; SHED.draw(); } }; return; }
      if (hit && many) { SHED.choose(hit.id, true); SHED.draw(); return; }
      if (!mode) { if (!hit) { if (e.sel) { e.sel = null; e.more = []; SHED.draw(); } return; } mode = 'move'; if (hit.id !== e.sel && !e.more.includes(hit.id)) { e.sel = hit.id; e.more = []; e.point = -1; SHED.draw(); q = SHED.e.cs.find(o => o.v === q.v); q.o.setPointerCapture?.(ev.pointerId); } }
      const P = SHED.part, start = SHED.copy(SHED.mates()), c0 = SHED.spot(q, P.at), before = JSON.stringify({ i: e.i, doc: SHED.doc });
      // the other side of a mirrored shape moves the other way
      const flip = free ? (P.mirror && (() => { const a = SHED.spot(q, P.at), b = SHED.spot(q, [P.at[0], P.at[1], -(P.at[2] || 0)]); return Math.hypot(b[0] - X, b[1] - Y) < Math.hypot(a[0] - X, a[1] - Y); })() ? -1 : 1) : P.mirror && q.v !== 'side' && Math.abs(P.at[2] || 0) > 0.01 && Math.sign(q.v === 'front' ? -sx : sx) !== Math.sign(P.at[2]) ? -1 : 1; let moved = false;
      const move = (e2) => {
        const [A, B, ax, ay] = at(e2); if (!moved && Math.hypot(A - X, B - Y) < 2) return; moved = true;
        const w = SHED.world(q.v, ax - sx, ay - sy); w[2] *= flip; const now = SHED.mates();
        if (mode === 'move') now.forEach((o, i) => { o.at = [start[i].at[0] + w[0], start[i].at[1] + w[1], (start[i].at[2] || 0) + w[2]]; });
        if (mode === 'point') { const M = SH.matrix(P.rot), s0 = start.find(o => o.id === P.id), a = s0.pts[k], l = [M[0] * w[0] + M[3] * w[1] + M[6] * w[2], M[1] * w[0] + M[4] * w[1] + M[7] * w[2], M[2] * w[0] + M[5] * w[1] + M[8] * w[2]]; P.pts[k] = P.shape === 'poly' ? [a[0] + l[0] / (P.size[0] || 1), a[1] + l[1] / (P.size[1] || 1), ...(a.length > 2 ? [a[2]] : [])] : [a[0] + l[0], a[1] + l[1], (a[2] || 0) + l[2]]; }
        if (mode === 'size') { const f = Math.max(0.05, Math.hypot(A - c0[0], B - c0[1]) / Math.max(6, Math.hypot(X - c0[0], Y - c0[1]))); now.forEach((o, i) => SHED.scale(o, start[i], f, start.find(s => s.id === P.id).at)); }
        if (mode === 'turn') { let d = (Math.atan2(c0[1] - B, A - c0[0]) - Math.atan2(c0[1] - Y, X - c0[0])) * 180 / Math.PI; if (e2.shiftKey) d = Math.round(d / 15) * 15; now.forEach((o, i) => SHED.turn(o, start[i], d, q.v, start.find(s => s.id === P.id).at)); }
        SHED.soon();
      };
      q.o.onpointermove = move; q.o.onpointerup = q.o.onpointercancel = () => { q.o.onpointermove = q.o.onpointerup = null; if (moved) { e.undo.push(before); e.redo = []; } SHED.draw(); };
    };
  },
  scale(o, s, f, c) { o.at = [0, 1, 2].map(i => c[i] + ((s.at[i] || 0) - (c[i] || 0)) * f || 0); o.size = s.size.map((v, i) => s.shape === 'poly' && i < 2 ? v * f : v * f); if (s.shape === 'tube') o.pts = s.pts.map(q => q.map(v => v * f)); if (s.round) o.round = s.round * f; if (s.melt) o.melt = s.melt * f; },
  turn(o, s, d, v, c) { if (v === 'free') { const R = KIT.m3.around(SH.camera(SHED.e.free).t, d * Math.PI / 180), k = KIT.m3.MV(R, [s.at[0] - c[0], s.at[1] - c[1], (s.at[2] || 0) - (c[2] || 0)]); o.at = [c[0] + k[0], c[1] + k[1], (c[2] || 0) + k[2]]; o.rot = KIT.m3.angles(KIT.m3.MM(R, SH.matrix(s.rot))).map(x => Math.round(x * 10) / 10); return; } const a = d * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), r = (s.rot || [0, 0, 0]).slice(); if (v === 'side') { const x = s.at[0] - c[0], y = s.at[1] - c[1]; o.at = [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca, s.at[2] || 0]; r[0] = Math.round((r[0] + d) * 10) / 10; } else { const z = -((s.at[2] || 0) - (c[2] || 0)), y = s.at[1] - c[1]; o.at = [s.at[0], c[1] + z * sa + y * ca, (c[2] || 0) - (z * ca - y * sa)]; r[2] = Math.round(((r[2] || 0) + d) * 10) / 10; } o.rot = r; },

  // ------------------------------------------------------------ adding and removing
  async add(what) {
    const d = SHED.doc, p0 = SHED.part, z = d.zoom || 1, at = p0 ? [p0.at[0] + 0.03, p0.at[1] + 0.03, (p0.at[2] || 0) + 0.02] : SHED.e.at ? SHED.e.at.slice() : [-(d.ox || 0) / z, -(d.oy || 0) / z, 0.05], s = 0.1 / z, shape = what[0] === '#' ? 'stamp' : what;
    const p = { id: 'n' + Date.now().toString(36), place: SHED.e.only || 'added', shape, at, rot: [0, 0, 0], color: p0?.color || '#9a9a9a', ...(p0?.ck ? { ck: p0.ck } : {}) }; p.body = p.id; if (!p0 && SHED.e.colours) { const k = Object.keys(SHED.e.colours)[0]; p.ck = k; p.color = SHED.e.colours[k][0]; }
    if (SHED.e.sym && (d.views || []).length > 1) { p.mirror = true; if (Math.abs(p.at[2] || 0) < 0.03) p.at[2] = s * 1.1; }
    if (shape === 'stamp') Object.assign(p, { kind: what.slice(1), size: [s * 0.4, s * 0.4], at: [at[0], at[1], (p0?.at[2] || 0) + 0.12], color: '#141414', over: true, ck: undefined, name: SHED.tx(SHED.STAMP_T[what.slice(1)]) }, what === '#eye' ? { size: [s * 0.6, s * 0.6], color: '#5b8bbf', color2: '#f4f4f4', e: { shape: 'round', pupil: 'round', iris: 0.6, open: 0.95 } } : what === '#maw' ? { size: [s, s * 0.6], color: '#40141a', color2: '#f4f4f4', color4: '#c4605c', e: { teeth: 'sharp', n: 5, curve: 0.3 } } : {});
    else { p.name = SHED.tx(SHED.SHAPE_T[shape]); p.size = { ball: [s, s, s], egg: [s, s * 0.75, s * 0.75], capsule: [s * 2, s * 0.4, s * 0.4], cone: [s * 2, s * 0.5, 0.002], box: [s, s * 0.6, s * 0.4], cyl: [s, s * 0.6, s * 0.6], ring: [s * 0.8, s * 0.8, s * 0.2], poly: [1, 1, 0.02], tube: [s * 0.35, s * 0.15, 0] }[shape]; if (shape === 'egg') p.taper = 0.25; if (shape === 'poly') p.pts = [[-s, -s * 0.7], [0, s], [s, -s * 0.7]]; if (shape === 'tube') p.pts = [[-s, 0, 0], [0, s * 0.7, 0], [s, 0, 0]]; }
    if (shape === 'pic') { const src = await SPR.pickDrawing(); if (!src) { SHED.draw(); return null; } const im = SH.pics.get(src); Object.assign(p, { src, size: [s * 1.5, s * 1.5 * (im ? im.h / im.w : 1)], line: false, name: '🖌 ' + src.split('/').pop() }); }
    SHED.mark(); d.parts.push(p); SHED.e.sel = p.id; SHED.e.more = []; SHED.e.point = -1; SHED.draw(); return p;
  },
  twin() { const ps = SHED.mates(); if (!ps.length) return; SHED.mark(); const tag = 'c' + Date.now().toString(36).slice(-4), same = new Map(ps.map(p => [p.body, p.body + tag])), one = ps.length === 1; let first = null; for (const p of SHED.copy(ps)) { const own = p.body === p.id || !one; p.id += tag; if (own) p.body = same.get(p.body); if (!one && !SHED.e.only) p.place += tag; p.at = [p.at[0] + 0.03, p.at[1] + 0.03, p.at[2] || 0]; SHED.doc.parts.push(p); first = first || p; } SHED.e.sel = first.id; SHED.e.more = []; SHED.draw(); },
  remove() { const ids = new Set(SHED.mates().map(p => p.id)); if (!ids.size) return; SHED.mark(); SHED.doc.parts = SHED.doc.parts.filter(p => !ids.has(p.id)); SHED.e.sel = null; SHED.e.more = []; SHED.draw(); },

  // ------------------------------------------------------------ the panel of the chosen shape
  props(box) {
    const p = SHED.part, d = SHED.doc, e = SHED.e, T = PX.tx, btn = (label, key, fn, tip) => { const b = el('button', 'mini', label); b.dataset.key = 'she#' + key; b.onclick = fn; if (tip) b.title = tip; return b; };
    const sl = (host, label, get, put, lo, hi, step, key) => { let first = true; const go = (x) => { if (first) { SHED.mark(); first = false; } put(x); SHED.soon(); }; host.appendChild(SPR.slider(label, lo, hi, Math.round(get() * 1e4) / 1e4, step, go, (x) => { go(x); SHED.draw(); }, 'she#' + key)); };
    const ch = (host, label, on, key, put) => { const l = el('label', 'small shedch'); l.append(PX.check(on, 'she#' + key, (v) => { SHED.mark(); put(v); SHED.draw(); }), ' ' + label); host.appendChild(l); }, set = (fn) => { SHED.mark(); fn(); SHED.draw(); }, sec = (title) => { const s = el('div', 'shedsec'); s.appendChild(el('div', 'stsub', title)); box.appendChild(s); return s; };
    const color = (host, label, val, key, put) => { const l = el('label', 'sprcol'), i = el('input'); i.type = 'color'; i.value = SH.hex(SH.rgb(val)); i.dataset.key = 'she#' + key; let first = true; i.oninput = () => { if (first) { SHED.mark(); first = false; } put(i.value); SHED.soon(); }; i.onchange = () => { if (first) SHED.mark(); put(i.value); SHED.draw(); }; l.append(i, ' ' + label); host.appendChild(l); };
    if (!p && e.only) { const s = sec(T('A piece made by hand', 'Una pieza hecha a mano')); for (const x of [T('Add a shape with the buttons on the left. Drag it on any picture: the others follow.', 'Añade una forma con los botones de la izquierda. Arrástrala en cualquier imagen: las demás la siguen.'), T('Here on this side you deform it: size, bend, twist, thinner at one end, fatter in the middle.', 'En este lado la deformas: tamaño, curva, torsión, más fina en una punta, más gorda en el medio.'), T('Ctrl + click chooses several; 🔗 Fuse makes them one body.', 'Ctrl + clic elige varias; 🔗 Fundir las hace un solo cuerpo.'), T('The faded part is the rest of the drawing: it is only there to look at.', 'Lo apagado es el resto del dibujo: solo está para mirar.')]) s.appendChild(el('div', 'small dim', '• ' + x)); return; }
    if (!p) {
      const s = sec(T('The whole picture', 'La imagen entera')); s.appendChild(el('div', 'small dim', T('Click a shape on the picture or in the list.', 'Haz clic en una forma de la imagen o de la lista.')));
      s.appendChild(PX.row(el('div'), T('look', 'estilo'), PX.sel(SH.LOOKS.map(l => [l, SPR.tx(SPR.LOOK_T[l])]), d.look || 'game', 'she#look', (v) => set(() => { d.look = v; }))));
      sl(s, T('size of all', 'tamaño de todo'), () => d.zoom || 1, (x) => { const q = x / (d.zoom || 1); d.zoom = x; for (const k of ['ox', 'oy', 'fy', 'by']) d[k] = (d[k] || 0) * q; }, 0.2, 4, 0.01, 'zoom');
      sl(s, T('left / right', 'izquierda / derecha'), () => d.ox || 0, (x) => { d.ox = x; }, -0.6, 0.6, 0.005, 'ox'); sl(s, T('up / down', 'arriba / abajo'), () => d.oy || 0, (x) => { const q = x - (d.oy || 0); d.oy = x; d.fy = (d.fy || 0) + q; d.by = (d.by || 0) + q; }, -0.6, 0.6, 0.005, 'oy');
      if ((d.views || []).length > 1) sl(s, T('front and back seen from above (degrees)', 'frente y espalda vistos desde arriba (grados)'), () => d.tilt || 0, (x) => { d.tilt = x; }, 0, 80, 1, 'tilt');
      sl(s, T('line', 'línea'), () => d.lineOwn ?? d.line ?? 1, (x) => { d.line = d.lineOwn = x; }, 0, 4, 0.05, 'line'); sl(s, T('shadow', 'sombra'), () => d.shadeOwn ?? d.shade ?? 1, (x) => { d.shade = d.shadeOwn = x; }, 0, 2, 0.05, 'shade');
      return;
    }
    const h = sec(''); h.firstChild.remove(); const nm = PX.txt(p.name || '', '', 'she#name', (v) => set(() => { p.name = v; }), '150px'); const r = el('div', 'whrow'); r.append(nm, btn('⧉', 'copy', () => SHED.twin(), 'Ctrl+D'), btn('⭐', 'keepPart', () => SLIB.keepPart(), T('keep it in my library, for all my mods', 'guardarla en mi biblioteca, para todos mis mods')), btn('🗑', 'del', () => SHED.remove(), T('Delete', 'Supr'))); h.appendChild(r);
    if (e.group || e.more.length) h.appendChild(el('div', 'small dim', T(`Moving ${SHED.mates().length} shapes together.`, `Se mueven ${SHED.mates().length} formas a la vez.`)));
    if (p.shape === 'stamp') h.appendChild(PX.sel(SH.STAMPS.map(k => [k, SHED.tx(SHED.STAMP_T[k])]), p.kind, 'she#stamp', (v) => set(() => { p.kind = v; if (v === 'eye' && !p.e) Object.assign(p, { e: { shape: 'round', pupil: 'round', iris: 0.6, open: 0.95 }, color2: '#f4f4f4' }); if (v === 'maw' && !p.e?.teeth) Object.assign(p, { e: { teeth: 'sharp', n: 5, curve: 0.3 }, color2: '#f4f4f4' }); })));
    else if (p.shape === 'pic') h.appendChild(btn('🖌 ' + T('another drawing…', 'otro dibujo…'), 'src', async () => { const src = await SPR.pickDrawing(); if (src) set(() => { p.src = src; }); }));
    else h.appendChild(PX.sel([...SHED.ROUND, ...SHED.LONG].includes(p.shape) ? ['ball', 'egg', 'capsule', 'cone', 'box', 'cyl', 'ring'].map(k => [k, SHED.tx(SHED.SHAPE_T[k])]) : [[p.shape, SHED.tx(SHED.SHAPE_T[p.shape])]], p.shape, 'she#shape', (v) => set(() => SHED.become(p, v))));
    // size and place
    const s1 = sec(T('Size', 'Tamaño')); SHED.SIZE_T[p.shape].forEach((n, i) => sl(s1, SHED.tx(n), () => p.size[i] ?? p.size[1] ?? 0.05, (x) => { p.size[i] = x; }, p.shape === 'poly' && i < 2 ? 0.1 : 0, p.shape === 'poly' && i < 2 ? 3 : Math.max(0.4, (p.size[i] || 0) * 1.6), p.shape === 'poly' && i < 2 ? 0.01 : 0.002, 'size' + i));
    const s2 = sec(T('Place and turn', 'Sitio y giro')); [['→', 0], ['↑', 1], [T('towards you', 'hacia ti'), 2]].forEach(([n, i]) => sl(s2, n, () => p.at[i] || 0, (x) => { p.at[i] = x; }, -0.9, 0.9, 0.005, 'at' + i));
    [[T('turn', 'giro'), 0], ...(p.shape === 'stamp' || p.shape === 'pic' ? [] : [[T('turn sideways', 'giro de lado'), 1], [T('roll', 'rodar'), 2]])].forEach(([n, i]) => sl(s2, n, () => p.rot?.[i] || 0, (x) => { p.rot = p.rot || [0, 0, 0]; p.rot[i] = x; }, -180, 180, 1, 'rot' + i));
    // form
    const s3 = sec(T('Form', 'Forma')), F = [];
    if ([...SHED.ROUND, ...SHED.LONG].includes(p.shape)) F.push(['bend', ['bend', 'curva'], -1, 1, 0]); if (!p.pts && p.shape !== 'stamp' && p.shape !== 'pic') F.push(['bend2', ['bend to its side', 'curva hacia su lado'], -1, 1, 0], ['bulge', ['thin or fat in the middle', 'fino o gordo en el medio'], -0.75, 1.5, 0], ['twist', ['twist (degrees)', 'torsión (grados)'], -360, 360, 0]); if (['ball', 'egg', 'box', 'cyl'].includes(p.shape)) F.push(['taper', ['narrower at one end', 'más estrecho en una punta'], -0.95, 0.95, 0]); if (p.shape === 'box') F.push(['skew', ['slanted', 'inclinado'], -1.5, 1.5, 0]); if (['box', 'poly', 'cyl'].includes(p.shape)) F.push(['round', ['round corners', 'esquinas redondas'], 0, 0.1, 0.008]); if (p.shape === 'poly') F.push(['bevel', ['sharp edge (blade)', 'filo (hoja)'], 0, 0.1, 0]); if (['capsule', 'cone'].includes(p.shape)) F.push(['squash', ['wide', 'ancho hacia ti'], 0.2, 4, 1]);
    for (const [k, l, lo, hi, def] of F) sl(s3, SHED.tx(l), () => p[k] ?? def, (x) => { p[k] = x; }, lo, hi, k === 'twist' ? 1 : hi - lo > 1 ? 0.01 : (hi - lo) / 200, k);
    if (p.shape === 'stamp' && p.e) { const E = p.e, pick = (label, k, l) => s3.appendChild(PX.row(el('div'), label, PX.sel(l.map(q => [q[0], SHED.tx([q[1], q[2]])]), E[k] || l[0][0], 'she#e#' + k, (v) => set(() => { E[k] = v; })))), num = (label, k, lo, hi, def, st = 0.01) => sl(s3, label, () => E[k] ?? def, (x) => { E[k] = x; }, lo, hi, st, 'e#' + k);
      if (p.kind === 'eye') { for (const k in KIT.EYE_LISTS) pick(SHED.tx(KIT.EYE_LISTS[k].t), k, KIT.EYE_LISTS[k].v); num(T('how open', 'cuánto se abre'), 'open', 0.2, 1, 1); num(T('angry or sad', 'enfado o pena'), 'slant', -0.8, 0.8, 0); num(T('lower lid', 'párpado de abajo'), 'low', 0, 0.5, 0); num(T('iris', 'iris'), 'iris', 0, 1.2, 0.6); num(T('looking', 'mirada'), 'look', -0.5, 0.5, 0); num(T('the light in it', 'su brillo'), 'glint', 0, 2, 1); }
      if (p.kind === 'maw') { pick(T('teeth', 'dientes'), 'teeth', [['', 'none', 'ninguno'], ['sharp', 'sharp', 'afilados'], ['flat', 'flat', 'planos'], ['two', 'two fangs', 'dos colmillos']]); num(T('how many', 'cuántos'), 'n', 2, 12, 5, 1); num(T('how long', 'largo'), 'tl', 0.1, 1.2, 0.6); num(T('smiles', 'sonríe'), 'curve', -1, 1, 0); ch(s3, T('a tongue', 'una lengua'), !!E.tongue, 'e#tongue', (v) => { E.tongue = v; }); } }
    if (p.shape === 'poly') ch(s3, T('curved between the corners', 'curvo entre las esquinas'), !!p.curve, 'curve', (v) => { p.curve = v; });
    if (p.pts) { const w = el('div', 'whrow'), i = e.point >= 0 ? e.point : p.pts.length - 2; w.append(btn('＋ ' + T('a point', 'un punto'), 'ptAdd', () => set(() => { const a = p.pts[Math.max(0, i)], b = p.pts[(Math.max(0, i) + 1) % p.pts.length]; p.pts.splice(Math.max(0, i) + 1, 0, [0, 1, 2].map(j => ((a[j] || 0) + (b[j] || 0)) / 2).slice(0, p.shape === 'poly' ? 2 : 3)); e.point = Math.max(0, i) + 1; })), btn('－ ' + T('this point', 'este punto'), 'ptDel', () => { if (p.pts.length > (p.shape === 'poly' ? 3 : 2) && e.point >= 0) set(() => { p.pts.splice(e.point, 1); e.point = -1; }); }), el('span', 'small dim', T('drag the small squares', 'arrastra los cuadritos'))); s3.appendChild(w); }
    if (p.shape !== 'stamp' && p.shape !== 'pic') {
      const bodies = new Map(); for (const o of d.parts) if (o !== p && o.body && o.shape !== 'stamp' && o.shape !== 'pic') if (!bodies.has(o.body)) bodies.set(o.body, o.name || o.id);
      s3.appendChild(PX.row(el('div'), p.cut ? T('hole in', 'agujero en') : T('one body with', 'un cuerpo con'), PX.sel([[p.id, p.cut ? '—' : T('nothing (its own line around)', 'nada (su propia línea alrededor)')], ...(p.cut ? [['*', T('everything', 'todo')]] : []), ...bodies], p.body === '*' || bodies.has(p.body) ? p.body : p.id, 'she#body', (v) => set(() => { p.body = v; }))));
      if (!p.cut && bodies.has(p.body)) sl(s3, T('how much they melt', 'cuánto se funden'), () => p.melt || 0, (x) => { p.melt = x; }, 0, 0.25, 0.002, 'melt');
      ch(s3, T('it is a hole (it cuts)', 'es un agujero (corta)'), !!p.cut, 'cut', (v) => { p.cut = v; if (v && p.body === p.id) p.body = '*'; if (!v && p.body === '*') p.body = p.id; if (v) p.paint = false; });
      if (!p.cut) ch(s3, T('only paints what it touches', 'solo pinta lo que toca'), !!p.paint, 'paint', (v) => { p.paint = v; });
    } else if (p.shape === 'pic') { ch(s3, T('turned round', 'del revés'), !!p.flip, 'flip', (v) => { p.flip = v; }); ch(s3, T('give it the colour below', 'darle el color de abajo'), !!p.tintIt, 'tintIt', (v) => { p.tintIt = v; }); }
    if ((d.views || []).length > 1) { ch(s3, T('on both sides (mirrored)', 'en los dos lados (reflejado)'), !!p.mirror, 'mirror', (v) => { p.mirror = v; }); const w = el('div', 'small'); w.append(T('seen from', 'se ve desde') + ' '); for (const v of d.views) { const l = el('label', 'shedch'), on = !p.views || p.views.includes(v); l.append(PX.check(on, 'she#view#' + v, (x) => set(() => { const now = new Set(p.views || d.views); if (x) now.add(v); else now.delete(v); p.views = now.size === d.views.length ? undefined : [...now]; })), ' ' + SHED.tx({ side: ['side', 'lado'], front: ['front', 'frente'], back: ['back', 'espalda'] }[v]) + ' '); w.appendChild(l); } s3.appendChild(w); }
    // colour
    const s4 = sec(T('Colour', 'Color')), w4 = el('div', 'whrow'); s4.appendChild(w4); color(w4, T('colour', 'color'), p.color, 'color', (v) => { for (const o of SHED.mates()) if (o === p || o.shape !== 'stamp') { o.color = v; delete o.ck; } });
    if (e.colours && p.shape !== 'pic') { const w5 = el('div', 'whrow'); w5.appendChild(el('span', 'small', T('those of the drawing', 'los del dibujo'))); for (const k in e.colours) { const b = el('button', 'mini shedpal' + (p.ck === k ? ' active' : ''), ''); b.style.background = e.colours[k][0]; b.title = SHED.tx(e.colours[k][1]) + T(': changes with the palette', ': cambia con la paleta'); b.dataset.key = 'she#pal#' + k; b.onclick = () => set(() => { for (const o of SHED.mates()) if (o === p || o.shape !== 'stamp') { o.ck = k; o.color = e.colours[k][0]; delete o.dim; } }); w5.appendChild(b); } s4.appendChild(w5); }
    if (p.shape === 'stamp') { color(w4, T('second', 'segundo'), p.color2 || '#f2f2f2', 'color2', (v) => { p.color2 = v; delete p.ck2; }); return; } if (p.shape === 'pic') { SHED.inkBox(box, sec, sl, ch, color, set, btn); return; }
    ch(s4, T('flows into another colour', 'pasa a otro color'), !!p.color2, 'grad', (v) => { if (v) { p.color2 = SH.hex(SH.rgb(p.color).map(x => x * 0.6)); p.grad = p.grad || { axis: 'y', from: -0.2, to: 0.7 }; } else delete p.color2; });
    if (p.color2) { color(w4, T('the other', 'el otro'), p.color2, 'color2', (v) => { p.color2 = v; }); p.grad = p.grad || { axis: 'y', from: -0.2, to: 0.7 }; s4.appendChild(PX.sel([['y', T('downwards', 'hacia abajo')], ['x', T('along', 'a lo largo')], ['z', T('towards you', 'hacia ti')]], p.grad.axis || 'y', 'she#gradAxis', (v) => set(() => { p.grad.axis = v; }))); sl(s4, T('starts', 'empieza'), () => p.grad.from ?? -0.2, (x) => { p.grad.from = x; }, -1, 1, 0.02, 'gradFrom'); sl(s4, T('ends', 'acaba'), () => p.grad.to ?? 0.6, (x) => { p.grad.to = x; }, -1, 1, 0.02, 'gradTo'); }
    const pk = p.pat?.kind || 'none'; s4.appendChild(PX.row(el('div'), T('pattern', 'dibujo'), PX.sel(SH.PATTERNS.map(k => [k, SPR.tx(SPR.PAT_T[k])]), pk, 'she#pat', (v) => set(() => { p.pat = v === 'none' ? undefined : Object.assign({ amount: 0.5, scale: 0.05 }, p.pat, { kind: v }); }))));
    if (pk !== 'none') { color(w4, T('pattern', 'dibujo'), p.pat.color || '#33302c', 'patColor', (v) => { p.pat.color = v; }); sl(s4, T('how much', 'cuánto'), () => p.pat.amount ?? 0.5, (x) => { p.pat.amount = x; }, 0, 1, 0.01, 'patAmount'); sl(s4, T('how big', 'tamaño'), () => p.pat.scale ?? 0.05, (x) => { p.pat.scale = x; }, 0.006, 0.3, 0.002, 'patScale'); s4.appendChild(btn('🎲 ' + T('another one like it', 'otro parecido'), 'patSeed', () => set(() => { p.pat.seed = Math.floor(Math.random() * 1e4); }))); }
    sl(s4, T('shine', 'brillo'), () => p.shine ?? 0.25, (x) => { p.shine = x; }, 0, 1, 0.02, 'shine'); ch(s4, T('flat (almost no shadow)', 'plano (casi sin sombra)'), !!p.flat, 'flat', (v) => { p.flat = v; }); SHED.inkBox(box, sec, sl, ch, color, set, btn);
    const s5 = sec(T('Edge', 'Borde')), ek = p.edge?.kind || 'smooth'; s5.appendChild(PX.sel(SH.EDGES.map(k => [k, SHED.tx(SHED.EDGE_T[k])]), ek, 'she#edge', (v) => set(() => { p.edge = v === 'smooth' ? undefined : Object.assign({ amount: 0.018, size: 0.045 }, p.edge, { kind: v }); })));
    if (ek !== 'smooth') { sl(s5, T('how much', 'cuánto'), () => p.edge.amount, (x) => { p.edge.amount = x; }, 0, 0.08, 0.001, 'edgeAmount'); sl(s5, T('how big', 'tamaño'), () => p.edge.size, (x) => { p.edge.size = x; }, 0.008, 0.2, 0.002, 'edgeSize'); }
  },
  // ------------------------------------------------------------ the outline of a shape (or of its whole piece, when whole pieces are chosen)
  inkBox(box, sec, sl, ch, color, set, btn) {
    const p = SHED.part, T = PX.tx, pic = p.shape === 'pic', all = () => SHED.mates().filter(o => o.shape !== 'stamp'), k = SH.ink(p), s = sec('✒ ' + T('Outline', 'Contorno')), put = (key, v, who = all()) => { for (const o of who) { o.ink = Object.assign({}, o.ink, { [key]: v }); if (v === undefined) delete o.ink[key]; if (!Object.keys(o.ink).length) delete o.ink; } };
    ch(s, T('with an outline', 'con contorno'), pic ? !!p.line : p.line !== false, 'pline', (v) => { for (const o of all()) o.line = o.shape === 'pic' ? v : v ? undefined : false; }); if (pic ? !p.line : p.line === false) return;
    ch(s, T('also where it lies over the others', 'también donde tapa a las demás'), k.in > 0, 'inkin', (v) => put('in', v ? 1 : 0));
    sl(s, T('thickness', 'grosor'), () => SH.ink(p).w, (x) => put('w', x), 0, 4, 0.05, 'inkw'); const w = el('div', 'whrow'); s.appendChild(w); color(w, T('its colour', 'su color'), k.c || SHED.doc.lineColor || '#121212', 'inkc', (v) => put('c', v));
    if (p.ink) w.appendChild(btn('↺', 'inkback', () => set(() => { for (const o of all()) delete o.ink; }), T('like the rest', 'como las demás')));
    w.appendChild(btn(T('all the shapes like this', 'todas las formas así'), 'inkall', () => set(() => { const now = SH.ink(p); for (const o of SHED.doc.parts) if (o.shape !== 'stamp' && !o.ghost && !o.cut) o.ink = { ...now }; }), T('the same outline for the whole drawing', 'el mismo contorno para todo el dibujo')));
  },
  // a shape becomes another one of about the same size
  become(p, v) { const long = ['capsule', 'cone'], a = long.includes(p.shape), b = long.includes(v), s = p.shape === 'ring' ? [p.size[0], p.size[1], p.size[1]] : p.size, M = SH.matrix(p.rot); if (a && !b) { const L = s[0]; p.at = p.at.map((x, i) => x + M[i * 3] * L / 2); p.size = [L / 2 + s[1], s[1], s[1]]; } else if (!a && b) { const L = s[0] * 2; p.at = p.at.map((x, i) => x - M[i * 3] * L / 2); p.size = [L, s[1], v === 'cone' ? 0.002 : s[1]]; } else if (a && b) p.size = [s[0], s[1], v === 'cone' ? 0.002 : s[1]]; if (v === 'ring') p.size = [s[0], s[0], s[0] * 0.25]; else if (p.shape === 'ring') p.size = s.slice(); p.shape = v; p.taper = v === 'egg' ? 0.25 : undefined; },
};
