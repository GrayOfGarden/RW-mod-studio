// S6 VEHICLE PAINTER in the Art tab: draw a vehicle once, from above, facing north - the Studio makes its east and south
// pictures by turning it (the game mirrors east for west) and saves the turret from its own layer.
// Opened from a vehicle's (or wearable helper's) picture section: "🎨 Vehicle painter". The document gets the layers
// "Body" (the current _north picture to paint over) and "Turret" (the turret picture, pointing north, centred), plus any
// layers you add (they go into the body). The strip shows the three sides with the turret on top and a turret you can turn.
'use strict';

const VehiclePaint = {
  st: null, timer: null,
  button() {
    const b = el('button', 'mini', t('vp.open')); b.dataset.key = 'vp#open';
    b.onclick = () => VehiclePaint.open();
    return b;
  },
  async loadPic(path) {
    // the project's picture straight from the file (not the preview's cache: it may have just changed), else the game's
    const f = `${S.project}\\Textures\\${path.replace(/\//g, '\\')}.png`;
    let src = null;
    if (await api.exists(f)) src = 'data:image/png;base64,' + await api.readBase64(f);
    else { const i = await PreviewWS.img(path); return i; }
    return await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  },
  // a picture on an n x n canvas, filling the centre square of side n x r (r = the turret's size for the body's)
  canvasOf(img, n, r) { const c = document.createElement('canvas'); c.width = c.height = n; const s = n * (r || 1), o = (n - s) / 2; if (img) { const k = c.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(img, o, o, s, s); } return c; },
  async open() {
    const e = BodyNodes.defElement(), def = Builder.node.defName;
    const tex = WhenUI.val(WhenUI.child(e, 'graphicData'), 'texPath');
    if (!tex) return null;
    const vx = WhenUI.ext(e, 'ModExtension_StudioVehicle') || WhenUI.ext(e, 'ModExtension_StudioWearable');
    const turret = vx ? WhenUI.val(vx, 'turretTexPath') : null;
    const north = await VehiclePaint.loadPic(tex + '_north');
    const tur = turret ? await VehiclePaint.loadPic(turret) : null;
    // the turret is drawn turretSize cells wide on a body drawSize cells wide: it is painted at that scale
    const bodySize = (PreviewWS.vec(WhenUI.val(WhenUI.child(e, 'graphicData'), 'drawSize'), [1, 1]))[0] || 1;
    const r = Math.max(0.1, Math.min(1, Number(vx ? WhenUI.val(vx, 'turretSize') || 2 : 2) / bodySize));
    const n = Math.max(64, Math.min(1024, north ? Math.max(north.naturalWidth || north.width, north.naturalHeight || north.height) : 128));
    WS.show('art');
    Art.newDoc(n, n, def);
    Art.addLayerFromCanvas(VehiclePaint.canvasOf(north, n), t('vp.body'));
    if (turret) Art.addLayerFromCanvas(VehiclePaint.canvasOf(tur, n, r), t('vp.turret'));
    // the empty first layer goes
    const A = Art.state; A.doc.layers.splice(0, 1); A.doc.active = Math.max(0, A.doc.layers.length - 1);
    Art.setTool('brush');
    VehiclePaint.st = { def, tex, turret, n, r, angle: 30 };
    VehiclePaint.bar();
    VehiclePaint.strip();
    clearInterval(VehiclePaint.timer);
    VehiclePaint.timer = setInterval(() => { if (!VehiclePaint.st || WS.current !== 'art') return; VehiclePaint.strip(); }, 600);
    return VehiclePaint.st;
  },
  // the bar over the editor (its own box next to the "sides" one)
  box() {
    let b = $('artVeh');
    if (!b) { b = el('div', 'artsides'); b.id = 'artVeh'; $('artSides').after(b); }
    return b;
  },
  bar() {
    const s = VehiclePaint.st, b = VehiclePaint.box();
    b.classList.remove('hidden'); b.innerHTML = '';
    const row = el('div', 'sdbar');
    row.appendChild(el('b', 'small', t('vp.title', { def: s.def })));
    const ang = el('input'); ang.type = 'range'; ang.min = '0'; ang.max = '359'; ang.value = String(s.angle); ang.dataset.key = 'vp#angle';
    ang.oninput = () => { s.angle = Number(ang.value); VehiclePaint.strip(); };
    if (s.turret) { const l = el('label', 'small'); l.append(t('vp.turnTurret') + ' ', ang); row.appendChild(l); }
    const save = el('button', 'primary', t('vp.save')); save.dataset.key = 'vp#save'; save.onclick = () => VehiclePaint.save();
    const back = el('button', '', t('sd.backTo', { def: s.def })); back.onclick = () => { VehiclePaint.close(); WS.show('overview'); Builder.select(s.def); };
    const close = el('button', 'mini', '×'); close.title = t('vp.close'); close.onclick = () => VehiclePaint.close();
    row.append(save, back, close);
    b.appendChild(row);
    const strip = el('div', 'sdstrip'); strip.id = 'vpStrip';
    for (const side of ['north', 'east', 'south']) { const d = el('div', 'sdside'); const c = el('canvas'); c.width = c.height = 112; c.dataset.side = side; d.append(c, el('div', 'small', t('bn.side.' + side))); strip.appendChild(d); }
    strip.appendChild(el('div', 'small dim sdhelp', s.turret ? t('vp.help') : t('vp.helpNoTurret')));
    b.appendChild(strip);
  },
  close() { VehiclePaint.st = null; clearInterval(VehiclePaint.timer); const b = $('artVeh'); if (b) { b.classList.add('hidden'); b.innerHTML = ''; } },
  // the body: every visible paint layer except the turret, in order
  layers() { const A = Art.state; return (A.doc?.layers || []).filter(l => l.visible && l.type === 'paint'); },
  isTurret: (l) => l.name === t('vp.turret'),
  part(turret) {
    const s = VehiclePaint.st, c = document.createElement('canvas'); c.width = c.height = s.n;
    const k = c.getContext('2d');
    for (const l of VehiclePaint.layers()) {
      if (VehiclePaint.isTurret(l) !== turret) continue;
      const cel = l.cels[0]; if (!cel) continue;
      k.globalAlpha = l.opacity ?? 1; k.globalCompositeOperation = l.blend || 'source-over'; k.drawImage(cel, 0, 0);
    }
    return c;
  },
  turned(src, deg) {
    const n = src.width, c = document.createElement('canvas'); c.width = c.height = n;
    const k = c.getContext('2d'); k.imageSmoothingEnabled = false;
    k.translate(n / 2, n / 2); k.rotate(deg * Math.PI / 180); k.translate(-n / 2, -n / 2); k.drawImage(src, 0, 0);
    return c;
  },
  strip() {
    const s = VehiclePaint.st; if (!s) return;
    if (Art.state.doc?.name !== s.def) { VehiclePaint.close(); return; }   // another picture was opened
    const body = VehiclePaint.part(false), tur = s.turret ? VehiclePaint.part(true) : null;
    document.querySelectorAll('#vpStrip canvas').forEach(c => {
      const k = c.getContext('2d'); k.clearRect(0, 0, c.width, c.height);
      k.fillStyle = '#cfcfcf'; k.fillRect(0, 0, c.width, c.height);
      k.imageSmoothingEnabled = false;
      const deg = { north: 0, east: 90, south: 180 }[c.dataset.side];
      k.drawImage(VehiclePaint.turned(body, deg), 0, 0, c.width, c.height);
      // the turret stays where it aims, whichever way the vehicle faces
      if (tur) k.drawImage(VehiclePaint.turned(tur, s.angle), 0, 0, c.width, c.height);
    });
  },
  async save() {
    const s = VehiclePaint.st; if (!s) return null;
    const base = `${S.project}\\Textures\\${s.tex.replace(/\//g, '\\')}`;
    const body = VehiclePaint.part(false), files = [];
    for (const [side, deg] of [['north', 0], ['east', 90], ['south', 180]]) { const f = `${base}_${side}.png`; await api.writeBase64(f, VehicleArt.b64(VehiclePaint.turned(body, deg))); files.push(f); }
    if (s.turret) {
      // the turret: the centre square it was painted in, at its own pixels
      const side = Math.round(s.n * s.r), o = Math.round((s.n - side) / 2), c = document.createElement('canvas'); c.width = c.height = side;
      c.getContext('2d').drawImage(VehiclePaint.part(true), o, o, side, side, 0, 0, side, side);
      const f = `${S.project}\\Textures\\${s.turret.replace(/\//g, '\\')}.png`; await api.writeBase64(f, VehicleArt.b64(c)); files.push(f);
    }
    // the previews read the new pictures
    for (const k of [...PreviewWS.imgs.keys()]) if (k.startsWith(s.tex.toLowerCase()) || (s.turret && k.startsWith(s.turret.toLowerCase()))) PreviewWS.imgs.delete(k);
    $('stLibrary').textContent = t('vp.saved', { n: files.length, path: 'Textures/' + s.tex });
    return files;
  },
};

// the button in a vehicle's / helper's picture section (builder.js asks for it)
window.VehiclePaint = VehiclePaint;
