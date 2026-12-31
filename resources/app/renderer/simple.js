// SIMPLE / EVERYTHING (plan 3, I6). Simple shows the name, the picture and the few values that matter for that kind of thing.
// Nothing is hidden for good: the other cards a thing has are small buttons under "It also has", and every card can open the
// rest of its values. What the person adds or opens stays open for that thing. Starts in Simple.
'use strict';

const SIMPLE = {
  // kind -> { cards: shown at first, f: the values shown in a card (without f = all of them), adds: first in "+ Add property" }
  MAP: {
    meleeWeapon: { cards: ['meleeAttacks', 'mass'], adds: ['heldStats', 'mHitHediff', 'heldAbility', 'studioEvents', 'rolled', 'value', 'tech', 'lockedBehind', 'madeAt'] },
    rangedWeapon: { cards: ['gunShoots', 'bulletLink', 'mass'], adds: ['heldStats', 'heldAbility', 'studioEvents', 'rolled', 'cRefuel', 'value', 'lockedBehind', 'madeAt'] },
    projectile: { cards: ['pCore', 'projDoes'], f: { pCore: ['projectile/damageDef', 'projectile/damageAmountBase', 'projectile/speed'] }, adds: ['projFlight', 'pExplodes', 'pHediff', 'pExtra'] },
    apparel: { cards: ['wearing', 'armor', 'warmth'], f: { wearing: ['apparel/layers', 'apparel/bodyPartGroups', 'apparel/wornGraphicPath'], armor: ['statBases/ArmorRating_Sharp', 'statBases/ArmorRating_Blunt', 'statBases/ArmorRating_Heat', 'statBases/StuffEffectMultiplierArmor'], warmth: ['statBases/Insulation_Cold', 'statBases/Insulation_Heat'] }, adds: ['wornStats', 'wornHediff', 'apparelShield', 'armor', 'warmth', 'studioEvents', 'bodyDraw', 'rolled', 'lockedBehind'] },
    building: { cards: ['built', 'hp', 'power', 'light', 'sit', 'bench', 'beauty'], f: { built: ['designationCategory', 'statBases/WorkToBuild', 'researchPrerequisites'] }, adds: ['light', 'power', 'beauty', 'aura', 'studioEvents', 'cSpawner', 'lockedBehind', 'explodes'] },
    item: { cards: ['value', 'mass'], adds: ['studioEvents', 'categories', 'trade', 'decay', 'aura', 'madeAt', 'lockedBehind'] },
    food: { cards: ['edible', 'value'], f: { edible: ['ingestible/foodType', 'ingestible/preferability', 'statBases/Nutrition'] }, adds: ['studioEvents', 'value', 'mass', 'categories'] },
    drug: { cards: ['drug', 'value'], f: { drug: ['chemical', 'addictiveness', 'minToleranceToAddict'] }, adds: ['studioEvents', 'value', 'mass', 'lockedBehind'] },
    medicine: { cards: ['medical', 'value'], adds: ['studioEvents', 'mass', 'lockedBehind', 'madeAt'] },
    plant: { cards: ['growing'], f: { growing: ['plant/harvestedThingDef', 'plant/harvestYield', 'plant/growDays', 'plant/sowMinSkill', 'plant/fertilityMin'] }, adds: ['beauty', 'studioEvents', 'lockedBehind'] },
    animal: { cards: ['kindLink', 'aBody', 'meleeAttacks', 'aBehavior', 'aWild', 'aLife'], f: { aBody: ['race/baseBodySize', 'race/baseHealthScale', 'statBases/MoveSpeed', 'race/baseHungerRate', 'race/foodType'], aBehavior: ['statBases/Wildness', 'race/herdAnimal', 'race/manhunterOnDamageChance'], aLife: ['race/lifeExpectancy'] }, adds: ['aMilk', 'aWool', 'aEggs', 'mountCard', 'studioEvents', 'aTraining', 'mHitHediff', 'spawnItem', 'light', 'partsCard'] },
    race: { cards: ['raceLook', 'speciesSetup', 'aBody'], f: { aBody: ['race/baseBodySize', 'race/baseHealthScale', 'statBases/MoveSpeed', 'race/baseHungerRate'] }, adds: ['speciesMind', 'aTemp', 'harRestrict', 'studioEvents'] },
    pawnKind: { cards: ['kCore'], f: { kCore: ['race', 'defaultFactionDef', 'combatPower', 'isFighter'] } },
    faction: { cards: ['fCore', 'fPeople'], f: { fCore: ['pawnSingular', 'pawnsPlural', 'leaderTitle', 'techLevel'] } },
    gene: { cards: ['gCore'], f: { gCore: ['iconPath', 'displayCategory', 'biostatCpx', 'biostatMet'] }, adds: ['studioEvents'] },
    xenotype: { cards: ['xCore'], f: { xCore: ['genes', 'inheritable', 'iconPath'] } },
    ability: { cards: ['abCore', 'abTarget'], f: { abCore: ['iconPath', 'verbProperties/range', 'verbProperties/warmupTime'] }, adds: ['studioEvents'] },
    research: { cards: ['rProject', 'researchUnlocks'], f: { rProject: ['baseCost', 'techLevel', 'prerequisites'] } },
    recipe: { cards: ['rRecipe'], f: { rRecipe: ['products', 'ingredients', 'workAmount', 'recipeUsers'] } },
    hediff: { cards: ['hBasics', 'hStages'], f: { hBasics: ['isBad', 'initialSeverity', 'maxSeverity'] }, adds: ['studioEvents'] },
    thought: { cards: ['tMemory'], f: { tMemory: ['durationDays', 'stackLimit'] } },
    trait: { cards: ['trCore', 'trDegrees'], f: { trCore: ['commonality', 'conflictingTraits'] } },
    backstory: { cards: ['bCore', 'bSkills'], f: { bCore: ['title', 'titleShort', 'slot'], bSkills: ['skillGains', 'workDisables'] } },
    damage: { cards: ['dCore', 'dHediffs'], f: { dCore: ['deathMessage', 'armorCategory', 'defaultDamage'] } },
    incident: { cards: ['iCore', 'iWhen'], f: { iCore: ['letterLabel', 'letterText'], iWhen: ['baseChance', 'minRefireDays', 'earliestDay'] } },
    terrain: { cards: ['terrainBasics'], f: { terrainBasics: ['texturePath', 'color', 'statBases/Beauty', 'costList', 'designationCategory', 'pathCost', 'fertility'] } },
    biome: { cards: ['biomeSetup', 'biomeBasics', 'biomeGround'], f: { biomeBasics: ['texture', 'animalDensity', 'plantDensity', 'movementDifficulty'] } },
    weather: { cards: ['studioWeather'] },
    stat: { cards: ['statBasics'], f: { statBasics: ['category', 'defaultBaseValue', 'minValue', 'maxValue', 'toStringStyle'] } },
    bodyPart: { cards: ['bodyPartBasics'], f: { bodyPartBasics: ['labelShort', 'hitPoints', 'tags', 'bleedRate'] } },
    sound: { cards: ['soundFiles'] },
    hair: { cards: ['hair'] },
  },
  // special cards that are never "something the person added": they go among the small buttons too
  QUIET: new Set(['sizeCompare', 'lockedBehind', 'madeAt', 'raceBody', 'harRestrict', 'speciesMind', 'projFlight']),
  open: new Map(),                       // defName -> Set of 'card:x', 'f:x', 'parts', 'any'
  tx: (en, es) => Builder.tx([en, es]),
  on() { return S.settings?.simple !== false; },
  async set(v) { S.settings = await api.setSettings({ simple: v }); if (Builder.desc) Builder.render(); },
  opened(k) { return !!SIMPLE.open.get(Builder.sel)?.has(k); },
  expand(k) { if (!SIMPLE.open.has(Builder.sel)) SIMPLE.open.set(Builder.sel, new Set()); SIMPLE.open.get(Builder.sel).add(k); },
  hasCard(c, kind) {
    if (!SIMPLE.on() || !SIMPLE.MAP[kind] || SIMPLE.MAP[kind].cards.includes(c.id) || SIMPLE.opened('card:' + c.id)) return true;
    return !!c.special && !(c.core || []).includes(kind) && !SIMPLE.QUIET.has(c.id);      // rules, dice, mounts…: made by the person
  },
  hasField(c, kind, p) { const l = SIMPLE.on() && SIMPLE.MAP[kind]?.f?.[c.id]; return !l || l.includes(p) || SIMPLE.opened('f:' + c.id) || !!Builder.view.pinned?.has?.(p); },
  /** The button at the end of a card with more values. */
  moreFields(card, c, n) { if (!n) return; const b = el('button', 'mini simplemore', '＋ ' + SIMPLE.tx(`${n} more values`, `${n} valores más`)); b.dataset.key = 'simple#f#' + c.id; b.onclick = () => { SIMPLE.expand('f:' + c.id); Builder.render(); }; card.appendChild(b); },
  /** "It also has": the cards that are there but folded away. */
  also(sec, hidden, parts) {
    if (!SIMPLE.on() || (!hidden.length && !parts)) return;
    const box = el('div', 'simplealso'); box.appendChild(el('span', 'small dim', SIMPLE.tx('It also has: ', 'También tiene: ')));
    const chip = (text, k) => { const b = el('button', 'mini', text); b.dataset.key = 'simple#' + k; b.onclick = () => { SIMPLE.expand(k); Builder.render(); }; box.appendChild(b); };
    for (const c of hidden) chip(Builder.tx(c.t).replace(/ \(.*$|: .*$/, ''), 'card:' + c.id);
    if (parts) chip(SIMPLE.tx(`${parts} other parts`, `${parts} partes más`), 'parts');
    sec.appendChild(box);
  },
  /** The switch at the top of the panel. */
  bar() {
    const w = el('div', 'simplebar'), on = SIMPLE.on();
    const b = (text, v, tip) => { const x = el('button', 'mini' + (on === v ? ' active' : ''), text); x.dataset.key = 'simple#' + (v ? 'on' : 'off'); x.title = tip; x.onclick = () => SIMPLE.set(v); w.appendChild(x); };
    b(SIMPLE.tx('Simple', 'Sencillo'), true, SIMPLE.tx('the name, the picture and the values that matter', 'el nombre, la imagen y los valores que importan'));
    b(SIMPLE.tx('Everything', 'Todo'), false, SIMPLE.tx('every card and every value', 'todas las tarjetas y todos los valores'));
    return w;
  },
  /** "+ Add property": the ones used most first; the rest one click away. null = show them all. */
  adds(kind) { const a = SIMPLE.on() && SIMPLE.MAP[kind]?.adds; return a ? new Set(a) : null; },
};
