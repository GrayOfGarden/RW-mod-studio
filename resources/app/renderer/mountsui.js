// MOUNTS in the builder (runtime: brain/data/studioevents/Mounts.cs, optional harmony/MountDraw.cs).
//  - 🐎 "Can be ridden" on any animal of the project: speed, who rides, training, Animals skill, rider size, riding to
//    far work, the jobs they keep riding for, fights enemies next to it, how it is drawn; the "Use Harmony" switch (the
//    mod then needs the Harmony mod and riders are drawn sitting on their mounts).
//  - "＋ Add" -> Vehicles and machines -> "A game animal can be ridden" (a patch on any animal of the game or a mod) and
//    "Vehicle as a creature" (a creature that only moves when someone drives it: health, fuel, the same mount job).
//  - The shared defs: the two jobs and the map areas "No vehicles or mounts" / "Vehicle parking" (Zone menu).
'use strict';

const MOUNTS = {
  KEEP: ['Battle', 'Hunting', 'Fleeing', 'Hauling', 'Penning'],
  async ensureShared(P) {
    const NS = await StudioEventsUI.namespace();
    const jf = `${S.project}\\Defs\\StudioShared_Mounts.xml`;
    const old = (await api.exists(jf)) ? await api.read(jf) : '';
    if (!/StudioVehicleLight/.test(old)) await api.write(jf, `<?xml version="1.0" encoding="utf-8"?>
<!-- Shared by the Studio's mounts (written once). -->
<Defs>
  <JobDef>
    <defName>${P}_Mount</defName>
    <driverClass>${NS}.JobDriver_StudioMount</driverClass>
    <reportString>getting on TargetA.</reportString>
  </JobDef>
  <JobDef>
    <defName>${P}_Mounted</defName>
    <driverClass>${NS}.JobDriver_StudioMounted</driverClass>
    <reportString>carrying TargetA.</reportString>
    <casualInterruptible>false</casualInterruptible>
  </JobDef>
  <JobDef>
    <defName>${P}_WaitForRider</defName>
    <driverClass>${NS}.JobDriver_StudioWaitForRider</driverClass>
    <reportString>waiting for TargetA.</reportString>
  </JobDef>
  <JobDef>
    <defName>${P}_RepairVehicle</defName>
    <driverClass>${NS}.JobDriver_StudioRepairVehicle</driverClass>
    <reportString>repairing TargetA.</reportString>
  </JobDef>
  <JobDef>
    <defName>${P}_PutSaddle</defName>
    <driverClass>${NS}.JobDriver_StudioSaddle</driverClass>
    <reportString>putting TargetA on TargetB.</reportString>
  </JobDef>
  <ThingDef>
    <defName>${NS}_StudioVehicleLight</defName>
    <label>vehicle light</label>
    <thingClass>${NS}.StudioMovingLight</thingClass>
    <category>Ethereal</category>
    <tickerType>Never</tickerType>
    <useHitPoints>false</useHitPoints>
    <selectable>false</selectable>
    <drawerType>None</drawerType>
    <altitudeLayer>MoteOverhead</altitudeLayer>
    <comps>
      <li Class="CompProperties_Glower">
        <glowRadius>7</glowRadius>
        <glowColor>(255,240,200,0)</glowColor>
      </li>
    </comps>
  </ThingDef>
  <JobDef>
    <defName>${P}_PhaseTo</defName>
    <driverClass>${NS}.JobDriver_StudioPhaseTo</driverClass>
    <reportString>passing through walls.</reportString>
  </JobDef>
  <WorkGiverDef>
    <defName>${P}_RepairVehicle</defName>
    <label>repair vehicles</label>
    <giverClass>${NS}.WorkGiver_StudioRepairVehicle</giverClass>
    <workType>Crafting</workType>
    <verb>repair</verb>
    <gerund>repairing</gerund>
    <priorityInType>20</priorityInType>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
  </WorkGiverDef>
</Defs>
`);
    for (const [lang, word] of [['English', 'Parts'], ['Spanish (Español)', 'Piezas']]) {
      const kf = `${S.project}\\Languages\\${lang}\\Keyed\\StudioVehicles.xml`;
      if (!(await api.exists(kf))) await api.write(kf, `<?xml version="1.0" encoding="utf-8"?>\n<LanguageData>\n  <StudioTab_Parts>${word}</StudioTab_Parts>\n</LanguageData>\n`);
    }
    const af = `${S.project}\\Patches\\StudioShared_VehicleAreas.xml`;
    if (!(await api.exists(af))) await api.write(af, `<?xml version="1.0" encoding="utf-8"?>
<!-- The map areas of the Studio's vehicles and mounts, in the Zone menu (written once). -->
<Patch>
  <Operation Class="PatchOperationAdd">
    <xpath>Defs/DesignationCategoryDef[defName="Zone"]/specialDesignatorClasses</xpath>
    <value>
      <li>${NS}.Designator_StudioNoVehiclesExpand</li>
      <li>${NS}.Designator_StudioNoVehiclesClear</li>
      <li>${NS}.Designator_StudioParkingExpand</li>
      <li>${NS}.Designator_StudioParkingClear</li>
    </value>
  </Operation>
</Patch>
`);
  },
  // ---- the "Use Harmony" switch: About.xml needs (and loads after) the Harmony mod ----
  async aboutPath() { return `${S.project}\\About\\About.xml`; },
  async harmonyOn() { try { return /brrainz\.harmony/i.test(await api.read(await MOUNTS.aboutPath())); } catch (e) { return false; } },
  async setHarmony(on) {
    const f = await MOUNTS.aboutPath();
    let x = await api.read(f);
    if (on && !/brrainz\.harmony/i.test(x)) {
      const dep = `    <li>\n      <packageId>brrainz.harmony</packageId>\n      <displayName>Harmony</displayName>\n      <steamWorkshopUrl>steam://url/CommunityFilePage/2009463077</steamWorkshopUrl>\n      <downloadUrl>https://github.com/pardeike/HarmonyRimWorld/releases/latest</downloadUrl>\n    </li>\n`;
      if (/<modDependencies>/.test(x)) x = x.replace(/<modDependencies>\s*\n?/, (m) => m.replace(/\s*$/, '') + '\n' + dep);
      else x = x.replace(/<\/ModMetaData>/, `  <modDependencies>\n${dep}  </modDependencies>\n</ModMetaData>`);
      if (/<loadAfter>/.test(x)) x = x.replace(/<loadAfter>\s*\n?/, (m) => m.replace(/\s*$/, '') + '\n    <li>brrainz.harmony</li>\n');
      else x = x.replace(/<\/ModMetaData>/, `  <loadAfter>\n    <li>brrainz.harmony</li>\n  </loadAfter>\n</ModMetaData>`);
    }
    if (!on) {
      x = x.replace(/\s*<li>\s*<packageId>brrainz\.harmony<\/packageId>[\s\S]*?<\/li>/i, '').replace(/\s*<li>brrainz\.harmony<\/li>/i, '');
      x = x.replace(/\s*<modDependencies>\s*<\/modDependencies>/, '').replace(/\s*<loadAfter>\s*<\/loadAfter>/, '');
    }
    await api.write(f, x);
    await StudioEventsUI.build();
  },
  harmonyRow(card) {
    const r = AR.row(card, t('mt.harmony'));
    const c = el('input'); c.type = 'checkbox'; c.dataset.key = 'mt#harmony'; c.disabled = true;
    MOUNTS.harmonyOn().then(on => { c.checked = on; c.disabled = false; });
    c.onchange = async () => { c.disabled = true; await MOUNTS.setHarmony(c.checked); c.disabled = false; Builder.render(); };
    r.append(c, el('span', 'small dim', t('mt.harmonyHelp')));
  },

  // ---- 🐎 can be ridden ----
  idx(e) { return AR.compIndex(e, 'CompProperties_StudioMount'); },
  card(card) {
    const e = AR.el();
    const k = MOUNTS.idx(e);
    if (k < 0) return;
    const x = AR.kids(AR.child(e, 'comps'))[k];
    const P = `comps/li[${k}]/`;
    const n = (f, ph, key, w) => AR.num(AR.val(x, f), ph, 'mt#' + key, (v) => AR.set(P + f, v), w);
    AR.row(card, t('mt.speed'), n('speed', '0', 'speed'), t('mt.speedHelp'), n('speedFactor', '1', 'factor'), t('mt.factor'));
    AR.row(card, t('mt.who'), AR.sel(['Colonists', 'Faction', 'Anyone'].map(v => [v, t('mt.who.' + v)]), AR.val(x, 'who') || 'Colonists', 'mt#who', (v) => AR.set(P + 'who', v === 'Colonists' ? '' : v)));
    const tr = StudioEventsUI.defInput('TrainableDef', AR.val(x, 'training') || '', (v) => AR.set(P + 'training', v)); tr.dataset.key = 'mt#training';
    AR.row(card, t('mt.training'), tr, t('mt.trainingHelp'));
    AR.row(card, t('mt.skill'), n('minAnimals', '0', 'skill'), t('mt.size'), n('maxRiderSize', '0', 'size'));
    AR.row(card, t('rd.autoUse'), AR.check(AR.val(x, 'autoUse') !== 'false', 'mt#auto', (on) => AR.set(P + 'autoUse', on ? '' : 'false')), n('autoMinCells', '30', 'minCells'), t('rd.cells'), n('autoMaxWalk', '25', 'maxWalk'), t('rd.maxWalk'));
    MOUNTS.keepRow(card, x, P + 'keepFor', 'mt');
    AR.row(card, t('mt.fights'), AR.check(AR.val(x, 'fights') !== 'false', 'mt#fights', (on) => AR.set(P + 'fights', on ? '' : 'false')), t('mt.fightsHelp'));
    AR.row(card, t('mt.lower'), n('mountDrawLower', '0.22', 'lower'), t('mt.lowerHelp'));
    AR.row(card, t('mt.offset'), AR.num((PreviewWS.vec(AR.val(x, 'riderOffset'), [0, 0, 0.32]))[2], '0.32', 'mt#offset', (v) => AR.set(P + 'riderOffset', `(0, 0, ${v || 0.32})`)), t('mt.offsetHelp'));
    AR.row(card, t('mt.under'), AR.check(AR.val(x, 'drawUnderRider') !== 'false', 'mt#under', (on) => AR.set(P + 'drawUnderRider', on ? '' : 'false')));
    if (AR.compIndex(e, 'CompProperties_Refuelable') >= 0) AR.row(card, t('fu.perCell'), n('fuelPerCell', '0', 'fuel'));
    AR.row(card, t('mt.waits'), AR.check(AR.val(x, 'waitsForRider') !== 'false', 'mt#waits', (on) => AR.set(P + 'waitsForRider', on ? '' : 'false')), t('mt.waitsHelp'));
    AR.row(card, t('mt.enemy'), n('enemyChance', '0', 'enemy'), t('rd.chanceHelp'), n('enemyMinPoints', '0', 'enemyPoints'), t('mt.enemyPoints'), n('enemyMaxPerRaid', '3', 'enemyMax'), t('mt.enemyMax'));
    MOUNTS.harmonyRow(card);
    card.appendChild(el('div', 'small dim', t('mt.help')));
  },
  // T3: the jobs they keep riding / driving for (missing list = all five)
  keepRow(card, x, path, kp) {
    const list = AR.child(x, path.split('/').pop());
    const on = list ? AR.kids(list).map(li => li.textContent.trim()) : MOUNTS.KEEP.slice();
    const r = AR.row(card, t('mt.keep'));
    for (const k of MOUNTS.KEEP) {
      const l = el('label', 'small');
      l.append(AR.check(on.includes(k), `${kp}#keep#${k}`, (c) => {
        const next = c ? [...new Set([...on, k])] : on.filter(z => z !== k);
        const ops = [{ op: 'remove', path }];
        if (next.length) { ops.push({ op: 'set', path, value: '' }); for (const z of next) ops.push({ op: 'addItem', path, value: z }); }
        else ops.push({ op: 'set', path, value: '' });   // an empty list: they never keep riding
        return Builder.edit(ops);
      }), ' ' + t('mt.keep.' + k) + ' ');
      r.appendChild(l);
    }
  },
  async addCard() {
    const ns = await StudioEventsUI.namespace();
    const r = await Builder.edit([{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioMount' }, { op: 'set', path: 'comps/li[last]/speedFactor', value: '1.2' }]);
    await MOUNTS.ensureShared(await Builder.prefix());
    await StudioEventsUI.build();
    return r;
  },

  // ---- "A game animal can be ridden": a patch on an animal of the game or of a mod ----
  async rideGameAnimal() {
    const kinds = await api.brain('defsOfType', { type: 'PawnKindDef', xml: false }).catch(() => []);
    const items = kinds.map(k => ({ defName: k.defName, label: (k.label || k.defName), from: { source: k.official ? 'game' : 'mod', mod: k.mod } }));
    const it = await Builder.pick(t('mt.pickAnimal'), items);
    if (!it || it.create) return null;
    const one = (await api.brain('defsOfType', { type: 'PawnKindDef', xml: true, only: it.defName }))[0];
    const race = (/<race>([^<]+)<\/race>/.exec(one?.xml || '') || [])[1];
    if (!race) { $('stLibrary').textContent = t('mt.noRace'); return null; }
    return MOUNTS.patchRace(race, it.from?.source === 'mod' ? it.from.mod : null);
  },
  async patchRace(race, modName) {
    const P = await Builder.prefix(); const NS = await StudioEventsUI.namespace();
    const comp = `<li Class="${NS}.CompProperties_StudioMount">\n          <speedFactor>1.2</speedFactor>\n          <enemyChance>0.1</enemyChance>\n          <enemyMinPoints>300</enemyMinPoints>\n        </li>`;
    const op = `  <Operation Class="PatchOperationConditional">
    <xpath>Defs/ThingDef[defName="${race}"]/comps</xpath>
    <nomatch Class="PatchOperationAdd">
      <xpath>Defs/ThingDef[defName="${race}"]</xpath>
      <value>
        <comps>
        ${comp}
        </comps>
      </value>
    </nomatch>
    <match Class="PatchOperationAdd">
      <xpath>Defs/ThingDef[defName="${race}"]/comps</xpath>
      <value>
        ${comp}
      </value>
    </match>
  </Operation>`;
    // a mod's animal: only when that mod is loaded
    const wrapped = modName ? `  <Operation Class="PatchOperationFindMod">\n    <mods>\n      <li>${modName}</li>\n    </mods>\n    <match Class="PatchOperationSequence">\n      <operations>\n${op.replace(/^  <Operation/, '        <li').replace(/<\/Operation>$/, '</li>').split('\n').map((l, i) => i ? '    ' + l : l).join('\n')}\n      </operations>\n    </match>\n  </Operation>` : op;
    const f = `${S.project}\\Patches\\Mounts_${race}.xml`;
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- ${race} can be ridden (Studio mounts). Change its numbers here: speed, who, training... -->\n<Patch>\n${wrapped}\n</Patch>\n`);
    await MOUNTS.ensureShared(P);
    await StudioEventsUI.build();
    await Builder.afterChange(null);
    $('stLibrary').textContent = t('mt.patched', { race, file: 'Patches\\Mounts_' + race + '.xml' });
    return f;
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
Object.assign(window.BUILD_SPECIALS, {
  mountCard: { has: () => MOUNTS.idx(AR.el()) >= 0, add: () => MOUNTS.addCard(), render: (card) => MOUNTS.card(card) },
  // the vehicle's T2-T5 settings (keep driving for, ramming, areas)
  vehRules: {
    has: () => WhenUI.extIndex(AR.el(), 'ModExtension_StudioVehicle') >= 0,
    render: (card) => {
      const e = AR.el(); const k = WhenUI.extIndex(e, 'ModExtension_StudioVehicle');
      const x = AR.kids(AR.child(e, 'modExtensions'))[k]; const P = `modExtensions/li[${k}]/`;
      MOUNTS.keepRow(card, x, P + 'keepFor', 'vr');
      AR.row(card, t('vr.ram'), AR.num(AR.val(x, 'ramDamage'), '0', 'vr#ram', (v) => AR.set(P + 'ramDamage', v)), t('vr.ramHelp'));
      card.appendChild(el('div', 'small dim', t('vr.help')));
    },
  },
});
window.BUILD_CAPS.push(
  { id: 'mountCard', g: 'animal', special: 'mountCard', t: ['🐎 Can be ridden (like Giddy-Up): speed, who, training, keeps riding for, fights', '🐎 Se puede montar (como Giddy-Up): velocidad, quién, entrenamiento, sigue montado para, pelea'], kinds: ['animal'] },
  { id: 'vehRules', g: 'worn', special: 'vehRules', t: ['🚦 Driving rules: keep driving for, ramming, areas, getting out', '🚦 Reglas al conducir: sigue conduciendo para, embestir, zonas, bajarse'], kinds: ['apparel', 'item'] },
);

// ---- templates ----
window.BUILD_TEMPLATES.push(
  { id: 'rideGameAnimal', cat: 'machines', icon: '🐎', t: ['A game (or mod) animal can be ridden', 'Un animal del juego (o de un mod) se puede montar'],
    d: ['Pick any animal (a horse, a muffalo, one of a mod): a patch makes it rideable like Giddy-Up. Colonists ride it to far work, keep riding in battle, hunting, fleeing, hauling and penning, and it fights enemies next to it.', 'Elige cualquier animal (un caballo, un muffalo, uno de un mod): un parche lo hace montable como en Giddy-Up. Los colonos lo montan para ir a trabajos lejanos, siguen montados en combate, caza, huida, acarreo y al llevar animales al corral, y pelea contra enemigos a su lado.'],
    label: ['horse', 'caballo'], file: 'Mounts', xml: [''], run: () => MOUNTS.rideGameAnimal() },
  { id: 'vehicleEntity', cat: 'machines', icon: '🚙', t: ['Vehicle as a creature (only moves when driven)', 'Vehículo como criatura (solo se mueve si lo conducen)'],
    d: ['A vehicle that is a creature, not worn: it stands parked by itself, a colonist rides it like a mount (right-click → Ride), it has its own health and burns fuel (chemfuel 1 each). Made at the machining table as a kit that stands up as the vehicle.', 'Un vehículo que es una criatura, no se lleva puesto: se queda aparcado solo, un colono lo monta como una montura (clic derecho → Montar), tiene su propia salud y quema combustible (quimiocombustible 1 cada uno). Se hace en la mesa de maquinaria como un kit que se levanta como el vehículo.'],
    label: ['amber buggy', 'buggy ámbar'], file: 'VehicleCreatures',
    after: async (main, P, N) => { await VehiclesUI.ensureShared(P); await MOUNTS.ensureShared(P); await VehicleArt.make('car', `Things/${P}/Vehicles/${N}`, '#3a7a5a', true); await VehicleArt.make('car', `Things/${P}/Vehicles/${N}Kit`, '#3a7a5a', false); },
    xml: [`  <ThingDef ParentName="AnimalThingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <statBases>
      <MoveSpeed>1</MoveSpeed>
      <MarketValue>1500</MarketValue>
      <ComfyTemperatureMin>-100</ComfyTemperatureMin>
      <ComfyTemperatureMax>200</ComfyTemperatureMax>
      <ArmorRating_Sharp>0.4</ArmorRating_Sharp>
      <ArmorRating_Blunt>0.3</ArmorRating_Blunt>
      <Flammability>0.3</Flammability>
      <ToxicResistance>1</ToxicResistance>
      <Wildness>0</Wildness>
    </statBases>
    <race>
      <body>MechanicalCentipede</body>
      <fleshType>Mechanoid</fleshType>
      <needsRest>false</needsRest>
      <foodType>None</foodType>
      <hasGenders>false</hasGenders>
      <intelligence>Animal</intelligence>
      <trainability>None</trainability>
      <baseBodySize>2</baseBodySize>
      <baseHealthScale>2.5</baseHealthScale>
      <lifeExpectancy>1000</lifeExpectancy>
      <thinkTreeMain>{P}_{N}Parked</thinkTreeMain>
      <bloodDef IsNull="True" />
      <lifeStageAges>
        <li>
          <def>AnimalAdult</def>
          <minAge>0</minAge>
        </li>
      </lifeStageAges>
      <soundMeleeHitPawn>Pawn_Melee_MechanoidBash_HitPawn</soundMeleeHitPawn>
      <soundMeleeHitBuilding>Pawn_Melee_MechanoidBash_HitBuilding</soundMeleeHitBuilding>
      <soundMeleeMiss>Pawn_Melee_MechanoidBash_Miss</soundMeleeMiss>
    </race>
    <butcherProducts>
      <Steel>40</Steel>
      <ComponentIndustrial>2</ComponentIndustrial>
    </butcherProducts>
    <inspectorTabs>
      <li>{NS}.ITab_StudioVehicleParts</li>
    </inspectorTabs>
    <tools>
      <li>
        <label>bumper</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>14</power>
        <cooldownTime>2.5</cooldownTime>
      </li>
    </tools>
    <comps>
      <li Class="{NS}.CompProperties_StudioMount">
        <speed>9</speed>
        <fights>false</fights>
        <fuelPerCell>0.04</fuelPerCell>
        <mountDrawLower>0.1</mountDrawLower>
      </li>
      <li Class="{NS}.CompProperties_StudioVehicleParts">
        <parts>
          <li>
            <thing>Steel</thing>
            <count>60</count>
          </li>
          <li>
            <thing>Plasteel</thing>
            <count>10</count>
          </li>
          <li>
            <thing>ComponentIndustrial</thing>
            <count>4</count>
          </li>
        </parts>
        <damagePerPart>8</damagePerPart>
        <slowestSpeed>0.35</slowestSpeed>
        <workPerPart>300</workPerPart>
      </li>
      <li Class="CompProperties_Refuelable">
        <fuelCapacity>60</fuelCapacity>
        <fuelFilter>
          <thingDefs />
        </fuelFilter>
        <initialFuelPercent>1</initialFuelPercent>
        <autoRefuelPercent>0.4</autoRefuelPercent>
        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>
        <showFuelGizmo>true</showFuelGizmo>
        <fuelLabel>Fuel</fuelLabel>
        <fuelGizmoLabel>Fuel</fuelGizmoLabel>
      </li>
    </comps>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioFuel">
        <sources>
          <li>
            <thing>Chemfuel</thing>
            <amount>1</amount>
          </li>
        </sources>
      </li>
    </modExtensions>
  </ThingDef>`, `  <PawnKindDef ParentName="AnimalKindBase">
    <defName>{P}_{N}Kind</defName>
    <label>{L}</label>
    <race>{P}_{N}</race>
    <combatPower>60</combatPower>
    <ecoSystemWeight>0</ecoSystemWeight>
    <lifeStages>
      <li>
        <bodyGraphicData>
          <texPath>Things/{P}/Vehicles/{N}</texPath>
          <graphicClass>Graphic_Multi</graphicClass>
          <drawSize>2.6</drawSize>
        </bodyGraphicData>
      </li>
    </lifeStages>
  </PawnKindDef>`, `  <ThinkTreeDef>
    <defName>{P}_{N}Parked</defName>
    <thinkRoot Class="ThinkNode_Priority">
      <subNodes>
        <li Class="JobGiver_Idle">
          <ticks>600</ticks>
        </li>
      </subNodes>
    </thinkRoot>
  </ThinkTreeDef>`, `  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}Kit</defName>
    <label>{L} kit</label>
    <description>The parts of a {L}. Once made it stands up as the vehicle, parked, ready to drive.</description>
    <graphicData>
      <texPath>Things/{P}/Vehicles/{N}Kit</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <tickerType>Rare</tickerType>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>1500</MarketValue>
      <Mass>40</Mass>
      <WorkToMake>25000</WorkToMake>
    </statBases>
    <costList>
      <Steel>160</Steel>
      <ComponentIndustrial>5</ComponentIndustrial>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>TableMachining</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
      <effectWorking>Smith</effectWorking>
      <soundWorking>Recipe_Machining</soundWorking>
    </recipeMaker>
    <thingCategories>
      <li>Manufactured</li>
    </thingCategories>
    <comps>
      <li Class="{NS}.CompProperties_StudioPawnMaker">
        <kind>{P}_{N}Kind</kind>
      </li>
    </comps>
  </ThingDef>`] },
);

// ---- 🔧 parts and repair (vehicle-creatures or any creature), 👻 walks through walls ----
const PARTS = {
  idx: (e) => AR.compIndex(e, 'CompProperties_StudioVehicleParts'),
  card(card) {
    const e = AR.el(); const k = PARTS.idx(e); if (k < 0) return;
    const x = AR.kids(AR.child(e, 'comps'))[k]; const P = `comps/li[${k}]/`;
    AR.kids(AR.child(x, 'parts')).forEach((li, i) => {
      const r = el('div', 'whrow');
      const w = StudioEventsUI.defInput('ThingDef', AR.val(li, 'thing') || '', (v) => AR.set(`${P}parts/li[${i}]/thing`, v)); w.dataset.key = 'pt#thing#' + i;
      const del = el('button', 'mini fdel', '×'); del.dataset.key = 'pt#del#' + i; del.onclick = () => Builder.edit([{ op: 'remove', path: `${P}parts/li[${i}]` }]);
      r.append(w, el('span', 'small dim', t('pt.count')), AR.num(AR.val(li, 'count'), '1', 'pt#count#' + i, (v) => AR.set(`${P}parts/li[${i}]/count`, v)), del);
      card.appendChild(r);
    });
    const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'parts', value: '' }, { op: 'set', path: P + 'parts/li[last]/thing', value: v }, { op: 'set', path: P + 'parts/li[last]/count', value: '5' }])); add.dataset.key = 'pt#add';
    AR.row(card, t('pt.add'), add);
    const n = (f, ph, key) => AR.num(AR.val(x, f), ph, 'pt#' + key, (v) => AR.set(P + f, v));
    AR.row(card, t('pt.perPart'), n('damagePerPart', '10', 'perPart'), t('pt.perPartHelp'));
    AR.row(card, t('pt.slowest'), n('slowestSpeed', '0.35', 'slowest'), t('pt.slowestHelp'));
    AR.row(card, t('pt.work'), n('workPerPart', '400', 'work'), t('pt.workHelp'));
    AR.row(card, t('pt.heal'), AR.check(AR.val(x, 'healOnRepair') !== 'false', 'pt#heal', (on) => AR.set(P + 'healOnRepair', on ? '' : 'false')), t('pt.auto'), AR.check(AR.val(x, 'autoRepair') !== 'false', 'pt#auto', (on) => AR.set(P + 'autoRepair', on ? '' : 'false')));
    card.appendChild(el('div', 'small dim', t('pt.help')));
  },
  async add() {
    const ns = await StudioEventsUI.namespace();
    const ops = [{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioVehicleParts' }];
    for (const [th, c] of [['Steel', '40'], ['ComponentIndustrial', '2']]) ops.push({ op: 'addItem', path: 'comps/li[last]/parts', value: '' }, { op: 'set', path: 'comps/li[last]/parts/li[last]/thing', value: th }, { op: 'set', path: 'comps/li[last]/parts/li[last]/count', value: c });
    ops.push({ op: 'addItem', path: 'inspectorTabs', value: ns + '.ITab_StudioVehicleParts' });
    const r = await Builder.edit(ops);
    await MOUNTS.ensureShared(await Builder.prefix()); await StudioEventsUI.build();
    return r;
  },
};
const PHASE = {
  idx: (e) => WhenUI.extIndex(e, 'ModExtension_StudioPhasing'),
  card(card) {
    const e = AR.el(); const k = PHASE.idx(e); if (k < 0) return;
    const x = AR.kids(AR.child(e, 'modExtensions'))[k]; const P = `modExtensions/li[${k}]/`;
    AR.row(card, t('ph.speed'), AR.num(AR.val(x, 'speedFactor'), '0.8', 'ph#speed', (v) => AR.set(P + 'speedFactor', v)), t('ph.speedHelp'));
    AR.row(card, t('ph.only'), AR.check(AR.val(x, 'onlyWhenBlocked') !== 'false', 'ph#only', (on) => AR.set(P + 'onlyWhenBlocked', on ? '' : 'false')), t('ph.onlyHelp'));
    MOUNTS.harmonyRow(card);
    card.appendChild(el('div', 'small dim', t('ph.help')));
  },
  async add() {
    const ns = await StudioEventsUI.namespace();
    const r = await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioPhasing' }]);
    await MOUNTS.ensureShared(await Builder.prefix()); await StudioEventsUI.build();
    return r;
  },
};
Object.assign(window.BUILD_SPECIALS, {
  partsCard: { has: () => PARTS.idx(AR.el()) >= 0, add: () => PARTS.add(), render: (card) => PARTS.card(card) },
  phaseCard: { has: () => PHASE.idx(AR.el()) >= 0, add: () => PHASE.add(), render: (card) => PHASE.card(card) },
});
window.BUILD_CAPS.push(
  { id: 'partsCard', g: 'animal', special: 'partsCard', t: ['🔧 Parts and repair: materials it is made of, slower when damaged, repaired with them', '🔧 Piezas y reparación: materiales de los que está hecho, más lento al dañarse, se repara con ellos'], kinds: ['animal', 'race'] },
  { id: 'phaseCard', g: 'body', special: 'phaseCard', t: ['👻 Walks through walls (phasing)', '👻 Atraviesa paredes'], kinds: ['animal', 'race'] },
);
