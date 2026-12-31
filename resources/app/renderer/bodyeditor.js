// BODY EDITOR: a creature's body is a TREE (BodyDef: corePart, each part lists the parts attached to it). The panel of a
// BodyDef shows that tree (drag a part onto another to attach it there), a picture of where hits land (height bands top /
// middle / bottom, outside or inside, each part as wide as its share of hits), and the selected part's settings.
// Hediffs on parts: "born with it" (a Studio Events rule on the creatures that use this body: when they appear, the hediff
// goes on that exact part) and "given later" (an added part: a surgery, and optionally a gene that gives it).
// "＋ Add" -> Creatures: a blank body, a copy of any of the game's (and the mods') bodies, a new kind of body part.
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'bodyCopy', cat: 'creatures', icon: '🦴', copyOf: 'BodyDef', t: ['Body (a copy of any body of the game or mods)', 'Cuerpo (copia de cualquier cuerpo del juego o mods)'],
    d: ['Starts from a body you pick (human, quadruped, bird, insect, snake, mechanoid...) to change its parts.', 'Empieza desde un cuerpo que elijas (humano, cuadrúpedo, ave, insecto, serpiente, mecanoide...) para cambiar sus partes.'],
    label: ['my body', 'mi cuerpo'], file: 'Bodies', xml: [''] },
  { id: 'bodyBlank', cat: 'creatures', icon: '🫥', t: ['Body (blank: only a core part)', 'Cuerpo (vacío: solo una parte central)'],
    d: ['A body with only its core part: add every part yourself.', 'Un cuerpo con solo su parte central: añade tú cada parte.'],
    label: ['blank body', 'cuerpo vacío'], file: 'Bodies', xml: [`  <BodyDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <corePart>
      <def>Torso</def>
      <height>Middle</height>
      <depth>Outside</depth>
      <!-- the game needs at least one part that can get frostbite -->
      <parts>
        <li>
          <def>Ear</def>
          <coverage>0.02</coverage>
          <height>Top</height>
          <depth>Outside</depth>
        </li>
      </parts>
    </corePart>
  </BodyDef>`] },
  { id: 'bodyPartKind', cat: 'creatures', icon: '🦵', t: ['Kind of body part (a new part)', 'Tipo de parte del cuerpo (una parte nueva)'],
    d: ['A new kind of part (a wing, a horn, a gill...): its hit points, what it does (tags), bleeding, skin.', 'Un tipo de parte nuevo (un ala, un cuerno, una branquia...): sus puntos de vida, qué hace (etiquetas), sangrado, piel.'],
    label: ['wing', 'ala'], file: 'BodyParts', xml: [`  <BodyPartDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <hitPoints>20</hitPoints>
    <bleedRate>1</bleedRate>
    <skinCovered>true</skinCovered>
    <permanentInjuryChanceFactor>1</permanentInjuryChanceFactor>
  </BodyPartDef>`] },
);

const BodyEditor = {
  sel: 'corePart',
  HEIGHTS: ['Top', 'Middle', 'Bottom'],

  // "＋ Add" -> Body (a copy): pick one of the game's / mods' bodies first; its XML becomes the template.
  async pickSource(tp) {
    let defName = tp.copyDef;
    if (!defName) {
      const list = await api.brain('defsOfType', { type: tp.copyOf, xml: false }).catch(() => []);
      const body = tp.copyOf === 'BodyDef';
      const items = list.map(b => ({ defName: b.defName, label: (b.label || b.defName) + (body ? ` (${b.parts})` : ''), from: { source: b.official ? 'game' : 'mod', mod: b.mod } }));
      if (!items.length) { $('stLibrary').textContent = t('bd.noneOfType', { type: tp.copyOf }); return null; }
      const it = await Builder.pick(body ? t('bd.pickBody') : t('bd.pickAny', { type: tp.copyOf }), items);
      if (!it || it.create) return null;
      defName = it.defName;
    }
    const one = (await api.brain('defsOfType', { type: tp.copyOf, xml: true, only: defName }))[0];
    if (!one?.xml) return null;
    // the copy: its own defName and label; the original's Name="…" (a parent name) is dropped so the two never clash
    let x = one.xml.replace(/<defName>[^<]*<\/defName>/, '<defName>{P}_{N}</defName>');
    x = /<label>[^<]*<\/label>/.test(x) ? x.replace(/<label>[^<]*<\/label>/, '<label>{L}</label>') : x.replace('<defName>{P}_{N}</defName>', '<defName>{P}_{N}</defName>\n    <label>{L}</label>');
    x = x.replace(/^(<[\w.]+)([^>]*?)\sName="[^"]*"/, '$1$2');
    if (tp.clean) x = tp.clean(x);
    return '  ' + x;
  },

  // ---- the tree from the def's XML ----
  tree() {
    const def = BodyNodes.defElement();
    const core = def && [...def.children].find(c => c.tagName === 'corePart');
    if (!core) return null;
    const kid = (e, n) => [...e.children].find(c => c.tagName === n);
    const build = (e, path, parentHeight, parentAbs) => {
      const g = (n) => kid(e, n)?.textContent.trim();
      const cov = g('coverage') != null ? +g('coverage') : 1;
      const node = { path, def: g('def') || '?', label: g('customLabel') || '', coverage: cov, height: g('height') || '', depth: g('depth') || '', anchor: g('woundAnchorTag') || '',
        groups: [...(kid(e, 'groups')?.children || [])].map(x => x.textContent.trim()), children: [] };
      node.heightNow = node.height && node.height !== 'Undefined' ? node.height : parentHeight || 'Middle';
      node.abs = path === 'corePart' ? 1 : parentAbs * cov;
      const lis = [...(kid(e, 'parts')?.children || [])].filter(c => c.tagName === 'li');
      lis.forEach((li, i) => node.children.push(build(li, `${path}/parts/li[${i}]`, node.heightNow, node.abs)));
      node.own = Math.max(0, node.abs - node.children.reduce((s, c) => s + c.abs, 0));
      return node;
    };
    return build(core, 'corePart', 'Middle', 1);
  },
  all(n, out = []) { out.push(n); for (const c of n.children) BodyEditor.all(c, out); return out; },
  find(n, path) { return BodyEditor.all(n).find(x => x.path === path); },
  name(n) { return n.label || n.def; },

  render(card, d) {
    const root = BodyEditor.tree();
    if (!root) { card.appendChild(el('div', 'small bad', t('bd.noCore'))); return; }
    if (!BodyEditor.find(root, BodyEditor.sel)) BodyEditor.sel = 'corePart';
    const all = BodyEditor.all(root);
    card.appendChild(el('div', 'small dim', t('bd.count', { n: all.length })));
    card.appendChild(BodyEditor.picture(root));
    card.appendChild(BodyEditor.treeList(root));
    const sel = BodyEditor.find(root, BodyEditor.sel);
    if (sel) card.appendChild(BodyEditor.editor(sel, d));
    card.appendChild(el('div', 'small dim', t('bd.help')));
  },

  // where hits land: a band per height, each part as wide as its own share of hits (inside parts dashed)
  picture(root) {
    const box = el('div', 'bdpic');
    const parts = BodyEditor.all(root);
    for (const h of BodyEditor.HEIGHTS) {
      const band = el('div', 'bdband'); band.dataset.height = h;
      band.appendChild(el('div', 'bdbandname small', t('bd.h.' + h)));
      const row = el('div', 'bdbandrow');
      const inBand = parts.filter(p => p.heightNow === h && p.own > 0.0005).sort((a, b) => (a.depth === 'Inside') - (b.depth === 'Inside') || b.own - a.own);
      const total = inBand.reduce((s, p) => s + p.own, 0) || 1;
      for (const p of inBand) {
        const c = el('div', 'bdchip' + (p.depth === 'Inside' ? ' inside' : '') + (p.path === BodyEditor.sel ? ' sel' : ''));
        c.style.flexGrow = String(Math.max(0.02, p.own / total));
        c.title = `${BodyEditor.name(p)} · ${(p.own * 100).toFixed(1)}% · ${t('bd.d.' + (p.depth || 'Outside'))}`;
        c.textContent = BodyEditor.name(p);
        c.dataset.path = p.path;
        c.onclick = () => { BodyEditor.sel = p.path; Builder.render(); };
        row.appendChild(c);
      }
      band.appendChild(row);
      box.appendChild(band);
    }
    return box;
  },

  treeList(root) {
    const box = el('div', 'bdtree');
    const draw = (n, depth) => {
      const r = el('div', 'bdrow' + (n.path === BodyEditor.sel ? ' sel' : ''));
      r.style.paddingLeft = (4 + depth * 14) + 'px';
      r.dataset.path = n.path;
      r.draggable = n.path !== 'corePart';
      r.append(el('span', 'bdname', BodyEditor.name(n)), el('span', 'small dim', ` · ${n.def}${n.label ? '' : ''} · ${(n.own * 100).toFixed(1)}%`));
      r.onclick = () => { BodyEditor.sel = n.path; Builder.render(); };
      r.ondragstart = (e) => { e.dataTransfer.setData('text/plain', n.path); };
      r.ondragover = (e) => { e.preventDefault(); r.classList.add('drop'); };
      r.ondragleave = () => r.classList.remove('drop');
      r.ondrop = (e) => { e.preventDefault(); r.classList.remove('drop'); BodyEditor.move(e.dataTransfer.getData('text/plain'), n.path); };
      box.appendChild(r);
      for (const c of n.children) draw(c, depth + 1);
    };
    draw(root, 0);
    return box;
  },

  // ---- changing the tree ----
  // Attach the part at `from` (with everything attached to it) to the part at `to`.
  async move(from, to) {
    if (!from || !to || from === to || to.startsWith(from + '/')) { $('stLibrary').textContent = t('bd.cantMove'); return null; }
    const xml = BodyEditor.innerXml(from);
    if (xml == null) return null;
    // append under the new parent first (the old path stays the same: new items go at the end), then remove the old one
    await Builder.edit([{ op: 'addItem', path: `${to}/parts`, value: '' }, { op: 'raw', path: `${to}/parts/li[last]`, value: xml }, { op: 'remove', path: from }]);
    BodyEditor.sel = to;
    return Builder.render();
  },
  // the inner XML of a part (as it is in the file), for moving or duplicating it
  innerXml(path) {
    const def = BodyNodes.defElement();
    let cur = def;
    for (const part of path.split('/')) {
      const m = /^(\w+)\[(\d+)\]$/.exec(part);
      cur = [...(cur?.children || [])].filter(c => c.tagName === (m ? m[1] : part))[m ? +m[2] : 0];
    }
    if (!cur) return null;
    return [...cur.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('').replace(/ xmlns="[^"]*"/g, '');
  },
  async addChild(path) {
    const def = await Builder.pick(t('bd.pickPart'), (await api.brain('defOptions', { type: 'BodyPartDef', query: '', limit: 400 }).catch(() => [])).map(x => ({ defName: x.defName, label: x.label || x.defName, from: { source: x.project ? 'project' : 'game', mod: x.mod } })), { create: { label: t('bd.newPartKind') } });
    if (!def) return null;
    let partDef = def.defName;
    if (def.create) { const keep = Builder.sel; partDef = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'bodyPartKind'), Builder.tx(window.BUILD_TEMPLATES.find(x => x.id === 'bodyPartKind').label), ''); await Builder.select(keep); }
    const parent = BodyEditor.find(BodyEditor.tree(), path);
    await Builder.edit([{ op: 'addItem', path: `${path}/parts`, value: '' }, { op: 'set', path: `${path}/parts/li[last]/def`, value: partDef },
      { op: 'set', path: `${path}/parts/li[last]/coverage`, value: '0.1' }, { op: 'set', path: `${path}/parts/li[last]/height`, value: parent?.heightNow || 'Middle' }, { op: 'set', path: `${path}/parts/li[last]/depth`, value: 'Outside' }]);
    const n = BodyEditor.find(BodyEditor.tree(), path);
    if (n) BodyEditor.sel = n.children[n.children.length - 1].path;
    return Builder.render();
  },
  // a mirrored copy next to it (left / right)
  async duplicate(path) {
    if (path === 'corePart') return null;
    const xml = BodyEditor.innerXml(path);
    const parent = path.replace(/\/parts\/li\[\d+\]$/, '');
    const n = BodyEditor.find(BodyEditor.tree(), path);
    const base = n.label || n.def.toLowerCase();
    const mirrored = /left/i.test(base) ? base.replace(/left/i, 'right') : /right/i.test(base) ? base.replace(/right/i, 'left') : 'right ' + base;
    let copy = /<customLabel>/.test(xml) ? xml.replace(/<customLabel>[^<]*<\/customLabel>/, `<customLabel>${Builder.xmlEsc(mirrored)}</customLabel>`) : xml.replace(/(<def>[^<]*<\/def>)/, `$1<customLabel>${Builder.xmlEsc(mirrored)}</customLabel>`);
    const ops = [{ op: 'addItem', path: `${parent}/parts`, value: '' }, { op: 'raw', path: `${parent}/parts/li[last]`, value: copy }];
    if (!n.label) ops.push({ op: 'set', path: `${path}/customLabel`, value: /right/.test(mirrored) ? 'left ' + base : base });
    await Builder.edit(ops);
    return Builder.render();
  },

  // ---- the selected part ----
  editor(n, d) {
    const box = el('div', 'bdedit');
    box.appendChild(el('h4', '', BodyEditor.name(n) + ' · ' + (n.own * 100).toFixed(1) + '% ' + t('bd.ofHits')));
    const set = (f, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path: `${n.path}/${f}` } : { op: 'set', path: `${n.path}/${f}`, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); box.appendChild(r); return r; };
    const pd = StudioEventsUI.defInput('BodyPartDef', n.def, (v) => set('def', v)); pd.dataset.key = 'bd#def';
    const r1 = row(t('bd.kind'), pd);
    const editKind = el('button', 'mini', t('bd.editKind'));
    editKind.onclick = async () => {
      const own = (Overview.nodes || []).find(m => m.defName === n.def);
      if (own) return Builder.select(n.def);
      const keep = Builder.sel;
      const made = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'bodyPartKind'), n.def.toLowerCase() + ' (mine)', '');
      await Builder.select(keep);
      await set('def', made);
      return Builder.select(made);
    };
    r1.appendChild(editKind);
    const lab = el('input'); lab.type = 'text'; lab.value = n.label; lab.placeholder = n.def; lab.dataset.key = 'bd#label'; lab.onchange = () => set('customLabel', lab.value.trim());
    row(t('bd.label'), lab);
    const cov = el('input'); cov.type = 'number'; cov.step = '0.01'; cov.min = '0'; cov.max = '1'; cov.value = n.coverage; cov.dataset.key = 'bd#coverage'; cov.style.width = '70px';
    cov.onchange = () => set('coverage', cov.value === '1' ? '' : cov.value);
    row(t('bd.coverage'), cov);
    const sel = (opts, cur, key, f) => { const s = el('select'); s.dataset.key = key; for (const o of opts) s.appendChild(opt(o, t('bd.' + f[0] + '.' + o))); s.value = cur || opts[0]; s.onchange = () => set(f, s.value); return s; };
    row(t('bd.height'), sel(['Undefined', 'Top', 'Middle', 'Bottom'], n.height || 'Undefined', 'bd#height', 'height'));
    row(t('bd.depth'), sel(['Undefined', 'Outside', 'Inside'], n.depth || 'Undefined', 'bd#depth', 'depth'));
    // groups (what apparel covers, which attacks use it)
    const gbox = el('div', 'bchips');
    for (const g of n.groups) {
      const ch = el('span', 'bchip on', g + ' ');
      const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.edit([{ op: 'removeItem', path: `${n.path}/groups`, value: g }]);
      ch.appendChild(x); gbox.appendChild(ch);
    }
    const gi = StudioEventsUI.defInput('BodyPartGroupDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: `${n.path}/groups`, value: v }]));
    gi.dataset.key = 'bd#group';
    gbox.appendChild(gi);
    row(t('bd.groups'), gbox);
    // buttons
    const acts = el('div', 'bbtns');
    const add = el('button', 'mini', t('bd.addChild')); add.dataset.key = 'bd#addChild'; add.onclick = () => BodyEditor.addChild(n.path);
    acts.appendChild(add);
    if (n.path !== 'corePart') {
      const dup = el('button', 'mini', t('bd.mirror')); dup.dataset.key = 'bd#mirror'; dup.onclick = () => BodyEditor.duplicate(n.path);
      const rm = el('button', 'mini fdel', t('bd.remove')); rm.onclick = () => { BodyEditor.sel = 'corePart'; Builder.edit([{ op: 'remove', path: n.path }]); };
      acts.append(dup, rm);
    }
    box.appendChild(acts);
    // hediffs on this part
    box.appendChild(el('div', 'stsub', t('bd.hediffs')));
    const born = el('button', 'mini', t('bd.bornWith')); born.dataset.key = 'bd#bornWith'; born.onclick = () => BodyEditor.bornWith(n);
    const later = el('button', 'mini', t('bd.addedPart')); later.dataset.key = 'bd#addedPart'; later.onclick = () => BodyEditor.addedPart(n);
    const hb = el('div', 'bbtns'); hb.append(born, later); box.appendChild(hb);
    box.appendChild(el('div', 'small dim', t('bd.hediffHelp')));
    return box;
  },

  // the creatures (race ThingDefs) of the project that use this body
  racesUsing() {
    const me = Builder.node.defName;
    return (Overview.nodes || []).filter(m => m.kind === 'ThingDef' && (m.refs || []).includes(me));
  },
  async withRace(race, fn) { const keep = Builder.sel; await Builder.select(race.defName); try { return await fn(); } finally { await Builder.select(keep); } },
  // born with it: for every creature using this body, when it appears (once) the hediff goes on this exact part
  async bornWith(n) {
    const races = BodyEditor.racesUsing();
    if (!races.length) { $('stLibrary').textContent = t('bd.noRace'); return null; }
    const hediff = await Builder.pickDef('hediff', 'hediff');
    if (!hediff) return null;
    const ns = await StudioEventsUI.namespace();
    for (const race of races) await BodyEditor.withRace(race, async () => {
      await StudioEventsUI.addRule(Builder.kind, Builder.desc, 'Spawned');
      const host = StudioEventsUI.hostOf(Builder.kind);
      const k = StudioEventsUI.rulesOf(host.el).length - 1;
      const rp = `${host.path}/rules/li[${k}]`;
      const ops = [{ op: 'set', path: `${rp}/maxTimes`, value: '1' }, { op: 'addItem', path: `${rp}/actions`, cls: `${ns}.Action_GiveHediff` },
        { op: 'set', path: `${rp}/actions/li[last]/hediff`, value: hediff }, { op: 'set', path: `${rp}/actions/li[last]/part`, value: n.def }];
      if (n.label) ops.push({ op: 'set', path: `${rp}/actions/li[last]/partLabel`, value: n.label });
      await Builder.edit(ops);
    });
    $('stLibrary').textContent = t('bd.bornDone', { h: hediff, n: races.length });
    await StudioEventsUI.build();
    return hediff;
  },
  // given later: an added part (hediff + item + surgery on this part), and optionally a gene that gives it
  async addedPart(n) {
    const keep = Builder.sel;
    const tp = window.BUILD_TEMPLATES.find(x => x.id === 'implant');
    const item = await Builder.create(tp, (n.label || n.def.toLowerCase()) + ' (added)', '', (x) => x.replace(/<li>Shoulder<\/li>/, `<li>${n.def}</li>`));
    const hediff = item.replace(/Item$/, '');
    await Builder.select(keep);
    const gene = await Builder.modal(t('bd.geneTitle'), el('div', 'small', t('bd.geneAsk')), [[t('bd.geneYes'), 'yes', 'primary'], [t('bd.geneNo'), null]]);
    if (gene === 'yes') {
      const g = await Builder.pickDef('gene', 'gene');
      if (g) {
        const ns = await StudioEventsUI.namespace();
        await Builder.select(g);
        await StudioEventsUI.addRule('gene', Builder.desc, 'Added');
        const host = StudioEventsUI.hostOf('gene');
        const k = StudioEventsUI.rulesOf(host.el).length - 1;
        const rp = `${host.path}/rules/li[${k}]`;
        const ops = [{ op: 'addItem', path: `${rp}/actions`, cls: `${ns}.Action_GiveHediff` }, { op: 'set', path: `${rp}/actions/li[last]/hediff`, value: hediff }, { op: 'set', path: `${rp}/actions/li[last]/part`, value: n.def }];
        if (n.label) ops.push({ op: 'set', path: `${rp}/actions/li[last]/partLabel`, value: n.label });
        await Builder.edit(ops);
        await StudioEventsUI.build();
        await Builder.select(keep);
      }
    }
    $('stLibrary').textContent = t('bd.addedDone', { h: hediff });
    return hediff;
  },
};
