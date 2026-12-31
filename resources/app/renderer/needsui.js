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
  { id: 'behavior', cat: 'health', icon: '🧭', t: ['Behavior (when… they go and do…)', 'Comportamiento (cuando… van y hacen…)'],
    d: ['Something people or animals do by themselves: when a condition is true (a time, a need, a hediff, hurt...) they do an action (go outdoors, use a building, eat, attack, flee...).', 'Algo que la gente o los animales hacen solos: cuando se cumple una condición (una hora, una necesidad, un hediff, herido...) hacen una acción (salir fuera, usar un edificio, comer, atacar, huir...).'],
    label: ['stargazing', 'mirar las estrellas'], file: 'Behaviors', xml: [`  <ThinkTreeDef>
    <defName>{P}_{N}</defName>
    <insertTag>Humanlike_PreMain</insertTag>
    <insertPriority>90</insertPriority>
    <thinkRoot Class="{NS}.JobGiver_StudioBehavior">
      <when>Hours</when>
      <hours>21~23</hours>
      <what>GoOutdoors</what>
      <goJob>{P}_{N}Go</goJob>
      <stayTicks>1200</stayTicks>
    </thinkRoot>
  </ThinkTreeDef>`, `  <JobDef>
    <defName>{P}_{N}Go</defName>
    <driverClass>{NS}.JobDriver_StudioGo</driverClass>
    <reportString>{L}.</reportString>
  </JobDef>`] },
);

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

  behaviorCard(card, d) {
    const e = NeedsUI.el();
    const root = e && [...e.children].find(c => c.tagName === 'thinkRoot');
    if (!root || !/JobGiver_StudioBehavior$/.test(root.getAttribute('Class') || '')) { card.appendChild(el('div', 'small dim', t('bh.notStudio'))); return; }
    const R = 'thinkRoot/';
    const set = (path, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const sel = (opts, cur, key, onCh, pre) => { const s = el('select'); s.dataset.key = key; for (const o of opts) s.appendChild(opt(o, t(pre + o))); s.value = cur; s.onchange = () => onCh(s.value); return s; };
    const who = NeedsUI.val(e, 'insertTag') === 'Animal_PreMain' ? 'animals' : 'people';
    row(t('bh.who'), sel(['people', 'animals'], who, 'bh#who', (v) => set('insertTag', v === 'animals' ? 'Animal_PreMain' : 'Humanlike_PreMain'), 'bh.who.'));
    const when = NeedsUI.val(root, 'when') || 'Always';
    row(t('bh.when'), sel(['Always', 'NeedBelow', 'HasHediff', 'Hours', 'Night', 'Hurt', 'Conditions'], when, 'bh#when', (v) => set(R + 'when', v), 'bh.when.'));
    if (when === 'Conditions') {
      const any = sel(['false', 'true'], NeedsUI.val(root, 'any') === 'true' ? 'true' : 'false', 'bh#any', (v) => set(R + 'any', v === 'true' ? 'true' : ''), 'bh.any.');
      row(t('wh.allAny'), any);
      WhenUI.editor(card, [...root.children].find(c => c.tagName === 'conditions'), R + 'conditions', 'bh');
    }
    const txt = (path, cur, key, ph) => { const i = el('input'); i.type = 'text'; i.value = cur ?? ''; i.placeholder = ph || ''; i.dataset.key = key; i.onchange = () => set(path, i.value.trim()); return i; };
    if (when === 'Always') row(t('bh.chance'), txt(R + 'chance', NeedsUI.val(root, 'chance'), 'bh#chance', '0.1'));
    if (when === 'NeedBelow') { const w = StudioEventsUI.defInput('NeedDef', NeedsUI.val(root, 'need'), (v) => set(R + 'need', v)); w.dataset.key = 'bh#need'; row(t('bh.need'), w); row(t('bh.below'), txt(R + 'below', NeedsUI.val(root, 'below'), 'bh#below', '0.3')); }
    if (when === 'HasHediff') { const w = StudioEventsUI.defInput('HediffDef', NeedsUI.val(root, 'hediff'), (v) => set(R + 'hediff', v)); w.dataset.key = 'bh#hediff'; row(t('bh.hediff'), w); }
    if (when === 'Hours') row(t('bh.hours'), txt(R + 'hours', NeedsUI.val(root, 'hours'), 'bh#hours', '21~23'));
    const what = NeedsUI.val(root, 'what') || 'Wander';
    row(t('bh.what'), sel(['GoOutdoors', 'GoIndoors', 'GoToBuilding', 'EatItem', 'AttackNearestEnemy', 'FleeFromEnemies', 'Wander', 'StayStill', 'Sleep', 'SitOnChair', 'GoToPawn', 'TalkTo', 'GoToWater', 'GoToDark', 'GoHome', 'StartMentalState', 'PickUpItem', 'LeaveMap'], what, 'bh#what', (v) => set(R + 'what', v), 'bh.what.'));
    // the new actions' own settings
    if (what === 'GoToPawn' || what === 'TalkTo') {
      row(t('bh.whoTo'), sel(['Colonist', 'Friend', 'Lover', 'Family', 'Animal', 'Anyone'], NeedsUI.val(root, 'who') || 'Colonist', 'bh#whoTo', (v) => set(R + 'who', v), 'bh.whoTo.'));
      if ((NeedsUI.val(root, 'who') || 'Colonist') === 'Friend') row(t('bh.friendOpinion'), txt(R + 'friendOpinion', NeedsUI.val(root, 'friendOpinion'), 'bh#friendOpinion', '20'));
    }
    if (what === 'StartMentalState') { const w = StudioEventsUI.defInput('MentalStateDef', NeedsUI.val(root, 'mentalState'), (v) => set(R + 'mentalState', v)); w.dataset.key = 'bh#mental'; row(t('bh.mental'), w); }
    if (what === 'GoToWater') { const w = StudioEventsUI.defInput('TerrainDef', NeedsUI.val(root, 'terrain'), (v) => set(R + 'terrain', v)); w.dataset.key = 'bh#terrain'; row(t('bh.terrain'), w); }
    if (what === 'PickUpItem' || what === 'SitOnChair') { const w = StudioEventsUI.defInput('ThingDef', NeedsUI.val(root, 'thing'), (v) => set(R + 'thing', v)); w.dataset.key = 'bh#thing2'; row(t(what === 'SitOnChair' ? 'bh.chair' : 'bh.thing'), w); }
    if (what === 'PickUpItem') row(t('bh.count'), txt(R + 'count', NeedsUI.val(root, 'count'), 'bh#count', '1'));
    if (['SitOnChair', 'GoToPawn', 'TalkTo', 'GoToWater', 'GoToDark', 'GoHome', 'PickUpItem'].includes(what)) row(t('bh.radius'), txt(R + 'radius', NeedsUI.val(root, 'radius'), 'bh#radius', '40'));
    if (what === 'GoToBuilding' || what === 'EatItem') { const w = StudioEventsUI.defInput('ThingDef', NeedsUI.val(root, 'thing'), (v) => set(R + 'thing', v)); w.dataset.key = 'bh#thing'; row(t('bh.thing'), w); }
    const it = el('input'); it.type = 'checkbox'; it.checked = NeedsUI.val(root, 'interrupt') === 'true'; it.dataset.key = 'bh#interrupt'; it.onchange = () => set(R + 'interrupt', it.checked ? 'true' : '');
    row(t('bh.interrupt'), it);
    if (['GoOutdoors', 'GoIndoors', 'GoToBuilding', 'StayStill', 'SitOnChair', 'GoToPawn', 'TalkTo', 'GoToWater', 'GoToDark', 'GoHome'].includes(what)) row(t('bh.stay'), txt(R + 'stayTicks', NeedsUI.val(root, 'stayTicks'), 'bh#stay', '600'));
    card.appendChild(el('div', 'small dim', t('bh.help')));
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
