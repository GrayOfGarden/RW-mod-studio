// 📏 SIZE IN GAME in the builder: the picture's pixels, its drawn size in the game and its size stat are three different
// things. This card draws the thing at its in-game size on the map's grid, next to a mannequin pawn (the game's human,
// 1.5 cells tall, drawn with the Preview's pictures), with a building's footprint and an animal's body size, and lets you
// change the draw size (numbers, a slider that shows it live, ½× / 2×). Things: graphicData/drawSize. Animals: the
// adult life stage of their pawn kind (lifeStages/li[last]/bodyGraphicData/drawSize).
'use strict';

const SIZEUI = {
  rot: 'south', zoom: 40, pawn: true, shown: false,   // the picture is drawn once asked (it loads the game's pictures)
  KINDS: ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant', 'animal', 'projectile'],
  num: (v, d) => { const n = PreviewWS.vec(v, null); if (n) return n; const f = parseFloat(v); return isNaN(f) ? d : [f, f]; },
  // what is drawn and where its size lives
  async target() {
    const e = BodyNodes.defElement(); const kind = Builder.kind;
    const gd = WhenUI.child(e, 'graphicData');
    const info = { kind, foot: null, bodySize: null, where: 'self' };
    if (kind === 'animal') {
      info.bodySize = WhenUI.val(WhenUI.child(e, 'race'), 'baseBodySize') || '1';
      const pk = (Builder.links?.kinds || [])[0]?.defName;
      const o = pk ? await AR.other(pk) : null;
      if (!o) { info.missing = 'sz.noKind'; return info; }
      const stages = WhenUI.kids(WhenUI.child(o.el, 'lifeStages'));
      const last = stages.length - 1, bg = WhenUI.child(stages[last], 'bodyGraphicData');
      Object.assign(info, { where: 'kind', other: pk, path: `lifeStages/li[${last}]/bodyGraphicData/drawSize`, tex: WhenUI.val(bg, 'texPath'), cls: WhenUI.val(bg, 'graphicClass') || 'Graphic_Multi', size: SIZEUI.num(WhenUI.val(bg, 'drawSize'), [1, 1]) });
      return info;
    }
    Object.assign(info, { path: 'graphicData/drawSize', tex: WhenUI.val(gd, 'texPath'), cls: WhenUI.val(gd, 'graphicClass') || 'Graphic_Single', size: SIZEUI.num(WhenUI.val(gd, 'drawSize'), [1, 1]) });
    if (kind === 'building') info.foot = SIZEUI.num(WhenUI.val(e, 'size'), [1, 1]);
    return info;
  },
  async draw(cv, info, size, fitW) {
    const x = cv.getContext('2d');
    const foot = info.foot || [1, 1];
    // the thing stands right of the pawn; a picture bigger than its footprint hangs over its cells (as in the game)
    const left = SIZEUI.pawn ? 2.5 : 0.5;
    const fx = Math.ceil(Math.max(left + 0.5, left + size[0] / 2 - foot[0] / 2));
    const below = Math.max(0, Math.ceil((size[1] - foot[1]) / 2));
    const cellsW = Math.max(4, Math.ceil(fx + foot[0] / 2 + Math.max(foot[0], size[0]) / 2 + 1));
    const cellsH = Math.max(3, Math.ceil(foot[1] + below + Math.max(0, (size[1] - foot[1]) / 2) + 1), SIZEUI.pawn ? 3 : 0);
    // the zoom you picked, smaller when it would not fit the panel
    const z = Math.max(10, Math.min(SIZEUI.zoom, fitW ? Math.floor((fitW - 4) / cellsW) : SIZEUI.zoom));
    cv.width = cellsW * z; cv.height = cellsH * z;
    x.fillStyle = '#5b5040'; x.fillRect(0, 0, cv.width, cv.height);
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 1;
    for (let i = 0; i <= cellsW; i++) { x.beginPath(); x.moveTo(i * z + 0.5, 0); x.lineTo(i * z + 0.5, cv.height); x.stroke(); }
    for (let j = 0; j <= cellsH; j++) { x.beginPath(); x.moveTo(0, j * z + 0.5); x.lineTo(cv.width, j * z + 0.5); x.stroke(); }
    const groundRow = cellsH - 1 - below;    // both stand on the same row of cells
    // the mannequin: a pawn stands in one cell, drawn 1.5 cells around its centre
    if (SIZEUI.pawn) {
      try { await PawnDraw.drawPawn(x, 1.5 * z, (groundRow + 0.5) * z - 0.25 * z, z, { body: BodyNodes.body, sex: BodyNodes.sex, hair: BodyNodes.hairStyle, skin: PreviewWS.rgb(BodyNodes.skin), hairColor: PreviewWS.rgb(BodyNodes.hair), rot: SIZEUI.rot, nodes: [] }); } catch (e) { }
      x.strokeStyle = 'rgba(120,200,255,0.6)'; x.strokeRect(1 * z + 0.5, groundRow * z + 0.5, z, z);
    }
    // the thing: centred on its footprint (a building) or its cell
    const cx = (fx + foot[0] / 2) * z, cy = (groundRow + 1 - foot[1] / 2) * z;
    let px = null;
    if (info.tex) {
      const g = await PreviewWS.graphic(info.tex, info.cls, SIZEUI.rot);
      if (g) { PreviewWS.put(x, g, cx, cy, size[0] * z, size[1] * z, null, null, false, g.flip); px = g.img ? [g.img.naturalWidth || g.img.width, g.img.naturalHeight || g.img.height] : null; }
    }
    x.setLineDash([4, 3]);
    x.strokeStyle = 'rgba(255,200,80,0.9)'; x.strokeRect(cx - size[0] * z / 2, cy - size[1] * z / 2, size[0] * z, size[1] * z);
    if (info.foot) { x.strokeStyle = 'rgba(120,255,140,0.9)'; x.strokeRect(fx * z, (groundRow + 1 - foot[1]) * z, foot[0] * z, foot[1] * z); }
    x.setLineDash([]);
    return px;
  },
  async card(card) {
    const info = await SIZEUI.target();
    if (info.missing) { card.appendChild(el('div', 'small dim', t(info.missing))); return; }
    let size = info.size.slice();
    const wrap = el('div', 'szwrap');
    const cv = el('canvas', 'szcanvas'); cv.dataset.key = 'sz#canvas';
    const txt = el('div', 'small dim'); txt.dataset.key = 'sz#info';
    const redraw = async () => {
      if (!SIZEUI.shown) return;   // nothing drawn until asked
      const px = await SIZEUI.draw(cv, info, size, wrap.clientWidth || card.clientWidth || 380);
      const per = px ? Math.round(px[0] / size[0]) : null;
      txt.textContent = t('sz.info', { px: px ? px[0] + '×' + px[1] : '?', w: +size[0].toFixed(2), h: +size[1].toFixed(2), per: per ?? '?', x: per ? +(per / 64).toFixed(2) : '?' })
        + (info.foot ? ' ' + t('sz.foot', { w: info.foot[0], h: info.foot[1] }) : '') + (info.bodySize ? ' ' + t('sz.body', { n: info.bodySize }) : '');
    };
    const commit = async () => {
      const v = Math.abs(size[0] - size[1]) < 1e-6 && info.where === 'kind' ? String(+size[0].toFixed(3)) : `(${+size[0].toFixed(3)}, ${+size[1].toFixed(3)})`;
      if (info.where === 'kind') await AR.editOther(info.other, [{ op: 'set', path: info.path, value: v }]);
      else await Builder.edit([{ op: 'set', path: info.path, value: v }]);
    };
    const wI = AR.num(+size[0].toFixed(3), '1', 'sz#w', (v) => { size[0] = parseFloat(v) || 1; commit(); });
    const hI = AR.num(+size[1].toFixed(3), '1', 'sz#h', (v) => { size[1] = parseFloat(v) || 1; commit(); });
    // the slider scales both (live), letting go writes it
    const base = size.slice();
    const sl = el('input'); sl.type = 'range'; sl.min = '-200'; sl.max = '200'; sl.value = '0'; sl.dataset.key = 'sz#slider'; sl.style.width = '160px';
    sl.oninput = () => { const f = Math.pow(2, Number(sl.value) / 100); size = [base[0] * f, base[1] * f]; wI.value = +size[0].toFixed(3); hI.value = +size[1].toFixed(3); redraw(); };
    sl.onchange = () => commit();
    const by = (f, key) => { const b = el('button', 'mini', f < 1 ? '½×' : '2×'); b.dataset.key = key; b.onclick = () => { size = [size[0] * f, size[1] * f]; commit(); }; return b; };
    const rot = AR.sel(['south', 'east', 'north'].map(r => [r, t('bn.side.' + r)]), SIZEUI.rot, 'sz#rot', (v) => { SIZEUI.rot = v; redraw(); });
    const zoom = AR.sel([['24', t('sz.zoomS')], ['40', t('sz.zoomM')], ['64', t('sz.zoomL')]], String(SIZEUI.zoom), 'sz#zoom', (v) => { SIZEUI.zoom = Number(v); redraw(); });
    const pw = el('label', 'small'); pw.append(AR.check(SIZEUI.pawn, 'sz#pawn', (on) => { SIZEUI.pawn = on; redraw(); }), t('sz.pawn'));
    AR.row(card, t('sz.drawSize'), wI, '×', hI, t('sz.cells'), by(0.5, 'sz#half'), by(2, 'sz#double'));
    AR.row(card, t('sz.scale'), sl, rot, zoom, pw);
    card.appendChild(wrap);
    card.appendChild(txt);
    card.appendChild(el('div', 'small dim', t('sz.help')));
    const show = async () => { SIZEUI.shown = true; wrap.innerHTML = ''; wrap.appendChild(cv); await redraw(); };
    if (SIZEUI.shown) await show();
    else { const b = el('button', 'mini', t('sz.show')); b.dataset.key = 'sz#show'; b.onclick = show; wrap.appendChild(b); }
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.sizeCompare = { has: () => true, render: (card) => { SIZEUI.card(card); } };
window.BUILD_CAPS.push({ id: 'sizeCompare', g: 'look', special: 'sizeCompare', core: SIZEUI.KINDS, t: ['📏 Size in game (next to a pawn): picture pixels, draw size, footprint', '📏 Tamaño en el juego (junto a un personaje): píxeles, tamaño dibujado, ocupación'], kinds: SIZEUI.KINDS });
