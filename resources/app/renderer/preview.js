// PREVIEW workspace: how a def looks in the game, drawn from its own settings - on a floor at real
// size (64 pixels = one cell), turned to each direction, tinted by a material; apparel on every body
// type; a plant through its growth; hair on a head. It also lists the picture files it looked for
// and did not find (for example a missing _Hulk version of an apparel).
// It is close to the game, not exact (the game's shaders and render tree have many special cases).
'use strict';

const PreviewWS = {
  defs: [], info: null, rot: 'south', stuff: '', floor: 'Soil', zoom: 1, skin: '#d9a77c', hair: '#5a3b22', imgs: new Map(), missing: [], used: [], wired: false, colors: null,
  BODIES: ['Male', 'Female', 'Thin', 'Hulk', 'Fat'],
  HEAD_OFFSET: { Male: [0.04, 0.34], Female: [0.10, 0.34], Thin: [0.09, 0.34], Hulk: [0.10, 0.34], Fat: [0.09, 0.34] },   // from the game's BodyTypeDefs

  async onShow() {
    if (!PreviewWS.wired) PreviewWS.wire();
    if (!S.ready || !S.project) { $('pvInfo').innerHTML = esc(t(S.project ? 'pip.building' : 'ov.noProject')); return null; }
    let nodes = [];
    try { nodes = await api.brain('projectGraph'); } catch (e) { }
    PreviewWS.defs = (nodes || []).filter(n => !n.isAbstract && n.texPath);
    const sel = $('pvDef');
    const keep = sel.value;
    sel.innerHTML = '';
    for (const n of PreviewWS.defs) sel.appendChild(opt(n.defName, `${n.label || n.defName} · ${n.kind}`));
    if (keep && PreviewWS.defs.some(n => n.defName === keep)) sel.value = keep;
    if (!PreviewWS.colors) { try { PreviewWS.colors = await api.brain('stuffColors'); } catch (e) { PreviewWS.colors = []; } PreviewWS.fillStuff(); }
    return PreviewWS.load();
  },
  wire() {
    PreviewWS.wired = true;
    $('pvDef').onchange = () => PreviewWS.load();
    document.querySelectorAll('#pvRot button').forEach(b => b.onclick = () => { PreviewWS.rot = b.dataset.rot; PreviewWS.draw(); });
    $('pvStuff').onchange = () => { PreviewWS.stuff = $('pvStuff').value; PreviewWS.draw(); };
    $('pvFloor').onchange = () => { PreviewWS.floor = $('pvFloor').value; PreviewWS.draw(); };
    $('pvZoom').onchange = () => { PreviewWS.zoom = +$('pvZoom').value; PreviewWS.draw(); };
    $('pvSkin').oninput = () => { PreviewWS.skin = $('pvSkin').value; PreviewWS.draw(); };
    $('pvHair').oninput = () => { PreviewWS.hair = $('pvHair').value; PreviewWS.draw(); };
    $('pvReload').onclick = () => { PreviewWS.imgs.clear(); PreviewWS.load(); };
    const floors = ['Soil', 'SoilRich', 'Sand', 'Gravel', 'PackedDirt', 'Mud', 'Marsh', 'RoughStone', 'SmoothStone', 'Concrete', 'PavedTile', 'TileStone', 'Flagstone', 'WoodFloor', 'Carpet', 'StrawMatting', 'Ice'];
    $('pvFloor').innerHTML = `<option value="">${esc(t('pv.noFloor'))}</option>` + floors.map(f => `<option value="${f}">${f}</option>`).join('');
    $('pvFloor').value = PreviewWS.floor;
  },
  fillStuff() {
    const sel = $('pvStuff');
    sel.innerHTML = `<option value="">${esc(t('pv.noStuff'))}</option>` + (PreviewWS.colors || []).map(c => `<option value="${esc(c.color)}">${esc(c.label)} (${esc(c.mod)})</option>`).join('');
  },
  async load() {
    const dn = $('pvDef').value;
    const mq = typeof Mannequin !== 'undefined' && Mannequin.on;
    if (!dn && !mq) { PreviewWS.info = null; $('pvInfo').textContent = t('pv.noDefs'); PreviewWS.clear(); return null; }
    if (dn) { try { PreviewWS.info = await api.brain('previewInfo', { defName: dn }); } catch (e) { $('pvInfo').textContent = e.message; return null; } }
    if (mq) { Mannequin.takeSelected(); Mannequin.bar(); }
    $('pvStuff').disabled = !mq && !(PreviewWS.info?.stuffCategories?.length);
    return PreviewWS.draw();
  },
  clear() { const c = $('pvCanvas'); c.width = 10; c.height = 10; },

  // ---- pictures --------------------------------------------------------------------------------
  // A picture from the project's Textures folder, else from the game and the mods (null when none).
  async img(path) {
    if (!path) return null;
    const key = path.toLowerCase();
    if (PreviewWS.imgs.has(key)) return PreviewWS.imgs.get(key);
    const p = (async () => {
      let src = null;
      if (S.project) {
        const f = S.project + '\\Textures\\' + path.replace(/\//g, '\\') + '.png';
        if (await api.exists(f)) src = 'data:image/png;base64,' + await api.readBase64(f);
      }
      if (!src) { try { const r = await api.brain('gameTexture', { path, max: 0, exact: true }); if (r && r.png) src = 'data:image/png;base64,' + r.png; } catch (e) { } }
      if (!src) return null;
      return await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
    })();
    PreviewWS.imgs.set(key, p);
    return p;
  },
  // The picture of a graphic for one direction, the way the graphic classes look them up.
  async graphic(path, cls, rot) {
    cls = cls || 'Graphic_Single';
    const note = (p, ok) => (ok ? PreviewWS.used : PreviewWS.missing).push(p);
    if (/Multi/.test(cls)) {
      // Graphic_Multi.Init: missing north <- south / east / west / the plain picture; missing south <- north;
      // missing east <- west flipped (else north); missing west <- east flipped (else north).
      const pic = {}, name = {};
      for (const d of ['north', 'east', 'south', 'west']) { pic[d] = await PreviewWS.exact(path + '_' + d); name[d] = path + '_' + d; }
      if (!pic.north) {
        for (const d of ['south', 'east', 'west']) if (pic[d]) { pic.north = pic[d]; name.north = name[d]; break; }
        if (!pic.north) { pic.north = await PreviewWS.exact(path); name.north = path; }
      }
      if (!pic.north) { note(path + '_north / _east / _south / _west', false); return null; }
      const flip = { north: false, east: false, south: false, west: false };
      if (!pic.south) { pic.south = pic.north; name.south = name.north; }
      if (!pic.east) { if (pic.west) { pic.east = pic.west; name.east = name.west; flip.east = true; } else { pic.east = pic.north; name.east = name.north; } }
      if (!pic.west) { pic.west = pic.east; name.west = name.east; flip.west = true; }      // east is always there by now
      note(name[rot] + (flip[rot] ? ' (' + t('pv.flipped') + ')' : ''), true);
      const maskName = name[rot] === path ? path + '_m' : name[rot] + 'm';
      return { img: pic[rot], flip: flip[rot], mask: await PreviewWS.exact(maskName) };
    }
    if (/StackCount|Random|Collection|Flicker|Cluster|Appearances/.test(cls)) {
      let list = [];
      try { list = (await api.brain('pictures', { folder: path, limit: 40 })).filter(x => !x.dir && !/_m$/i.test(x.path)); } catch (e) { }
      if (!list.length) {
        // a project folder?
        const files = S.project ? await api.list(S.project + '\\Textures\\' + path.replace(/\//g, '\\'), '.png').catch(() => []) : [];
        list = (files || []).filter(f => !/_m\.png$/i.test(f)).map(f => ({ path: path + '/' + f.replace(/\.png$/i, '').split(/[\\/]/).pop() }));
      }
      if (!list.length) { note(path + '/ (' + t('pv.folder') + ')', false); return null; }
      // StackCount: the last picture is the biggest pile
      const pick = /StackCount/.test(cls) ? list[list.length - 1] : list[0];
      const img = await PreviewWS.exact(pick.path);
      note(pick.path, !!img);
      return img ? { img, flip: false, mask: await PreviewWS.exact(pick.path + '_m'), count: list.length } : null;
    }
    const img = await PreviewWS.exact(path);
    note(path, !!img);
    return img ? { img, flip: false, mask: await PreviewWS.exact(path + '_m') } : null;
  },
  // exactly this picture (gameTexture adds _south itself when the plain one is missing: avoid that here)
  async exact(path) {
    const img = await PreviewWS.img(path);
    if (!img) return null;
    return img;
  },

  // A tinted copy of a picture: the whole picture times the colour, or with a mask (_m) the red
  // part takes colour one and the green part colour two (the game's CutoutComplex shader).
  tint(g, c1, c2, complex) {
    const w = g.img.naturalWidth, h = g.img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    x.drawImage(g.img, 0, 0);
    if (!c1 && !c2) return cv;
    const d = x.getImageData(0, 0, w, h);
    let m = null;
    if (complex && g.mask) { const mc = document.createElement('canvas'); mc.width = w; mc.height = h; const mx = mc.getContext('2d'); mx.drawImage(g.mask, 0, 0, w, h); m = mx.getImageData(0, 0, w, h).data; }
    const a = c1 || [1, 1, 1], b = c2 || [1, 1, 1];
    for (let i = 0; i < d.data.length; i += 4) {
      let tr = a[0], tg = a[1], tb = a[2];
      if (m) {
        // red of the mask -> colour one, green -> colour two, the rest keeps the picture's own colour
        const r = m[i] / 255, gg = m[i + 1] / 255;
        tr = 1 + (a[0] - 1) * r; tg = 1 + (a[1] - 1) * r; tb = 1 + (a[2] - 1) * r;
        tr += (b[0] - tr) * gg; tg += (b[1] - tg) * gg; tb += (b[2] - tb) * gg;
      }
      d.data[i] *= tr; d.data[i + 1] *= tg; d.data[i + 2] *= tb;
    }
    x.putImageData(d, 0, 0);
    return cv;
  },
  rgb(txt) {
    if (!txt) return null;
    if (txt[0] === '#') return [1, 3, 5].map(i => parseInt(txt.slice(i, i + 2), 16) / 255);
    const n = (String(txt).match(/-?[\d.]+/g) || []).map(Number);
    if (n.length < 3) return null;
    const big = n.slice(0, 3).some(v => v > 1);
    return n.slice(0, 3).map(v => (big ? v / 255 : v));
  },
  vec(txt, def) { const n = (String(txt || '').match(/-?[\d.]+/g) || []).map(Number); return n.length >= 2 ? n : def; },

  // ---- drawing ---------------------------------------------------------------------------------------
  async draw() {
    const mq = typeof Mannequin !== 'undefined' && Mannequin.on;
    const i = PreviewWS.info || (mq ? { label: t('mq.button'), defName: '' } : null);
    if (!i) return null;
    PreviewWS.missing = []; PreviewWS.used = [];
    document.querySelectorAll('#pvRot button').forEach(b => b.classList.toggle('active', b.dataset.rot === PreviewWS.rot));
    const seq = PreviewWS.seq = (PreviewWS.seq || 0) + 1;
    let res;
    if (mq) res = await Mannequin.draw();
    else if (i.apparel && i.apparel.wornGraphicPath) res = await PreviewWS.drawApparel(i);
    else if (i.plant) res = await PreviewWS.drawPlant(i);
    else if (i.tag === 'HairDef' || i.tag === 'BeardDef' || i.kind === 'hair') res = await PreviewWS.drawHair(i);
    else res = await PreviewWS.drawThing(i);
    if (seq !== PreviewWS.seq) return null;
    if (PreviewWS.target) {
      const vis = $('pvCanvas');
      vis.width = PreviewWS.target.width; vis.height = PreviewWS.target.height;
      vis.getContext('2d').drawImage(PreviewWS.target, 0, 0);
    }
    const lines = [`<b>${esc(i.label)}</b> · ${esc(i.defName)} · ${esc(i.graphicClass || '')} · ${esc(t('pv.drawSize', { s: i.drawSize || '(1, 1)' }))}`];
    if (PreviewWS.missing.length) lines.push(`<span class="bad">${esc(t('pv.missing'))}</span> ` + [...new Set(PreviewWS.missing)].map(m => `<code>${esc(m)}</code>`).join(' '));
    lines.push(`<span class="small">${esc(t('pv.used'))} ${[...new Set(PreviewWS.used)].map(esc).join(', ') || '—'}</span>`);
    lines.push(`<span class="small dim">${esc(t('pv.approx'))}</span>`);
    $('pvInfo').innerHTML = lines.join('<br>');
    return { missing: [...new Set(PreviewWS.missing)], used: [...new Set(PreviewWS.used)], ...(res || {}) };
  },
  // Each drawing is made on its own hidden canvas; only the newest one is shown (pictures load
  // one by one, so an older drawing could otherwise finish on top of a newer one).
  canvas(wCells, hCells) {
    const cell = 64 * PreviewWS.zoom;
    const c = document.createElement('canvas');
    PreviewWS.target = c;
    c.width = Math.ceil(wCells * cell); c.height = Math.ceil(hCells * cell);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    return { c, x, cell };
  },
  // the floor: a game floor picture repeated (one picture covers about 4×4 cells), and a light grid
  async drawFloor(x, w, h, cell) {
    x.fillStyle = '#4a4134'; x.fillRect(0, 0, w, h);
    if (PreviewWS.floor) {
      const f = await PreviewWS.img('Terrain/Surfaces/' + PreviewWS.floor);
      if (f) { const s = cell * 4; for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) x.drawImage(f, xx, yy, s, s); }
    }
    x.strokeStyle = 'rgba(255,255,255,0.10)'; x.lineWidth = 1;
    for (let xx = 0; xx <= w; xx += cell) { x.beginPath(); x.moveTo(xx + 0.5, 0); x.lineTo(xx + 0.5, h); x.stroke(); }
    for (let yy = 0; yy <= h; yy += cell) { x.beginPath(); x.moveTo(0, yy + 0.5); x.lineTo(w, yy + 0.5); x.stroke(); }
  },
  put(x, g, cx, cy, w, h, c1, c2, complex, flip, angle) {
    if (!g) return;
    const src = PreviewWS.tint(g, c1, c2, complex);
    x.save(); x.translate(cx, cy);
    if (angle) x.rotate(angle * Math.PI / 180);
    if (flip) x.scale(-1, 1);
    x.drawImage(src, -w / 2, -h / 2, w, h);
    x.restore();
  },
  colorsOf(i) {
    const complex = /CutoutComplex/.test(i.shaderType || '');
    const stuff = PreviewWS.stuff ? PreviewWS.rgb(PreviewWS.stuff) : null;
    return { c1: stuff || PreviewWS.rgb(i.color), c2: PreviewWS.rgb(i.colorTwo), complex };
  },

  async drawThing(i) {
    const size = PreviewWS.vec(i.size, [1, 1]);
    const ds = PreviewWS.vec(i.drawSize, [1, 1]);
    const rot = /^false$/i.test(i.rotatable || '') ? 'south' : PreviewWS.rot;
    const turned = (rot === 'east' || rot === 'west') && size[0] !== size[1];
    const fw = turned ? size[1] : size[0], fh = turned ? size[0] : size[1];
    const W = Math.max(3, Math.ceil(Math.max(fw, ds[0])) + 2), H = Math.max(3, Math.ceil(Math.max(fh, ds[1])) + 2);
    const { x, cell, c } = PreviewWS.canvas(W, H);
    await PreviewWS.drawFloor(x, c.width, c.height, cell);
    // the footprint the thing takes on the map
    const ox = Math.floor((W - fw) / 2) * cell, oy = Math.floor((H - fh) / 2) * cell;
    x.strokeStyle = 'rgba(232,195,123,0.8)'; x.setLineDash([4, 3]); x.strokeRect(ox + 0.5, oy + 0.5, fw * cell, fh * cell); x.setLineDash([]);
    const g = await PreviewWS.graphic(i.texPath, i.graphicClass, rot);
    const { c1, c2, complex } = PreviewWS.colorsOf(i);
    const off = PreviewWS.vec(i.drawOffset, [0, 0, 0]);
    PreviewWS.put(x, g, ox + fw * cell / 2 + (off[0] || 0) * cell, oy + fh * cell / 2 - (off[2] || 0) * cell, ds[0] * cell, ds[1] * cell, c1, c2, complex, g?.flip);
    return { cells: [W, H], found: !!g };
  },

  async drawPlant(i) {
    const ds = PreviewWS.vec(i.drawSize, [1, 1]);
    const vr = String(i.plant.visualSizeRange || '0.9~1.1').split('~').map(Number);
    const stages = [0.25, 0.5, 0.75, 1];
    const { x, cell, c } = PreviewWS.canvas(stages.length * 2 + 1, 3);
    await PreviewWS.drawFloor(x, c.width, c.height, cell);
    const g = await PreviewWS.graphic(i.texPath, i.graphicClass, 'south');
    const young = i.plant.immatureGraphicPath ? await PreviewWS.graphic(i.plant.immatureGraphicPath, 'Graphic_Random', 'south') : null;
    const harvestAt = +i.plant.harvestMinGrowth || 0.65;
    const { c1, c2, complex } = PreviewWS.colorsOf(i);
    x.fillStyle = '#e8e8e8'; x.font = `${12 * PreviewWS.zoom}px Segoe UI`; x.textAlign = 'center';
    stages.forEach((gr, k) => {
      const f = vr[0] + (vr[vr.length - 1] - vr[0]) * gr;     // the game lerps visualSizeRange by growth
      const pic = gr < harvestAt && young ? young : g;
      const cx = (1.5 + k * 2) * cell, cy = 1.5 * cell;
      PreviewWS.put(x, pic, cx, cy - (ds[1] * f * cell) * 0.1, ds[0] * f * cell, ds[1] * f * cell, c1, c2, complex);
      x.fillText(Math.round(gr * 100) + '%', cx, c.height - 8);
    });
    return { stages: stages.length, found: !!g };
  },

  // Apparel on the five body types: body (skin colour), head, then the apparel the way the game names it:
  // wornGraphicPath_<BodyType>_<direction> for clothes, wornGraphicPath_<direction> for hats.
  async drawApparel(i) {
    const rot = PreviewWS.rot === 'west' ? 'east' : PreviewWS.rot, flip = PreviewWS.rot === 'west';
    const onHead = i.apparel.layers.some(l => /Overhead|EyeCover/.test(l));
    const { x, cell, c } = PreviewWS.canvas(PreviewWS.BODIES.length * 2 + 0.5, 3.2);
    await PreviewWS.drawFloor(x, c.width, c.height, cell);
    const skin = PreviewWS.rgb(PreviewWS.skin);
    const { c1, c2, complex } = PreviewWS.colorsOf(i);
    const mesh = 1.5 * cell;                       // humanlike body and head pictures cover 1.5 cells
    const head = await PreviewWS.graphic('Things/Pawn/Humanlike/Heads/Male/Male_Average_Normal', 'Graphic_Multi', rot);
    let found = 0;
    x.fillStyle = '#e8e8e8'; x.font = `${12 * PreviewWS.zoom}px Segoe UI`; x.textAlign = 'center';
    for (let k = 0; k < PreviewWS.BODIES.length; k++) {
      const body = PreviewWS.BODIES[k];
      const cx = (1.25 + k * 2) * cell, cy = 1.75 * cell;
      const naked = await PreviewWS.graphic('Things/Pawn/Humanlike/Bodies/Naked_' + body, 'Graphic_Multi', rot);
      const ho = PreviewWS.HEAD_OFFSET[body];
      const hx = cx + (rot === 'east' ? ho[0] : rot === 'west' ? -ho[0] : 0) * cell * (flip ? -1 : 1), hy = cy - ho[1] * cell;
      const worn = onHead ? null : await PreviewWS.graphic(i.apparel.wornGraphicPath + '_' + body, 'Graphic_Multi', rot);
      PreviewWS.put(x, naked, cx, cy, mesh, mesh, skin, null, false, flip);
      if (worn) { PreviewWS.put(x, worn, cx, cy, mesh, mesh, c1, c2, complex, flip); found++; }
      PreviewWS.put(x, head, hx, hy, mesh, mesh, skin, null, false, flip);
      if (onHead) { const hat = await PreviewWS.graphic(i.apparel.wornGraphicPath, 'Graphic_Multi', rot); if (hat) { PreviewWS.put(x, hat, hx, hy, mesh, mesh, c1, c2, complex, flip); found++; } }
      x.fillText(body, cx, c.height - 6);
    }
    return { bodies: PreviewWS.BODIES.length, found };
  },

  async drawHair(i) {
    const rot = PreviewWS.rot === 'west' ? 'east' : PreviewWS.rot, flip = PreviewWS.rot === 'west';
    const { x, cell, c } = PreviewWS.canvas(5, 3);
    await PreviewWS.drawFloor(x, c.width, c.height, cell);
    const mesh = 1.5 * cell;
    const skin = PreviewWS.rgb(PreviewWS.skin), hair = PreviewWS.rgb(PreviewWS.hair);
    let found = 0;
    for (const [k, sex] of [[0, 'Male'], [1, 'Female']]) {
      const cx = (1.25 + k * 2.5) * cell, cy = 1.5 * cell;
      const head = await PreviewWS.graphic(`Things/Pawn/Humanlike/Heads/${sex}/${sex}_Average_Normal`, 'Graphic_Multi', rot);
      const g = await PreviewWS.graphic(i.texPath, 'Graphic_Multi', rot);
      PreviewWS.put(x, head, cx, cy, mesh, mesh, skin, null, false, flip);
      if (g) { PreviewWS.put(x, g, cx, cy, mesh, mesh, hair, null, !!g.mask, flip); found++; }
    }
    return { found };
  },
};
