// THE MACHINE MAKER: a building that works, with its picture from three sides (spritekit11.js). What it does (makes something while
// somebody works it, turns one thing into another, makes something by itself, gives electricity, heats, cools, lights plants),
// what it runs on, good and bad sides, name and text. What it makes is worth what a day of work is worth in the game.
//   res = { job, art, grade, runs, good, weak, name, text }    the numbers are worked out by MCH.num (never stored)
'use strict';

const MCH = {
  // what each kind of machine looks like, and how it is called
  JOBS: [
    { id: 'make', t: ['somebody works it and it makes something', 'alguien la trabaja y fabrica algo'], w: 1.6, runs: ['power', 'fuel', 'hand'], cell: true, art: ['press', 'drill', 'towers', 'crusher', 'engine', 'belt', 'boiler', 'mill', 'cabinet', 'organ'], tags: ['strong', 'machine', 'stone'], noun: [['press', 'prensa'], ['extractor', 'máquina extractora'], ['works', 'fábrica']] },
    { id: 'bench', t: ['turns one thing into another (a workbench)', 'convierte una cosa en otra (una mesa de trabajo)'], w: 1.8, runs: ['power', 'fuel', 'hand'], cell: true, art: ['bench', 'furnace', 'still', 'mill', 'vat', 'crusher', 'belt', 'press', 'cabinet', 'boiler'], tags: ['smart', 'food', 'fire', 'old'], noun: [['refinery', 'refinería'], ['workbench', 'mesa de trabajo'], ['converter', 'máquina transformadora']] },
    { id: 'alone', t: ['makes something by itself, little by little', 'fabrica algo sola, poco a poco'], w: 1.2, runs: ['power', 'none'], art: ['vat', 'towers', 'reactor', 'organ', 'belt', 'dome', 'cabinet', 'drill', 'still', 'coilM', 'skullM'], tags: ['space', 'life', 'plant', 'alien'], noun: [['maker', 'máquina fabricadora'], ['pump', 'bomba'], ['well', 'fuente']] },
    { id: 'power', t: ['gives electricity', 'da electricidad'], w: 1.3, runs: ['fuel', 'none'], art: ['engine', 'boiler', 'reactor', 'coilM', 'towers', 'furnace', 'dome', 'skullM', 'organ'], tags: ['machine', 'fire', 'space', 'mind'], noun: [['generator', 'generador'], ['engine', 'motor'], ['dynamo', 'dinamo']] },
    { id: 'heat', t: ['heats the room', 'calienta la habitación'], w: 0.8, runs: ['power', 'fuel'], art: ['furnace', 'boiler', 'reactor', 'cabinet', 'towers', 'coilM'], tags: ['fire', 'sun', 'cold'], noun: [['heater', 'calefactor'], ['stove', 'estufa']] },
    { id: 'cool', t: ['cools the room', 'enfría la habitación'], w: 0.7, runs: ['power'], art: ['cabinet', 'towers', 'dome', 'vat', 'coilM', 'racks'], tags: ['cold', 'water'], noun: [['cooler', 'enfriador'], ['ice box', 'caja de frío']] },
    { id: 'light', t: ['gives light to grow plants', 'da luz para que crezcan plantas'], w: 0.6, runs: ['power'], art: ['reactor', 'dome', 'coilM', 'vat'], tags: ['sun', 'plant', 'holy'], noun: [['sun engine', 'sol artificial'], ['grow lamp', 'lámpara de cultivo']] },
  ],
  // what it can make: [card of the game, English, Spanish, price, tags, skill]
  MADE: [
    ['Steel', 'steel', 'acero', 1.9, ['machine', 'strong', 'stone', 'rusty'], 'Mining'], ['Chemfuel', 'chemfuel', 'quimiocombustible', 2.3, ['fire', 'machine', 'plant'], 'Intellectual'], ['ComponentIndustrial', 'components', 'componentes', 32, ['machine', 'smart'], 'Crafting'], ['Cloth', 'cloth', 'tela', 1.5, ['plant', 'social', 'poor'], 'Crafting'], ['WoodLog', 'wood', 'madera', 1.2, ['wood', 'plant'], 'Plants'],
    ['Plasteel', 'plasteel', 'plastiacero', 9, ['space', 'strong'], 'Crafting'], ['Silver', 'silver', 'plata', 1, ['royal', 'stone'], 'Mining'], ['Gold', 'gold', 'oro', 10, ['royal', 'stone', 'holy'], 'Mining'], ['Uranium', 'uranium', 'uranio', 6, ['space', 'poison'], 'Mining'], ['Jade', 'jade', 'jade', 5, ['stone', 'holy', 'royal'], 'Mining'],
    ['MedicineHerbal', 'herbal medicine', 'medicina de hierbas', 10, ['heal', 'plant', 'fungus'], 'Plants'], ['MedicineIndustrial', 'medicine', 'medicina', 18, ['heal', 'smart'], 'Intellectual'], ['Neutroamine', 'neutroamine', 'neutroamina', 6, ['heal', 'poison', 'smart'], 'Intellectual'], ['Penoxycyline', 'penoxycyline', 'penoxiciclina', 18, ['heal', 'poison'], 'Intellectual'],
    ['Beer', 'beer', 'cerveza', 12, ['food', 'social', 'calm'], 'Cooking'], ['Pemmican', 'pemmican', 'pemmican', 1.4, ['food', 'beast', 'old'], 'Cooking'], ['MealSurvivalPack', 'packaged survival meals', 'comida de supervivencia', 24, ['food', 'space'], 'Cooking'], ['Kibble', 'kibble', 'pienso', 1.1, ['food', 'beast'], 'Cooking'], ['Hay', 'hay', 'heno', 0.6, ['plant', 'beast'], 'Plants'], ['Milk', 'milk', 'leche', 1.9, ['food', 'life'], 'Animals'],
    ['InsectJelly', 'insect jelly', 'gelatina de insecto', 8, ['insect', 'alien', 'food'], 'Cooking'], ['SmokeleafJoint', 'smokeleaf joints', 'porros de hojahumo', 11, ['calm', 'plant', 'sleep'], 'Crafting'], ['DevilstrandCloth', 'devilstrand', 'hebra diabólica', 5.5, ['fungus', 'scary', 'fire'], 'Crafting'], ['Synthread', 'synthread', 'sintetela', 4, ['smart', 'space'], 'Crafting'],
  ],
  // what goes in and what comes out: [what goes in [[thing or category, how many]], out, how many, tags, skill, kind of work]
  TURNS: [
    [[['WoodLog', 70]], 'Chemfuel', 48, ['fire', 'wood'], 'Intellectual'], [[['Steel', 30], ['WoodLog', 10]], 'ComponentIndustrial', 3, ['machine', 'smart'], 'Crafting'], [[['Steel', 60], ['Chemfuel', 15]], 'Plasteel', 20, ['strong', 'space', 'fire'], 'Crafting'], [[['Hay', 90]], 'Cloth', 50, ['plant', 'poor', 'social'], 'Crafting'],
    [[['Cloth', 15], ['MedicineHerbal', 3]], 'MedicineIndustrial', 4, ['heal'], 'Intellectual'], [[['PlantFoodRaw', 40]], 'Chemfuel', 30, ['plant', 'food', 'fire'], 'Cooking'], [[['PlantFoodRaw', 20]], 'Beer', 4, ['food', 'social'], 'Cooking'], [[['MeatRaw', 20], ['PlantFoodRaw', 20]], 'Pemmican', 70, ['food', 'beast', 'old'], 'Cooking'],
    [[['MeatRaw', 18], ['Hay', 18]], 'Kibble', 60, ['food', 'beast', 'blood'], 'Cooking'], [[['InsectJelly', 10]], 'MedicineIndustrial', 6, ['insect', 'heal', 'alien'], 'Intellectual'], [[['Silver', 100]], 'Gold', 14, ['royal', 'holy', 'mind'], 'Crafting'], [[['Leathers', 30]], 'Synthread', 24, ['beast', 'smart'], 'Crafting'],
    [[['MeatRaw', 40]], 'InsectJelly', 15, ['insect', 'alien', 'blood'], 'Cooking'], [[['Steel', 40], ['Uranium', 6]], 'Plasteel', 18, ['space', 'poison', 'strong'], 'Crafting'], [[['ComponentIndustrial', 4], ['Plasteel', 5]], 'ComponentSpacer', 1, ['space', 'smart'], 'Crafting'], [[['Chemfuel', 20]], 'Neutroamine', 11, ['poison', 'smart', 'heal'], 'Intellectual'],
    [[['MeatRaw', 25], ['PlantFoodRaw', 15]], 'MealSurvivalPack', 4, ['food', 'space'], 'Cooking'], [[['WoodLog', 40]], 'Cloth', 45, ['wood', 'social'], 'Crafting'], [[['Steel', 25], ['Silver', 20]], 'Jade', 16, ['stone', 'holy', 'mind'], 'Artistic'],
  ],
  CATS: { PlantFoodRaw: ['raw vegetables', 'verduras crudas', 1.1], MeatRaw: ['raw meat', 'carne cruda', 2], Leathers: ['any leather', 'cualquier cuero', 2.4], ComponentSpacer: ['advanced components', 'componentes avanzados', 200] },
  thing: (d) => { const m = MCH.MADE.find(x => x[0] === d); return m ? { d, t: [m[1], m[2]], price: m[3], tags: m[4], skill: m[5] } : MCH.CATS[d] ? { d, t: MCH.CATS[d].slice(0, 2), price: MCH.CATS[d][2], tags: [], cat: d !== 'ComponentSpacer' } : { d, t: [d, d], price: 5, tags: [] }; },
  // speed = how much it gives; k = what it costs
  GRADE: [
    { id: 'simple', t: ['simple', 'sencilla'], speed: 0.7, k: 0.55, hp: 160, w: 1.2, tags: ['poor', 'old', 'rusty', 'wood', 'small'] }, { id: 'good', t: ['a good one', 'una buena'], speed: 1, k: 1, hp: 250, w: 1.6, tags: ['machine'] }, { id: 'great', t: ['the best that can be built', 'la mejor que se puede construir'], speed: 1.55, k: 2.3, hp: 380, w: 0.9, tags: ['space', 'smart', 'royal', 'strong'] },
  ],
  RUNS: [
    { id: 'power', t: ['electricity', 'electricidad'], w: 2, tags: ['machine', 'smart', 'space'], say: ['It needs electricity.', 'Necesita electricidad.'] }, { id: 'fuel', t: ['fuel', 'combustible'], w: 1.6, tags: ['fire', 'old', 'wood', 'plant'], say: ['It burns {fuel}.', 'Quema {fuel}.'] },
    { id: 'hand', t: ['nothing but hands', 'nada más que manos'], w: 0.8, speed: 0.7, tags: ['old', 'poor', 'calm', 'wood'], say: ['It is moved by hand.', 'Se mueve a mano.'] }, { id: 'none', t: ['nothing: nobody knows how', 'nada: nadie sabe cómo'], w: 0.5, odd: 0.35, speed: 0.6, v: 1.4, tags: ['holy', 'alien', 'space', 'mind'], say: ['Nobody has found out what keeps it going.', 'Nadie ha averiguado qué la hace funcionar.'] },
  ],
  GOOD: [
    { id: 'fast', t: ['works faster', 'trabaja más rápido'], v: 1.1, w: 1.2, speed: 1.3, tags: ['fast', 'machine', 'fierce'], say: ['It does not know how to go slowly.', 'No sabe ir despacio.'] }, { id: 'thrifty', t: ['spends little', 'gasta poco'], v: 0.7, w: 1.1, drink: 0.55, ok: (r) => ['power', 'fuel'].includes(r.runs?.id), tags: ['calm', 'poor', 'plant'], say: ['It lives on very little.', 'Vive de muy poco.'] },
    { id: 'glow', t: ['gives light', 'da luz'], v: 0.3, w: 1, ok: (r) => r.job?.id !== 'light', tags: ['fire', 'holy', 'space', 'fungus'], say: ['Its light reaches the whole room.', 'Su luz llega a toda la habitación.'] }, { id: 'warm', t: ['also warms the room a little', 'también calienta un poco la habitación'], v: 0.4, w: 0.9, ok: (r) => !['heat', 'cool'].includes(r.job?.id), not: ['hot'], tags: ['fire', 'cold', 'calm'], say: ['In winter people find reasons to stand next to it.', 'En invierno la gente busca excusas para ponerse al lado.'] },
    { id: 'pretty', t: ['nice to look at', 'agradable de ver'], v: 0.4, w: 0.8, not: ['ugly'], tags: ['royal', 'holy', 'calm', 'old'], say: ['Visitors ask what it is, and nobody minds explaining.', 'Las visitas preguntan qué es, y a nadie le importa explicarlo.'] }, { id: 'clean', t: ['keeps the room clean', 'mantiene limpia la habitación'], v: 0.4, w: 0.7, not: ['dirty'], tags: ['heal', 'smart', 'water'], say: ['You could eat off it.', 'Se podría comer encima.'] },
    { id: 'solid', t: ['never breaks down', 'nunca se avería'], v: 0.5, w: 1, ok: (r) => r.runs?.id === 'power' || r.job?.id === 'power', tags: ['old', 'strong', 'holy'], say: ['It has never needed a repair.', 'Nunca ha necesitado una reparación.'] }, { id: 'tough', t: ['endures a lot', 'aguanta mucho'], v: 0.4, w: 0.8, hp: 1.8, not: ['frail'], tags: ['strong', 'stone', 'machine'], say: ['Raiders have tried.', 'Los asaltantes lo han intentado.'] },
    { id: 'fireproof', t: ['does not burn', 'no arde'], v: 0.3, w: 0.8, not: ['burns'], tags: ['fire', 'stone', 'cold'], say: ['It has survived two fires.', 'Ha sobrevivido a dos incendios.'] }, { id: 'pocket', t: ['light: easy to move', 'ligera: fácil de mover'], v: 0.3, w: 0.7, not: ['fixed'], tags: ['small', 'poor', 'fast'], say: ['One person can carry it.', 'Una persona puede llevarla.'] },
  ],
  WEAK: [
    { id: 'hot', t: ['heats the room too much', 'calienta demasiado la habitación'], v: 0.6, w: 1.2, ok: (r) => !['heat', 'cool'].includes(r.job?.id), tags: ['fire', 'machine'], say: ['The room it stands in is an oven.', 'La habitación donde está es un horno.'] }, { id: 'dirty', t: ['dirties the room', 'ensucia la habitación'], v: 0.5, w: 1.1, tags: ['rusty', 'fire', 'blood'], say: ['Everything near it is covered in something.', 'Todo lo que tiene cerca está cubierto de algo.'] },
    { id: 'hungry', t: ['spends twice as much', 'gasta el doble'], v: 0.8, w: 1.2, drink: 2, not: ['thrifty'], ok: (r) => ['power', 'fuel'].includes(r.runs?.id), tags: ['strong', 'fast'], say: ['It is always asking for more.', 'Siempre pide más.'] }, { id: 'boom', t: ['explodes when it is destroyed', 'explota si la destruyen'], v: 0.6, w: 1, tags: ['fire', 'poison', 'fierce', 'space'], say: ['Keep it far from the bedrooms.', 'Mantenla lejos de los dormitorios.'] },
    { id: 'slow', t: ['slow', 'lenta'], v: 0.9, w: 1, speed: 0.72, not: ['fast'], ok: (r) => !['light'].includes(r.job?.id), tags: ['old', 'calm', 'sleep'], say: ['It takes its time.', 'Se toma su tiempo.'] }, { id: 'frail', t: ['breaks easily', 'se rompe con facilidad'], v: 0.5, w: 0.9, hp: 0.5, tags: ['small', 'poor'], say: ['Do not lean on it.', 'No te apoyes en ella.'] },
    { id: 'ugly', t: ['very ugly', 'muy fea'], v: 0.3, w: 0.9, tags: ['scary', 'rusty', 'alien'], say: ['People look the other way when they pass.', 'La gente mira para otro lado al pasar.'] }, { id: 'burns', t: ['burns easily', 'arde con facilidad'], v: 0.4, w: 0.8, tags: ['wood', 'fire', 'plant'], say: ['One spark is enough.', 'Con una chispa basta.'] },
    { id: 'fixed', t: ['cannot be moved once built', 'no se puede mover una vez construida'], v: 0.3, w: 0.8, tags: ['stone', 'strong'], say: ['Think well where to put it.', 'Piensa bien dónde ponerla.'] }, { id: 'expert', t: ['only an expert can build it', 'solo una persona experta puede construirla'], v: 0.4, w: 0.8, tags: ['smart', 'space'], say: ['Few people know how to put it together.', 'Poca gente sabe montarla.'] },
  ],
  FEET: { '1x1': [1, 1], '2x1': [2, 1], '2x2': [2, 2], '3x1': [3, 1], '3x2': [3, 2], '3x3': [3, 3] },
  sides: (res) => [...(res.good || []).map(i => WRK.by(MCH.GOOD, i)), ...(res.weak || []).map(i => WRK.by(MCH.WEAK, i))].filter(Boolean), job: (res) => WRK.by(MCH.JOBS, res.job?.id) || MCH.JOBS[0],

  num(res, opt = {}) {
    const J = MCH.job(res), g = WRK.by(MCH.GRADE, res.grade?.id) || MCH.GRADE[1], runs = WRK.by(MCH.RUNS, res.runs?.id) || MCH.RUNS[0], S = MCH.sides(res), mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), has = (i) => S.some(s => s.id === i), own = res.grade?.own || {}, [w, d] = MCH.FEET[res.art?.foot?.k] || [1, 1], area = w * d;
    // a machine that takes more room gives a bit more
    const force = { weak: 0.75, strong: 1.35 }[opt.power] || 1, speed = g.speed * (runs.speed || 1) * mul('speed') * force * (0.86 + 0.07 * area), fuel = runs.id === 'fuel' ? WRK.by(WRK.FUEL, res.runs?.fuel) || WRK.FUEL[0] : null, drink = mul('drink');
    const o = { J, g, runs, S, has, w, d, area, speed, fuel, hp: own.hp ?? WRK.to(g.hp * mul('hp') * (0.7 + 0.15 * area), 10) }, id = J.id;
    if (id === 'make') {
      // 1,000 work of a person is worth some 9.5 silver in the game; it makes a batch every 1,500 to 5,000
      const m = MCH.thing(res.job.made), worth = 9.5 * speed, batch = m.price > 15 ? 1 : 0, n = own.count ?? Math.max(1, batch ? Math.round(24 / m.price) || 1 : Math.round(WRK.cl(18 / m.price, 1, 30))); o.made = m; o.count = n; o.work = own.work ?? WRK.to(n * m.price / worth * 1000, 50); o.day = WRK.r1(25000 / o.work * n * m.price);
    } else if (id === 'bench') {
      const T = res.job.turn, inV = T.in.reduce((a, [q, n]) => a + MCH.thing(q).price * n, 0), out = MCH.thing(T.out), outV = out.price * T.n; o.inV = inV; o.outV = outV; o.made = out; o.count = T.n; o.gain = outV - inV; o.work = own.work ?? WRK.to(WRK.cl(Math.max(o.gain, outV * 0.12) / (12 * speed) * 1000, 300, 12000), 50); o.day = WRK.r1(25000 / o.work * o.gain);
    } else if (id === 'alone') {
      const m = MCH.thing(res.job.made), day = 34 * speed * (0.8 + 0.2 * area); o.made = m; o.days = own.days ?? WRK.r1(m.price > 15 ? WRK.cl(m.price / day, 0.5, 6) : 1); o.count = own.count ?? Math.max(1, Math.round(day * o.days / m.price)); o.count = Math.min(75, o.count); o.day = WRK.r1(o.count * m.price / o.days);
    } else if (id === 'power') { o.gives = own.gives ?? WRK.to(1000 * speed * (0.55 + 0.11 * area), 50); }
    else if (id === 'heat') { o.heat = own.heat ?? Math.round(21 * speed * (0.8 + 0.2 * area)); } else if (id === 'cool') { o.heat = -(own.heat ?? Math.round(19 * speed * (0.8 + 0.2 * area))); }
    else if (id === 'light') { o.grow = own.grow ?? WRK.r1(WRK.cl(5.6 * Math.sqrt(speed), 3, 9)); }
    const base = { make: 280, bench: 250, alone: 420, heat: 8.3 * Math.abs(o.heat || 0), cool: 11 * Math.abs(o.heat || 0), light: 48 * (o.grow || 0) ** 2 }[id] || 0; o.watts = runs.id === 'power' ? own.watts ?? WRK.to(base * (['make', 'bench', 'alone'].includes(id) ? 0.55 + 0.45 * g.speed * (0.8 + 0.1 * area) : 1) * drink, 5) : 0;
    // fuel per day (chemfuel = 1): the game's generator burns 4.5 for 1,000 W
    o.rate = fuel ? WRK.r2(Math.max(0.3, (id === 'power' ? o.gives / 1000 * 4.5 : id === 'heat' ? 3.2 * Math.abs(o.heat) / 21 : 6 * (0.7 + 0.3 * g.speed)) * drink)) : 0; o.tank = fuel ? Math.max(5, Math.round(o.rate * (id === 'power' || id === 'heat' ? 6 : 3))) : 0; o.hours = fuel ? WRK.r1(o.tank / o.rate * 24) : 0;
    const k = g.k * (0.55 + 0.28 * area) * (1 + 0.12 * (res.good || []).length) * (runs.id === 'none' ? 1.7 : 1) * (['alone', 'power'].includes(id) ? 1.15 : 1), stone = ['furnace', 'mill', 'still'].includes(res.art?.body?.k), hand = runs.id === 'hand' || runs.id === 'fuel' && g.id === 'simple';
    o.cost = { Steel: WRK.to(95 * k, 5), ComponentIndustrial: hand ? (g.id === 'great' ? 2 : 0) : Math.max(1, Math.round(2.4 * k)) }; if (stone || hand) { o.cost.WoodLog = WRK.to(o.cost.Steel * 0.6, 5); o.cost.Steel = WRK.to(o.cost.Steel * 0.6, 5); } if (g.id === 'great') o.cost.Plasteel = WRK.to(22 * k / 2, 5); if (runs.id === 'none' || g.id === 'great' && !hand) o.cost.ComponentSpacer = 1;
    const price = { Steel: 1.9, ComponentIndustrial: 32, WoodLog: 1.2, Plasteel: 9, ComponentSpacer: 200 }; o.price = Math.round(Object.entries(o.cost).reduce((a, [q, n]) => a + n * price[q], 0)); o.build = WRK.to(900 + 18 * o.price, 100); o.mass = has('pocket') ? 6 : Math.round(12 + 14 * area); o.flam = has('fireproof') ? 0 : has('burns') ? 1.4 : stone ? 0.2 : hand ? 1 : 0.5; o.beauty = has('pretty') ? 12 : has('ugly') ? -50 : id === 'power' ? -20 : -6;
    o.skill = has('expert') ? 9 : g.id === 'great' ? 7 : g.id === 'good' ? 4 : 0; const food = ['Cooking'].includes(o.made?.skill);
    o.research = runs.id === 'none' ? 'MicroelectronicsBasics' : hand ? (g.id === 'simple' ? null : 'Smithing') : g.id === 'great' ? (id === 'power' || id === 'heat' || id === 'cool' ? 'MicroelectronicsBasics' : 'Fabrication') : { make: food ? 'Electricity' : 'Machining', bench: food ? 'Electricity' : 'Machining', alone: 'MicroelectronicsBasics', power: 'Electricity', heat: 'Electricity', cool: 'AirConditioning', light: 'Electricity' }[id]; return o;
  },

  // ------------------------------------------------------------------------------------------------ rolling
  rollMade(c, id) { return c.pick(MCH.MADE, m => (m[3] > 20 ? 0.6 : 1) * (id === 'alone' && ['ComponentIndustrial', 'MealSurvivalPack'].includes(m[0]) ? 0.4 : 1) * WRK.fit(c, m[4], 0.15))[0]; },
  rollTurn(c) { const t = c.pick(MCH.TURNS, x => WRK.fit(c, x[3], 0.15)); return { in: MAKER.copy(t[0]), out: t[1], n: t[2], skill: t[4] }; },
  jobValue: (q, c) => ({ id: q.id, ...(q.id === 'bench' ? { turn: MCH.rollTurn(c) } : ['make', 'alone'].includes(q.id) ? { made: MCH.rollMade(c, q.id) } : {}) }),
  rollArt(c, old) {
    const J = MCH.job(c.res), kinds = KIT.get('machine').places.find(p => p.id === 'body').kinds, l = J.art.map(id => kinds.find(k => k.id === id)).filter(k => k && (!k.odd || c.strange > 0.3)), feet = J.id === 'light' ? ['1x1'] : J.id === 'heat' || J.id === 'cool' ? ['1x1', '1x1', '2x1'] : J.id === 'bench' ? ['3x1', '3x1', '2x1', '2x2', '1x1'] : J.id === 'power' ? ['2x2', '2x2', '1x1', '2x1', '3x2', '3x3'] : ['2x2', '3x1', '2x1', '1x1', '3x2'];
    const body = c.pick(l, k => WRK.fit(c, k.tags)), foot = c.opt.size || c.pick(feet), keep = { body: { k: body.id, p: KIT.params(body, c) }, foot: { k: foot, p: {} } }; if (body.id === 'belt' && foot === '1x1') keep.foot.k = '2x1';
    return WRK.rollArt(c, 'machine', {}, keep);
  },
  text(c) {
    const o = MCH.num(c.res, c.opt), id = o.J.id, T = c.res.job.turn, join = (l, i) => l.map(([q, n]) => `${n} ${MCH.thing(q).t[i]}`).join([' and ', ' y '][i]), f = o.fuel?.t || ['', ''];
    const first = { make: () => [`Whoever works at it gets ${o.count} ${o.made.t[0]} at a time.`, `Quien la trabaja saca ${o.count} de ${o.made.t[1]} cada vez.`], bench: () => [`It turns ${join(T.in, 0)} into ${T.n} ${o.made.t[0]}.`, `Convierte ${join(T.in, 1)} en ${T.n} de ${o.made.t[1]}.`], alone: () => [`Left alone, it makes ${o.count} ${o.made.t[0]} every ${o.days === 1 ? 'day' : o.days + ' days'}.`, `Si la dejan en paz, hace ${o.count} de ${o.made.t[1]} cada ${o.days === 1 ? 'día' : o.days + ' días'}.`], power: () => [`It gives ${o.gives} W of electricity.`, `Da ${o.gives} W de electricidad.`], heat: () => ['It heats the room it stands in.', 'Calienta la habitación donde está.'], cool: () => ['It cools the room it stands in.', 'Enfría la habitación donde está.'], light: () => ['Under its light plants grow as if it were day.', 'Bajo su luz las plantas crecen como si fuera de día.'] }[id]();
    return WRK.tell(c, 'machine', [first, o.runs.say.map((s, i) => s.replace('{fuel}', f[i])), ...o.S.slice(0, 2).map(s => s.say)]);
  },

  // ------------------------------------------------------------------------------------------------ the window
  short(res, o) { const tx = WRK.tx, id = o.J.id, i = PXL(); return id === 'make' ? tx(`${o.count} ${o.made.t[0]} each time`, `${o.count} de ${o.made.t[1]} cada vez`) : id === 'bench' ? `${res.job.turn.in.map(([q, n]) => n + ' ' + MCH.thing(q).t[i]).join(' + ')} → ${o.count} ${o.made.t[i]}` : id === 'alone' ? tx(`${o.count} ${o.made.t[0]} every ${o.days} d`, `${o.count} de ${o.made.t[1]} cada ${o.days} d`) : id === 'power' ? `+${o.gives} W` : id === 'light' ? tx(`light for plants, ${o.grow} cells around`, `luz para plantas, ${o.grow} casillas alrededor`) : tx(`${o.heat > 0 ? 'heat' : 'cold'} ${Math.abs(o.heat)} (the game's: 21)`, `${o.heat > 0 ? 'calor' : 'frío'} ${Math.abs(o.heat)} (el del juego: 21)`); },
  facts(res, st) {
    const o = MCH.num(res, st.opt), tx = WRK.tx, day = o.day === undefined ? null : o.J.id === 'alone' ? tx(`${o.day} of silver a day, without anybody`, `${o.day} de plata al día, sin nadie`) : tx(`about ${o.day} of silver for a day of work (in the game, some 230)`, `unos ${o.day} de plata por un día de trabajo (en el juego, unos 230)`);
    return [[tx('It gives', 'Da'), MCH.short(res, o)], [tx('Work', 'Trabajo'), ['make', 'bench'].includes(o.J.id) ? String(o.work) : null], [tx('It earns', 'Gana'), day, o.day > 420 || o.J.id === 'alone' && o.day > 90 ? 'bad' : ''], [tx('Takes', 'Ocupa'), `${o.w} × ${o.d}`],
      [tx('Needs', 'Necesita'), o.watts ? o.watts + ' W' : o.fuel ? tx(`${WRK.r1(o.rate / o.fuel.e)} ${o.fuel.t[0]} a day${['make', 'bench'].includes(o.J.id) ? ' of work' : ''}`, `${WRK.r1(o.rate / o.fuel.e)} de ${o.fuel.t[1]} al día${['make', 'bench'].includes(o.J.id) ? ' de trabajo' : ''}`) : tx('nothing', 'nada')], [tx('Endures', 'Aguanta'), String(o.hp)], [tx('Costs', 'Cuesta'), WRK.costText(o.cost)]];
  },
  jobEdit(v, c, set) {
    const tx = WRK.tx, b = el('div', 'whrow'), i = PXL(), all = MCH.MADE.map(m => [m[0], m[i + 1]]).sort((x, y) => x[1].localeCompare(y[1])), ins = [...Object.keys(MCH.CATS).map(k => [k, MCH.CATS[k][i]]), ...all];
    if (v.made) b.append(el('span', 'small', tx('makes', 'fabrica')), PX.sel(all, v.made, 'mk#mch#made', (n) => set({ id: v.id, made: n })));
    if (v.turn) {
      const T = v.turn, put = (x) => set({ id: v.id, turn: Object.assign(MAKER.copy(T), x) }), num = (n, key, f) => AR.num(n, '', key, (x) => +x >= 1 && f(Math.round(+x)), '54px');
      T.in.forEach(([d, n], k) => b.append(num(n, 'mk#mch#in' + k + 'n', (x) => { const l = MAKER.copy(T.in); l[k][1] = x; put({ in: l }); }), PX.sel([...ins, ...(k ? [['', tx('nothing', 'nada')]] : [])], d, 'mk#mch#in' + k, (x) => { const l = MAKER.copy(T.in); if (x) l[k][0] = x; else l.splice(k, 1); put({ in: l }); })));
      if (T.in.length < 3) { const a = el('button', 'mini', '＋'); a.dataset.key = 'mk#mch#inAdd'; a.onclick = () => { const l = MAKER.copy(T.in); l.push([['Steel', 'WoodLog', 'Chemfuel'].find(q => !l.some(z => z[0] === q)), 10]); put({ in: l }); }; b.appendChild(a); }
      b.append('→', num(T.n, 'mk#mch#outn', (x) => put({ n: x })), PX.sel([...all, ['ComponentSpacer', MCH.CATS.ComponentSpacer[i]]], T.out, 'mk#mch#out', (x) => put({ out: x })));
    }
    return b;
  },
  recipe() {
    const tx = WRK.tx, num = (c) => MCH.num(c.res, c.opt);
    return {
      id: 'machine', icon: '⚙️', t: ['Machine', 'Máquina'], d: ['A building that works: makes things, turns one into another, gives electricity, heats, cools… with its picture, what it runs on, good and bad sides.', 'Un edificio que funciona: fabrica cosas, convierte unas en otras, da electricidad, calienta, enfría… con su imagen, lo que gasta, lados buenos y malos.'],
      options: [
        { id: 'job', t: ['What for', 'Para qué'], def: '', values: [['', ['anything', 'cualquier cosa']], ...MCH.JOBS.map(j => [j.id, j.t])] }, { id: 'size', t: ['Cells', 'Casillas'], def: '', values: [['', ['any', 'cualquiera']], ...Object.keys(MCH.FEET).map(f => [f, [f.replace('x', ' × '), f.replace('x', ' × ')]])] },
        { id: 'power', t: ['Strength', 'Fuerza'], def: 'fair', values: [['weak', ['gives less than the game\'s', 'da menos que las del juego']], ['fair', ['like the game\'s', 'como las del juego']], ['strong', ['gives more', 'da más']]] },
      ],
      head: (res, st) => WRK.head('machine', res.art, [0, 1, 2], 'mch', MCH.facts(res, st)), title: (res) => res.name?.[WRK.lang()] || '?',
      after: (st) => { const J = MCH.job(st.res); if (st.res.runs && !J.runs.includes(st.res.runs.id)) st.res.runs = { id: J.runs[0], fuel: st.res.runs.fuel || 'chemfuel' }; },
      lines: [
        WRK.one('mch', 'job', ['What it does', 'Qué hace'], MCH.JOBS, { w: (q, c) => c.opt.job ? (q.id === c.opt.job ? 1 : 0) : 1, roll: (q, c) => MCH.jobValue(q, c), fix: (q, old, c) => MCH.jobValue(q, c), show: (q, v, c) => q ? Builder.tx(q.t) + (c.res.art && c.res.grade ? ': ' + MCH.short(c.res, num(c)) : '') : '—', more: (v, c, set) => MCH.jobEdit(v, c, set) }),
        WRK.art('mch', 'machine', (c) => MCH.rollArt(c), ['foot', 'body', 'front', 'top', 'sides', 'under']),
        WRK.one('mch', 'grade', ['How good', 'Cómo es de buena'], MCH.GRADE, { more: (v, c, set) => { const o = num(c), id = o.J.id, F = [...(['make', 'alone'].includes(id) ? [['count', 'how many', 'cuántos']] : []), ...(['make', 'bench'].includes(id) ? [['work', 'work', 'trabajo']] : []), ...(id === 'alone' ? [['days', 'every (days)', 'cada (días)']] : []), ...(id === 'power' ? [['gives', 'gives (W)', 'da (W)']] : []), ...(['heat', 'cool'].includes(id) ? [['heat', 'strength', 'fuerza']] : []), ...(id === 'light' ? [['grow', 'cells around', 'casillas alrededor']] : []), ...(o.runs.id === 'power' ? [['watts', 'uses (W)', 'gasta (W)']] : []), ['hp', 'endures', 'aguanta']]; return WRK.numbers('mch', F, Object.assign({}, o, { heat: Math.abs(o.heat || 0) }), v.own || {}, (n) => { if (n.count !== undefined) n.count = Math.max(1, Math.round(n.count)); set({ id: v.id, own: n }); }); } }),
        WRK.one('mch', 'runs', ['What it runs on', 'Con qué funciona'], MCH.RUNS, { ok: (q, c) => MCH.job(c.res).runs.includes(q.id), w: (q, c) => q.id === 'hand' && c.res.grade?.id === 'great' ? 0.2 : 1, roll: (q, c) => ({ id: q.id, fuel: c.pick(WRK.FUEL.filter(f => !f.odd || c.strange >= f.odd), f => f.w * WRK.fit(c, f.tags)).id }), fix: (q, old) => ({ id: q.id, fuel: old?.fuel || 'chemfuel' }), show: (q, v) => q ? Builder.tx(q.t) + (q.id === 'fuel' ? ': ' + Builder.tx((WRK.by(WRK.FUEL, v.fuel) || WRK.FUEL[0]).t) : '') : '—',
          more: (v, c, set) => { const b = el('div', 'whrow'); if (v.id === 'fuel') b.append(PX.sel(WRK.FUEL.map(f => [f.id, Builder.tx(f.t)]), v.fuel, 'mk#mch#fuel', (n) => set({ id: v.id, fuel: n }))); return b; } }),
        WRK.many('mch', 'good', ['Good sides', 'Lados buenos'], MCH.GOOD, '＋', { ok: (q, c) => !q.ok || q.ok(c.res), roll: (c) => WRK.rollMany(c, MCH.GOOD, 1 + (c.chance(0.35 + c.strange * 0.3) ? 1 : 0), q => !q.ok || q.ok(c.res)) }),
        WRK.many('mch', 'weak', ['Weak sides', 'Puntos débiles'], MCH.WEAK, '－', { ok: (q, c) => !q.ok || q.ok(c.res), roll: (c) => { const g = c.res.good || [], G = g.map(i => WRK.by(MCH.GOOD, i)); return WRK.rollWeak(c, MCH.WEAK, G, q => (!q.ok || q.ok(c.res)) && !(q.not || []).some(i => g.includes(i)) && !G.some(x => (x.not || []).includes(q.id))); } }),
        WRK.name('mch', (c) => { const J = MCH.job(c.res), n = c.pick(J.noun), m = c.res.job.made || c.res.job.turn?.out, t = m && MCH.thing(m).t; return t && c.chance(0.45) ? { en: `${t[0]} ${n[0]}`, es: `${n[1]} de ${t[1]}` } : WRK.rollName(c, n); }),
        WRK.text('mch', (c) => MCH.text(c)),
      ],
      points: (res, st) => { const runs = WRK.by(MCH.RUNS, res.runs?.id), good = WRK.r1((res.good || []).reduce((a, i) => a + WRK.by(MCH.GOOD, i).v, 0) + (runs?.v || 0) + (st.opt.power === 'strong' ? 1.4 : 0)), bad = WRK.r1((res.weak || []).reduce((a, i) => a + WRK.by(MCH.WEAK, i).v, 0) + (st.opt.power === 'weak' ? 1.4 : 0)); return { good, bad, cls: good > bad + 1.6 ? 'bad' : '', text: good > bad + 1.6 ? tx('a lot of good for its price: add a weak side', 'mucho bueno para su precio: añade un punto débil') : tx('its price pays for the rest', 'su precio paga el resto') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'); g.append(WRK.pic('machine', res.art, 0, 110)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', MCH.short(res, MCH.num(res, st.opt)))); return d; },
      make: (res, st) => MCH.make(res, st),
    };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  comps(res, o) {
    const id = o.J.id, S = o.has, C = [], work = id === 'make' || id === 'bench';
    if (id === 'power') C.push(`      <li Class="CompProperties_Power">\n        <compClass>CompPowerPlant</compClass>\n        <basePowerConsumption>-${o.gives}</basePowerConsumption>\n        <transmitsPower>true</transmitsPower>\n        <soundAmbientProducingPower>${o.fuel?.id === 'wood' ? 'WoodFiredGenerator' : 'ChemfuelFiredGenerator'}_Ambience</soundAmbientProducingPower>\n      </li>\n      <li Class="CompProperties_Flickable" />`);
    if (o.watts) C.push(WRK.power(o.watts)); else if (o.fuel && id !== 'power') C.push('      <li Class="CompProperties_Flickable" />');
    // a machine with an operator burns the Studio's way (Fuel.cs), a workbench and the rest the game's way
    if (o.fuel) C.push(id === 'make' ? WRK.refuel(null, { cap: o.tank, more: ['<initialFuelPercent>0.5</initialFuelPercent>', '<autoRefuelPercent>0.4</autoRefuelPercent>', '<consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>', '<showFuelGizmo>true</showFuelGizmo>', '<fuelLabel>Fuel</fuelLabel>', '<fuelGizmoLabel>Fuel</fuelGizmoLabel>'] }) : WRK.refuel(o.fuel, { rate: id === 'bench' ? WRK.r1(o.rate * 2.4) : o.rate, cap: id === 'bench' ? Math.round(o.tank * 2) : o.tank, more: [...(id === 'bench' ? ['<consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>'] : []), '<showAllowAutoRefuelToggle>true</showAllowAutoRefuelToggle>', '<canEjectFuel>true</canEjectFuel>'] }));
    if (id === 'make') C.push(`      <li Class="{NS}.CompProperties_StudioMachine">\n        <product>${o.made.d}</product>\n        <count>${o.count}</count>\n        <work>${o.work}</work>${o.made.skill ? `\n        <skill>${o.made.skill}</skill>` : ''}\n        <needsPower>${o.runs.id === 'power'}</needsPower>\n      </li>`);
    if (id === 'alone') { const t = Math.round(o.days * 60000); C.push(`      <li Class="CompProperties_Spawner">${o.runs.id === 'power' ? '\n        <requiresPower>true</requiresPower>' : ''}\n        <thingToSpawn>${o.made.d}</thingToSpawn>\n        <spawnCount>${o.count}</spawnCount>\n        <spawnIntervalRange>${Math.round(t * 0.92)}~${Math.round(t * 1.08)}</spawnIntervalRange>\n        <spawnMaxAdjacent>${Math.max(75, o.count * 3)}</spawnMaxAdjacent>\n        <writeTimeLeftToSpawn>true</writeTimeLeftToSpawn>\n      </li>`); }
    const push = (h, max, min) => C.push(`      <li Class="CompProperties_HeatPusher">\n        <compClass>${o.watts || o.fuel || id === 'power' ? 'CompHeatPusherPowered' : 'CompHeatPusher'}</compClass>\n        <heatPerSecond>${h}</heatPerSecond>${max !== undefined ? `\n        <heatPushMaxTemperature>${max}</heatPushMaxTemperature>` : ''}${min !== undefined ? `\n        <heatPushMinTemperature>${min}</heatPushMinTemperature>` : ''}\n      </li>`);
    if (id === 'heat' && o.watts) C.push(`      <li Class="CompProperties_TempControl">\n        <energyPerSecond>${o.heat}</energyPerSecond>\n      </li>`); else if (id === 'heat') push(o.heat, 26); else if (id === 'cool') push(o.heat, undefined, -8); else if (S('hot')) push(14, 60); else if (S('warm')) push(4, 22); else if (id === 'power' && o.fuel) push(6);
    if (id === 'light') C.push(`      <li Class="CompProperties_Glower">\n        <overlightRadius>${o.grow}</overlightRadius>\n        <glowRadius>${WRK.r1(o.grow * 2)}</glowRadius>\n        <glowColor>(370, 370, 370, 0)</glowColor>\n      </li>`); else if (S('glow') || id === 'heat' && o.fuel) C.push(WRK.glow(S('glow') ? 7 : 4, id === 'heat' ? '#ff9a50' : res.art.colour?.c?.accent));
    if ((o.watts || id === 'power') && !S('solid')) C.push('      <li Class="CompProperties_Breakdownable" />'); if (S('boom')) C.push(WRK.explode(o.area > 2 ? 4.9 : 2.9)); if (id === 'bench') C.push('      <li Class="CompProperties_ReportWorkSpeed">\n        <workSpeedStat>WorkTableWorkSpeedFactor</workSpeedStat>\n      </li>');
    return C;
  },
  xml(dn, res, o, tex, sizeDraw) {
    const e = Builder.xmlEsc, S = o.has, id = o.J.id, clean = S('clean') ? 6 : S('dirty') ? -15 : 0, cell = o.J.cell, heater = id === 'heat' && o.watts;
    return `  <ThingDef ParentName="BuildingBase">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>${id === 'bench' ? '\n    <thingClass>Building_WorkTable</thingClass>' : heater ? '\n    <thingClass>Building_Heater</thingClass>' : ''}
    <drawerType>MapMeshAndRealTime</drawerType>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>${sizeDraw}</drawSize>
      <damageData>
        <rect>(0.1,0.1,0.8,0.8)</rect>
      </damageData>
    </graphicData>
    <size>(${o.w},${o.d})</size>
    <altitudeLayer>Building</altitudeLayer>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <fillPercent>0.5</fillPercent>
    <canOverlapZones>false</canOverlapZones>
    <rotatable>true</rotatable>
    <tickerType>${heater ? 'Rare' : 'Normal'}</tickerType>${cell ? `\n    <hasInteractionCell>true</hasInteractionCell>\n    <interactionCellOffset>(0,0,-${Math.floor((o.d - 1) / 2) + 1})</interactionCellOffset>` : ''}
    <terrainAffordanceNeeded>${o.area > 2 ? 'Medium' : 'Light'}</terrainAffordanceNeeded>
    <designationCategory>${id === 'power' ? 'Power' : ['heat', 'cool'].includes(id) ? 'Temperature' : 'Production'}</designationCategory>${S('fixed') ? '' : `\n    <minifiedDef>MinifiedThing</minifiedDef>\n    <thingCategories>\n      <li>${id === 'power' ? 'BuildingsPower' : ['heat', 'cool'].includes(id) ? 'BuildingsTemperature' : 'BuildingsProduction'}</li>\n    </thingCategories>`}
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <WorkToBuild>${o.build}</WorkToBuild>
      <Mass>${o.mass}</Mass>
      <Flammability>${o.flam}</Flammability>
      <Beauty>${o.beauty}</Beauty>${clean ? `\n      <Cleanliness>${clean}</Cleanliness>` : ''}
    </statBases>
    <costList>
${WRK.rows(o.cost, '      ')}
    </costList>${o.skill ? `\n    <constructionSkillPrerequisite>${o.skill}</constructionSkillPrerequisite>` : ''}${o.research ? `\n    <researchPrerequisites>\n      <li>${o.research}</li>\n    </researchPrerequisites>` : ''}
    <building>
      <destroySound>BuildingDestroyed_Metal_${o.area > 2 ? 'Medium' : 'Small'}</destroySound>${id === 'bench' ? '\n      <spawnedConceptLearnOpportunity>BillsTab</spawnedConceptLearnOpportunity>\n      <workTableRoomRole>Workshop</workTableRoomRole>' : ''}
    </building>${id === 'bench' ? '\n    <surfaceType>Item</surfaceType>\n    <inspectorTabs>\n      <li>ITab_Bills</li>\n    </inspectorTabs>' : ''}
    <comps>
${MCH.comps(res, o).join('\n')}
    </comps>${cell || heater ? `\n    <placeWorkers>\n      <li>${heater ? 'PlaceWorker_Heater' : 'PlaceWorker_PreventInteractionSpotOverlap'}</li>\n    </placeWorkers>` : ''}${heater ? '\n    <drawPlaceWorkersWhileSelected>true</drawPlaceWorkersWhileSelected>' : ''}${o.fuel && id === 'make' ? `\n    <modExtensions>\n${WRK.studioFuel(o.fuel, o.hours)}\n    </modExtensions>` : ''}
  </ThingDef>`;
  },
  // the recipe of a workbench and the work of using it
  benchXml(dn, rec, giver, res, o) {
    const T = res.job.turn, out = o.made, e = Builder.xmlEsc, list = (l, pad) => { const c = l.filter(([q]) => MCH.thing(q).cat), t = l.filter(([q]) => !MCH.thing(q).cat); return [c.length ? `${pad}<categories>\n${WRK.li(c.map(q => q[0]), pad + '  ')}\n${pad}</categories>` : '', t.length ? `${pad}<thingDefs>\n${WRK.li(t.map(q => q[0]), pad + '  ')}\n${pad}</thingDefs>` : ''].filter(Boolean).join('\n'); }, cook = T.skill === 'Cooking', chem = T.skill === 'Intellectual', fire = ['Chemfuel', 'Plasteel', 'Gold'].includes(T.out);
    return [`  <RecipeDef>
    <defName>${rec}</defName>
    <label>make ${e(out.t[0])} at the ${e(res.name.en)}</label>
    <description>Turn ${T.in.map(([q, n]) => n + ' ' + MCH.thing(q).t[0]).join(' and ')} into ${T.n} ${out.t[0]}.</description>
    <jobString>Making ${e(out.t[0])}.</jobString>
    <workAmount>${o.work}</workAmount>
    <workSpeedStat>${cook ? 'CookSpeed' : chem ? 'DrugSynthesisSpeed' : 'GeneralLaborSpeed'}</workSpeedStat>
    <workSkill>${T.skill || 'Crafting'}</workSkill>
    <effectWorking>${fire ? 'Smelt' : cook ? 'Cook' : 'Smith'}</effectWorking>
    <soundWorking>${fire ? 'Recipe_Smelt' : cook ? 'Recipe_CookMeal' : 'Recipe_Machining'}</soundWorking>
    <targetCountAdjustment>${T.n >= 10 ? 5 : 1}</targetCountAdjustment>
    <ingredients>
${T.in.map(([q, n]) => `      <li>\n        <filter>\n${list([[q, n]], '          ')}\n        </filter>\n        <count>${n}</count>\n      </li>`).join('\n')}
    </ingredients>
    <fixedIngredientFilter>
${list(T.in, '      ')}
    </fixedIngredientFilter>
    <products>
      <${T.out}>${T.n}</${T.out}>
    </products>
    <recipeUsers>
      <li>${dn}</li>
    </recipeUsers>
  </RecipeDef>`, `  <WorkGiverDef>
    <defName>${giver}</defName>
    <label>work at the ${e(res.name.en)}</label>
    <giverClass>WorkGiver_DoBill</giverClass>
    <workType>${cook ? 'Cooking' : 'Crafting'}</workType>
    <priorityInType>${cook ? 45 : 85}</priorityInType>
    <fixedBillGiverDefs>
      <li>${dn}</li>
    </fixedBillGiverDefs>
    <verb>work at</verb>
    <gerund>working at</gerund>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
    <prioritizeSustains>true</prioritizeSustains>
  </WorkGiverDef>`];
  },
  async make(res, st) {
    const P = await Builder.prefix(), o = MCH.num(res, st.opt), name = WRK.names(P), N = Builder.camel(res.name.en), dn = name(N), base = `Things/${P}/Machines/${dn.slice(P.length + 1)}`, kit = KIT.get('machine'), id = o.J.id;
    if (id === 'make') await VehiclesUI.ensureShared(P);
    const w = await SPR.save(kit, res.art, {}, base, { seed: st.seed, theme: st.theme, strange: st.strange }), defs = [MCH.xml(dn, res, o, w.tex, kit.drawSize(`(${o.w},${o.d})`))], es = { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es };
    if (id === 'bench') { const rec = name(`Make${dn.slice(P.length + 1)}`), giver = name(`WorkAt${dn.slice(P.length + 1)}`), T = res.job.turn; defs.push(...MCH.benchXml(dn, rec, giver, res, o)); Object.assign(es, { [rec + '.label']: `hacer ${o.made.t[1]} (${res.name.es})`, [rec + '.description']: `Convierte ${T.in.map(([q, n]) => n + ' ' + MCH.thing(q).t[1]).join(' y ')} en ${T.n} de ${o.made.t[1]}.`, [rec + '.jobString']: `Haciendo ${o.made.t[1]}.`, [giver + '.label']: `trabajar en ${res.name.es}`, [giver + '.verb']: 'trabajar en', [giver + '.gerund']: 'trabajando en' }); }
    return WRK.write('Machines', defs, es, dn);
  },
};
MAKER.recipes.push(MCH.recipe());
