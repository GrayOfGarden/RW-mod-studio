// EXTRA PARTS ON PEOPLE (after bodydraw.js and sprites.js): the pictures of the kits "bodypart" and "headpart" (spriteparts.js) become a
// drawing on the body ("render node") of a gene, a hediff, a trait or a thing that is worn.
// They were drawn at the scale of the body of the game, so the card only says how much bigger the picture is and what covers what:
//   body: overrideMeshSize = 1.5 / zoom, layer -2 (behind; 90 from the back) or 45 (over the clothes, under the head)
//   head: the game always uses the size of the hair, so drawSize = 1 / zoom; layer 48 (behind the head) or 80 (over the hair)
'use strict';
const BPART = {
  // ---------------------------------------------------------------- drawings on the skin (spritetattoo.js)
  /** On a gene or a hediff the marks are cut to the body or the head of each person, like the game does with tattoos (Skin.cs): one picture for everybody. */
  skinFields(kit, tex, ns) {
    const face = kit.id === 'tattooface';
    return [['nodeClass', ns + '.PawnRenderNode_StudioSkin' + (face ? 'Head' : 'Body')], ['workerClass', face ? 'PawnRenderNodeWorker_FlipWhenCrawling' : null], ['texPath', tex], ['parentTagDef', face ? 'Head' : 'Body'], ['rotDrawMode', 'Fresh, Rotting'], ['drawData/defaultData/layer', face ? '52' : '3']];
  },
  async putSkin(kit, T, w) {
    let base = T.at; const ops = [], ns = await StudioEventsUI.namespace(); if (!base) { ops.push({ op: 'addItem', path: T.list, value: '' }); base = `${T.list}/li[last]`; BodyNodes.sel = T.n; }
    for (const [f, v] of BPART.skinFields(kit, w.tex, ns)) if (v !== null) ops.push({ op: 'set', path: `${base}/${f}`, value: v }); await Builder.edit(ops); await StudioEventsUI.build(); PreviewWS.imgs.clear();
  },
  /** From a gene or a hediff card: the marks it already has, or new ones. */
  async skinCard(id, fresh) {
    const kit = KIT.get(id), kind = Builder.kind, def = Builder.node.defName, nodes = BodyNodes.nodes(kind); let at = -1, saved = null, base = null;
    for (const [i, n] of nodes.entries()) { const tex = n.texPath; if (!tex) continue; try { const f = SPR.shapeFile(tex); if (await api.exists(f)) { const o = JSON.parse(await api.read(f)); if (o.kit === id) { at = i; saved = o; base = o.base; } } } catch (e) { } }
    const r = MAKER.recipes.find(x => x.id === 'spr_' + id), label = Builder.desc.label || def, target = { def, kind: 'bodynode', label, ...(at >= 0 ? { at: `${BodyNodes.listPath(kind)}/li[${at}]` } : { list: BodyNodes.listPath(kind), n: nodes.length }), base: base || BodyNodes.picBase({ parent: id === 'tattoo' ? 'Body' : 'Head' }, nodes.length) };
    if (saved && !fresh) return MAKER.open(r.id, { state: SPR.stateOf(saved), target }); const st = MAKER.blank(r); st.theme = SPR.themeOf(label); MAKER.roll(r, st); return MAKER.open(r.id, { state: st, target });
  },
  // a tattoo knows if it is of the face or of the body, and if anything is seen from behind
  STYLE: ['Tribal', 'Punk', 'Cannibal', 'Insect'],
  north: (kit, res, opt) => { const p = SPR.pics(kit, res, opt).find(q => q.view === 'back'), im = SH.render(p.doc, 'back', 64, { ss: 1 }); for (let i = 3; i < im.data.length; i += 4) if (im.data[i] > 60) return true; return false; },
  async putTattoo(kit, T, w) {
    const face = kit.id === 'tattooface', v = Builder.view, d = Builder.desc, ops = [{ op: 'set', path: 'texPath', value: w.tex }, { op: 'set', path: 'tattooType', value: face ? 'Face' : 'Body' }], seen = BPART.north(kit, w.res, {}), vn = v.find(d.root, 'visibleNorth');
    if (!seen) ops.push({ op: 'set', path: 'visibleNorth', value: 'false' }); else if (vn?.present && vn.value === 'false') ops.push({ op: 'remove', path: 'visibleNorth' });
    const e = BodyNodes.defElement(), tags = [...(e?.children || [])].find(x => x.tagName === 'styleTags'); [...(tags?.children || [])].forEach((x, i) => { const s = x.textContent.trim(), n = s.replace(face ? 'TattooBody' : 'TattooFace', face ? 'TattooFace' : 'TattooBody').replace('TattooFaceInsect', 'TattooFaceTribal'); if (n !== s) ops.push({ op: 'set', path: `styleTags/li[${i}]`, value: n }); });
    await Builder.edit(ops); PreviewWS.imgs.clear();
  },
  async tattoo(kit, st, w, name) {
    const face = kit.id === 'tattooface', dn = WRK.names(await Builder.prefix())(Builder.camel(name)), e = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    await WRK.write('Tattoos', [`  <TattooDef MayRequire="Ludeon.RimWorld.Ideology">\n    <defName>${dn}</defName>\n    <label>${e(name)}</label>\n    <texPath>${w.tex}</texPath>\n    <tattooType>${face ? 'Face' : 'Body'}</tattooType>${BPART.north(kit, st.res, st.opt) ? '' : '\n    <visibleNorth>false</visibleNorth>'}\n    <category>Tribal</category>\n    <styleTags>\n      <li>Tattoo${face ? 'Face' : 'Body'}Tribal</li>\n    </styleTags>\n  </TattooDef>`], { [dn + '.label']: name }, dn); return dn;
  },
  is: (kit) => kit?.hangs === 'Body' || kit?.hangs === 'Head',
  NAME: { wings: ['wings', 'alas'], tailP: ['tail', 'cola'], spine: ['back', 'espalda'], low: ['lower body', 'cuerpo de abajo'], arms: ['extra arms', 'brazos extra'], chest: ['chest', 'pecho'], ears: ['ears', 'orejas'], horns: ['horns', 'cuernos'], ant: ['antennae', 'antenas'], face: ['face', 'cara'], crest: ['crest', 'cresta'], halo: ['halo', 'aureola'], skin: ['marks on the skin', 'marcas en la piel'] },
  // genes of the same kind cannot go together, as in the game
  ONLY: { wings: 'Wings', tailP: 'Tail', low: 'LowerBody', ears: 'Ears', horns: 'Headbone', ant: 'Antennae', face: 'Jaw', arms: 'ExtraArms' },
  first: (kit, res) => kit.places.find(p => res?.[p.id] && res[p.id].k !== 'none')?.id || kit.places[0].id,
  takes: (kit, res, opt) => !(opt.tint || kit.tint) ? '' : opt.takes || (['tailP', 'ears'].includes(BPART.first(kit, res)) ? 'Hair' : 'Skin'),
  /** What the node must say: [[field, value or null to take it out]]. */
  fields(kit, res, opt, w) {
    const head = kit.hangs === 'Head', behind = kit.behind(res), r = (x) => String(Math.round(x * 1000) / 1000), own = SPR.owns(kit, opt), size = r(1.5 / kit.zoom);
    return [...(head ? [['nodeClass', 'PawnRenderNode_AttachmentHead'], ['workerClass', 'PawnRenderNodeWorker_FlipWhenCrawling'], ['drawSize', r(1 / kit.zoom)], ['overrideMeshSize', null]] : [['nodeClass', null], ['workerClass', 'PawnRenderNodeWorker_AttachmentBody'], ['overrideMeshSize', `(${size}, ${size})`], ['drawSize', null]]),
      ['texPath', w.tex], ['colorType', BPART.takes(kit, res, opt) || null], ['color', null], ['useSkinShader', null], ['shaderTypeDef', own ? 'CutoutComplex' : null], ['parentTagDef', kit.hangs], ['rotDrawMode', 'Fresh, Rotting'], ['drawData', null],
      ['drawData/defaultData/layer', head ? (behind ? '48' : '80') : behind ? '-2' : '45'], ...(!head && behind ? [['drawData/dataNorth/layer', '90']] : head && behind ? [['drawData/dataNorth/layer', '80']] : [])];
  },
  ops(kit, res, opt, w, base, isNew) { return BPART.fields(kit, res, opt, w).filter(([f, v]) => v !== null || (!isNew && BodyNodes.at(`${base}/${f}`))).map(([f, v]) => v === null ? { op: 'remove', path: `${base}/${f}` } : { op: 'set', path: `${base}/${f}`, value: v }); },
  /** The picture of a drawing that is already on a card is made (or opened) here. */
  async open(n, i, kind, fresh) {
    const def = Builder.node.defName, base = BodyNodes.picBase(n, i), at = `${BodyNodes.listPath(kind)}/li[${i}]`, target = { def, kind: 'bodynode', at, label: Builder.desc.label || def, base }; let saved = null;
    if (!fresh && n.texPath) try { const f = SPR.shapeFile(n.texPath); if (await api.exists(f)) { const o = JSON.parse(await api.read(f)); if (BPART.is(KIT.get(o.kit))) { saved = o; target.base = o.base || n.texPath; } } } catch (e) { }
    if (saved) return MAKER.open('spr_' + saved.kit, { state: SPR.stateOf(saved), target });
    const id = n.parent === 'Head' ? 'headpart' : 'bodypart', r = MAKER.recipes.find(x => x.id === 'spr_' + id), st = MAKER.blank(r), label = target.label, kit = r.kit, said = kit.places.map(pl => [pl, SPR.saidKind(pl, label)]).filter(q => q[1]);
    const word = kit.places.find(pl => BPART.NAME[pl.id].some(w => new RegExp(`\\b${w.replace(/s$/, '')}s?\\b`, 'i').test(label))); if (word) st.opt.part = word.id; else if (said[0]) st.opt.part = said[0][0].id;
    st.theme = SPR.themeOf(label); MAKER.roll(r, st); return MAKER.open(r.id, { state: st, target });
  },
  /** From the menu [add a drawing]: a new drawing with a picture of its own from the start. */
  async add(kind, id) { const kit = KIT.get(id), have = BodyNodes.nodes(kind).length, def = Builder.node.defName, n = { parent: kit.hangs }; const r = MAKER.recipes.find(x => x.id === 'spr_' + id), st = MAKER.blank(r); st.theme = SPR.themeOf(Builder.desc.label || def); MAKER.roll(r, st); return MAKER.open(r.id, { state: st, target: { def, kind: 'bodynode', list: BodyNodes.listPath(kind), n: have, label: Builder.desc.label || def, base: BodyNodes.picBase(n, have) } }); },
  /** Called by SPR.put: the card learns about its picture. */
  async put(kit, T, w, opt) {
    let base = T.at; const ops = []; if (!base) { ops.push({ op: 'addItem', path: T.list, value: '' }); base = `${T.list}/li[last]`; } ops.push(...BPART.ops(kit, w.res, opt, w, base, !T.at)); if (!T.at) BodyNodes.sel = T.n;
    await Builder.edit(ops); PreviewWS.imgs.clear();
  },
  // the cards of the project that can draw on the body
  hosts() { return (Overview.nodes || []).filter(n => n.file && ['GeneDef', 'HediffDef', 'TraitDef'].includes(n.kind)); },
  /** Made without a card: where should it go? */
  async where(kit, st, w) {
    const T = PX.tx, box = el('div'), skin = !!kit.onSkin, pl = skin ? 'skin' : BPART.first(kit, st.res), hosts = BPART.hosts(), name = el('input'); name.type = 'text'; name.dataset.key = 'bpart#name'; name.value = st.name || Builder.tx(BPART.NAME[pl]); name.style.width = '220px';
    const s = PX.sel([...(skin ? [['tattoo', '🖋 ' + T('a new tattoo (people get it at the styling table; needs Ideology)', 'un tatuaje nuevo (la gente se lo hace en la mesa de estilo; necesita Ideology)')]] : []), ['gene', '🧬 ' + T('a new gene', 'un gen nuevo')], ...hosts.map(n => [n.defName, `${n.label || n.defName} (${KindNames.tx(n.kind)})`]), ['', '🖼 ' + T('nothing yet: only the pictures', 'nada todavía: solo las imágenes')]], skin ? 'tattoo' : 'gene', 'bpart#where', (v) => { row.style.display = v === 'gene' || v === 'tattoo' ? '' : 'none'; });
    const row = el('div', 'bnrow'); row.append(el('span', 'bnlab', T('Its name', 'Su nombre')), name); const r1 = el('div', 'bnrow'); r1.append(el('span', 'bnlab', T('Who grows it', 'Quién lo tiene')), s);
    box.append(el('p', 'small', T('The pictures are saved. A gene, a hediff (an illness, an implant), a trait or a piece of clothing can put them on a person.', 'Las imágenes ya están guardadas. Un gen, un hediff (una enfermedad, un implante), un rasgo o una prenda puede ponérselas a una persona.')), r1, row);
    const v = await Builder.modal('🦋 ' + T('Put it on people', 'Ponérselo a la gente'), box, [[T('Do it', 'Hacerlo'), () => ({ to: s.value, name: name.value.trim() || Builder.tx(BPART.NAME[pl]) }), 'primary'], [T('Only the pictures', 'Solo las imágenes'), null]]); if (!v || !v.to) return null;
    if (v.to === 'tattoo') { const d = await BPART.tattoo(kit, st, w, v.name); return d; }
    if (v.to === 'gene') return BPART.gene(kit, st, w, v.name, pl);
    await Builder.select(v.to); const kind = Builder.kind, list = BodyNodes.listPath(kind); if (!list) return null; await (skin ? BPART.putSkin : BPART.put)(kit, { list, n: BodyNodes.nodes(kind).length }, w, st.opt); WS.show('overview'); return v.to;
  },
  async gene(kit, st, w, name, pl) {
    const dn = WRK.names(await Builder.prefix())(Builder.camel(name)), icon = `UI/Icons/Genes/${dn}`, all = kit.onSkin ? BPART.skinFields(kit, w.tex, '{NS}') : BPART.fields(kit, st.res, st.opt, w), rows = all.filter(x => x[1] !== null && !x[0].startsWith('drawData')), D = all.filter(x => x[0].startsWith('drawData/')), pad = '          ', e = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    await api.writeBase64(`${S.project}\\Textures\\${icon.replace(/\//g, '\\')}.png`, BPART.icon(kit, st, 128));
    const xml = `  <GeneDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>${dn}</defName>
    <label>${e(name)}</label>
    <description>Carriers of this gene have ${e(name)}.</description>
    <iconPath>${icon}</iconPath>
    <displayCategory>Cosmetic</displayCategory>${BPART.ONLY[pl] ? `\n    <exclusionTags>\n      <li>${BPART.ONLY[pl]}</li>\n    </exclusionTags>` : ''}
    <biostatCpx>1</biostatCpx>
    <renderNodeProperties>
      <li>
${rows.map(([f, v]) => `        <${f}>${v}</${f}>`).join('\n')}
        <drawData>
${D.map(([f, v]) => { const s = f.split('/')[1]; return `${pad}<${s}>\n${pad}  <layer>${v}</layer>\n${pad}</${s}>`; }).join('\n')}
        </drawData>
      </li>
    </renderNodeProperties>
  </GeneDef>`;
    await WRK.write('Genes', [xml], { [dn + '.label']: name, [dn + '.description']: `Quien lleva este gen tiene ${name}.` }, dn); PreviewWS.imgs.clear(); BodyNodes.sel = 0; WS.show('overview'); await Builder.select(dn); return dn;
  },
  // the icon: the part alone, as big as fits, from the side that shows it best
  icon(kit, st, size) { if (kit.onSkin) { const l = SPR.pics(kit, st.res, st.opt), c = SPR.canvas(size), all = l.map(p => { const im = SH.render(p.doc, p.view, 64, { ss: 1 }); let n = 0; for (let i = 3; i < im.data.length; i += 4) if (im.data[i] > 60) n++; return n; }), p = l[all.indexOf(Math.max(...all))]; const d = Object.assign({}, p.doc, { zoom: kit.id === 'tattoo' ? 1.6 : 2.3, oy: kit.id === 'tattoo' ? 0.1 : 0.03 }); d.fy = d.by = d.oy; return SPR.png(d, p.view, size); }
    const l = SPR.pics(kit, st.res, st.opt), v = ['tailP', 'low', 'spine'].includes(BPART.first(kit, st.res)) ? 'side' : 'front', p = l.find(q => q.view === v), d = Object.assign({}, p.doc, { parts: p.doc.parts.filter(x => !x.ghost), views: [v], line: 1 }); SH.fit(d, 0.92, 0.92); return SPR.png(d, v, size); },
};
