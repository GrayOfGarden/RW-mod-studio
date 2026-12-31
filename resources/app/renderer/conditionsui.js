// WORLD EVENTS YOU SHAPE in the builder (runtime: brain/data/studioevents/Conditions.cs, GameCondition_Studio).
// A world event (GameConditionDef) that darkens the sky (dark enough and outdoor plants stop growing), forces a weather and
// gives pawns under the open sky a thought now and then. The template comes with its thought and its storyteller event
// (IncidentDef); stories and rules start / end it with "Start a world event" / "End a world event".
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'studioCondition', cat: 'events', icon: '🌫', t: ['World event: dark sky, weather, a thought outdoors', 'Evento del mundo: cielo oscuro, clima, un pensamiento al aire libre'],
    d: ['A world event you shape: the sky darkens (plants outdoors stop growing), a weather like fog, and pawns outdoors think something ("it smells like fireworks").', 'Un evento del mundo a tu gusto: el cielo se oscurece (las plantas de fuera dejan de crecer), un clima como niebla, y los personajes al aire libre piensan algo ("huele a fuegos artificiales").'],
    label: ['gunpowder winds', 'vientos de pólvora'], file: 'WorldEvents', xml: [`  <GameConditionDef>
    <defName>{P}_{N}</defName>
    <conditionClass>{NS}.GameCondition_Studio</conditionClass>
    <label>{L}</label>
    <description>{D}</description>
    <endMessage>The {L} are over.</endMessage>
    <canBePermanent>false</canBePermanent>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioCondition">
        <skyGlow>0.4</skyGlow>
        <skyColor>(0.6, 0.52, 0.42)</skyColor>
        <skyStrength>0.85</skyStrength>
        <weather>Fog</weather>
        <outdoorThought>{P}_{N}Smell</outdoorThought>
        <thoughtEveryHours>4</thoughtEveryHours>
      </li>
    </modExtensions>
  </GameConditionDef>`, `  <ThoughtDef>
    <defName>{P}_{N}Smell</defName>
    <durationDays>0.5</durationDays>
    <stackLimit>1</stackLimit>
    <stages>
      <li>
        <label>it smells like fireworks</label>
        <description>The air outside smells of gunpowder.</description>
        <baseMoodEffect>-3</baseMoodEffect>
      </li>
    </stages>
  </ThoughtDef>`, `  <IncidentDef>
    <defName>{P}_{N}Event</defName>
    <label>{L}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>IncidentWorker_MakeGameCondition</workerClass>
    <gameCondition>{P}_{N}</gameCondition>
    <durationDays>10~20</durationDays>
    <letterLabel>{L}</letterLabel>
    <letterText>{D}</letterText>
    <baseChance>0.2</baseChance>
    <minRefireDays>30</minRefireDays>
  </IncidentDef>`] },
);

const ConditionsUI = {
  render(card, d) {
    const e = BodyNodes.defElement();
    const me = e && [...e.children].find(c => c.tagName === 'modExtensions');
    const x = me && [...me.children].find(c => /ModExtension_StudioCondition$/.test(c.getAttribute('Class') || ''));
    if (!x) { card.appendChild(el('div', 'small dim', t('cd.notStudio'))); return; }
    const P = 'modExtensions/li[0]/';
    const val = (n) => TabsUI.val(x, n);
    const set = (f, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path: P + f } : { op: 'set', path: P + f, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const num = (f, label, ph, step) => { const i = el('input'); i.type = 'number'; i.step = step || '0.05'; i.value = val(f); i.placeholder = ph; i.style.width = '72px'; i.dataset.key = 'cd#' + f; i.onchange = () => set(f, i.value); row(label, i); };
    // when it comes by itself
    const tx = (en, es) => S.lang === 'es' ? es : en; PX.sub(card, tx('It comes by itself', 'Viene sola')); num('everyDays', tx('every (days, empty = only when something starts it)', 'cada (días, vacío = solo cuando algo la empieza)'), '0', '1'); if (+val('everyDays') > 0) { num('fromHour', tx('from this hour', 'desde esta hora'), '20', '1'); num('forHours', tx('for (hours)', 'durante (horas)'), '10', '1'); }
    row(tx('message when it begins', 'mensaje al empezar'), PX.txt(val('saysStart'), '', 'cd#saysStart', (v) => set('saysStart', v), '200px'));
    const gi = StudioEventsUI.defInput('HediffDef', val('gives'), (v) => set('gives', v)); gi.dataset.key = 'cd#gives'; row(tx('whoever is outdoors then may get', 'quien esté fuera entonces puede recibir'), gi); if (val('gives')) num('givesChance', tx('chance (0..1)', 'probabilidad (0..1)'), '0.05');
    PX.sub(card, tx('The sky', 'El cielo'));
    num('skyGlow', t('cd.skyGlow'), '-1');
    // the sky's colour: a colour box, written as (r, g, b)
    const m = /\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(val('skyColor') || '(0.6,0.52,0.42)');
    const hex = m ? '#' + [m[1], m[2], m[3]].map(v => Math.round(Math.min(1, +v) * 255).toString(16).padStart(2, '0')).join('') : '#998a6b';
    const ci = el('input'); ci.type = 'color'; ci.value = hex; ci.dataset.key = 'cd#skyColor';
    ci.onchange = () => { const n = parseInt(ci.value.slice(1), 16); set('skyColor', `(${((n >> 16 & 255) / 255).toFixed(2)}, ${((n >> 8 & 255) / 255).toFixed(2)}, ${((n & 255) / 255).toFixed(2)})`); };
    row(t('cd.skyColor'), ci);
    num('skyStrength', t('cd.skyStrength'), '1');
    const w = StudioEventsUI.defInput('WeatherDef', val('weather'), (v) => set('weather', v)); w.dataset.key = 'cd#weather'; row(t('cd.weather'), w);
    const th = StudioEventsUI.defInput('ThoughtDef', val('outdoorThought'), (v) => set('outdoorThought', v)); th.dataset.key = 'cd#thought'; row(t('cd.thought'), th);
    num('thoughtEveryHours', t('cd.every'), '4', '0.5');
    card.appendChild(el('div', 'small dim', t('cd.help')));
  },
};

// HEADLESS: a hidden hediff that hides the head (an invisible locked marker on its own layer) and turns head hits elsewhere.
window.BUILD_TEMPLATES.push(
  { id: 'headless', cat: 'health', icon: '🎃', t: ['Headless (hidden hediff: no head drawn, no head hits)', 'Sin cabeza (hediff oculto: no se dibuja la cabeza, no se golpea)'],
    d: ['A hidden hediff: the head, hair, beard and eyes are not drawn and no hit can land on the head (the pawn lives normally; when it dies it is a normal body).', 'Un hediff oculto: la cabeza, el pelo, la barba y los ojos no se dibujan y ningún golpe puede caer en la cabeza (el personaje vive normal; al morir es un cuerpo normal).'],
    label: ['headless', 'sin cabeza'], file: 'Headless', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <stages>
      <li>
        <becomeVisible>false</becomeVisible>
      </li>
    </stages>
    <comps>
      <li Class="{NS}.HediffCompProperties_Headless">
        <marker>{P}_{N}Marker</marker>
      </li>
    </comps>
  </HediffDef>`, `  <ApparelLayerDef>
    <defName>{P}_{N}Layer</defName>
    <label>hidden</label>
    <drawOrder>5</drawOrder>
  </ApparelLayerDef>`, `  <ThingDef ParentName="ApparelBase">
    <defName>{P}_{N}Marker</defName>
    <label>{L}</label>
    <description>Not real clothing: it keeps the head hidden while the hediff lasts.</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/ShirtBasic/ShirtBasic</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <tradeability>None</tradeability>
    <smeltable>false</smeltable>
    <useHitPoints>false</useHitPoints>
    <statBases>
      <MarketValue>0</MarketValue>
      <Mass>0</Mass>
      <DeteriorationRate>0</DeteriorationRate>
      <Flammability>0</Flammability>
    </statBases>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
      </bodyPartGroups>
      <layers>
        <li>{P}_{N}Layer</li>
      </layers>
      <renderSkipFlags>
        <li>Head</li>
        <li>Hair</li>
        <li>Beard</li>
        <li>Eyes</li>
      </renderSkipFlags>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <careIfDamaged>false</careIfDamaged>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
    </apparel>
  </ThingDef>`] },
);

// BODY SWITCHES on a hediff: no bleeding, no pain, never hungry / tired / bored, can't sleep, no mental breaks, immune to
// diseases, fast healing… - the game's own HediffStage fields, on the first stage (one tick each).
const BodySwitches = {
  LIST: [
    ['noBleed', 'totalBleedFactor', '0'], ['noPain', 'painFactor', '0'],
    ['noHunger', 'need:Food'], ['noRest', 'need:Rest'], ['noJoy', 'need:Joy'], ['noComfort', 'need:Comfort'], ['noBeauty', 'need:Beauty'], ['noOutdoors', 'need:Outdoors'],
    ['noSleep', 'blocksSleeping', 'true'], ['noBreaks', 'blocksMentalBreaks', 'true'], ['noInspire', 'blocksInspirations', 'true'],
    ['noPoison', 'foodPoisoningChanceFactor', '0'], ['infertile', 'fertilityFactor', '0'], ['fastHeal', 'naturalHealingFactor', '4'], ['regrow', 'regeneration', '100'],
    ['noDisease', 'immune:Flu,Plague,Malaria,SleepingSickness,GutWorms,MuscleParasites,FibrousMechanites,SensoryMechanites,WoundInfection,FoodPoisoning'],
    ['noFire', 'damage:Flame', '0'], ['noToxic', 'damage:ToxGas', '0'], ['noVacuum', 'preventVacuumBurns', 'true'],
  ],
  render(card, d) {
    const e = BodyNodes.defElement();
    const stage = e && [...([...e.children].find(c => c.tagName === 'stages')?.children || [])][0];
    const kid = (x, n) => x && [...x.children].find(c => c.tagName === n);
    const has = ([, f, v]) => {
      if (!stage) return false;
      if (f.startsWith('need:')) return [...(kid(stage, 'disablesNeeds')?.children || [])].some(c => c.textContent.trim() === f.slice(5));
      if (f.startsWith('immune:')) return (kid(stage, 'makeImmuneTo')?.children.length || 0) > 0;
      if (f.startsWith('damage:')) return [...(kid(stage, 'damageFactors')?.children || [])].some(c => c.tagName === f.slice(7) || kid(c, 'damageDef')?.textContent.trim() === f.slice(7));
      return kid(stage, f)?.textContent.trim() === v;
    };
    const box = el('div', 'bswitches');
    for (const s of BodySwitches.LIST) {
      const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.checked = has(s); c.dataset.key = 'bs#' + s[0];
      c.onchange = () => BodySwitches.toggle(s, c.checked, stage);
      l.append(c, ' ' + t('bs.' + s[0])); box.appendChild(l);
    }
    card.append(box, el('div', 'small dim', t('bs.help')));
  },
  async toggle([, f, v], on, stage) {
    const ops = [];
    if (!stage) ops.push({ op: 'addItem', path: 'stages', value: '' });
    const S0 = 'stages/li[0]/';
    if (f.startsWith('need:')) ops.push(on ? { op: 'addItem', path: S0 + 'disablesNeeds', value: f.slice(5) } : { op: 'removeItem', path: S0 + 'disablesNeeds', value: f.slice(5) });
    else if (f.startsWith('immune:')) { if (on) for (const h of f.slice(7).split(',')) ops.push({ op: 'addItem', path: S0 + 'makeImmuneTo', value: h }); else ops.push({ op: 'remove', path: S0 + 'makeImmuneTo' }); }
    else if (f.startsWith('damage:')) {
      // damageFactors is a list by name: <damageFactors><Flame>0</Flame></damageFactors>
      ops.push(on ? { op: 'set', path: S0 + 'damageFactors/' + f.slice(7), value: v } : { op: 'remove', path: S0 + 'damageFactors/' + f.slice(7) });
    }
    else ops.push(on ? { op: 'set', path: S0 + f, value: v } : { op: 'remove', path: S0 + f });
    return Builder.edit(ops);
  },
};
// any switch already on (then the group shows by itself)
BodySwitches.any = () => {
  const e = BodyNodes.defElement();
  const stage = e && [...([...e.children].find(c => c.tagName === 'stages')?.children || [])][0];
  if (!stage) return false;
  const names = new Set([...stage.children].map(c => c.tagName));
  return ['totalBleedFactor', 'painFactor', 'disablesNeeds', 'blocksSleeping', 'blocksMentalBreaks', 'blocksInspirations', 'foodPoisoningChanceFactor', 'fertilityFactor', 'naturalHealingFactor', 'regeneration', 'makeImmuneTo', 'damageFactors', 'preventVacuumBurns'].some(n => names.has(n));
};

// THE FULL MOON: a world event with a date, and a curse whose rules turn who has it into a beast while it lasts.
window.BUILD_TEMPLATES.push({ id: 'fullMoon', cat: 'events', icon: '🌕', t: ['Full moon and its werewolves', 'Luna llena y sus hombres lobo'], d: ['The moon is full. Something wakes up in those who carry the curse.', 'La luna está llena. Algo despierta en quienes llevan la maldición.'], label: ['full moon', 'luna llena'], file: 'FullMoon', xml: [`  <GameConditionDef>
    <defName>{P}_{N}</defName>
    <conditionClass>{NS}.GameCondition_Studio</conditionClass>
    <label>{L}</label>
    <description>{D}</description>
    <endMessage>The moon goes down.</endMessage>
    <canBePermanent>false</canBePermanent>
    <modExtensions>
      <!-- every 15 days, from 20h, for 10 hours. Who is outdoors when it begins may get the curse -->
      <li Class="{NS}.ModExtension_StudioCondition">
        <everyDays>15</everyDays>
        <fromHour>20</fromHour>
        <forHours>10</forHours>
        <saysStart>The full moon rises.</saysStart>
        <gives>{P}_{N}Curse</gives>
        <givesChance>0.05</givesChance>
        <skyGlow>0.3</skyGlow>
        <skyColor>(0.62, 0.72, 0.95)</skyColor>
        <skyStrength>0.8</skyStrength>
      </li>
    </modExtensions>
  </GameConditionDef>`, `  <HediffDef>
    <defName>{P}_{N}Curse</defName>
    <label>werewolf's curse</label>
    <description>When the moon is full, a beast comes out. It remembers nothing in the morning.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.8, 0.7, 0.95)</defaultLabelColor>
    <isBad>true</isBad>
    <initialSeverity>1</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <comps>
      <li Class="{NS}.HediffCompProperties_Events">
        <rules>
          <li>
            <on>EventStarts</on>
            <condition>{P}_{N}</condition>
            <actions>
              <!-- the person waits, safe, and comes back when the moon goes down -->
              <li Class="{NS}.Action_Transform">
                <kind>Warg</kind>
                <keepName>true</keepName>
                <keepFaction>false</keepFaction>
                <whileEvent>{P}_{N}</whileEvent>
                <angry>true</angry>
                <diesWithIt>true</diesWithIt>
                <message>{PAWN} turns into a beast!</message>
                <backMessage>{PAWN} is a person again.</backMessage>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </comps>
  </HediffDef>`] });
