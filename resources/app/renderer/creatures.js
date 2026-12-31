// Creatures that fight at range (builder card on an animal): abilities like a dragon's fire spit or a Pokémon's
// moves (AbilityDef on the creature's kind, as the game's fleshbeasts do), weapons carried like mechanoids
// (intelligence ToolUser + weaponTags, as the game's mechanoids do), and an attack built into the body (race verbs,
// as the game's centurion). Animals' own AI never casts or shoots, so the Studio also writes, per creature kind:
//  - Defs/CreatureAI_<Kind>.xml: a ThinkTreeDef put into every animal's mind at the game's "Animal_PreMain" hook:
//    for that kind only (ThinkNode_ConditionalPawnKind), JobGiver_AIAbilityFight per ability, JobGiver_AIFightEnemies
//    for weapons and built-in attacks (the game's own job givers, used by the gorehulk and by mechanoids);
//  - Patches/CreatureAI_<Kind>.xml: the same node inserted before JobGiver_Manhunter, so angry animals use them too.
'use strict';

const CreatureAI = {
  // Ready-made ranged abilities (each makes an AbilityDef + its projectile).
  SHOTS: [
    { id: 'fire', t: ['Fire spit (burns)', 'Escupir fuego (quema)'], dmg: 'Flame', amount: 8, radius: 1.9, explosive: true, color: '(1, 0.55, 0.15)', range: 14.9 },
    { id: 'acid', t: ['Acid spit', 'Escupir ácido'], dmg: 'Burn', amount: 12, radius: 0, explosive: false, color: '(0.45, 1, 0.3)', range: 12.9 },
    { id: 'spines', t: ['Spines (stab from afar)', 'Púas (pinchan de lejos)'], dmg: 'RangedStab', amount: 10, radius: 0, explosive: false, color: '(0.9, 0.85, 0.75)', range: 19.9 },
    { id: 'lightning', t: ['Lightning burst (EMP)', 'Descarga eléctrica (EMP)'], dmg: 'EMP', amount: 20, radius: 2.4, explosive: true, color: '(0.4, 0.8, 1)', range: 17.9 },
  ],
  TAGS: ['Gun', 'MechanoidGunLight', 'MechanoidGunMedium', 'MechanoidGunHeavy', 'MedievalMeleeBasic', 'NeolithicRangedBasic', 'NeolithicMeleeBasic', 'SpacerGun', 'GunHeavy'],

  // The race's kinds (the PawnKindDefs that use it) with what they have.
  kinds() {
    const L = Builder.links || {};
    return (L.kinds || []).map(k => {
      const n = (Overview.nodes || []).find(m => m.defName === k.defName);
      return { defName: k.defName, label: k.label, node: n };
    }).filter(k => k.node);
  },
  async kindInfo(k) {
    const doc = new DOMParser().parseFromString(await api.read(k.node.file), 'text/xml');
    const e = [...doc.documentElement.children].find(x => [...x.children].some(c => c.tagName === 'defName' && c.textContent.trim() === k.defName));
    const list = (n) => [...([...(e?.children || [])].find(c => c.tagName === n)?.children || [])].map(c => c.textContent.trim());
    return { abilities: list('abilities'), weaponTags: list('weaponTags'), weaponMoney: [...(e?.children || [])].find(c => c.tagName === 'weaponMoney')?.textContent.trim() };
  },
  raceInfo(d) {
    const v = Builder.view;
    const verbs = v.find(d.root, 'verbs');
    const own = (verbs?.children || []).filter(li => (li.children || []).some(x => x.name === 'verbClass' && /Shoot|Spray|Beam/.test(x.value || '')));
    const intel = v.find(d.root, 'race/intelligence');
    return { shots: own, toolUser: (intel?.present ? intel.value : intel?.inherited) === 'ToolUser' };
  },

  async render(card, d) {
    const kinds = CreatureAI.kinds();
    const race = CreatureAI.raceInfo(d);
    if (!kinds.length) { card.appendChild(el('div', 'small bad', t('cr.noKind'))); return; }
    // abilities, per kind
    for (const k of kinds) {
      const info = await CreatureAI.kindInfo(k);
      const box = el('div', 'crbox'); box.dataset.kind = k.defName;
      box.appendChild(el('div', 'crhead', t('cr.abilitiesOf', { kind: k.label || k.defName })));
      for (const a of info.abilities) {
        const r = el('div', 'crrow');
        const own = (Overview.nodes || []).some(m => m.defName === a);
        const link = el('a', '', a); link.href = '#';
        link.onclick = (ev) => { ev.preventDefault(); if (own) Builder.select(a); };
        const x = el('button', 'mini fdel', '×');
        x.onclick = async () => { await FormView.applyToFile(k.node.file, k.defName, [{ op: 'removeItem', path: 'abilities', value: a }]); await CreatureAI.regen(d); };
        r.append(link, x);
        box.appendChild(r);
      }
      if (!info.abilities.length) box.appendChild(el('div', 'small dim', t('cr.noAbilities')));
      const add = el('button', 'mini', t('cr.addAbility')); add.dataset.key = 'cr#addAbility#' + k.defName;
      add.onclick = () => CreatureAI.abilityMenu(add, d, k);
      box.appendChild(add);
      // weapons like mechanoids
      const wl = el('label', 'small crline'); const wc = el('input'); wc.type = 'checkbox'; wc.checked = race.toolUser && info.weaponTags.length > 0; wc.dataset.key = 'cr#weapons#' + k.defName;
      wc.onchange = () => CreatureAI.setWeapons(d, k, wc.checked);
      wl.append(wc, ' ' + t('cr.weapons'));
      box.appendChild(wl);
      if (wc.checked) {
        const tags = el('input'); tags.type = 'text'; tags.value = info.weaponTags.join(', '); tags.dataset.key = 'cr#tags#' + k.defName; tags.title = t('cr.tagsHelp');
        const dl = el('datalist'); dl.id = 'crTags'; for (const tg of CreatureAI.TAGS) dl.appendChild(opt(tg, tg)); tags.setAttribute('list', 'crTags');
        tags.onchange = async () => {
          const want = tags.value.split(',').map(s => s.trim()).filter(Boolean);
          const ops = [{ op: 'remove', path: 'weaponTags' }]; for (const w of want) ops.push({ op: 'addItem', path: 'weaponTags', value: w });
          await FormView.applyToFile(k.node.file, k.defName, ops); await CreatureAI.regen(d);
        };
        const r = el('div', 'crrow'); r.append(el('span', 'small', t('cr.tags')), tags, dl);
        box.appendChild(r);
      }
      card.appendChild(box);
    }
    // an attack built into the body (race verbs)
    const sl = el('label', 'small crline'); const sc = el('input'); sc.type = 'checkbox'; sc.checked = race.shots.length > 0; sc.dataset.key = 'cr#bodyShot';
    sc.onchange = () => CreatureAI.setBodyShot(d, sc.checked);
    sl.append(sc, ' ' + t('cr.bodyShot'));
    card.appendChild(sl);
    for (const li of race.shots) for (const f of ['defaultProjectile', 'range', 'minRange', 'warmupTime', 'defaultCooldownTime', 'burstShotCount']) { const x = Builder.view.find(li, f); if (x) card.appendChild(Builder.view.row(x)); }
    card.appendChild(el('div', 'small dim', t('cr.help')));
  },

  abilityMenu(anchor, d, k) {
    Builder.closeMenus();
    const m = el('div', 'bmenu'); m.id = 'crMenu';
    m.appendChild(el('div', 'bpgroup', t('cr.newAbility')));
    for (const s of CreatureAI.SHOTS) {
      const it = el('div', 'bmitem', Builder.tx(s.t)); it.dataset.shot = s.id;
      it.onclick = () => { m.remove(); CreatureAI.newShot(d, k, s); };
      m.appendChild(it);
    }
    m.appendChild(el('div', 'bpgroup', t('cr.existing')));
    const ex = el('div', 'bmitem', t('cr.pickAbility')); ex.dataset.shot = 'pick';
    ex.onclick = async () => { m.remove(); const a = await Builder.pickDef('ability', 'psycast'); if (a) await CreatureAI.giveAbility(d, k, a); };
    m.appendChild(ex);
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(); m.style.left = Math.min(r.left, window.innerWidth - 300) + 'px'; m.style.top = Math.min(r.bottom + 2, window.innerHeight - 260) + 'px';
    setTimeout(() => document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }), 0);
    return m;
  },
  shotXml(s) {
    return [`  <AbilityDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <iconPath>UI/Commands/FireAtWill</iconPath>
    <cooldownTicksRange>300</cooldownTicksRange>
    <aiCanUse>true</aiCanUse>
    <verbProperties>
      <verbClass>Verb_AbilityShoot</verbClass>
      <warmupTime>0.6</warmupTime>
      <range>${s.range}</range>
      <defaultProjectile>{P}_{N}Shot</defaultProjectile>
      <ai_IsWeapon>false</ai_IsWeapon>
    </verbProperties>
  </AbilityDef>`, `  <ThingDef ParentName="BaseBullet">
    <defName>{P}_{N}Shot</defName>
    <label>{L}</label>${s.explosive ? '\n    <thingClass>Projectile_Explosive</thingClass>' : ''}
    <graphicData>
      <texPath>Things/Projectile/Bullet_Small</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <color>${s.color}</color>
      <drawSize>1.4</drawSize>
    </graphicData>
    <projectile>
      <damageDef>${s.dmg}</damageDef>
      <damageAmountBase>${s.amount}</damageAmountBase>${s.radius ? `\n      <explosionRadius>${s.radius}</explosionRadius>` : ''}
      <speed>45</speed>
    </projectile>
  </ThingDef>`];
  },
  async newShot(d, k, s) {
    const keep = Builder.sel;
    const tp = { id: 'creatureShot', file: 'CreatureAbilities', xml: CreatureAI.shotXml(s) };
    const label = Builder.tx(s.t).replace(/\s*\(.*\)$/, '').toLowerCase();
    const made = await Builder.create(tp, label, Builder.tx(s.t));
    await Builder.select(keep);
    return CreatureAI.giveAbility(d, k, made);
  },
  async giveAbility(d, k, a) {
    await FormView.applyToFile(k.node.file, k.defName, [{ op: 'addItem', path: 'abilities', value: a }]);
    return CreatureAI.regen(d);
  },
  async setWeapons(d, k, on) {
    const ops = on ? [{ op: 'set', path: 'race/intelligence', value: 'ToolUser' }] : [];
    if (on) await Builder.edit(ops);
    const kops = on ? [{ op: 'remove', path: 'weaponTags' }, { op: 'addItem', path: 'weaponTags', value: 'MechanoidGunMedium' }, { op: 'set', path: 'weaponMoney', value: '9999~9999' }]
      : [{ op: 'remove', path: 'weaponTags' }, { op: 'remove', path: 'weaponMoney' }];
    await FormView.applyToFile(k.node.file, k.defName, kops);
    if (!on && !(await CreatureAI.anyWeapons(d))) await Builder.edit([{ op: 'remove', path: 'race/intelligence' }]);
    return CreatureAI.regen(d);
  },
  async anyWeapons(d) { for (const k of CreatureAI.kinds()) if ((await CreatureAI.kindInfo(k)).weaponTags.length) return true; return false; },
  // the built-in attack shoots its own projectile (made with it, like a fire spit's)
  async setBodyShot(d, on) {
    if (!on) {
      const race = CreatureAI.raceInfo(d);
      await Builder.edit(race.shots.map(li => ({ op: 'remove', path: li.path })).reverse());
      return CreatureAI.regen(d);
    }
    const keep = Builder.sel;
    const s = CreatureAI.SHOTS[2];
    const tp = { id: 'bodyShot', file: 'CreatureAbilities', xml: [CreatureAI.shotXml(s)[1].replace(/\{N\}Shot/g, '{N}')] };
    const proj = await Builder.create(tp, (Builder.desc.label || 'creature') + ' spine', 'A spine shot from the body.');
    await Builder.select(keep);
    const vb = Builder.view.find(Builder.desc.root, 'verbs');
    const idx = vb && vb.present ? (vb.children || []).length : 0;
    await Builder.edit([{ op: 'addItem', path: 'verbs', value: '' },
      { op: 'set', path: `verbs/li[${idx}]/verbClass`, value: 'Verb_Shoot' }, { op: 'set', path: `verbs/li[${idx}]/defaultProjectile`, value: proj },
      { op: 'set', path: `verbs/li[${idx}]/range`, value: '18.9' }, { op: 'set', path: `verbs/li[${idx}]/warmupTime`, value: '1' },
      { op: 'set', path: `verbs/li[${idx}]/defaultCooldownTime`, value: '2.5' }, { op: 'set', path: `verbs/li[${idx}]/burstShotCount`, value: '1' }]);
    return CreatureAI.regen(d);
  },

  // Writes (or removes) Defs/CreatureAI_<Kind>.xml and Patches/CreatureAI_<Kind>.xml for every kind of the creature.
  async regen(d) {
    await Builder.reload();
    d = Builder.desc;
    const race = CreatureAI.raceInfo(d);
    for (const k of CreatureAI.kinds()) {
      const info = await CreatureAI.kindInfo(k);
      const defFile = S.project + '\\Defs\\CreatureAI_' + k.defName + '.xml', patchFile = S.project + '\\Patches\\CreatureAI_' + k.defName + '.xml';
      const fight = race.shots.length > 0 || (race.toolUser && info.weaponTags.length > 0);
      if (!info.abilities.length && !fight) { await api.deleteFile(defFile); await api.deleteFile(patchFile); continue; }
      const nodes = (ind) => [
        ...info.abilities.map(a => `${ind}<li Class="JobGiver_AIAbilityFight">\n${ind}  <ability>${a}</ability>\n${ind}  <targetAcquireRadius>30</targetAcquireRadius>\n${ind}  <targetKeepRadius>35</targetKeepRadius>\n${ind}  <skipIfCantTargetNow>true</skipIfCantTargetNow>\n${ind}</li>`),
        ...(fight ? [`${ind}<li Class="JobGiver_AIFightEnemies">\n${ind}  <targetAcquireRadius>30</targetAcquireRadius>\n${ind}  <targetKeepRadius>35</targetKeepRadius>\n${ind}</li>`] : []),
      ].join('\n');
      await api.write(defFile, `<?xml version="1.0" encoding="utf-8"?>\n<Defs>\n\n  <!-- Made by RW-mod studio: ${k.defName} uses its abilities${fight ? ' and ranged attacks' : ''} when it fights (the game's own job givers). Changed again from the creature's panel. -->\n  <ThinkTreeDef>\n    <defName>${k.defName}_CombatAI</defName>\n    <insertTag>Animal_PreMain</insertTag>\n    <insertPriority>100</insertPriority>\n    <thinkRoot Class="ThinkNode_ConditionalPawnKind">\n      <pawnKind>${k.defName}</pawnKind>\n      <subNodes>\n${nodes('        ')}\n      </subNodes>\n    </thinkRoot>\n  </ThinkTreeDef>\n\n</Defs>\n`);
      await api.write(patchFile, `<?xml version="1.0" encoding="utf-8"?>\n<Patch>\n\n  <!-- Made by RW-mod studio: an angry (manhunter) ${k.defName} uses them too, before biting. -->\n  <Operation Class="PatchOperationInsert">\n    <xpath>Defs/ThinkTreeDef//li[@Class="JobGiver_Manhunter"]</xpath>\n    <value>\n      <li Class="ThinkNode_ConditionalPawnKind">\n        <pawnKind>${k.defName}</pawnKind>\n        <subNodes>\n${nodes('          ')}\n        </subNodes>\n      </li>\n    </value>\n  </Operation>\n\n</Patch>\n`);
    }
    if (typeof refreshTree === 'function') refreshTree();
    await Builder.afterChange(Builder.sel);
    return true;
  },
};
