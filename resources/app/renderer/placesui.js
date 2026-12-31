// PROCEDURAL PLACES: ruins, camps, outposts, bunkers - the game's own way (Odyssey's ancient ruins, complexes): you make
// the ROOM TYPES by hand (floors, furniture groups = prefabs, scattered things, filth, minimum size…) and the game places,
// sizes and joins them with corridors and doors on every map (StructureLayoutDef + LayoutRoomDef + PrefabDef, placed by
// GenStep_AncientRuins). Where it appears: on new colony maps, as a scenario's start map ("soldiers find a camp overrun
// by insects"), or on a quest site. Furniture groups can be painted in a Studio layout and exported as a prefab.
'use strict';

window.BUILD_CATS.push({ id: 'places', icon: '🏚', t: ['Procedural places (ruins, camps, outposts)', 'Lugares procedurales (ruinas, campamentos, puestos)'] });

window.BUILD_TEMPLATES.push({
  id: 'procPlace', cat: 'places', icon: '🏚', t: ['Procedural place: hand-made rooms the game places and joins', 'Lugar procedural: habitaciones hechas a mano que el juego coloca y une'],
  d: ['A camp of rooms: barracks with beds, a storage room with shelves, a kitchen, empty rooms and corridors. Each map gets a different arrangement. Choose where it appears in its card.', 'Un campamento de habitaciones: barracones con camas, un almacén con estanterías, una cocina, cuartos vacíos y pasillos. Cada mapa tiene una distribución distinta. Elige dónde aparece en su tarjeta.'],
  label: ['amber camp', 'campamento ámbar'], file: 'Places', xml: [`  <StructureLayoutDef>
    <defName>{P}_{N}</defName>
    <workerClass>LayoutWorker_AncientRuins</workerClass>
    <roomDefs>
      <{P}_{N}Barracks>2</{P}_{N}Barracks>
      <{P}_{N}Storage>2</{P}_{N}Storage>
      <{P}_{N}Kitchen>1</{P}_{N}Kitchen>
      <{P}_{N}Empty>1</{P}_{N}Empty>
    </roomDefs>
    <corridorDef>{P}_{N}Corridor</corridorDef>
    <wallDef>Wall</wallDef>
    <wallStuffDef>BlocksGranite</wallStuffDef>
    <doorDef>Door</doorDef>
    <doorStuffDef>WoodLog</doorStuffDef>
    <minRoomWidth>6</minRoomWidth>
    <minRoomHeight>6</minRoomHeight>
    <junkScaterrers>
      <Filth_Dirt>
        <groupsPerHundredCells>1~3</groupsPerHundredCells>
        <itemsPerGroup>2~4</itemsPerGroup>
        <groupDistRange>2~4</groupDistRange>
      </Filth_Dirt>
    </junkScaterrers>
  </StructureLayoutDef>`, `  <LayoutRoomDef>
    <defName>{P}_{N}Barracks</defName>
    <floorTypes>
      <li>WoodPlankFloor</li>
    </floorTypes>
    <prefabs>
      <{P}_{N}Beds>
        <countPerHundredCells>6</countPerHundredCells>
        <minMaxRange>1~3</minMaxRange>
      </{P}_{N}Beds>
    </prefabs>
  </LayoutRoomDef>`, `  <LayoutRoomDef>
    <defName>{P}_{N}Storage</defName>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioLoot">
        <value>600~1200</value>
        <count>3~6</count>
        <categories>
          <li>Medicine</li>
          <li>Manufactured</li>
        </categories>
      </li>
    </modExtensions>
    <floorTypes>
      <li>Concrete</li>
    </floorTypes>
    <prefabs>
      <Shelves_Rows>
        <countPerHundredCells>4</countPerHundredCells>
        <minMaxRange>1~2</minMaxRange>
      </Shelves_Rows>
    </prefabs>
    <scatter>
      <Steel>
        <groupsPerHundredCells>1~2</groupsPerHundredCells>
        <itemsPerGroup>1~2</itemsPerGroup>
        <groupDistRange>2~4</groupDistRange>
      </Steel>
    </scatter>
  </LayoutRoomDef>`, `  <LayoutRoomDef>
    <defName>{P}_{N}Kitchen</defName>
    <floorTypes>
      <li>TileSandstone</li>
    </floorTypes>
    <prefabs>
      <{P}_{N}Stove>
        <countPerHundredCells>3</countPerHundredCells>
        <minMaxRange>1~1</minMaxRange>
      </{P}_{N}Stove>
    </prefabs>
  </LayoutRoomDef>`, `  <LayoutRoomDef>
    <defName>{P}_{N}Empty</defName>
    <spawnJunk>false</spawnJunk>
  </LayoutRoomDef>`, `  <LayoutRoomDef>
    <defName>{P}_{N}Corridor</defName>
    <floorTypes>
      <li>PackedDirt</li>
    </floorTypes>
  </LayoutRoomDef>`, `  <PrefabDef>
    <defName>{P}_{N}Beds</defName>
    <size>(3,2)</size>
    <things>
      <Bed>
        <positions>
          <li>(0, 0, 0)</li>
          <li>(2, 0, 0)</li>
        </positions>
        <stuff>WoodLog</stuff>
      </Bed>
    </things>
  </PrefabDef>`, `  <PrefabDef>
    <defName>{P}_{N}Stove</defName>
    <size>(3,1)</size>
    <things>
      <FueledStove>
        <position>(1, 0, 0)</position>
      </FueledStove>
    </things>
  </PrefabDef>`, `  <GenStepDef>
    <defName>{P}_{N}Gen</defName>
    <order>740</order>
    <genStep Class="{NS}.GenStep_StudioPlace">
      <layoutDef>{P}_{N}</layoutDef>
      <width>26~34</width>
      <height>26~34</height>
      <count>1~1</count>
      <owner>Nobody</owner>
      <outdoor>
        <li>
          <thing>Sandbags</thing>
          <way>Ring</way>
          <distance>2~3</distance>
          <gaps>0.15</gaps>
        </li>
        <li>
          <thing>Campfire</thing>
          <way>CampSpot</way>
          <count>1~1</count>
          <distance>4~7</distance>
        </li>
      </outdoor>
    </genStep>
  </GenStepDef>`],
}, {
  id: 'procRoom', cat: 'places', icon: '🚪', t: ['Room type (for a procedural place)', 'Tipo de habitación (para un lugar procedural)'],
  d: ['A room the game can place in a procedural place: its floor, furniture groups, scattered things.', 'Una habitación que el juego puede colocar en un lugar procedural: su suelo, grupos de muebles, cosas repartidas.'],
  label: ['amber workshop', 'taller ámbar'], file: 'Places', xml: [`  <LayoutRoomDef>
    <defName>{P}_{N}</defName>
    <floorTypes>
      <li>Concrete</li>
    </floorTypes>
  </LayoutRoomDef>`],
});

const PlacesUI = {
  el() { return BodyNodes.defElement(); },
  kid(x, n) { return x && [...x.children].find(c => c.tagName === n); },
  // a by-name list (roomDefs, prefabs, scatter) as [{ name, el }]
  named(list) { return [...(list?.children || [])].map(c => ({ name: c.tagName, el: c })); },
  sec(card, title) { card.appendChild(el('div', 'stsub', title)); },
  input(value, key, onCh, wdt, type) { const i = el('input'); i.type = type || 'text'; i.value = value ?? ''; i.style.width = wdt || '140px'; i.dataset.key = 'pl#' + key; i.onchange = () => onCh(i.value); return i; },
  row(card, label, ...w) { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); card.appendChild(r); return r; },

  // ---- the place (StructureLayoutDef)
  placeCard(card) {
    const e = PlacesUI.el(), K = PlacesUI.kid, me = Builder.node.defName;
    const set = (f) => (v) => Builder.edit([v === '' ? { op: 'remove', path: f } : { op: 'set', path: f, value: v }]);
    PlacesUI.sec(card, t('pl.rooms'));
    for (const r of PlacesUI.named(K(e, 'roomDefs'))) {
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: 'roomDefs/' + r.name }]);
      const open = el('button', 'mini', '→'); open.title = t('pl.open'); open.onclick = () => Builder.select(r.name);
      PlacesUI.row(card, r.name, el('span', 'small', t('pl.weight')), PlacesUI.input(r.el.textContent.trim(), 'w#' + r.name, (v) => Builder.edit([{ op: 'set', path: 'roomDefs/' + r.name, value: v }]), '60px', 'number'), open, del);
    }
    const add = el('select'); add.dataset.key = 'pl#addRoom';
    add.appendChild(opt('', '＋ ' + t('pl.addRoom')));
    add.appendChild(opt('*new', '✨ ' + t('pl.newRoom')));
    for (const n of (Overview.nodes || []).filter(n => n.kind === 'LayoutRoomDef')) add.appendChild(opt(n.defName, n.defName));
    add.onchange = async () => {
      let name = add.value;
      if (!name) return;
      if (name === '*new') {
        let k = 1; while ((Overview.nodes || []).some(n => n.defName === `${me}Room${k}`)) k++;
        name = `${me}Room${k}`;
        await Builder.addDefs('Places', [`  <LayoutRoomDef>\n    <defName>${name}</defName>\n    <floorTypes>\n      <li>Concrete</li>\n    </floorTypes>\n  </LayoutRoomDef>`]);
        await Builder.afterChange(me);
      }
      await Builder.edit([{ op: 'set', path: 'roomDefs/' + name, value: '1' }]);
    };
    card.appendChild(add);
    PlacesUI.sec(card, t('pl.build'));
    for (const [f, w] of [['wallDef', '120px'], ['wallStuffDef', '120px'], ['doorDef', '120px'], ['doorStuffDef', '120px'], ['corridorDef', '200px'], ['minRoomWidth', '60px'], ['minRoomHeight', '60px']])
      PlacesUI.row(card, t('pl.f.' + f), PlacesUI.input(K(e, f)?.textContent.trim(), f, set(f), w, /^min/.test(f) ? 'number' : 'text'));
    for (const f of ['shouldDamage', 'noRoof']) {
      const c = el('input'); c.type = 'checkbox'; c.checked = K(e, f)?.textContent.trim() === 'true'; c.dataset.key = 'pl#' + f;
      c.onchange = () => Builder.edit([c.checked ? { op: 'set', path: f, value: 'true' } : { op: 'remove', path: f }]);
      PlacesUI.row(card, t('pl.f.' + f), c);
    }
    // size, owner, defenders (its genstep), then where it appears
    const gen = (Overview.nodes || []).find(n => n.kind === 'GenStepDef' && n.defName === me + 'Gen')?.defName || me + 'Gen';
    PlacesUI.genCard(card, gen);
    PlacesUI.sec(card, t('pl.where'));
    const b1 = el('button', 'mini', t('pl.onColony')); b1.dataset.key = 'pl#onColony'; b1.onclick = () => PlacesUI.onColonyMaps(gen);
    const scen = el('select'); scen.dataset.key = 'pl#scenario'; scen.appendChild(opt('', t('pl.pickScenario')));
    for (const n of (Overview.nodes || []).filter(n => n.kind === 'ScenarioDef')) scen.appendChild(opt(n.defName, n.label || n.defName));
    scen.onchange = () => scen.value && PlacesUI.asScenarioStart(me, gen, scen.value);
    const site = PlacesUI.input('', 'site', (v) => v && PlacesUI.onSite(gen, v), '200px'); site.placeholder = t('pl.sitePh');
    PlacesUI.row(card, '', b1); PlacesUI.row(card, t('pl.asStart'), scen); PlacesUI.row(card, t('pl.onSite'), site);
    PlacesUI.baseRows(card, me, gen);
    card.appendChild(el('div', 'small dim', t('pl.help')));
  },
  // the genstep's settings: size, how many, near the centre, owner, defenders inside
  genCard(card, gen) {
    const node = (Overview.nodes || []).find(n => n.defName === gen);
    if (!node) return;
    PlacesUI.sec(card, t('pl.size'));
    const box = el('div'); card.appendChild(box);
    (async () => {
      const x = await api.read(node.file);
      const a = x.indexOf(`<defName>${gen}</defName>`), b = x.indexOf('</GenStepDef>', a);
      const doc = new DOMParser().parseFromString('<r>' + x.slice(x.lastIndexOf('<GenStepDef', a), b + 13) + '</r>', 'text/xml');
      const g = doc.querySelector('genStep');
      if (!g || !/GenStep_StudioPlace/.test(g.getAttribute('Class') || '')) { box.appendChild(el('div', 'small dim', t('pl.oldGen'))); return; }
      const val = (f) => [...g.children].find(c => c.tagName === f)?.textContent.trim();
      const ap = (ops) => FormView.applyToFile(node.file, gen, ops).then(() => Builder.afterChange(Builder.node.defName));
      const row = (label, ...w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); box.appendChild(r); };
      for (const [f, w, dv] of [['width', '70px', '26~34'], ['height', '70px', '26~34'], ['count', '60px', '1~1']]) row(t('pl.g.' + f), PlacesUI.input(val(f) || dv, 'g#' + f, (v) => ap([{ op: 'set', path: 'genStep/' + f, value: v }]), w));
      const nc = el('input'); nc.type = 'checkbox'; nc.checked = val('nearCenter') === 'true'; nc.dataset.key = 'pl#g#nearCenter'; nc.onchange = () => ap([nc.checked ? { op: 'set', path: 'genStep/nearCenter', value: 'true' } : { op: 'remove', path: 'genStep/nearCenter' }]);
      row(t('pl.g.nearCenter'), nc);
      const own = el('select'); own.dataset.key = 'pl#g#owner'; for (const o of ['Nobody', 'AncientsHostile', 'Insects', 'Faction', 'Player']) own.appendChild(opt(o, t('pl.o.' + o))); own.value = val('owner') || 'Nobody';
      own.onchange = () => ap([{ op: 'set', path: 'genStep/owner', value: own.value }]);
      row(t('pl.g.owner'), own, PlacesUI.input(val('faction'), 'g#faction', (v) => ap([v ? { op: 'set', path: 'genStep/faction', value: v } : { op: 'remove', path: 'genStep/faction' }]), '140px'));
      const ds = [...([...g.children].find(c => c.tagName === 'defenders')?.children || [])];
      ds.forEach((li, i) => { const v = (f) => [...li.children].find(c => c.tagName === f)?.textContent.trim(); const del = el('button', 'mini fdel', '×'); del.onclick = () => ap([{ op: 'remove', path: `genStep/defenders/li[${i}]` }]);
        row(t('pl.defender'), PlacesUI.input(v('kind'), `d#${i}#kind`, (x) => ap([{ op: 'set', path: `genStep/defenders/li[${i}]/kind`, value: x }]), '150px'), PlacesUI.input(v('count') || '2~4', `d#${i}#count`, (x) => ap([{ op: 'set', path: `genStep/defenders/li[${i}]/count`, value: x }]), '60px'), el('span', 'small', t('pl.o.' + (v('owner') || 'Insects'))), del); });
      const addD = el('select'); addD.dataset.key = 'pl#addDefender'; addD.appendChild(opt('', '＋ ' + t('pl.addDefender')));
      for (const [k, o] of [['Megascarab', 'Insects'], ['Spelopede', 'Insects'], ['Megaspider', 'Insects'], ['Mercenary_Gunner', 'Faction'], ['Mech_Scyther', 'AncientsHostile']]) addD.appendChild(opt(k + '|' + o, `${k} (${t('pl.o.' + o)})`));
      addD.onchange = () => { if (!addD.value) return; const [k, o] = addD.value.split('|'); const i = ds.length; const ops = [{ op: 'addItem', path: 'genStep/defenders' }, { op: 'set', path: `genStep/defenders/li[${i}]/kind`, value: k }, { op: 'set', path: `genStep/defenders/li[${i}]/count`, value: '3~5' }, { op: 'set', path: `genStep/defenders/li[${i}]/owner`, value: o }]; if (o === 'Faction') ops.push({ op: 'set', path: `genStep/defenders/li[${i}]/faction`, value: 'Pirate' }); ap(ops); };
      box.appendChild(addD);
      PlacesUI.outdoorRows(box, g, ap);
    })();
  },
  // OUTDOOR PIECES around the place: rings (sandbags, fences), scattered things (torches, barricades), camp spots
  OUTDOOR: [
    ['sandbags', { thing: 'Sandbags', way: 'Ring', distance: '2~3', gaps: '0.15' }],
    ['fence', { thing: 'Fence', stuff: 'WoodLog', way: 'Ring', distance: '3~4', gaps: '0.05' }],
    ['barricades', { thing: 'Barricade', stuff: 'BlocksGranite', way: 'Scatter', count: '3~6', distance: '2~5' }],
    ['torches', { thing: 'TorchLamp', way: 'Scatter', count: '3~5', distance: '1~3' }],
    ['camp', { thing: 'Campfire', way: 'CampSpot', count: '1~2', distance: '4~8', beds: '2~3' }],
  ],
  outdoorRows(box, g, ap) {
    box.appendChild(el('div', 'stsub', t('pl.outdoor')));
    const row = (label, ...w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); box.appendChild(r); return r; };
    const os = [...([...g.children].find(c => c.tagName === 'outdoor')?.children || [])];
    os.forEach((li, i) => {
      const v = (f) => [...li.children].find(c => c.tagName === f)?.textContent.trim();
      const P = `genStep/outdoor/li[${i}]/`;
      const setF = (f) => (x) => ap([x === '' ? { op: 'remove', path: P + f } : { op: 'set', path: P + f, value: x }]);
      const way = el('select'); way.dataset.key = `pl#o#${i}#way`; for (const w of ['Ring', 'Scatter', 'CampSpot']) way.appendChild(opt(w, t('pl.way.' + w))); way.value = v('way') || 'Scatter'; way.onchange = () => setF('way')(way.value);
      const del = el('button', 'mini fdel', '×'); del.onclick = () => ap([{ op: 'remove', path: `genStep/outdoor/li[${i}]` }]);
      const thing = PlacesUI.input(v('thing'), `o#${i}#thing`, setF('thing'), '120px'); thing.title = t('pl.o.thing');
      const stuff = PlacesUI.input(v('stuff'), `o#${i}#stuff`, setF('stuff'), '100px'); stuff.placeholder = t('pl.o.stuff'); stuff.title = t('pl.o.stuff');
      const r = row(t('pl.o.piece'), thing, stuff, way, del);
      const r2 = el('div', 'sefield'); r2.appendChild(el('span', 'small selab', ''));
      const ring = (v('way') || 'Scatter') === 'Ring';
      if (!ring) r2.append(el('span', 'small', t('pl.o.count')), PlacesUI.input(v('count') || '2~4', `o#${i}#count`, setF('count'), '55px'));
      r2.append(el('span', 'small', t('pl.o.distance')), PlacesUI.input(v('distance') || '2~4', `o#${i}#distance`, setF('distance'), '55px'));
      if (ring) {
        r2.append(el('span', 'small', t('pl.o.gaps')), PlacesUI.input(v('gaps') || '0.1', `o#${i}#gaps`, setF('gaps'), '50px', 'number'));
        const op = el('input'); op.type = 'checkbox'; op.checked = v('openings') !== 'false'; op.dataset.key = `pl#o#${i}#openings`; op.onchange = () => setF('openings')(op.checked ? '' : 'false');
        const l = el('label', 'small'); l.append(op, ' ' + t('pl.o.openings')); r2.appendChild(l);
      }
      if ((v('way') || '') === 'CampSpot') r2.append(el('span', 'small', t('pl.o.beds')), PlacesUI.input(v('beds') || '2~3', `o#${i}#beds`, setF('beds'), '55px'));
      box.appendChild(r2);
    });
    const add = el('select'); add.dataset.key = 'pl#addOutdoor'; add.appendChild(opt('', '＋ ' + t('pl.addOutdoor')));
    for (const [k] of PlacesUI.OUTDOOR) add.appendChild(opt(k, t('pl.od.' + k)));
    add.appendChild(opt('*own', t('pl.od.own')));
    add.onchange = () => {
      if (!add.value) return;
      const preset = add.value === '*own' ? { thing: 'TorchLamp', way: 'Scatter', count: '2~3', distance: '2~4' } : PlacesUI.OUTDOOR.find(x => x[0] === add.value)[1];
      const i = os.length, ops = [{ op: 'addItem', path: 'genStep/outdoor' }];
      for (const [f, val] of Object.entries(preset)) ops.push({ op: 'set', path: `genStep/outdoor/li[${i}]/${f}`, value: val });
      ap(ops);
    };
    box.appendChild(add);
    box.appendChild(el('div', 'small dim', t('pl.outdoorHelp')));
  },
  // FACTION BASES (P2): factions whose bases are this place - a patch Patches\FactionBases_<place>.xml gives each one the
  // Studio's extension (any faction: yours or the game's) and gives the game's "Settlement" map step the Studio's class
  GAME_FACTIONS: ['OutlanderCivil', 'OutlanderRough', 'TribeCivil', 'TribeRough', 'TribeSavage', 'Pirate', 'OutlanderRoughPig', 'PirateWaster', 'PirateYttakin', 'TribeRoughNeanderthal', 'TribeSavageImpid'],
  baseFile(me) { return `${S.project}\\Patches\\FactionBases_${me}.xml`; },
  // each faction of this place: { f, w = its chance when the faction has several places, s = its own size "30~40" ('' = the place's) }
  async bases(me) {
    try {
      const x = await api.read(PlacesUI.baseFile(me));
      return (x.match(/<!-- RMS:base [^>]*-->/g) || []).map(m => {
        const p = m.replace(/<!-- RMS:base |\s*-->/g, '').split(/\s+/);
        const o = { f: p[0], w: 1, s: '' };
        for (const kv of p.slice(1)) { const [k, v] = kv.split('='); if (k === 'w') o.w = parseFloat(v) || 1; if (k === 's') o.s = v || ''; }
        return o;
      });
    } catch (e) { return []; }
  },
  baseRows(card, me, gen) {
    const box = el('div'); card.appendChild(box);
    (async () => {
      const list = await PlacesUI.bases(me);
      const names = list.map(b => b.f);
      const r = el('div', 'sefield'); r.appendChild(el('span', 'small selab', t('pl.asBase')));
      const chips = el('span', 'bchips');
      for (const b of list) {
        const f = b.f;
        const ch = el('span', 'bchip on', f);
        // its chance (several places for one faction) and its own size (empty = this place's size)
        const w = el('input'); w.type = 'number'; w.min = '0.1'; w.step = '0.5'; w.value = b.w; w.className = 'bnum'; w.title = t('pl.baseChance'); w.dataset.key = 'pl#base#w#' + f;
        w.onchange = () => { b.w = parseFloat(w.value) || 1; PlacesUI.setBases(me, gen, list); };
        const s = el('input'); s.value = b.s; s.placeholder = t('pl.baseSizePh'); s.className = 'bsize'; s.title = t('pl.baseSize'); s.dataset.key = 'pl#base#s#' + f;
        s.onchange = () => { const v = s.value.trim().replace(/\s+/g, ''); if (v && !/^\d+(~\d+)?$/.test(v)) { s.classList.add('bad'); return; } b.s = v; PlacesUI.setBases(me, gen, list); };
        ch.append(' ', el('span', 'small dim', t('pl.baseChanceShort')), w, el('span', 'small dim', t('pl.baseSizeShort')), s);
        const d = el('button', 'mini fdel', '×'); d.dataset.key = 'pl#base#del#' + f; d.onclick = () => PlacesUI.setBases(me, gen, list.filter(x => x.f !== f)); ch.appendChild(d); chips.appendChild(ch);
      }
      const sel = el('select'); sel.dataset.key = 'pl#base';
      sel.appendChild(opt('', '＋ ' + t('pl.pickFaction')));
      const og1 = el('optgroup'); og1.label = t('pl.myFactions');
      for (const n of (Overview.nodes || []).filter(n => n.kind === 'FactionDef' && !names.includes(n.defName))) og1.appendChild(opt(n.defName, n.label || n.defName));
      const og2 = el('optgroup'); og2.label = t('pl.gameFactions');
      for (const f of PlacesUI.GAME_FACTIONS.filter(f => !names.includes(f))) og2.appendChild(opt(f, f));
      sel.append(og1, og2);
      sel.onchange = () => sel.value && PlacesUI.setBases(me, gen, [...list, { f: sel.value, w: 1, s: '' }]);
      r.append(chips, sel); box.appendChild(r);
      box.appendChild(el('div', 'small dim', t('pl.baseHelp')));
    })();
  },
  async setBases(me, gen, list) {
    list = list.map(b => typeof b === 'string' ? { f: b, w: 1, s: '' } : b);
    const size = s => s.includes('~') ? s : s + '~' + s;
    const ns = StudioEventsUI.ns, file = PlacesUI.baseFile(me);
    if (!list.length) { try { await api.deleteFile(file); } catch (e) { } }
    else await api.write(file, `<?xml version="1.0" encoding="utf-8"?>
<!-- Factions whose bases are built from the place ${me} (its rooms, walls, loot rooms and outdoor pieces), with their own
     people defending it. Written by the Studio's place card. -->
<Patch>
  <!-- the game's settlement step gets the Studio's class: it builds this place for these factions, the normal base for all others -->
  <Operation Class="PatchOperationAttributeSet">
    <xpath>Defs/GenStepDef[defName="Settlement"]/genStep</xpath>
    <attribute>Class</attribute>
    <value>${ns}.GenStep_StudioSettlement</value>
  </Operation>
${list.map(({ f, w, s }) => `  <!-- RMS:base ${f}${w !== 1 ? ' w=' + w : ''}${s ? ' s=' + s : ''} -->
  <Operation Class="PatchOperationAddModExtension">
    <xpath>Defs/FactionDef[defName="${f}"]</xpath>
    <value>
      <li Class="${ns}.ModExtension_StudioFactionBase">
        <place>${gen}</place>
        <only>${f}</only>${w !== 1 ? `
        <weight>${w}</weight>` : ''}${s ? `
        <width>${size(s)}</width>
        <height>${size(s)}</height>` : ''}
      </li>
    </value>
    <success>Always</success>
  </Operation>`).join('\n')}
</Patch>
`);
    await StudioEventsUI.build();
    await Builder.afterChange(me);
    $('stLibrary').textContent = list.length ? t('pl.doneBase', { f: list.map(b => b.f).join(', ') }) : t('pl.noBase');
    return file;
  },
  // on every new colony map: the genstep added to the player's map generator (a patch)
  async onColonyMaps(gen) { await WorldUI.addToMaps(gen, ['Base_Player']); $('stLibrary').textContent = t('pl.doneColony'); },
  // a scenario's own start map: a map generator like the player's + this place, and the scenario forces it
  async asScenarioStart(me, gen, scenario) {
    const map = me + 'StartMap';
    if (!(Overview.nodes || []).some(n => n.defName === map))
      await Builder.addDefs('Places', [`  <MapGeneratorDef ParentName="Base_Player">\n    <defName>${map}</defName>\n    <genSteps>\n      <li>${gen}</li>\n    </genSteps>\n  </MapGeneratorDef>`]);
    const node = (Overview.nodes || []).find(n => n.defName === scenario);
    await FormView.applyToFile(node.file, scenario, [{ op: 'addItem', path: 'scenario/parts', cls: 'ScenPart_ForcedMap' }]);
    // the new part is the last one: fill it
    const x = await api.read(node.file);
    const a = x.indexOf(`<defName>${scenario}</defName>`), s = x.lastIndexOf('<ScenarioDef', a), b = x.indexOf('</ScenarioDef>', a);
    const n = (x.slice(s, b).match(/<parts>[\s\S]*<\/parts>/)?.[0].match(/<li Class=/g) || []).length - 1;
    await FormView.applyToFile(node.file, scenario, [{ op: 'set', path: `scenario/parts/li[${n}]/def`, value: 'ForcedMap' }, { op: 'set', path: `scenario/parts/li[${n}]/mapGenerator`, value: map }, { op: 'set', path: `scenario/parts/li[${n}]/layerDef`, value: 'Surface' }]);
    await Builder.afterChange(me);
    $('stLibrary').textContent = t('pl.doneScenario', { s: scenario });
  },
  // a quest site: the genstep runs on maps of that site part
  async onSite(gen, sitePart) {
    const node = (Overview.nodes || []).find(n => n.defName === gen);
    if (!node) return;
    await FormView.applyToFile(node.file, gen, [{ op: 'set', path: 'linkWithSite', value: sitePart }]);
    await Builder.afterChange(Builder.node.defName);
    $('stLibrary').textContent = t('pl.doneSite', { s: sitePart });
  },

  // ---- a room type (LayoutRoomDef)
  roomCard(card) {
    const e = PlacesUI.el(), K = PlacesUI.kid;
    PlacesUI.sec(card, t('pl.floors'));
    const floors = [...(K(e, 'floorTypes')?.children || [])].map(c => c.textContent.trim());
    PlacesUI.row(card, t('pl.floorTypes'), PlacesUI.input(floors.join(', '), 'floorTypes', (v) => Builder.edit([{ op: 'remove', path: 'floorTypes' }, ...v.split(/[ ,]+/).filter(Boolean).map(f => ({ op: 'addItem', path: 'floorTypes', value: f }))]), '260px'));
    PlacesUI.row(card, t('pl.edge'), PlacesUI.input(K(e, 'edgeTerrain')?.textContent.trim(), 'edgeTerrain', (v) => Builder.edit([v ? { op: 'set', path: 'edgeTerrain', value: v } : { op: 'remove', path: 'edgeTerrain' }]), '160px'));
    // furniture groups (prefabs): how many per 100 cells (or along the walls per 10 cells), between min and max
    PlacesUI.sec(card, t('pl.prefabs'));
    for (const p of PlacesUI.named(K(e, 'prefabs'))) {
      const edge = !!K(p.el, 'countPerTenEdgeCells');
      const f = edge ? 'countPerTenEdgeCells' : 'countPerHundredCells';
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: 'prefabs/' + p.name }]);
      PlacesUI.row(card, p.name, el('span', 'small', t(edge ? 'pl.perEdge' : 'pl.per100')), PlacesUI.input(K(p.el, f)?.textContent.trim(), `pf#${p.name}#n`, (v) => Builder.edit([{ op: 'set', path: `prefabs/${p.name}/${f}`, value: v }]), '50px', 'number'),
        el('span', 'small', t('pl.minMax')), PlacesUI.input(K(p.el, 'minMaxRange')?.textContent.trim() || '1~1', `pf#${p.name}#mm`, (v) => Builder.edit([{ op: 'set', path: `prefabs/${p.name}/minMaxRange`, value: v }]), '60px'), del);
    }
    const addP = el('select'); addP.dataset.key = 'pl#addPrefab';
    addP.appendChild(opt('', '＋ ' + t('pl.addPrefab')));
    const og1 = document.createElement('optgroup'); og1.label = t('pl.myPrefabs');
    for (const n of (Overview.nodes || []).filter(n => n.kind === 'PrefabDef')) og1.appendChild(opt(n.defName, n.defName));
    const og2 = document.createElement('optgroup'); og2.label = t('pl.fromLayout');
    for (const n of (Overview.nodes || []).filter(n => /LayoutDef$/.test(n.kind) && !/Structure|Room/.test(n.kind))) og2.appendChild(opt('*ly:' + n.defName, '🧩 ' + n.defName));
    const og3 = document.createElement('optgroup'); og3.label = t('pl.gamePrefabs');
    for (const n of ['Shelves_Rows', 'OperatingTables', 'AncientLamp_Single', 'AncientBarrel_Cluster', 'AncientLockerBank_Row']) og3.appendChild(opt(n, n));
    addP.append(og1, og2, og3);
    addP.onchange = async () => {
      let name = addP.value;
      if (!name) return;
      if (name.startsWith('*ly:')) {
        // a Studio layout painted by hand -> a prefab first
        const ly = name.slice(4), me = Builder.node.defName;
        await Builder.select(ly); name = await LayoutUI.exportAs('prefab') || ly + 'Prefab';
        await Builder.select(me);
      }
      await Builder.edit([{ op: 'set', path: `prefabs/${name}/countPerHundredCells`, value: '4' }, { op: 'set', path: `prefabs/${name}/minMaxRange`, value: '1~2' }]);
    };
    card.appendChild(addP);
    // scattered things (items, filth, chunks)
    PlacesUI.sec(card, t('pl.scatter'));
    for (const s of PlacesUI.named(K(e, 'scatter'))) {
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: 'scatter/' + s.name }]);
      PlacesUI.row(card, s.name, el('span', 'small', t('pl.groups')), PlacesUI.input(K(s.el, 'groupsPerHundredCells')?.textContent.trim(), `sc#${s.name}#g`, (v) => Builder.edit([{ op: 'set', path: `scatter/${s.name}/groupsPerHundredCells`, value: v }]), '60px'),
        el('span', 'small', t('pl.items')), PlacesUI.input(K(s.el, 'itemsPerGroup')?.textContent.trim(), `sc#${s.name}#i`, (v) => Builder.edit([{ op: 'set', path: `scatter/${s.name}/itemsPerGroup`, value: v }]), '60px'), del);
    }
    const addS = PlacesUI.input('', 'addScatter', (v) => v && Builder.edit([{ op: 'set', path: `scatter/${v}/groupsPerHundredCells`, value: '1~2' }, { op: 'set', path: `scatter/${v}/itemsPerGroup`, value: '1~3' }, { op: 'set', path: `scatter/${v}/groupDistRange`, value: '2~4' }]), '200px');
    addS.placeholder = t('pl.scatterPh'); card.appendChild(addS);
    // LOOT: things worth a value you choose, by kinds, filled by the Studio's placing step (ModExtension_StudioLoot)
    PlacesUI.lootCard(card, e);
    // size and flags
    PlacesUI.sec(card, t('pl.sizeFlags'));
    for (const f of ['minSingleRectWidth', 'minSingleRectHeight']) PlacesUI.row(card, t('pl.f.' + f), PlacesUI.input(K(e, f)?.textContent.trim(), f, (v) => Builder.edit([v ? { op: 'set', path: f, value: v } : { op: 'remove', path: f }]), '60px', 'number'));
    for (const [f, dflt] of [['canMergeWithAdjacentRoom', false], ['noRoof', false], ['isValidPlayerSpawnRoom', true], ['spawnJunk', true]]) {
      const c = el('input'); c.type = 'checkbox'; const v = K(e, f)?.textContent.trim(); c.checked = v ? v === 'true' : dflt; c.dataset.key = 'pl#' + f;
      c.onchange = () => Builder.edit([c.checked === dflt ? { op: 'remove', path: f } : { op: 'set', path: f, value: String(c.checked) }]);
      PlacesUI.row(card, t('pl.f.' + f), c);
    }
  },
};

// the loot section of a room type
PlacesUI.LOOT_KINDS = ['Medicine', 'Weapons', 'Apparel', 'ResourcesRaw', 'Manufactured', 'Foods', 'Drugs', 'BodyParts', 'Textiles', 'Artifacts', 'ItemsMisc'];
PlacesUI.lootCard = (card, e) => {
  PlacesUI.sec(card, t('pl.loot'));
  const exts = [...(PlacesUI.kid(e, 'modExtensions')?.children || [])];
  const i = exts.findIndex(li => (li.getAttribute('Class') || '').endsWith('ModExtension_StudioLoot'));
  if (i < 0) {
    const b = el('button', 'mini', '＋ ' + t('pl.addLoot')); b.dataset.key = 'pl#addLoot';
    b.onclick = async () => {
      const n = exts.length;
      await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: StudioEventsUI.ns + '.ModExtension_StudioLoot' }, { op: 'set', path: `modExtensions/li[${n}]/value`, value: '800~1500' }, { op: 'set', path: `modExtensions/li[${n}]/count`, value: '3~6' }]);
      await StudioEventsUI.build();
    };
    card.append(b, el('div', 'small dim', t('pl.lootHelp')));
    return;
  }
  const x = exts[i], v = (f) => PlacesUI.kid(x, f)?.textContent.trim(), P = `modExtensions/li[${i}]/`;
  const setF = (f) => (val) => Builder.edit([val === '' ? { op: 'remove', path: P + f } : { op: 'set', path: P + f, value: val }]);
  PlacesUI.row(card, t('pl.lootValue'), PlacesUI.input(v('value') || '500~1000', 'loot#value', setF('value'), '100px'), el('span', 'small', t('pl.lootCount')), PlacesUI.input(v('count') || '2~6', 'loot#count', setF('count'), '60px'));
  // kinds of things: ticks
  const kinds = [...(PlacesUI.kid(x, 'categories')?.children || [])].map(c => c.textContent.trim());
  const kb = el('div', 'bchips');
  for (const k of PlacesUI.LOOT_KINDS) {
    const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.checked = kinds.includes(k); c.dataset.key = 'pl#loot#k#' + k;
    c.onchange = () => { const now = c.checked ? [...kinds, k] : kinds.filter(z => z !== k); Builder.edit([{ op: 'remove', path: P + 'categories' }, ...now.map(z => ({ op: 'addItem', path: P + 'categories', value: z }))]); };
    l.append(c, ' ' + t('pl.lk.' + k)); kb.appendChild(l);
  }
  PlacesUI.row(card, t('pl.lootKinds'), kb);
  const things = [...(PlacesUI.kid(x, 'things')?.children || [])].map(c => c.textContent.trim());
  PlacesUI.row(card, t('pl.lootThings'), PlacesUI.input(things.join(', '), 'loot#things', (val) => Builder.edit([{ op: 'remove', path: P + 'things' }, ...val.split(/[ ,]+/).filter(Boolean).map(z => ({ op: 'addItem', path: P + 'things', value: z }))]), '240px'));
  const pile = el('input'); pile.type = 'checkbox'; pile.checked = v('pile') === 'true'; pile.dataset.key = 'pl#loot#pile'; pile.onchange = () => setF('pile')(pile.checked ? 'true' : '');
  PlacesUI.row(card, t('pl.lootPile'), pile);
  const del = el('button', 'mini fdel', t('pl.noLoot')); del.dataset.key = 'pl#noLoot'; del.onclick = () => Builder.edit([{ op: 'remove', path: `modExtensions/li[${i}]` }]);
  card.append(del, el('div', 'small dim', t('pl.lootHelp')));
};

window.BUILD_CAPS.push(
  { id: 'placeSetup', g: 'basic', special: 'placeCard', core: ['structureLayout'], t: ['The place: its rooms, walls, doors and where it appears', 'El lugar: sus habitaciones, paredes, puertas y dónde aparece'], kinds: ['structureLayout'] },
  { id: 'roomSetup', g: 'basic', special: 'roomCard', core: ['layoutRoom'], t: ['The room: floors, furniture groups, scattered things, size', 'La habitación: suelos, grupos de muebles, cosas repartidas, tamaño'], kinds: ['layoutRoom'] },
);
