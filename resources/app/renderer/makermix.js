// THE PICTURE MIXER (plan 4, K6): YOU draw some heads, horns, tails, bodies..., the mixer puts them together.
// How it works: "Make my sheets" writes one PNG for each kind of part (Art\mixer\creature_head.png...), with boxes to draw in and small
// crosses that say where the pieces join. You draw with any program, save, and come back: every box with something in it is a
// piece the dice can use. The crosses are erased when the sheet is read, and they can be moved (a cross moved = a neck moved).
// Greys take the first colour of the palette and pure reds the second one; any other colour stays as you drew it.
// Each mixer is a kit (like spritekit*.js), so lock, 12 at once, mix two, use it on a card, move the shapes... all work.
//   MIX.load(kind)   reads the sheets        MIX.demo(kind)   fills them (only in memory) with simple samples
'use strict';

const MIX = {
  // the colours of the crosses: "here this piece joins" and "here goes the ..." (in the order of the parts)
  OWN: [255, 0, 254], MARKS: [[1, 255, 254], [255, 254, 1], [1, 255, 2]], LEFT: 54, TOP: 18, CELLS: [32, 48, 64, 96, 128], cell: 64,
  // slot: [id, on, how many boxes, t, order(side, front, back), own joint(side, front, back), where the next ones go { slot: (side, front, back) }]
  KINDS: {
    creature: {
      icon: '🐾', t: ['My drawings: a creature', 'Mis dibujos: una criatura'], views: ['side', 'front', 'back'], fits: ['animal'], folder: 'Pawn/Animal',
      slots: [
        { id: 'body', n: 4, t: ['Body', 'Cuerpo'], order: [0, 0, 0], at: [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], next: { head: [[0.82, 0.38], [0.5, 0.36], [0.5, 0.3]], tail: [[0.14, 0.45], [0.5, 0.4], [0.5, 0.6]] } },
        { id: 'tail', on: 'body', n: 6, none: 1, t: ['Tail', 'Cola'], order: [-2, -2, 2], at: [[0.9, 0.5], [0.5, 0.9], [0.5, 0.15]] },
        { id: 'head', on: 'body', n: 6, t: ['Head', 'Cabeza'], order: [1, 1, -1], at: [[0.22, 0.6], [0.5, 0.7], [0.5, 0.7]], next: { horns: [[0.5, 0.22], [0.5, 0.2], [0.5, 0.2]] } },
        { id: 'horns', on: 'head', n: 6, none: 1, t: ['Horns, ears, hair', 'Cuernos, orejas, pelo'], order: [2, 2, -2], at: [[0.5, 0.85], [0.5, 0.85], [0.5, 0.85]] },
      ],
    },
    weapon: {
      icon: '🔫', t: ['My drawings: a weapon', 'Mis dibujos: un arma'], views: ['side'], fits: ['rangedWeapon', 'meleeWeapon'], folder: 'Item/Weapon',
      slots: [
        { id: 'body', n: 6, t: ['Middle (or handle)', 'Centro (o mango)'], order: [0], at: [[0.5, 0.5]], next: { front: [[0.88, 0.45]], rear: [[0.12, 0.5]], top: [[0.5, 0.32]] } }, { id: 'front', on: 'body', n: 6, t: ['Front (barrel or blade)', 'Delante (cañón u hoja)'], order: [-1], at: [[0.08, 0.5]] },
        { id: 'rear', on: 'body', n: 6, none: 1, t: ['Back (stock or pommel)', 'Detrás (culata o pomo)'], order: [-1], at: [[0.92, 0.4]] }, { id: 'top', on: 'body', n: 6, none: 1, t: ['On top (sight, gem)', 'Encima (mira, gema)'], order: [1], at: [[0.5, 0.88]] },
      ],
    },
    mask: {
      icon: '🎭', t: ['My drawings: a mask or a hat', 'Mis dibujos: una máscara o un sombrero'], views: ['side', 'front', 'back'], fits: ['apparel'], folder: 'Item/Apparel', still: 1, under: 1,
      slots: [
        { id: 'base', n: 6, t: ['Shape', 'Forma'], order: [0, 0, 0], at: [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]], next: { eyes: [[0.66, 0.52], [0.5, 0.52], [0.5, 0.52]], mouth: [[0.66, 0.68], [0.5, 0.68], [0.5, 0.68]], top: [[0.5, 0.26], [0.5, 0.26], [0.5, 0.26]] } },
        { id: 'eyes', on: 'base', n: 6, none: 1, t: ['Eyes', 'Ojos'], order: [1, 1, -3], at: [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]] }, { id: 'mouth', on: 'base', n: 6, none: 1, t: ['Mouth', 'Boca'], order: [2, 2, -3], at: [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]] }, { id: 'top', on: 'base', n: 6, none: 1, t: ['On top', 'Encima'], order: [-1, -1, 1], at: [[0.5, 0.85], [0.5, 0.85], [0.5, 0.85]] },
      ],
    },
    plant: {
      icon: '🌿', t: ['My drawings: a plant', 'Mis dibujos: una planta'], views: ['side'], fits: ['plant'], folder: 'Plant',
      slots: [{ id: 'stem', n: 6, t: ['Stem or trunk', 'Tallo o tronco'], order: [0], at: [[0.5, 0.5]], next: { leaves: [[0.5, 0.55]], flower: [[0.5, 0.2]] } }, { id: 'leaves', on: 'stem', n: 6, none: 1, t: ['Leaves', 'Hojas'], order: [-1], at: [[0.5, 0.6]] }, { id: 'flower', on: 'stem', n: 6, none: 1, t: ['Flower or fruit', 'Flor o fruto'], order: [1], at: [[0.5, 0.6]] }],
    },
    symbol: {
      icon: '🔯', t: ['My drawings: a symbol or an object', 'Mis dibujos: un símbolo o un objeto'], views: ['side'], fits: ['ability', 'gene', 'hediff', 'xenotype', 'item', 'drug', 'food', 'medicine'], folder: 'Icon',
      slots: [{ id: 'frame', n: 6, t: ['Behind (frame, bottle, box)', 'Detrás (marco, botella, caja)'], order: [0], at: [[0.5, 0.5]], next: { sign: [[0.5, 0.5]], detail: [[0.5, 0.18]] } }, { id: 'sign', on: 'frame', n: 6, none: 1, t: ['Middle', 'Centro'], order: [1], at: [[0.5, 0.5]] }, { id: 'detail', on: 'frame', n: 6, none: 1, t: ['Detail', 'Detalle'], order: [2], at: [[0.5, 0.5]] }],
    },
  },
  VIEW_T: { side: ['side', 'lado'], front: ['front', 'frente'], back: ['back', 'espalda'] }, data: {}, demoOn: {}, raw: {}, problems: {},
  file: (kind, slot) => `${S.project}\\Art\\mixer\\${kind}_${slot}.png`, dir: () => `${S.project}\\Art\\mixer`, hex: (c) => SH.hex(c), near: (d, k, c) => d[k + 3] > 180 && Math.abs(d[k] - c[0]) < 4 && Math.abs(d[k + 1] - c[1]) < 4 && Math.abs(d[k + 2] - c[2]) < 4,

  // ------------------------------------------------------------------------------------------------ the sheets
  /** One empty sheet: boxes, names and crosses. */
  sheet(kind, sl, cell) {
    const K = MIX.KINDS[kind], c = document.createElement('canvas'); c.width = MIX.LEFT + sl.n * (cell + 1) + 1; c.height = MIX.TOP + K.views.length * (cell + 1) + 1; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#55585e'; x.font = '10px sans-serif';
    for (let i = 0; i < sl.n; i++) x.fillText(String(i + 1), MIX.LEFT + i * (cell + 1) + cell / 2 - 2, 12); K.views.forEach((v, j) => x.fillText(K.views.length > 1 ? PX.tx(...MIX.VIEW_T[v]) : '', 4, MIX.TOP + j * (cell + 1) + cell / 2 + 4));
    x.fillStyle = MIX.hex(MIX.OWN); for (let i = 0; i <= sl.n; i++) x.fillRect(MIX.LEFT + i * (cell + 1), MIX.TOP, 1, c.height - MIX.TOP); for (let j = 0; j <= K.views.length; j++) x.fillRect(MIX.LEFT, MIX.TOP + j * (cell + 1), c.width - MIX.LEFT, 1);
    const arm = cell >= 96 ? 3 : 2, cross = (i, j, p, col) => { const px = MIX.LEFT + 1 + i * (cell + 1) + Math.floor(p[0] * cell), py = MIX.TOP + 1 + j * (cell + 1) + Math.floor(p[1] * cell); x.fillStyle = MIX.hex(col); x.fillRect(px - arm, py, arm * 2 + 1, 1); x.fillRect(px, py - arm, 1, arm * 2 + 1); };
    for (let i = 0; i < sl.n; i++) K.views.forEach((v, j) => { if (sl.on) cross(i, j, sl.at[j], MIX.OWN); Object.values(sl.next || {}).forEach((at, m) => cross(i, j, at[j], MIX.MARKS[m])); }); return c;
  },
  /** Writes the sheets that are not there yet (never over a drawing). */
  async write(kind, cell) { let n = 0; for (const sl of MIX.KINDS[kind].slots) { const f = MIX.file(kind, sl.id); if (await api.exists(f)) continue; await api.writeBase64(f, MIX.sheet(kind, sl, cell || MIX.cell).toDataURL('image/png').split(',')[1]); n++; } return n; },
  /** Cuts a sheet into its pieces. im = { w, h, data } */
  cut(kind, sl, im) {
    const K = MIX.KINDS[kind], cell = (im.w - MIX.LEFT - 1) / sl.n - 1; if (!Number.isInteger(cell) || cell < 8 || im.h !== MIX.TOP + K.views.length * (cell + 1) + 1) return { bad: 1, cells: [] }; const out = [];
    for (let i = 0; i < sl.n; i++) {
      const c = { id: sl.id + (i + 1), views: {} }; K.views.forEach((v, j) => {
        const d = new Uint8ClampedArray(cell * cell * 4), X = MIX.LEFT + 1 + i * (cell + 1), Y = MIX.TOP + 1 + j * (cell + 1); for (let y = 0; y < cell; y++) d.set(im.data.subarray(((Y + y) * im.w + X) * 4, ((Y + y) * im.w + X + cell) * 4), y * cell * 4);
        const cols = [MIX.OWN, ...MIX.MARKS], hit = cols.map(() => []), gone = new Uint8Array(cell * cell); for (let p = 0; p < cell * cell; p++) for (let m = 0; m < cols.length; m++) if (MIX.near(d, p * 4, cols[m])) { hit[m].push([p % cell, Math.floor(p / cell)]); gone[p] = 1; d[p * 4 + 3] = 0; }
        // the hole of a cross is painted with what is around it
        for (let r = 0; r < 4; r++) { const add = []; for (let p = 0; p < cell * cell; p++) { if (!gone[p]) continue; const x = p % cell, y = Math.floor(p / cell), n = new Map(); let k = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if ((!a && !b) || x + a < 0 || y + b < 0 || x + a >= cell || y + b >= cell) continue; const q = ((y + b) * cell + x + a) * 4; if (d[q + 3] > 90) { k++; const key = d[q] << 16 | d[q + 1] << 8 | d[q + 2]; n.set(key, (n.get(key) || 0) + 1); } } if (k >= 5) add.push([p, [...n].sort((a, b) => b[1] - a[1])[0][0]]); } for (const [p, key] of add) { d[p * 4] = key >> 16; d[p * 4 + 1] = key >> 8 & 255; d[p * 4 + 2] = key & 255; d[p * 4 + 3] = 255; gone[p] = 0; } }
        const mid = (l) => { const o = []; for (const [x, y] of l) { const g = o.find(q => Math.abs(q.x - x) < 8 && Math.abs(q.y - y) < 8); if (g) { g.l = Math.min(g.l, x); g.r = Math.max(g.r, x); g.u = Math.min(g.u, y); g.b = Math.max(g.b, y); g.x = (g.l + g.r) / 2; g.y = (g.u + g.b) / 2; } else o.push({ x, y, l: x, r: x, u: y, b: y }); } return o.map(q => [Math.round(q.x), Math.round(q.y)]); };
        let ink = 0; for (let p = 3; p < d.length; p += 4) if (d[p] > 90) ink++; const spots = {}; Object.entries(sl.next || {}).forEach(([slot, at], m) => { spots[slot] = mid(hit[m + 1]); if (!spots[slot].length) spots[slot] = [at[j].map(q => Math.floor(q * cell))]; });
        if (ink >= 4) c.views[v] = { w: cell, h: cell, data: d, own: sl.on ? mid(hit[0])[0] || sl.at[j].map(q => Math.floor(q * cell)) : sl.at[j].map(q => Math.floor(q * cell)), spots };
      }); if (Object.keys(c.views).length) out.push(c);
    } return { cell, cells: out };
  },
  async image(b64) { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data }; },
  /** Reads the sheets again. Returns true when something changed. */
  async load(kind) {
    if (MIX.demoOn[kind] || !S.project) { if (!MIX.data[kind]) MIX.fill(kind); return false; } const K = MIX.KINDS[kind], raw = {}, D = {}; MIX.problems[kind] = [];
    for (const sl of K.slots) { const f = MIX.file(kind, sl.id); raw[sl.id] = await api.exists(f) ? await api.readBase64(f) : ''; } const key = S.project + JSON.stringify(raw); if (MIX.raw[kind] === key && MIX.data[kind]) return false;
    for (const sl of K.slots) { if (!raw[sl.id]) { D[sl.id] = { cells: [], missing: 1 }; continue; } try { D[sl.id] = MIX.cut(kind, sl, await MIX.image(raw[sl.id])); } catch (e) { D[sl.id] = { bad: 1, cells: [] }; } if (D[sl.id].bad) MIX.problems[kind].push(sl); }
    MIX.raw[kind] = key; MIX.data[kind] = D; MIX.fill(kind); return true;
  },
  // the pieces become the kinds of each place of the kit
  fill(kind) {
    const K = MIX.KINDS[kind], kit = KIT.get('mix' + kind); for (const k of [...SH.pics.keys()]) if (k.startsWith(`mix:${kind}/`)) SH.pics.delete(k);
    for (const sl of K.slots) { const pl = kit.places.find(p => p.id === sl.id), cells = MIX.data[kind]?.[sl.id]?.cells || []; pl.kinds = [...cells.map(c => ({ id: c.id, t: [`${sl.t[0].split(' (')[0]} ${c.id.slice(sl.id.length)}`, `${sl.t[1].split(' (')[0]} ${c.id.slice(sl.id.length)}`], p: { s: [1, 1, 'size', 'tamaño'] }, b: (p, G) => G.items.filter(q => q.slot === sl.id).map(q => q.part) })), ...(sl.none || !cells.length ? [{ id: 'none', t: cells.length ? ['none', 'nada'] : ['(nothing drawn yet)', '(todavía sin dibujar)'], w: cells.length ? 0.35 : 1 }] : [])]; }
  },
  cellOf: (kind, slot, id) => MIX.data[kind]?.[slot]?.cells.find(c => c.id === id),

  // ------------------------------------------------------------------------------------------------ putting them together
  tone(v, col) { if (v <= 165) return col.map(q => q * v / 165); const k = (v - 165) / 90 * 0.75; return col.map(q => q + (255 - q) * k); },
  /** The picture of a piece in its colours; its name says everything, so it can always be made again. */
  pic(src) {
    if (SH.pics.has(src)) return SH.pics.get(src); const [kind, slot, id, view, one, two] = src.slice(4).split('/'), im = MIX.cellOf(kind, slot, id)?.views[view]; if (!im) return null; const d = new Uint8ClampedArray(im.data), a = one ? SH.rgb('#' + one) : null, b = two ? SH.rgb('#' + two) : null;
    if (a || b) for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], c = d[i + 2], hi = Math.max(r, g, c), lo = Math.min(r, g, c); let o = null; if (hi - lo <= 14) { if (a) o = MIX.tone((hi + lo) / 2, a); } else if (b && r === hi && r - g > 40 && Math.abs(g - c) <= 16) { o = b.map(q => q * r / 255); const k = (g + c) / 510 * 0.8; o = o.map(q => q + (255 - q) * k); } if (o) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } }
    const pic = { w: im.w, h: im.h, data: d }; SH.pics.set(src, pic); return pic;
  },
  /** Where each piece goes, in pixels: joints on joints. */
  layout(kind, v) {
    const K = MIX.KINDS[kind], col = v.colour?.c || {}, cx = (h) => /^#[0-9a-f]{6}$/i.test(h || '') ? h.slice(1).toLowerCase() : '', items = [], L = {}; let cell = MIX.cell;
    K.views.forEach((view, j) => {
      const put = (slot, X, Y) => {
        const sl = K.slots.find(q => q.id === slot), x = v[slot], c = x && MIX.cellOf(kind, slot, x.k); if (!c || x.own) return; const from = c.views[view] ? view : Object.keys(c.views)[0]; if (!c.views[view] && view === 'back' && ['eyes', 'mouth'].includes(slot)) return;
        const im = c.views[from], s = x.p?.s || 1, w = Math.max(1, Math.round(im.w * s)), h = Math.max(1, Math.round(im.h * s)); cell = Math.max(cell, im.w); const x0 = Math.round(X - (im.own[0] + 0.5) * s), y0 = Math.round(Y - (im.own[1] + 0.5) * s); items.push({ slot, view, x0, y0, w, h, im, s, order: sl.order[j], src: `mix:${kind}/${slot}/${c.id}/${from}/${cx(col.one)}/${cx(col.two)}` });
        for (const n of K.slots.filter(q => q.on === slot)) for (const p of im.spots[n.id] || []) put(n.id, x0 + (p[0] + 0.5) * s, y0 + (p[1] + 0.5) * s);
      }; put(K.slots[0].id, 0, 0);
    });
    // the size of the picture: what is really painted, on all the sides (a mask keeps its place on the head)
    const ink = (q) => { const o0 = q.im.ink; if (o0) return [q.x0 + o0[0] * q.s, q.y0 + o0[1] * q.s, q.x0 + o0[2] * q.s, q.y0 + o0[3] * q.s]; const o = [1e9, 1e9, -1e9, -1e9]; for (let y = 0; y < q.im.h; y++) for (let x = 0; x < q.im.w; x++) if (q.im.data[(y * q.im.w + x) * 4 + 3] > 90) { o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x + 1); o[3] = Math.max(o[3], y + 1); } q.im.ink = o; return [q.x0 + o[0] * q.s, q.y0 + o[1] * q.s, q.x0 + o[2] * q.s, q.y0 + o[3] * q.s]; };
    let size = cell; const boxes = items.map(q => [q.view, ink(q)]), all = (l, i) => i < 2 ? Math.min(...l.map(b => b[1][i])) : Math.max(...l.map(b => b[1][i])); let midY = 0; if (!K.still && boxes.length) { size = Math.max(all(boxes, 3) - all(boxes, 1), ...K.views.map(w => { const l = boxes.filter(b => b[0] === w); return l.length ? all(l, 2) - all(l, 0) : 0; })); size = Math.max(16, Math.ceil((size + 2) / 8) * 8); midY = Math.round((all(boxes, 3) + all(boxes, 1)) / 2); }
    for (const w of K.views) { const l = boxes.filter(b => b[0] === w); L[w] = K.still || !l.length ? 0 : Math.round((all(l, 2) + all(l, 0)) / 2); }
    const kit = KIT.get('mix' + kind); items.forEach((q) => { const X = (q.x0 + q.w / 2 - L[q.view]) / size, Y = -(q.y0 + q.h / 2 - midY) / size, z = q.order * 0.02 + items.indexOf(q) * 0.0005; MIX.pic(q.src); q.part = { shape: 'pic', src: q.src, at: q.view === 'side' ? [X, Y, z] : q.view === 'front' ? [z, Y, -X] : [-z, Y, X], rot: [0, 0, 0], size: [q.w / 2 / size, q.h / 2 / size], line: false, views: [q.view] }; }); return { items, size };
  },
  count(kind) { const K = MIX.KINDS[kind], n = K.slots.map(sl => [sl, MIX.data[kind]?.[sl.id]?.cells.length || 0]); return { n, all: n.reduce((a, [sl, c]) => a * Math.max(1, c + (sl.none && c ? 1 : 0)), n[0][1] ? 1 : 0) }; },

  // ------------------------------------------------------------------------------------------------ samples, to see how it works before drawing
  demo(kind) {
    const K = MIX.KINDS[kind], D = {}, cell = 64, rnd = NameGen.rng(11), g = (v) => `rgb(${v},${v},${v})`, red = '#c83c3c';
    for (const sl of K.slots) {
      const c = MIX.sheet(kind, sl, cell), x = c.getContext('2d'), marks = x.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < Math.min(sl.n, 4); i++) K.views.forEach((v, j) => {
        const X = MIX.LEFT + 1 + i * (cell + 1), Y = MIX.TOP + 1 + j * (cell + 1), blob = (cx, cy, rx, ry, col) => { x.fillStyle = '#17171a'; x.beginPath(); x.ellipse(X + cx, Y + cy, rx + 2, ry + 2, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(X + cx, Y + cy, rx, ry, 0, 0, 7); x.fill(); }, a = sl.at[j][0] * cell, b = sl.at[j][1] * cell; x.save(); x.beginPath(); x.rect(X, Y, cell, cell); x.clip();
        if (['body', 'base', 'stem', 'frame'].includes(sl.id)) { if (kind === 'weapon') blob(32, 32, 20 + i * 2, 7 + i, g(150)); else if (kind === 'plant') { blob(32, 40, 2 + i, 20, g(120)); } else blob(32, kind === 'mask' ? 34 : 34, (v === 'side' && kind === 'creature' ? 22 : 15) + i, 13 + i * 2, g(160)); } else if (sl.id === 'head') { const top = sl.next.horns[j][1] * cell, mid = (b + top) / 2; blob(32, mid, 10 + i, (b - top) / 2, g(180)); if (v !== 'back') for (const e of v === 'side' ? [6] : [-4, 4]) blob(32 + e, mid - 2, 1.5, 1.5, '#17171a'); }
        else if (['tail', 'rear'].includes(sl.id)) blob(v === 'side' ? a - 9 : a, v === 'side' ? b : b + (v === 'front' ? -9 : 9), v === 'side' ? 9 : 3 + i, v === 'side' ? 3 + i : 9, g(130)); else if (sl.id === 'front') blob(a + 18, b, 18, 2 + i, g(110)); else if (sl.id === 'horns' || sl.id === 'top') { for (const s of [-1, 1]) blob(a + s * (3 + i * 2), b - 6, 2, 7, red); } else if (sl.id === 'leaves') { for (const s of [-1, 1]) blob(a + s * 11, b - 4 - i * 2, 9, 4, g(170)); } else blob(a, b, 5 + i, 5 + i, red); x.restore();
      });
      // the crosses stay on top, as if you had drawn around them
      const now = x.getImageData(0, 0, c.width, c.height), cols = [MIX.OWN, ...MIX.MARKS]; for (let p = 0; p < now.data.length; p += 4) if (cols.some(q => MIX.near(marks.data, p, q))) for (let k = 0; k < 4; k++) now.data[p + k] = marks.data[p + k]; D[sl.id] = MIX.cut(kind, sl, { w: c.width, h: c.height, data: now.data });
    } rnd(); MIX.data[kind] = D; MIX.demoOn[kind] = 1; MIX.problems[kind] = []; MIX.raw[kind] = null; MIX.fill(kind);
  },

  // ------------------------------------------------------------------------------------------------ the kits and their windows
  PALETTES: [
    { t: ['as you drew it', 'como lo dibujaste'], w: 3, keep: 1, tags: [], c: { one: '', two: '' } }, ...[['moss', 'musgo', '#7c9a58', '#d9b84a', ['plant', 'swamp', 'life']], ['ash', 'ceniza', '#8d8f94', '#b0463a', ['fire', 'dark', 'stone']], ['snow', 'nieve', '#d3dee4', '#6aa0c0', ['cold', 'calm']], ['mud', 'barro', '#94704c', '#d8c39a', ['beast', 'wood']], ['night', 'noche', '#4b5170', '#c9a8e8', ['dark', 'mind', 'scary', 'alien']], ['rust', 'óxido', '#a4603a', '#5d6b70', ['rusty', 'machine']], ['blood', 'sangre', '#9a3b3b', '#ead9c0', ['blood', 'fierce']], ['gold', 'oro', '#d0a544', '#7a2f3a', ['royal', 'sun', 'holy']], ['sea', 'mar', '#4d8a96', '#e8d9a0', ['water', 'fast']], ['toxic', 'tóxico', '#a4b53c', '#6b3f86', ['poison', 'fungus', 'insect']], ['rose', 'rosa', '#c98a96', '#6d8f6a', ['love', 'social', 'food']], ['steel', 'acero', '#a9b2ba', '#d98a3a', ['machine', 'space', 'strong']]].map(([a, b, one, two, tags]) => ({ t: [a, b], w: 1, tags, c: { one, two } }))],
  kit(kind) {
    const K = MIX.KINDS[kind], id = 'mix' + kind, hat = KIT.get('hat');
    return { id, icon: K.icon, mix: kind, t: K.t, views: K.views, size: (v) => MIX.layout(kind, v).size, frame: (v) => MIX.layout(kind, v), fixed: true, tilt: 0, line: 1, multi: 'Graphic_Multi', patOn: ['nothing'], colours: { one: ['the greys', 'los grises'], two: ['the reds', 'los rojos'] }, palettes: MIX.PALETTES, under: K.under && hat?.under ? (d, view) => hat.under('', view) : undefined, places: K.slots.map(sl => ({ id: sl.id, t: sl.t, kinds: [{ id: 'none', t: ['(nothing drawn yet)', '(todavía sin dibujar)'], w: 1 }] })) };
  },
  bar(kind, st) {
    const K = MIX.KINDS[kind], tx = PX.tx, d = el('div', 'mixbar'), n = MIX.count(kind), row = el('div', 'whrow'), btn = (label, key, fn, tip) => { const b = el('button', 'mini', label); b.dataset.key = 'mk#mix#' + key; b.onclick = async () => { b.disabled = true; await fn(); MAKER.draw(); }; if (tip) b.title = tip; row.appendChild(b); return b; }, missing = K.slots.some(sl => MIX.data[kind]?.[sl.id]?.missing) || MIX.demoOn[kind], reroll = () => MIX.reroll(kind);
    if (missing) { row.append(el('span', 'small', tx('box of', 'casilla de')), PX.sel(MIX.CELLS.map(c => [String(c), c + ' px']), String(MIX.cell), 'mk#mix#cell', (v) => { MIX.cell = +v; })); btn('📄 ' + tx('Make my sheets', 'Hacer mis hojas'), 'make', async () => { MIX.demoOn[kind] = 0; await MIX.write(kind); await MIX.load(kind); reroll(); await MIX.open(); }, tx('PNG files with boxes to draw in, in Art\\mixer', 'Archivos PNG con casillas para dibujar, en Art\\mixer')); }
    if (!MIX.demoOn[kind] && !K.slots.every(sl => MIX.data[kind]?.[sl.id]?.missing)) { btn('📂 ' + tx('Open the folder', 'Abrir la carpeta'), 'open', () => MIX.open()); btn('🔄 ' + tx('Read them again', 'Leerlas otra vez'), 'read', async () => { MIX.raw[kind] = null; await MIX.load(kind); reroll(); }, tx('It also happens by itself when you come back to this window', 'También pasa solo cuando vuelves a esta ventana')); }
    btn(MIX.demoOn[kind] ? tx('Leave the samples', 'Dejar las muestras') : '👀 ' + tx('Try it with samples', 'Probar con muestras'), 'demo', async () => { if (MIX.demoOn[kind]) { MIX.demoOn[kind] = 0; MIX.data[kind] = null; await MIX.load(kind); } else MIX.demo(kind); reroll(); });
    d.append(row, el('div', 'small', n.n.map(([sl, c]) => `${Builder.tx(sl.t).split(' (')[0]} ${c}/${sl.n}`).join(' · ') + (n.all ? `  →  ${tx(`${n.all.toLocaleString()} different ones, without counting the colours`, `${n.all.toLocaleString()} distintas, sin contar los colores`)}` : '')));
    if (!n.all) d.appendChild(el('div', 'small dim', tx('You draw the parts, it puts them together. 1) Make the sheets. 2) Draw inside the boxes with any program (Aseprite, Krita, Paint…): a box for each part, a row for each side. The small crosses say where the pieces join: draw over them or move them. 3) Save and come back. Greys take the first colour of the palette, pure reds the second; other colours stay as they are.', 'Tú dibujas las partes y él las junta. 1) Haz las hojas. 2) Dibuja dentro de las casillas con cualquier programa (Aseprite, Krita, Paint…): una casilla por parte, una fila por cada lado. Las crucecitas dicen dónde se unen las piezas: dibuja encima o muévelas. 3) Guarda y vuelve. Los grises toman el primer color de la paleta y los rojos puros el segundo; los demás colores se quedan como están.')));
    for (const sl of MIX.problems[kind] || []) d.appendChild(el('div', 'small bad', tx(`The sheet of "${sl.t[0]}" has changed its size, so its boxes cannot be found. Keep the size of the file.`, `La hoja de "${sl.t[1]}" ha cambiado de tamaño y no se encuentran sus casillas. Conserva el tamaño del archivo.`))); return d;
  },
  // after reading: what is not there any more (or was not there yet) is rolled again
  reroll(kind) { const s = MAKER.s, keep = {}; for (const sl of MIX.KINDS[kind].slots) { const v = s.res[sl.id]; if (v && (v.own || MIX.cellOf(kind, sl.id, v.k))) keep[sl.id] = v; else delete s.lock[sl.id]; } MAKER.roll(MAKER.cur, s); Object.assign(s.res, keep); MAKER.batch = null; },
  open: () => typeof S !== 'undefined' && S.settings?.test ? null : api.openPath(MIX.dir()),
  start() {
    KIT.more = Object.keys(MIX.KINDS).map(k => MIX.kit(k)); for (const kit of KIT.more) {
      const K = MIX.KINDS[kit.mix], r = SPR.recipe(kit); SPR.FOLDER[kit.id] = K.folder; for (const f of K.fits) (SPR.FOR[f] = SPR.FOR[f] || []).push(kit.id); r.group = 'mix'; r.d = ['You draw the parts; it combines them.', 'Tú dibujas las partes; él las combina.']; r.prepare = async () => { await MIX.load(kit.mix); }; const head = r.head; r.head = (res, st) => { const h = el('div'); h.append(MIX.bar(kit.mix, st), head(res, st)); return h; }; const make = r.make; r.make = (res, st) => { const root = K.slots[0].id; if (!res._docs && !res[root]?.own && !MIX.cellOf(kit.mix, root, res[root]?.k)) throw new Error(PX.tx('Nothing is drawn yet: make the sheets and draw at least one box of the first one.', 'Todavía no hay nada dibujado: haz las hojas y dibuja al menos una casilla de la primera.')); return make(res, st); };
      r.options = r.options.filter(o => ['big', 'look'].includes(o.id)).map(o => o.id === 'look' ? { ...o, values: [['', ['as you drew it', 'como lo dibujaste']], ['pixel', ['pixel art', 'pixel art']]] } : o); MAKER.recipes.push(r); }
    // back from the drawing program: read what changed
    window.addEventListener('focus', async () => { const kind = MAKER.cur?.kit?.mix; if (!kind || !document.getElementById('makerWin') || MIX.demoOn[kind]) return; if (await MIX.load(kind)) { MIX.reroll(kind); MAKER.draw(); } });
  },
};
MIX.start();
