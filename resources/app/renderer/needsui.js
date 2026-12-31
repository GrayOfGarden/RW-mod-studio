// NEEDS and BEHAVIORS in the builder (runtime: brain/data/studioevents/Needs.cs).
//  - "＋ Add" -> Health and mind -> Need: a NeedDef (Need_Studio) with its fill job and its place in the minds of people and
//    animals. Its panel: who has it, how it falls, low / empty, and the six ways it fills (item, building, pawn, place, job or
//    joy, sleep).
//  - "＋ Add" -> Behavior: when <condition> do <action>, for people or animals (a ThinkTreeDef at the game's hooks).
//  - Genes, traits (per level) and hediffs (per stage): "Gives a need" (enablesNeeds, like the game's own).
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'need', cat: 'health', icon: '💧', t: ['Need (thirst, bladder, blood...)', 'Necesidad (sed, vejiga, sangre...)'],
    d: ['A need that falls every day and that pawns go and fill (drink, use a building, take blood, a place, a job, sleep).', 'Una necesidad que baja cada día y que los personajes van a llenar (beber, usar un edificio, tomar sangre, un lugar, un trabajo, dormir).'],
    label: ['thirst', 'sed'], file: 'Needs', xml: [`  <NeedDef>
    <defName>{P}_{N}</defName>
    <needClass>{NS}.Need_Studio</needClass>
    <label>{L}</label>
    <description>{D}</description>
    <minIntelligence>Humanlike</minIntelligence>
    <baseLevel>0.7</baseLevel>
    <fallPerDay>0.6</fallPerDay>
    <listPriority>300</listPriority>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioNeed">
        <seekBelow>0.3</seekBelow>
        <lowAt>0.2</lowAt>
        <fillJob>{P}_{N}Fill</fillJob>
        <items>
          <li>RawBerries</li>
        </items>
        <itemFill>0.4</itemFill>
      </li>
    </modExtensions>
  </NeedDef>`, `  <JobDef>
    <defName>{P}_{N}Fill</defName>
    <driverClass>{NS}.JobDriver_StudioGo</driverClass>
    <reportString>filling their {L}.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}Mind</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>100</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioNeed">
      <need>{P}_{N}</need>
    </thinkRoot>
  </ThinkTreeDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}MindAnimal</defName>
    <insertTag>Animal_PreMain</insertTag>
    <insertPriority>100</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioNeed">
      <need>{P}_{N}</need>
    </thinkRoot>
  </ThinkTreeDef>`] },
const NeedsUI = {
  // the def's element and a value / list inside it
  el() { return BodyNodes.defElement(); },
  ext() { const e = NeedsUI.el(); const me = e && [...e.children].find(c => c.tagName === 'modExtensions'); return me && [...me.children].find(c => /ModExtension_StudioNeed$/.test(c.getAttribute('Class') || '')); },
  val(e, n) { return e ? [...e.children].find(c => c.tagName === n)?.textContent.trim() : null; },
  list(e, n) { return e ? [...([...e.children].find(c => c.tagName === n)?.children || [])].map(c => c.textContent.trim()) : []; },
  P: 'modExtensions/li[0]/',

  needCard(card, d) {
    const e = NeedsUI.el(), x = NeedsUI.ext(), P = NeedsUI.P;
    if (!x) { card.appendChild(el('div', 'small bad', t('nd.notStudio'))); return; }
    const set = (path, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w, parent) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); (parent || card).appendChild(r); return r; };
    const num = (path, cur, key, step) => { const i = el('input'); i.type = 'number'; i.step = step || '0.05'; i.value = cur ?? ''; i.style.width = '70px'; i.dataset.key = key; i.onchange = () => set(path, i.value); return i; };
    const defBox = (type, path, cur, key) => { const w = StudioEventsUI.defInput(type, cur || '', (v) => set(path, v)); w.dataset.key = key; return w; };
    const listBox = (type, path, items, key) => {
      const box = el('div', 'bchips');
      for (const it of items) { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'removeItem', path, value: it }]); ch.appendChild(b); box.appendChild(ch); }
      const add = StudioEventsUI.defInput(type, '', (v) => v && Builder.edit([{ op: 'addItem', path, value: v }])); add.dataset.key = key; box.appendChild(add);
      return box;
    };
    // who has it
    const who = el('select'); who.dataset.key = 'nd#who';
    for (const k of ['everyone', 'animalsToo', 'gene', 'trait', 'hediff']) who.appendChild(opt(k, t('nd.who.' + k)));
    who.value = NeedsUI.val(e, 'onlyIfCausedByGene') === 'true' ? 'gene' : NeedsUI.val(e, 'onlyIfCausedByTrait') === 'true' ? 'trait' : NeedsUI.val(e, 'onlyIfCausedByHediff') === 'true' ? 'hediff' : NeedsUI.val(e, 'minIntelligence') === 'Animal' ? 'animalsToo' : 'everyone';
    who.onchange = () => {
      const v = who.value, ops = ['onlyIfCausedByGene', 'onlyIfCausedByTrait', 'onlyIfCausedByHediff'].map(f => ({ op: 'remove', path: f }));
      ops.push({ op: 'set', path: 'minIntelligence', value: v === 'animalsToo' ? 'Animal' : 'Humanlike' });
      if (v === 'gene') ops.push({ op: 'set', path: 'onlyIfCausedByGene', value: 'true' });
      if (v === 'trait') ops.push({ op: 'set', path: 'onlyIfCausedByTrait', value: 'true' });
      if (v === 'hediff') ops.push({ op: 'set', path: 'onlyIfCausedByHediff', value: 'true' });
      return Builder.edit(ops);
    };
    row(t('nd.whoHas'), who);
    row(t('nd.fall'), num('fallPerDay', NeedsUI.val(e, 'fallPerDay'), 'nd#fall'));
    row(t('nd.seek'), num(P + 'seekBelow', NeedsUI.val(x, 'seekBelow'), 'nd#seek'));
    row(t('nd.low'), num(P + 'lowAt', NeedsUI.val(x, 'lowAt'), 'nd#low'));
    row(t('nd.lowThought'), defBox('ThoughtDef', P + 'lowThought', NeedsUI.val(x, 'lowThought'), 'nd#lowThought'));
    row(t('nd.emptyHediff'), defBox('HediffDef', P + 'emptyHediff', NeedsUI.val(x, 'emptyHediff'), 'nd#emptyHediff'));
    // the six ways it fills
    card.appendChild(el('div', 'stsub', t('nd.fills')));
    const way = (title, body) => { const b = el('div', 'crbox'); b.appendChild(el('div', 'crhead', title)); body(b); card.appendChild(b); };
    way(t('nd.w.item'), (b) => { row(t('nd.items'), listBox('ThingDef', P + 'items', NeedsUI.list(x, 'items'), 'nd#items'), b); row(t('nd.fillEach'), num(P + 'itemFill', NeedsUI.val(x, 'itemFill'), 'nd#itemFill'), b); });
    way(t('nd.w.building'), (b) => { row(t('nd.buildings'), listBox('ThingDef', P + 'buildings', NeedsUI.list(x, 'buildings'), 'nd#buildings'), b); row(t('nd.useSeconds'), num(P + 'useTicks', NeedsUI.val(x, 'useTicks') || '600', 'nd#useTicks', '60'), b); row(t('nd.fillEach'), num(P + 'buildingFill', NeedsUI.val(x, 'buildingFill'), 'nd#buildingFill'), b); });
    way(t('nd.w.pawn'), (b) => {
      const c = el('input'); c.type = 'checkbox'; c.checked = NeedsUI.val(x, 'fromPawns') === 'true'; c.dataset.key = 'nd#fromPawns'; c.onchange = () => set(P + 'fromPawns', c.checked ? 'true' : '');
      row(t('nd.fromPawns'), c, b); row(t('nd.fillEach'), num(P + 'pawnFill', NeedsUI.val(x, 'pawnFill'), 'nd#pawnFill'), b); row(t('nd.victimHediff'), defBox('HediffDef', P + 'victimHediff', NeedsUI.val(x, 'victimHediff'), 'nd#victim'), b);
    });
    way(t('nd.w.place'), (b) => {
      const o = el('input'); o.type = 'checkbox'; o.checked = NeedsUI.val(x, 'goOutdoors') === 'true'; o.dataset.key = 'nd#goOutdoors'; o.onchange = () => set(P + 'goOutdoors', o.checked ? 'true' : '');
      row(t('nd.goOutdoors'), o, b); row(t('nd.perHourOutdoors'), num(P + 'risePerHourOutdoors', NeedsUI.val(x, 'risePerHourOutdoors'), 'nd#outdoors'), b);
      row(t('nd.rooms'), listBox('RoomRoleDef', P + 'rooms', NeedsUI.list(x, 'rooms'), 'nd#rooms'), b); row(t('nd.perHourRoom'), num(P + 'risePerHourInRoom', NeedsUI.val(x, 'risePerHourInRoom'), 'nd#inRoom'), b);
    });
    way(t('nd.w.job'), (b) => {
      row(t('nd.workTypes'), listBox('WorkTypeDef', P + 'workTypes', NeedsUI.list(x, 'workTypes'), 'nd#work'), b); row(t('nd.perHourWork'), num(P + 'risePerHourWorking', NeedsUI.val(x, 'risePerHourWorking'), 'nd#working'), b);
      row(t('nd.joyKinds'), listBox('JoyKindDef', P + 'joyKinds', NeedsUI.list(x, 'joyKinds'), 'nd#joy'), b); row(t('nd.perHourJoy'), num(P + 'risePerHourJoy', NeedsUI.val(x, 'risePerHourJoy'), 'nd#joyRise'), b);
    });
    way(t('nd.w.sleep'), (b) => row(t('nd.perHourSleep'), num(P + 'risePerHourAsleep', NeedsUI.val(x, 'risePerHourAsleep'), 'nd#asleep'), b));
    card.appendChild(el('div', 'small dim', t('nd.help')));
  },

  // "Gives a need": genes (enablesNeeds), traits (each level), hediffs (each stage)
  givesPath(kind) { return kind === 'trait' ? 'degreeDatas/li[0]/enablesNeeds' : kind === 'hediff' ? 'stages/li[0]/enablesNeeds' : 'enablesNeeds'; },
  givesCard(card, d, kind) {
    const v = Builder.view, path = NeedsUI.givesPath(kind);
    const node = v.find(d.root, path);
    const items = node?.children?.map(x => x.value) || [];
    const box = el('div', 'bchips');
    for (const it of items) { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'removeItem', path, value: it }]); ch.appendChild(b); box.appendChild(ch); }
    const add = el('button', 'mini', t('nd.addNeed')); add.dataset.key = 'nd#givesAdd';
    add.onclick = () => NeedsUI.addGives(d, kind);
    card.append(box, add, el('div', 'small dim', t('nd.givesHelp')));
  },
  // pick a need (or make a new one that only this gene / trait / hediff gives) and add it to enablesNeeds
  async addGives(d, kind) {
    const path = NeedsUI.givesPath(kind);
    const r = await Builder.pick(t('nd.pickNeed'), (await api.brain('defOptions', { type: 'NeedDef', query: '', limit: 300 }).catch(() => [])).map(x => ({ defName: x.defName, label: x.label || x.defName, from: { source: x.project ? 'project' : 'game', mod: x.mod } })), { create: { label: t('nd.newNeed') } });
    if (!r) return null;
    let need = r.defName;
    if (r.create) {
      const keep = Builder.sel;
      const flag = kind === 'trait' ? 'onlyIfCausedByTrait' : kind === 'hediff' ? 'onlyIfCausedByHediff' : 'onlyIfCausedByGene';
      need = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'need'), (d.label || 'new') + ' need', '',
        (x) => x.replace('<minIntelligence>Humanlike</minIntelligence>', `<minIntelligence>Humanlike</minIntelligence>\n    <${flag}>true</${flag}>`));
      await Builder.select(keep);
    }
    if (kind === 'hediff' && !(Builder.view.find(Builder.desc.root, 'stages')?.children || []).length) await Builder.edit([{ op: 'addItem', path: 'stages', value: '' }]);
    if (kind === 'trait' && !(Builder.view.find(Builder.desc.root, 'degreeDatas')?.children || []).length) await Builder.edit([{ op: 'addItem', path: 'degreeDatas', value: '' }]);
    return Builder.edit([{ op: 'addItem', path, value: need }]);
  },
};
