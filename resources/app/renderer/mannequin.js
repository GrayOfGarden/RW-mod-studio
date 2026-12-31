// MANNEQUIN in the Preview tab: one pawn, big, to try apparel and weapons on - race (Human or a project species with its
// skin tones and own heads), body type, head, hair, skin and hair colour, several clothes at once (drawn in the game's
// layer order), a held weapon (carried, or aiming at any angle, placed and turned the way the game does it), every facing.
// Pictures are drawn at the pawn's size whatever their pixels, so ×2 / ×4 (or any) detail textures show as in the game.
'use strict';

const Mannequin = {
  on: false, race: 'Human', body: 'Male', head: '', hair: 'Things/Pawn/Humanlike/Hairs/Mop', worn: [], weapon: '', aiming: false, aim: 90, look: null,
  beard: '', faceTattoo: '', bodyTattoo: '', implants: [], addons: true,
  heads: [], hairs: [], beards: [], tattoos: [], implantDefs: [], names: [], infos: new Map(),
  // the game's apparel layers, bottom to top, and which go on the head
  LAYERS: ['OnSkin', 'Middle', 'Shell', 'Belt', 'Overhead', 'EyeCover'],
  async info(defName) {
    if (!Mannequin.infos.has(defName)) Mannequin.infos.set(defName, await api.brain('previewInfo', { defName }).catch(() => null));
    return Mannequin.infos.get(defName);
  },
  async toggle() {
    Mannequin.on = !Mannequin.on;
    $('pvMq').classList.toggle('active', Mannequin.on);
    $('pvMqBar').classList.toggle('hidden', !Mannequin.on);
    if (Mannequin.on) { await Mannequin.loadLists(); Mannequin.takeSelected(); Mannequin.bar(); }
    return PreviewWS.draw();
  },
  async loadLists() {
    if (Mannequin.heads.length) return;
    const pull = async (type) => { try { return await api.brain('defsOfType', { type, xml: true }); } catch (e) { return []; } };
    const tag = (x, n) => (new RegExp(`<${n}>([^<]*)</${n}>`).exec(x || '') || [])[1];
    Mannequin.heads = (await pull('HeadTypeDef')).map(h => ({ defName: h.defName, path: tag(h.xml, 'graphicPath'), gender: tag(h.xml, 'gender') || 'None',
      beardOffset: PreviewWS.vec(tag(h.xml, 'beardOffset'), [0, 0, 0]), beardOffsetXEast: parseFloat(tag(h.xml, 'beardOffsetXEast') || 0) || 0, eyeEast: PreviewWS.vec(tag(h.xml, 'eyeOffsetEastWest'), [0.13, 0, 0.17]) })).filter(h => h.path);
    Mannequin.hairs = (await pull('HairDef')).map(h => ({ defName: h.defName, label: h.label || h.defName, path: tag(h.xml, 'texPath') })).filter(h => h.path);
    // beards and tattoos (style items: a picture each, "noGraphic" ones are the "none" entries)
    Mannequin.beards = (await pull('BeardDef')).map(h => ({ defName: h.defName, label: h.label || h.defName, path: tag(h.xml, 'texPath') })).filter(h => h.path);
    Mannequin.tattoos = (await pull('TattooDef')).map(h => ({ defName: h.defName, label: h.label || h.defName, path: tag(h.xml, 'texPath'), type: tag(h.xml, 'tattooType') || 'Face', north: tag(h.xml, 'visibleNorth') !== 'false' })).filter(h => h.path);
    // implants / bionics / anything a hediff draws on the pawn (renderNodeProperties)
    Mannequin.implantDefs = (await pull('HediffDef')).filter(h => /<renderNodeProperties>/.test(h.xml || '')).map(h => Mannequin.renderNode(h)).filter(h => h.path);
    try { Mannequin.names = (await api.brain('defsOfType', { type: 'ThingDef', xml: false })).map(d => d.defName).filter(n => /^(Apparel_|Gun_|MeleeWeapon_|Weapon_|Bow_)/.test(n)); } catch (e) { }
    for (const n of PreviewWS.defs || []) if (n.kind === 'ThingDef' && !Mannequin.names.includes(n.defName)) Mannequin.names.unshift(n.defName);
    // the project's species: races with a look file (Patches\Look_<race>.xml)
    try { Mannequin.races = ((await api.list(S.project + '\\Patches', '.xml')) || []).map(f => (/Look_(.+)\.xml$/i.exec(f.split(/[\\/]/).pop()) || [])[1]).filter(Boolean); } catch (e) { Mannequin.races = []; }
  },
  // what a hediff draws (its first render node): picture, on the head or the body, size, offsets per facing, eye or not
  renderNode(h) {
    const x = h.xml || '';
    const node = (/<renderNodeProperties>([\s\S]*?)<\/renderNodeProperties>/.exec(x) || [])[1] || '';
    const first = (/<li[^>]*>([\s\S]*?)<\/li>/.exec(node) || [])[0] || node;
    const tag = (n, src) => (new RegExp(`<${n}>([^<]*)</${n}>`).exec(src || first) || [])[1];
    const block = (n) => (new RegExp(`<${n}>([\\s\\S]*?)</${n}>`).exec(first) || [])[1] || '';
    const off = (b) => { const o = tag('offset', block(b)); return o ? PreviewWS.vec(o, [0, 0, 0]) : null; };
    const ds = tag('drawSize');
    return {
      defName: h.defName, label: h.label || h.defName,
      path: tag('texPath') || (/<texPaths>\s*<li>([^<]*)<\/li>/.exec(first) || [])[1],
      head: /Head/i.test(tag('parentTagDef') || ''), eye: /Eye/.test(first.slice(0, 120)) || /HediffEye/.test(tag('workerClass') || ''),
      size: ds ? PreviewWS.vec(ds, [+ds, +ds]) : [1, 1], skin: /Skin/.test(tag('colorType') || ''),
      offsets: { all: off('defaultData') || [0, 0, 0], south: off('dataSouth'), north: off('dataNorth'), east: off('dataEast'), west: off('dataWest') },
    };
  },
  // beard, tattoos, implants, HAR addons and the "save picture" buttons: a second row under the first
  bar2(b) {
    const row = el('div', 'pvbar mqrow2'); row.id = 'pvMqBar2'; b.appendChild(row);
    const lab = (k, ...w) => { const l = el('label', 'small'); l.append(t(k) + ' ', ...w); row.appendChild(l); return l; };
    const sel = (key, items, value, onCh) => { const s = el('select'); s.dataset.key = 'mq#' + key; for (const [v, l] of items) s.appendChild(opt(v, l)); s.value = value; s.onchange = () => { onCh(s.value); PreviewWS.draw(); }; return s; };
    lab('mq.beard', sel('beard', [['', t('mq.none')], ...Mannequin.beards.map(h => [h.path, h.label])], Mannequin.beard, (v) => { Mannequin.beard = v; }));
    const tat = (type) => [['', t('mq.none')], ...Mannequin.tattoos.filter(x => x.type === type).map(h => [h.path, h.label])];
    lab('mq.faceTattoo', sel('faceTattoo', tat('Face'), Mannequin.faceTattoo, (v) => { Mannequin.faceTattoo = v; }));
    lab('mq.bodyTattoo', sel('bodyTattoo', tat('Body'), Mannequin.bodyTattoo, (v) => { Mannequin.bodyTattoo = v; }));
    // implants: chips with a side for eyes, and a menu to add one
    const chips = el('span', 'bchips');
    Mannequin.implants.forEach((im, k) => {
      const d0 = Mannequin.implantDefs.find(x => x.defName === im.defName);
      const ch = el('span', 'bchip on', (d0?.label || im.defName) + (d0?.eye ? ' (' + t('mq.side.' + im.side) + ')' : ''));
      const d = el('button', 'mini fdel', '×'); d.onclick = () => { Mannequin.implants.splice(k, 1); Mannequin.bar(); PreviewWS.draw(); };
      ch.appendChild(d); chips.appendChild(ch);
    });
    const addI = el('select'); addI.dataset.key = 'mq#implant';
    addI.appendChild(opt('', t('mq.addImplant')));
    for (const h of Mannequin.implantDefs) { if (h.eye) { addI.appendChild(opt(h.defName + '|left', h.label + ' (' + t('mq.side.left') + ')')); addI.appendChild(opt(h.defName + '|right', h.label + ' (' + t('mq.side.right') + ')')); } else addI.appendChild(opt(h.defName + '|', h.label)); }
    addI.onchange = () => { const [defName, side] = addI.value.split('|'); if (defName) Mannequin.implants.push({ defName, side: side || '' }); Mannequin.bar(); PreviewWS.draw(); };
    lab('mq.implants', chips, addI);
    if (Mannequin.look?.addons?.length) {
      const c = el('input'); c.type = 'checkbox'; c.checked = Mannequin.addons; c.dataset.key = 'mq#addons'; c.onchange = () => { Mannequin.addons = c.checked; PreviewWS.draw(); };
      lab('mq.addons', c);
    }
    const sv = el('button', 'mini', '📷 ' + t('mq.save')); sv.dataset.key = 'mq#save'; sv.title = t('mq.saveTip'); sv.onclick = () => Mannequin.savePicture(false);
    const ws = el('button', 'mini', '🖼 ' + t('mq.workshop')); ws.dataset.key = 'mq#workshop'; ws.title = t('mq.workshopTip'); ws.onclick = () => Mannequin.savePicture(true);
    row.append(sv, ws);
    row.appendChild(el('span', 'small dim', t('mq.dragHelp')));
  },
  // the picture on screen into Art\mannequin\ (a work folder), or a Workshop preview: the pawn from the front, the side and
  // the back on a 640×360 picture, saved as About\Preview.png (the picture the game and the Workshop show for the mod)
  async savePicture(workshop) {
    if (!S.project) return null;
    let file, canvas;
    if (!workshop) {
      canvas = $('pvCanvas');
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
      file = `${S.project}\\Art\\mannequin\\mannequin_${stamp}.png`;
    } else {
      file = S.project + '\\About\\Preview.png';
      if (await api.exists(file) && !confirm(t('mq.overwrite'))) return null;
      canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 360;
      const x = canvas.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#3b3f4a'); g.addColorStop(1, '#1d1f25'); x.fillStyle = g; x.fillRect(0, 0, 640, 360);
      const keep = PreviewWS.rot;
      const rots = ['south', 'east', 'north'];
      Mannequin.clean = true;
      try {
        for (let k = 0; k < rots.length; k++) {
          PreviewWS.rot = rots[k];
          await Mannequin.draw();
          // the pawn stands in the middle of a 4 × 4 cell drawing: cut 2.1 × 2.3 cells around it, fit it in a 205 × 340 slot
          const src = PreviewWS.target, cell = src.width / 4, sw = 2.1 * cell, sh = 2.3 * cell;
          const sc = Math.min(205 / sw, 340 / sh), w = sw * sc, h = sh * sc;
          // some game pictures carry almost invisible pixels around the figure: cleared, or they show as a faint box
          const tmp = document.createElement('canvas'); tmp.width = Math.round(w); tmp.height = Math.round(h);
          const tx = tmp.getContext('2d'); tx.drawImage(src, 0.95 * cell, 0.85 * cell, sw, sh, 0, 0, tmp.width, tmp.height);
          const px = tx.getImageData(0, 0, tmp.width, tmp.height);
          for (let i = 3; i < px.data.length; i += 4) if (px.data[i] < 24) px.data[i] = 0;
          tx.putImageData(px, 0, 0);
          x.drawImage(tmp, Math.round(12 + k * 205 + (205 - w) / 2), Math.round(10 + (340 - h) / 2));
        }
      } finally { Mannequin.clean = false; PreviewWS.rot = keep; }
      await PreviewWS.draw();
    }
    await api.writeBase64(file, canvas.toDataURL('image/png').split(',')[1]);
    $('pvInfo').textContent = t('mq.saved', { f: file.replace(S.project + '\\', '') });
    return file;
  },
  // the def chosen at the top: apparel is worn, a weapon is held
  takeSelected() {
    const i = PreviewWS.info;
    if (!i) return;
    if (i.apparel?.wornGraphicPath && !Mannequin.worn.includes(i.defName)) Mannequin.worn.push(i.defName);
    else if (/weapon/i.test(i.kind || '') || i.equippedAngleOffset != null) Mannequin.weapon = i.defName;
  },
  bar() {
    const b = $('pvMqBar'); b.innerHTML = '';
    const lab = (k, ...w) => { const l = el('label', 'small'); l.append(t(k) + ' ', ...w); b.appendChild(l); return l; };
    const sel = (key, items, value, onCh) => { const s = el('select'); s.dataset.key = 'mq#' + key; for (const [v, l] of items) s.appendChild(opt(v, l)); s.value = value; s.onchange = () => { onCh(s.value); PreviewWS.draw(); }; return s; };
    // race: Human or a project race (its tones and heads come from its look)
    const races = [['Human', t('mq.human')], ...(Mannequin.races || []).map(d => [d, (Overview.nodes || []).find(n => n.defName === d)?.label || d])];
    lab('mq.race', sel('race', races, Mannequin.race, async (v) => { Mannequin.race = v; Mannequin.look = v === 'Human' ? null : await SpeciesUI.readLook(v); Mannequin.sample(); Mannequin.bar(); }));
    lab('mq.body', sel('body', PreviewWS.BODIES.map(x => [x, t('bn.body.' + x)]), Mannequin.body, (v) => { Mannequin.body = v; }));
    const own = Mannequin.look?.headTypes || [];
    const heads = [['', t('mq.defaultHead')], ...Mannequin.heads.filter(h => !own.length || own.includes(h.defName)).map(h => [h.path, h.defName])];
    lab('mq.head', sel('head', heads, Mannequin.head, (v) => { Mannequin.head = v; }));
    lab('mq.hair', sel('hair', [['', t('mq.bald')], ...Mannequin.hairs.map(h => [h.path, h.label])], Mannequin.hair, (v) => { Mannequin.hair = v; }));
    if (Mannequin.look) { const r = el('button', 'mini', '🎲 ' + t('mq.sample')); r.dataset.key = 'mq#sample'; r.onclick = () => { Mannequin.sample(); PreviewWS.draw(); }; b.appendChild(r); }
    // worn and held
    const list = el('datalist'); list.id = 'mqNames'; for (const n of Mannequin.names) list.appendChild(opt(n, n)); b.appendChild(list);
    const worn = el('span', 'bchips');
    for (const w of Mannequin.worn) { const ch = el('span', 'bchip on', w); const d = el('button', 'mini fdel', '×'); d.onclick = () => { Mannequin.worn = Mannequin.worn.filter(x => x !== w); Mannequin.bar(); PreviewWS.draw(); }; ch.appendChild(d); worn.appendChild(ch); }
    const add = el('input'); add.type = 'text'; add.placeholder = t('mq.addPh'); add.setAttribute('list', 'mqNames'); add.style.width = '170px'; add.dataset.key = 'mq#add';
    add.onchange = async () => {
      const i = await Mannequin.info(add.value.trim());
      if (!i) { $('pvInfo').textContent = t('mq.notFound', { d: add.value }); return; }
      if (i.apparel?.wornGraphicPath) { if (!Mannequin.worn.includes(i.defName)) Mannequin.worn.push(i.defName); }
      else Mannequin.weapon = i.defName;
      Mannequin.bar(); PreviewWS.draw();
    };
    lab('mq.wearing', worn, add);
    if (Mannequin.weapon) { const ch = el('span', 'bchip on', '⚔ ' + Mannequin.weapon); const d = el('button', 'mini fdel', '×'); d.onclick = () => { Mannequin.weapon = ''; Mannequin.bar(); PreviewWS.draw(); }; ch.appendChild(d); b.appendChild(ch); }
    const aimC = el('input'); aimC.type = 'checkbox'; aimC.checked = Mannequin.aiming; aimC.dataset.key = 'mq#aiming'; aimC.onchange = () => { Mannequin.aiming = aimC.checked; PreviewWS.draw(); };
    lab('mq.aiming', aimC);
    const aim = el('input'); aim.type = 'range'; aim.min = 0; aim.max = 359; aim.value = Mannequin.aim; aim.dataset.key = 'mq#aim';
    const aimV = el('span', 'small', Mannequin.aim + '°');
    aim.oninput = () => { Mannequin.aim = +aim.value; aimV.textContent = aim.value + '°'; Mannequin.aiming = aimC.checked = true; PreviewWS.draw(); };
    lab('mq.angle', aim, aimV);
    Mannequin.bar2(b);
  },
  // a skin and hair colour from the race's tones (like the game picks them)
  sample() {
    const m = Mannequin.look;
    if (!m) return;
    const pick = (list) => { if (!list?.length) return null; const tot = list.reduce((s, a) => s + (a.w || 10), 0); let r = Math.random() * tot; const e = list.find(a => (r -= (a.w || 10)) <= 0) || list[0]; if (!e.c2) return e.c; const A = PreviewWS.rgb(e.c), B = PreviewWS.rgb(e.c2), f = Math.random(); return '#' + [0, 1, 2].map(k => Math.round((A[k] + (B[k] - A[k]) * f) * 255).toString(16).padStart(2, '0')).join(''); };
    const s = pick(m.skin), h = pick(m.hair);
    if (s) { PreviewWS.skin = s; $('pvSkin').value = s; }
    if (h) { PreviewWS.hair = h; $('pvHair').value = h; }
    if (m.headTypes?.length && !m.headTypes.some(d => Mannequin.heads.find(x => x.defName === d)?.path === Mannequin.head)) {
      const h0 = Mannequin.heads.find(x => x.defName === m.headTypes[Math.floor(Math.random() * m.headTypes.length)]);
      if (h0) Mannequin.head = h0.path;
    }
  },
  // where and how the game draws a held weapon: carried (drafted, not shooting) or aiming at an angle
  weaponPose(rot, aiming, aimAngle, offset) {
    if (aiming) {
      const r = aimAngle * Math.PI / 180;
      return { dx: Math.sin(r) * 0.4, dy: -Math.cos(r) * 0.4, ...Mannequin.turn(aimAngle, offset) };
    }
    const carry = { south: [0, 0.22, 143], north: [0, 0.11, 143], east: [0.2, 0.22, 143], west: [-0.2, 0.22, 217] }[rot];
    return { dx: carry[0], dy: carry[1], ...Mannequin.turn(carry[2], offset) };
  },
  // PawnRenderUtility.DrawEquipmentAiming: the angle and whether the picture is mirrored
  turn(aimAngle, offset) {
    let num = aimAngle - 90, flip = false;
    if (aimAngle > 200 && aimAngle < 340) { flip = true; num -= 180; num -= offset; }
    else num += offset;
    return { angle: num % 360, flip };
  },
  async draw() {
    const P = PreviewWS;
    Mannequin.hits = [];   // what can be dragged (addons, implants), filled while drawing
    const rot = P.rot === 'west' ? 'east' : P.rot, flip = P.rot === 'west';
    // twice the size of the other previews: one pawn, big
    const z0 = P.zoom; P.zoom = z0 * 2;
    const { x, cell, c } = P.canvas(4, 4);
    P.zoom = z0;
    if (!Mannequin.clean) await P.drawFloor(x, c.width, c.height, cell);   // the Workshop picture: no floor, no grid
    const look = Mannequin.look, ds = look?.drawSize || 1, hds = look?.headDrawSize || 1, hoff = look?.headOffset || [0, 0];
    const mesh = 1.5 * cell * ds, cx = 2 * cell, cy = 2.1 * cell;
    const skin = P.rgb(P.skin), hairC = P.rgb(P.hair);
    const body = Mannequin.body, sex = body === 'Female' ? 'Female' : 'Male';
    const ho = P.HEAD_OFFSET[body];
    const hx = cx + ((rot === 'east' ? ho[0] : 0) * (flip ? -1 : 1) + hoff[0]) * cell * ds, hy = cy - (ho[1] + hoff[1]) * cell * ds;
    const headPath = Mannequin.curHead = Mannequin.head || `Things/Pawn/Humanlike/Heads/${sex}/${sex}_Average_Normal`;
    const infos = (await Promise.all(Mannequin.worn.map(Mannequin.info))).filter(Boolean);
    const layerOf = (i) => Math.max(...i.apparel.layers.map(l => Mannequin.LAYERS.indexOf(l)));
    infos.sort((a, b) => layerOf(a) - layerOf(b));
    const onHead = (i) => i.apparel.layers.some(l => /Overhead|EyeCover/.test(l));
    const weapon = Mannequin.weapon ? await Mannequin.info(Mannequin.weapon) : null;
    const drawWeapon = async () => {
      if (!weapon?.texPath) return;
      const g = await P.graphic(weapon.texPath, weapon.graphicClass, 'south');
      if (!g) return;
      const off = parseFloat(weapon.equippedAngleOffset || 0) || 0;
      const facing = { south: 180, north: 0, east: 90, west: 270 }[P.rot];
      const pose = Mannequin.weaponPose(P.rot, Mannequin.aiming, Mannequin.aiming ? Mannequin.aim : facing, off);
      const wds = P.vec(weapon.drawSize, [1, 1]);
      const { c1, c2, complex } = P.colorsOf(weapon);
      P.put(x, g, cx + pose.dx * cell, cy + pose.dy * cell, wds[0] * cell, wds[1] * cell, c1, c2, complex, pose.flip, pose.angle);
    };
    // behind the body when facing north (the game draws it under the pawn)
    if (P.rot === 'north') await drawWeapon();
    const naked = look?.body ? await P.graphic(look.body + 'Naked_' + body, 'Graphic_Multi', rot) : null;
    // HAR body addons (tails, ears, horns…): behind the body when their layer for this facing is below 0
    const addons = Mannequin.addons ? (look?.addons || []).filter(a => a.path) : [];
    const addonAt = async (front) => {
      for (const a of addons) {
        const o = a.offsets?.[rot] || [0, 0, a.front ? 0.01 : -0.01];
        if ((o[2] >= 0) !== front) continue;
        const g = await P.graphic(a.path + '_' + body, 'Graphic_Multi', rot) || await P.graphic(a.path, 'Graphic_Multi', rot);
        const col = a.channel === 'hair' ? hairC : a.channel === 'none' ? null : skin;
        if (g) { P.put(x, g, cx + o[0] * (flip ? -1 : 1) * cell * ds, cy - o[1] * cell * ds, mesh, mesh, col, null, false, flip); Mannequin.hits.push({ type: 'addon', a, key: rot, flip, unit: cell * ds, g, cx: cx + o[0] * (flip ? -1 : 1) * cell * ds, cy: cy - o[1] * cell * ds, w: mesh, h: mesh, label: a.path.split('/').pop() }); }
      }
    };
    await addonAt(false);
    const bodyG = naked || await P.graphic('Things/Pawn/Humanlike/Bodies/Naked_' + body, 'Graphic_Multi', rot);
    P.put(x, bodyG, cx, cy, mesh, mesh, skin, null, false, flip);
    // body tattoo: its picture times the colour of the skin and times the body's own picture (the game's skin-overlay shader)
    const ink = skin;
    if (Mannequin.bodyTattoo && (rot !== 'north' || Mannequin.tattoos.find(x0 => x0.path === Mannequin.bodyTattoo)?.north !== false)) {
      const g = await P.graphic(Mannequin.bodyTattoo, 'Graphic_Multi', rot);
      if (g) Mannequin.onSkin(x, g, bodyG, cx, cy, mesh, ink, flip);
    }
    await Mannequin.drawImplants(x, cx, cy, mesh, cell * ds, rot, flip, skin, false);
    for (const i of infos.filter(i => !onHead(i))) {
      const g = await P.graphic(i.apparel.wornGraphicPath + '_' + body, 'Graphic_Multi', rot) || await P.graphic(i.apparel.wornGraphicPath, 'Graphic_Multi', rot);
      const { c1, c2, complex } = P.colorsOf(i);
      if (g) P.put(x, g, cx, cy, mesh, mesh, c1, c2, complex, flip);
    }
    const hm = 1.5 * cell * ds * hds;
    const head = await P.graphic(headPath, 'Graphic_Multi', rot);
    P.put(x, head, hx, hy, hm, hm, skin, null, false, flip);
    if (Mannequin.faceTattoo && (rot !== 'north' || Mannequin.tattoos.find(x0 => x0.path === Mannequin.faceTattoo)?.north !== false)) {
      const g = await P.graphic(Mannequin.faceTattoo, 'Graphic_Multi', rot);
      if (g) Mannequin.onSkin(x, g, head, hx, hy, hm, ink, flip);
    }
    await Mannequin.drawImplants(x, hx, hy, hm, cell * ds * hds, rot, flip, skin, true);
    // beard: not from the back; moved by the head type's beard offsets (like PawnRenderNodeWorker_Beard)
    if (Mannequin.beard && rot !== 'north') {
      const ht = Mannequin.heads.find(h => h.path === headPath) || { beardOffset: [0, 0, 0], beardOffsetXEast: 0 };
      const bx = (ht.beardOffset[0] + (rot === 'east' ? ht.beardOffsetXEast : 0)) * (flip ? -1 : 1), bz = ht.beardOffset[2] || 0;
      const g = await P.graphic(Mannequin.beard, 'Graphic_Multi', rot);
      if (g) P.put(x, g, hx + bx * cell * ds * hds, hy - bz * cell * ds * hds, hm, hm, hairC, null, false, flip);
    }
    if (Mannequin.hair) { const h = await P.graphic(Mannequin.hair, 'Graphic_Multi', rot); P.put(x, h, hx, hy, hm, hm, hairC, null, false, flip); }
    for (const i of infos.filter(onHead)) {
      const g = await P.graphic(i.apparel.wornGraphicPath, 'Graphic_Multi', rot);
      const { c1, c2, complex } = P.colorsOf(i);
      if (g) P.put(x, g, hx, hy, hm, hm, c1, c2, complex, flip);
    }
    await addonAt(true);
    if (P.rot !== 'north') await drawWeapon();
    return { mannequin: true, worn: infos.length, weapon: !!weapon, beard: !!Mannequin.beard, tattoos: [Mannequin.faceTattoo, Mannequin.bodyTattoo].filter(Boolean).length, implants: Mannequin.implants.length, addons: addons.length };
  },
  // ---- DRAG (R6): an addon or an implant drawn on the big pawn can be dragged; its offset for this facing is saved ----
  // the top-most thing under a point of the canvas (by its picture's own pixels, not its box)
  hitAt(mx, my) {
    for (let k = (Mannequin.hits || []).length - 1; k >= 0; k--) {
      const h = Mannequin.hits[k];
      let u = (mx - (h.cx - h.w / 2)) / h.w, v = (my - (h.cy - h.h / 2)) / h.h;
      if (u < 0 || v < 0 || u > 1 || v > 1) continue;
      if (h.flip) u = 1 - u;
      const img = h.g, iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      if (!h.px) { const c = document.createElement('canvas'); c.width = iw; c.height = ih; const cx = c.getContext('2d'); cx.drawImage(img, 0, 0); h.px = cx.getImageData(0, 0, iw, ih).data; }
      const i = (Math.min(ih - 1, Math.floor(v * ih)) * iw + Math.min(iw - 1, Math.floor(u * iw))) * 4 + 3;
      if (h.px[i] > 20) return h;
    }
    return null;
  },
  // the offset this facing uses now (a copy)
  offsetOf(h) {
    if (h.type === 'addon') return (h.a.offsets?.[h.key] || [0, 0, h.a.front ? 0.01 : -0.01]).slice();
    const o = h.d.offsets[h.key] || h.base || [0, 0, 0];
    return o.slice();
  },
  // can it be moved? addons of a project species; implants that are the project's own hediffs (not the game's)
  movable(h) {
    if (h.type === 'addon') return !!(Mannequin.look && Mannequin.race && Mannequin.race !== 'Human');
    return !!(Overview.nodes || []).find(n => n.kind === 'HediffDef' && n.defName === h.d.defName && n.file);
  },
  // move it by dx / dz cells from a starting offset (x mirrored when the pawn faces west)
  moveHit(h, from, dx, dz) {
    if (h.flip) dx = -dx;
    const r = (v) => Math.round(v * 1000) / 1000;
    if (h.type === 'addon') { h.a.offsets = h.a.offsets || {}; h.a.offsets[h.key] = [r(from[0] + dx), r(from[1] + dz), from[2]]; }
    else h.d.offsets[h.key] = [r(from[0] + dx), from[1] || 0, r(from[2] + dz)];
  },
  // write it: the species' look file, or the hediff's render node (drawData for this facing)
  async saveHit(h) {
    if (h.type === 'addon') { await SpeciesUI.writeLook(Mannequin.race, Mannequin.look); return 'look'; }
    const n = (Overview.nodes || []).find(x => x.kind === 'HediffDef' && x.defName === h.d.defName);
    if (!n) return null;
    const o = h.d.offsets[h.key];
    const block = { south: 'dataSouth', north: 'dataNorth', east: 'dataEast', west: 'dataWest' }[h.key];
    await FormView.applyToFile(n.file, n.defName, [{ op: 'set', path: `renderNodeProperties/li[0]/drawData/${block}/offset`, value: `(${o[0]}, ${o[1] || 0}, ${o[2]})` }]);
    return block;
  },
  startDrag(e) {
    if (!Mannequin.on || e.button !== 0) return;
    const c = e.currentTarget, mx = e.offsetX * c.width / c.clientWidth, my = e.offsetY * c.height / c.clientHeight;
    const h = Mannequin.hitAt(mx, my);
    if (!h) return;
    if (!Mannequin.movable(h)) { $('pvInfo').textContent = t(h.type === 'addon' ? 'mq.dragNoRace' : 'mq.dragGame', { what: h.label }); return; }
    e.preventDefault(); c.setPointerCapture(e.pointerId);
    Mannequin.drag = { h, sx: mx, sy: my, from: Mannequin.offsetOf(h), c, moved: false };
  },
  moveDrag(e) {
    const g = Mannequin.drag; if (!g) return;
    const mx = e.offsetX * g.c.width / g.c.clientWidth, my = e.offsetY * g.c.height / g.c.clientHeight;
    Mannequin.moveHit(g.h, g.from, (mx - g.sx) / g.h.unit, -(my - g.sy) / g.h.unit);
    g.moved = true;
    if (!g.raf) g.raf = requestAnimationFrame(async () => { g.raf = 0; await PreviewWS.draw(); });
  },
  async endDrag() {
    const g = Mannequin.drag; Mannequin.drag = null;
    if (!g || !g.moved) return;
    await Mannequin.saveHit(g.h);
    const o = Mannequin.offsetOf(g.h);
    $('pvInfo').textContent = t('mq.dragSaved', { what: g.h.label, side: t('mq.face.' + g.h.key), x: o[0], z: g.h.type === 'addon' ? o[1] : o[2] });
    await PreviewWS.draw();
  },
  // a tattoo: only where the skin is, under its black line and its shadows (the game's skin-overlay shader), a little see-through
  onSkin(x, g, skinG, cx, cy, size, ink, flip, see = 0.8) {
    const n = Math.ceil(size), tmp = document.createElement('canvas'); tmp.width = tmp.height = n;
    const tx = tmp.getContext('2d');
    PreviewWS.put(tx, g, n / 2, n / 2, size, size, ink, null, false, flip);
    if (skinG) for (const [how, im] of [['multiply', skinG], ['destination-in', skinG], ['destination-in', g]]) { tx.globalCompositeOperation = how; PreviewWS.put(tx, im, n / 2, n / 2, size, size, null, null, false, flip); }
    x.save(); x.globalAlpha = see; x.drawImage(tmp, cx - n / 2, cy - n / 2); x.restore();
  },
  // implants on the head (or the body): eyes sit at the left / right eye, the others at their offset for this facing
  async drawImplants(x, cx, cy, size, unit, rot, flip, skin, onHead) {
    for (const im of Mannequin.implants) {
      const d = Mannequin.implantDefs.find(h => h.defName === im.defName);
      if (!d || d.head !== onHead) continue;
      if (d.eye && rot === 'north') continue;
      // facing east only the right eye shows (west: the left)
      if (d.eye && ((rot === 'east' && !flip && im.side === 'left') || (flip && im.side === 'right'))) continue;
      const o = d.offsets[flip ? 'west' : rot] || d.offsets[rot] || d.offsets.all || [0, 0, 0];
      let ex = o[0], ez = o[2];
      // eyes: the body type's eye anchors (±0.095, 0.18) from the front, the head type's eyeOffsetEastWest from the side,
      // plus the node's own offset (bionic eye: 0, -0.25) - PawnDrawUtility.CalcAnchorData
      if (d.eye) {
        const ht = Mannequin.heads.find(h => h.path === Mannequin.curHead), side = ht?.eyeEast || [0.13, 0, 0.17];
        if (rot === 'south') { ex = (im.side === 'left' ? 0.095 : -0.095) + o[0]; ez = 0.18 + o[2]; }
        else { ex = side[0] * (flip ? -1 : 1); ez = side[2] + o[2]; }
      }
      else if (flip) ex = -ex;
      const g = await PreviewWS.graphic(d.path, 'Graphic_Multi', rot) || await PreviewWS.graphic(d.path, 'Graphic_Single', rot);
      if (g) {
        const w = size * d.size[0] / 1.5, h = size * (d.size[1] || d.size[0]) / 1.5;
        PreviewWS.put(x, g, cx + ex * unit, cy - ez * unit, w, h, d.skin ? skin : null, null, false, flip);
        Mannequin.hits.push({ type: 'implant', d, key: flip ? 'west' : rot, flip, unit, g, cx: cx + ex * unit, cy: cy - ez * unit, w, h, base: o.slice(), label: d.label });
      }
    }
  },
};

// the Preview tab: a 🧍 button and the mannequin's own bar
document.addEventListener('DOMContentLoaded', () => {
  const bar = document.querySelector('#ws-preview .pvbar');
  if (!bar) return;
  const b = el('button', 'mini', typeof t === 'function' ? t('mq.button') : 'Mannequin'); b.id = 'pvMq'; b.dataset.t = 'mq.button';
  b.onclick = () => Mannequin.toggle();
  bar.insertBefore(b, bar.firstChild.nextSibling);
  const mb = el('div', 'pvbar hidden'); mb.id = 'pvMqBar';
  bar.after(mb);
  // dragging addons / implants on the big pawn
  const cv = $('pvCanvas');
  if (cv) { cv.addEventListener('pointerdown', Mannequin.startDrag); cv.addEventListener('pointermove', Mannequin.moveDrag); cv.addEventListener('pointerup', Mannequin.endDrag); cv.addEventListener('pointercancel', Mannequin.endDrag); }
});
