// REPLACE A PICTURE OF THE GAME (plan 6, A4): the mod brings a picture with the same path as one of the game (or of another mod), and the game
// shows ours. No card and no patch are needed. The button of the overview opens a window: find the picture, and then draw it with shapes, paint
// over it, choose a PNG or use a sprite of this mod. The sides the game has (south, north, east, west) and the picture that says where it takes
// the colour of its material (…_m, …_southm) are written as the game expects them.
//   REPL.group(path) -> { stem, files: [{ path, side, mask }], source }   |   REPL.write(group, { main, south, north, east, west }, { colour })
'use strict';

const REPL = {
  SIDES: ['south', 'north', 'east', 'west'],
  T: { south: ['front', 'de frente'], north: ['back', 'de espaldas'], east: ['to the right', 'a la derecha'], west: ['to the left', 'a la izquierda'], '': ['the picture', 'la imagen'] },
  file: (path) => `${S.project}\\Textures\\${path.replace(/\//g, '\\')}.png`,
  /** "Things/A/Bed_southm" -> its stem, its side, and whether it is a mask. */
  parse(path, all) {
    const has = (p) => all.has(p.toLowerCase()); let m = /^(.*)_(south|north|east|west)(m?)$/i.exec(path); if (m) return { stem: m[1], side: m[2].toLowerCase(), mask: !!m[3] };
    m = /^(.*)_m$/.exec(path); if (m && has(m[1])) return { stem: m[1], side: '', mask: true }; return { stem: path, side: '', mask: false };
  },
  folder: async (dir) => (await api.brain('pictures', { folder: dir, limit: 100000 }).catch(() => [])) || [],
  async group(path) {
    const dir = path.split('/').slice(0, -1).join('/'), list = (await REPL.folder(dir)).filter(x => !x.dir), all = new Set(list.map(x => x.path.toLowerCase())), me = REPL.parse(path, all), files = list.map(x => ({ path: x.path, source: x.source, ...REPL.parse(x.path, all) })).filter(x => x.stem.toLowerCase() === me.stem.toLowerCase());
    // the other ones like it: HayA, HayB, HayC (the game shows any of them), or a pile that grows (_a, _b, _c)
    const base = /^(.*?)(_?[A-Za-z]|_?\d+)$/.exec(me.stem.split('/').pop())?.[1], stems = [...new Set(list.map(x => REPL.parse(x.path, all)).filter(x => !x.mask).map(x => x.stem))], like = base ? stems.filter(s => { const n = s.split('/').pop(); return s !== me.stem && n.startsWith(base) && /^(_?[A-Za-z]|_?\d+)$/.test(n.slice(base.length)); }) : [];
    return { stem: me.stem, files, source: files[0]?.source || '', like, name: me.stem.split('/').pop() };
  },
  shown: (list) => { const all = new Set(list.map(x => x.path.toLowerCase())), seen = new Set(); return list.filter(x => { if (x.dir) return true; const q = REPL.parse(x.path, all); if (q.mask || seen.has(q.stem)) return false; seen.add(q.stem); return true; }).map(x => x.dir ? x : { ...x, stem: REPL.parse(x.path, all).stem }); },
  /** The ones this mod already replaces: [{ stem, file }]. */
  async mine() {
    const root = S.project + '\\Textures\\', l = ((await api.list(S.project + '\\Textures', '.png').catch(() => [])) || []).map(f => f.slice(root.length).replace(/\\/g, '/').replace(/\.png$/i, '')), out = new Map(), dirs = new Map();
    for (const p of l) { const d = p.split('/').slice(0, -1).join('/'); if (!dirs.has(d)) { const g = (await REPL.folder(d)).filter(x => !x.dir && x.source !== 'project' && x.source !== S.modName); dirs.set(d, new Set(g.map(x => x.path.toLowerCase()))); } const all = dirs.get(d); if (!all.has(p.toLowerCase())) continue; const q = REPL.parse(p, all); if (!q.mask && !out.has(q.stem)) out.set(q.stem, { stem: q.stem, file: REPL.file(p) }); }
    return [...out.values()];
  },
  image: async (b64) => { const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('picture')); i.src = 'data:image/png;base64,' + b64; }); return i; },
  game: async (path) => (await api.brain('gameTexture', { path, exact: true }).catch(() => null)),

  // ------------------------------------------------------------------------------------------------ writing
  /** pics = pictures (image or canvas) by side; what is missing is taken from the one that looks more like it. colour = the game goes on giving it the colour of its material. */
  async write(g, pics, o = {}) {
    const any = pics.main || pics.south || pics.east || pics.north || Object.values(pics)[0], of = { '': pics.main || pics.south || any, south: pics.south || pics.main || any, north: pics.north || pics.main || any, east: pics.east || pics.main || any, west: pics.west || pics.east || pics.main || any }, done = [];
    for (const stem of [g.stem, ...(o.like ? g.like : [])]) {
      const q = stem === g.stem ? g : await REPL.group(g.files[0].path.replace(g.stem, stem)).catch(() => null); if (!q) continue;
      for (const f of q.files) {
        if (f.mask) continue; const src = of[f.side], w = Math.min(2048, src.width), h = Math.min(2048, src.height), c = SPR.canvas(w); c.width = w; c.height = h; const x = c.getContext('2d'); if (f.side === 'west' && !pics.west && pics.east) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(src, 0, 0, w, h);
        await api.writeBase64(REPL.file(f.path), c.toDataURL('image/png').split(',')[1]); done.push(f.path);
        // where the game puts the colour of the material: red = there, black = nowhere
        const m = q.files.find(z => z.mask && z.side === f.side); if (m) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = o.colour ? '#ff0000' : '#000000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; await api.writeBase64(REPL.file(m.path), c.toDataURL('image/png').split(',')[1]); done.push(m.path); }
      }
    }
    Overview.thumbs.clear(); return done;
  },
  /** The game's picture comes back: ours is taken out of the mod. */
  async back(g) { for (const f of g.files) if (await api.exists(REPL.file(f.path))) await api.deleteFile(REPL.file(f.path)); Overview.thumbs.clear(); },
  step: (g, fn) => Safety.step(PX.tx(`replace ${g.name}`, `sustituir ${g.name}`), fn),

  // ------------------------------------------------------------------------------------------------ the four ways
  target: (g, o) => ({ kind: 'replace', base: `Replaced/${g.stem}`, label: g.name, group: g, how: o }),
  async shapes(g, o) {
    const f = SPR.shapeFile(`Replaced/${g.stem}`), T = REPL.target(g, o), old = await api.exists(f) ? JSON.parse(await api.read(f)) : null; if (old && KIT.get(old.kit)) return MAKER.open('spr_' + old.kit, { state: SPR.stateOf(old), target: T }); return SPR.choose(T);
  },
  /** The sprite maker has drawn it (sprites.js, put): from its folder of trials to the place of the game's. */
  async made(kit, T, w) {
    const pics = {}, side = (p) => /_(south|north|east|west)$/i.exec(p)?.[1].toLowerCase() || 'main'; for (const f of w.files) { const k = side(f.path), i = await REPL.image(await api.readBase64(REPL.file(f.path))); if (!pics[k]) pics[k] = i; }
    const done = await REPL.write(T.group, pics, T.how); for (const f of w.files) for (const p of [f.path, f.path + 'm', f.path + '_m']) if (/^Replaced\//.test(p) && await api.exists(REPL.file(p))) await api.deleteFile(REPL.file(p)); REPL.say(T.group, done); return done;
  },
  async paint(g) {
    const S3 = g.files.filter(f => !f.mask && f.side), load = async (f) => { const p = REPL.file(f.path), b = await api.exists(p) ? await api.readBase64(p) : (await REPL.game(f.path))?.png; return b ? REPL.image(b) : null; }, cv = (i, n) => { const c = SPR.canvas(n); c.getContext('2d').drawImage(i, 0, 0, n, n); return c; };
    WS.show('art'); await new Promise(r => setTimeout(r, 60));
    if (S3.length >= 3) {
      const by = {}; for (const f of S3) by[f.side] = await load(f); const first = by.south || by.east || by.north, n = Math.min(1024, first.width); await Art.newSides({ mode: 'animal', size: n, animal: '', exportPath: g.stem }); Art.addLayerFromCanvas(cv(first, n), g.name); const l = Art.state.doc.layers[Art.state.doc.active]; if (by.east) l.cels[1] = cv(by.east, n); if (by.north) l.cels[2] = cv(by.north, n);
    } else { const f = g.files.find(q => !q.mask), i = await load(f), c = SPR.canvas(i.width); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); Art.newDoc(i.width, i.height, g.name); Art.addLayerFromCanvas(c, g.name); Art.state.lastExport = f.path; }
    Art.setTool('brush'); $('stLibrary').textContent = PX.tx('Paint over it and use Export: it takes the place of the one of the game. Do not change the path.', 'Pinta encima y usa Exportar: ocupa el lugar de la del juego. No cambies la ruta.');
  },
  async png(g, o, path) {
    path = path || await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png', 'jpg', 'jpeg', 'webp'] }] }); if (!path) return null; const m = /^(.*)_(south|north|east|west)(\.\w+)$/i.exec(path), pics = {};
    if (m) for (const s of REPL.SIDES) { const p = `${m[1]}_${s}${m[3]}`; if (await api.exists(p)) pics[s] = await REPL.image(await api.readBase64(p)); } if (!Object.keys(pics).length) pics.main = await REPL.image(await api.readBase64(path));
    let done; await REPL.step(g, async () => { done = await REPL.write(g, pics, o); }); REPL.say(g, done); return done;
  },
  /** One of the sprites of this mod (spritemine.js), with its sides. */
  async sprite(g, o, x) {
    const pics = {}, root = x.tex; for (const s of REPL.SIDES) if (await api.exists(REPL.file(`${root}_${s}`))) pics[s] = await REPL.image(await api.readBase64(REPL.file(`${root}_${s}`))); if (!Object.keys(pics).length) pics.main = await REPL.image(await api.readBase64(x.file));
    let done; await REPL.step(g, async () => { done = await REPL.write(g, pics, o); }); REPL.say(g, done); return done;
  },
  say(g, done) { $('stLibrary').textContent = PX.tx(`The mod now brings its own "${g.name}" (${done.length} ${done.length === 1 ? 'picture' : 'pictures'} in Textures/${g.stem.split('/').slice(0, -1).join('/')}). The game shows it wherever it showed the old one.`, `El mod trae ahora su propia «${g.name}» (${done.length} ${done.length === 1 ? 'imagen' : 'imágenes'} en Textures/${g.stem.split('/').slice(0, -1).join('/')}). El juego la muestra en todos los sitios donde mostraba la otra.`); },

  // ------------------------------------------------------------------------------------------------ the window
  at: { folder: 'Things', q: '' },
  WORDS: [['Things', ['Things', 'Cosas']], ['Things/Building', ['Buildings', 'Edificios']], ['Things/Item', ['Items', 'Objetos']], ['Things/Pawn/Animal', ['Animals', 'Animales']], ['Things/Pawn/Humanlike', ['People: bodies, hair, clothes', 'Gente: cuerpos, pelo, ropa']], ['Things/Plant', ['Plants', 'Plantas']], ['UI', ['The buttons and icons', 'Botones e iconos']], ['Terrain', ['Floors and ground', 'Suelos y terreno']]],
  close() { document.querySelector('.replwin')?.closest('.bmodal')?.remove(); REPL.win = null; },
  async open(path) {
    if (!S.project) return; const box = el('div', 'replwin'); REPL.win = box; Builder.modal('🖼 ' + PX.tx('Replace a picture of the game', 'Sustituir una imagen del juego'), box, [[PX.tx('Close', 'Cerrar'), null]]); await (path ? REPL.one(path) : REPL.browse());
  },
  tile(x, key) {
    const d = el('div', 'sprmineit'), p = el('div', 'sprownit'), im = el('img'); d.dataset.key = key; d.title = x.path || x.stem; if (x.dir) p.textContent = '📁'; else p.appendChild(im); d.append(p, el('span', 'small', (x.stem || x.path).split('/').pop())); return { d, im, x };
  },
  async browse() {
    const box = REPL.win, tx = PX.tx, A = REPL.at; if (!box) return; box.replaceChildren(); const find = el('input'), row = el('div', 'whrow'), g = el('div', 'sprown sprmine'), my = el('div'), token = REPL.token = {};
    find.type = 'search'; find.value = A.q; find.placeholder = tx('Search by its name in English: wall, bed, muffalo, rifle…', 'Buscar por su nombre en inglés: wall, bed, muffalo, rifle…'); find.dataset.key = 'rp#find'; find.style.width = '100%';
    let wait; find.oninput = () => { clearTimeout(wait); wait = setTimeout(() => { A.q = find.value.trim(); fill(); }, 250); };
    for (const [f, w] of REPL.WORDS) { const b = el('button', 'mini' + (A.folder === f && !A.q ? ' active' : ''), Builder.tx(w)); b.dataset.key = 'rp#go#' + f; b.onclick = () => { A.folder = f; A.q = ''; REPL.browse(); }; row.appendChild(b); }
    const here = el('div', 'small dim'); box.append(el('div', 'small dim', tx('Click a picture of the game. The mod will bring another one in its place, everywhere the game uses it.', 'Pulsa una imagen del juego. El mod traerá otra en su lugar, en todos los sitios donde el juego la usa.')), my, find, row, here, g);
    const fill = async () => {
      const l = REPL.shown(await REPL.folderOrFind(A)); if (REPL.token !== token || !g.isConnected) return; g.replaceChildren(); here.replaceChildren(); const up = A.folder.split('/'); if (!A.q) up.forEach((n, i) => { const b = el('button', 'mini', n); b.onclick = () => { A.folder = up.slice(0, i + 1).join('/'); REPL.browse(); }; here.append(b, ' '); }); else here.textContent = tx(`${l.length} found`, `${l.length} encontradas`);
      const tiles = l.slice(0, 300).map(x => { const z = REPL.tile(x, 'rp#t#' + (x.stem || x.path)); z.d.onclick = () => { if (x.dir) { A.folder = x.path; A.q = ''; REPL.browse(); } else REPL.one(x.path); }; g.appendChild(z.d); return z; }).filter(z => !z.x.dir); let i = 0;
      const work = async () => { while (i < tiles.length && g.isConnected) { const z = tiles[i++], r = await api.brain('gameTexture', { path: z.x.path, max: 80, exact: true }).catch(() => null); if (r) z.im.src = 'data:image/png;base64,' + r.png; } }; REPL.loading = Promise.all([work(), work(), work(), work()]);
    };
    REPL.mine().then(async (l) => { if (!my.isConnected || !l.length) return; my.append(el('b', 'small', tx('Already replaced in this mod:', 'Ya sustituidas en este mod:'))); const r = el('div', 'sprown'); my.appendChild(r); for (const x of l) { const z = REPL.tile(x, 'rp#my#' + x.stem); z.d.onclick = async () => { const f = (await REPL.folder(x.stem.split('/').slice(0, -1).join('/'))).find(q => !q.dir && (q.path === x.stem || q.path.startsWith(x.stem + '_'))); if (f) REPL.one(f.path); }; r.appendChild(z.d); z.im.src = 'data:image/png;base64,' + await api.readBase64(x.file); } });
    await fill();
  },
  folderOrFind: async (A) => A.q ? (await api.brain('pictures', { query: A.q, limit: 1500 }).catch(() => [])) || [] : REPL.folder(A.folder),
  async one(path) {
    const box = REPL.win, tx = PX.tx, g = await REPL.group(path); if (!box) return; box.replaceChildren(); const o = { colour: g.files.some(f => f.mask), like: false }, was = await Promise.all(g.files.map(f => api.exists(REPL.file(f.path)))), ours = was.some(Boolean), btn = (t0, key, fn, cls) => { const b = el('button', cls || '', t0); b.dataset.key = 'rp#' + key; b.onclick = fn; return b; };
    const back = btn('← ' + tx('Another picture', 'Otra imagen'), 'list', () => REPL.browse(), 'mini'); box.append(back, el('h3', '', g.name), el('div', 'small dim', `${g.stem} · ${g.source || ''}`)); const r = el('div', 'replpics'); box.appendChild(r);
    for (const f of g.files.filter(q => !q.mask)) { const pair = el('div', 'replpair'), add = (src, label, key) => { const d = el('div'), i = el('img'); i.src = 'data:image/png;base64,' + src; i.dataset.key = key; d.append(i, el('div', 'small dim', label)); pair.appendChild(d); }, a = await REPL.game(f.path); if (a) add(a.png, tx('the game', 'el juego') + ': ' + Builder.tx(REPL.T[f.side]), 'rp#old#' + f.side); if (await api.exists(REPL.file(f.path))) add(await api.readBase64(REPL.file(f.path)), tx('this mod', 'este mod'), 'rp#new#' + f.side); r.appendChild(pair); }
    const chk = (t0, key, k) => { const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = o[k]; i.dataset.key = 'rp#' + key; i.onchange = () => { o[k] = i.checked; }; l.append(i, ' ' + t0); const d = el('div'); d.appendChild(l); box.appendChild(d); };
    if (g.files.some(f => f.mask)) chk(tx('The game goes on giving it the colour of its material (draw it pale). Without this it keeps its own colours.', 'El juego le sigue dando el color de su material (dibújala pálida). Sin esto conserva sus propios colores.'), 'colour', 'colour'); if (g.like.length) chk(tx(`Also the ${g.like.length} like it (${g.like.slice(0, 5).map(s => s.split('/').pop()).join(', ')}): the game shows any of them, or one for each amount`, `También las ${g.like.length} iguales (${g.like.slice(0, 5).map(s => s.split('/').pop()).join(', ')}): el juego muestra cualquiera, o una para cada cantidad`), 'like', 'like');
    const w = el('div', 'whrow'); w.append(btn('🧩 ' + tx('Make it with shapes', 'Hacerla con formas'), 'shapes', async () => { REPL.close(); await REPL.shapes(g, o); }, 'primary'), btn('🖌 ' + tx('Paint over it', 'Pintar encima'), 'paint', async () => { REPL.close(); await REPL.paint(g); }), btn('📂 ' + tx('A PNG of mine…', 'Un PNG mío…'), 'png', async () => { if (await REPL.png(g, o)) REPL.one(path); }), btn('🖼 ' + tx('My sprites', 'Mis sprites'), 'mine', () => REPL.pick(g, o, path)));
    if (ours) w.append(btn('↩ ' + tx('Back to the one of the game', 'Volver a la del juego'), 'back', async () => { await REPL.step(g, () => REPL.back(g)); REPL.one(path); })); box.append(w, el('div', 'small dim', tx('A PNG called …_south.png brings its brothers …_north.png and …_east.png with it. If two mods replace the same picture, the game shows the one of the mod that loads later.', 'Un PNG llamado …_south.png trae también a sus hermanos …_north.png y …_east.png. Si dos mods sustituyen la misma imagen, el juego muestra la del mod que se carga después.')));
  },
  async pick(g, o, path) {
    const box = REPL.win, tx = PX.tx, l = await SPR.mine('building'), d = el('div', 'sprown sprmine'); if (!box) return; const b = el('button', 'mini', '← ' + g.name); b.onclick = () => REPL.one(path); box.replaceChildren(b, d); if (!l.length) d.appendChild(el('div', 'small dim', tx('This mod has no sprites yet.', 'Este mod todavía no tiene sprites.')));
    for (const x of l) { const z = REPL.tile({ stem: x.tex }, 'rp#s#' + x.tex); z.d.onclick = async () => { await REPL.sprite(g, o, x); REPL.one(path); }; d.appendChild(z.d); api.readBase64(x.file).then(s => { z.im.src = 'data:image/png;base64,' + s; }).catch(() => { }); }
  },
};
document.getElementById('ovReplace').onclick = () => REPL.open();
