// MENUS AND TABS in the builder (runtime: brain/data/studioevents/Tabs.cs).
//  - Main tab (a list): MainButtonDef + MainTabWindow_Studio: lists anything (your robots or other things, colonists,
//    animals, mechs, prisoners…) with columns, a mode menu and buttons per row.
//  - Main tab (the game's pawn table): MainButtonDef + MainTabWindow_StudioPawns + a PawnTableDef (any PawnColumnDef).
//  - Robot / unit: a thing that is not a pawn (CompStudioUnit: modes, buttons, "Send to…") + its tab + an Architect section.
//  - Architect section: a DesignationCategoryDef (a new menu in Architect); buildings pick it in "Built from the menu".
// A button (of a tab or a unit) fires the row thing's rules "When a button of its tab is pressed" (Studio Events).
'use strict';

window.BUILD_CATS.push({ id: 'ui', icon: '🗔', t: ['Menus and tabs', 'Menús y pestañas'] });

window.BUILD_TEMPLATES.push(
  { id: 'mainTabList', cat: 'ui', icon: '📋', t: ['Main tab: a list (anything, with buttons and modes)', 'Pestaña principal: una lista (cualquier cosa, con botones y modos)'],
    d: ['A new button at the bottom of the screen (like Animals) that opens a list: your robots or things, colonists, animals, mechs, prisoners… with columns and buttons.', 'Un botón nuevo abajo en la pantalla (como Animales) que abre una lista: tus robots o cosas, colonos, animales, mecanoides, prisioneros… con columnas y botones.'],
    label: ['crew', 'tripulación'], file: 'Tabs', xml: [`  <MainButtonDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <tabWindowClass>{NS}.MainTabWindow_Studio</tabWindowClass>
    <order>45</order>
    <closesWorldView>true</closesWorldView>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioTab">
        <shows>Colonists</shows>
        <columns>
          <li>
            <kind>Health</kind>
            <label>health</label>
          </li>
          <li>
            <kind>Stat</kind>
            <label>speed</label>
            <stat>MoveSpeed</stat>
          </li>
        </columns>
      </li>
    </modExtensions>
  </MainButtonDef>`] },
  { id: 'mainTabPawns', cat: 'ui', icon: '🐾', t: ['Main tab: a table like Animals (the game\'s columns)', 'Pestaña principal: una tabla como Animales (las columnas del juego)'],
    d: ['A new tab with the game\'s own table columns (name, gender, age, master, areas, needs…) for the pawns you choose.', 'Una pestaña nueva con las columnas de tabla del propio juego (nombre, sexo, edad, amo, zonas, necesidades…) para los personajes que elijas.'],
    label: ['beasts', 'bestias'], file: 'Tabs', xml: [`  <MainButtonDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <tabWindowClass>{NS}.MainTabWindow_StudioPawns</tabWindowClass>
    <order>46</order>
    <closesWorldView>true</closesWorldView>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioTab">
        <shows>ColonyAnimals</shows>
        <table>{P}_{N}Table</table>
      </li>
    </modExtensions>
  </MainButtonDef>`, `  <PawnTableDef>
    <defName>{P}_{N}Table</defName>
    <workerClass>PawnTable</workerClass>
    <columns>
      <li>LabelWithIcon</li>
      <li>Gender</li>
      <li>Age</li>
      <li>GapTiny</li>
      <li>Master</li>
      <li>MedicalCare</li>
      <li>AllowedAreaWide</li>
      <li>RemainingSpace</li>
    </columns>
  </PawnTableDef>`] },
  { id: 'robotUnit', cat: 'ui', icon: '🤖', t: ['Robot / unit (not a pawn: modes, buttons, moves) + its tab', 'Robot / unidad (no es un personaje: modos, botones, se mueve) + su pestaña'],
    d: ['A unit you build that is not a pawn or an animal: it has modes, buttons, can be sent somewhere, and has its own tab and Architect section.', 'Una unidad que construyes y que no es un personaje ni un animal: tiene modos, botones, se puede enviar a un sitio, y tiene su propia pestaña y sección del Arquitecto.'],
    label: ['helper drone', 'dron ayudante'], file: 'Robots', main: 0, xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>Building</thingClass>
    <tickerType>Normal</tickerType>
    <graphicData>
      <texPath>Things/Building/Security/TurretMini_Top</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(1,1)</drawSize>
    </graphicData>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <fillPercent>0.4</fillPercent>
    <rotatable>false</rotatable>
    <statBases>
      <MaxHitPoints>150</MaxHitPoints>
      <WorkToBuild>2500</WorkToBuild>
      <Mass>15</Mass>
    </statBases>
    <costList>
      <Steel>60</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
    </costList>
    <designationCategory>{P}_{N}Section</designationCategory>
    <comps>
      <li Class="{NS}.CompProperties_StudioUnit">
        <modes>
          <li>Idle</li>
          <li>Guard</li>
        </modes>
        <buttons>
          <li>Scan</li>
        </buttons>
        <cellsPerSecond>2</cellsPerSecond>
      </li>
      <li Class="{NS}.CompProperties_Events">
        <rules>
          <li>
            <on>TabButton</on>
            <button>Scan</button>
            <actions>
              <li Class="{NS}.Action_Message">
                <text>{L}: scanning…</text>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </comps>
  </ThingDef>`, `  <MainButtonDef>
    <defName>{P}_{N}Tab</defName>
    <label>{L}s</label>
    <description>Your {L} units.</description>
    <tabWindowClass>{NS}.MainTabWindow_Studio</tabWindowClass>
    <order>47</order>
    <closesWorldView>true</closesWorldView>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioTab">
        <shows>Things</shows>
        <things>
          <li>{P}_{N}</li>
        </things>
        <columns>
          <li>
            <kind>Health</kind>
            <label>health</label>
          </li>
          <li>
            <kind>Mode</kind>
            <label>mode</label>
            <width>120</width>
          </li>
          <li>
            <kind>Where</kind>
            <label>where</label>
          </li>
        </columns>
      </li>
    </modExtensions>
  </MainButtonDef>`, `  <DesignationCategoryDef>
    <defName>{P}_{N}Section</defName>
    <label>{L}s</label>
    <order>250</order>
    <specialDesignatorClasses>
      <li>Designator_Cancel</li>
      <li>Designator_Deconstruct</li>
    </specialDesignatorClasses>
  </DesignationCategoryDef>`] },
  { id: 'architectSection', cat: 'ui', icon: '🧰', t: ['Architect section (a new menu in Architect)', 'Sección del Arquitecto (un menú nuevo en Arquitecto)'],
    d: ['A new section in the Architect menu for your buildings (they choose it in "Built from the menu").', 'Una sección nueva en el menú Arquitecto para tus edificios (la eligen en "Se construye desde el menú").'],
    label: ['machines', 'máquinas'], file: 'Architect', xml: [`  <DesignationCategoryDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <order>250</order>
    <specialDesignatorClasses>
      <li>Designator_Cancel</li>
      <li>Designator_Deconstruct</li>
    </specialDesignatorClasses>
  </DesignationCategoryDef>`] },
);

const TabsUI = {
  SHOWS: ['Things', 'Colonists', 'ColonyAnimals', 'ColonyMechs', 'Prisoners', 'Slaves', 'Guests', 'WildAnimals', 'Enemies', 'Animals'],
  COLS: ['Health', 'Stat', 'Fuel', 'Power', 'Need', 'Hediff', 'Mode', 'Quality', 'Where', 'Value'],
  P: 'modExtensions/li[0]/',
  ext() { const e = BodyNodes.defElement(); const me = e && [...e.children].find(c => c.tagName === 'modExtensions'); return me && [...me.children].find(c => /ModExtension_StudioTab$/.test(c.getAttribute('Class') || '')); },
  kid(e, n) { return e && [...e.children].find(c => c.tagName === n); },
  val(e, n) { return TabsUI.kid(e, n)?.textContent.trim() ?? ''; },
  list(e, n) { return [...(TabsUI.kid(e, n)?.children || [])].map(c => c.textContent.trim()); },

  render(card, d) {
    const e = BodyNodes.defElement(), x = TabsUI.ext(), P = TabsUI.P;
    const set = (path, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w, parent) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); (parent || card).appendChild(r); return r; };
    const txt = (path, cur, key, ph, w) => { const i = el('input'); i.type = 'text'; i.value = cur; i.placeholder = ph || ''; i.dataset.key = key; if (w) i.style.width = w; i.onchange = () => set(path, i.value.trim()); return i; };
    const chips = (path, items, key, input) => {
      const box = el('div', 'bchips');
      items.forEach((it, i) => {
        const ch = el('span', 'bchip on', it + ' ');
        if (i > 0) { const up = el('button', 'mini', '◀'); up.title = t('tb.left'); up.onclick = () => TabsUI.swap(path, items, i - 1); ch.appendChild(up); }
        const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `${path}/li[${i}]` }]); ch.appendChild(b);
        box.appendChild(ch);
      });
      input.dataset.key = key; box.appendChild(input);
      return box;
    };
    const style = /MainTabWindow_StudioPawns$/.test(TabsUI.val(e, 'tabWindowClass')) ? 'pawns' : 'list';
    card.appendChild(el('div', 'small dim', t(style === 'pawns' ? 'tb.stylePawns' : 'tb.styleList')));
    // the button
    row(t('tb.order'), txt('order', TabsUI.val(e, 'order'), 'tb#order', '45', '70px'));
    row(t('tb.icon'), txt('iconPath', TabsUI.val(e, 'iconPath'), 'tb#icon', 'UI/Buttons/MainButtons/...'));
    const hk = el('select'); hk.dataset.key = 'tb#hotkey';
    for (const k of ['', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12']) hk.appendChild(opt(k, k || t('tb.none')));
    hk.value = TabsUI.val(e, 'defaultHotKey'); hk.onchange = () => set('defaultHotKey', hk.value);
    row(t('tb.hotkey'), hk);
    const mini = el('input'); mini.type = 'checkbox'; mini.checked = TabsUI.val(e, 'minimized') === 'true'; mini.dataset.key = 'tb#minimized'; mini.onchange = () => set('minimized', mini.checked ? 'true' : '');
    row(t('tb.minimized'), mini);
    if (!x) { card.appendChild(el('div', 'small dim', t('tb.notStudio'))); return; }
    // what it lists
    card.appendChild(el('div', 'stsub', t('tb.lists')));
    const sh = el('select'); sh.dataset.key = 'tb#shows';
    for (const s of TabsUI.SHOWS) if (style === 'list' || s !== 'Things') sh.appendChild(opt(s, t('tb.shows.' + s)));
    sh.value = TabsUI.val(x, 'shows') || 'Things'; sh.onchange = () => set(P + 'shows', sh.value);
    row(t('tb.shows'), sh);
    const things = TabsUI.list(x, 'things');
    row(t(sh.value === 'Things' ? 'tb.things' : 'tb.races'), chips(P + 'things', things, 'tb#thingsList', StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'things', value: v }]))));
    if (sh.value !== 'Things') {
      row(t('tb.kinds'), chips(P + 'kinds', TabsUI.list(x, 'kinds'), 'tb#kinds', StudioEventsUI.defInput('PawnKindDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'kinds', value: v }]))));
      const nh = StudioEventsUI.defInput('HediffDef', TabsUI.val(x, 'needsHediff'), (v) => set(P + 'needsHediff', v)); nh.dataset.key = 'tb#needsHediff';
      row(t('tb.needsHediff'), nh);
    }
    const all = el('input'); all.type = 'checkbox'; all.checked = TabsUI.val(x, 'allMaps') === 'true'; all.dataset.key = 'tb#allMaps'; all.onchange = () => set(P + 'allMaps', all.checked ? 'true' : '');
    row(t('tb.allMaps'), all);
    if (style === 'pawns') { TabsUI.pawnColumns(card, x); return; }
    // columns
    card.appendChild(el('div', 'stsub', t('tb.columns')));
    TabsUI.colEditor(card, TabsUI.kid(x, 'columns'), P + 'columns', true);
    // buttons
    card.appendChild(el('div', 'stsub', t('tb.buttons')));
    const bi = el('input'); bi.type = 'text'; bi.placeholder = t('tb.buttonName');
    bi.onchange = () => bi.value.trim() && Builder.edit([{ op: 'addItem', path: P + 'buttons', value: bi.value.trim() }]);
    card.appendChild(chips(P + 'buttons', TabsUI.list(x, 'buttons'), 'tb#button', bi));
    // make the rule for a button on the project's things listed here
    const mine = things.filter(n => (Overview.nodes || []).some(m => m.defName === n));
    const btns = TabsUI.list(x, 'buttons');
    if (mine.length && btns.length) {
      const mk = el('button', 'mini', t('tb.makeRule', { b: btns[btns.length - 1], thing: mine[0] })); mk.dataset.key = 'tb#makeRule';
      mk.onclick = () => TabsUI.makeRule(mine[0], btns[btns.length - 1]);
      card.appendChild(mk);
    }
    const size = el('div', 'tbcol');
    size.append(el('span', 'small', t('tb.size')), txt(P + 'width', TabsUI.val(x, 'width'), 'tb#width', '820', '64px'), el('span', 'small', '×'), txt(P + 'height', TabsUI.val(x, 'height'), 'tb#height', '520', '64px'));
    card.appendChild(size);
    card.appendChild(el('div', 'small dim', t('tb.help')));
  },
  // the columns of a list tab, or the rows of a pawn/animal tab (path = their list)
  colEditor(card, listEl, path, widths) {
    const set = (p, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path: p } : { op: 'set', path: p, value: String(v) }]);
    const cols = [...(listEl?.children || [])];
    cols.forEach((c, i) => {
      const cp = `${path}/li[${i}]/`, kind = TabsUI.val(c, 'kind') || 'Health';
      const line = el('div', 'tbcol');
      const ks = el('select'); ks.dataset.key = `tb#col#${i}#kind`;
      for (const k of TabsUI.COLS) ks.appendChild(opt(k, t('tb.col.' + k)));
      ks.value = kind; ks.onchange = () => set(cp + 'kind', ks.value);
      const lab = el('input'); lab.type = 'text'; lab.value = TabsUI.val(c, 'label'); lab.placeholder = t('tb.colLabel'); lab.style.width = '110px'; lab.dataset.key = `tb#col#${i}#label`; lab.onchange = () => set(cp + 'label', lab.value.trim());
      line.append(ks, lab);
      const field = { Stat: ['stat', 'StatDef'], Need: ['need', 'NeedDef'], Hediff: ['hediff', 'HediffDef'] }[kind];
      if (field) { const w = StudioEventsUI.defInput(field[1], TabsUI.val(c, field[0]), (v) => set(cp + field[0], v)); w.dataset.key = `tb#col#${i}#def`; line.appendChild(w); }
      if (kind === 'Value') {
        const vs = el('select'); vs.dataset.key = `tb#col#${i}#values`; vs.appendChild(opt('', '—'));
        for (const s of ValuesUI.sets()) vs.appendChild(opt(s, s));
        vs.value = TabsUI.val(c, 'values'); vs.onchange = () => set(cp + 'values', vs.value);
        const kk = el('input'); kk.type = 'text'; kk.value = TabsUI.val(c, 'key'); kk.placeholder = 'key'; kk.style.width = '80px'; kk.dataset.key = `tb#col#${i}#key`; kk.onchange = () => set(cp + 'key', kk.value.trim());
        line.append(vs, kk);
      }
      if (widths) { const wd = el('input'); wd.type = 'number'; wd.value = TabsUI.val(c, 'width') || '100'; wd.style.width = '60px'; wd.title = t('tb.colWidth'); wd.onchange = () => set(cp + 'width', wd.value === '100' ? '' : wd.value); line.appendChild(wd); }
      const up = el('button', 'mini', '▲'); up.disabled = i === 0; up.onclick = () => TabsUI.swapRaw(path, cols, i - 1);
      const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${path}/li[${i}]` }]);
      line.append(up, rm);
      card.appendChild(line);
    });
    const addCol = el('button', 'mini', t(widths ? 'tb.addColumn' : 'tb.addRow')); addCol.dataset.key = 'tb#addColumn';
    addCol.onclick = () => Builder.edit([{ op: 'addItem', path, value: '' }, { op: 'set', path: path + '/li[last]/kind', value: 'Health' }]);
    card.appendChild(addCol);
  },
  // a tab on the inspect pane of pawns, animals and things
  inspectCard(card, d) {
    const e = BodyNodes.defElement();
    const set = (path, v) => Builder.edit([v === '' || v == null || v === false ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const cb = (f, label) => { const c = el('input'); c.type = 'checkbox'; c.checked = TabsUI.val(e, f) === 'true'; c.dataset.key = 'it#' + f; c.onchange = () => set(f, c.checked ? 'true' : ''); row(label, c); };
    card.appendChild(el('div', 'stsub', t('it.who')));
    cb('allPeople', t('it.allPeople')); cb('allAnimals', t('it.allAnimals')); cb('allMechs', t('it.allMechs'));
    const things = TabsUI.list(e, 'things');
    const box = el('div', 'bchips');
    things.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `things/li[${i}]` }]); ch.appendChild(b); box.appendChild(ch); });
    const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'things', value: v }])); add.dataset.key = 'it#things'; box.appendChild(add);
    row(t('it.things'), box);
    cb('onlyPlayer', t('it.onlyPlayer'));
    const nh = StudioEventsUI.defInput('HediffDef', TabsUI.val(e, 'needsHediff'), (v) => set('needsHediff', v)); nh.dataset.key = 'it#needsHediff';
    row(t('tb.needsHediff'), nh);
    card.appendChild(el('div', 'stsub', t('it.content')));
    const tx = el('textarea'); tx.rows = 3; tx.value = TabsUI.val(e, 'text'); tx.placeholder = t('it.textPh'); tx.dataset.key = 'it#text'; tx.style.width = '100%'; tx.onchange = () => set('text', tx.value.trim());
    row(t('it.text'), tx);
    TabsUI.colEditor(card, TabsUI.kid(e, 'rows'), 'rows', false);
    card.appendChild(el('div', 'stsub', t('it.buttons')));
    const btns = TabsUI.list(e, 'buttons');
    const bb = el('div', 'bchips');
    btns.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `buttons/li[${i}]` }]); ch.appendChild(b); bb.appendChild(ch); });
    const bi = el('input'); bi.type = 'text'; bi.placeholder = t('tb.buttonName'); bi.dataset.key = 'it#button';
    bi.onchange = async () => {
      const name = bi.value.trim(); if (!name) return;
      await Builder.edit([{ op: 'addItem', path: 'buttons', value: name }]);
      // its rule right away (on this tab): add the actions below
      await StudioEventsUI.addRule('inspectTab', Builder.desc, 'TabButton');
      const host = StudioEventsUI.hostOf('inspectTab');
      const k = StudioEventsUI.rulesOf(host.el).length - 1;
      await Builder.edit([{ op: 'set', path: `${host.path}/rules/li[${k}]/button`, value: name }]);
    };
    bb.appendChild(bi);
    card.append(bb, el('div', 'small dim', t('it.help')));
  },
  // the game's table: any PawnColumnDef, in order
  pawnColumns(card, x) {
    const table = TabsUI.val(x, 'table');
    const node = (Overview.nodes || []).find(m => m.defName === table);
    card.appendChild(el('div', 'stsub', t('tb.tableColumns')));
    if (!node) { card.appendChild(el('div', 'small dim', t('tb.noTable'))); return; }
    const open = el('button', 'mini', t('tb.openTable', { t: table })); open.dataset.key = 'tb#openTable';
    open.onclick = () => Builder.select(table);
    card.append(open, el('div', 'small dim', t('tb.tableHelp')));
  },
  // a PawnTableDef's own panel: its columns
  tableCard(card, d) {
    const e = BodyNodes.defElement();
    const cols = TabsUI.list(e, 'columns');
    const box = el('div', 'bchips');
    cols.forEach((c, i) => {
      const ch = el('span', 'bchip on', c + ' ');
      if (i > 0) { const up = el('button', 'mini', '◀'); up.onclick = () => TabsUI.swap('columns', cols, i - 1); ch.appendChild(up); }
      const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `columns/li[${i}]` }]); ch.appendChild(b);
      box.appendChild(ch);
    });
    const add = StudioEventsUI.defInput('PawnColumnDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'columns', value: v }])); add.dataset.key = 'tb#tableAdd';
    box.appendChild(add);
    card.append(box, el('div', 'small dim', t('tb.tableHelp')));
  },
  // swap item i and i+1 of a list of plain values
  swap(path, items, i) {
    const a = items.slice(); [a[i], a[i + 1]] = [a[i + 1], a[i]];
    return Builder.edit([{ op: 'raw', path, value: a.map(v => `<li>${Builder.xmlEsc(v)}</li>`).join('') }]);
  },
  swapRaw(path, els, i) {
    const xml = els.map(e => new XMLSerializer().serializeToString(e).replace(/ xmlns="[^"]*"/g, ''));
    [xml[i], xml[i + 1]] = [xml[i + 1], xml[i]];
    return Builder.edit([{ op: 'raw', path, value: xml.join('') }]);
  },
  async makeRule(thing, button) {
    const keep = Builder.sel;
    await Builder.select(thing);
    await StudioEventsUI.addRule(Builder.kind, Builder.desc, 'TabButton');
    const host = StudioEventsUI.hostOf(Builder.kind);
    const k = StudioEventsUI.rulesOf(host.el).length - 1;
    await Builder.edit([{ op: 'set', path: `${host.path}/rules/li[${k}]/button`, value: button }]);
    $('stLibrary').textContent = t('tb.ruleMade', { b: button, thing });
    return keep;
  },
};

window.BUILD_TEMPLATES.push(
  { id: 'inspectTab', cat: 'ui', icon: '🗒', t: ['Tab on pawns / animals / things (like Health or Needs)', 'Pestaña en personajes / animales / cosas (como Salud o Necesidades)'],
    d: ['An extra tab when you select a pawn, an animal or a thing: rows (health, stats, needs, hediffs, mode…), a text and buttons that do actions.', 'Una pestaña extra al seleccionar un personaje, un animal o una cosa: filas (salud, estadísticas, necesidades, hediffs, modo…), un texto y botones que hacen acciones.'],
    label: ['spirit', 'espíritu'], file: 'InspectTabs', xml: [`  <{NS}.StudioInspectTabDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <allPeople>true</allPeople>
    <text>What {PAWN} feels inside.</text>
    <rows>
      <li>
        <kind>Health</kind>
        <label>health</label>
      </li>
      <li>
        <kind>Stat</kind>
        <label>psychic sensitivity</label>
        <stat>PsychicSensitivity</stat>
      </li>
    </rows>
    <buttons>
      <li>Meditate</li>
    </buttons>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
        <rules>
          <li>
            <on>TabButton</on>
            <button>Meditate</button>
            <actions>
              <li Class="{NS}.Action_Message">
                <text>{PAWN} meditates.</text>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </modExtensions>
  </{NS}.StudioInspectTabDef>`] },
);
