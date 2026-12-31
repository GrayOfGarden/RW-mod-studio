// THE SHEET OF WHAT JOINS BY ITSELF (kit "joined", spritekit16.js): puts the 16 pieces where the game looks for them (a grid of 4 × 4, the first one below on the
// left, with a margin round each piece where the drawing goes on) and shows a small house with it in the window, so that all the joints are seen at once.
'use strict';

const WALL = {
  // the house of the window: # = a piece
  MAP: ['#######.#', '#..#..#.#', '#..#..###', '####..#..', '#.....#.#', '###.###..'],
  joint(map, x, y) { const on = (a, b) => map[b]?.[a] === '#'; return (on(x, y - 1) ? 1 : 0) + (on(x + 1, y) ? 2 : 0) + (on(x, y + 1) ? 4 : 0) + (on(x - 1, y) ? 8 : 0); },
  /** The sheet as a canvas. list = the 16 pictures of SPR.pics; size = pixels of a cell with its margin. */
  sheet(list, size, change = (d) => d, wide) {
    const c = SPR.canvas(size * 4), x = c.getContext('2d'); let mid = null;
    for (let i = 0; i < 16; i++) { const t = SPR.canvas(size); SPR.paint(t, change(SPR.real(list[i].doc)), list[i].view, { base: Math.min(256, list[i].doc.size || size) }); x.drawImage(t, (i % 4) * size, (3 - Math.floor(i / 4)) * size); if (i === 15) mid = t; }
    // where four walls make a square the game fills the hole with the colour it finds at (0.5, 0.6) of the sheet: the one of the top
    if (wide) { const q = mid.getContext('2d').getImageData(Math.round(size * 0.5), Math.round(size * 0.42), 1, 1).data, n = size * 4, w = size * 0.13; x.clearRect(n / 2 - w / 2, n * 0.4 - w / 2, w, w); x.fillStyle = `rgba(${q[0]},${q[1]},${q[2]},${q[3] / 255})`; x.fillRect(n / 2 - w / 2, n * 0.4 - w / 2, w, w); }
    return c;
  },
  png: (list, size, kit, res, change) => WALL.sheet(list, size, change, kit.wide(res)).toDataURL('image/png').split(',')[1],
  paths(base, res) { const kit = KIT.get('joined'); return { files: [{ path: base + '_Atlas', i: 0, sheet: true }, { path: base + '_MenuIcon', i: 10 }], tex: base + '_Atlas', cls: 'Graphic_Single', set: [['uiIconPath', base + '_MenuIcon'], ['graphicData/linkType', kit.wide(res) ? 'CornerFiller' : 'Basic']] }; },
  /** On a card: a fence stays a fence and a cable a cable; only what does not join yet, or joins on its four sides, changes with the shape. */
  set(list) { const q = Builder.view.find(Builder.desc.root, 'graphicData/linkType'), now = (q ? (q.present ? q.value : q.inherited) : '') || 'None'; return list.filter(x => x[0] !== 'graphicData/linkType' || ['None', 'Basic', 'CornerFiller'].includes(now)); },
  // ------------------------------------------------------------ the window
  /** The house on a canvas, from 16 small canvases. */
  lay(c, cells, map = WALL.MAP) { const w = map[0].length, h = map.length, q = Math.floor(Math.min(c.width / w, c.height / h)), x = c.getContext('2d'), ox = (c.width - q * w) / 2, oy = (c.height - q * h) / 2; x.clearRect(0, 0, c.width, c.height); for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (map[b][a] === '#') { const s = cells[WALL.joint(map, a, b)]; if (s) x.drawImage(s, s.width / 8, s.height / 8, s.width * 0.75, s.height * 0.75, ox + a * q, oy + b * q, q, q); } },
  /** Draws the pieces with the helpers and then the house. Resolves when it is there. */
  async draw(c, kit, res, opt = {}, quick, map) {
    const my = c.wall = (c.wall || 0) + 1, m = map || WALL.MAP, q = Math.min(quick ? 48 : 128, Math.ceil(c.width / m[0].length * 1.34)), list = SPR.spots(kit, res), need = new Set(); m.forEach((r, b) => [...r].forEach((k, a) => k === '#' && need.add(WALL.joint(m, a, b)))); const cells = {};
    await Promise.all([...need].map(i => { const t = cells[i] = SPR.canvas(q); return DRAW.put(t, { kit, res, opt, ...list[i] }, { ss: quick ? 1 : 2, live: true }); })); if (c.wall !== my) return false; WALL.lay(c, cells, m); return true;
  },
  /** A small house for the windows of the makers, not drawn again when nothing changed. */
  seen: new Map(),
  show(res, opt, w, key, map) { const m = map || WALL.MAP, c = SPR.canvas(w * 1.5), id = JSON.stringify([res, opt, w, m], (k, v) => k === '_docs' ? undefined : v), old = WALL.seen.get(id); c.height = Math.round(c.width * m.length / m[0].length); c.style.width = w + 'px'; c.style.background = SPR.ground; c.style.borderRadius = '6px'; c.dataset.key = key; if (old) c.getContext('2d').drawImage(old, 0, 0); else WALL.draw(c, KIT.get('joined'), res, opt, false, m).then(ok => { if (ok) { if (WALL.seen.size > 40) WALL.seen.clear(); WALL.seen.set(id, c); c.dataset.done = '1'; } }); return c; },
};
