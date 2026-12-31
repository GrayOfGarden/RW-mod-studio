// Drawings on the body: the game's "render nodes" (horns, tails, eyes, markings...) that genes, hediffs,
// traits and apparel can add to a person, and a small drawer that shows a person with them from the
// south, east and north, the way the game places them (rules read from the decompiled game):
//  - a node's picture is a Graphic_Multi (_south/_east/_north, west = east flipped when missing);
//  - its size is 1.5 cells (the humanlike body mesh) or overrideMeshSize, times drawSize and drawData scale;
//  - its place is its parent's place (Body = the middle, Head = the body type's headOffset) + the offset
//    for that side (DrawData.OffsetForRot: east falls back to west with x mirrored, and back);
//  - its layer is the side's layer, else defaultData's, else baseLayer (DrawData.LayerForRot). The body is 0,
//    the head 50, beard 60, hair 62, head apparel 70 (Core PawnRenderTreeDefs "Humanlike").
'use strict';

const PawnDraw = {
  SIDES: ['south', 'east', 'north', 'west'],
  cap: (s) => s[0].toUpperCase() + s.slice(1),
  vec(txt, n) {
    const v = (String(txt ?? '').match(/-?[\d.]+(?:e-?\d+)?/gi) || []).map(Number);
    if (!v.length) return null;
    if (v.length === 1) return Array(n || 2).fill(v[0]);       // Vector2 accepts one number
    return v;
  },
  // One <li> of renderNodeProperties (a DOM element) -> the values the drawer needs.
  parse(li) {
    const kid = (n) => [...li.children].find(c => c.tagName === n);
    const txt = (n) => kid(n)?.textContent.trim() || null;
    const list = (n) => [...(kid(n)?.children || [])].map(c => c.textContent.trim());
    const dd = kid('drawData');
    const side = (n) => {
      const e = dd && [...dd.children].find(c => c.tagName === n);
      if (!e) return null;
      const g = (f) => [...e.children].find(c => c.tagName === f)?.textContent.trim();
      return { offset: PawnDraw.vec(g('offset'), 3), layer: g('layer') != null ? +g('layer') : null, flip: g('flip') != null ? /^true$/i.test(g('flip')) : null };
    };
    const bodyPaths = {};
    for (const c of kid('bodyTypeGraphicPaths')?.children || []) {
      if (c.tagName === 'li') { const b = [...c.children].find(x => x.tagName === 'bodyType')?.textContent.trim(); const p = [...c.children].find(x => x.tagName === 'texturePath')?.textContent.trim(); if (b) bodyPaths[b] = p; }
      else bodyPaths[c.tagName] = c.textContent.trim();
    }
    const cls = li.getAttribute('Class') || '';
    return {
      cls, debugLabel: txt('debugLabel'),
      texPath: txt('texPath'), texPathFemale: txt('texPathFemale'), texPaths: list('texPaths'), bodyPaths,
      parent: txt('parentTagDef') || (/Eye/.test(cls) ? 'Head' : 'Body'),
      colorType: txt('colorType'), color: txt('color'),
      drawSize: PawnDraw.vec(txt('drawSize'), 2) || [1, 1], mesh: PawnDraw.vec(txt('overrideMeshSize'), 2),
      baseLayer: txt('baseLayer') != null ? +txt('baseLayer') : 0,
      data: { default: side('defaultData'), north: side('dataNorth'), east: side('dataEast'), south: side('dataSouth'), west: side('dataWest') },
      scale: dd && [...dd.children].find(c => c.tagName === 'scale') ? +[...dd.children].find(c => c.tagName === 'scale').textContent : 1,
      visibleFacing: kid('visibleFacing') ? list('visibleFacing') : null,
      anchorTag: txt('anchorTag'), side: txt('side'), workerClass: txt('workerClass'), nodeClass: txt('nodeClass'),
    };
  },
  layerFor(n, rot) { const d = n.data; return d[rot]?.layer ?? d.default?.layer ?? n.baseLayer; },
  offsetFor(n, rot) {
    const d = n.data, m = (o) => o ? [-o[0], o[1] || 0, o[2] || 0] : null;
    let o;
    if (rot === 'east') o = d.east?.offset || m(d.west?.offset) || d.default?.offset;
    else if (rot === 'west') o = d.west?.offset || m(d.east?.offset) || d.default?.offset;
    else o = d[rot]?.offset || d.default?.offset;
    return o ? [o[0] || 0, o[1] || 0, o[2] || 0] : [0, 0, 0];
  },
  flipFor(n, rot) { const d = n.data; return d[rot]?.flip ?? (d.default?.flip === true); },
  texFor(n, o) {
    if (n.bodyPaths && n.bodyPaths[o.body]) return n.bodyPaths[o.body];
    if (o.sex === 'Female' && n.texPathFemale) return n.texPathFemale;
    if (n.texPaths && n.texPaths.length) return n.texPaths[0];
    return n.texPath;
  },
  // Where the game puts the eyes of an average head (HeadTypeDefs eyeOffsetEastWest (0.18, 0, 0.17)); close, not exact.
  eyeAnchor(n, rot) {
    const right = /Right/i.test(n.anchorTag || n.side || '');
    if (rot === 'south') return [right ? -0.09 : 0.09, 0, 0.17];
    if (rot === 'north') return null;
    // from the side only the eye facing us shows
    if ((rot === 'east') === right) return null;
    return [rot === 'east' ? 0.18 : -0.18, 0, 0.17];
  },

  // Draws a person (body type, head, hair) and the nodes on ctx, the body's middle at (cx, cy), cell = pixels per cell.
  // o: { rot, body, sex, hair (path or null), skin [r,g,b], hairColor [r,g,b], nodes [parsed], showBody, showHead, highlight }
  async drawPawn(ctx, cx, cy, cell, o) {
    const rot = o.rot || 'south';
    const P = PreviewWS;
    const ho = P.HEAD_OFFSET[o.body] || [0.04, 0.34];
    const headPos = [rot === 'east' ? ho[0] : rot === 'west' ? -ho[0] : 0, 0, ho[1]];
    const items = []; let bodyG = null, headG = null;
    const add = (g, layer, pos, size, tint, flip, mark) => { if (g) items.push({ g, layer, pos, size, tint, flip: !!flip !== !!g.flip ? true : false, mark, n: items.length }); };
    if (o.showBody !== false) add(bodyG = await P.graphic('Things/Pawn/Humanlike/Bodies/Naked_' + o.body, 'Graphic_Multi', rot), 0, [0, 0, 0], [1.5, 1.5], o.skin);
    if (o.showHead !== false) {
      add(headG = await P.graphic(`Things/Pawn/Humanlike/Heads/${o.sex}/${o.sex}_Average_Normal`, 'Graphic_Multi', rot), 50, headPos, [1.5, 1.5], o.skin);
      if (o.hair) add(await P.graphic(o.hair, 'Graphic_Multi', rot), 62, headPos, [1.5, 1.5], o.hairColor);
    }
    let missing = 0;
    for (const n of o.nodes || []) {
      if (n.visibleFacing && !n.visibleFacing.map(x => x.toLowerCase()).includes(rot)) continue;
      const tex = PawnDraw.texFor(n, o);
      const g = tex ? await P.graphic(tex, 'Graphic_Multi', rot) : null;
      if (!g) { missing++; continue; }
      let pos = n.parent === 'Head' ? headPos.slice() : [0, 0, 0];
      if (/Eye/.test(n.cls) && n.anchorTag) { const a = PawnDraw.eyeAnchor(n, rot); if (!a) continue; pos = [pos[0] + a[0], 0, pos[2] + a[2]]; }
      const off = PawnDraw.offsetFor(n, rot);
      pos = [pos[0] + off[0], 0, pos[2] + off[2]];
      const mesh = n.mesh || [1.5, 1.5];
      const sc = n.scale || 1;
      const size = [mesh[0] * n.drawSize[0] * sc, mesh[1] * n.drawSize[1] * sc];
      const ct = (n.colorType || '').toLowerCase();
      const tint = ct === 'skin' ? o.skin : ct === 'hair' ? o.hairColor : P.rgb(n.color);
      add(g, PawnDraw.layerFor(n, rot), pos, size, tint, PawnDraw.flipFor(n, rot), n === o.highlight);
      if (/StudioSkin(Body|Head)$/.test(n.nodeClass || '')) items[items.length - 1].skin = n.parent === 'Head' ? headG : bodyG;   // marks on the skin: cut to it
    }
    // lower layers first; the same layer keeps the order (body, head, hair, then the nodes)
    items.sort((a, b) => a.layer - b.layer || a.n - b.n);
    for (const it of items) {
      if (it.skin) Mannequin.onSkin(ctx, it.g, it.skin, cx + it.pos[0] * cell, cy - it.pos[2] * cell, it.size[0] * cell, it.tint, it.flip, 1);
      else P.put(ctx, it.g, cx + it.pos[0] * cell, cy - it.pos[2] * cell, it.size[0] * cell, it.size[1] * cell, it.tint, null, false, it.flip);
      if (it.mark) { ctx.save(); ctx.strokeStyle = 'rgba(255,190,60,0.9)'; ctx.setLineDash([3, 3]); ctx.strokeRect(cx + it.pos[0] * cell - it.size[0] * cell / 2, cy - it.pos[2] * cell - it.size[1] * cell / 2, it.size[0] * cell, it.size[1] * cell); ctx.restore(); }
    }
    return { drawn: items.length, missing };
  },
};

// ---- the builder's card: "Draws on the body" ------------------------------------------------------------
const BodyNodes = {
  body: 'Male', sex: 'Male', skin: '#d9a77c', hair: '#5a3b22', hairStyle: 'Things/Pawn/Humanlike/Hairs/Mop', sel: 0, degree: 0,

  // Where the list lives in each kind of def.
  listPath(kind) {
    if (kind === 'apparel') return 'apparel/renderNodeProperties';
    if (kind === 'trait') return `degreeDatas/li[${BodyNodes.degree}]/renderNodeProperties`;
    return 'renderNodeProperties';
  },
  // The def's own XML element (from the file text), and its nodes.
  defElement() {
    const n = Builder.node;
    try {
      const doc = new DOMParser().parseFromString(Builder.text, 'text/xml');
      for (const e of doc.documentElement.children) {
        const dn = [...e.children].find(c => c.tagName === 'defName')?.textContent.trim();
        if (dn === n.defName || e.getAttribute('Name') === n.defName) return e;
      }
    } catch (e) { }
    return null;
  },
  listElement(kind) { return BodyNodes.at(BodyNodes.listPath(kind)); },
  // the XML element at a path of the selected def ("comps/li[0]/rules/li[1]"), or null
  at(path) {
    let cur = BodyNodes.defElement();
    for (const part of path.split('/')) {
      if (!cur) return null;
      const m = /^(\w+)\[(\d+)\]$/.exec(part);
      const kids = [...cur.children].filter(c => c.tagName === (m ? m[1] : part));
      cur = kids[m ? +m[2] : 0];
    }
    return cur;
  },
  nodes(kind) { const l = BodyNodes.listElement(kind); return l ? [...l.children].filter(c => c.tagName === 'li').map(PawnDraw.parse) : []; },
  degrees() { const e = BodyNodes.defElement(); const dd = e && [...e.children].find(c => c.tagName === 'degreeDatas'); return dd ? [...dd.children].filter(c => c.tagName === 'li').map(li => [...li.children].find(c => c.tagName === 'label')?.textContent.trim() || '?') : []; },

  // Quick starts, each made like the game's own example.
  PRESETS: [
    { id: 'head', t: ['On the head (horns, ears, crown)', 'En la cabeza (cuernos, orejas, corona)'], from: 'Headbone_MiniHorns',
      set: [['nodeClass', 'PawnRenderNode_AttachmentHead'], ['workerClass', 'PawnRenderNodeWorker_FlipWhenCrawling'], ['texPath', 'Things/Pawn/Humanlike/HeadAttachments/MiniHorns/MiniHorns'], ['colorType', 'Hair'], ['parentTagDef', 'Head'], ['drawData/defaultData/layer', '80'], ['drawData/dataNorth/layer', '10']] },
    { id: 'body', t: ['On the body (tail, wings, back)', 'En el cuerpo (cola, alas, espalda)'], from: 'Tail_Furry',
      set: [['workerClass', 'PawnRenderNodeWorker_AttachmentBody'], ['texPath', 'Things/Pawn/Humanlike/BodyAttachments/FurryTail/FurryTail'], ['colorType', 'Hair'], ['overrideMeshSize', '(1, 1)'], ['parentTagDef', 'Body'], ['rotDrawMode', 'Fresh, Rotting'],
        ['drawData/scaleOffsetByBodySize', 'true'], ['drawData/defaultData/layer', '-2'], ['drawData/dataNorth/offset', '(0.1, 0, -0.25)'], ['drawData/dataNorth/layer', '90'], ['drawData/dataSouth/offset', '(-0.1, 0, -0.25)'], ['drawData/dataEast/offset', '(-0.4, 0, -0.25)']] },
    { id: 'eyes', t: ['Eyes (a pair)', 'Ojos (un par)'], from: 'Eyes_Red', cls: 'PawnRenderNodeProperties_Eye', pair: true,
      set: [['texPath', 'Things/Pawn/Humanlike/HeadAttachments/RedEyes/Male/RedEyes_Male'], ['texPathFemale', 'Things/Pawn/Humanlike/HeadAttachments/RedEyes/Female/RedEyes_Female'], ['rotDrawMode', 'Fresh, Rotting'], ['parentTagDef', 'Head'], ['drawSize', '0.2'], ['drawData/defaultData/layer', '54'], ['drawData/defaultData/offset', '(0, 0, -0.25)']],
      sides: [[['anchorTag', 'RightEye'], ['side', 'Right']], [['anchorTag', 'LeftEye'], ['side', 'Left'], ['drawData/defaultData/flip', 'true'], ['drawData/dataWest/flip', 'false']]] },
    { id: 'overBody', t: ['Over the whole body (one picture per body type)', 'Sobre todo el cuerpo (un dibujo por tipo de cuerpo)'], from: 'Leathery (Anomaly)',
      set: [['colorType', 'Skin'], ['parentTagDef', 'Body'], ['useSkinShader', 'true'], ['rotDrawMode', 'Fresh, Rotting'], ['drawData/defaultData/layer', '5'],
        ...['Male', 'Female', 'Thin', 'Hulk', 'Fat'].map(b => ['bodyTypeGraphicPaths/' + b, 'Things/Pawn/Humanlike/Bodies/Naked_' + b])] },
    { id: 'overHead', t: ['On the face (paint, mask, scar)', 'En la cara (pintura, máscara, cicatriz)'], from: '',
      set: [['texPath', 'Things/Pawn/Humanlike/Heads/Male/Male_Average_Normal'], ['colorType', 'Custom'], ['color', '(200, 60, 60, 160)'], ['parentTagDef', 'Head'], ['drawData/defaultData/layer', '55']] },
  ],

  async add(kind, preset) {
    const list = BodyNodes.listPath(kind);
    const have = BodyNodes.nodes(kind).length;
    const ops = [];
    const one = (extra) => {
      ops.push(preset.cls ? { op: 'addItem', path: list, cls: preset.cls } : { op: 'addItem', path: list, value: '' });
      for (const [f, v] of [...preset.set, ...(extra || [])]) ops.push({ op: 'set', path: `${list}/li[last]/${f}`, value: v });
    };
    if (preset.pair) for (const s of preset.sides) one(s); else one();
    // a picture of the project's own instead of the game's example: the player draws or picks one next
    BodyNodes.sel = have;
    return Builder.edit(ops);
  },

  // The card body.
  render(card, d, kind) {
    const degs = kind === 'trait' ? BodyNodes.degrees() : [];
    if (degs.length > 1) {
      const s = el('select'); s.dataset.key = 'bnDegree';
      degs.forEach((lab, i) => s.appendChild(opt(String(i), lab)));
      s.value = String(BodyNodes.degree);
      s.onchange = () => { BodyNodes.degree = +s.value; BodyNodes.sel = 0; Builder.render(); };
      const r = el('div', 'bnrow'); r.append(el('span', 'small', t('bn.degree')), s); card.appendChild(r);
    }
    const nodes = BodyNodes.nodes(kind);
    if (BodyNodes.sel >= nodes.length) BodyNodes.sel = Math.max(0, nodes.length - 1);
    // preview: the person from three sides with every drawing of this def
    const pv = el('div', 'bnpreview');
    const opts = el('div', 'bnopts');
    const bodySel = el('select'); bodySel.dataset.key = 'bnBody';
    for (const b of PreviewWS.BODIES) bodySel.appendChild(opt(b, t('bn.body.' + b)));
    bodySel.value = BodyNodes.body;
    bodySel.onchange = () => { BodyNodes.body = bodySel.value; BodyNodes.sex = bodySel.value === 'Female' ? 'Female' : 'Male'; BodyNodes.drawPreview(pv, nodes); };
    const skin = el('input'); skin.type = 'color'; skin.value = BodyNodes.skin; skin.title = t('bn.skin');
    skin.oninput = () => { BodyNodes.skin = skin.value; BodyNodes.drawPreview(pv, nodes); };
    const hair = el('input'); hair.type = 'color'; hair.value = BodyNodes.hair; hair.title = t('bn.hair');
    hair.oninput = () => { BodyNodes.hair = hair.value; BodyNodes.drawPreview(pv, nodes); };
    opts.append(bodySel, skin, hair);
    card.append(opts, pv);
    BodyNodes.drawPreview(pv, nodes);
    // the list
    const listBox = el('div', 'bnlist');
    nodes.forEach((n, i) => {
      const it = el('div', 'bnitem' + (i === BodyNodes.sel ? ' sel' : ''));
      it.dataset.node = String(i);
      const name = n.debugLabel || (BodyNodes.texOf(n) || '?').split('/').pop();
      it.append(el('span', 'bnname', name), el('span', 'small dim', ' · ' + t(n.parent === 'Head' ? 'bn.onHead' : 'bn.onBody')));
      it.onclick = () => { BodyNodes.sel = i; Builder.render(); };
      listBox.appendChild(it);
    });
    if (!nodes.length) listBox.appendChild(el('div', 'small', t('bn.none')));
    card.appendChild(listBox);
    const addBtn = el('button', 'mini', t('bn.add'));
    addBtn.onclick = () => BodyNodes.menu(addBtn, kind);
    card.appendChild(addBtn);
    if (nodes[BodyNodes.sel]) card.appendChild(BodyNodes.editor(nodes[BodyNodes.sel], BodyNodes.sel, kind, d));
    card.appendChild(el('div', 'small dim', t('bn.help')));
  },
  texOf(n) { return n.texPath || (n.texPaths || [])[0] || Object.values(n.bodyPaths || {})[0] || ''; },

  async drawPreview(box, nodes) {
    const seq = box._seq = (box._seq || 0) + 1;
    const cell = 52, w = cell * 2.1, h = cell * 2.3;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * 3); cv.height = Math.round(h + 16);
    const x = cv.getContext('2d');
    x.fillStyle = '#3d362c'; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#d8d0c0'; x.font = '11px Segoe UI'; x.textAlign = 'center';
    let res = { missing: 0 };
    const o = { body: BodyNodes.body, sex: BodyNodes.sex, hair: BodyNodes.hairStyle, skin: PreviewWS.rgb(BodyNodes.skin), hairColor: PreviewWS.rgb(BodyNodes.hair), nodes, highlight: nodes[BodyNodes.sel] };
    for (const [k, rot] of ['south', 'east', 'north'].entries()) {
      const r = await PawnDraw.drawPawn(x, w * k + w / 2, h * 0.58, cell, { ...o, rot });
      res.missing += r.missing;
      x.fillStyle = '#d8d0c0'; x.fillText(t('bn.side.' + rot), w * k + w / 2, cv.height - 4);
    }
    if (seq !== box._seq) return null;
    box.innerHTML = ''; box.appendChild(cv);
    if (res.missing) box.appendChild(el('div', 'small bad', t('bn.missingPics')));
    box.dataset.drawn = '1';
    return res;
  },

  menu(anchor, kind) {
    Builder.closeMenus();
    const m = el('div', 'bmenu'); m.id = 'bnMenu';
    for (const k of ['bodypart', 'headpart', 'tattoo', 'tattooface']) { const kit = KIT.get(k), b = el('div', 'bmitem'); b.dataset.preset = k; b.append(el('b', '', `🧩 ${PX.tx('Make it with shapes', 'Hacerlo con formas')}: ${SPR.tx(kit.t)}`)); b.onclick = () => { m.remove(); kit.onSkin ? BPART.skinCard(k, true) : BPART.add(kind, k); }; m.appendChild(b); }
    for (const p of BodyNodes.PRESETS) {
      const b = el('div', 'bmitem'); b.dataset.preset = p.id;
      b.appendChild(el('b', '', Builder.tx(p.t)));
      if (p.from) b.appendChild(el('div', 'small dim', t('bn.like', { def: p.from })));
      b.onclick = () => { m.remove(); BodyNodes.add(kind, p); };
      m.appendChild(b);
    }
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.min(r.left, window.innerWidth - 320) + 'px'; m.style.top = Math.min(r.bottom + 2, window.innerHeight - 260) + 'px';
    setTimeout(() => document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }), 0);
    return m;
  },

  // The editor of one node: picture, where, colour, size, and the place/layer per side.
  editor(n, i, kind, d) {
    const base = `${BodyNodes.listPath(kind)}/li[${i}]`;
    const box = el('div', 'bnedit');
    const set = (f, v) => Builder.edit(v === '' || v == null ? [{ op: 'remove', path: `${base}/${f}` }] : [{ op: 'set', path: `${base}/${f}`, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'bnrow'); r.append(el('span', 'bnlab', label), w); box.appendChild(r); return r; };
    const input = (val, key, onCh, ph) => { const x = el('input'); x.type = 'text'; x.value = val ?? ''; x.dataset.key = key; if (ph) x.placeholder = ph; x.onchange = () => onCh(x.value.trim()); return x; };
    // picture
    const tex = BodyNodes.texOf(n);
    const pic = el('div', 'bnpic');
    pic.appendChild(input(n.texPath, `bn#${i}#texPath`, (v) => set('texPath', v), Object.keys(n.bodyPaths).length ? t('bn.perBody') : ''));
    const choose = el('button', 'mini', t('bld.chooseFile'));
    choose.onclick = async () => { const f = await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png'] }] }); if (f) await BodyNodes.usePicture(n, i, kind, f); };
    const draw = el('button', 'mini', t('bn.draw3'));
    draw.dataset.key = 'bn#draw3';
    draw.onclick = () => BodyNodes.drawInArt(n, i, kind);
    const shapes = el('button', 'mini', '🧩 ' + PX.tx('Make it with shapes', 'Hacerlo con formas')); shapes.dataset.key = 'bn#shapes'; shapes.onclick = async () => { const tex = n.texPath; let kid = ''; try { kid = JSON.parse(await api.read(SPR.shapeFile(tex))).kit; } catch (e) { } return KIT.get(kid)?.onSkin ? BPART.skinCard(kid) : BPART.open(n, i, kind); };
    pic.append(shapes, choose, draw);
    row(t('bn.picture'), pic);
    if (Object.keys(n.bodyPaths).length) {
      const bp = el('div', 'small');
      bp.textContent = Object.entries(n.bodyPaths).map(([b, p]) => b + ': ' + p).join(' · ');
      row(t('bn.perBody'), bp);
    }
    // where it hangs
    const where = el('select'); where.dataset.key = `bn#${i}#parent`;
    for (const w of ['Head', 'Body']) where.appendChild(opt(w, t(w === 'Head' ? 'bn.onHead' : 'bn.onBody')));
    where.value = n.parent;
    where.onchange = () => set('parentTagDef', where.value);
    row(t('bn.where'), where);
    // colour
    const col = el('select'); col.dataset.key = `bn#${i}#colorType`;
    for (const [v, k] of [['', 'bn.col.none'], ['Skin', 'bn.col.skin'], ['Hair', 'bn.col.hair'], ['Custom', 'bn.col.custom']]) col.appendChild(opt(v, t(k)));
    col.value = n.colorType || '';
    col.onchange = () => set('colorType', col.value);
    const cr = row(t('bn.colour'), col);
    if ((n.colorType || '') === 'Custom' || n.color) {
      const c = el('input'); c.type = 'color';
      const rgb = PreviewWS.rgb(n.color) || [1, 1, 1];
      c.value = '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
      c.onchange = () => { const h = c.value; set('color', `(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`); };
      cr.appendChild(c);
    }
    // size
    row(t('bn.size'), input(n.drawSize[0] === n.drawSize[1] ? String(n.drawSize[0]) : `(${n.drawSize.join(', ')})`, `bn#${i}#drawSize`, (v) => set('drawSize', v === '1' ? '' : v)));
    // per side: offset (right, up), layer, flip, shown
    const tb = el('table', 'bnsides');
    tb.innerHTML = `<tr><th></th><th>${esc(t('bn.right'))}</th><th>${esc(t('bn.up'))}</th><th>${esc(t('bn.layer'))}</th><th>${esc(t('bn.flip'))}</th><th>${esc(t('bn.shown'))}</th></tr>`;
    const dataTag = { south: 'dataSouth', east: 'dataEast', north: 'dataNorth', west: 'dataWest' };
    for (const rot of PawnDraw.SIDES) {
      const tr = el('tr'); tr.dataset.side = rot;
      tr.appendChild(el('td', 'small', t('bn.side.' + rot)));
      const off = PawnDraw.offsetFor(n, rot), own = n.data[rot];
      const num = (v, key, onCh) => { const x = el('input'); x.type = 'number'; x.step = '0.01'; x.value = String(Math.round(v * 1000) / 1000); x.dataset.key = key; x.onchange = () => onCh(+x.value || 0); const td = el('td'); td.appendChild(x); return td; };
      const writeOff = (dx, dz) => set(`drawData/${dataTag[rot]}/offset`, `(${dx}, 0, ${dz})`);
      tr.appendChild(num(off[0], `bn#${i}#${rot}#x`, (v) => writeOff(v, off[2])));
      tr.appendChild(num(off[2], `bn#${i}#${rot}#z`, (v) => writeOff(off[0], v)));
      tr.appendChild(num(PawnDraw.layerFor(n, rot), `bn#${i}#${rot}#layer`, (v) => set(`drawData/${dataTag[rot]}/layer`, v)));
      const fl = el('input'); fl.type = 'checkbox'; fl.checked = PawnDraw.flipFor(n, rot); fl.dataset.key = `bn#${i}#${rot}#flip`;
      fl.onchange = () => set(`drawData/${dataTag[rot]}/flip`, fl.checked ? 'true' : 'false');
      const tdf = el('td'); tdf.appendChild(fl); tr.appendChild(tdf);
      const vis = el('input'); vis.type = 'checkbox'; vis.checked = !n.visibleFacing || n.visibleFacing.map(x => x.toLowerCase()).includes(rot); vis.dataset.key = `bn#${i}#${rot}#shown`;
      vis.onchange = () => BodyNodes.setFacing(n, base, rot, vis.checked);
      const tdv = el('td'); tdv.appendChild(vis); tr.appendChild(tdv);
      if (own) tr.classList.add('own');
      tb.appendChild(tr);
    }
    const sides = row(t('bn.sides'), tb);
    sides.classList.add('wide');
    // every other field of the node, from the game's code
    const more = el('details', 'bnmore');
    more.appendChild(el('summary', 'small', t('bn.allFields')));
    const fn = Builder.view.find(d.root, base);
    if (fn) more.appendChild(Builder.view.widget(fn));
    else more.appendChild(el('div', 'small dim', t('bn.openScript')));
    box.appendChild(more);
    const rm = el('button', 'mini fdel', t('bn.remove'));
    rm.onclick = () => { BodyNodes.sel = Math.max(0, i - 1); Builder.edit([{ op: 'remove', path: base }]); };
    box.appendChild(rm);
    return box;
  },
  setFacing(n, base, rot, on) {
    const all = PawnDraw.SIDES.map(PawnDraw.cap);
    const now = new Set((n.visibleFacing || all).map(PawnDraw.cap));
    if (on) now.add(PawnDraw.cap(rot)); else now.delete(PawnDraw.cap(rot));
    const ops = [{ op: 'remove', path: `${base}/visibleFacing` }];
    if (now.size < 4) for (const s of all.filter(x => now.has(x))) ops.push({ op: 'addItem', path: `${base}/visibleFacing`, value: s });
    return Builder.edit(ops);
  },
  // Where this def's own pictures go: Things/Pawn/Humanlike/BodyAttachments/<Def>/<Def>_<n>
  picBase(n, i) {
    const name = Builder.node.defName.replace(/^[A-Za-z0-9]+_/, '');
    const folder = n.parent === 'Head' ? 'HeadAttachments' : 'BodyAttachments';
    return `Things/Pawn/Humanlike/${folder}/${name}/${name}${i ? '_' + (i + 1) : ''}`;
  },
  async usePicture(n, i, kind, file) {
    if (!/\.png$/i.test(file || '')) { $('stLibrary').textContent = t('bld.onlyPng'); return null; }
    const base = BodyNodes.picBase(n, i);
    await api.writeBase64(S.project + '\\Textures\\' + (base + '_south').replace(/\//g, '\\') + '.png', await api.readBase64(file));
    PreviewWS.imgs.clear();
    await Builder.edit([{ op: 'set', path: `${BodyNodes.listPath(kind)}/li[${i}]/texPath`, value: base }]);
    $('stLibrary').textContent = t('bld.pictureSet', { path: 'Textures/' + base + '_south.png' });
    return base;
  },
  // Art in its "3 sides" mode with this person as the reference; the export sets texPath here.
  drawInArt(n, i, kind) {
    const base = BodyNodes.picBase(n, i);
    const keep = { defName: Builder.node.defName, path: `${BodyNodes.listPath(kind)}/li[${i}]/texPath` };
    WS.show('art');
    return Art.newSides({ mode: n.parent === 'Head' ? 'headPart' : 'bodyPart', body: BodyNodes.body, exportPath: base, node: n,
      onExport: async (path) => { await Builder.select(keep.defName); await Builder.edit([{ op: 'set', path: keep.path, value: path }]); PreviewWS.imgs.clear(); } });
  },
};

// ---- references for Art's "3 sides" mode -------------------------------------------------------------------
// The picture size the game uses: humanlike body and head pictures are 128 px for 1.5 cells.
const SideRefs = {
  MODES: ['headPart', 'bodyPart', 'apparel', 'hat', 'head', 'animalPart'],
  // A canvas (size x size) of the reference for one side: what the drawing will sit on in the game.
  async make(mode, rot, size, o) {
    o = o || {};
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    const cell = size / 1.5;                        // the picture covers 1.5 cells
    const skin = PreviewWS.rgb(o.skin || '#d9a77c'), hairC = PreviewWS.rgb(o.hair || '#5a3b22');
    const body = o.body || 'Male', sex = body === 'Female' ? 'Female' : 'Male';
    const P = PreviewWS;
    const ho = P.HEAD_OFFSET[body] || [0.04, 0.34];
    const hx = rot === 'east' ? ho[0] : rot === 'west' ? -ho[0] : 0;
    const put = async (path, cx, cy, tint) => { const g = await P.graphic(path, 'Graphic_Multi', rot); if (g) P.put(x, g, cx, cy, size, size, tint, null, false, g.flip); return !!g; };
    const mid = size / 2;
    if (mode === 'headPart' || mode === 'hat' || mode === 'head') {
      // the head fills the picture (a head node sits where the head is)
      await put(`Things/Pawn/Humanlike/Heads/${sex}/${sex}_Average_Normal`, mid, mid, skin);
      if (mode === 'headPart' && o.hairToo !== false) await put('Things/Pawn/Humanlike/Hairs/Mop', mid, mid, hairC);
    } else if (mode === 'bodyPart' || mode === 'apparel') {
      // the body fills the picture, the head on top where the body type puts it
      await put('Things/Pawn/Humanlike/Bodies/Naked_' + body, mid, mid, skin);
      await put(`Things/Pawn/Humanlike/Heads/${sex}/${sex}_Average_Normal`, mid + hx * cell, mid - ho[1] * cell, skin);
    } else if (mode === 'animalPart' && o.animal) {
      const g = await P.graphic(o.animal, 'Graphic_Multi', rot);
      if (g) P.put(x, g, mid, mid, size, size, null, null, false, g.flip);
    }
    return c;
  },
};
