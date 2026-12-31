// FOOD THAT TASTES OF WHAT IT IS MADE OF (plan 6, D1; in the game: Kitchen.cs). One maker for the whole kitchen: which tastes there are and what
// they do, which go well or badly together, what each person likes, getting bored, and sauces and spices with their picture. And its card.
//   res = { tastes: [{ id, mood, eff: { id, L } | null }], pairs: [{ a, b, mood }], likes, bored, sauces: [{ base, own? }], art }
'use strict';

const KITCH = {
  // the tastes. things and cats = the ingredients of the game that have it (a thing by its name wins over its category)
  TASTES: [
    { id: 'hearty', t: ['hearty', 'contundente'], col: '#9a4a34', cats: ['MeatRaw'], mood: 1, w: 3, tags: ['beast', 'blood', 'strong', 'fierce'] }, { id: 'fresh', t: ['fresh', 'fresco'], col: '#7fae4a', cats: ['PlantFoodRaw'], mood: 0.5, w: 3, tags: ['plant', 'calm', 'heal'] },
    { id: 'sweet', t: ['sweet', 'dulce'], col: '#d9718a', things: ['RawBerries', 'Chocolate', 'Ambrosia'], mood: 1.5, w: 3, tags: ['social', 'royal', 'fast', 'love'] }, { id: 'creamy', t: ['creamy', 'cremoso'], col: '#f2e6c0', things: ['Milk'], cats: ['AnimalProductRaw'], mood: 1, w: 2.5, tags: ['calm', 'life', 'food'] },
    { id: 'plain', t: ['plain', 'soso'], col: '#d9c690', things: ['RawRice', 'RawCorn'], mood: -0.5, w: 2.2, tags: ['poor', 'old'] }, { id: 'earthy', t: ['earthy', 'terroso'], col: '#8a6a48', things: ['RawPotatoes', 'RawFungus'], mood: 0, w: 2.2, tags: ['fungus', 'dark', 'stone', 'swamp'] },
    { id: 'strange', t: ['strange', 'raro'], col: '#7a5ad0', things: ['InsectJelly', 'Meat_Megaspider', 'Meat_Twisted', 'RawToxipotato'], mood: -1, w: 1.6, tags: ['alien', 'insect', 'poison', 'scary'] }, { id: 'sea', t: ['of the sea', 'a mar'], col: '#5fa8c8', cats: ['Fish'], dlc: 'Odyssey', mood: 1, w: 1, tags: ['water', 'cold'] },
    // these come only from sauces, spices, or things of yours
    { id: 'spicy', t: ['spicy', 'picante'], col: '#e0452a', mood: 1, w: 2.4, sauce: true, tags: ['fire', 'fierce', 'sun'] }, { id: 'salty', t: ['salty', 'salado'], col: '#e9eef2', mood: 1.5, w: 2.4, sauce: true, tags: ['water', 'stone'] }, { id: 'sour', t: ['sour', 'ácido'], col: '#c9d93a', mood: 0.5, w: 1.6, sauce: true, tags: ['plant', 'poison'] },
    { id: 'smoky', t: ['smoky', 'ahumado'], col: '#6b4a3a', mood: 1, w: 1.6, sauce: true, tags: ['fire', 'wood', 'rusty'] }, { id: 'bitter', t: ['bitter', 'amargo'], col: '#4a5a34', mood: -0.5, w: 1.2, sauce: true, tags: ['dark', 'old', 'heal'] }, { id: 'aromatic', t: ['aromatic', 'aromático'], col: '#5f9e58', mood: 1, w: 1.8, sauce: true, tags: ['holy', 'plant', 'royal'] },
  ],
  // what goes well and badly: [a, b, mood, English, Spanish]
  PAIRS: [['hearty', 'smoky', 3, 'from the embers', 'a la brasa'], ['hearty', 'earthy', 2, 'a real stew', 'un buen guiso'], ['hearty', 'sweet', 1.5, 'sweet and meaty', 'carne agridulce'], ['hearty', 'aromatic', 2.5, 'a feast roast', 'asado de fiesta'], ['fresh', 'salty', 2, 'well dressed', 'bien aliñado'], ['fresh', 'sour', 2, 'a crisp salad', 'una ensalada viva'], ['sweet', 'creamy', 3, 'a dessert', 'un postre'], ['plain', 'spicy', 3, 'it wakes the dish up', 'despierta el plato'], ['plain', 'salty', 2, 'simple and good', 'sencillo y bueno'], ['earthy', 'creamy', 2.5, 'like a puree', 'como un puré'], ['sea', 'sour', 3, 'fish with a squeeze of sour', 'pescado con un toque ácido'], ['sweet', 'spicy', 1.5, 'sweet that bites', 'dulce que pica'], ['earthy', 'aromatic', 2, 'smells of the woods', 'huele a bosque'], ['strange', 'spicy', 2, 'you cannot tell what it was', 'no se nota lo que era'],
    ['creamy', 'sour', -3, 'it has curdled', 'se ha cortado'], ['sweet', 'salty', -1.5, 'somebody mixed up the jars', 'alguien confundió los botes'], ['sea', 'creamy', -2, 'fish and milk', 'pescado con leche'], ['sweet', 'bitter', -1, 'it leaves a bad mouth', 'deja mala boca'], ['strange', 'sweet', -2, 'sweet and wrong', 'dulce y siniestro'], ['strange', 'creamy', -3, 'it moves', 'se mueve'], ['smoky', 'sour', -1.5, 'like a wet fire', 'a fuego mojado'], ['bitter', 'sea', -2, 'like the bottom of a harbour', 'a fondo de puerto']],
  LIKES: [{ id: 'none', t: ['nobody has a favourite', 'nadie tiene un favorito'], v: 0, w: 0.5 }, { id: 'soft', t: ['a little', 'un poco'], v: 2, w: 1.2 }, { id: 'normal', t: ['each person loves one taste and cannot stand another', 'a cada persona le encanta un sabor y no soporta otro'], v: 4, w: 3 }, { id: 'strong', t: ['very much: they are picky eaters', 'muchísimo: son muy quisquillosos'], v: 8, w: 1, tags: ['royal', 'fierce', 'love'] }],
  BORED: [{ id: 'none', t: ['never', 'nunca'], n: 0, m: 0, vary: 0, vm: 0, w: 0.6 }, { id: 'slow', t: ['after a week of the same', 'tras una semana de lo mismo'], n: 12, m: -3, vary: 4, vm: 3, w: 1.2 }, { id: 'normal', t: ['after five times the same', 'tras cinco veces lo mismo'], n: 5, m: -3, vary: 4, vm: 3, w: 3 }, { id: 'fast', t: ['the second time already', 'ya a la segunda vez'], n: 2, m: -5, vary: 3, vm: 5, w: 0.7, tags: ['royal', 'fast'] }],
  // sauces and spices. from = [thing or category, how many]; the picture = a shape of the material or food kit
  SAUCES: [
    { id: 'salt', taste: 'salty', t: ['salt', 'sal'], from: [['BlocksSandstone', 5]], n: 25, art: ['material', 'powder'], col: '#eef1f4', w: 1.6, tags: ['stone', 'water'] }, { id: 'brine', taste: 'salty', t: ['brine sauce', 'salsa de salmuera'], from: [['PlantFoodRaw', 10, 1]], n: 10, art: ['material', 'jars'], col: '#c9d6c0', w: 1, tags: ['water'] },
    { id: 'chili', taste: 'spicy', t: ['hot sauce', 'salsa picante'], from: [['RawBerries', 8]], n: 10, art: ['material', 'jars'], col: '#d8341e', mood: 0.5, w: 1.6, tags: ['fire', 'fierce'] }, { id: 'pepper', taste: 'spicy', t: ['burning powder', 'polvo de fuego'], from: [['PlantFoodRaw', 12, 1]], n: 20, art: ['material', 'powder'], col: '#b8481e', w: 1, tags: ['fire', 'sun'] },
    { id: 'vinegar', taste: 'sour', t: ['vinegar', 'vinagre'], from: [['RawBerries', 10]], n: 12, art: ['food', 'bottle'], col: '#d9b84a', w: 1.3, tags: ['plant', 'old'] }, { id: 'smoke', taste: 'smoky', t: ['smoke syrup', 'sirope de humo'], from: [['WoodLog', 5]], n: 10, art: ['material', 'jars'], col: '#5a3a28', w: 1.2, tags: ['fire', 'wood'] },
    { id: 'jam', taste: 'sweet', t: ['berry jam', 'mermelada de bayas'], from: [['RawBerries', 15]], n: 10, art: ['material', 'jars'], col: '#a8285a', mood: 0.5, w: 1.4, tags: ['social', 'love'] }, { id: 'cream', taste: 'creamy', t: ['thick cream', 'nata espesa'], from: [['Milk', 8]], n: 10, art: ['food', 'bottle'], col: '#f6eed6', w: 1, tags: ['calm', 'life'] },
    { id: 'herbs', taste: 'aromatic', t: ['dried herbs', 'hierbas secas'], from: [['MedicineHerbal', 1]], n: 15, art: ['material', 'sack'], col: '#6f9a4e', w: 1.5, tags: ['plant', 'holy', 'heal'] }, { id: 'incense', taste: 'aromatic', t: ['temple spice', 'especia de templo'], from: [['SmokeleafLeaves', 8]], n: 12, art: ['material', 'powder'], col: '#c98a3a', mood: 1, w: 0.7, tags: ['holy', 'royal'] },
    { id: 'gall', taste: 'bitter', t: ['bitter drops', 'gotas amargas'], from: [['PsychoidLeaves', 4]], n: 10, art: ['food', 'bottle'], col: '#3f5a2a', w: 0.6, tags: ['dark', 'heal'] }, { id: 'jelly', taste: 'strange', t: ['pale jelly', 'jalea pálida'], from: [['InsectJelly', 5]], n: 12, art: ['material', 'jelly'], col: '#b79ae8', w: 0.6, tags: ['alien', 'insect'] },
  ],
  by: (f, id) => KITCH[f].find(x => x.id === id), taste: (id) => KITCH.by('TASTES', id) || { id, t: [id, id], col: '#999999', mood: 0 }, effs: () => SET.effects().filter(e => !e.own),
  ING: { MeatRaw: ['meat', 'carne'], PlantFoodRaw: ['vegetables', 'verduras'], AnimalProductRaw: ['eggs', 'huevos'], Fish: ['fish', 'pescado'], RawBerries: ['berries', 'bayas'], Chocolate: ['chocolate', 'chocolate'], Ambrosia: ['ambrosia', 'ambrosía'], Milk: ['milk', 'leche'], RawRice: ['rice', 'arroz'], RawCorn: ['corn', 'maíz'], RawPotatoes: ['potatoes', 'patatas'], RawFungus: ['fungus', 'hongos'], InsectJelly: ['insect jelly', 'jalea de insecto'], Meat_Megaspider: ['insect meat', 'carne de insecto'], Meat_Twisted: ['twisted meat', 'carne retorcida'], RawToxipotato: ['toxipotatoes', 'toxipatatas'], BlocksSandstone: ['sandstone blocks', 'bloques de arenisca'], WoodLog: ['wood', 'madera'], MedicineHerbal: ['herbal medicine', 'medicina natural'], SmokeleafLeaves: ['smokeleaf leaves', 'hojas de humo'], PsychoidLeaves: ['psychoid leaves', 'hojas de psicoide'] },
  ing: (d) => (KITCH.ING[d] || [d, d])[PXL()], DLC: { Meat_Twisted: 'Anomaly', RawToxipotato: 'Biotech' }, s1: (n) => (n > 0 ? '+' : '') + WRK.r1(n),
  // the pairs that make sense with the tastes there are
  open: (res) => { const T = new Set([...res.tastes.map(t => t.id)]); return KITCH.PAIRS.filter(p => T.has(p[0]) && T.has(p[1])); },
  pair: (a, b) => KITCH.PAIRS.find(p => p[0] === a && p[1] === b || p[0] === b && p[1] === a),
  /** What a dish of some tastes is worth: the same sum the game makes (without likes and boredom). */
  worth(res, ids) { let m = 0; const why = []; for (const i of ids) m += res.tastes.find(t => t.id === i)?.mood || 0; for (const p of res.pairs) if (ids.includes(p.a) && ids.includes(p.b)) { m += p.mood; why.push(p); } return { m: WRK.r1(m), why }; },

  // ------------------------------------------------------------------------------------------------ rolling
  rollTastes(c) {
    const base = KITCH.TASTES.filter(t => !t.sauce && !t.dlc && c.chance(0.55 + 0.15 * t.w)), more = c.sample(KITCH.TASTES.filter(t => t.sauce), c.int(2, 4), t => t.w * WRK.fit(c, t.tags)), out = [...base, ...more]; for (const id of ['hearty', 'fresh', 'sweet']) if (!out.some(t => t.id === id)) out.unshift(KITCH.taste(id));
    return out.map(t => { const e = c.chance(0.18 + 0.4 * c.strange) ? c.pick(KITCH.effs(), x => 0.2 + 2.5 * TAGS.fit(x.tags || [], new Map(t.tags.map(k => [k, 1])))) : null; return { id: t.id, mood: t.mood, eff: e ? { id: e.id, L: c.pick([0, 1], i => [3, 1][i]) } : null }; });
  },
  rollPairs(c) { const l = KITCH.open(c.res), good = l.filter(p => p[2] > 0), bad = l.filter(p => p[2] < 0); return [...c.sample(good, Math.min(good.length, c.int(3, 6))), ...c.sample(bad, Math.min(bad.length, c.int(1, 3)))].map(([a, b, mood]) => ({ a, b, mood })); },
  rollSauces(c) { const T = c.res.tastes.map(t => t.id), l = KITCH.SAUCES.filter(s => T.includes(s.taste)); return c.sample(l, Math.min(l.length, c.int(2, 4)), s => s.w * WRK.fit(c, s.tags) * (KITCH.taste(s.taste).sauce ? 2.5 : 0.5)).map(s => ({ base: s.id })); },
  sauce(x) { const b = KITCH.by('SAUCES', x.base) || KITCH.SAUCES[0], o = x.own || {}; return { ...b, taste: o.taste || b.taste, name: o.name || b.t, mood: o.mood ?? b.mood ?? 0, n: o.n ?? b.n, dishes: o.dishes ?? 4, from: b.from.filter(f => f[1]) }; },
  sauceArt(s, seed) { const [kid, id] = s.art, kit = KIT.get(kid), c = MAKER.ctx({ seed: seed || 5, turn: {}, theme: '', res: {}, opt: {}, strange: 0.1 }, 'a'), pl = kit.places.find(p => p.kinds.some(k => k.id === id)), dark = '#' + SH.mix(SH.rgb(s.col), [32, 20, 12], 0.45).map(x => Math.round(x).toString(16).padStart(2, '0')).join(''); return WRK.rollArt(c, kid, {}, { [pl.id]: WRK.piece(kid, pl.id, id, c), ...(kid === 'material' ? { detail: { k: 'none', p: {} } } : {}), colour: { name: ['sauce', 'salsa'], c: Object.fromEntries(Object.keys(kit.colours).map(k => [k, k === 'dark' ? dark : k === 'light' ? '#efe6d0' : k === 'accent' ? (id === 'jars' ? '#8a6a48' : s.col) : s.col])), pat: 'none', patAmount: 0.4, patScale: 0.05 } }); },

  // ------------------------------------------------------------------------------------------------ writing it
  effXml(dn, e, L, lab) { return `  <HediffDef>
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(lab)}</label>
    <description>${Builder.xmlEsc('What they ate does something to them for a few hours.')}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.8, 0.9, 0.6)</defaultLabelColor>
    <initialSeverity>0.3</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <isBad>false</isBad>
    <comps>
      <li Class="HediffCompProperties_Disappears">
        <disappearsAfterTicks>15000~20000</disappearsAfterTicks>
        <showRemainingTime>true</showRemainingTime>
      </li>
    </comps>
    <stages>
      <li>
${BOD.stageXml([{ x: e, L }])}
      </li>
    </stages>
  </HediffDef>`; },
  tasteXml(t, hd) {
    const T = KITCH.taste(t.id), one = (d, dlc) => `            <li${dlc ? ` MayRequire="Ludeon.RimWorld.${dlc}"` : ''}>${d}</li>`, own = t.things || T.things || [], cats = t.cats || T.cats || [];
    return `      <li>
        <id>${t.id}</id>
        <label>${T.t[0]}</label>
        <color>${T.col.length === 7 ? `(${SH.rgb(T.col).map(x => WRK.r2(x / 255)).join(', ')})` : '(1, 1, 1)'}</color>${own.length ? `\n        <things>\n${own.map(d => one(d, KITCH.DLC[d])).join('\n')}\n        </things>` : ''}${cats.length ? `\n        <categories>\n${cats.map(d => one(d, d === 'Fish' ? 'Odyssey' : '')).join('\n')}\n        </categories>` : ''}
        <mood>${t.mood}</mood>${hd ? `\n        <gives>${hd}</gives>` : ''}
      </li>`;
  },
  sauceXml(dn, s, w, cls) { return `  <ThingDef ParentName="ResourceBase">
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(s.name[0])}</label>
    <description>${Builder.xmlEsc(`It gives food a ${KITCH.taste(s.taste).t[0]} taste. Keep it near the stove: whoever cooks uses it by themselves.`)}</description>
    <graphicData>
      <texPath>${w}</texPath>
      <graphicClass>${cls}</graphicClass>
    </graphicData>
    <stackLimit>75</stackLimit>
    <healthAffectsPrice>false</healthAffectsPrice>
    <statBases>
      <MaxHitPoints>50</MaxHitPoints>
      <MarketValue>${WRK.r1(1.2 + 14 / s.n + Math.max(0, s.mood))}</MarketValue>
      <Mass>0.03</Mass>
      <Flammability>0.6</Flammability>
      <DeteriorationRate>2</DeteriorationRate>
    </statBases>
    <thingCategories>
      <li>Foods</li>
    </thingCategories>
    <comps>
      <li Class="{NS}.CompProperties_StudioSauce">
        <taste>${s.taste}</taste>${s.mood ? `\n        <mood>${s.mood}</mood>` : ''}
        <dishes>${s.dishes}</dishes>
      </li>
    </comps>
  </ThingDef>`; },
  recipeXml(rec, dn, s) { const f = (pad) => s.from.map(([d, , cat]) => `${pad}<${cat ? 'categories' : 'thingDefs'}>\n${pad}  <li>${d}</li>\n${pad}</${cat ? 'categories' : 'thingDefs'}>`).join('\n'); return `  <RecipeDef>
    <defName>${rec}</defName>
    <label>make ${Builder.xmlEsc(s.name[0])}</label>
    <description>Make ${s.n} of ${Builder.xmlEsc(s.name[0])}: enough for ${Math.round(s.n * s.dishes)} dishes.</description>
    <jobString>Making ${Builder.xmlEsc(s.name[0])}.</jobString>
    <workAmount>450</workAmount>
    <workSpeedStat>CookSpeed</workSpeedStat>
    <workSkill>Cooking</workSkill>
    <effectWorking>Cook</effectWorking>
    <soundWorking>Recipe_CookMeal</soundWorking>
    <ingredients>
      <li>
        <filter>
${f('          ')}
        </filter>
        <count>${s.from[0][2] ? WRK.r2(s.from[0][1] * 0.05) : s.from[0][1]}</count>
      </li>
    </ingredients>
    <fixedIngredientFilter>
${f('      ')}
    </fixedIngredientFilter>${s.from[0][2] ? '\n    <ingredientValueGetterClass>IngredientValueGetter_Nutrition</ingredientValueGetterClass>' : ''}
    <products>
      <${dn}>${s.n}</${dn}>
    </products>
    <recipeUsers>
      <li>Campfire</li>
      <li>FueledStove</li>
      <li>ElectricStove</li>
    </recipeUsers>
  </RecipeDef>`; },
  // a few drops and leaves, white: the game gives them the colour of the taste
  garnish() { const c = el('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (const [x, y, r, s] of [[40, 52, 9, 1], [62, 40, 7, 0], [84, 56, 10, 1], [56, 70, 8, 0], [78, 80, 7, 1], [96, 74, 5, 0], [30, 74, 5, 0]]) { g.beginPath(); if (s) g.ellipse(x, y, r * 1.35, r * 0.7, x * 0.07, 0, 7); else g.arc(x, y, r * 0.8, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a2420'; g.stroke(); } return c.toDataURL('image/png').split(',')[1]; },
  MOMENTS: ['AteLiked', 'AteDisliked', 'AteSame', 'AteVaried'],
  have: () => (Overview.nodes || []).find(n => /StudioKitchenDef$/.test(n.kind || '')),
  async make(res, st) {
    const P = await Builder.prefix(), name = WRK.names(P), defs = [], es = {}, only = st.opt.what === 'sauces', kd = only ? null : name('Kitchen'), th = only ? null : name('ThoughtDish'); let first = kd;
    if (!only) {
      const gar = `Things/${P}/Kitchen/Garnish`; await api.writeBase64(`${S.project}\\Textures\\${gar.replace(/\//g, '\\')}.png`, KITCH.garnish()); const T = [], L = WRK.by(KITCH.LIKES, res.likes?.id) || KITCH.LIKES[2], B = WRK.by(KITCH.BORED, res.bored?.id) || KITCH.BORED[2];
      res.tastes.forEach((t, i) => { let hd = null; const w = KITCH.taste(t.id); if (t.eff) { const e = KITCH.effs().find(x => x.id === t.eff.id); if (e) { hd = name(`Ate${Builder.camel(w.t[0])}`); defs.push(KITCH.effXml(hd, e, t.eff.L, `ate something ${w.t[0]}`)); es[hd + '.label'] = `comió algo ${w.t[1]}`; es[hd + '.description'] = 'Lo que comió le hace algo durante unas horas.'; } } T.push(KITCH.tasteXml(t, hd)); es[`${kd}.tastes.${i}.label`] = w.t[1]; });
      const pairs = res.pairs.map((p, i) => { const k = KITCH.pair(p.a, p.b); if (k) es[`${kd}.pairs.${i}.label`] = k[4]; return `      <li>\n        <a>${p.a}</a>\n        <b>${p.b}</b>${k ? `\n        <label>${k[3]}</label>` : ''}\n        <mood>${p.mood}</mood>\n      </li>`; });
      defs.push(`  <ThoughtDef>\n    <defName>${th}</defName>\n    <thoughtClass>{NS}.Thought_StudioDish</thoughtClass>\n    <durationDays>0.75</durationDays>\n    <stackLimit>1</stackLimit>\n    <stages>\n      <li>\n        <label>what they ate</label>\n        <description>The last meal is still on my mind.</description>\n        <baseMoodEffect>1</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`); es[th + '.stages.0.label'] = 'lo que comió'; es[th + '.stages.0.description'] = 'Todavía me acuerdo de la última comida.';
      defs.push(`  <{NS}.StudioKitchenDef>
    <defName>${kd}</defName>
    <label>kitchen</label>
    <description>What food tastes of, and what each person makes of it.</description>
    <tastes>
${T.join('\n')}
    </tastes>${pairs.length ? `\n    <pairs>\n${pairs.join('\n')}\n    </pairs>` : ''}
    <liked>${L.v}</liked>
    <disliked>${-L.v}</disliked>
    <boredAfter>${B.n}</boredAfter>
    <bored>${B.m}</bored>
    <varied>${B.vary}</varied>
    <variety>${B.vm}</variety>
    <thought>${th}</thought>
    <garnish>${gar}</garnish>
  </{NS}.StudioKitchenDef>`); es[kd + '.label'] = 'cocina'; es[kd + '.description'] = 'A qué sabe la comida, y qué le parece a cada uno.';
    }
    for (const [i, x] of res.sauces.entries()) {
      const s = KITCH.sauce(x), dn = name(`Sauce_${Builder.camel(s.name[0])}`), rec = name(`Make${dn.slice(P.length + 1)}`), w = await SPR.save(KIT.get(s.art[0]), KITCH.sauceArt(s, st.seed + i), {}, `Things/${P}/Kitchen/${dn.slice(P.length + 1)}`, { seed: st.seed + i, theme: st.theme, strange: st.strange }); first = first || dn;
      defs.push(KITCH.sauceXml(dn, s, w.tex, s.art[0] === 'material' ? 'Graphic_StackCount' : 'Graphic_Single'), KITCH.recipeXml(rec, dn, s)); es[dn + '.label'] = s.name[1]; es[dn + '.description'] = `Da a la comida un sabor ${KITCH.taste(s.taste).t[1]}. Guárdala cerca de la cocina: quien cocina la usa por su cuenta.`; es[rec + '.label'] = `hacer ${s.name[1]}`; es[rec + '.description'] = `Hace ${s.n} de ${s.name[1]}: para ${Math.round(s.n * s.dishes)} platos.`; es[rec + '.jobString'] = `Haciendo ${s.name[1]}.`;
    }
    return WRK.write('Kitchen', defs, es, first);
  },

  // ------------------------------------------------------------------------------------------------ the maker
  // a few dishes, to see what the kitchen thinks of them
  samples(res) { const T = res.tastes.map(t => t.id), i = PXL(), S1 = res.sauces.map(KITCH.sauce), find = (id) => { const t = KITCH.taste(id); return (t.things || t.cats || [])[0]; }, base = T.filter(find), out = []; for (let a = 0; a < base.length; a++) for (let b = a; b < base.length; b++) for (const s of [null, ...S1]) { const ids = [...new Set([base[a], base[b], ...(s ? [s.taste] : [])])]; out.push({ n: [...new Set([KITCH.ing(find(base[a])), KITCH.ing(find(base[b]))])].join(' + ') + (s ? ` + ${s.name[i]}` : ''), ...KITCH.worth(res, ids) }); } out.sort((x, y) => y.m - x.m); return out.length < 5 ? out : [out[0], out[1], out[Math.floor(out.length / 2)], out[out.length - 1]]; },
  recipe() {
    const tx = WRK.tx, key = 'kit', num = (v, k, on) => AR.num(v, '', k, (x) => x !== '' && isFinite(+x) && on(Math.max(-20, Math.min(20, +x))), '54px'), whole = (st) => st.opt.what !== 'sauces', chip = (t) => { const s = el('span', 'sprsw'); s.style.background = KITCH.taste(t).col; return s; }, nm = (id) => KITCH.taste(id).t[PXL()];
    return {
      id: 'kitchen', icon: '🍲', t: ['Kitchen: tastes, sauces and favourites', 'Cocina: sabores, salsas y favoritos'], d: ['Every meal of the game tastes of what it is made of. Tastes that go well together, sauces, a favourite for each person, and getting tired of eating the same.', 'Cada comida del juego sabe a lo que lleva dentro. Sabores que combinan, salsas, un favorito para cada persona, y aburrirse de comer siempre lo mismo.'],
      options: [{ id: 'what', t: ['Make', 'Hacer'], def: 'all', values: [['all', ['the whole kitchen', 'la cocina entera']], ['sauces', ['only sauces and spices', 'solo salsas y especias']]] }],
      head: (res, st) => { const h = el('div', 'sprhead'), p = el('div', 'sprpics'), f = el('div', 'crefacts'); h.style.background = SPR.ground; f.dataset.key = 'mk#kit#facts'; res.sauces.slice(0, 6).forEach((x, i) => { const s = KITCH.sauce(x); p.appendChild(WRK.pic(s.art[0], KITCH.sauceArt(s, st.seed + i), s.art[0] === 'material' ? 1 : 0, 104)); }); h.appendChild(p); const row = (a, b, cls) => { const d = el('div', 'small ' + (cls || '')); d.append(el('b', '', a + ' '), b); f.appendChild(d); }; if (whole(st)) { row(tx('For example:', 'Por ejemplo:'), ''); for (const s of KITCH.samples(res)) row(KITCH.s1(s.m), s.n + (s.why.length ? ` (${s.why.map(p => KITCH.pair(p.a, p.b)?.[3 + PXL()] || nm(p.a) + ' + ' + nm(p.b)).join(', ')})` : ''), s.m < 0 ? 'bad' : ''); if (KITCH.have()) row('⚠', tx('this mod already has a kitchen: the game joins both. For more sauces choose "only sauces and spices".', 'este mod ya tiene una cocina: el juego junta las dos. Para más salsas elige «solo salsas y especias».')); } h.appendChild(f); return h; },
      title: (res, st) => whole(st) ? tx(`Kitchen of ${res.tastes.length} tastes`, `Cocina de ${res.tastes.length} sabores`) : tx(`${res.sauces.length} sauces and spices`, `${res.sauces.length} salsas y especias`),
      lines: [
        { id: 'tastes', t: ['The tastes', 'Los sabores'], roll: KITCH.rollTastes, show: (v) => { const d = el('div'); for (const t of v) { const r = el('span', 'small'), T = KITCH.taste(t.id); r.style.marginRight = '10px'; r.append(chip(t.id), ` ${nm(t.id)} ${t.mood ? KITCH.s1(t.mood) : ''}${t.eff ? ' ✨' : ''}`); d.append(r, ' '); } return d; },
          edit: (v, c, set) => { const b = el('div'), put = (i, x) => set(v.map((t, j) => j === i ? { ...t, ...x } : t)); v.forEach((t, i) => { const r = el('div', 'whrow'), T = KITCH.taste(t.id), E = [['', tx('nothing more', 'nada más')], ...KITCH.effs().map(e => [e.id, SET.one(e)[PXL()]])], del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#kit#tDel#${i}`; del.onclick = () => set(v.filter((_, j) => j !== i)); r.append(chip(t.id), el('b', 'small', nm(t.id)), el('span', 'small dim', T.sauce ? tx('(only from sauces)', '(solo de salsas)') : (t.things || T.things || []).concat(t.cats || T.cats || []).map(KITCH.ing).join(', ')), el('span', 'small', tx('mood', 'ánimo')), num(t.mood, `mk#kit#tMood#${i}`, (x) => put(i, { mood: x })), el('span', 'small', tx('and for hours:', 'y durante horas:')), PX.sel(E, t.eff?.id || '', `mk#kit#tEff#${i}`, (x) => put(i, { eff: x ? { id: x, L: t.eff?.L ?? 0 } : null }))); if (t.eff) r.append(PX.sel([['0', tx('a little', 'poco')], ['1', tx('quite', 'bastante')], ['2', tx('a lot', 'mucho')]], String(t.eff.L), `mk#kit#tL#${i}`, (x) => put(i, { eff: { ...t.eff, L: +x } }))); r.append(del); b.appendChild(r); }); const rest = KITCH.TASTES.filter(t => !v.some(q => q.id === t.id)); if (rest.length) b.appendChild(PX.sel([['', tx('＋ another taste', '＋ otro sabor')], ...rest.map(t => [t.id, t.t[PXL()] + (t.dlc ? ` (${t.dlc})` : '')])], '', 'mk#kit#tAdd', (x) => x && set([...v, { id: x, mood: KITCH.taste(x).mood, eff: null }]))); b.appendChild(el('div', 'small dim', tx('Which ingredient has each taste is changed on its card afterwards: there you can add yours.', 'Qué ingrediente tiene cada sabor se cambia después en su tarjeta: allí puedes añadir los tuyos.'))); return b; }, when: whole },
        { id: 'pairs', t: ['What goes well or badly together', 'Qué combina y qué no'], when: whole, roll: KITCH.rollPairs, show: (v) => { const d = el('div'); for (const p of v) d.appendChild(el('div', p.mood < 0 ? 'bad' : '', `${nm(p.a)} + ${nm(p.b)}: ${KITCH.s1(p.mood)}${KITCH.pair(p.a, p.b) ? ` (${KITCH.pair(p.a, p.b)[3 + PXL()]})` : ''}`)); return v.length ? d : tx('none', 'ninguna'); },
          edit: (v, c, set) => { const b = el('div'), opts = c.res.tastes.map(t => [t.id, nm(t.id)]), put = (i, x) => set(v.map((p, j) => j === i ? { ...p, ...x } : p)); v.forEach((p, i) => { const r = el('div', 'whrow'), del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#kit#pDel#${i}`; del.onclick = () => set(v.filter((_, j) => j !== i)); r.append(PX.sel(opts, p.a, `mk#kit#pA#${i}`, (x) => put(i, { a: x })), ' + ', PX.sel(opts, p.b, `mk#kit#pB#${i}`, (x) => put(i, { b: x })), num(p.mood, `mk#kit#pMood#${i}`, (x) => put(i, { mood: x })), del); b.appendChild(r); }); const add = el('button', 'mini', tx('＋ another pair', '＋ otra pareja')); add.dataset.key = 'mk#kit#pAdd'; add.onclick = () => { const f = KITCH.open(c.res).find(p => !v.some(q => KITCH.pair(q.a, q.b) === p)); set([...v, f ? { a: f[0], b: f[1], mood: f[2] } : { a: opts[0][0], b: opts[1]?.[0] || opts[0][0], mood: 2 }]); }; b.appendChild(add); return b; } },
        Object.assign(WRK.one(key, 'likes', ['Favourites', 'Favoritos'], KITCH.LIKES), { when: whole }), Object.assign(WRK.one(key, 'bored', ['They get tired of the same', 'Se cansan de lo mismo'], KITCH.BORED), { when: whole }),
        { id: 'sauces', t: ['Sauces and spices', 'Salsas y especias'], roll: (c) => KITCH.rollSauces(whole(c.st) ? c : { ...c, res: { tastes: KITCH.TASTES } }), show: (v) => v.map(x => { const s = KITCH.sauce(x); return `${s.name[PXL()]} (${nm(s.taste)})`; }).join(', ') || tx('none', 'ninguna'),
          edit: (v, c, set) => { const b = el('div'), own = (i, x) => set(v.map((s, j) => j === i ? { ...s, own: { ...s.own, ...x } } : s)); v.forEach((x, i) => { const s = KITCH.sauce(x), r = el('div', 'whrow'), del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#kit#sDel#${i}`; del.onclick = () => set(v.filter((_, j) => j !== i)); r.append(chip(s.taste), PX.txt(s.name[0], 'English', `mk#kit#sEn#${i}`, (n) => n && own(i, { name: [n, s.name[1]] }), '120px'), PX.txt(s.name[1], 'Español', `mk#kit#sEs#${i}`, (n) => n && own(i, { name: [s.name[0], n] }), '120px'), PX.sel(KITCH.TASTES.map(t => [t.id, t.t[PXL()]]), s.taste, `mk#kit#sT#${i}`, (n) => own(i, { taste: n })), el('span', 'small', tx('mood', 'ánimo')), num(s.mood, `mk#kit#sM#${i}`, (n) => own(i, { mood: n })), el('span', 'small dim', `${s.from.map(f => `${f[1]} ${KITCH.ing(f[0])}`).join(' + ')} → ${s.n}`), el('span', 'small', tx('dishes from each one', 'platos con cada una')), num(s.dishes, `mk#kit#sD#${i}`, (n) => n > 0 && own(i, { dishes: n })), del); b.appendChild(r); }); b.appendChild(PX.sel([['', tx('＋ another one', '＋ otra')], ...KITCH.SAUCES.map(s => [s.id, `${s.t[PXL()]} (${nm(s.taste)})`])], '', 'mk#kit#sAdd', (x) => x && set([...v, { base: x }]))); return b; } },
      ],
      points: (res, st) => { if (!whole(st)) return { good: WRK.r1(res.sauces.length * 0.5), bad: 0, cls: res.sauces.length ? '' : 'bad', text: res.sauces.length ? tx('they are made at a stove', 'se hacen en una cocina') : tx('add at least one', 'añade al menos una') }; const s = KITCH.samples(res), best = s[0]?.m || 0, worst = s[s.length - 1]?.m || 0, lost = res.sauces.map(KITCH.sauce).filter(x => !res.tastes.some(t => t.id === x.taste)), none = res.tastes.filter(t => KITCH.taste(t.id).sauce && !res.sauces.some(x => KITCH.sauce(x).taste === t.id)); return { good: WRK.r1(Math.max(0, best) / 2), bad: WRK.r1(Math.max(0, -worst) / 2 + (WRK.by(KITCH.BORED, res.bored?.id)?.n ? 1 : 0)), cls: best > 14 || lost.length || !res.tastes.length ? 'bad' : '', text: lost.length ? tx(`"${lost[0].name[0]}" has a taste that is not in the list: it does nothing`, `«${lost[0].name[1]}» tiene un sabor que no está en la lista: no hace nada`) : best > 14 ? tx(`the best dish gives ${best} of mood: too much`, `el mejor plato da ${best} de ánimo: demasiado`) : none.length ? tx(`nothing tastes ${none[0] && nm(none[0].id)} yet: add a sauce, or give it to an ingredient on the card`, `nada sabe ${nm(none[0].id)} todavía: añade una salsa, o dáselo a un ingrediente en la tarjeta`) : tx('cooking well matters, and eating always the same too', 'importa cocinar bien, y también comer siempre lo mismo') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'); res.sauces.slice(0, 2).forEach((x, i) => { const s = KITCH.sauce(x); g.append(WRK.pic(s.art[0], KITCH.sauceArt(s, st.seed + i), s.art[0] === 'material' ? 1 : 0, 70)); }); d.append(el('b', '', whole(st) ? res.tastes.map(t => nm(t.id)).join(', ') : res.sauces.map(x => KITCH.sauce(x).name[PXL()]).join(', ')), g); return d; },
      make: (res, st) => { if (st.opt.what === 'sauces' ? !res.sauces.length : !res.tastes.length) throw new Error(tx('There is nothing to make.', 'No hay nada que hacer.')); return KITCH.make(res, st); },
    };
  },
};
MAKER.recipes.push(KITCH.recipe());

// ------------------------------------------------------------------------------------------------ its card, and the one of a sauce
{
  const tx = (a, b) => PX.tx(a, b), SP = window.BUILD_SPECIALS, small = (s) => el('span', 'small', s), v = (e, f, d = '') => PX.child(e, f)?.textContent.trim() || d, lis = (e, f) => { const x = PX.child(e, f); return x ? PX.kids(x).filter(q => q.tagName === 'li') : []; };
  const seen = (id) => { const s = el('span', 'sprsw'); s.style.background = KITCH.taste(id).col; return s; }, tasteSel = (val, key, on) => PX.sel([...KITCH.TASTES.map(t => [t.id, t.t[PXL()]]), ...(val && !KITCH.TASTES.some(t => t.id === val) ? [[val, val]] : [])], val, key, on); KITCH.tasteSel = tasteSel;
  SP.kitchenCard = {
    has: () => true,
    render(card) {
      const e = PX.el(), T = lis(e, 'tastes'), ids = T.map(t => [v(t, 'id'), v(t, 'label') || v(t, 'id')]), num = (path, val, key, w = '56px') => PX.num(val, '0', key, (x) => PX.set(path, x), w); card.appendChild(el('b', 'small', tx('What each ingredient tastes of', 'A qué sabe cada ingrediente')));
      T.forEach((t, i) => {
        const P = `tastes/li[${i}]/`, b = el('div', 'bsub'), r = el('div', 'whrow'), g = el('div', 'bchips'); r.append(seen(v(t, 'id')), PX.txt(v(t, 'label'), '', `ki#label#${i}`, (x) => x && PX.set(P + 'label', x), '110px'), small(tx('mood', 'ánimo')), num(P + 'mood', v(t, 'mood'), `ki#mood#${i}`), small(tx('gives', 'da')));
        const h = StudioEventsUI.defInput('HediffDef', v(t, 'gives'), (x) => PX.set(P + 'gives', x)); h.dataset.key = `ki#gives#${i}`; const del = el('button', 'mini fdel', '×'); del.dataset.key = `ki#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `tastes/li[${i}]` }]); r.append(h, del);
        for (const f of ['things', 'categories']) { lis(t, f).forEach((li, j) => { const q = el('button', 'mini active', (KITCH.ING[li.textContent.trim()]?.[PXL()] || li.textContent.trim()) + ' ×'); q.dataset.key = `ki#${f}#${i}#${j}`; q.title = tx('Click: take it out', 'Clic: quitarlo'); q.onclick = () => Builder.edit([{ op: 'remove', path: `${P}${f}/li[${j}]` }]); g.appendChild(q); }); const w = StudioEventsUI.defInput(f === 'things' ? 'ThingDef' : 'ThingCategoryDef', '', (x) => x && Builder.edit([{ op: 'addItem', path: P + f, value: x }])); w.dataset.key = `ki#${f}Add#${i}`; g.append(small(f === 'things' ? tx('＋ ingredient', '＋ ingrediente') : tx('＋ whole category', '＋ categoría entera')), w); }
        b.append(r, g); card.appendChild(b);
      });
      const have = ids.map(x => x[0]), more = KITCH.TASTES.filter(t => !have.includes(t.id)); if (more.length) card.appendChild(PX.sel([['', tx('＋ another taste', '＋ otro sabor')], ...more.map(t => [t.id, t.t[PXL()]])], '', 'ki#add', (x) => { if (!x) return; const t = KITCH.taste(x); return Builder.edit([{ op: 'addItem', path: 'tastes', value: '' }, { op: 'set', path: 'tastes/li[last]/id', value: x }, { op: 'set', path: 'tastes/li[last]/label', value: t.t[0] }, { op: 'set', path: 'tastes/li[last]/color', value: `(${SH.rgb(t.col).map(n => WRK.r2(n / 255)).join(', ')})` }, { op: 'set', path: 'tastes/li[last]/mood', value: String(t.mood) }]); }));
      card.appendChild(el('b', 'small', tx('What goes well or badly together', 'Qué combina y qué no'))); lis(e, 'pairs').forEach((p, i) => { const P = `pairs/li[${i}]/`, r = el('div', 'whrow'), del = el('button', 'mini fdel', '×'); del.dataset.key = `ki#pdel#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `pairs/li[${i}]` }]); r.append(PX.sel(ids, v(p, 'a'), `ki#a#${i}`, (x) => PX.set(P + 'a', x)), ' + ', PX.sel(ids, v(p, 'b'), `ki#b#${i}`, (x) => PX.set(P + 'b', x)), num(P + 'mood', v(p, 'mood', '3'), `ki#pm#${i}`), PX.txt(v(p, 'label'), tx('what they say', 'lo que dicen'), `ki#pl#${i}`, (x) => PX.set(P + 'label', x), '170px'), del); card.appendChild(r); });
      if (ids.length > 1) { const add = el('button', 'mini', tx('＋ another pair', '＋ otra pareja')); add.dataset.key = 'ki#padd'; add.onclick = () => Builder.edit([{ op: 'addItem', path: 'pairs', value: '' }, { op: 'set', path: 'pairs/li[last]/a', value: ids[0][0] }, { op: 'set', path: 'pairs/li[last]/b', value: ids[1][0] }, { op: 'set', path: 'pairs/li[last]/mood', value: '2' }]); card.appendChild(add); }
      card.appendChild(el('b', 'small', tx('People', 'La gente'))); const r = el('div', 'whrow'); for (const [f, d, a, b] of [['liked', '4', 'their favourite taste', 'su sabor favorito'], ['disliked', '-4', 'the one they cannot stand', 'el que no soportan'], ['boredAfter', '4', 'bored after this many times the same (0 = never)', 'se aburren tras tantas veces lo mismo (0 = nunca)'], ['bored', '-3', 'mood when bored', 'ánimo al aburrirse'], ['varied', '4', 'pleased after this many different dishes', 'contentos tras tantos platos distintos'], ['variety', '3', 'mood for that', 'ánimo por eso'], ['nearKitchen', '8', 'how far a sauce may be from whoever cooks', 'a qué distancia puede estar una salsa de quien cocina']]) r.append(small(tx(a, b)), num(f, v(e, f, d), `ki#${f}`)); card.appendChild(r);
      card.appendChild(el('div', 'small dim', tx('Any item can be an ingredient with a taste. Sauces: 🎲 Makers > Kitchen > only sauces and spices.', 'Cualquier objeto puede ser un ingrediente con sabor. Salsas: 🎲 Creadores > Cocina > solo salsas y especias.')));
    },
  };
  const at = () => { const e = PX.el(), i = AR.compIndex(e, 'CompProperties_StudioSauce'); return i < 0 ? null : { x: PX.kids(PX.child(e, 'comps'))[i], P: `comps/li[${i}]/` }; };
  SP.sauce = {
    get: at, has: () => !!at(),
    async add() { await Builder.edit([{ op: 'addItem', path: 'comps', cls: `${await StudioEventsUI.namespace()}.CompProperties_StudioSauce` }, { op: 'set', path: 'comps/li[last]/taste', value: 'salty' }]); await StudioEventsUI.build(); },
    render(card) {
      const c = at(); if (!c) return; const r = el('div', 'whrow'), num = (f, d, key) => PX.num(v(c.x, f, d), d, key, (x) => PX.set(c.P + f, x), '56px'), h = StudioEventsUI.defInput('HediffDef', v(c.x, 'gives'), (x) => PX.set(c.P + 'gives', x)); h.dataset.key = 'sa#gives';
      r.append(small(tx('its taste', 'su sabor')), tasteSel(v(c.x, 'taste'), 'sa#taste', (x) => PX.set(c.P + 'taste', x)), small(tx('mood it adds', 'ánimo que suma')), num('mood', '0', 'sa#mood'), small(tx('dishes from each one', 'platos con cada una')), num('dishes', '4', 'sa#dishes'), small(tx('gives', 'da')), h); card.append(r, el('div', 'small dim', KITCH.have() ? tx('Whoever cooks uses it by themselves if it is near the stove.', 'Quien cocina la usa por su cuenta si está cerca de la cocina.') : tx('⚠ This mod has no kitchen yet: make one in 🎲 Makers > Kitchen, or it does nothing.', '⚠ Este mod no tiene cocina todavía: hazla en 🎲 Creadores > Cocina, o no hará nada.')));
    },
  };
  window.BUILD_CAPS.push({ id: 'kitchenSetup', g: 'basic', special: 'kitchenCard', core: ['kitchen'], t: ['🍲 The kitchen: tastes, pairs and what people like', '🍲 La cocina: sabores, combinaciones y gustos'], kinds: ['kitchen'] },
    { id: 'studioSauce', g: 'comps', special: 'sauce', comp: 'CompProperties_StudioSauce', t: ['🧂 It is a sauce or a spice (gives a taste to what is cooked near it)', '🧂 Es una salsa o especia (da sabor a lo que se cocina cerca)'], kinds: ['item', 'food', 'drug', 'medicine'] });
}
