// Art workspace: an image editor for mod pictures (ideas from Aseprite and Krita).
// Paint layers, vector layers (Bézier curves), reference layers from the game's own
// pictures, frames with onion skin, a stroke fixer like old Flash, and export with
// RimWorld's file names. The Animation workspace is this editor with a big timeline.
'use strict';
const Art = (() => {
  const A = {
    doc: null, tool: 'brush', fg: '#5b3a1e', bg: '#ffffff', size: 6, hardness: 0.8, opacity: 1, smooth: 0.5, pixel: false,
    tolerance: 24, shapeFill: false, shapeStroke: true, gradType: 'linear', gradTo: 'clear', vwidth: 3,
    zoom: 4, panX: 40, panY: 40, onion: true, playing: null, undo: [], redo: [], sel: null, selPt: null, pen: null,
    palette: ['#000000', '#3b3b3b', '#7a7a7a', '#bdbdbd', '#ffffff', '#5b3a1e', '#8b5a2b', '#c08a4f', '#e0c28a', '#6b2d1f', '#a8432f', '#d9735a',
      '#2f4a2a', '#4f7a3a', '#86a85a', '#2a3d5c', '#3f6aa1', '#7fa7d6', '#5a2f5c', '#94508f', '#d6b84a', '#e8c37b', '#b0412e', '#f2efe6'],
    stroke: null, drag: null, spaceDown: false, inited: false, anim: false, refFolder: 'Things', lastFile: null,
    sym: 'off', tile: false, material: '', stuffs: [], tablet: false, pressSize: true, pressOpacity: false,
  };
  // Symmetry: every painted point also goes to its mirror (left/right, top/bottom or both).
  function mirrors(x, y, pixel) {
    const w = A.doc.w - (pixel ? 1 : 0), h = A.doc.h - (pixel ? 1 : 0), out = [[x, y]];
    if (A.sym === 'h' || A.sym === 'both') out.push([w - x, y]);
    if (A.sym === 'v' || A.sym === 'both') out.push([x, h - y]);
    if (A.sym === 'both') out.push([w - x, h - y]);
    return out;
  }
  // Tile mode: a mark near an edge also appears on the opposite edge, so the picture repeats without seams.
  function tileOffsets() {
    if (!A.tile) return [[0, 0]];
    const w = A.doc.w, h = A.doc.h, o = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) o.push([i * w, j * h]);
    return o;
  }
  const wrapX = (x) => A.tile ? ((x % A.doc.w) + A.doc.w) % A.doc.w : x;
  const wrapY = (y) => A.tile ? ((y % A.doc.h) + A.doc.h) % A.doc.h : y;
  const $ = (id) => document.getElementById(id);
  let stage, cv, cx, ov, ox;

  // ---- document ------------------------------------------------------------
  let nextId = 1;
  function makeLayer(type, name) {
    return { id: nextId++, type, name: name || t('layer.name', { n: nextId - 1 }), visible: true, locked: false, opacity: 1, blend: 'source-over', cels: {}, paths: {}, ref: null };
  }
  function newDoc(w, h, name) {
    A.doc = { w, h, name: name || t('art.untitled'), fps: 8, frames: 1, frame: 0, layers: [makeLayer('paint')], active: 0 };
    A.undo = []; A.redo = []; A.savedTop = undefined; A.sel = null; A.pen = null; A.lastFile = null;
    leaveSides();
    fit(); renderAll();
  }
  const D = () => A.doc;
  const L = () => A.doc.layers[A.doc.active];
  function cel(layer, f, create) {
    if (!layer.cels[f] && create !== false) { const c = document.createElement('canvas'); c.width = D().w; c.height = D().h; layer.cels[f] = c; }
    return layer.cels[f];
  }
  function paths(layer, f) { if (!layer.paths[f]) layer.paths[f] = []; return layer.paths[f]; }

  // ---- undo -----------------------------------------------------------------
  function pushUndo(entry) { A.undo.push(entry); if (A.undo.length > 60) A.undo.shift(); A.redo = []; }
  function snapCel(layer, f) { const c = cel(layer, f); return { type: 'cel', id: layer.id, f, data: c.getContext('2d').getImageData(0, 0, c.width, c.height) }; }
  function snapPaths(layer, f) { return { type: 'paths', id: layer.id, f, json: JSON.stringify(paths(layer, f)) }; }
  function snapDoc() {
    const d = D();
    return { type: 'doc', json: { w: d.w, h: d.h, frames: d.frames, frame: d.frame, active: d.active, fps: d.fps, name: d.name }, layers: d.layers.map(cloneLayer) };
  }
  function cloneLayer(l) {
    const n = Object.assign({}, l, { cels: {}, paths: JSON.parse(JSON.stringify(l.paths)), ref: l.ref ? Object.assign({}, l.ref) : null });
    for (const [f, c] of Object.entries(l.cels)) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); n.cels[f] = k; }
    return n;
  }
  function applySnap(s) {
    const d = D();
    if (s.type === 'doc') { const back = snapDoc(); Object.assign(d, s.json); d.layers = s.layers; return back; }
    const layer = d.layers.find(l => l.id === s.id);
    if (!layer) return null;
    if (s.type === 'cel') { const back = snapCel(layer, s.f); cel(layer, s.f).getContext('2d').putImageData(s.data, 0, 0); return back; }
    if (s.type === 'paths') { const back = snapPaths(layer, s.f); layer.paths[s.f] = JSON.parse(s.json); return back; }
  }
  function undo() { const s = A.undo.pop(); if (!s) return; const b = applySnap(s); if (b) A.redo.push(b); A.sel = null; renderAll(); }
  function redo() { const s = A.redo.pop(); if (!s) return; const b = applySnap(s); if (b) A.undo.push(b); A.sel = null; renderAll(); }

  // ---- view -------------------------------------------------------------------
  function fit() {
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const z = Math.max(1, Math.floor(Math.min((r.width - 60) / D().w, (r.height - 60) / D().h)));
    A.zoom = Math.min(32, z || 1);
    A.panX = Math.round((r.width - D().w * A.zoom) / 2); A.panY = Math.round((r.height - D().h * A.zoom) / 2);
  }
  const toDoc = (sx, sy) => ({ x: (sx - A.panX) / A.zoom, y: (sy - A.panY) / A.zoom });
  const toScr = (x, y) => ({ x: x * A.zoom + A.panX, y: y * A.zoom + A.panY });

  // ---- drawing the picture --------------------------------------------------
  function drawPath(c, p) {
    const pts = p.pts;
    if (!pts.length) return;
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; c.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); }
    if (p.closed && pts.length > 2) { const a = pts[pts.length - 1], b = pts[0]; c.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); c.closePath(); }
    if (p.fill && p.closed) { c.fillStyle = p.fill; c.fill(); }
    if (p.width > 0) { c.lineWidth = p.width; c.strokeStyle = p.stroke; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }
  }
  function layerCanvas(layer, f) {
    if (layer.type === 'paint') return layer.cels[f] || null;
    const c = document.createElement('canvas'); c.width = D().w; c.height = D().h;
    const k = c.getContext('2d');
    if (layer.type === 'vector') { for (const p of layer.paths[f] || []) drawPathTiled(k, p); }
    else if (layer.type === 'ref' && layer.ref && layer.ref.img) { k.imageSmoothingEnabled = false; k.drawImage(layer.ref.img, layer.ref.x, layer.ref.y, layer.ref.img.width * layer.ref.scale, layer.ref.img.height * layer.ref.scale); }
    return c;
  }
  // All visible layers of one frame on one canvas (refs only for the screen, never for export).
  function composite(f, forExport, maskOnly) {
    const d = D(), c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
    const k = c.getContext('2d');
    for (const layer of d.layers) {
      if (!layer.visible) continue;
      if (forExport && layer.type === 'ref') continue;
      const isMask = /^mask/i.test(layer.name);
      if (forExport && (maskOnly ? !isMask : isMask)) continue;
      const lc = layerCanvas(layer, layer.type === 'ref' ? 0 : f);
      if (!lc) continue;
      k.globalAlpha = layer.opacity; k.globalCompositeOperation = layer.blend;
      k.drawImage(lc, 0, 0);
      if (!forExport && A.stroke && layer === L() && A.stroke.buf && f === d.frame) {
        k.globalAlpha = layer.opacity * A.opacity;
        k.globalCompositeOperation = A.stroke.erase ? 'destination-out' : 'source-over';
        k.drawImage(A.stroke.buf, A.stroke.offX || 0, A.stroke.offY || 0);
      }
    }
    k.globalAlpha = 1; k.globalCompositeOperation = 'source-over';
    return c;
  }
  function render() {
    if (!cv || !A.doc) return;
    const r = stage.getBoundingClientRect();
    if (cv.width !== Math.round(r.width) || cv.height !== Math.round(r.height)) { cv.width = ov.width = Math.round(r.width); cv.height = ov.height = Math.round(r.height); }
    const d = D(), w = d.w * A.zoom, h = d.h * A.zoom;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    // checker under the picture
    const cs = Math.max(4, Math.min(16, A.zoom * 2));
    // tile mode shows the picture 3 x 3; the middle one is the real picture
    const cmp = A.material === 'compare';
    const rx = A.tile && !cmp ? A.panX - w : A.panX, ry = A.tile && !cmp ? A.panY - h : A.panY, rw = cmp ? (w + 8) * 4 - 8 : A.tile ? w * 3 : w, rh = A.tile && !cmp ? h * 3 : h;
    cx.save(); cx.beginPath(); cx.rect(rx, ry, rw, rh); cx.clip();
    cx.fillStyle = '#cfcfcf'; cx.fillRect(rx, ry, rw, rh); cx.fillStyle = '#ececec';
    for (let y = 0; y < rh; y += cs) for (let x = (Math.floor(y / cs) % 2) * cs; x < rw; x += cs * 2) cx.fillRect(rx + x, ry + y, cs, cs);
    cx.imageSmoothingEnabled = A.zoom < 2;
    const offs = A.tile ? [[0, 0], [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] : [[0, 0]];
    // 3 sides mode: the person (or head, or animal) of this side behind the drawing, only on the screen
    if (A.sides) {
      const ref = A.sides.refs[SIDE_NAMES[d.frame]];
      if (ref && A.sides.refOpacity > 0) { cx.globalAlpha = A.sides.refOpacity; cx.drawImage(ref, A.panX, A.panY, w, h); cx.globalAlpha = 1; }
    }
    if (A.onion && d.frames > 1 && !A.playing && !A.sides) {
      for (const [ff, tint] of [[d.frame - 1, 0.28], [d.frame + 1, 0.18]]) if (ff >= 0 && ff < d.frames) { cx.globalAlpha = tint; const oc = composite(ff, true); for (const [i, j] of offs) cx.drawImage(oc, A.panX + i * w, A.panY + j * h, w, h); }
      cx.globalAlpha = 1;
    }
    let comp = composite(d.frame, false);
    if (A.material === 'compare') {
      // four materials side by side
      const picks = ['Steel', 'WoodLog', 'Gold', 'Plasteel'].map(n => (A.stuffs.find(s => s.defName === n) || {}).color).filter(Boolean);
      const cols = picks.length ? picks : ['#999999', '#8b6a40', '#e6c84a', '#a0b4c0'];
      // shrink so all four fit on the screen, centred
      cx.restore(); cx.save(); cx.clearRect(0, 0, cv.width, cv.height);
      const cz = Math.max(0.25, Math.min(A.zoom, (cv.width - 60) / (d.w * 4 + 24), (cv.height - 60) / d.h));
      const cw = d.w * cz, ch = d.h * cz, x0 = (cv.width - (cw * 4 + 24)) / 2, y0 = (cv.height - ch) / 2;
      cx.imageSmoothingEnabled = cz < 2;
      cols.forEach((c, n) => { const x = x0 + n * (cw + 8); cx.fillStyle = '#cfcfcf'; cx.fillRect(x, y0, cw, ch); cx.drawImage(materialPreview(comp, c, A.material2), x, y0, cw, ch); cx.strokeStyle = '#111'; cx.strokeRect(x - .5, y0 - .5, cw + 1, ch + 1); });
    } else {
      if (A.material) comp = materialPreview(comp, A.material, A.material2);
      for (const [i, j] of offs) cx.drawImage(comp, A.panX + i * w, A.panY + j * h, w, h);
    }
    if (A.tile) { cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.setLineDash([4, 4]); cx.strokeRect(A.panX + .5, A.panY + .5, w - 1, h - 1); cx.setLineDash([]); }
    if (A.zoom >= 8 && !cmp) {
      cx.strokeStyle = 'rgba(0,0,0,0.12)'; cx.lineWidth = 1; cx.beginPath();
      for (let x = 0; x <= d.w; x++) { cx.moveTo(A.panX + x * A.zoom + .5, A.panY); cx.lineTo(A.panX + x * A.zoom + .5, A.panY + h); }
      for (let y = 0; y <= d.h; y++) { cx.moveTo(A.panX, A.panY + y * A.zoom + .5); cx.lineTo(A.panX + w, A.panY + y * A.zoom + .5); }
      cx.stroke();
    }
    cx.restore();
    if (!cmp) { cx.strokeStyle = '#111'; cx.strokeRect(A.panX - .5, A.panY - .5, w + 1, h + 1); }
    renderOverlay();
    $('artInfo').textContent = `${d.name} · ${d.w}×${d.h} · ${Math.round(A.zoom * 100)}% · ` + (A.sides ? t('bn.side.' + SIDE_NAMES[d.frame]) : `${t('tl.frame')} ${d.frame + 1}/${d.frames}`);
    if (A.sides) renderSidesSoon();
  }

  // ---- 3 sides: draw something for the south, east and north at once, on the person it will sit on ------------
  // Frame 1 = south, 2 = east, 3 = north (the game turns east around for west). The references come from
  // SideRefs (bodydraw.js): a head, a body type with its head, or an animal, at the game's size and place.
  const SIDE_NAMES = ['south', 'east', 'north'];
  async function newSides(o) {
    const size = o.size || 128;
    const name = (o.exportPath || 'Sides').split('/').pop();
    newDoc(size, size, name);
    D().frames = 3;
    A.sides = { mode: o.mode || 'bodyPart', body: o.body || 'Male', animal: o.animal || '', exportPath: o.exportPath || '', onExport: o.onExport || null, defName: o.onExport ? (Builder.node?.defName || '') : '', refs: {}, refOpacity: 0.45, alsoOthers: false };
    A.lastExport = o.exportPath || A.lastExport;
    $('artSides').classList.remove('hidden');
    await buildSideRefs();
    renderAll();
    return A.sides;
  }
  async function buildSideRefs() {
    const s = A.sides;
    if (!s) return;
    for (const rot of SIDE_NAMES) s.refs[rot] = await SideRefs.make(s.mode, rot, D().w, { body: s.body, animal: s.animal });
    render();
  }
  function leaveSides() { A.sides = null; const b = $('artSides'); if (b) { b.classList.add('hidden'); b.innerHTML = ''; } }
  let sidesTimer = null;
  function renderSidesSoon() { if (sidesTimer) return; sidesTimer = setTimeout(() => { sidesTimer = null; renderSides(); }, 120); }
  function renderSides() {
    const box = $('artSides'), s = A.sides, d = D();
    if (!s || !box) return;
    if (!box.firstChild) {
      const bodies = ['Male', 'Female', 'Thin', 'Hulk', 'Fat'];
      const bodyPick = ['bodyPart', 'apparel'].includes(s.mode) ? `<label class="small">${esc(t('sd.body'))} <select id="sdBody">${bodies.map(b => `<option value="${b}">${esc(t('bn.body.' + b))}</option>`).join('')}</select></label>` : '';
      box.innerHTML = `<div class="sdbar"><b class="small">${esc(t('sd.' + s.mode))}</b>${bodyPick}
        <label class="small">${esc(t('sd.refOpacity'))} <input type="range" id="sdRef" min="0" max="1" step="0.05" value="${s.refOpacity}"></label>
        ${s.mode === 'apparel' ? `<label class="small"><input type="checkbox" id="sdOthers"> ${esc(t('sd.alsoOthers'))}</label>` : ''}
        <input type="text" id="sdPath" value="${esc(s.exportPath)}" title="${esc(t('sd.path'))}" style="width:240px"><button id="sdExport" class="primary">${esc(t('art.export'))}</button>
        ${s.onExport ? `<button id="sdBack">${esc(t('sd.backTo', { def: s.defName }))}</button>` : ''}</div>
        <div class="sdstrip">${SIDE_NAMES.map((r, i) => `<div class="sdside" data-fr="${i}"><canvas width="112" height="112"></canvas><div class="small">${esc(t('bn.side.' + r))}</div></div>`).join('')}<div class="small dim sdhelp">${esc(t('sd.strip'))}</div></div>`;
      if ($('sdBody')) { $('sdBody').value = s.body; $('sdBody').onchange = async (e) => { s.body = e.target.value; await buildSideRefs(); renderSides(); }; }
      $('sdRef').oninput = (e) => { s.refOpacity = +e.target.value; render(); };
      if ($('sdOthers')) $('sdOthers').onchange = (e) => { s.alsoOthers = e.target.checked; };
      $('sdPath').onchange = (e) => { s.exportPath = e.target.value.trim(); };
      $('sdExport').onclick = () => exportSides();
      if ($('sdBack')) $('sdBack').onclick = () => { WS.show('overview'); if (s.defName) Builder.select(s.defName); };
      box.querySelectorAll('.sdside').forEach(el => el.onclick = () => { if (A.pen) finishPen(); d.frame = +el.dataset.fr; A.sel = null; renderAll(); });
    }
    // each side: its reference and the drawing of that frame
    box.querySelectorAll('.sdside').forEach(el => {
      const f = +el.dataset.fr, c = el.querySelector('canvas'), k = c.getContext('2d');
      el.classList.toggle('cur', f === d.frame);
      k.clearRect(0, 0, c.width, c.height);
      k.fillStyle = '#cfcfcf'; k.fillRect(0, 0, c.width, c.height);
      const ref = s.refs[SIDE_NAMES[f]];
      if (ref) { k.globalAlpha = Math.max(0.25, s.refOpacity); k.drawImage(ref, 0, 0, c.width, c.height); k.globalAlpha = 1; }
      k.imageSmoothingEnabled = false;
      k.drawImage(composite(f, true), 0, 0, c.width, c.height);
    });
  }
  // Saves _south, _east and _north (apparel: <path>_<BodyType>_<side>, the way the game looks them up).
  async function exportSides() {
    const s = A.sides;
    if (!s) return null;
    const path = (s.exportPath || A.lastExport || '').trim().replace(/\\/g, '/');
    if (!path) return null;
    let n = 0;
    const bodies = s.mode === 'apparel' ? (s.alsoOthers ? ['Male', 'Female', 'Thin', 'Hulk', 'Fat'] : [s.body]) : [null];
    for (const b of bodies) {
      const r = await exportTo(b ? `${path}_${b}` : path, 'multi', false);
      if (r.error) { $('stLibrary').textContent = r.error; return null; }
      n += r.files.length;
    }
    A.lastExport = path;
    $('stLibrary').textContent = s.mode === 'apparel' ? t('sd.exportedBody', { n, body: s.body, path: 'Textures/' + path }) : t('sd.exported', { n, path: 'Textures/' + path });
    if (s.onExport) { await s.onExport(path); $('stLibrary').textContent += ' ' + t('sd.onExportDone', { def: s.defName }); }
    return { files: n, path };
  }
  function dialogSides() {
    const modes = ['headPart', 'bodyPart', 'apparel', 'hat', 'head', 'animalPart'];
    const m = modal(`<h3>${esc(t('sd.title'))}</h3><div class="small">${esc(t('sd.mode'))}</div>
      ${modes.map((k, i) => `<label><input type="radio" name="sdM" value="${k}" ${i === 0 ? 'checked' : ''}> ${esc(t('sd.' + k))}</label>`).join('')}
      <label>${esc(t('sd.animal'))} <input type="text" id="sdA" value="Things/Pawn/Animal/Muffalo/Muffalo" style="width:260px"></label>
      <label>${esc(t('sd.size'))} <input type="number" id="sdS" value="128" min="8" max="4096" style="width:80px" list="sdSList"><datalist id="sdSList"><option value="64"><option value="128"><option value="256"><option value="384"><option value="512"></datalist> <span class="small dim">128 = ×1</span></label>
      <label>${esc(t('sd.path'))} <input type="text" id="sdP" value="Things/Pawn/Humanlike/HeadAttachments/MyPart/MyPart" style="width:300px"></label>
      <div class="small dim">${esc(t('sd.headNote'))}</div>`,
      () => newSides({ mode: m.querySelector('input[name=sdM]:checked').value, size: +$('sdS').value, animal: $('sdA').value.trim(), exportPath: $('sdP').value.trim() }));
    // a sensible path for each kind
    const paths = { headPart: 'Things/Pawn/Humanlike/HeadAttachments/MyPart/MyPart', bodyPart: 'Things/Pawn/Humanlike/BodyAttachments/MyPart/MyPart', apparel: 'Things/Pawn/Humanlike/Apparel/MyApparel/MyApparel',
      hat: 'Things/Pawn/Humanlike/Apparel/MyHat/MyHat', head: 'Things/Pawn/Humanlike/Heads/Male/Male_MyHead', animalPart: 'Things/Pawn/Animal/Attachments/MyPart/MyPart' };
    m.querySelectorAll('input[name=sdM]').forEach(r => r.onchange = () => { $('sdP').value = paths[r.value]; });
    return m;
  }
  // How RimWorld shows a grey/white picture made of a material: multiplied by the material colour.
  function tint(src, hex) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const k = c.getContext('2d');
    k.drawImage(src, 0, 0);
    k.globalCompositeOperation = 'multiply'; k.fillStyle = hex; k.fillRect(0, 0, c.width, c.height);
    k.globalCompositeOperation = 'destination-in'; k.drawImage(src, 0, 0);
    return c;
  }
  function renderOverlay(preview) {
    ox.setTransform(1, 0, 0, 1, 0, 0);
    ox.clearRect(0, 0, ov.width, ov.height);
    ox.setTransform(A.zoom, 0, 0, A.zoom, A.panX, A.panY);
    ox.lineWidth = 1 / A.zoom;
    if (A.doc && A.sym !== 'off') {
      // symmetry axes
      ox.save(); ox.strokeStyle = 'rgba(255,80,200,0.8)'; ox.setLineDash([4 / A.zoom, 4 / A.zoom]); ox.beginPath();
      if (A.sym === 'h' || A.sym === 'both') { ox.moveTo(A.doc.w / 2, 0); ox.lineTo(A.doc.w / 2, A.doc.h); }
      if (A.sym === 'v' || A.sym === 'both') { ox.moveTo(0, A.doc.h / 2); ox.lineTo(A.doc.w, A.doc.h / 2); }
      ox.stroke(); ox.restore();
    }
    if (preview) preview(ox);
    const layer = A.doc && L();
    // vector editing marks
    const drawMarks = (p, hot) => {
      ox.strokeStyle = hot ? '#ffb000' : 'rgba(80,160,255,0.9)';
      ox.save(); ox.lineWidth = 1.5 / A.zoom; ox.beginPath(); ox.moveTo(p.pts[0].x, p.pts[0].y);
      for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i]; ox.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); }
      if (p.closed && p.pts.length > 2) { const a = p.pts[p.pts.length - 1], b = p.pts[0]; ox.bezierCurveTo(a.ox, a.oy, b.ix, b.iy, b.x, b.y); }
      ox.stroke(); ox.restore();
      if (!hot) return;
      const r = 4 / A.zoom;
      p.pts.forEach((q, i) => {
        ox.strokeStyle = '#ffb000'; ox.beginPath(); ox.moveTo(q.ix, q.iy); ox.lineTo(q.x, q.y); ox.lineTo(q.ox, q.oy); ox.stroke();
        for (const [hx, hy] of [[q.ix, q.iy], [q.ox, q.oy]]) { ox.beginPath(); ox.arc(hx, hy, r * 0.8, 0, 7); ox.fillStyle = '#fff'; ox.fill(); ox.stroke(); }
        ox.fillStyle = A.selPt === i ? '#ff4040' : '#ffb000'; ox.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      });
    };
    if (layer && layer.type === 'vector' && (A.tool === 'node' || A.tool === 'pen')) for (const p of paths(layer, D().frame)) drawMarks(p, p === A.sel);
    if (A.pen && A.pen.pts.length) drawMarks(A.pen, true);
  }
  let rafPending = false;
  function renderSoon() { if (rafPending) return; rafPending = true; requestAnimationFrame(() => { rafPending = false; render(); }); }
  function renderAll() { render(); renderLayers(); renderTimeline(); renderOptions(); }

  // ---- brush stamps and the stroke fixer --------------------------------------
  function stamp(size, hard, color) {
    const s = Math.max(1, Math.ceil(size)), c = document.createElement('canvas'); c.width = c.height = s + 2;
    const k = c.getContext('2d'), r = s / 2, m = (s + 2) / 2;
    if (hard >= 0.99 || s <= 2) { k.fillStyle = color; k.beginPath(); k.arc(m, m, r, 0, 7); k.fill(); return c; }
    const g = k.createRadialGradient(m, m, 0, m, m, r);
    g.addColorStop(0, color); g.addColorStop(Math.max(0.01, hard), color); g.addColorStop(1, color + '00');
    k.fillStyle = g; k.fillRect(0, 0, s + 2, s + 2);
    return c;
  }
  function beginStroke(p, erase) {
    const layer = L();
    pushUndo(snapCel(layer, D().frame));
    const buf = document.createElement('canvas'); buf.width = D().w; buf.height = D().h;
    A.stroke = { buf, k: buf.getContext('2d'), erase, last: { x: p.x, y: p.y }, s: { x: p.x, y: p.y }, pixels: [], st: null, pen: p.pressure };
    if (A.tool === 'pencil' || A.pixel) plotPixel(p.x, p.y); else dab(p.x, p.y, p.pressure);
  }
  function dab(x, y, pressure) {
    // pen tablet: pressure can change the size and/or the opacity of each dab (a mouse has no pressure)
    // pressure counts only with "Pen tablet" on (off by default: a pen then draws like a mouse)
    if (!A.tablet) pressure = 0;
    const S2 = A.stroke, size = A.size * (pressure && A.pressSize ? Math.max(0.15, pressure) : 1);
    // Dabs overlap about size/step times; each dab is made lighter so the overlap adds up to the pressure.
    const overlap = Math.max(1, size / Math.max(0.5, A.size * 0.15));
    S2.k.globalAlpha = pressure && A.pressOpacity ? 1 - Math.pow(1 - Math.max(0.05, Math.min(0.999, pressure)), 1 / overlap) : 1;
    if (!S2.st || S2.stSize !== Math.round(size * 2)) { S2.st = stamp(size, A.hardness, A.fg); S2.stSize = Math.round(size * 2); }
    for (const [mx, my] of mirrors(wrapX(x), wrapY(y)))
      for (const [ox2, oy2] of tileOffsets()) S2.k.drawImage(S2.st, mx + ox2 - S2.st.width / 2, my + oy2 - S2.st.height / 2);
  }
  // One square of pixels at every mirror and tile copy (pencil and pixel mode).
  function putPix(k, px, py, n, clear) {
    const h = Math.floor(n / 2);
    for (const [mx, my] of mirrors(wrapX(px), wrapY(py), true))
      for (const [ox2, oy2] of tileOffsets()) { if (clear) k.clearRect(mx + ox2 - h, my + oy2 - h, n, n); else k.fillRect(mx + ox2 - h, my + oy2 - h, n, n); }
  }
  function plotPixel(x, y) {
    const S2 = A.stroke, px = Math.floor(x), py = Math.floor(y);
    const last = S2.pixels[S2.pixels.length - 1];
    if (last && last[0] === px && last[1] === py) return;
    S2.pixels.push([px, py]);
    // pixel perfect: drop the corner of an "L" made by the last three pixels
    if (A.pixel && S2.pixels.length >= 3) {
      const [a, b, c] = S2.pixels.slice(-3);
      if (Math.abs(a[0] - c[0]) === 1 && Math.abs(a[1] - c[1]) === 1 && (b[0] === a[0] || b[1] === a[1])) {
        S2.pixels.splice(S2.pixels.length - 2, 1);
        const n = Math.max(1, Math.round(A.size));
        putPix(S2.k, b[0], b[1], n, true);
        S2.k.fillStyle = A.fg;
        for (const q of S2.pixels.slice(-3)) putPix(S2.k, q[0], q[1], n, false);
      }
    }
    S2.k.fillStyle = A.fg; putPix(S2.k, px, py, Math.max(1, Math.round(A.size)), false);
  }
  function strokeTo(p) {
    const S2 = A.stroke;
    // stroke fixer: the brush follows the pointer like on a string (more = smoother)
    const f = A.tool === 'pencil' || A.pixel ? 1 : 1 - Math.min(0.92, A.smooth * 0.92);
    const nx = S2.s.x + (p.x - S2.s.x) * f, ny = S2.s.y + (p.y - S2.s.y) * f;
    segment(S2.s.x, S2.s.y, nx, ny, p.pressure);
    S2.s = { x: nx, y: ny };
  }
  function segment(x0, y0, x1, y1, pressure) {
    if (A.tool === 'pencil' || A.pixel) {
      let x = Math.floor(x0), y = Math.floor(y0); const xe = Math.floor(x1), ye = Math.floor(y1);
      const dx = Math.abs(xe - x), dy = -Math.abs(ye - y), sx = x < xe ? 1 : -1, sy = y < ye ? 1 : -1; let err = dx + dy;
      for (let guard = 0; guard < 4096; guard++) { plotPixel(x, y); if (x === xe && y === ye) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
      return;
    }
    // A dab every "step" along the stroke. The distance since the last dab is carried over between pointer
    // moves: slow moves are shorter than one step, and dropping that rest left gaps (dots when moving slowly).
    const S2 = A.stroke, dist = Math.hypot(x1 - x0, y1 - y0), step = Math.max(0.5, A.size * 0.15);
    let d = step - (S2.left || 0);
    for (; d <= dist; d += step) dab(x0 + (x1 - x0) * d / dist, y0 + (y1 - y0) * d / dist, pressure);
    S2.left = dist - (d - step);
  }
  function endStroke(p) {
    const S2 = A.stroke;
    if (p && A.tool !== 'pencil' && !A.pixel) segment(S2.s.x, S2.s.y, p.x, p.y, p.pressure);   // catch up with the pointer
    const k = cel(L(), D().frame).getContext('2d');
    k.globalAlpha = A.opacity; k.globalCompositeOperation = S2.erase ? 'destination-out' : 'source-over';
    k.drawImage(S2.buf, 0, 0);
    k.globalAlpha = 1; k.globalCompositeOperation = 'source-over';
    A.stroke = null;
    renderAll();
  }

  // ---- fill, picker, gradient, shapes ------------------------------------------
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function flood(x, y) {
    const layer = L(), c = cel(layer, D().frame), k = c.getContext('2d');
    x = Math.floor(wrapX(x)); y = Math.floor(wrapY(y));
    if (x < 0 || y < 0 || x >= c.width || y >= c.height) return;
    pushUndo(snapCel(layer, D().frame));
    const img = k.getImageData(0, 0, c.width, c.height), dt = img.data, w = c.width, h = c.height;
    const [r, g, b] = hexToRgb(A.fg), a = Math.round(255 * A.opacity), tol = A.tolerance * 4;
    for (const [sx, sy] of mirrors(x, y, true)) {
      const i0 = (sy * w + sx) * 4, t0 = [dt[i0], dt[i0 + 1], dt[i0 + 2], dt[i0 + 3]];
      if (t0[0] === r && t0[1] === g && t0[2] === b && t0[3] === a) continue;   // already filled by a mirror
      const same = (i) => Math.abs(dt[i] - t0[0]) + Math.abs(dt[i + 1] - t0[1]) + Math.abs(dt[i + 2] - t0[2]) + Math.abs(dt[i + 3] - t0[3]) <= tol;
      const seen = new Uint8Array(w * h), stack = [sx, sy];
      while (stack.length) {
        let py = stack.pop(), px = stack.pop();
        if (A.tile) { px = (px + w) % w; py = (py + h) % h; }   // tile mode: the fill flows across the edges
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const idx = py * w + px; if (seen[idx]) continue; seen[idx] = 1;
        const i = idx * 4; if (!same(i)) continue;
        dt[i] = r; dt[i + 1] = g; dt[i + 2] = b; dt[i + 3] = Math.max(a, 0);
        stack.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
      }
    }
    k.putImageData(img, 0, 0);
    renderAll();
  }
  function pick(x, y, toBg) {
    const c = composite(D().frame, false).getContext('2d').getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    if (c[3] === 0) return;
    const hex = '#' + [c[0], c[1], c[2]].map(v => v.toString(16).padStart(2, '0')).join('');
    if (toBg) A.bg = hex; else A.fg = hex;
    renderColors();
  }
  function gradientFill(a, b) {
    const layer = L(); pushUndo(snapCel(layer, D().frame));
    const k = cel(layer, D().frame).getContext('2d');
    const g = A.gradType === 'radial' ? k.createRadialGradient(a.x, a.y, 0, a.x, a.y, Math.hypot(b.x - a.x, b.y - a.y)) : k.createLinearGradient(a.x, a.y, b.x, b.y);
    g.addColorStop(0, A.fg); g.addColorStop(1, A.gradTo === 'clear' ? A.fg + '00' : A.bg);
    k.globalAlpha = A.opacity; k.fillStyle = g; k.fillRect(0, 0, D().w, D().h); k.globalAlpha = 1;
    renderAll();
  }
  const K = 0.5523;
  function shapePath(kind, a, b) {
    const P = (x, y) => ({ x, y, ix: x, iy: y, ox: x, oy: y });
    if (kind === 'line') return { pts: [P(a.x, a.y), P(b.x, b.y)], closed: false };
    if (kind === 'rect') return { pts: [P(a.x, a.y), P(b.x, a.y), P(b.x, b.y), P(a.x, b.y)], closed: true };
    const cxm = (a.x + b.x) / 2, cym = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2;
    return { closed: true, pts: [
      { x: cxm, y: cym - ry, ix: cxm - rx * K, iy: cym - ry, ox: cxm + rx * K, oy: cym - ry },
      { x: cxm + rx, y: cym, ix: cxm + rx, iy: cym - ry * K, ox: cxm + rx, oy: cym + ry * K },
      { x: cxm, y: cym + ry, ix: cxm + rx * K, iy: cym + ry, ox: cxm - rx * K, oy: cym + ry },
      { x: cxm - rx, y: cym, ix: cxm - rx, iy: cym + ry * K, ox: cxm - rx, oy: cym - ry * K }] };
  }
  function mirrorPath(p) {
    // the same path at every mirror position (symmetry)
    const w = A.doc.w, h = A.doc.h, out = [p];
    const flip = (fx, fy) => Object.assign(JSON.parse(JSON.stringify(p)), { pts: p.pts.map(q => ({ x: fx(q.x), y: fy(q.y), ix: fx(q.ix), iy: fy(q.iy), ox: fx(q.ox), oy: fy(q.oy) })) });
    const id = v => v, mx = v => w - v, my = v => h - v;
    if (A.sym === 'h' || A.sym === 'both') out.push(flip(mx, id));
    if (A.sym === 'v' || A.sym === 'both') out.push(flip(id, my));
    if (A.sym === 'both') out.push(flip(mx, my));
    return out;
  }
  function drawPathTiled(k, p) {
    for (const [dx, dy] of tileOffsets()) { k.save(); k.translate(dx, dy); drawPath(k, p); k.restore(); }
  }
  function commitShape(kind, a, b) {
    const p = shapePath(kind, a, b);
    p.stroke = A.fg; p.width = A.shapeStroke || kind === 'line' ? A.size : 0; p.fill = A.shapeFill && kind !== 'line' ? A.fg : null;
    const layer = L();
    if (layer.type === 'vector') { pushUndo(snapPaths(layer, D().frame)); for (const m of mirrorPath(p)) paths(layer, D().frame).push(m); A.sel = p; }
    else { pushUndo(snapCel(layer, D().frame)); const k = cel(layer, D().frame).getContext('2d'); k.globalAlpha = A.opacity; k.imageSmoothingEnabled = !A.pixel; for (const m of mirrorPath(p)) drawPathTiled(k, m); k.globalAlpha = 1; }
    renderAll();
  }

  // ---- vectors: fitting, smoothing and straightening (the Flash-style fixer) ------
  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    let idx = -1, max = 0; const a = pts[0], b = pts[pts.length - 1];
    const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const d = L2 === 0 ? Math.hypot(p.x - a.x, p.y - a.y) : Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / Math.sqrt(L2);
      if (d > max) { max = d; idx = i; }
    }
    if (max <= eps) return [a, b];
    const l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps);
    return l.slice(0, -1).concat(r);
  }
  function average(pts, win) {
    if (win <= 1 || pts.length < 3) return pts;
    return pts.map((p, i) => {
      if (i === 0 || i === pts.length - 1) return p;
      let sx = 0, sy = 0, n = 0;
      for (let j = Math.max(0, i - win); j <= Math.min(pts.length - 1, i + win); j++) { sx += pts[j].x; sy += pts[j].y; n++; }
      return { x: sx / n, y: sy / n };
    });
  }
  // Smooth curve through points: Catmull-Rom turned into Bézier handles.
  function fitCurve(pts, closed) {
    const n = pts.length;
    return pts.map((p, i) => {
      const prev = pts[i - 1] || (closed ? pts[n - 1] : p), next = pts[i + 1] || (closed ? pts[0] : p);
      const tx = (next.x - prev.x) / 6, ty = (next.y - prev.y) / 6;
      return { x: p.x, y: p.y, ix: p.x - tx, iy: p.y - ty, ox: p.x + tx, oy: p.y + ty };
    });
  }
  function sample(p, per) {
    const out = [], P = p.pts, segs = p.closed ? P.length : P.length - 1;
    for (let s = 0; s < segs; s++) {
      const a = P[s], b = P[(s + 1) % P.length];
      for (let i = 0; i < per; i++) {
        const u = i / per, v = 1 - u;
        out.push({ x: v * v * v * a.x + 3 * v * v * u * a.ox + 3 * v * u * u * b.ix + u * u * u * b.x, y: v * v * v * a.y + 3 * v * v * u * a.oy + 3 * v * u * u * b.iy + u * u * u * b.y });
      }
    }
    if (!p.closed) out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
    return out;
  }
  function freehandToPath(raw) {
    const win = 1 + Math.round(A.smooth * 5);
    const eps = (0.8 + A.smooth * 5) / A.zoom;
    const simple = rdp(average(raw, win), eps);
    return { pts: fitCurve(simple, false), closed: false, stroke: A.fg, width: A.vwidth, fill: null };
  }
  function smoothPath(p) {
    p._smoothLevel = (p._smoothLevel || 1) + 1;
    const pts = average(sample(p, 10), 3 + p._smoothLevel);
    let simple = rdp(pts, (1 + p._smoothLevel) / Math.max(1, A.zoom) * 2);
    if (p.closed && simple.length > 3) simple = simple.slice(0, -1);   // the last sample repeats the first
    p.pts = fitCurve(simple, p.closed);
  }
  function straightenPath(p) {
    // 0) drop points that hardly change the line (fewer, longer pieces, like Flash)
    let total = 0; for (let i = 1; i < p.pts.length; i++) total += Math.hypot(p.pts[i].x - p.pts[i - 1].x, p.pts[i].y - p.pts[i - 1].y);
    const eps = Math.max(1.5 / A.zoom, total * 0.04);
    if (p.pts.length > 2) p.pts = p.closed ? (rdp(p.pts.concat([p.pts[0]]), eps).slice(0, -1)) : rdp(p.pts, eps);
    if (p.closed && p.pts.length < 3) p.closed = false;
    // 1) nearly straight curves become straight lines  2) points on a straight run are removed
    for (let i = 0; i < p.pts.length; i++) {
      const a = p.pts[i], b = p.pts[(i + 1) % p.pts.length];
      if (!p.closed && i === p.pts.length - 1) break;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const off = (q) => Math.abs((b.y - a.y) * q.x - (b.x - a.x) * q.y + b.x * a.y - b.y * a.x) / len;
      if (Math.max(off({ x: a.ox, y: a.oy }), off({ x: b.ix, y: b.iy })) < len * 0.2) { a.ox = a.x; a.oy = a.y; b.ix = b.x; b.iy = b.y; }
    }
    const keep = [];
    p.pts.forEach((q, i) => {
      const prev = p.pts[i - 1], next = p.pts[i + 1];
      const corner = q.ix === q.x && q.iy === q.y && q.ox === q.x && q.oy === q.y;
      if (prev && next && corner) {
        const a1 = Math.atan2(q.y - prev.y, q.x - prev.x), a2 = Math.atan2(next.y - q.y, next.x - q.x);
        let d = Math.abs(a1 - a2); if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < 0.18) return;   // about 10 degrees: on a straight run
      }
      keep.push(q);
    });
    p.pts = keep;
    // 3) lines close to level, upright or 45 degrees snap to it
    for (let i = 1; i < p.pts.length; i++) {
      const a = p.pts[i - 1], b = p.pts[i];
      if (a.ox !== a.x || b.ix !== b.x) continue;
      const ang = Math.atan2(b.y - a.y, b.x - a.x), step = Math.PI / 4, snapA = Math.round(ang / step) * step;
      if (Math.abs(ang - snapA) < 0.12) { const len = Math.hypot(b.x - a.x, b.y - a.y); const nx = a.x + Math.cos(snapA) * len, ny = a.y + Math.sin(snapA) * len; const dx = nx - b.x, dy = ny - b.y; b.x += dx; b.y += dy; b.ix += dx; b.iy += dy; b.ox += dx; b.oy += dy; }
    }
  }
  function hitPath(layer, pt) {
    const tol = Math.max(6 / A.zoom, 1);
    const list = paths(layer, D().frame);
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      for (const q of sample(p, 12)) if (Math.hypot(q.x - pt.x, q.y - pt.y) < tol + p.width / 2) return p;
      if (p.fill && p.closed) { const c = document.createElement('canvas').getContext('2d'); c.beginPath(); const s = sample(p, 8); c.moveTo(s[0].x, s[0].y); s.forEach(q => c.lineTo(q.x, q.y)); if (c.isPointInPath(pt.x, pt.y)) return p; }
    }
    return null;
  }
  function vectorLayer() {
    if (L().type === 'vector') return L();
    const d = D(); pushUndo(snapDoc());
    const l = makeLayer('vector', t('layer.vector'));
    d.layers.splice(d.active + 1, 0, l); d.active++;
    return l;
  }
  function finishPen() {
    if (!A.pen) return;
    const p = A.pen; A.pen = null;
    if (p.pts.length >= 2) { const layer = vectorLayer(); pushUndo(snapPaths(layer, D().frame)); paths(layer, D().frame).push(p); A.sel = p; }
    renderAll();
  }

  // ---- pointer --------------------------------------------------------------
  function evPoint(e) { const r = ov.getBoundingClientRect(); const d = toDoc(e.clientX - r.left, e.clientY - r.top); d.pressure = e.pointerType === 'pen' ? e.pressure : 0; d.sx = e.clientX - r.left; d.sy = e.clientY - r.top; return d; }
  function onDown(e) {
    if (!A.doc) return;
    ov.setPointerCapture(e.pointerId);
    const p = evPoint(e), layer = L();
    if (A.spaceDown || e.button === 1 || A.tool === 'hand') { A.drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, px: A.panX, py: A.panY }; return; }
    if (layer.locked && !['picker', 'hand'].includes(A.tool)) return;
    const paintable = layer.type === 'paint';
    switch (A.tool) {
      case 'brush': case 'pencil': case 'eraser':
        if (!paintable) return;
        beginStroke(p, A.tool === 'eraser'); A.drag = { kind: 'stroke' }; renderSoon(); break;
      case 'fill': if (paintable) flood(p.x, p.y); break;
      case 'picker': pick(p.x, p.y, e.altKey || e.button === 2); break;
      case 'line': case 'rect': case 'ellipse': case 'gradient':
        if (A.tool === 'gradient' && !paintable) return;
        A.drag = { kind: A.tool, a: p, b: p }; break;
      case 'move':
        if (layer.type === 'paint') { pushUndo(snapCel(layer, D().frame)); A.drag = { kind: 'move', a: p, src: cloneLayer({ cels: { 0: cel(layer, D().frame) }, paths: {} }).cels[0] }; }
        else if (layer.type === 'vector') { pushUndo(snapPaths(layer, D().frame)); A.drag = { kind: 'vmove', a: p, list: A.sel ? [A.sel] : paths(layer, D().frame), orig: JSON.stringify(A.sel ? [A.sel] : paths(layer, D().frame)) }; }
        else if (layer.type === 'ref' && layer.ref) { pushUndo(snapDoc()); A.drag = { kind: 'rmove', a: p, x: layer.ref.x, y: layer.ref.y }; }
        break;
      case 'pen': {
        if (layer.type !== 'vector' && !A.pen) vectorLayer();
        if (!A.pen) A.pen = { pts: [], closed: false, stroke: A.fg, width: A.vwidth, fill: A.shapeFill ? A.fg : null };
        const first = A.pen.pts[0];
        if (first && A.pen.pts.length > 2 && Math.hypot(first.x - p.x, first.y - p.y) < 6 / A.zoom) { A.pen.closed = true; finishPen(); return; }
        A.pen.pts.push({ x: p.x, y: p.y, ix: p.x, iy: p.y, ox: p.x, oy: p.y });
        A.drag = { kind: 'penhandle' }; renderSoon(); break;
      }
      case 'node': {
        if (layer.type !== 'vector') return;
        const tol = 7 / A.zoom;
        if (A.sel) {
          for (let i = 0; i < A.sel.pts.length; i++) {
            const q = A.sel.pts[i];
            for (const [hk, hx, hy] of [['out', q.ox, q.oy], ['in', q.ix, q.iy], ['pt', q.x, q.y]])
              if (Math.hypot(hx - p.x, hy - p.y) < tol) { pushUndo(snapPaths(layer, D().frame)); A.selPt = i; A.drag = { kind: 'node', i, hk, alt: e.altKey }; renderSoon(); return; }
          }
        }
        A.sel = hitPath(layer, p); A.selPt = null; renderAll(); break;
      }
      case 'vbrush':
        if (layer.type !== 'vector') vectorLayer();
        A.drag = { kind: 'vbrush', raw: [{ x: p.x, y: p.y }], s: { x: p.x, y: p.y } }; break;
    }
  }
  function onMove(e) {
    if (!A.doc) return;
    const p = evPoint(e), d = A.drag;
    if (!d) return;
    switch (d.kind) {
      case 'pan': A.panX = d.px + e.clientX - d.sx; A.panY = d.py + e.clientY - d.sy; renderSoon(); break;
      case 'stroke': {
        const co = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        const evs = co.length ? co : [e];
        for (const ce of evs) strokeTo(evPoint(ce));
        renderSoon(); break;
      }
      case 'line': case 'rect': case 'ellipse':
        d.b = p;
        renderOverlay(k => { const sp = shapePath(d.kind, d.a, d.b); sp.stroke = A.fg; sp.width = A.shapeStroke || d.kind === 'line' ? A.size : 0; sp.fill = A.shapeFill && d.kind !== 'line' ? A.fg + '88' : null; k.save(); drawPath(k, sp); k.restore(); });
        break;
      case 'gradient':
        d.b = p; renderOverlay(k => { k.strokeStyle = '#fff'; k.beginPath(); k.moveTo(d.a.x, d.a.y); k.lineTo(d.b.x, d.b.y); k.stroke(); });
        break;
      case 'move': {
        const k = cel(L(), D().frame).getContext('2d'), dx = Math.round(p.x - d.a.x), dy = Math.round(p.y - d.a.y);
        k.clearRect(0, 0, D().w, D().h); k.drawImage(d.src, dx, dy); renderSoon(); break;
      }
      case 'vmove': {
        const dx = p.x - d.a.x, dy = p.y - d.a.y, orig = JSON.parse(d.orig);
        d.list.forEach((path, j) => path.pts.forEach((q, i) => { const o = orig[j].pts[i]; Object.assign(q, { x: o.x + dx, y: o.y + dy, ix: o.ix + dx, iy: o.iy + dy, ox: o.ox + dx, oy: o.oy + dy }); }));
        renderSoon(); break;
      }
      case 'rmove': L().ref.x = Math.round(d.x + p.x - d.a.x); L().ref.y = Math.round(d.y + p.y - d.a.y); renderSoon(); break;
      case 'penhandle': {
        const q = A.pen.pts[A.pen.pts.length - 1];
        q.ox = p.x; q.oy = p.y; q.ix = 2 * q.x - p.x; q.iy = 2 * q.y - p.y; renderSoon(); break;
      }
      case 'node': {
        const q = A.sel.pts[d.i];
        if (d.hk === 'pt') { const dx = p.x - q.x, dy = p.y - q.y; q.x += dx; q.y += dy; q.ix += dx; q.iy += dy; q.ox += dx; q.oy += dy; }
        else if (d.hk === 'out') { q.ox = p.x; q.oy = p.y; if (!e.altKey) { q.ix = 2 * q.x - p.x; q.iy = 2 * q.y - p.y; } }
        else { q.ix = p.x; q.iy = p.y; if (!e.altKey) { q.ox = 2 * q.x - p.x; q.oy = 2 * q.y - p.y; } }
        renderSoon(); break;
      }
      case 'vbrush': {
        const f = 1 - Math.min(0.9, A.smooth * 0.9);
        d.s = { x: d.s.x + (p.x - d.s.x) * f, y: d.s.y + (p.y - d.s.y) * f };
        d.raw.push(d.s);
        renderOverlay(k => { k.save(); k.strokeStyle = A.fg; k.lineWidth = A.vwidth; k.lineCap = 'round'; k.lineJoin = 'round'; k.beginPath(); d.raw.forEach((q, i) => i ? k.lineTo(q.x, q.y) : k.moveTo(q.x, q.y)); k.stroke(); k.restore(); });
        break;
      }
    }
  }
  function onUp(e) {
    const d = A.drag; A.drag = null;
    if (!d || !A.doc) return;
    const p = evPoint(e);
    switch (d.kind) {
      case 'stroke': endStroke(p); break;
      case 'line': case 'rect': case 'ellipse': if (Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) > 0.5) commitShape(d.kind, d.a, d.b); else renderOverlay(); break;
      case 'gradient': if (Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) > 0.5) gradientFill(d.a, d.b); break;
      case 'vbrush': {
        d.raw.push({ x: p.x, y: p.y });
        if (d.raw.length > 1) { const layer = L(); pushUndo(snapPaths(layer, D().frame)); const path = freehandToPath(d.raw); for (const m of mirrorPath(path)) paths(layer, D().frame).push(m); A.sel = path; }
        renderAll(); break;
      }
      default: renderAll();
    }
  }
  function onWheel(e) {
    e.preventDefault();
    const r = ov.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, before = toDoc(sx, sy);
    const z = e.deltaY < 0 ? A.zoom * 1.25 : A.zoom / 1.25;
    A.zoom = Math.max(0.25, Math.min(64, z));
    A.panX = sx - before.x * A.zoom; A.panY = sy - before.y * A.zoom;
    renderSoon();
  }

  // ---- panels ----------------------------------------------------------------
  const TOOLS = [['brush', '🖌'], ['pencil', '✎'], ['eraser', '⌫'], ['fill', '◧'], ['picker', '💧'], ['line', '╱'], ['rect', '▭'], ['ellipse', '◯'], ['gradient', '▤'], ['move', '✥'], ['pen', '✒'], ['node', '⌖'], ['vbrush', '〰'], ['hand', '✋']];
  function renderTools() {
    const box = $('artTools'); box.innerHTML = '';
    for (const [id, icon] of TOOLS) {
      const b = document.createElement('button'); b.textContent = icon; b.title = t('tool.' + id); b.dataset.tool = id;
      b.className = A.tool === id ? 'active' : '';
      b.onclick = () => setTool(id);
      box.appendChild(b);
    }
  }
  function setTool(id) { if (A.tool === 'pen' && id !== 'pen') finishPen(); A.tool = id; renderTools(); renderOptions(); renderSoon(); }
  function slider(label, key, min, max, step, fmt) {
    return `<label>${esc(t(label))} <input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${A[key]}"> <span>${fmt ? fmt(A[key]) : A[key]}</span></label>`;
  }
  function renderOptions() {
    const box = $('artOpts');
    const tl = A.tool;
    let h = `<button data-a="new">${esc(t('art.new'))}</button><button data-a="open">${esc(t('art.open'))}</button><button data-a="save">${esc(t('art.save'))}</button><button data-a="export">${esc(t('art.export'))}</button><button data-a="shapes" title="${esc(PX.tx('build a picture with shapes, with the dice or by hand, and paint over it here', 'construye una imagen con formas, con el dado o a mano, y pinta encima aquí'))}">🧩 ${esc(PX.tx('Shapes', 'Formas'))}</button><button data-a="fx" title="${esc(t('fx.tip'))}">${esc(t('fx.button'))}</button><button data-a="detail" title="${esc(t('det.tip'))}">${esc(t('det.button'))}</button><span class="sep"></span>`;
    const pct = v => Math.round(v * 100) + '%';
    if (['brush', 'eraser'].includes(tl)) h += slider('art.size', 'size', 1, 120, 1) + slider('art.hardness', 'hardness', 0, 1, 0.05, pct) + slider('art.opacity', 'opacity', 0.05, 1, 0.05, pct) + slider('art.smooth', 'smooth', 0, 1, 0.05, pct) + `<label><input type="checkbox" data-k="pixel" ${A.pixel ? 'checked' : ''}> ${esc(t('art.pixelPerfect'))}</label>`
      + `<label title="${esc(t('art.penTip'))}"><input type="checkbox" data-k="tablet" ${A.tablet ? 'checked' : ''}> ${esc(t('art.pen'))}</label>`
      + (A.tablet ? `<label title="${esc(t('art.pressureTip'))}"><input type="checkbox" data-k="pressSize" ${A.pressSize ? 'checked' : ''}> ${esc(t('art.pressSize'))}</label><label title="${esc(t('art.pressureTip'))}"><input type="checkbox" data-k="pressOpacity" ${A.pressOpacity ? 'checked' : ''}> ${esc(t('art.pressOpacity'))}</label>` : '');
    if (tl === 'pencil') h += slider('art.size', 'size', 1, 16, 1) + slider('art.opacity', 'opacity', 0.05, 1, 0.05, pct) + `<label><input type="checkbox" data-k="pixel" ${A.pixel ? 'checked' : ''}> ${esc(t('art.pixelPerfect'))}</label>`;
    if (tl === 'fill') h += slider('art.tolerance', 'tolerance', 0, 128, 1) + slider('art.opacity', 'opacity', 0.05, 1, 0.05, pct);
    if (['line', 'rect', 'ellipse'].includes(tl)) h += slider('art.width', 'size', 1, 40, 1) + slider('art.opacity', 'opacity', 0.05, 1, 0.05, pct) + `<label><input type="checkbox" data-k="shapeFill" ${A.shapeFill ? 'checked' : ''}> ${esc(t('art.fillShape'))}</label><label><input type="checkbox" data-k="shapeStroke" ${A.shapeStroke ? 'checked' : ''}> ${esc(t('art.strokeShape'))}</label>`;
    if (tl === 'gradient') h += `<select data-k="gradType"><option value="linear" ${A.gradType === 'linear' ? 'selected' : ''}>${esc(t('art.gradLinear'))}</option><option value="radial" ${A.gradType === 'radial' ? 'selected' : ''}>${esc(t('art.gradRadial'))}</option></select><select data-k="gradTo"><option value="clear" ${A.gradTo === 'clear' ? 'selected' : ''}>${esc(t('art.toClear'))}</option><option value="second" ${A.gradTo === 'second' ? 'selected' : ''}>${esc(t('art.toSecond'))}</option></select>` + slider('art.opacity', 'opacity', 0.05, 1, 0.05, pct);
    if (['pen', 'vbrush', 'node'].includes(tl)) h += slider('art.width', 'vwidth', 0, 40, 0.5) + (tl !== 'node' ? slider('art.smooth', 'smooth', 0, 1, 0.05, pct) : '') + `<label><input type="checkbox" data-k="shapeFill" ${A.shapeFill ? 'checked' : ''}> ${esc(t('art.fillShape'))}</label>`;
    if (tl === 'node' || tl === 'vbrush') h += `<span class="sep"></span><button data-a="smoothPath">${esc(t('art.smoothPath'))}</button><button data-a="straightenPath">${esc(t('art.straightenPath'))}</button><button data-a="closePath">${esc(t('art.closePath'))}</button><button data-a="deletePath">${esc(t('art.deletePath'))}</button>`;
    // always there: symmetry, tile mode, material preview and the RimWorld helpers
    const symOpt = ['off', 'h', 'v', 'both'].map(v => `<option value="${v}" ${A.sym === v ? 'selected' : ''}>${esc(t('rw.sym.' + v))}</option>`).join('');
    const matOpt = `<option value="">${esc(t('rw.noMaterial'))}</option><option value="compare" ${A.material === 'compare' ? 'selected' : ''}>${esc(t('rw.compare'))}</option>` +
      A.stuffs.map(s => `<option value="${s.color}" ${A.material === s.color ? 'selected' : ''}>${esc(s.label)}</option>`).join('');
    h += `<span class="sep"></span><label>${esc(t('rw.symmetry'))} <select data-k="sym">${symOpt}</select></label>
      <label title="${esc(t('rw.tileTip'))}"><input type="checkbox" data-k="tile" ${A.tile ? 'checked' : ''}> ${esc(t('rw.tile'))}</label>
      <span class="sep"></span><label title="${esc(t('rw.materialTip'))}">${esc(t('rw.preview'))} <select data-k="material">${matOpt}</select></label>
      <label title="${esc(t('rw.colorTwoTip'))}"><input type="color" data-k="material2" value="${A.material2 || '#ffffff'}"></label>
      <span class="sep"></span><button data-a="outline">${esc(t('rw.outline'))}</button><button data-a="shading">${esc(t('rw.shading'))}</button><button data-a="grey">${esc(t('rw.material'))}</button>`;
    box.innerHTML = h;
    box.querySelectorAll('[data-k]').forEach(el => {
      el.oninput = el.onchange = () => {
        const k = el.dataset.k;
        A[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? parseFloat(el.value) : el.value;
        if (el.type === 'range' && el.nextElementSibling) el.nextElementSibling.textContent = ['hardness', 'opacity', 'smooth'].includes(k) ? Math.round(A[k] * 100) + '%' : A[k];
        if (['sym', 'tile', 'material', 'material2'].includes(k)) render();
        // the pen switches are remembered; turning the pen on shows its two pressure choices
        if (["tablet", "pressSize", "pressOpacity"].includes(k)) { if (!S.settings.test) api.setSettings({ artPen: { pen: A.tablet, size: A.pressSize, opacity: A.pressOpacity } }).then(s => { if (s) S.settings = s; }); if (k === "tablet") renderOptions(); }
        if (A.sel && (k === 'vwidth' || k === 'shapeFill')) { pushUndo(snapPaths(L(), D().frame)); if (k === 'vwidth') A.sel.width = A.vwidth; else A.sel.fill = A.shapeFill ? A.fg : null; render(); }
      };
    });
    box.querySelectorAll('[data-a]').forEach(el => el.onclick = () => action(el.dataset.a));
  }
  function action(a) {
    if (a === 'new') return dialogNew();
    if (a === 'detail') return dialogDetail();
    if (a === 'open') return openFile();
    if (a === 'save') return save();
    if (a === 'export') return dialogExport();
    if (a === 'fx') return ArtFx.open();
    if (a === 'shapes') return SPR.choose();
    if (a === 'outline') return dialogOutline();
    if (a === 'shading') return dialogShading();
    if (a === 'grey') return dialogGrey();
    if (!A.sel) return;
    pushUndo(snapPaths(L(), D().frame));
    if (a === 'smoothPath') smoothPath(A.sel);
    if (a === 'straightenPath') straightenPath(A.sel);
    if (a === 'closePath') A.sel.closed = !A.sel.closed;
    if (a === 'deletePath') { const list = paths(L(), D().frame); list.splice(list.indexOf(A.sel), 1); A.sel = null; }
    renderAll();
  }
  function renderColors() {
    const box = $('artColors');
    box.innerHTML = `<div class="swrow"><div class="swatch" style="background:${A.fg}" title="1"><input type="color" id="artFg" value="${A.fg}"></div>
      <div class="swatch" style="background:${A.bg}" title="2"><input type="color" id="artBg" value="${A.bg}"></div>
      <button id="artSwap" title="X">⇄</button><input type="text" id="artHex" value="${A.fg}" style="width:80px"><button id="artAddSw">+</button></div>
      <div class="palette">${A.palette.map(c => `<div style="background:${c}" data-c="${c}" title="${c}"></div>`).join('')}</div>`;
    $('artFg').oninput = (e) => { A.fg = e.target.value; if (A.sel) { A.sel.stroke = A.fg; render(); } renderColorsSoon(); };
    $('artBg').oninput = (e) => { A.bg = e.target.value; renderColorsSoon(); };
    $('artSwap').onclick = () => { [A.fg, A.bg] = [A.bg, A.fg]; renderColors(); };
    $('artHex').onchange = (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { A.fg = e.target.value.toLowerCase(); renderColors(); } };
    $('artAddSw').onclick = () => { if (!A.palette.includes(A.fg)) { A.palette.push(A.fg); api.setSettings({ artPalette: A.palette }); renderColors(); } };
    box.querySelectorAll('.palette div').forEach(el => {
      el.onclick = () => { A.fg = el.dataset.c; if (A.sel) { A.sel.stroke = A.fg; render(); } renderColors(); };
      el.oncontextmenu = (e) => { e.preventDefault(); A.bg = el.dataset.c; renderColors(); };
    });
  }
  let colTimer = null;
  function renderColorsSoon() { clearTimeout(colTimer); colTimer = setTimeout(() => { const f = document.activeElement; if (f && f.type === 'color') { document.querySelectorAll('#artColors .swatch')[0].style.background = A.fg; document.querySelectorAll('#artColors .swatch')[1].style.background = A.bg; $('artHex').value = A.fg; } else renderColors(); }, 30); }

  function renderLayers() {
    const box = $('artLayers'), d = D(); box.innerHTML = '';
    const blends = ['source-over', 'multiply', 'screen', 'overlay', 'lighter', 'darken', 'lighten'];
    const bkey = { 'source-over': 'normal', multiply: 'multiply', screen: 'screen', overlay: 'overlay', lighter: 'lighter', darken: 'darken', lighten: 'lighten' };
    for (let i = d.layers.length - 1; i >= 0; i--) {
      const l = d.layers[i];
      const row = document.createElement('div');
      row.className = 'lrow' + (i === d.active ? ' active' : '');
      const kind = l.type === 'paint' ? '🖌' : l.type === 'vector' ? '✒' : '🖼';
      row.innerHTML = `<span class="eye ${l.visible ? '' : 'off'}">👁</span><span class="lock ${l.locked ? '' : 'off'}">🔒</span><span>${kind}</span><span class="lname">${esc(l.name)}</span><span class="lkind">${Math.round(l.opacity * 100)}%</span>`;
      row.querySelector('.eye').onclick = (e) => { e.stopPropagation(); l.visible = !l.visible; renderAll(); };
      row.querySelector('.lock').onclick = (e) => { e.stopPropagation(); l.locked = !l.locked; renderLayers(); };
      row.onclick = () => { if (A.pen) finishPen(); d.active = i; A.sel = null; renderAll(); };
      row.querySelector('.lname').ondblclick = () => {
        const inp = document.createElement('input'); inp.type = 'text'; inp.value = l.name; inp.style.width = '100%';
        const nm = row.querySelector('.lname'); nm.replaceWith(inp); inp.focus(); inp.select();
        const done = () => { l.name = inp.value || l.name; renderAll(); };
        inp.onblur = done; inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); };
      };
      box.appendChild(row);
    }
    const l = L();
    const ctrl = document.createElement('div'); ctrl.className = 'lctrl';
    ctrl.innerHTML = `<select id="lBlend">${blends.map(b => `<option value="${b}" ${l.blend === b ? 'selected' : ''}>${esc(t('blend.' + bkey[b]))}</option>`).join('')}</select>
      <input type="range" id="lOpacity" min="0" max="1" step="0.05" value="${l.opacity}" title="${esc(t('art.opacity'))}">
      ${l.type === 'ref' ? `<input type="range" id="lScale" min="0.25" max="8" step="0.25" value="${l.ref.scale}" title="scale"><button id="lFit" class="mini" title="${esc(t('det.fitTip'))}">${esc(t('det.fit'))}</button>` : ''}
      <button data-l="add">${esc(t('layer.add'))}</button><button data-l="addv">${esc(t('layer.addVector'))}</button><button data-l="dup">${esc(t('layer.dup'))}</button>
      <button data-l="del">${esc(t('layer.del'))}</button><button data-l="up">▲</button><button data-l="down">▼</button><button data-l="merge">${esc(t('layer.merge'))}</button>`;
    box.appendChild(ctrl);
    $('lBlend').onchange = (e) => { l.blend = e.target.value; render(); };
    $('lOpacity').oninput = (e) => { l.opacity = parseFloat(e.target.value); render(); };
    if ($('lScale')) $('lScale').oninput = (e) => { l.ref.scale = parseFloat(e.target.value); render(); };
    if ($('lFit')) $('lFit').onclick = () => { fitRef(l); renderAll(); };
    ctrl.querySelectorAll('[data-l]').forEach(b => b.onclick = () => layerOp(b.dataset.l));
  }
  function layerOp(op) {
    const d = D(); pushUndo(snapDoc());
    const i = d.active;
    if (op === 'add' || op === 'addv') { d.layers.splice(i + 1, 0, makeLayer(op === 'add' ? 'paint' : 'vector')); d.active = i + 1; }
    if (op === 'dup') { const c = cloneLayer(d.layers[i]); c.id = nextId++; c.name += ' +'; d.layers.splice(i + 1, 0, c); d.active = i + 1; }
    if (op === 'del' && d.layers.length > 1) { d.layers.splice(i, 1); d.active = Math.max(0, i - 1); }
    if (op === 'up' && i < d.layers.length - 1) { [d.layers[i], d.layers[i + 1]] = [d.layers[i + 1], d.layers[i]]; d.active++; }
    if (op === 'down' && i > 0) { [d.layers[i], d.layers[i - 1]] = [d.layers[i - 1], d.layers[i]]; d.active--; }
    if (op === 'merge' && i > 0) {
      const top = d.layers[i], below = d.layers[i - 1];
      if (below.type === 'paint') {
        for (let f = 0; f < d.frames; f++) { const lc = layerCanvas(top, top.type === 'ref' ? 0 : f); if (!lc) continue; const k = cel(below, f).getContext('2d'); k.globalAlpha = top.opacity; k.globalCompositeOperation = top.blend; k.drawImage(lc, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'; }
        d.layers.splice(i, 1); d.active = i - 1;
      }
    }
    A.sel = null; renderAll();
  }

  // ---- timeline (frames) ------------------------------------------------------
  function hasContent(l, f) { return l.type === 'paint' ? !!l.cels[f] : l.type === 'vector' ? (l.paths[f] || []).length > 0 : f === 0; }
  function renderTimeline() {
    const box = $('artTimeline'), d = D();
    let h = `<div class="tlbar"><b class="small">${esc(t('art.timeline'))}</b><button data-f="add">${esc(t('tl.add'))}</button><button data-f="dup">${esc(t('tl.dup'))}</button><button data-f="del">${esc(t('tl.del'))}</button>
      <button data-f="play">${esc(A.playing ? t('tl.stop') : t('tl.play'))}</button><input type="number" id="tlFps" min="1" max="60" value="${d.fps}"> <span class="small">${esc(t('tl.fps'))}</span>
      <label class="small"><input type="checkbox" id="tlOnion" ${A.onion ? 'checked' : ''}> ${esc(t('tl.onion'))}</label></div><div class="tlgrid">`;
    h += `<div class="tlrow tlhead"><div class="tlname"></div>${Array.from({ length: d.frames }, (_, f) => `<div class="tlcell ${f === d.frame ? 'cur' : ''}" data-fr="${f}">${f + 1}</div>`).join('')}</div>`;
    for (let i = d.layers.length - 1; i >= 0; i--) {
      const l = d.layers[i];
      h += `<div class="tlrow"><div class="tlname" style="${i === d.active ? 'color:#fff' : ''}">${esc(l.name)}</div>${Array.from({ length: d.frames }, (_, f) => `<div class="tlcell ${f === d.frame ? 'cur' : ''}" data-fr="${f}" data-li="${i}">${hasContent(l, f) ? '●' : '○'}</div>`).join('')}</div>`;
    }
    box.innerHTML = h + '</div>';
    box.querySelectorAll('.tlcell').forEach(c => c.onclick = () => { if (A.pen) finishPen(); d.frame = +c.dataset.fr; if (c.dataset.li !== undefined) d.active = +c.dataset.li; A.sel = null; renderAll(); });
    box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => frameOp(b.dataset.f));
    $('tlFps').onchange = (e) => { d.fps = Math.max(1, Math.min(60, +e.target.value || 8)); if (A.playing) { frameOp('play'); frameOp('play'); } };
    $('tlOnion').onchange = (e) => { A.onion = e.target.checked; render(); };
  }
  function frameOp(op) {
    const d = D();
    if (op === 'play') {
      if (A.playing) { clearInterval(A.playing); A.playing = null; }
      else A.playing = setInterval(() => { d.frame = (d.frame + 1) % d.frames; render(); renderTimeline(); }, 1000 / d.fps);
      return renderTimeline();
    }
    pushUndo(snapDoc());
    const at = d.frame + 1;
    const shift = (l, from, dir) => {
      for (const key of ['cels', 'paths']) {
        const o = l[key], n = {};
        for (const [f, v] of Object.entries(o)) { const fi = +f; if (dir > 0) n[fi >= from ? fi + 1 : fi] = v; else if (fi !== from) n[fi > from ? fi - 1 : fi] = v; }
        l[key] = n;
      }
    };
    if (op === 'add' || op === 'dup') {
      for (const l of d.layers) {
        if (l.type === 'ref') continue;
        shift(l, at, 1);
        if (op === 'dup') {
          if (l.cels[d.frame]) { const c = document.createElement('canvas'); c.width = d.w; c.height = d.h; c.getContext('2d').drawImage(l.cels[d.frame], 0, 0); l.cels[at] = c; }
          if (l.paths[d.frame]) l.paths[at] = JSON.parse(JSON.stringify(l.paths[d.frame]));
        }
      }
      d.frames++; d.frame = at;
    }
    if (op === 'del' && d.frames > 1) { for (const l of d.layers) if (l.type !== 'ref') shift(l, d.frame, -1); d.frames--; d.frame = Math.min(d.frame, d.frames - 1); }
    A.sel = null; renderAll();
  }

  // ---- references: every picture of the game --------------------------------------
  const thumbCache = new Map();
  async function renderRefs(query) {
    const box = $('artRefs');
    if (!S.ready) { box.innerHTML = `<div class="hint">${esc(t('pip.building'))}</div>`; return; }
    box.innerHTML = `<div style="padding:4px;display:flex;gap:4px"><input type="text" id="refQ" placeholder="${esc(t('ref.search'))}" value="${esc(query || '')}"><button id="refUp">${esc(t('ref.up'))}</button></div>
      <div class="small" style="padding:0 6px">${esc(query ? '' : A.refFolder || '/')}</div><div class="refgrid" id="refGrid"></div><div class="small" style="padding:4px 6px">${esc(t('ref.note'))}</div>`;
    const q = $('refQ'); let timer = null;
    q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => renderRefs(q.value.trim()), 300); };
    $('refUp').onclick = () => { A.refFolder = A.refFolder.includes('/') ? A.refFolder.slice(0, A.refFolder.lastIndexOf('/')) : ''; renderRefs(''); };
    const list = await api.brain('pictures', query ? { query, limit: 120 } : { folder: A.refFolder, limit: 160 });
    const grid = $('refGrid');
    if (!grid) return;
    for (const it of list) {
      const el = document.createElement('div');
      el.className = 'refitem' + (it.dir ? ' dir' : '');
      el.title = it.path + (it.source ? ' (' + it.source + ')' : '');
      if (it.dir) { el.textContent = '📁 ' + it.path.split('/').pop(); el.onclick = () => { A.refFolder = it.path; renderRefs(''); }; }
      else { el.textContent = it.path.split('/').pop(); el.onclick = () => addReference(it.path); }
      grid.appendChild(el);
    }
    // thumbnails, a few at a time
    const items = list.filter(x => !x.dir).slice(0, 120);
    const els = [...grid.querySelectorAll('.refitem:not(.dir)')];
    let i = 0;
    const worker = async () => { while (i < items.length) { const k = i++; const url = await refThumb(items[k].path); if (url && els[k] && els[k].isConnected) els[k].innerHTML = `<img src="${url}">`; } };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }
  async function refThumb(path) {
    if (thumbCache.has(path)) return thumbCache.get(path);
    const r = await api.brain('gameTexture', { path, max: 64 }).catch(() => null);
    const url = r ? 'data:image/png;base64,' + r.png : null;
    thumbCache.set(path, url);
    return url;
  }
  async function addReference(path) {
    const r = await api.brain('gameTexture', { path }).catch(() => null);
    if (!r) return;
    const img = new Image();
    await new Promise(res => { img.onload = res; img.src = 'data:image/png;base64,' + r.png; });
    const d = D(); pushUndo(snapDoc());
    const l = makeLayer('ref', '🖼 ' + path.split('/').pop());
    const scale = Math.min(d.w / img.width, d.h / img.height);
    l.ref = { img, path, x: Math.round((d.w - img.width * scale) / 2), y: Math.round((d.h - img.height * scale) / 2), scale: scale >= 1 ? Math.floor(scale) : scale };
    l.opacity = 0.5;
    d.layers.splice(0, 0, l);   // at the bottom, under the drawing
    d.active = Math.min(d.layers.length - 1, d.active + 1);
    renderAll();
    return l;
  }

  // ---- dialogs, files, export --------------------------------------------------
  function modal(html, onOk) {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="box">${html}<div class="btns"><button data-m="cancel">${esc(t('new.cancel'))}</button><button data-m="ok">OK</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('[data-m=cancel]').onclick = () => m.remove();
    m.querySelector('[data-m=ok]').onclick = async () => { const close = await onOk(m); if (close !== false) m.remove(); };
    m.addEventListener('keydown', e => e.stopPropagation());
    return m;
  }
  // the reference fills the picture (as big as fits, centred)
  function fitRef(l) {
    const d = D(), img = l.ref.img; pushUndo(snapDoc());
    l.ref.scale = Math.min(d.w / img.width, d.h / img.height);
    l.ref.x = Math.round((d.w - img.width * l.ref.scale) / 2); l.ref.y = Math.round((d.h - img.height * l.ref.scale) / 2);
  }
  // more (or less) detail: the picture gets 2 or 4 times the pixels; in the game it keeps its size (the game draws a
  // texture at the thing's draw size whatever its pixels). Paint layers, vector shapes, references and the side guides follow.
  async function resizeDoc(f, smooth) {
    const d = D(); pushUndo(snapDoc());
    const fx = Array.isArray(f) ? f[0] : f, fy = Array.isArray(f) ? f[1] : f;
    const W = Math.max(1, Math.min(4096, Math.round(d.w * fx))), H = Math.max(1, Math.min(4096, Math.round(d.h * fy)));
    const XK = new Set(['x', 'x1', 'x2', 'cx', 'hx', 'ix', 'ox', 'rx', 'w', 'width']), YK = new Set(['y', 'y1', 'y2', 'cy', 'hy', 'iy', 'oy', 'ry', 'h']);
    const KEYS = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'size', 'width', 'w', 'h', 'r', 'hx', 'hy', 'ix', 'iy', 'ox', 'oy', 'rx', 'ry']);
    const scale = (o) => { if (Array.isArray(o)) o.forEach(scale); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (typeof o[k] === 'number' && KEYS.has(k)) o[k] *= XK.has(k) ? fx : YK.has(k) ? fy : Math.sqrt(fx * fy); else scale(o[k]); } };
    for (const l of d.layers) {
      for (const [k, c] of Object.entries(l.cels)) { const n = document.createElement('canvas'); n.width = W; n.height = H; const x = n.getContext('2d'); x.imageSmoothingEnabled = !!smooth; x.drawImage(c, 0, 0, W, H); l.cels[k] = n; }
      scale(l.paths);
      if (l.ref) { l.ref.x = Math.round(l.ref.x * fx); l.ref.y = Math.round(l.ref.y * fy); l.ref.scale *= Math.min(fx, fy); }
    }
    d.w = W; d.h = H;
    if (A.sides) await buildSideRefs();
    fit(); renderAll();
    return { w: W, h: H };
  }
  function dialogDetail() {
    const m = modal(`<h3>${esc(t('det.title'))}</h3><div class="small">${esc(t('det.now', { w: D().w, h: D().h }))}</div>
      <div style="display:flex;gap:6px;margin:6px 0"><button data-f="2">×2</button><button data-f="4">×4</button><button data-f="0.5">÷2</button><span class="small">${esc(t('det.any'))}</span> ×<input type="number" id="detF" value="1.5" min="0.05" max="16" step="any" style="width:64px"><button id="detGo">OK</button><span class="small">${esc(t('det.orSize'))}</span><input type="number" id="detW" value="${D().w}" style="width:64px">×<input type="number" id="detH" value="${D().h}" style="width:64px"><button id="detGoSize">OK</button></div>
      <label class="small"><input type="checkbox" id="detSmooth"> ${esc(t('det.smooth'))}</label><div class="small dim">${esc(t('det.help'))}</div>`, () => true);
    m.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => { await resizeDoc(+b.dataset.f, $('detSmooth').checked); m.remove(); });
    $('detGo').onclick = async () => { const f = +$('detF').value; if (f > 0) { await resizeDoc(f, $('detSmooth').checked); m.remove(); } };
    $('detGoSize').onclick = async () => { const w = +$('detW').value, h = +$('detH').value; if (w > 0 && h > 0) { await resizeDoc([w / D().w, h / D().h], $('detSmooth').checked); m.remove(); } };
  }
  function dialogNew() {
    const presets = [[64, 64, '64 · item'], [128, 128, '128 · item / pawn'], [256, 256, '256 · 2×2 building'], [128, 256, '128×256 · tall'], [512, 512, '512 · large'], [32, 32, '32 · pixel art']];
    const m = modal(`<h3>${esc(t('new.title'))}</h3><label>${esc(t('new.w'))} <input type="number" id="nW" value="${D() ? D().w : 128}" min="1" max="4096"></label>
      <label>${esc(t('new.h'))} <input type="number" id="nH" value="${D() ? D().h : 128}" min="1" max="4096"></label>
      <div class="small">${esc(t('new.presets'))}</div><div style="display:flex;flex-wrap:wrap;gap:4px">${presets.map(p => `<button data-w="${p[0]}" data-h="${p[1]}">${p[2]}</button>`).join('')}</div>
      <label>${esc(t('det.detail'))} <input type="number" id="nDet" value="1" min="0.1" max="16" step="any" style="width:70px" list="detList"><datalist id="detList"><option value="1"><option value="2"><option value="3"><option value="4"></datalist></label><div class="small dim">${esc(t('det.help'))}</div>
      <div style="margin-top:8px"><button id="nSides">${esc(t('sd.title'))}…</button></div>`,
      () => { const k = +$('nDet').value || 1; newDoc(Math.max(1, Math.min(4096, (+$('nW').value || 64) * k)), Math.max(1, Math.min(4096, (+$('nH').value || 64) * k))); });
    m.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { $('nW').value = b.dataset.w; $('nH').value = b.dataset.h; });
    $('nSides').onclick = () => { m.remove(); dialogSides(); };
  }
  function serialize() {
    const d = D();
    return JSON.stringify({ format: 'rmsart', version: 1, w: d.w, h: d.h, name: d.name, fps: d.fps, frames: d.frames, active: d.active,
      layers: d.layers.map(l => ({ type: l.type, name: l.name, visible: l.visible, locked: l.locked, opacity: l.opacity, blend: l.blend,
        cels: Object.fromEntries(Object.entries(l.cels).map(([f, c]) => [f, c.toDataURL('image/png')])), paths: l.paths,
        ref: l.ref ? { path: l.ref.path, x: l.ref.x, y: l.ref.y, scale: l.ref.scale } : null })),
      sides: A.sides ? { mode: A.sides.mode, body: A.sides.body, animal: A.sides.animal, exportPath: A.sides.exportPath } : null });
  }
  async function load(json) {
    const o = JSON.parse(json);
    A.doc = { w: o.w, h: o.h, name: o.name, fps: o.fps || 8, frames: o.frames || 1, frame: 0, active: o.active || 0, layers: [] };
    for (const s of o.layers) {
      const l = makeLayer(s.type, s.name); Object.assign(l, { visible: s.visible, locked: s.locked, opacity: s.opacity, blend: s.blend, paths: s.paths || {} });
      for (const [f, url] of Object.entries(s.cels || {})) { const img = new Image(); await new Promise(r => { img.onload = r; img.src = url; }); const c = cel(l, f); c.getContext('2d').drawImage(img, 0, 0); }
      if (s.ref) { const r = await api.brain('gameTexture', { path: s.ref.path }).catch(() => null); if (r) { const img = new Image(); await new Promise(res => { img.onload = res; img.src = 'data:image/png;base64,' + r.png; }); l.ref = Object.assign({ img }, s.ref); } }
      A.doc.layers.push(l);
    }
    leaveSides();
    if (o.sides) {
      A.sides = { ...o.sides, refs: {}, refOpacity: 0.45, onExport: null, defName: '', alsoOthers: false };
      $('artSides').classList.remove('hidden');
      await buildSideRefs();
    }
    A.undo = []; A.redo = []; A.savedTop = undefined; fit(); renderAll();
  }
  async function save() {
    let file = A.lastFile;
    if (!file) {
      const name = (D().name || 'picture').replace(/[<>:"/\\|?*]+/g, '');
      file = S.project ? S.project + '\\Art\\' + name + '.rmsart' : await api.saveFileDialog({ defaultPath: name + '.rmsart', filters: [{ name: 'RW-mod studio art', extensions: ['rmsart'] }] });
      if (!file) return;
    }
    await api.write(file, serialize());
    A.lastFile = file; A.savedTop = A.undo[A.undo.length - 1];
    $('stLibrary').textContent = t('art.saved', { name: file.split(/[\\/]/).pop() });
    return file;
  }
  async function openFile(file) {
    file = file || await api.openFileDialog({ defaultPath: S.project ? S.project + '\\Art' : undefined, filters: [{ name: 'RW-mod studio art', extensions: ['rmsart'] }] });
    if (!file) return;
    await load(await api.read(file));
    A.lastFile = file;
  }
  const b64 = (c) => c.toDataURL('image/png').split(',')[1];
  async function exportTo(path, mode, mask) {
    if (!S.project) return { error: t('exp.noProject') };
    const d = D(), base = S.project + '\\Textures\\' + path.replace(/\//g, '\\').replace(/^\\+|\\+$/g, '');
    const name = base.split('\\').pop();
    const files = [];
    const put = async (file, canvas) => { await api.writeBase64(file, b64(canvas)); files.push(file); };
    const maskOf = (f) => composite(f, true, true);
    if (mode === 'single') { await put(base + '.png', composite(d.frame, true)); if (mask) await put(base + '_m.png', maskOf(d.frame)); }
    if (mode === 'multi') {
      const dirs = ['south', 'east', 'north'];
      // the game looks for <path>_southm / _eastm / _northm (Graphic_Multi.Init: path + "_south" + "m")
      for (let i = 0; i < 3; i++) { const f = Math.min(i, d.frames - 1); await put(`${base}_${dirs[i]}.png`, composite(f, true)); if (mask) await put(`${base}_${dirs[i]}m.png`, maskOf(f)); }
    }
    const frameName = (f) => `${name}_${String.fromCharCode(97 + (f % 26))}${f >= 26 ? Math.floor(f / 26) : ''}`;
    if (mode === 'frames' || mode === 'flicker' || mode === 'fleck') for (let f = 0; f < d.frames; f++) await put(`${base}\\${frameName(f)}.png`, composite(f, true));
    const texRel = path.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    // A thing that flickers between the frames (the game shows a random frame every 15 ticks, like fire)
    if (mode === 'flicker') {
      const snippet = `<graphicData>\n  <texPath>${texRel}</texPath>\n  <graphicClass>Graphic_Flicker</graphicClass>\n</graphicData>`;
      try { await navigator.clipboard.writeText(snippet); } catch (e) { }
      if (typeof refreshTree === 'function') refreshTree();
      return { files, snippet };
    }
    // A fleck (a small effect) whose every puff takes one of the frames, and an effecter that throws it.
    // The base game has no frame-by-frame fleck animation: that needs a framework (P7).
    if (mode === 'fleck') {
      const prefix = await projectPrefix();
      const clean = name.replace(/[^A-Za-z0-9_]/g, '') || 'Effect';
      const fleck = `${prefix}_${clean}`, effecter = `${prefix}_${clean}Effect`;
      const lis = [];
      for (let f = 0; f < d.frames; f++) lis.push(`      <li>\n        <graphicClass>Graphic_Fleck</graphicClass>\n        <texPath>${texRel}/${frameName(f)}</texPath>\n        <shaderType>TransparentPostLight</shaderType>\n        <renderInstanced>true</renderInstanced>\n      </li>`);
      const xml = `<?xml version="1.0" encoding="utf-8"?>\n<Defs>\n\n  <!-- Made by RW-mod studio from the frames of "${clean}": each puff takes one of the pictures at random. -->\n  <FleckDef ParentName="FleckBase_RandomGraphic_Thrown">\n    <defName>${fleck}</defName>\n    <randomGraphics>\n${lis.join('\n')}\n    </randomGraphics>\n    <altitudeLayer>MoteOverhead</altitudeLayer>\n    <fadeInTime>0.05</fadeInTime>\n    <solidTime>0.4</solidTime>\n    <fadeOutTime>0.5</fadeOutTime>\n    <growthRate>0.5</growthRate>\n  </FleckDef>\n\n  <!-- Use it from C# or other defs: ${effecter}.Spawn(...). It throws 3 to 5 puffs. -->\n  <EffecterDef>\n    <defName>${effecter}</defName>\n    <children>\n      <li>\n        <subEffecterClass>SubEffecter_SprayerTriggered</subEffecterClass>\n        <fleckDef>${fleck}</fleckDef>\n        <burstCount>3~5</burstCount>\n        <speed>0.4~0.8</speed>\n        <scale>0.6~1</scale>\n        <spawnLocType>OnSource</spawnLocType>\n      </li>\n    </children>\n  </EffecterDef>\n\n</Defs>\n`;
      let defFile = S.project + '\\Defs\\Effects_' + clean + '.xml';
      for (let k = 2; await api.exists(defFile); k++) defFile = S.project + '\\Defs\\Effects_' + clean + '_' + k + '.xml';
      await api.write(defFile, xml);
      files.push(defFile);
      if (typeof refreshTree === 'function') refreshTree();
      return { files, defFile, fleck, effecter };
    }
    if (mode === 'sheet') {
      const c = document.createElement('canvas'); c.width = d.w * d.frames; c.height = d.h;
      for (let f = 0; f < d.frames; f++) c.getContext('2d').drawImage(composite(f, true), f * d.w, 0);
      await put(base + '.png', c);
    }
    if (typeof refreshTree === 'function') refreshTree();
    return { files };
  }
  // The defName prefix the project already uses (the most common "Prefix_" of its defs).
  async function projectPrefix() {
    try {
      const nodes = await api.brain('projectGraph');
      const count = new Map();
      for (const n of nodes || []) { const m = /^([A-Za-z0-9]+)_/.exec(n.defName || ''); if (m) count.set(m[1], (count.get(m[1]) || 0) + 1); }
      const best = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best) return best[0];
    } catch (e) { }
    return Home.prefixFrom(S.projectInfo?.name || (S.project || 'Mod').split(/[\\/]/).pop());
  }
  function dialogExport() {
    const guess = 'Things/Item/' + (D().name || 'MyPicture').replace(/[^A-Za-z0-9_]+/g, '');
    const m = modal(`<h3>${esc(t('exp.title'))}</h3><label>${esc(t('exp.path'))} <input type="text" id="eP" value="${esc(A.lastExport || guess)}" style="width:280px"></label>
      ${['single', 'multi', 'frames', 'sheet', 'flicker', 'fleck'].map((k, i) => `<label><input type="radio" name="eM" value="${k}" ${i === 0 ? 'checked' : ''}> ${esc(t('exp.' + k))}</label>`).join('')}
      <label><input type="checkbox" id="eMask"> ${esc(t('exp.mask'))}</label><div class="small" id="eMsg"></div>`,
      async (mm) => {
        const r = await exportTo($('eP').value.trim(), mm.querySelector('input[name=eM]:checked').value, $('eMask').checked);
        if (r.error) { $('eMsg').textContent = r.error; return false; }
        A.lastExport = $('eP').value.trim();
        $('stLibrary').textContent = r.snippet ? t('exp.flickerDone', { n: r.files.length, path: 'Textures/' + A.lastExport })
          : r.fleck ? t('exp.fleckDone', { n: r.files.length - 1, fleck: r.fleck, effecter: r.effecter, file: r.defFile.split(/[\\/]/).pop() })
          : t('exp.done', { n: r.files.length, path: 'Textures/' + A.lastExport });
      });
  }
  function addLayerFromCanvas(c, name) {
    if (!A.doc) newDoc(c.width, c.height);
    const d = D(); pushUndo(snapDoc());
    const l = makeLayer('paint', name);
    const k = cel(l, d.frame).getContext('2d');
    k.imageSmoothingEnabled = false;
    k.drawImage(c, 0, 0, c.width, c.height, 0, 0, d.w, d.h);
    d.layers.splice(d.active + 1, 0, l); d.active++;
    renderAll();
  }

  // ---- RimWorld helpers: outlines, shading, material (greyscale) pictures ----------
  function sourceCanvas(all) { return all ? composite(D().frame, true) : layerCanvas(L(), D().frame) || composite(D().frame, true); }
  function newLayerWith(c, name, below) {
    const d = D(); pushUndo(snapDoc());
    const l = makeLayer('paint', name); cel(l, d.frame).getContext('2d').drawImage(c, 0, 0);
    d.layers.splice(below ? d.active : d.active + 1, 0, l); d.active = below ? d.active : d.active + 1;
    renderAll(); return l;
  }
  // Automatic outline from the shape's edges. where: outside | inside | center; corners: sharp | round;
  // edges: outer (around the shape) | both (also between colour areas); colour: solid | darker (of the colour beside it).
  function makeOutline(o) {
    const src = sourceCanvas(o.all), w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sd[(y * w + x) * 4 + 3] > 40;
    const edge = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!inside(x, y)) continue;
      if (!inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1)) edge[y * w + x] = 1;
      else if (o.edges === 'both') {
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const j = ((y + dy) * w + x + dx) * 4;
          const diff = Math.abs(sd[i] - sd[j]) + Math.abs(sd[i + 1] - sd[j + 1]) + Math.abs(sd[i + 2] - sd[j + 2]);
          const li = sd[i] + sd[i + 1] + sd[i + 2], lj = sd[j] + sd[j + 1] + sd[j + 2];
          if (diff > o.threshold * 3 && li <= lj) edge[y * w + x] = 2;   // line on the darker side only
        }
      }
    }
    const r = o.width, out = document.createElement('canvas'); out.width = w; out.height = h;
    const od = out.getContext('2d').createImageData(w, h), d2 = od.data;
    const [cr, cg, cb] = hexToRgb(o.color);
    // distance to the nearest edge pixel: square (sharp corners) or round
    const dist = (dx, dy) => o.corners === 'round' ? Math.hypot(dx, dy) : Math.max(Math.abs(dx), Math.abs(dy));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const isIn = inside(x, y);
      let best = 1e9, near = null, kind = 0;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const e = edge[ny * w + nx];
        if (!e) continue;
        const dd = dist(dx, dy);
        if (dd < best) { best = dd; near = (ny * w + nx) * 4; kind = e; }
      }
      if (near === null) continue;
      let ok;
      if (kind === 2) ok = isIn && best <= r - 1;                      // line between colour areas
      else if (o.where === 'outside') ok = !isIn && best <= r;          // around the shape
      else if (o.where === 'inside') ok = isIn && best <= r - 1;        // on the shape's own border
      else ok = isIn ? best <= Math.floor((r - 1) / 2) : best <= Math.ceil(r / 2);   // half in, half out
      if (!ok) continue;
      const p = (y * w + x) * 4;
      if (o.mode === 'darker' && near !== null) { d2[p] = sd[near] * o.dark; d2[p + 1] = sd[near + 1] * o.dark; d2[p + 2] = sd[near + 2] * o.dark; }
      else { d2[p] = cr; d2[p + 1] = cg; d2[p + 2] = cb; }
      d2[p + 3] = 255;
    }
    out.getContext('2d').putImageData(od, 0, 0);
    return newLayerWith(out, o.name || 'Outline');
  }
  // Soft light from the top-left, like RimWorld's pictures: highlights on one side, shadow on the other.
  function makeShading(o) {
    const src = sourceCanvas(o.all), w = src.width, h = src.height;
    const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sd[(y * w + x) * 4 + 3] > 40;
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const od = out.getContext('2d').createImageData(w, h), d2 = od.data;
    const ang = (o.angle || 315) * Math.PI / 180, lx = Math.cos(ang), ly = -Math.sin(ang);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      let toLight = o.width + 1, toDark = o.width + 1;
      for (let s = 1; s <= o.width; s++) {
        if (toLight > o.width && !inside(Math.round(x + lx * s), Math.round(y + ly * s))) toLight = s;
        if (toDark > o.width && !inside(Math.round(x - lx * s), Math.round(y - ly * s))) toDark = s;
      }
      const p = (y * w + x) * 4;
      if (toLight <= o.width) { const a = (1 - (toLight - 1) / o.width) * o.strength; d2[p] = d2[p + 1] = d2[p + 2] = 255; d2[p + 3] = 255 * a; }
      else if (toDark <= o.width) { const a = (1 - (toDark - 1) / o.width) * o.strength; d2[p] = d2[p + 1] = d2[p + 2] = 0; d2[p + 3] = 255 * a; }
    }
    if (o.steps > 1) for (let i = 3; i < d2.length; i += 4) d2[i] = Math.round(d2[i] / 255 * o.steps) / o.steps * 255;   // cel shading: a few flat tones
    out.getContext('2d').putImageData(od, 0, 0);
    return newLayerWith(out, o.name || 'Shading');
  }
  // Grey pictures for materials: the game multiplies the picture by the material's colour,
  // so it must be grey/white. Keeps the light and dark of the picture, makes the lightest part near white.
  function makeGreyscale(o) {
    const layer = L();
    if (layer.type !== 'paint') return;
    pushUndo(snapCel(layer, D().frame));
    const c = cel(layer, D().frame), k = c.getContext('2d'), img = k.getImageData(0, 0, c.width, c.height), dt = img.data;
    let max = 0, min = 255;
    for (let i = 0; i < dt.length; i += 4) if (dt[i + 3] > 40) { const v = 0.299 * dt[i] + 0.587 * dt[i + 1] + 0.114 * dt[i + 2]; max = Math.max(max, v); min = Math.min(min, v); }
    const top = o.white / 100 * 255;
    for (let i = 0; i < dt.length; i += 4) {
      if (!dt[i + 3]) continue;
      let v = 0.299 * dt[i] + 0.587 * dt[i + 1] + 0.114 * dt[i + 2];
      // scale so the lightest part becomes "top": light and dark keep their proportions (good for tinting)
      if (o.stretch && max > 0) v = v * top / max;
      dt[i] = dt[i + 1] = dt[i + 2] = Math.max(0, Math.min(255, v));
    }
    k.putImageData(img, 0, 0);
    renderAll();
  }
  // Will this picture tint well? Too dark = every material looks muddy; colourful = tints come out wrong.
  function materialCheck() {
    const dt = composite(D().frame, true).getContext('2d').getImageData(0, 0, D().w, D().h).data;
    let n = 0, lum = 0, sat = 0, bright = 0;
    for (let i = 0; i < dt.length; i += 4) {
      if (dt[i + 3] < 40) continue;
      const r = dt[i], g = dt[i + 1], b = dt[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      lum += 0.299 * r + 0.587 * g + 0.114 * b; sat += mx ? (mx - mn) / mx : 0; if (mx > 200) bright++; n++;
    }
    if (!n) return { n: 0 };
    return { n, lum: lum / n, sat: sat / n, bright: bright / n };
  }
  // Preview: the picture as the game would show it made of this material; a "mask" layer (red = colour one,
  // green = colour two) limits where each colour goes, like the game's _m mask pictures.
  function materialPreview(src, col1, col2) {
    const d = D(), maskL = d.layers.find(l => /^mask/i.test(l.name) && l.type === 'paint');
    if (!maskL) return tint(src, col1);
    const m = layerCanvas(maskL, d.frame);
    if (!m) return tint(src, col1);
    const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h;
    const s = src.getContext('2d').getImageData(0, 0, w, h), md = m.getContext('2d').getImageData(0, 0, w, h).data, sd = s.data;
    const a = hexToRgb(col1).map(v => v / 255), b = hexToRgb(col2 || '#ffffff').map(v => v / 255);
    for (let i = 0; i < sd.length; i += 4) {
      const mr = md[i] / 255 * (md[i + 3] / 255), mg = md[i + 1] / 255 * (md[i + 3] / 255);
      for (let ch = 0; ch < 3; ch++) sd[i + ch] = sd[i + ch] * (1 + (a[ch] - 1) * mr) * (1 + (b[ch] - 1) * mg);
    }
    c.getContext('2d').putImageData(s, 0, 0);
    return c;
  }
  async function loadStuffs() {
    if (A.stuffs.length || !S.ready) return;
    try { A.stuffs = await api.brain('stuffColors'); } catch (e) { A.stuffs = []; }
  }
  function dialogOutline() {
    modal(`<h3>${esc(t('rw.outline'))}</h3>
      <label>${esc(t('art.width'))} <input type="number" id="oW" value="1" min="1" max="8"></label>
      <label>${esc(t('rw.where'))} <select id="oWhere"><option value="outside">${esc(t('rw.outside'))}</option><option value="inside">${esc(t('rw.inside'))}</option><option value="center">${esc(t('rw.center'))}</option></select></label>
      <label>${esc(t('rw.corners'))} <select id="oCorners"><option value="sharp">${esc(t('rw.sharp'))}</option><option value="round">${esc(t('rw.round'))}</option></select></label>
      <label>${esc(t('rw.edges'))} <select id="oEdges"><option value="outer">${esc(t('rw.outer'))}</option><option value="both">${esc(t('rw.bothEdges'))}</option></select></label>
      <label>${esc(t('rw.threshold'))} <input type="range" id="oThr" min="10" max="120" value="40"></label>
      <label>${esc(t('rw.color'))} <select id="oMode"><option value="solid">${esc(t('rw.solid'))}</option><option value="darker">${esc(t('rw.darker'))}</option></select> <input type="color" id="oCol" value="#1a1410"></label>
      <label><input type="checkbox" id="oAll" checked> ${esc(t('rw.allLayers'))}</label>
      <div class="small">${esc(t('rw.outlineNote'))}</div>`,
      () => { makeOutline({ width: Math.max(1, Math.min(8, +$('oW').value || 1)), where: $('oWhere').value, corners: $('oCorners').value, edges: $('oEdges').value, threshold: +$('oThr').value, mode: $('oMode').value, color: $('oCol').value, dark: 0.35, all: $('oAll').checked }); });
  }
  function dialogShading() {
    modal(`<h3>${esc(t('rw.shading'))}</h3>
      <label>${esc(t('art.width'))} <input type="number" id="sW" value="3" min="1" max="20"></label>
      <label>${esc(t('rw.strength'))} <input type="range" id="sS" min="0.1" max="1" step="0.05" value="0.45"></label>
      <label>${esc(t('rw.light'))} <select id="sA"><option value="135">↖</option><option value="90">↑</option><option value="45">↗</option></select></label>
      <label>${esc(t('rw.steps'))} <select id="sSt"><option value="0">${esc(t('rw.soft'))}</option><option value="2">2</option><option value="3">3</option></select></label>
      <label><input type="checkbox" id="sAll" checked> ${esc(t('rw.allLayers'))}</label>`,
      () => { makeShading({ width: +$('sW').value || 3, strength: +$('sS').value, angle: +$('sA').value, steps: +$('sSt').value, all: $('sAll').checked }); });
  }
  function dialogGrey() {
    const r = materialCheck();
    const verdict = !r.n ? '' : r.sat > 0.25 ? t('rw.tooColourful') : r.lum < 110 ? t('rw.tooDark') : r.bright < 0.15 ? t('rw.noWhite') : t('rw.goodForMaterial');
    modal(`<h3>${esc(t('rw.material'))}</h3><div class="small" style="max-width:520px;line-height:1.5">${esc(t('rw.materialGuide'))}</div>
      ${r.n ? `<div>${esc(t('rw.checkResult', { lum: Math.round(r.lum), sat: Math.round(r.sat * 100), bright: Math.round(r.bright * 100) }))}<br><b>${esc(verdict)}</b></div>` : ''}
      <label><input type="checkbox" id="gStretch" checked> ${esc(t('rw.stretch'))}</label>
      <label>${esc(t('rw.white'))} <input type="range" id="gWhite" min="70" max="100" value="96"></label>
      <div class="small">${esc(t('rw.greyNote'))}</div>`,
      () => { makeGreyscale({ stretch: $('gStretch').checked, white: +$('gWhite').value }); });
  }

  // ---- keys ---------------------------------------------------------------------
  const KEYS = { b: 'brush', p: 'pencil', e: 'eraser', g: 'fill', i: 'picker', l: 'line', r: 'rect', o: 'ellipse', d: 'gradient', v: 'move', n: 'pen', a: 'node', y: 'vbrush' };
  function onKey(e) {
    if (typeof WS === 'undefined' || !['art', 'animation'].includes(WS.current) || !A.doc) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.type === 'keyup') { if (e.code === 'Space') A.spaceDown = false; return; }
    if (e.code === 'Space') { A.spaceDown = true; e.preventDefault(); return; }
    if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
    if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); return redo(); }
    if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); return save(); }
    if (e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (KEYS[k]) return setTool(KEYS[k]);
    if (k === 'x') { [A.fg, A.bg] = [A.bg, A.fg]; return renderColors(); }
    if (k === '[') { A.size = Math.max(1, A.size - 1); return renderOptions(); }
    if (k === ']') { A.size = Math.min(120, A.size + 1); return renderOptions(); }
    if (k === 'enter' || k === 'escape') return finishPen();
    if (k === 'delete' || k === 'backspace') {
      if (A.sel && L().type === 'vector') {
        pushUndo(snapPaths(L(), D().frame));
        if (A.selPt !== null && A.sel.pts.length > 2) { A.sel.pts.splice(A.selPt, 1); A.selPt = null; }
        else { const list = paths(L(), D().frame); list.splice(list.indexOf(A.sel), 1); A.sel = null; }
        return renderAll();
      }
    }
    if (k === ',') { D().frame = (D().frame + D().frames - 1) % D().frames; return renderAll(); }
    if (k === '.') { D().frame = (D().frame + 1) % D().frames; return renderAll(); }
    if (k === '0') { fit(); return render(); }
    if (k === '+' || k === '=') { A.zoom = Math.min(64, A.zoom * 1.25); return render(); }
    if (k === '-') { A.zoom = Math.max(0.25, A.zoom / 1.25); return render(); }
  }

  function init() {
    A.inited = true;
    stage = $('artStage'); cv = $('artCanvas'); cx = cv.getContext('2d'); ov = $('artOverlay'); ox = ov.getContext('2d');
    if (S.settings.artPalette) A.palette = S.settings.artPalette;
    if (S.settings.artPen) { A.tablet = !!S.settings.artPen.pen; A.pressSize = S.settings.artPen.size !== false; A.pressOpacity = !!S.settings.artPen.opacity; }
    ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove); ov.addEventListener('pointerup', onUp);
    ov.addEventListener('pointercancel', onUp); ov.addEventListener('wheel', onWheel, { passive: false });
    ov.addEventListener('dblclick', () => { if (A.tool === 'pen') finishPen(); });
    ov.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    new ResizeObserver(() => { if (typeof WS !== 'undefined' && ['art', 'animation'].includes(WS.current)) render(); }).observe(stage);
    newDoc(64, 64);
    renderTools(); renderColors(); renderRefs('');
  }
  return {
    onShow(anim) {
      A.anim = anim;
      if (!A.inited) init();
      loadStuffs().then(() => renderOptions());
      requestAnimationFrame(() => { render(); renderTimeline(); });
    },
    addLayerFromCanvas, newDoc, exportTo, save, openFile, addReference, setTool, undo, redo, composite, frameOp,
    newSides, exportSides, dialogSides, serialize, load, resizeDoc, fitRef,
    get state() { return A; },
    // drawn on since it was opened or saved (asked about when the window closes)
    get dirty() { return !!A.doc && A.undo[A.undo.length - 1] !== A.savedTop; },
    // tests: drag the pointer over the canvas in picture coordinates
    test: {
      drag(points, opts) {
        opts = opts || {};
        const r = ov.getBoundingClientRect();
        const ev = (type, p) => ov.dispatchEvent(new PointerEvent(type, { clientX: r.left + p.x * A.zoom + A.panX, clientY: r.top + p.y * A.zoom + A.panY, pointerId: 1, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, altKey: !!opts.alt, pointerType: opts.pen ? 'pen' : 'mouse', pressure: opts.pen ? (p.pressure ?? 0.5) : 0 }));
        ev('pointerdown', points[0]); for (const p of points.slice(1)) ev('pointermove', p); ev('pointerup', points[points.length - 1]);
      },
      click(p) { this.drag([p]); },
      pixel(x, y) { return composite(D().frame, true).getContext('2d').getImageData(x, y, 1, 1).data; },
      action, layerOp, frameOp, finishPen, renderRefs, smoothPath, straightenPath, makeOutline, makeShading, makeGreyscale, materialCheck, materialPreview, tint,
    },
  };
})();
