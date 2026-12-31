// INHERITED VALUES ("animal genes") in the builder (runtime: brain/data/studioevents/Values.cs).
// A StudioValuesDef lists values (a factor in a range, shown as %) on a game stat or on the animal's products; children
// inherit the average of their parents plus a mutation. The template comes with a tab on every animal (its values) and a
// main tab that lists every animal on the map with its values, sortable by clicking a column.
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'animalGenes', cat: 'creatures', icon: '🧬', t: ['Animal genes (inherited values: yield, speed, size…)', 'Genes de animales (valores heredados: rendimiento, velocidad, tamaño…)'],
    d: ['Every animal gets values like butcher yield, speed or milk and wool as percentages; babies inherit their parents\' values with a small mutation. Comes with a genes tab on every animal and a main tab to compare them all.', 'Cada animal recibe valores como rendimiento de carne, velocidad o leche y lana en porcentaje; las crías heredan los valores de sus padres con una pequeña mutación. Viene con una pestaña de genes en cada animal y una pestaña principal para compararlos todos.'],
    label: ['genes', 'genes'], file: 'AnimalGenes', xml: [`  <{NS}.StudioValuesDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <allAnimals>true</allAnimals>
    <values>
      <li>
        <key>meat</key>
        <label>butcher yield</label>
        <stat>MeatAmount</stat>
        <min>0.7</min>
        <max>1.3</max>
      </li>
      <li>
        <key>leather</key>
        <label>leather yield</label>
        <stat>LeatherAmount</stat>
        <min>0.7</min>
        <max>1.3</max>
      </li>
      <li>
        <key>products</key>
        <label>milk, wool and eggs</label>
        <effect>Products</effect>
        <min>0.7</min>
        <max>1.4</max>
      </li>
      <li>
        <key>speed</key>
        <label>speed</label>
        <stat>MoveSpeed</stat>
        <min>0.85</min>
        <max>1.15</max>
      </li>
      <li>
        <key>strength</key>
        <label>strength</label>
        <stat>MeleeDamageFactor</stat>
        <min>0.8</min>
        <max>1.25</max>
      </li>
      <li>
        <key>healing</key>
        <label>healing</label>
        <stat>InjuryHealingFactor</stat>
        <min>0.8</min>
        <max>1.25</max>
      </li>
    </values>
  </{NS}.StudioValuesDef>`, `  <{NS}.StudioInspectTabDef>
    <defName>{P}_{N}Tab</defName>
    <label>{L}</label>
    <allAnimals>true</allAnimals>
    <text>{PAWN}'s {L}. Babies inherit them from their parents.</text>
    <rows>
${['meat:butcher yield', 'leather:leather yield', 'products:milk, wool and eggs', 'speed:speed', 'strength:strength', 'healing:healing'].map(x => `      <li>
        <kind>Value</kind>
        <label>${x.split(':')[1]}</label>
        <values>{P}_{N}</values>
        <key>${x.split(':')[0]}</key>
      </li>`).join('\n')}
    </rows>
  </{NS}.StudioInspectTabDef>`, `  <MainButtonDef>
    <defName>{P}_{N}Compare</defName>
    <label>{L}</label>
    <description>Every animal on the map and its {L}. Click a column to sort.</description>
    <tabWindowClass>{NS}.MainTabWindow_Studio</tabWindowClass>
    <order>41</order>
    <closesWorldView>true</closesWorldView>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioTab">
        <shows>Animals</shows>
        <width>980</width>
        <columns>
${['meat:meat', 'leather:leather', 'products:products', 'speed:speed', 'strength:strength', 'healing:healing'].map(x => `          <li>
            <kind>Value</kind>
            <label>${x.split(':')[1]}</label>
            <values>{P}_{N}</values>
            <key>${x.split(':')[0]}</key>
            <width>90</width>
          </li>`).join('\n')}
          <li>
            <kind>Health</kind>
            <label>health</label>
            <width>80</width>
          </li>
        </columns>
      </li>
    </modExtensions>
  </MainButtonDef>`] },
);

const ValuesUI = {
  EFFECTS: ['Stat', 'Products', 'None'],
  render(card, d) {
    const e = BodyNodes.defElement();
    const val = (x, n) => TabsUI.val(x, n);
    const set = (path, v) => Builder.edit([v === '' || v == null || v === false ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const cb = (f, label) => { const c = el('input'); c.type = 'checkbox'; c.checked = val(e, f) === 'true'; c.dataset.key = 'gv#' + f; c.onchange = () => set(f, c.checked ? 'true' : ''); row(label, c); };
    card.appendChild(el('div', 'stsub', t('gv.who')));
    cb('allAnimals', t('it.allAnimals')); cb('allPeople', t('it.allPeople')); cb('allMechs', t('it.allMechs'));
    const things = TabsUI.list(e, 'things');
    const box = el('div', 'bchips');
    things.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `things/li[${i}]` }]); ch.appendChild(b); box.appendChild(ch); });
    const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'things', value: v }])); add.dataset.key = 'gv#things'; box.appendChild(add);
    row(t('it.things'), box);
    card.appendChild(el('div', 'stsub', t('gv.values')));
    const vals = [...(TabsUI.kid(e, 'values')?.children || [])];
    vals.forEach((v, i) => {
      const P = `values/li[${i}]/`;
      const line = el('div', 'gvrow');
      const tx = (f, ph, w) => { const x = el('input'); x.type = 'text'; x.value = val(v, f); x.placeholder = ph; x.style.width = w; x.dataset.key = `gv#${i}#${f}`; x.onchange = () => set(P + f, x.value.trim()); return x; };
      const nm = (f, ph) => { const x = el('input'); x.type = 'number'; x.step = '0.01'; x.value = val(v, f); x.placeholder = ph; x.style.width = '62px'; x.dataset.key = `gv#${i}#${f}`; x.title = t('gv.' + f); x.onchange = () => set(P + f, x.value); return x; };
      const ef = el('select'); ef.dataset.key = `gv#${i}#effect`;
      for (const k of ValuesUI.EFFECTS) ef.appendChild(opt(k, t('gv.ef.' + k)));
      const effect = val(v, 'effect') || 'Stat';
      ef.value = effect; ef.onchange = () => set(P + 'effect', ef.value === 'Stat' ? '' : ef.value);
      line.append(tx('key', 'key', '80px'), tx('label', t('gv.label'), '130px'), ef);
      if (effect === 'Stat') { const s = StudioEventsUI.defInput('StatDef', val(v, 'stat'), (x) => set(P + 'stat', x)); s.dataset.key = `gv#${i}#stat`; line.appendChild(s); }
      const inh = el('label', 'small'); const ic = el('input'); ic.type = 'checkbox'; ic.checked = val(v, 'inherit') !== 'false'; ic.dataset.key = `gv#${i}#inherit`; ic.onchange = () => set(P + 'inherit', ic.checked ? '' : 'false'); inh.append(ic, ' ' + t('gv.inherit'));
      line.append(el('span', 'small', t('gv.from')), nm('min', '0.8'), el('span', 'small', t('gv.to')), nm('max', '1.2'), inh, el('span', 'small', t('gv.mutation')), nm('mutation', '0.03'));
      const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `values/li[${i}]` }]);
      line.appendChild(rm);
      card.appendChild(line);
    });
    const addV = el('button', 'mini', t('gv.add')); addV.dataset.key = 'gv#add';
    addV.onclick = () => Builder.edit([{ op: 'addItem', path: 'values', value: '' }, { op: 'set', path: 'values/li[last]/key', value: 'value' + (vals.length + 1) }, { op: 'set', path: 'values/li[last]/stat', value: 'MoveSpeed' }]);
    card.appendChild(addV);
    card.appendChild(el('div', 'small dim', t('gv.help')));
  },
  // the inherited-value sets of the project (for "Value" columns and rows)
  sets() { return (Overview.nodes || []).filter(m => /StudioValuesDef$/.test(m.kind || '')).map(m => m.defName); },
};
