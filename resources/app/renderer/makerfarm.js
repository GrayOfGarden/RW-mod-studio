// SEEDS (plan 6, D2) and THINGS THAT AGE (D5): two makers, and their cards for any item, plant or building.
//  - Seeds: a crop needs its seed; seeds come from the harvest, from traders and from a bench; a strain that gets better by itself (Farm.cs).
//      res = { crops: [plant defs], kind, need, give: { id, own }, strain, from: [..], start: { n }, art }
//  - Ageing: a vat, a barrel, a smokehouse, a compost heap: something is put in, waits, and comes out as another thing (Aging.cs).
//      res = { what, ways: [{ from, need, to, give, days, min, max, best, bestDays }], size, runs, stuff, art, good, weak, name, text };  to = a thing of the game, or 'new:cheese' (FARM.NEW)
'use strict';

const FARM = {
  // the crops of the game: [plant, English, Spanish, what it gives, how many, colour of its seeds, expansion]
  CROPS: [
    ['Plant_Potato', 'potato', 'patata', 'RawPotatoes', 11, '#b98d52'], ['Plant_Rice', 'rice', 'arroz', 'RawRice', 6, '#e6dcb4'], ['Plant_Corn', 'corn', 'maíz', 'RawCorn', 22, '#e8b93a'], ['Plant_Strawberry', 'strawberry', 'fresa', 'RawBerries', 8, '#c9434a'], ['Plant_Haygrass', 'haygrass', 'heno', 'Hay', 18, '#c2b25c'], ['Plant_Cotton', 'cotton', 'algodón', 'Cloth', 10, '#6b5a48'],
    ['Plant_Healroot', 'healroot', 'raíz curativa', 'MedicineHerbal', 1, '#5f9e58'], ['Plant_Hops', 'hop', 'lúpulo', 'RawHops', 8, '#93b04c'], ['Plant_Smokeleaf', 'smokeleaf', 'hoja de humo', 'SmokeleafLeaves', 9, '#7d8a55'], ['Plant_Psychoid', 'psychoid', 'psicoide', 'PsychoidLeaves', 8, '#9a5a86'], ['Plant_Devilstrand', 'devilstrand', 'hebra del diablo', 'DevilstrandCloth', 6, '#a02c34'], ['Plant_Tinctoria', 'tinctoria', 'tintórea', 'Dye', 1, '#4a5fae'],
    ['Plant_TreeCocoa', 'cocoa', 'cacao', 'Chocolate', 20, '#5e3a24'], ['Plant_Toxipotato', 'toxipotato', 'toxipatata', 'RawToxipotato', 7, '#8fae2c', 'Biotech'], ['Plant_Nutrifungus', 'nutrifungus', 'nutrihongo', 'RawFungus', 11, '#8a7a9a', 'Ideology'], ['Plant_Fibercorn', 'fibercorn', 'fibramaíz', 'WoodLog', 2, '#c98a3a', 'Ideology'],
  ],
  KIND: [
    { id: 'seeds', t: ['seeds', 'semillas'], n: ['% seeds', 'semillas de %'], w: 4, art: ['seedbag', 'sack', 'jars'] }, { id: 'sprouts', t: ['seedlings', 'plantones'], n: ['% seedlings', 'plantones de %'], w: 1, art: ['seedlings'], tags: ['plant', 'life', 'water'] }, { id: 'spores', t: ['spores', 'esporas'], n: ['% spores', 'esporas de %'], w: 0.5, art: ['jars', 'powder'], tags: ['fungus', 'alien', 'poison'] }, { id: 'genes', t: ['samples in tubes', 'muestras en tubos'], n: ['% culture', 'cultivo de %'], w: 0.5, art: ['jars'], tags: ['space', 'smart', 'machine'] },
  ],
  NEED: [{ id: 'yes', t: ['yes: without them it cannot be sown', 'sí: sin ellas no se puede sembrar'], w: 5 }, { id: 'no', t: ['no: only the plants sown with them get better', 'no: solo mejoran las plantas sembradas con ellas'], w: 0.6 }],
  GIVE: [{ id: 'few', t: ['barely what was sown', 'apenas lo que se sembró'], v: [0.7, 1.5], w: 1.2, tags: ['poor', 'cold', 'scary'] }, { id: 'some', t: ['what was sown, and a little more', 'lo que se sembró, y un poco más'], v: [1, 2], w: 3 }, { id: 'many', t: ['a lot: the field grows every time', 'muchas: el campo crece cada vez'], v: [2, 3.5], w: 1, tags: ['life', 'plant', 'food'] }],
  STRAIN: [{ id: 'none', t: ['no: they are all the same', 'no: son todas iguales'], n: 0, up: 0, down: 0, w: 0.6 }, { id: 'slow', t: ['slowly, up to +3', 'despacio, hasta +3'], n: 3, up: 0.05, down: 0.02, w: 1.2 }, { id: 'normal', t: ['little by little, up to +5', 'poco a poco, hasta +5'], n: 5, up: 0.12, down: 0.06, w: 3 }, { id: 'wild', t: ['wildly: much better or much worse, up to +10', 'a lo loco: mucho mejor o mucho peor, hasta +10'], n: 10, up: 0.3, down: 0.22, w: 0.7, tags: ['alien', 'poison', 'life', 'fungus'] }],
  FROM: [{ id: 'bench', t: ['taken out of the crop at a crafting spot or a stove', 'sacándolas de lo cosechado en un lugar de fabricación o una cocina'] }, { id: 'traders', t: ['bought from who sells vegetables', 'comprándolas a quien vende verduras'] }, { id: 'start', t: ['some at the start of the game', 'unas pocas al empezar la partida'] }],

  // ---- what comes out of ageing and is not in the game
  NEW: {
    cheese: { t: ['cheese', 'queso'], kit: 'food', art: 'cheese', nut: 0.25, price: 11, rot: 45, joy: 0.04, mood: 2, veg: false }, oldCheese: { t: ['aged cheese', 'queso curado'], kit: 'food', art: 'cheese', nut: 0.25, price: 24, rot: 150, joy: 0.08, mood: 5, dark: true, veg: false },
    wine: { t: ['wine', 'vino'], kit: 'food', art: 'bottle', drink: 0.16, price: 15, joy: 0.18, mood: 2 }, oldWine: { t: ['vintage wine', 'vino añejo'], kit: 'food', art: 'bottle', drink: 0.16, price: 38, joy: 0.28, mood: 6, dark: true }, jerky: { t: ['dried meat', 'carne seca'], kit: 'food', art: 'steak', nut: 0.05, price: 2.4, rot: 200, meat: true }, ham: { t: ['cured ham', 'jamón curado'], kit: 'food', art: 'leg', nut: 0.2, price: 16, rot: 160, joy: 0.05, mood: 4, meat: true },
    pickles: { t: ['pickled vegetables', 'encurtidos'], kit: 'material', art: 'jars', nut: 0.05, price: 1.9, rot: 180, veg: true }, compost: { t: ['compost', 'compost'], kit: 'material', art: 'powder', price: 1.6, soil: true, col: { main: '#4a3423', light: '#7a5a3c', dark: '#2c1e14', accent: '#6b4a2e' } },
  },
  INS: { Milk: ['milk', 'leche', 1.8], RawBerries: ['berries', 'bayas', 1.2], Wort: ['wort', 'mosto', 2.5], Hay: ['hay', 'heno', 0.6], RawFungus: ['fungus', 'hongos', 1.1], WoodLog: ['wood', 'madera', 1.2], MeatRaw: ['raw meat', 'carne cruda', 2, 1], PlantFoodRaw: ['raw vegetables', 'verduras crudas', 1.1, 1], AnimalProductRaw: ['milk and eggs', 'leche y huevos', 2, 1], Leathers: ['leather', 'cuero', 2.2, 1], Beer: ['beer', 'cerveza', 12] },
  WHAT: [
    { id: 'cheese', t: ['a cheese vat', 'una cuba de queso'], w: 1.6, form: ['barrel', 'tank', 'crate'], tags: ['food', 'beast', 'calm'], cap: 50, noun: [['cheese vat', 'cuba de queso'], ['cheese press', 'prensa de queso']], ways: [{ from: 'Milk', need: 5, to: 'new:cheese', give: 1, days: 5, min: 3, max: 24, best: 'new:oldCheese', bestDays: 14 }] },
    { id: 'wine', t: ['a wine barrel', 'una barrica de vino'], w: 1.6, form: ['barrel', 'tank'], tags: ['social', 'wood', 'plant', 'old'], cap: 60, noun: [['wine cask', 'barrica de vino'], ['cellar barrel', 'tonel de bodega']], ways: [{ from: 'RawBerries', need: 6, to: 'new:wine', give: 1, days: 7, min: 4, max: 28, best: 'new:oldWine', bestDays: 25 }, { from: 'Wort', need: 1, to: 'Beer', give: 1, days: 6, min: 4, max: 32 }] },
    { id: 'cured', t: ['a place to dry and cure meat', 'un secadero de carne'], w: 1.5, form: ['cabinet', 'rack', 'fridge'], tags: ['beast', 'blood', 'fire', 'poor'], cap: 60, noun: [['drying shed', 'secadero'], ['smokehouse', 'ahumadero']], ways: [{ from: 'MeatRaw', need: 5, to: 'new:jerky', give: 5, days: 3, min: -5, max: 45 }, { from: 'MeatRaw', need: 10, to: 'new:ham', give: 2, days: 10, min: -5, max: 25 }] },
    { id: 'pickle', t: ['a pickling jar', 'una tinaja de encurtidos'], w: 1.2, form: ['basket', 'barrel', 'crate'], tags: ['food', 'plant', 'water', 'poor'], cap: 60, noun: [['pickling jar', 'tinaja de encurtidos'], ['brine crock', 'orza de salmuera']], ways: [{ from: 'PlantFoodRaw', need: 5, to: 'new:pickles', give: 5, days: 4, min: 0, max: 32 }] },
    { id: 'compost', t: ['a compost heap (it makes good soil)', 'una compostera (hace tierra buena)'], w: 1.5, form: ['crate', 'pallet', 'basket'], tags: ['plant', 'life', 'poor', 'fungus'], cap: 75, noun: [['compost heap', 'compostera'], ['rotting bin', 'cajón de compost']], ways: [{ from: 'PlantFoodRaw', need: 5, to: 'new:compost', give: 2, days: 7, min: 5, max: 60 }, { from: 'Hay', need: 15, to: 'new:compost', give: 3, days: 9, min: 5, max: 60 }] },
    { id: 'own', t: ['what I choose', 'lo que yo elija'], w: 0.5, form: ['barrel', 'tank', 'crate', 'machine', 'pod'], tags: ['alien', 'machine'], cap: 40, noun: [['slow vat', 'cuba lenta'], ['waiting box', 'caja de espera']], ways: [{ from: 'WoodLog', need: 5, to: 'Chemfuel', give: 2, days: 6, min: 0, max: 60 }] },
  ],
  RUNS: [{ id: 'none', t: ['only time', 'solo tiempo'], w: 5, runs: 'none', fast: 1 }, { id: 'power', t: ['electricity: twice as fast', 'electricidad: el doble de rápido'], w: 0.8, runs: 'power', fast: 0.5, tags: ['machine', 'smart', 'space'] }, { id: 'fuel', t: ['fuel: a third faster', 'combustible: un tercio más rápido'], w: 0.7, runs: 'fuel', fast: 0.67, tags: ['fire', 'rusty'] }],
  GOOD: [
    { id: 'big', t: ['holds much more', 'le cabe mucho más'], v: 0.9, w: 1.2, cap: 1.8, not: ['small'], tags: ['strong'], say: ['One person can hide inside.', 'Dentro cabe una persona escondida.'] }, { id: 'quick', t: ['a third faster', 'un tercio más rápido'], v: 1, w: 1, days: 0.67, not: ['slow'], tags: ['fast', 'life'], say: ['Nobody knows what makes it so fast.', 'Nadie sabe qué la hace tan rápida.'] }, { id: 'steady', t: ['does not mind the cold or the heat', 'no le importan el frío ni el calor'], v: 0.8, w: 0.9, any: true, not: ['fussy'], tags: ['stone', 'old', 'calm'], say: ['Its walls are as thick as an arm.', 'Sus paredes son gruesas como un brazo.'] },
    { id: 'joy', t: ['whoever opens it when it is ready is proud', 'quien la abre cuando está lista se siente orgulloso'], v: 0.6, w: 1, mood: 4, name: ['the smell of good work', 'el olor del trabajo bien hecho'], tags: ['social', 'food', 'calm'], say: ['Opening it is a small feast.', 'Abrirla es una pequeña fiesta.'] }, { id: 'pretty', t: ['nice to look at', 'agradable de ver'], v: 0.3, w: 0.8, beauty: 12, not: ['stinks'], tags: ['royal', 'wood'], say: ['Its bands are polished every spring.', 'Sus aros se pulen cada primavera.'] },
  ],
  WEAK: [
    { id: 'small', t: ['holds little', 'le cabe poco'], v: 0.8, w: 1, cap: 0.5, tags: ['small', 'poor'], say: ['It is never enough.', 'Nunca es suficiente.'] }, { id: 'slow', t: ['half as slow again', 'la mitad más lenta'], v: 0.8, w: 1, days: 1.5, tags: ['old', 'calm', 'sleep'], say: ['It is ready when it wants.', 'Está lista cuando quiere.'] }, { id: 'fussy', t: ['too cold or too hot for a day, and it is lost', 'un día con demasiado frío o calor, y se pierde'], v: 0.8, w: 1.1, spoils: true, tags: ['cold', 'sun', 'poor'], say: ['A cold night can ruin a whole month.', 'Una noche fría puede arruinar un mes entero.'] },
    { id: 'stinks', t: ['stinks: nobody wants it near', 'apesta: nadie la quiere cerca'], v: 0.5, w: 1.2, beauty: -25, tags: ['poison', 'beast', 'swamp', 'rusty'], say: ['You smell it before you see it.', 'Se huele antes de verla.'] }, { id: 'burns', t: ['burns very easily', 'arde con mucha facilidad'], v: 0.3, w: 0.8, flam: 1.8, tags: ['fire', 'wood'], say: ['Keep the torches away.', 'Que no se acerquen las antorchas.'] }, { id: 'pops', t: ['now and then it bursts when it is ready', 'de vez en cuando revienta al estar lista'], v: 0.8, w: 0.6, odd: 0.25, pops: true, tags: ['fire', 'alien', 'scary'], say: ['The lid has a dent in the ceiling above it.', 'En el techo hay una marca de su tapa.'] },
  ],
  mk: (f) => (id) => WRK.by(FARM[f], id) || FARM[f][0],
  crop(def) { const c = FARM.CROPS.find(x => x[0] === def); if (c) return { def, t: [c[1], c[2]], gives: c[3], n: c[4], col: c[5], dlc: c[6] }; const n = (Overview.nodes || []).find(x => x.defName === def), l = (n?.label || def.replace(/^.*Plant_/, '')).replace(/ plant$/, ''); return { def, t: [l, l], gives: null, n: 8, col: '#8a6a3a', mine: true }; },
  mine: () => (Overview.nodes || []).filter(n => n.kind === 'ThingDef' && /(^|_)Plant_/.test(n.defName)).map(n => n.defName).filter((x, i, a) => a.indexOf(x) === i),
  lab(d) { const n = d && d.startsWith('new:') ? FARM.NEW[d.slice(4)]?.t : FARM.INS[d] || MCH.MADE.find(m => m[0] === d)?.slice(1, 3); return n || [d || '?', d || '?']; },
  price: (d) => d?.startsWith('new:') ? FARM.NEW[d.slice(4)].price : FARM.INS[d]?.[2] ?? MCH.MADE.find(m => m[0] === d)?.[3] ?? 1,

  // the shared defs of each of the two (written once in the project)
  async shared(what, P) {
    const f = `${S.project}\\Defs\\StudioShared_${what}.xml`; if (await api.exists(f)) return f; const NS = await StudioEventsUI.namespace(), job = (n, cls, rep) => `  <JobDef>\n    <defName>${P}_${n}</defName>\n    <driverClass>${NS}.${cls}</driverClass>\n    <reportString>${rep}</reportString>\n    <allowOpportunisticPrefix>true</allowOpportunisticPrefix>\n  </JobDef>`;
    const work = (n, label, cls, type, verb, ger, pr) => `  <WorkGiverDef>\n    <defName>${P}_${n}</defName>\n    <label>${label}</label>\n    <giverClass>${NS}.${cls}</giverClass>\n    <workType>${type}</workType>\n    <verb>${verb}</verb>\n    <gerund>${ger}</gerund>\n    <priorityInType>${pr}</priorityInType>\n    <requiredCapacities>\n      <li>Manipulation</li>\n    </requiredCapacities>\n  </WorkGiverDef>`;
    const seeds = [`  <ThingCategoryDef>\n    <defName>${P}_Seeds</defName>\n    <label>seeds</label>\n    <parent>ResourcesRaw</parent>\n    <iconPath>UI/Icons/ThingCategories/PlantMatter</iconPath>\n  </ThingCategoryDef>`, job('SowSeed', 'JobDriver_StudioSow', 'sowing TargetB.'), job('PickSeed', 'JobDriver_StudioSeedPick', 'cutting TargetA for its seeds.'), work('PickSeeds', 'cut plants kept for seed', 'WorkGiver_StudioSeedPick', 'Growing', 'cut for seed', 'cutting for seed', 110)];
    const aging = [job('AgingFill', 'JobDriver_StudioAgingFill', 'filling TargetA.'), job('AgingTake', 'JobDriver_StudioAgingTake', 'emptying TargetA.'), work('AgingTakeOut', 'take out what has aged', 'WorkGiver_StudioAgingTake', 'Hauling', 'empty', 'emptying', 22), work('AgingPutIn', 'put things to age', 'WorkGiver_StudioAgingFill', 'Hauling', 'fill', 'filling', 21)];
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Shared by the Studio's ${what === 'Seeds' ? 'seeds' : 'buildings where things age'} (written once). -->\n<Defs>\n${(what === 'Seeds' ? seeds : aging).join('\n')}\n</Defs>\n`);
    await SENT.setSpanish(what === 'Seeds' ? { [`${P}_Seeds.label`]: 'semillas', [`${P}_SowSeed.reportString`]: 'sembrando TargetB.', [`${P}_PickSeed.reportString`]: 'cortando TargetA para semilla.', [`${P}_PickSeeds.label`]: 'cortar las plantas guardadas para semilla', [`${P}_PickSeeds.verb`]: 'cortar para semilla', [`${P}_PickSeeds.gerund`]: 'cortando para semilla' }
      : { [`${P}_AgingFill.reportString`]: 'llenando TargetA.', [`${P}_AgingTake.reportString`]: 'vaciando TargetA.', [`${P}_AgingTakeOut.label`]: 'sacar lo que ha madurado', [`${P}_AgingTakeOut.verb`]: 'vaciar', [`${P}_AgingTakeOut.gerund`]: 'vaciando', [`${P}_AgingPutIn.label`]: 'meter cosas a madurar', [`${P}_AgingPutIn.verb`]: 'llenar', [`${P}_AgingPutIn.gerund`]: 'llenando' }); return f;
  },

  // ================================================================================================ SEEDS
  sn(res) { const g = FARM.mk('GIVE')(res.give?.id), s = FARM.mk('STRAIN')(res.strain?.id), own = res.give?.own || {}; return { K: FARM.mk('KIND')(res.kind?.id), need: res.need?.id !== 'no', lo: own.lo ?? g.v[0], hi: Math.max(own.lo ?? g.v[0], own.hi ?? g.v[1]), s, start: (res.from || []).includes('start') ? res.start?.n ?? 60 : 0, price: own.price ?? 0.8 }; },
  seedName: (K, c) => [K.n[0].replace('%', c.t[0]), K.n[1].replace('%', c.t[1])],
  seedArt(c) { const K = FARM.mk('KIND')(c.res.kind?.id), l = KIT.get('material').places.find(p => p.id === 'thing').kinds, want = c.pick(K.art), f = l.find(k => k.id === want); return WRK.rollArt(c, 'material', {}, { thing: { k: f.id, p: KIT.params(f, c) }, detail: { k: 'none', p: {} }, colour: { name: ['sack', 'saco'], c: { main: '#c9b083', light: '#e6d6b0', dark: '#8d7448', accent: '#b98d52' }, pat: 'none', patAmount: 0.5, patScale: 0.05 } }); },
  // the picture of one crop: the same shape, with the colour of its seeds
  tinted(art, col) { const a = MAKER.copy(art); delete a._docs; a.colour.c.accent = col; if (['jars', 'powder'].includes(a.thing.k)) a.colour.c[a.thing.k === 'jars' ? 'dark' : 'main'] = col; return a; },
  seedText: (o, c) => { const s = o.s; return { en: [`They grow into: ${c.t[0]}.`, o.need ? 'Without them it cannot be sown.' : '', s.n ? 'The seeds of the best plants give better plants: whoever sows takes the best ones first.' : ''].filter(Boolean).join(' '), es: [`De ellas sale: ${c.t[1]}.`, o.need ? 'Sin ellas no se puede sembrar.' : '', s.n ? 'Las semillas de las mejores plantas dan plantas mejores: quien siembra coge primero las mejores.' : ''].filter(Boolean).join(' ') }; },
  seedXml(dn, crop, res, o, tex, P) {
    const e = Builder.xmlEsc, n = FARM.seedName(o.K, crop), t = FARM.seedText(o, crop), f = (res.from || []);
    return `  <ThingDef ParentName="ResourceBase"${crop.dlc ? ` MayRequire="Ludeon.RimWorld.${crop.dlc}"` : ''}>
    <defName>${dn}</defName>
    <label>${e(n[0])}</label>
    <description>${e(t.en)}</description>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
    </graphicData>
    <stackLimit>150</stackLimit>
    <soundInteract>Standard_Drop</soundInteract>
    <soundDrop>Standard_Drop</soundDrop>
    <healthAffectsPrice>false</healthAffectsPrice>
    <statBases>
      <MaxHitPoints>50</MaxHitPoints>
      <MarketValue>${o.price}</MarketValue>
      <Mass>0.01</Mass>
      <Flammability>1</Flammability>
      <DeteriorationRate>3</DeteriorationRate>
    </statBases>
    <thingCategories>
      <li>${P}_Seeds</li>
    </thingCategories>
    <comps>
      <li Class="{NS}.CompProperties_StudioSeed">
        <plant>${crop.def}</plant>
        <needed>${o.need}</needed>
        <perHarvest>${o.lo}~${o.hi}</perHarvest>
        <strains>${o.s.n}</strains>
        <better>${o.s.up}</better>
        <worse>${o.s.down}</worse>
        <traders>${f.includes('traders')}</traders>${o.start ? `\n        <start>${o.start}</start>` : ''}
      </li>
    </comps>
  </ThingDef>`;
  },
  benchXml: (rec, dn, crop, o) => { const n = FARM.seedName(o.K, crop), k = Math.max(1, Math.round(crop.n * 0.6)); return `  <RecipeDef${crop.dlc ? ` MayRequire="Ludeon.RimWorld.${crop.dlc}"` : ''}>
    <defName>${rec}</defName>
    <label>take ${Builder.xmlEsc(n[0])} out</label>
    <description>Take the seeds out of ${k} of the crop of ${Builder.xmlEsc(crop.t[0])}.</description>
    <jobString>Taking seeds out.</jobString>
    <workAmount>250</workAmount>
    <workSpeedStat>GeneralLaborSpeed</workSpeedStat>
    <effectWorking>Cook</effectWorking>
    <soundWorking>Recipe_CookMeal</soundWorking>
    <ingredients>
      <li>
        <filter>
          <thingDefs>
            <li>${crop.gives}</li>
          </thingDefs>
        </filter>
        <count>${k}</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
      <thingDefs>
        <li>${crop.gives}</li>
      </thingDefs>
    </fixedIngredientFilter>
    <products>
      <${dn}>2</${dn}>
    </products>
    <recipeUsers>
      <li>CraftingSpot</li>
      <li>FueledStove</li>
      <li>ElectricStove</li>
    </recipeUsers>
  </RecipeDef>`; },
  // what a plant of the project gives, from its card
  async gives(c) { if (c.gives || !c.mine) return c; const n = Overview.nodes.find(x => x.defName === c.def), x = n && await api.read(n.file), i = x ? x.indexOf(`<defName>${c.def}</defName>`) : -1, b = i < 0 ? '' : x.slice(i, x.indexOf('</ThingDef>', i)); return Object.assign(c, { gives: b.match(/<harvestedThingDef>([^<]+)</)?.[1] || null, n: +(b.match(/<harvestYield>([^<]+)</)?.[1] || 8) }); },
  async makeSeeds(res, st) {
    const P = await Builder.prefix(), o = FARM.sn(res), name = WRK.names(P), kit = KIT.get('material'), defs = [], es = {}; let first = null; await FARM.shared('Seeds', P);
    for (const d of res.crops) {
      const crop = await FARM.gives(FARM.crop(d)), dn = name(`Seed_${Builder.camel(crop.t[0])}`), n = FARM.seedName(o.K, crop), t = FARM.seedText(o, crop), short = dn.slice(P.length + 1); first = first || dn;
      const w = await SPR.save(kit, FARM.tinted(res.art, crop.col), {}, `Things/${P}/Seeds/${short}`, { seed: st.seed, theme: st.theme, strange: st.strange }); defs.push(FARM.seedXml(dn, crop, res, o, w.tex, P)); es[dn + '.label'] = n[1]; es[dn + '.description'] = t.es;
      if ((res.from || []).includes('bench') && crop.gives && crop.gives !== 'WoodLog') { const rec = name(`Take${short}`); defs.push(FARM.benchXml(rec, dn, crop, o)); es[rec + '.label'] = `sacar ${n[1]}`; es[rec + '.description'] = `Saca las semillas de lo cosechado: ${crop.t[1]}.`; es[rec + '.jobString'] = 'Sacando semillas.'; }
    }
    return WRK.write('Seeds', defs, es, first);
  },
  seedFacts(res) { const o = FARM.sn(res), tx = WRK.tx, avg = WRK.r1((o.lo + o.hi) / 2); return [[tx('Crops', 'Cultivos'), String(res.crops.length)], [tx('Each plant gives back', 'Cada planta devuelve'), tx(`${o.lo} to ${o.hi} seeds (a field of 50 leaves ${Math.round(avg * 50)})`, `de ${o.lo} a ${o.hi} semillas (un campo de 50 deja ${Math.round(avg * 50)})`), avg < 1 && o.need ? 'bad' : ''], [tx('It gets better', 'Mejora'), o.s.n ? tx(`up to +${o.s.n}: it grows ${o.s.n * 5} % faster and gives ${o.s.n * 8} % more`, `hasta +${o.s.n}: crece un ${o.s.n * 5} % más rápido y da un ${o.s.n * 8} % más`) : null], [tx('At the start', 'Al empezar'), o.start ? tx(`${o.start} of each`, `${o.start} de cada una`) : null]]; },
  seeds() {
    const tx = WRK.tx, key = 'sed', all = () => [...FARM.CROPS.map(c => c[0]), ...FARM.mine().filter(d => !FARM.CROPS.some(c => c[0] === d))];
    return {
      id: 'seeds', icon: '🌱', t: ['Seeds for crops', 'Semillas para los cultivos'], d: ['A crop needs its seed. The harvest gives some back, traders sell them, and the seeds of the best plants give better plants. For the crops of the game and for yours, all at once.', 'Un cultivo necesita su semilla. La cosecha devuelve algunas, los comerciantes las venden, y las semillas de las mejores plantas dan plantas mejores. Para los cultivos del juego y los tuyos, todos de una vez.'], options: [],
      head: (res) => { const h = el('div', 'sprhead'), p = el('div', 'sprpics'), f = el('div', 'crefacts'); h.style.background = SPR.ground; res.crops.slice(0, 8).forEach((d) => p.appendChild(WRK.pic('material', FARM.tinted(res.art, FARM.crop(d).col), 2, 92))); h.appendChild(p); for (const [k, v, cls] of FARM.seedFacts(res)) if (v) { const x = el('div', 'small ' + (cls || '')); x.append(el('b', '', k + ' '), v); f.appendChild(x); } h.appendChild(f); return h; },
      title: (res) => tx(`Seeds of ${res.crops.length} crops`, `Semillas de ${res.crops.length} cultivos`),
      lines: [
        { id: 'crops', t: ['For which crops', 'Para qué cultivos'], roll: () => [...FARM.CROPS.filter(c => !c[6]).map(c => c[0]), ...FARM.mine()], show: (v) => v.map(d => FARM.crop(d).t[PXL()]).join(', ') || tx('none', 'ninguno'),
          edit: (v, c, set) => { const b = el('div'), r = el('div', 'bchips'), q = el('div', 'whrow'); for (const d of all().concat(v.filter(x => !all().includes(x)))) { const on = v.includes(d), k = FARM.crop(d), x = el('button', 'mini' + (on ? ' active' : ''), k.t[PXL()] + (k.dlc ? ` (${k.dlc})` : '')); x.dataset.key = `mk#sed#crop#${d}`; x.onclick = () => set(on ? v.filter(z => z !== d) : [...v, d]); r.appendChild(x); }
            const w = StudioEventsUI.defInput('ThingDef', '', (n) => { if (n && !v.includes(n)) set([...v, n]); }); w.dataset.key = 'mk#sed#cropAdd'; q.append(el('span', 'small', tx('＋ another plant (of any mod)', '＋ otra planta (de cualquier mod)')), w); for (const [id, l, f] of [['all', tx('all', 'todos'), () => all()], ['none', tx('none', 'ninguno'), () => []], ['mine', tx('only mine', 'solo los míos'), () => FARM.mine()]]) { const x = el('button', 'mini', l); x.dataset.key = 'mk#sed#' + id; x.onclick = () => set(f()); q.appendChild(x); } b.append(r, q); return b; } },
        WRK.one(key, 'kind', ['What is sown', 'Qué se siembra'], FARM.KIND), WRK.one(key, 'need', ['The crop needs it', 'El cultivo la necesita'], FARM.NEED),
        WRK.one(key, 'give', ['The harvest gives back', 'La cosecha devuelve'], FARM.GIVE, { more: (v, c, set) => { const o = FARM.sn(c.res); return WRK.numbers(key, [['lo', 'at least', 'al menos'], ['hi', 'at most', 'como mucho'], ['price', 'price of one', 'precio de una']], o, v.own || {}, (n) => set({ ...v, own: n })); } }),
        WRK.one(key, 'strain', ['They get better', 'Van mejorando'], FARM.STRAIN), WRK.many(key, 'from', ['Where they also come from', 'De dónde salen además'], FARM.FROM, '＋', { roll: () => ['bench', 'traders', 'start'] }),
        { id: 'start', t: ['How many at the start', 'Cuántas al empezar'], roll: (c) => ({ n: c.pick([40, 60, 60, 100]) }), show: (v, c) => (c.res.from || []).includes('start') ? tx(`${v.n} of each`, `${v.n} de cada una`) : tx('none', 'ninguna'), edit: (v, c, set) => AR.num(v.n, '', 'mk#sed#start', (x) => +x > 0 && set({ n: Math.min(1500, Math.round(+x)) }), '60px') },
        WRK.art(key, 'material', (c) => FARM.seedArt(c), ['thing']),
      ],
      points: (res) => { const o = FARM.sn(res), avg = (o.lo + o.hi) / 2, only = o.need && !(res.from || []).length; return { good: WRK.r1(o.s.n * 0.3 + Math.max(0, avg - 1)), bad: o.need ? WRK.r1(1 + Math.max(0, 1.5 - avg)) : 0, cls: only || avg < 1 && o.need && !(res.from || []).some(x => x !== 'start') ? 'bad' : '', text: !res.crops.length ? tx('choose at least one crop', 'elige al menos un cultivo') : only ? tx('nobody can get the first ones: choose where they come from', 'nadie podrá conseguir las primeras: elige de dónde salen') : avg < 1 && o.need ? tx('fields will shrink: they have to be bought or taken out of the crop', 'los campos irán encogiendo: habrá que comprarlas o sacarlas de lo cosechado') : tx('a field feeds the next one', 'un campo da para el siguiente') }; },
      card: (res) => { const d = el('div'), g = el('div', 'guncard'); g.append(WRK.pic('material', FARM.tinted(res.art, FARM.crop(res.crops[0] || 'Plant_Potato').col), 2, 90)); d.append(el('b', '', tx(`Seeds of ${res.crops.length} crops`, `Semillas de ${res.crops.length} cultivos`)), g); return d; },
      make: (res, st) => { if (!res.crops.length) throw new Error(tx('Choose at least one crop.', 'Elige al menos un cultivo.')); return FARM.makeSeeds(res, st); },
    };
  },

  // ================================================================================================ AGEING
  an(res) {
    const W = FARM.mk('WHAT')(res.what?.id), S = [...(res.good || []).map(i => WRK.by(FARM.GOOD, i)), ...(res.weak || []).map(i => WRK.by(FARM.WEAK, i))].filter(Boolean), mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), own = res.size?.own || {}, [w, d] = STO.SIZE[res.size?.id] || [1, 1], area = w * d, R = FARM.mk('RUNS')(res.runs?.id), stuff = WRK.by(STO.STUFF, res.stuff?.id) || STO.STUFF[0], fast = R.fast * mul('days');
    const o = { W, S, w, d, area, runs: R.runs, stuff, fast, has: (i) => S.some(s => s.id === i) }; o.cap = Math.max(1, Math.round(own.cap ?? WRK.to(W.cap * (0.4 + 0.6 * area) * mul('cap'), 5))); o.days = (x) => WRK.r1(x * fast);
    o.cost = Math.max(5, Math.round(own.cost ?? WRK.to(18 + 14 * area + (o.has('big') ? 15 : 0), 5))); o.hp = WRK.to(70 + 30 * area, 5); o.mass = 8 * area; o.work = 500 + 250 * area; o.beauty = S.reduce((a, s) => s.beauty ?? a, 0); o.flam = S.reduce((a, s) => s.flam ?? a, 1); o.any = o.has('steady'); o.spoils = o.has('fussy');
    o.watts = o.runs === 'power' ? 40 * area : 0; o.fuel = o.runs === 'fuel' ? WRK.by(WRK.FUEL, res.runs?.fuel) || WRK.FUEL[1] : null; o.rate = o.fuel ? WRK.r1(0.5 * area) : 0; o.list = stuff.cats ? {} : { WoodLog: o.cost }; if (o.runs !== 'none') { o.list.Steel = 20; o.list.ComponentIndustrial = 1; } return o;
  },
  wayText: (v, o, i) => `${v.need} ${FARM.lab(v.from)[i]} → ${v.give} ${FARM.lab(v.to)[i]} (${o.days(v.days)} ${['days', 'días'][i]})` + (v.best ? `, ${['and in', 'y en'][i]} ${o.days(v.bestDays)} ${['more', 'más'][i]}: ${FARM.lab(v.best)[i]}` : ''),
  agingFacts(res) {
    const o = FARM.an(res), tx = WRK.tx, i = PXL(), gain = (v) => WRK.r1((v.give * FARM.price(v.to) - v.need * FARM.price(v.from)) * Math.floor(o.cap / v.need) / Math.max(0.1, o.days(v.days))), best = Math.max(...res.ways.map(gain));
    return [...res.ways.map(v => ['→', FARM.wayText(v, o, i)]), [tx('It holds', 'Le caben'), String(o.cap)], [tx('Takes', 'Ocupa'), `${o.w} × ${o.d}`], [tx('It earns', 'Gana'), tx(`up to ${best} of silver a day, without anybody (the beer barrel of the game: 40)`, `hasta ${best} de plata al día, sin nadie (el barril de cerveza del juego: 40)`), best > 90 ? 'bad' : ''], [tx('Needs', 'Necesita'), o.watts ? o.watts + ' W' : o.fuel ? tx(`${WRK.r1(o.rate / o.fuel.e)} ${o.fuel.t[0]} a day`, `${WRK.r1(o.rate / o.fuel.e)} de ${o.fuel.t[1]} al día`) : null], [tx('Costs', 'Cuesta'), [o.stuff.cats ? `${o.cost} ${tx('of', 'de')} ${Builder.tx(o.stuff.t).replace(/^(only|solo) /, '')}` : '', WRK.costText(o.list)].filter(Boolean).join(' + ')]];
  },
  agingArt(c) {
    const kit = KIT.get('building'), W = FARM.mk('WHAT')(c.res.what?.id), o = FARM.an(c.res), l = W.form.map(id => STO.kinds('form').find(k => k.id === id)), f = c.pick(l, k => WRK.fit(c, k.tags)), keep = { form: { k: f.id, p: KIT.params(f, c) }, top: { k: 'none', p: {} } }; kit.fromCard(keep, () => `(${o.w},${o.d})`); if (!['cabinet', 'fridge', 'machine'].includes(f.id)) keep.front = { k: 'none', p: {} }; if (['pallet', 'basket', 'rack', 'pod'].includes(f.id)) keep.side = { k: 'none', p: {} };
    const art = WRK.rollArt(c, 'building', {}, keep); if (o.stuff.cats) art.colour = SLIB.colour(kit, STO.pale()); else if (Builder.tx(art.colour?.name || ['']) === Builder.tx(kit.palettes[STO.pale()].t)) art.colour = SLIB.colour(kit, 1); return art;
  },
  agingSuit(res) {
    const kit = KIT.get('building'), W = FARM.mk('WHAT')(res.what?.id); if (res.madeFor && res.madeFor !== W.id) { res.ways = MAKER.copy(W.ways); } res.madeFor = W.id; if (!res.art) return; if (!W.form.includes(res.art.form?.k) && !res.art.form?.mine) { const f = STO.kinds('form').find(k => k.id === W.form[0]); res.art.form = { k: f.id, p: SLIB.mid(f) }; for (const p of ['front', 'top', 'side']) res.art[p] = { k: 'none', p: {} }; delete res.art._docs; }
    kit.fromCard(res.art, () => { const [w, d] = STO.SIZE[res.size?.id] || [1, 1]; return `(${w},${d})`; }); const pale = Builder.tx(res.art.colour?.name || ['']) === Builder.tx(kit.palettes[STO.pale()].t), stuffed = (WRK.by(STO.STUFF, res.stuff?.id) || STO.STUFF[0]).cats; if (stuffed && !pale) res.art.colour = SLIB.colour(kit, STO.pale()); else if (!stuffed && pale) res.art.colour = SLIB.colour(kit, 1);
  },
  agingText(c) { const o = FARM.an(c.res), v = c.res.ways[0]; return WRK.tell(c, 'aging', [[`Put ${FARM.lab(v.from)[0]} in it, wait ${o.days(v.days)} days, and take out ${FARM.lab(v.to)[0]}.`, `Metes ${FARM.lab(v.from)[1]}, esperas ${o.days(v.days)} días y sacas ${FARM.lab(v.to)[1]}.`], v.best ? [`If you leave it longer, it becomes ${FARM.lab(v.best)[0]}.`, `Si lo dejas más tiempo, se convierte en ${FARM.lab(v.best)[1]}.`] : null, ...o.S.slice(0, 2).map(s => s.say)]); },
  /** The rows of what goes in and what comes out. put(new list) */
  waysBox(ways, key, put) {
    const tx = WRK.tx, i = PXL(), b = el('div'), news = Object.keys(FARM.NEW).map(k => ['new:' + k, FARM.NEW[k].t[i] + tx(' (new)', ' (nuevo)')]), made = MCH.MADE.map(m => [m[0], m[i + 1]]).sort((x, y) => x[1].localeCompare(y[1])), ins = Object.keys(FARM.INS).map(k => [k, FARM.INS[k][i]]).concat(made.filter(m => !FARM.INS[m[0]])), extra = (l, v) => v && !l.some(x => x[0] === v) ? [[v, FARM.lab(v)[i]], ...l] : l, small = (s) => el('span', 'small', s);
    ways.forEach((v, k) => {
      const r = el('div', 'whrow'), r2 = el('div', 'whrow'), ch = (f, x) => put(ways.map((w, q) => q === k ? { ...w, [f]: x } : w)), num = (f, lo = 1, w = '46px') => AR.num(v[f], '', `${key}#${k}#${f}`, (x) => x !== '' && +x >= lo && ch(f, lo === 1 ? Math.round(+x) : +x), w);
      r.append(num('need'), PX.sel(extra(ins, v.from), v.from, `${key}#${k}#from`, (x) => ch('from', x)), '→', num('give'), PX.sel(extra([...news, ...made], v.to), v.to, `${key}#${k}#to`, (x) => ch('to', x)), small(tx('in', 'en')), num('days', 0.05), small(tx('days', 'días'))); if (ways.length > 1) { const x = el('button', 'mini', '×'); x.dataset.key = `${key}#${k}#off`; x.onclick = () => put(ways.filter((_, q) => q !== k)); r.appendChild(x); }
      r2.append(small(tx('it likes from', 'le gusta de')), num('min', -273), small(tx('to', 'a')), num('max', -273), small('°C'), small(tx('left longer it is', 'si se deja más es')), PX.sel([['', tx('the same', 'lo mismo')], ...extra([...news, ...made], v.best)], v.best || '', `${key}#${k}#best`, (x) => put(ways.map((w, q) => { if (q !== k) return w; const n = { ...w, best: x, bestDays: w.bestDays || 15 }; if (!x) { delete n.best; delete n.bestDays; } return n; })))); if (v.best) r2.append(small(tx('after', 'tras')), num('bestDays', 0.05), small(tx('days more', 'días más')));
      const q = StudioEventsUI.defInput('ThingDef', '', (n) => n && ch('from', n)), z = StudioEventsUI.defInput('ThingDef', '', (n) => n && ch('to', n)); q.dataset.key = `${key}#${k}#fromAny`; z.dataset.key = `${key}#${k}#toAny`; const r3 = el('div', 'whrow'); r3.append(small(tx('any other thing goes in:', 'otra cosa cualquiera entra:')), q, small(tx('comes out:', 'sale:')), z); b.append(r, r2, r3);
    });
    const a = el('button', 'mini', tx('＋ another thing it can make', '＋ otra cosa que puede hacer')); a.dataset.key = `${key}#add`; a.onclick = () => put([...ways, { from: 'RawBerries', need: 5, to: 'new:wine', give: 1, days: 6, min: 0, max: 30 }]); b.append(a, el('div', 'small dim', tx('In the game each building has a button to choose which one it makes.', 'En el juego cada edificio tiene un botón para elegir cuál hace.'))); return b;
  },
  wayXml(v, o, id, pad) { const cat = FARM.INS[v.from]?.[3], f = [[cat ? 'fromCategory' : 'from', v.from], ['need', v.need], ['to', id(v.to)], ['give', v.give], ['days', o.days(v.days)], ['temperature', o.any ? null : `${v.min}~${v.max}`], ['spoils', o.spoils ? 'true' : null], ['best', v.best ? id(v.best) : null], ['bestDays', v.best ? o.days(v.bestDays) : null]]; return `${pad}<li>\n${f.filter(x => x[1] !== null).map(([k, x]) => `${pad}  <${k}>${x}</${k}>`).join('\n')}\n${pad}</li>`; },
  /** Writes one of the new products (and what it needs): its def name. */
  async product(k, ctx) {
    if (ctx.got[k]) return ctx.got[k]; const { P, name, defs, es, st } = ctx, q = FARM.NEW[k], e = Builder.xmlEsc, there = (Overview.nodes || []).find(n => n.defName === `${P}_${Builder.camel(q.t[0])}`); if (there) return ctx.got[k] = there.defName;
    const dn = ctx.got[k] = name(Builder.camel(q.t[0])), kit = KIT.get(q.kit), f = kit.places.find(p => p.id === 'thing').kinds.find(x => x.id === q.art), c = MAKER.ctx({ seed: st.seed + Object.keys(ctx.got).length * 77, theme: st.theme, strange: 0, res: {}, opt: {}, turn: {} }, 'art'), art = WRK.rollArt(c, q.kit, {}, { thing: { k: f.id, p: KIT.params(f, c) }, ...(q.kit === 'food' ? { extra: { k: 'none', p: {} }, top: { k: 'none', p: {} } } : { detail: { k: 'none', p: {} } }) });
    const COL = { cheese: ['#e8c456', '#f7e6a0', '#b08a2c'], oldCheese: ['#b9812e', '#e6c27a', '#6e4a1a'], wine: ['#7a2438', '#b8586c', '#461020'], oldWine: ['#3f1626', '#8a4a5c', '#220a14'], jerky: ['#6e3524', '#a8624a', '#401c12'], ham: ['#b4584a', '#eab8a4', '#74302a'], pickles: ['#cfe0d8', '#eef6f0', '#7a9a4a'] }[k]; Object.assign(art.colour.c, q.col || { main: COL[0], light: COL[1], dark: COL[2] }); art.colour.pat = 'none';
    const w = await SPR.save(kit, art, {}, `Things/${P}/Aged/${dn.slice(P.length + 1)}`, { seed: st.seed, theme: st.theme, strange: 0 }), many = q.kit === 'material', gfx = `    <graphicData>\n      <texPath>${w.tex}</texPath>\n      <graphicClass>${many ? 'Graphic_StackCount' : 'Graphic_Single'}</graphicClass>\n    </graphicData>`; es[dn + '.label'] = q.t[1];
    const say = { cheese: ['Milk that waited. It keeps for a long time.', 'Leche que supo esperar. Dura mucho tiempo.'], oldCheese: ['Hard, dark and strong. People remember it.', 'Duro, oscuro y fuerte. La gente lo recuerda.'], wine: ['Berries that became something else in the dark.', 'Bayas que se convirtieron en otra cosa en la oscuridad.'], oldWine: ['Nobody dares to say how old it is.', 'Nadie se atreve a decir cuántos años tiene.'], jerky: ['Hard as a shoe, and good for a long road.', 'Duro como un zapato, y bueno para un camino largo.'], ham: ['Hung for weeks. Thin slices, please.', 'Colgado durante semanas. En lonchas finas, por favor.'], pickles: ['Vegetables in brine. They last more than the winter.', 'Verduras en salmuera. Duran más que el invierno.'], compost: ['Dark earth that smells of forest. Spread on the ground it makes better soil: see "composted soil" in Floors.', 'Tierra oscura que huele a bosque. Extendida en el suelo hace una tierra mejor: mira "tierra abonada" en Suelos.'] }[k]; es[dn + '.description'] = say[1];
    let th = null; if (q.mood) { th = name(`Tasted${dn.slice(P.length + 1)}`); defs.push(`  <ThoughtDef>\n    <defName>${th}</defName>\n    <durationDays>1</durationDays>\n    <stackLimit>1</stackLimit>\n    <stages>\n      <li>\n        <label>${e(q.t[0])}</label>\n        <description>That was worth the wait.</description>\n        <baseMoodEffect>${q.mood}</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`); es[th + '.stages.0.label'] = q.t[1]; es[th + '.stages.0.description'] = 'Mereció la pena esperar.'; }
    const head = (base) => `  <ThingDef ParentName="${base}">\n    <defName>${dn}</defName>\n    <label>${e(q.t[0])}</label>\n    <description>${e(say[0])}</description>\n${gfx}`, stats = (o) => `    <statBases>\n${Object.entries(o).filter(x => x[1] !== null).map(([a, b]) => `      <${a}>${b}</${a}>`).join('\n')}\n    </statBases>`;
    if (q.soil) {
      defs.push(`${head('ResourceBase')}\n    <stackLimit>75</stackLimit>\n    <soundInteract>Stone_Drop</soundInteract>\n    <soundDrop>Stone_Drop</soundDrop>\n${stats({ MaxHitPoints: 60, MarketValue: q.price, Mass: 0.3, Flammability: 0.2, DeteriorationRate: 1 })}\n    <thingCategories>\n      <li>ResourcesRaw</li>\n    </thingCategories>\n  </ThingDef>`); const soil = name('CompostedSoil'); es[soil + '.label'] = 'tierra abonada'; es[soil + '.description'] = 'Compost extendido sobre la tierra. Aquí todo crece casi la mitad más rápido.';
      defs.push(`  <TerrainDef ParentName="NaturalTerrainBase">\n    <defName>${soil}</defName>\n    <label>composted soil</label>\n    <description>Compost spread over the ground. Everything grows almost half as fast again here.</description>\n    <texturePath>Terrain/Surfaces/SoilRich</texturePath>\n    <pollutedTexturePath>Terrain/Surfaces/SoilRichPolluted</pollutedTexturePath>\n    <edgeType>FadeRough</edgeType>\n    <categoryType>Soil</categoryType>\n    <renderPrecedence>336</renderPrecedence>\n    <pathCost>2</pathCost>\n    <natural>false</natural>\n    <designationCategory>Floors</designationCategory>\n    <uiOrder>2990</uiOrder>\n    <terrainAffordanceNeeded>GrowSoil</terrainAffordanceNeeded>\n    <statBases>\n      <WorkToBuild>220</WorkToBuild>\n      <Beauty>-2</Beauty>\n      <BeautyOutdoors>0</BeautyOutdoors>\n      <Cleanliness>-1</Cleanliness>\n    </statBases>\n    <costList>\n      <${dn}>4</${dn}>\n    </costList>\n    <constructEffect>ConstructDirt</constructEffect>\n    <affordances>\n      <li>Light</li>\n      <li>Medium</li>\n      <li>Heavy</li>\n      <li>GrowSoil</li>\n      <li>Diggable</li>\n    </affordances>\n    <fertility>1.4</fertility>\n    <generatedFilth>Filth_Dirt</generatedFilth>\n  </TerrainDef>`);
    } else if (q.drink) defs.push(`${head('DrugBase')}\n    <rotatable>false</rotatable>\n    <stackLimit>25</stackLimit>\n${stats({ DeteriorationRate: 0.5, MarketValue: q.price, Mass: 0.4, Flammability: 0.4, Nutrition: 0.06 })}\n    <techLevel>Neolithic</techLevel>\n    <ingestible>\n      <foodType>Fluid, Processed, Liquor</foodType>\n      <joyKind>Chemical</joyKind>\n      <joy>${q.joy}</joy>\n      <nurseable>true</nurseable>\n      <drugCategory>Social</drugCategory>\n      <ingestSound>Ingest_Beer</ingestSound>\n      <ingestCommandString>Drink {0}</ingestCommandString>\n      <ingestReportString>Drinking {0}.</ingestReportString>\n      <chairSearchRadius>25</chairSearchRadius>\n      <canAutoSelectAsFoodForCaravan>false</canAutoSelectAsFoodForCaravan>\n      <tableDesired>false</tableDesired>\n      <tasteThought>${th}</tasteThought>\n      <outcomeDoers>\n        <li Class="IngestionOutcomeDoer_GiveHediff">\n          <hediffDef>AlcoholHigh</hediffDef>\n          <severity>${q.drink}</severity>\n          <toleranceChemical>Alcohol</toleranceChemical>\n        </li>\n        <li Class="IngestionOutcomeDoer_GiveHediff">\n          <hediffDef>AlcoholTolerance</hediffDef>\n          <toleranceChemical>Alcohol</toleranceChemical>\n          <severity>0.016</severity>\n          <divideByBodySize>true</divideByBodySize>\n        </li>\n      </outcomeDoers>\n    </ingestible>\n    <comps>\n      <li Class="CompProperties_Drug">\n        <chemical>Alcohol</chemical>\n        <addictiveness>0.01</addictiveness>\n        <minToleranceToAddict>0.25</minToleranceToAddict>\n        <existingAddictionSeverityOffset>0.20</existingAddictionSeverityOffset>\n        <needLevelOffset>0.9</needLevelOffset>\n        <listOrder>12</listOrder>\n      </li>\n    </comps>\n  </ThingDef>`), Object.assign(es, { [dn + '.ingestible.ingestCommandString']: 'Beber {0}', [dn + '.ingestible.ingestReportString']: 'Bebiendo {0}.' });
    else defs.push(`${head('OrganicProductBase')}\n    <stackLimit>75</stackLimit>\n    <socialPropernessMatters>true</socialPropernessMatters>\n    <soundInteract>Standard_Drop</soundInteract>\n    <soundDrop>Standard_Drop</soundDrop>\n${stats({ MarketValue: q.price, Mass: WRK.r2(0.02 + q.nut * 0.3), DeteriorationRate: 4, Nutrition: q.nut, FoodPoisonChanceFixedHuman: 0 })}\n    <thingCategories>\n      <li>Foods</li>\n    </thingCategories>\n    <ingestible>\n      <foodType>${q.meat ? 'Meat' : q.veg ? 'VegetableOrFruit' : 'AnimalProduct'}</foodType>\n      <preferability>RawTasty</preferability>${th ? `\n      <tasteThought>${th}</tasteThought>` : ''}${q.joy ? `\n      <joy>${q.joy}</joy>\n      <joyKind>Gluttonous</joyKind>` : ''}\n      <ingestEffect>${q.meat ? 'EatMeat' : 'EatVegetarian'}</ingestEffect>\n      <ingestSound>${q.meat ? 'RawMeat_Eat' : 'RawVegetable_Eat'}</ingestSound>\n    </ingestible>\n    <comps>\n      <li Class="CompProperties_Rottable">\n        <daysToRotStart>${q.rot}</daysToRotStart>\n        <rotDestroys>true</rotDestroys>\n      </li>\n    </comps>\n  </ThingDef>`);
    return dn;
  },
  agingXml(dn, res, o, tex, id, th) {
    const e = Builder.xmlEsc, C = [`      <li Class="{NS}.CompProperties_StudioAging">\n        <capacity>${o.cap}</capacity>\n        <ways>\n${res.ways.map(v => FARM.wayXml(v, o, id, '          ')).join('\n')}\n        </ways>\n      </li>`], R = [], big = Math.max(o.w, o.d); if (o.watts) C.push(WRK.power(o.watts), '      <li Class="CompProperties_Breakdownable" />'); if (o.fuel) C.push(WRK.refuel(o.fuel, { rate: o.rate, cap: Math.max(5, Math.round(o.rate * 10)), more: ['<showAllowAutoRefuelToggle>true</showAllowAutoRefuelToggle>', '<canEjectFuel>true</canEjectFuel>'] }), '      <li Class="CompProperties_Flickable" />');
    if (th) R.push({ on: 'AgeTaken', actions: [{ cls: 'Action_Thought', target: 'Other', thought: th }] }); if (o.has('pops')) R.push({ on: 'AgeReady', chance: 0.05, actions: [{ cls: 'Action_Explode', target: 'Self', damage: 'Bomb', explosionRadius: 1.9, amount: 12 }] }); if (R.length) C.push(`      <li Class="{NS}.CompProperties_Events">\n${POW.xml({ rules: R }, '        ')}\n      </li>`);
    return `  <ThingDef ParentName="BuildingBase">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>
    <drawerType>MapMeshAndRealTime</drawerType>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(${big},${big})</drawSize>
      <damageData>
        <rect>(0.05,0.1,0.9,0.9)</rect>
      </damageData>
    </graphicData>
    <size>(${o.w},${o.d})</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>42</pathCost>
    <fillPercent>0.45</fillPercent>
    <canOverlapZones>false</canOverlapZones>
    <rotatable>true</rotatable>
    <tickerType>${o.fuel || o.watts ? 'Normal' : 'Rare'}</tickerType>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <designationCategory>Production</designationCategory>
    <uiOrder>2712</uiOrder>
    <minifiedDef>MinifiedThing</minifiedDef>
    <thingCategories>
      <li>BuildingsProduction</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <WorkToBuild>${o.work}</WorkToBuild>
      <Mass>${o.mass}</Mass>
      <Flammability>${o.flam}</Flammability>
      <Beauty>${o.beauty}</Beauty>
    </statBases>${o.stuff.cats ? `\n    <stuffCategories>\n${WRK.li(o.stuff.cats, '      ')}\n    </stuffCategories>\n    <costStuffCount>${o.cost}</costStuffCount>` : ''}${Object.keys(o.list).length ? `\n    <costList>\n${WRK.rows(o.list, '      ')}\n    </costList>` : ''}${o.runs !== 'none' ? '\n    <researchPrerequisites>\n      <li>Electricity</li>\n    </researchPrerequisites>' : ''}
${o.stuff.cats ? '' : '    <constructEffect>ConstructWood</constructEffect>\n'}    <building>
      <destroySound>BuildingDestroyed_Wood_Small</destroySound>
    </building>
    <comps>
${C.join('\n')}
    </comps>
  </ThingDef>`;
  },
  async makeAging(res, st) {
    const P = await Builder.prefix(), o = FARM.an(res), name = WRK.names(P), dn = name(Builder.camel(res.name.en)), short = dn.slice(P.length + 1), kit = KIT.get('building'), defs = [], es = { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es }, ctx = { P, name, defs, es, st, got: {} }; await FARM.shared('Aging', P);
    for (const v of res.ways) for (const d of [v.to, v.best]) if (d?.startsWith('new:')) await FARM.product(d.slice(4), ctx); const id = (d) => d.startsWith('new:') ? ctx.got[d.slice(4)] : d;
    let th = null; const j = o.S.find(s => s.mood); if (j) { th = name(`Opened${short}`); defs.push(`  <ThoughtDef>\n    <defName>${th}</defName>\n    <durationDays>1</durationDays>\n    <stackLimit>1</stackLimit>\n    <stages>\n      <li>\n        <label>${j.name[0]}</label>\n        <description>I opened it at the right time.</description>\n        <baseMoodEffect>${j.mood}</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`); es[th + '.stages.0.label'] = j.name[1]; es[th + '.stages.0.description'] = 'La abrí en el momento justo.'; }
    const w = await SPR.save(kit, res.art, {}, `Things/${P}/Aging/${short}`, { seed: st.seed, theme: st.theme, strange: st.strange }); return WRK.write('Aging', [FARM.agingXml(dn, res, o, w.tex, id, th), ...defs], es, dn);
  },
  aging() {
    const tx = WRK.tx, key = 'age', num = (c) => FARM.an(c.res);
    return {
      id: 'aging', icon: '🧀', t: ['Something that ages (cheese, wine, compost…)', 'Algo que madura (queso, vino, compost…)'], d: ['A vat, a barrel, a smokehouse or a compost heap: something is put in, it waits some days, and comes out as another thing. Left longer, it can become something better. The cheese, the wine and the rest are made with it.', 'Una cuba, una barrica, un secadero o una compostera: metes algo, espera unos días y sale convertido en otra cosa. Si se deja más, puede salir algo mejor. El queso, el vino y lo demás se crean a la vez.'],
      options: [{ id: 'what', t: ['What', 'Qué'], def: '', values: [['', ['any', 'cualquiera']], ...FARM.WHAT.map(z => [z.id, z.t])] }], head: (res) => WRK.head('building', res.art, [0, 1, 2], key, FARM.agingFacts(res)), title: (res) => res.name?.[WRK.lang()] || '?', after: (st) => FARM.agingSuit(st.res),
      lines: [
        WRK.one(key, 'what', ['What it is', 'Qué es'], FARM.WHAT, { w: (q, c) => c.opt.what ? (q.id === c.opt.what ? 1 : 0) : 1 }),
        { id: 'ways', t: ['What goes in and what comes out', 'Qué entra y qué sale'], follow: true, roll: (c) => { const W = FARM.mk('WHAT')(c.res.what?.id); c.res.madeFor = W.id; return MAKER.copy(W.ways); }, show: (v, c) => { const d = el('div'), o = num(c); v.forEach(x => d.appendChild(el('div', '', FARM.wayText(x, o, PXL())))); return d; }, edit: (v, c, set) => FARM.waysBox(v, 'mk#age#way', set) },
        { id: 'size', t: ['Size and how much fits', 'Tamaño y cuánto cabe'], roll: (c) => ({ id: c.pick(['1x1', '1x1', '1x1', '2x1', '2x2']) }), show: (v, c) => { const o = num(c); return `${o.w} × ${o.d}: ${o.cap}`; }, edit: (v, c, set) => { const b = el('div'), o = num(c); b.append(PX.sel(Object.keys(STO.SIZE).map(f => [f, f.replace('x', ' × ')]), v.id, 'mk#age#size', (n) => set({ ...v, id: n })), WRK.numbers(key, [['cap', 'things that fit', 'cosas que caben'], ['cost', 'material', 'material']], o, v.own || {}, (n) => set({ ...v, own: n }))); return b; } },
        WRK.one(key, 'runs', ['It works with', 'Funciona con'], FARM.RUNS, { roll: (q, c) => ({ id: q.id, ...(q.id === 'fuel' ? { fuel: c.pick(WRK.FUEL.filter(f => !f.odd), f => f.w).id } : {}) }), fix: (q) => ({ id: q.id, ...(q.id === 'fuel' ? { fuel: 'wood' } : {}) }), more: (v, c, set) => v.id === 'fuel' ? PX.sel(WRK.FUEL.map(f => [f.id, Builder.tx(f.t)]), v.fuel || 'wood', 'mk#age#fuel', (n) => set({ ...v, fuel: n })) : el('span') }), WRK.one(key, 'stuff', ['Made of', 'Hecha de'], STO.STUFF, { w: (q) => q.id === 'wood' ? 3 : 1 }),
        WRK.art(key, 'building', (c) => FARM.agingArt(c), ['form', 'front', 'side', 'extra']), WRK.many(key, 'good', ['Good sides', 'Lados buenos'], FARM.GOOD, '＋', { roll: (c) => WRK.rollMany(c, FARM.GOOD, c.chance(0.55 + c.strange * 0.3) ? 1 : 0) }), WRK.many(key, 'weak', ['Weak sides', 'Puntos débiles'], FARM.WEAK, '－', { roll: (c) => { const G = (c.res.good || []).map(i => WRK.by(FARM.GOOD, i)); return G.length || c.chance(0.3) ? WRK.rollWeak(c, FARM.WEAK, G) : []; } }),
        WRK.name(key, (c) => WRK.rollName(c, c.pick(FARM.mk('WHAT')(c.res.what?.id).noun))), WRK.text(key, (c) => FARM.agingText(c)),
      ],
      points: (res) => { const good = WRK.r1((res.good || []).reduce((a, i) => a + WRK.by(FARM.GOOD, i).v, 0)), bad = WRK.r1((res.weak || []).reduce((a, i) => a + WRK.by(FARM.WEAK, i).v, 0) + (FARM.an(res).runs === 'none' ? 0 : 0.8)); return { good, bad, cls: good > bad + 1.2 ? 'bad' : '', text: good > bad + 1.2 ? tx('a lot of good for nothing: add a weak side', 'mucho bueno a cambio de nada: añade un punto débil') : tx('the wait pays for it', 'la espera lo paga') }; },
      card: (res) => { const d = el('div'), g = el('div', 'guncard'); g.append(WRK.pic('building', res.art, 0, 110)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', FARM.wayText(res.ways[0], FARM.an(res), PXL()))); return d; }, make: (res, st) => FARM.makeAging(res, st),
    };
  },
};
MAKER.recipes.push(FARM.seeds(), FARM.aging());

// ------------------------------------------------------------------------------------------------ their cards
{
  const at = (cls) => { const e = PX.el(), i = AR.compIndex(e, cls); return i < 0 ? null : { x: PX.kids(PX.child(e, 'comps'))[i], P: `comps/li[${i}]/` }; }, val = (c, f, d) => PX.child(c.x, f)?.textContent.trim() || d, SP = window.BUILD_SPECIALS, tx = (a, b) => PX.tx(a, b), small = (s) => el('span', 'small', s);
  const plant = (v, key, on) => { const w = StudioEventsUI.defInput('ThingDef', v, on); w.dataset.key = key; return w; };
  // an item that is a seed
  SP.seed = {
    get: () => at('CompProperties_StudioSeed'), has: () => !!SP.seed.get(),
    async add() { const P = await Builder.prefix(); await FARM.shared('Seeds', P); await Builder.edit([{ op: 'addItem', path: 'comps', cls: `${await StudioEventsUI.namespace()}.CompProperties_StudioSeed` }, { op: 'set', path: 'comps/li[last]/plant', value: FARM.mine()[0] || 'Plant_Potato' }, { op: 'set', path: 'comps/li[last]/perHarvest', value: '1~2' }]); await StudioEventsUI.build(); },
    render(card) {
      const c = SP.seed.get(); if (!c) return; const set = (f, v) => PX.set(c.P + f, String(v)), r = el('div', 'whrow'), r2 = el('div', 'whrow'), num = (row, l, f, d, w = '52px') => row.append(small(l), AR.num(val(c, f, d), '', 'sd#' + f, (x) => x !== '' && +x >= 0 && set(f, x), w)), chk = (row, l, f, d) => { const b = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = val(c, f, d) === 'true'; i.dataset.key = 'sd#' + f; i.onchange = () => set(f, i.checked); b.append(i, ' ' + l); row.appendChild(b); };
      PX.help(card, tx('From this item a plant is sown. The harvest of that plant gives some back. The strain (+1, +2…) makes the plant grow faster and give more, and the best seeds are sown first.', 'De esta cosa se siembra una planta. La cosecha de esa planta devuelve algunas. La casta (+1, +2…) hace que la planta crezca más rápido y dé más, y primero se siembran las mejores semillas.')); r.append(small(tx('it grows into', 'de ella sale')), plant(val(c, 'plant', ''), 'sd#plant', (v) => v && set('plant', v))); chk(r, tx('that plant cannot be sown without it', 'esa planta no se puede sembrar sin ella'), 'needed', 'true');
      const h = val(c, 'perHarvest', '1~2').split('~'); r2.append(small(tx('each harvest gives back', 'cada cosecha devuelve')), AR.num(h[0], '', 'sd#lo', (x) => +x >= 0 && set('perHarvest', `${x}~${Math.max(+x, +h[1] || 0)}`), '46px'), '~', AR.num(h[1] ?? h[0], '', 'sd#hi', (x) => +x >= 0 && set('perHarvest', `${Math.min(+h[0], +x)}~${x}`), '46px')); num(r2, tx('best strain +', 'mejor casta +'), 'strains', '5'); num(r2, tx('at the start of a game', 'al empezar una partida'), 'start', '0'); chk(r2, tx('traders sell it', 'la venden los comerciantes'), 'traders', 'true');
      const r3 = el('div', 'whrow'); num(r3, tx('chance of a better plant (0-1)', 'probabilidad de una planta mejor (0-1)'), 'better', '0.12'); num(r3, tx('of a worse one', 'de una peor'), 'worse', '0.06'); num(r3, tx('each + grows faster (0-1)', 'cada + crece más rápido (0-1)'), 'growth', '0.05'); num(r3, tx('and gives more', 'y da más'), 'yield', '0.08'); card.append(r, r2, r3);
    },
  };
  // a plant: the way to its seeds
  SP.cropSeed = { has: () => true, render(card) {
    PX.help(card, tx('With "Make its seeds" this plant needs its seed to be sown, and its best plants give better ones. In its rules there are two moments, "it is sown" and "it is harvested", and in rules and colours a condition: how good its strain is.', 'Con «Hacer sus semillas» esta planta necesita su semilla para sembrarse, y sus mejores plantas dan otras mejores. En sus reglas hay dos momentos, «la siembran» y «la cosechan», y en las reglas y los colores una condición: lo buena que es su casta.'));
    const b = el('button', '', tx('🌱 Make its seeds', '🌱 Hacer sus semillas')), d = Builder.node?.defName; b.dataset.key = 'sd#make'; b.onclick = async () => { await MAKER.open('seeds'); MAKER.s.res.crops = [d]; MAKER.draw(); }; card.appendChild(b);
  } };
  // a building where things age
  SP.aging = {
    get: () => at('CompProperties_StudioAging'), has: () => !!SP.aging.get(),
    async add() { const P = await Builder.prefix(), ns = await StudioEventsUI.namespace(); await FARM.shared('Aging', P); const v = (p) => { const q = Builder.view.find(Builder.desc.root, p); return (q ? (q.present ? q.value : q.inherited) : '') || ''; }, ops = [{ op: 'addItem', path: 'comps', cls: `${ns}.CompProperties_StudioAging` }, { op: 'set', path: 'comps/li[last]/capacity', value: '25' }, { op: 'addItem', path: 'comps/li[last]/ways', value: '' }, ...[['from', 'Wort'], ['need', '1'], ['to', 'Beer'], ['give', '1'], ['days', '6'], ['temperature', '0~32']].map(([f, x]) => ({ op: 'set', path: `comps/li[last]/ways/li[0]/${f}`, value: x }))]; if (!v('tickerType') || v('tickerType') === 'Never') ops.push({ op: 'set', path: 'tickerType', value: 'Rare' }); if (v('drawerType') !== 'MapMeshAndRealTime' && v('drawerType') !== 'RealtimeOnly') ops.push({ op: 'set', path: 'drawerType', value: 'MapMeshAndRealTime' }); await Builder.edit(ops); await StudioEventsUI.build(); },
    rows(c) { return PX.kids(PX.child(c.x, 'ways')).map(w => { const g = (f, d) => PX.child(w, f)?.textContent.trim() || d, t = g('temperature', '-999~999').split('~'); return { from: g('fromCategory') || g('from', 'Wort'), need: +g('need', '1'), to: g('to', 'Beer'), give: +g('give', '1'), days: +g('days', '6'), min: +t[0], max: +t[1], spoils: g('spoils') === 'true', ...(g('best') ? { best: g('best'), bestDays: +g('bestDays', '15') } : {}) }; }); },
    async write(c, l) {
      const P = await Builder.prefix(), defs = [], es = {}, ctx = { P, name: WRK.names(P), defs, es, st: { seed: MAKER.newSeed(), theme: '' }, got: {} }, dn = Builder.node.defName; for (const v of l) for (const f of ['to', 'best']) if (v[f]?.startsWith('new:')) v[f] = await FARM.product(v[f].slice(4), ctx);
      const old = SP.aging.rows(c), ops = []; old.forEach((o, i) => { if (i >= l.length) ops.unshift({ op: 'remove', path: `${c.P}ways/li[${i}]` }); }); l.forEach((v, i) => { if (i >= old.length) ops.push({ op: 'addItem', path: c.P + 'ways', value: '' }); const cat = !!FARM.INS[v.from]?.[3], p = `${c.P}ways/li[${i}]/`, was = old[i] || {}, s = (f, x, y) => { if (String(x ?? '') !== String(y ?? '')) ops.push({ op: 'set', path: p + f, value: String(x ?? '') }); }; if (v.from !== was.from) { s(cat ? 'fromCategory' : 'from', v.from); if (was.from) s(cat ? 'from' : 'fromCategory', '', 'x'); } for (const f of ['need', 'to', 'give', 'days', 'best', 'bestDays']) s(f, v[f], was[f]); if (v.min !== was.min || v.max !== was.max) s('temperature', `${v.min}~${v.max}`); });
      if (ops.length) await Builder.edit(ops); if (defs.length) await WRK.write('Aging', defs, es, dn);
    },
    render(card) {
      const c = SP.aging.get(); if (!c) return; const r = el('div', 'whrow'); PX.help(card, tx('Something is put in this building, waits some days and comes out as another thing. People fill it and empty it by themselves. With electricity or fuel among its properties, it only works while it has them.', 'En este edificio se mete algo, espera unos días y sale convertido en otra cosa. La gente lo llena y lo vacía sola. Si tiene electricidad o combustible entre sus propiedades, solo funciona mientras los tenga.')); r.append(small(tx('it holds', 'le caben')), AR.num(val(c, 'capacity', '25'), '', 'ag#cap', (x) => +x >= 1 && PX.set(c.P + 'capacity', String(Math.round(+x))), '54px')); card.append(r, FARM.waysBox(SP.aging.rows(c), 'ag#way', (l) => SP.aging.write(c, l)));
      PX.help(card, tx('In its rules: "something is put in it", "what was ageing in it is ready", "what aged in it is taken out". In rules and colours: how far it has aged.', 'En sus reglas: «meten algo para que madure», «lo que maduraba dentro está listo», «sacan lo que maduró dentro». En reglas y colores: cuánto ha madurado.'));
    },
  };
  window.BUILD_CAPS.push({ id: 'seed', g: 'comps', special: 'seed', comp: 'CompProperties_StudioSeed', t: ['🌱 It is a seed: a plant is sown with it', '🌱 Es una semilla: con ella se siembra una planta'], kinds: ['item'] }, { id: 'cropSeed', g: 'comps', special: 'cropSeed', core: ['plant'], t: ['🌱 Its seeds', '🌱 Sus semillas'], kinds: ['plant'] }, { id: 'aging', g: 'comps', special: 'aging', comp: 'CompProperties_StudioAging', t: ['🧀 Things age in it (cheese, wine, compost)', '🧀 Dentro maduran cosas (queso, vino, compost)'], kinds: ['building'] });
}
