// SCENARIO EDITOR: a card on scenarios (ScenarioDef) with the fixed parts at the top (summary, player faction, starting
// people - any colonists or chosen kinds of people, e.g. a species -, how they arrive, the opening text) and every other
// part as a list (start with items, animals, research; scattered things; forced health conditions and traits; naked;
// need levels; age range; explode on death; stat multipliers; no possessions; disabled / scheduled incidents; disallowed
// buildings; can't mine / hunt / tame / sow; permanent weather or conditions; a mech) - each with its fields, moved up /
// down, removed; "＋ part" adds any with sensible values. Works on any scenario (a copy of Crashlanded or a blank start).
'use strict';

const ScenarioUI = {
  // the parts you can add: ScenPartDef, its class and its starting fields
  PARTS: [
    ['StartingThing_Defined', 'ScenPart_StartingThing_Defined', { thingDef: 'Silver', count: '500' }, 'items'],
    ['ScatterThingsNearPlayerStart', 'ScenPart_ScatterThingsNearPlayerStart', { thingDef: 'Steel', count: '300' }, 'items'],
    ['ScatterThingsAnywhere', 'ScenPart_ScatterThingsAnywhere', { thingDef: 'ShipChunk', allowRoofed: 'false', count: '5' }, 'items'],
    ['StartingAnimal', 'ScenPart_StartingAnimal', { count: '1', bondToRandomPlayerPawnChance: '1' }, 'items'],
    ['StartingResearch', 'ScenPart_StartingResearch', { project: 'Electricity' }, 'items'],
    ['StartingMech', 'ScenPart_StartingMech', { mechKind: 'Mech_Lifter', overseenByPlayerPawnChance: '1' }, 'items', 'Ludeon.RimWorld.Biotech'],
    ['ForcedHediff', 'ScenPart_ForcedHediff', { context: 'PlayerStarter', chance: '1', hediff: 'Flu', severityRange: '0.3~0.5' }, 'people'],
    ['ForcedTrait', 'ScenPart_ForcedTrait', { context: 'PlayerStarter', chance: '1', trait: 'Tough' }, 'people'],
    ['Naked', 'ScenPart_Naked', { context: 'PlayerStarter' }, 'people'],
    ['SetNeedLevel', 'ScenPart_SetNeedLevel', { context: 'PlayerStarter', chance: '1', need: 'Food', levelRange: '0~0.2' }, 'people'],
    ['PawnFilter_Age', 'ScenPart_PawnFilter_Age', { allowedAgeRange: '20~40' }, 'people'],
    ['OnPawnDeathExplode', 'ScenPart_OnPawnDeathExplode', { radius: '5.9', damage: 'Bomb' }, 'people'],
    ['StatFactor', 'ScenPart_StatFactor', { stat: 'GlobalLearningFactor', factor: '2' }, 'rules'],
    ['NoPossessions', 'ScenPart_NoPossessions', {}, 'rules'],
    ['DisableIncident', 'ScenPart_DisableIncident', { incident: 'RaidEnemy' }, 'rules'],
    ['CreateIncident', 'ScenPart_CreateIncident', { incident: 'ResourcePodCrash', minDays: '2', maxDays: '4' }, 'rules'],
    ['Rule_DisallowBuilding', 'ScenPart_DisallowBuilding', { building: 'Turret_MiniTurret' }, 'rules'],
    ['Rule_DisallowDesignator_Mine', 'ScenPart_Rule_DisallowDesignator', {}, 'rules'],
    ['Rule_DisallowDesignator_Hunt', 'ScenPart_Rule_DisallowDesignator', {}, 'rules'],
    ['Rule_DisallowDesignator_Tame', 'ScenPart_Rule_DisallowDesignator', {}, 'rules'],
    ['Rule_DisallowDesignator_ZoneAdd_Growing', 'ScenPart_Rule_DisallowDesignator', {}, 'rules'],
    ['PermanentGameCondition', 'ScenPart_PermaGameCondition', { gameCondition: 'ToxicFallout' }, 'rules'],
  ],
  FIXED: ['PlayerFaction', 'ConfigPage_ConfigureStartingPawns', 'ConfigurePawnsKindDefs', 'ConfigurePawnsXenotypes', 'ConfigurePawnsMutants', 'PlayerPawnsArriveMethod', 'GameStartDialog'],
  parts() {
    const e = BodyNodes.defElement();
    const kid = (x, n) => x && [...x.children].find(c => c.tagName === n);
    return [...(kid(kid(e, 'scenario'), 'parts')?.children || [])].map((li, i) => ({ i, li, cls: li.getAttribute('Class') || '', def: kid(li, 'def')?.textContent.trim() || '', get: (f) => kid(li, f)?.textContent.trim() }));
  },
  P: (i, f) => `scenario/parts/li[${i}]` + (f ? '/' + f : ''),
  render(card) {
    const parts = ScenarioUI.parts();
    const e = BodyNodes.defElement();
    const kid = (x, n) => x && [...x.children].find(c => c.tagName === n);
    const sec = (title) => card.appendChild(el('div', 'stsub', title));
    const row = (label, ...w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); card.appendChild(r); return r; };
    const input = (value, key, onCh, wdt, type) => { const i = el('input'); i.type = type || 'text'; i.value = value ?? ''; i.style.width = wdt || '160px'; i.dataset.key = 'sc#' + key; i.onchange = () => onCh(i.value); return i; };
    // ---- the top: summary, faction, people, arrival, opening text
    const summary = el('textarea'); summary.rows = 2; summary.style.width = '100%'; summary.value = kid(kid(e, 'scenario'), 'summary')?.textContent || ''; summary.dataset.key = 'sc#summary';
    summary.onchange = () => Builder.edit([{ op: 'set', path: 'scenario/summary', value: summary.value }]);
    sec(t('sc.top')); row(t('sc.summary')); card.appendChild(summary);
    const fac = kid(kid(kid(e, 'scenario'), 'playerFaction'), 'factionDef')?.textContent.trim();
    const facSel = el('select'); facSel.dataset.key = 'sc#faction';
    const facs = ['PlayerColony', 'PlayerTribe', ...(Overview.nodes || []).filter(n => n.kind === 'FactionDef').map(n => n.defName)];
    for (const f of facs) facSel.appendChild(opt(f, f));
    facSel.value = fac || 'PlayerColony';
    facSel.onchange = () => Builder.edit([{ op: 'set', path: 'scenario/playerFaction/factionDef', value: facSel.value }]);
    row(t('sc.faction'), facSel);
    // starting people: N colonists to pick from M, or chosen kinds (a species…)
    const cfg = parts.find(p => /^ConfigPage_ConfigureStartingPawns$|^ConfigurePawnsKindDefs$/.test(p.def));
    const kinds = cfg?.def === 'ConfigurePawnsKindDefs';
    const mode = el('select'); mode.dataset.key = 'sc#peopleMode';
    mode.append(opt('any', t('sc.anyPeople')), opt('kinds', t('sc.kindPeople'))); mode.value = kinds ? 'kinds' : 'any';
    mode.onchange = () => ScenarioUI.setPeople(cfg, mode.value);
    row(t('sc.people'), mode);
    if (cfg && !kinds) row(t('sc.count'), input(cfg.get('pawnCount') || 3, 'pawnCount', v => Builder.edit([{ op: 'set', path: ScenarioUI.P(cfg.i, 'pawnCount'), value: v }]), '60px', 'number'),
      el('span', 'small', t('sc.choices')), input(cfg.get('pawnChoiceCount') || 8, 'pawnChoiceCount', v => Builder.edit([{ op: 'set', path: ScenarioUI.P(cfg.i, 'pawnChoiceCount'), value: v }]), '60px', 'number'));
    if (cfg && kinds) {
      const lis = [...(kid(cfg.li, 'kindCounts')?.children || [])];
      lis.forEach((li, k) => {
        const kd = kid(li, 'kindDef')?.textContent.trim() || '', n = kid(li, 'count')?.textContent.trim() || '1';
        const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]`) }]);
        row('', input(kd, `kind#${k}`, v => Builder.edit([{ op: 'set', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]/kindDef`), value: v }]), '220px'),
          el('span', 'small', '×'), input(n, `kindCount#${k}`, v => Builder.edit([{ op: 'set', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]/count`), value: v }]), '50px', 'number'), del);
      });
      const kindList = el('select'); kindList.dataset.key = 'sc#addKind';
      kindList.appendChild(opt('', t('sc.addKind')));
      for (const n of (Overview.nodes || []).filter(n => n.kind === 'PawnKindDef')) kindList.appendChild(opt(n.defName, n.label ? `${n.label} (${n.defName})` : n.defName));
      for (const v of ['Colonist', 'Villager', 'Tribesperson']) kindList.appendChild(opt(v, v));
      kindList.onchange = async () => { if (!kindList.value) return; const k = lis.length; await Builder.edit([{ op: 'addItem', path: ScenarioUI.P(cfg.i, 'kindCounts') }, { op: 'set', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]/kindDef`), value: kindList.value }, { op: 'set', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]/count`), value: '1' }, { op: 'set', path: ScenarioUI.P(cfg.i, `kindCounts/li[${k}]/requiredAtStart`), value: 'true' }]); };
      row('', kindList);
    }
    const arr = parts.find(p => p.def === 'PlayerPawnsArriveMethod');
    const how = el('select'); how.dataset.key = 'sc#arrive';
    for (const m of ['Standing', 'DropPods', 'Gravship']) how.appendChild(opt(m, t('sc.arrive.' + m)));
    how.value = arr?.get('method') || 'Standing';
    how.onchange = () => arr ? Builder.edit([{ op: 'set', path: ScenarioUI.P(arr.i, 'method'), value: how.value }]) : ScenarioUI.add('PlayerPawnsArriveMethod', 'ScenPart_PlayerPawnsArriveMethod', { method: how.value }, true);
    row(t('sc.arrive'), how);
    const dlg = parts.find(p => p.def === 'GameStartDialog');
    const txt = el('textarea'); txt.rows = 3; txt.style.width = '100%'; txt.value = (dlg?.get('text') || '').replace(/\\n/g, '\n'); txt.dataset.key = 'sc#opening'; txt.placeholder = t('sc.openingPh');
    txt.onchange = () => { const v = txt.value.replace(/\n/g, '\\n'); if (dlg) Builder.edit(v ? [{ op: 'set', path: ScenarioUI.P(dlg.i, 'text'), value: v }] : [{ op: 'remove', path: ScenarioUI.P(dlg.i) }]); else if (v) ScenarioUI.add('GameStartDialog', 'ScenPart_GameStartDialog', { text: v, closeSound: 'GameStartSting' }, true); };
    row(t('sc.opening')); card.appendChild(txt);
    // ---- every other part
    sec(t('sc.parts'));
    const box = el('div', 'scparts');
    for (const p of parts.filter(p => !ScenarioUI.FIXED.includes(p.def))) {
      const r = el('div', 'scpart');
      const own = (Overview.nodes || []).find(n => n.kind === 'ScenPartDef' && n.defName === p.def);
      const name = ScenarioUI.PARTS.find(x => x[0] === p.def) ? t('sc.p.' + p.def) : own ? '🎬 ' + (own.label || own.defName) : (p.def || p.cls);
      r.appendChild(el('b', 'small', name));
      for (const f of [...p.li.children].filter(c => c.tagName !== 'def')) {
        if (f.children.length) { r.appendChild(el('span', 'small dim', ` ${f.tagName}: …`)); continue; }
        const l = el('label', 'small'); l.append(' ' + (t('sc.f.' + f.tagName) !== 'sc.f.' + f.tagName ? t('sc.f.' + f.tagName) : f.tagName) + ' ');
        l.appendChild(input(f.textContent.trim(), `${p.i}#${f.tagName}`, v => Builder.edit([{ op: 'set', path: ScenarioUI.P(p.i, f.tagName), value: v }]), /^(count|chance|factor|radius|minDays|maxDays|bondToRandomPlayerPawnChance)$/.test(f.tagName) ? '60px' : '150px'));
        r.appendChild(l);
      }
      const up = el('button', 'mini', '↑'); up.onclick = () => Builder.edit([{ op: 'move', path: ScenarioUI.P(p.i), dir: -1 }]);
      const dn = el('button', 'mini', '↓'); dn.onclick = () => Builder.edit([{ op: 'move', path: ScenarioUI.P(p.i), dir: 1 }]);
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `sc#del#${p.i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: ScenarioUI.P(p.i) }]);
      r.append(up, dn, del);
      box.appendChild(r);
    }
    card.appendChild(box);
    const add = el('select'); add.dataset.key = 'sc#addPart';
    add.appendChild(opt('', '＋ ' + t('sc.addPart')));
    for (const g of ['items', 'people', 'rules']) {
      const og = document.createElement('optgroup'); og.label = t('sc.g.' + g);
      for (const [def] of ScenarioUI.PARTS.filter(x => x[3] === g)) og.appendChild(opt(def, t('sc.p.' + def)));
      add.appendChild(og);
    }
    // the parts this project made (＋ Add → A scenario part of my own)
    MORE.scenParts().then(l => {
      if (!l.length) return; const og = document.createElement('optgroup'); og.label = MORE.tx('Mine', 'Mías');
      for (const x of l) og.appendChild(opt('own:' + x.def, x.label)); add.appendChild(og); ScenarioUI.own = l;
    });
    add.onchange = () => { if (add.value.startsWith('own:')) { const o = ScenarioUI.own.find(x => 'own:' + x.def === add.value); return ScenarioUI.add(o.def, o.cls, {}); } const p = ScenarioUI.PARTS.find(x => x[0] === add.value); if (p) ScenarioUI.add(p[0], p[1], p[2]); };
    card.append(add, el('div', 'small dim', t('sc.help')));
  },
  // a new part at the end (fixed parts go first)
  async add(def, cls, fields, first) {
    const n = ScenarioUI.parts().length;
    const ops = [{ op: 'addItem', path: 'scenario/parts', cls }];
    const at = n;
    ops.push({ op: 'set', path: ScenarioUI.P(at, 'def'), value: def });
    for (const [k, v] of Object.entries(fields || {})) ops.push({ op: 'set', path: ScenarioUI.P(at, k), value: v });
    if (first) for (let k = 0; k < at; k++) ops.push({ op: 'move', path: ScenarioUI.P(at - k), dir: -1 });
    return Builder.edit(ops);
  },
  // starting people: N colonists (ConfigPage_ConfigureStartingPawns) <-> chosen kinds (ConfigurePawnsKindDefs)
  async setPeople(cfg, mode) {
    const ops = [];
    if (cfg) ops.push({ op: 'remove', path: ScenarioUI.P(cfg.i) });
    await Builder.edit(ops.length ? ops : [{ op: 'add', path: 'scenario/parts' }]);
    if (mode === 'kinds') {
      const species = (Overview.nodes || []).find(n => n.kind === 'PawnKindDef' && /Colonist$/.test(n.defName));
      await ScenarioUI.add('ConfigurePawnsKindDefs', 'ScenPart_ConfigPage_ConfigureStartingPawns_KindDefs', { pawnChoiceCount: '8' }, true);
      const at = 0, P = ScenarioUI.P;
      await Builder.edit([{ op: 'addItem', path: P(at, 'kindCounts') }, { op: 'set', path: P(at, 'kindCounts/li[0]/kindDef'), value: species?.defName || 'Colonist' }, { op: 'set', path: P(at, 'kindCounts/li[0]/count'), value: '3' }, { op: 'set', path: P(at, 'kindCounts/li[0]/requiredAtStart'), value: 'true' }]);
    } else await ScenarioUI.add('ConfigPage_ConfigureStartingPawns', 'ScenPart_ConfigPage_ConfigureStartingPawns', { pawnCount: '3', pawnChoiceCount: '8' }, true);
  },
};

window.BUILD_CAPS.push({ id: 'scenarioSetup', g: 'basic', special: 'scenarioCard', core: ['scenario'], t: ['The scenario: people, arrival, opening text, items, rules', 'El escenario: gente, llegada, texto inicial, objetos, reglas'], kinds: ['scenario'] });
window.BUILD_TEMPLATES.push({ id: 'scenarioBlank', cat: 'story', icon: '🚀', t: ['Scenario (a clean start to fill in)', 'Escenario (un inicio limpio para rellenar)'],
  d: ['A new start: 3 colonists picked from 8, arriving standing, and nothing else - add items, animals, research, rules, an opening text.', 'Un inicio nuevo: 3 colonos elegidos entre 8, llegan de pie, y nada más: añade objetos, animales, investigación, reglas, un texto inicial.'],
  label: ['amber start', 'inicio ámbar'], file: 'Scenarios', xml: [`  <ScenarioDef ParentName="ScenarioBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <scenario>
      <summary>{D}</summary>
      <playerFaction>
        <def>PlayerFaction</def>
        <factionDef>PlayerColony</factionDef>
      </playerFaction>
      <parts>
        <li Class="ScenPart_ConfigPage_ConfigureStartingPawns">
          <def>ConfigPage_ConfigureStartingPawns</def>
          <pawnCount>3</pawnCount>
          <pawnChoiceCount>8</pawnChoiceCount>
        </li>
        <li Class="ScenPart_PlayerPawnsArriveMethod">
          <def>PlayerPawnsArriveMethod</def>
          <method>Standing</method>
        </li>
      </parts>
    </scenario>
  </ScenarioDef>`] });
