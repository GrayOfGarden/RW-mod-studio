// THE STORAGE MAKER (plan 6, D6): shelves, chests, racks, wardrobes, pantries, fridges, barrels, pallets. How many piles in each square, what fits,
// how the things are seen (in rows, only the one on top, hidden), at what temperature it keeps them and what that costs, good and bad sides.
// In the game: Building_StudioStorage (Storage.cs). Its card is for any building: BUILD_SPECIALS.storage.
//   res = { what, size: { id, own }, fits: { id, cats, things }, show, cold: { id, t }, stuff, art, good, weak, name, text }
'use strict';

const STO = {
  // form = the shapes its picture may have (kit "building"); piles = in each square; show = how its things are seen
  WHAT: [
    { id: 'shelf', t: ['a shelf', 'una estantería'], w: 2.2, form: ['cabinet', 'bench', 'rack'], piles: 4, show: 'Rows', fits: ['any', 'made', 'raw'], k: 1, tags: ['smart', 'calm', 'wood'], noun: [['shelf', 'estantería'], ['rack', 'repisa'], ['shelves', 'baldas']] },
    { id: 'chest', t: ['a chest', 'un cofre'], w: 1.8, form: ['crate'], piles: 8, show: 'Hidden', fits: ['any', 'riches', 'made', 'cloth'], k: 1.4, tags: ['royal', 'wood', 'old'], noun: [['chest', 'cofre'], ['trunk', 'baúl'], ['strongbox', 'arcón']] },
    { id: 'rack', t: ['a rack for weapons', 'un armero'], w: 1.2, form: ['rack'], piles: 6, show: 'Rows', fits: ['weapons'], k: 1, tags: ['fierce', 'strong'], noun: [['weapon rack', 'armero'], ['arms stand', 'soporte de armas']] },
    { id: 'wardrobe', t: ['a wardrobe', 'un armario para ropa'], w: 1.2, form: ['fridge', 'cabinet'], piles: 9, show: 'Hidden', fits: ['clothes'], k: 1.3, tags: ['social', 'royal', 'calm'], noun: [['wardrobe', 'armario'], ['clothes cupboard', 'ropero']] },
    { id: 'pantry', t: ['a pantry', 'una despensa'], w: 1.5, form: ['cabinet', 'fridge', 'crate'], piles: 5, show: 'Rows', fits: ['food', 'plants', 'meals'], cold: true, k: 1.1, tags: ['food', 'calm', 'plant'], noun: [['pantry', 'despensa'], ['larder', 'alacena'], ['food safe', 'fresquera']] },
    { id: 'fridge', t: ['a fridge or a freezer', 'una nevera o un congelador'], w: 1.8, form: ['fridge', 'machine', 'crate'], piles: 5, show: 'Hidden', fits: ['food', 'meals', 'meat'], cold: true, must: true, k: 1.6, tags: ['cold', 'machine', 'food'], noun: [['fridge', 'nevera'], ['freezer', 'cámara fría'], ['cold box', 'arca de frío']] },
    { id: 'barrel', t: ['barrels', 'barriles'], w: 1, form: ['barrel', 'tank'], piles: 6, show: 'Hidden', fits: ['plants', 'drugs', 'raw'], k: 0.9, one: true, tags: ['wood', 'old', 'food', 'poor'], noun: [['barrels', 'barrilería'], ['cask', 'barrica']] },
    { id: 'basket', t: ['a basket', 'un cesto'], w: 1, form: ['basket'], piles: 3, show: 'Rows', fits: ['plants', 'cloth', 'any'], k: 0.45, one: true, tags: ['poor', 'plant', 'small'], noun: [['basket', 'cesta'], ['hamper', 'canasta']] },
    { id: 'pallet', t: ['a pallet for heavy things', 'un palé para cosas pesadas'], w: 1.2, form: ['pallet'], piles: 6, show: 'Rows', fits: ['raw', 'blocks', 'rocks'], k: 0.6, tags: ['strong', 'stone', 'machine', 'poor'], noun: [['pallet', 'tarima'], ['stockpile', 'pila de carga']] },
    { id: 'medicine', t: ['a medicine cabinet', 'un botiquín'], w: 1, form: ['cabinet', 'fridge'], piles: 5, show: 'Rows', fits: ['drugs'], cold: true, k: 1, tags: ['heal', 'smart'], noun: [['medicine cabinet', 'vitrina de medicinas'], ['apothecary shelf', 'botica']] },
  ],
  // what fits: categories of the game (cats) or single things
  FITS: [
    { id: 'any', t: ['anything', 'cualquier cosa'], cats: ['Foods', 'Manufactured', 'ResourcesRaw', 'Items', 'Weapons', 'Apparel', 'BodyParts'], w: 2 }, { id: 'food', t: ['all the food', 'toda la comida'], cats: ['Foods'], tags: ['food'] }, { id: 'meals', t: ['cooked meals', 'comidas preparadas'], cats: ['FoodMeals'], tags: ['food', 'social'] },
    { id: 'meat', t: ['raw meat, eggs and milk', 'carne cruda, huevos y leche'], cats: ['MeatRaw', 'AnimalProductRaw'], tags: ['blood', 'beast'] }, { id: 'plants', t: ['vegetables and hay', 'verduras y heno'], cats: ['PlantFoodRaw'], things: ['Hay'], tags: ['plant'] }, { id: 'raw', t: ['metal, wood and other materials', 'metal, madera y otros materiales'], cats: ['ResourcesRaw'], tags: ['strong', 'machine'] },
    { id: 'made', t: ['what is made: components, medicine, shells…', 'lo fabricado: componentes, medicinas, proyectiles…'], cats: ['Manufactured', 'BodyParts'], tags: ['smart', 'machine'] }, { id: 'cloth', t: ['cloth, leather and wool', 'tela, cuero y lana'], cats: ['Textiles'], tags: ['social', 'beast'] }, { id: 'weapons', t: ['weapons', 'armas'], cats: ['Weapons'], tags: ['fierce'] }, { id: 'clothes', t: ['clothes and armour', 'ropa y armaduras'], cats: ['Apparel'], tags: ['social'] },
    { id: 'drugs', t: ['medicine and drugs', 'medicinas y drogas'], cats: ['Medicine', 'Drugs'], tags: ['heal'] }, { id: 'blocks', t: ['stone blocks', 'bloques de piedra'], cats: ['StoneBlocks'], tags: ['stone'] }, { id: 'rocks', t: ['chunks of stone and metal', 'trozos de roca y metal'], cats: ['Chunks'], tags: ['stone'] }, { id: 'riches', t: ['silver, gold, jade and gems', 'plata, oro, jade y tesoros'], cats: ['Artifacts'], things: ['Silver', 'Gold', 'Jade', 'Uranium', 'Plasteel'], tags: ['royal'] },
    { id: 'own', t: ['what I choose', 'lo que yo elija'], w: 0, cats: [] },
  ],
  SHOW: [
    { id: 'Rows', t: ['all of them, in rows', 'todos, en filas'] }, { id: 'One', t: ['only the one on top', 'solo el de encima'] }, { id: 'Hidden', t: ['hidden inside', 'escondidos dentro'] }, { id: 'Game', t: ['as the game does (one over another)', 'como el juego (unos sobre otros)'] },
  ],
  // what it keeps its things at. per = watts for each square
  COLD: [
    { id: 'none', t: ['like the room', 'como la habitación'], w: 3 }, { id: 'cellar', t: ['cool without power (6 °C): food lasts three times more', 'fresco sin electricidad (6 °C): la comida dura el triple'], at: 6, runs: 'none', w: 1, k: 1.35, tags: ['stone', 'old', 'water', 'poor'], say: ['Its walls sweat, and what is inside stays cool.', 'Sus paredes sudan, y lo de dentro se mantiene fresco.'] },
    { id: 'fridge', t: ['a fridge (2 °C)', 'una nevera (2 °C)'], at: 2, runs: 'power', per: 45, w: 2, k: 1.2, tags: ['machine', 'cold'], say: ['It hums all night.', 'Zumba toda la noche.'] }, { id: 'freezer', t: ['a freezer (−10 °C): nothing goes bad', 'un congelador (−10 °C): nada se estropea'], at: -10, runs: 'power', per: 90, w: 2, k: 1.4, tags: ['machine', 'cold', 'space'], say: ['What goes in comes out the same, years later.', 'Lo que entra sale igual años después.'] },
    { id: 'ice', t: ['cold that burns fuel (−4 °C)', 'frío que gasta combustible (−4 °C)'], at: -4, runs: 'fuel', w: 0.9, k: 1.3, tags: ['fire', 'machine', 'rusty'], say: ['Fire makes the cold, though nobody can explain how.', 'El fuego hace el frío, aunque nadie sabe explicarlo.'] }, { id: 'warm', t: ['warm (18 °C), for eggs and seedlings', 'templado (18 °C), para huevos y brotes'], at: 18, runs: 'power', per: 30, w: 0.4, k: 1.1, tags: ['life', 'sun'], say: ['Hens would envy it.', 'Las gallinas la envidiarían.'] },
  ],
  // what happens when it is built
  STARTS: [{ id: '', t: ['it takes what fits, like the game', 'admite lo que cabe, como el juego'], w: 30 }, { id: 'empty', t: ['it takes nothing until I say what', 'no admite nada hasta que diga qué'], w: 0.5 }, { id: 'lock', t: ['open, with a button "Nobody touches it"', 'abierta, con un botón «Que nadie lo toque»'], w: 1 }, { id: 'shut', t: ['forbidden from the start: what is put in it stays there', 'prohibida desde el principio: lo que se guarda no se toca'], w: 0.5 }],
  SIZE: { '1x1': [1, 1], '2x1': [2, 1], '3x1': [3, 1], '2x2': [2, 2] },
  STUFF: [
    { id: 'any', t: ['metal, wood or stone', 'metal, madera o piedra'], cats: ['Metallic', 'Woody', 'Stony'], w: 2.5 }, { id: 'wood', t: ['only wood', 'solo madera'], cats: ['Woody'], w: 1, tags: ['wood', 'poor', 'old'] }, { id: 'metal', t: ['only metal', 'solo metal'], cats: ['Metallic'], w: 1, tags: ['machine', 'strong', 'space'] }, { id: 'paint', t: ['in its own colours', 'con sus propios colores'], cats: null, w: 1.4, tags: ['social', 'machine', 'food'] },
  ],
  GOOD: [
    { id: 'roomy', t: ['deep: half as many piles again', 'profunda: la mitad más de montones'], v: 1, w: 1.4, piles: 1.5, tags: ['strong', 'smart'], say: ['There is always room for one more.', 'Siempre cabe uno más.'] }, { id: 'tidy', t: ['whoever puts something in it feels at ease', 'quien guarda algo en ella se queda a gusto'], v: 0.6, w: 1, mood: 3, on: 'Stored', name: ['everything in its place', 'cada cosa en su sitio'], tags: ['calm', 'social', 'smart'], say: ['Closing it is a small pleasure.', 'Cerrarla es un pequeño placer.'] },
    { id: 'pretty', t: ['nice to look at', 'agradable de ver'], v: 0.4, w: 1, not: ['ugly'], beauty: 14, tags: ['royal', 'holy', 'old'], say: ['Somebody carved it with care.', 'Alguien la talló con cuidado.'] }, { id: 'clean', t: ['keeps the room clean', 'mantiene limpia la habitación'], v: 0.4, w: 0.7, clean: 4, not: ['dirty'], tags: ['heal', 'smart', 'water'], say: ['Dust never settles on it.', 'El polvo nunca se posa en ella.'] },
    { id: 'fireproof', t: ['does not burn', 'no arde'], v: 0.4, w: 0.9, flam: 0, not: ['burns'], tags: ['fire', 'stone'], say: ['It has survived two fires.', 'Ha sobrevivido a dos incendios.'] }, { id: 'tough', t: ['endures a lot', 'aguanta mucho'], v: 0.4, w: 0.9, hp: 2.5, not: ['frail'], tags: ['strong', 'stone', 'machine'], say: ['Raiders gave up trying to open it.', 'Los asaltantes se cansaron de intentar abrirla.'] },
    { id: 'low', t: ['people walk over it without slowing down', 'se pasa por encima sin perder tiempo'], v: 0.5, w: 0.8, tags: ['fast', 'small'], say: ['Nobody trips on it.', 'Nadie tropieza con ella.'] }, { id: 'glow', t: ['gives a little light', 'da un poco de luz'], v: 0.3, w: 0.6, tags: ['holy', 'space', 'fungus'], say: ['You can find things in it at night.', 'De noche se encuentra todo.'] },
  ],
  WEAK: [
    { id: 'shallow', t: ['shallow: fewer piles', 'poco profunda: menos montones'], v: 0.9, w: 1.2, piles: 0.6, not: ['roomy'], tags: ['small', 'poor'], say: ['It holds less than it seems.', 'Le cabe menos de lo que parece.'] }, { id: 'ugly', t: ['very ugly', 'muy fea'], v: 0.3, w: 1, beauty: -20, tags: ['scary', 'rusty', 'alien'], say: ['It is kept where visitors do not go.', 'Se pone donde no pasan las visitas.'] },
    { id: 'burns', t: ['burns very easily', 'arde con mucha facilidad'], v: 0.4, w: 0.9, flam: 1.8, tags: ['wood', 'fire', 'plant'], say: ['One spark is enough.', 'Con una chispa basta.'] }, { id: 'frail', t: ['breaks easily', 'se rompe con facilidad'], v: 0.5, w: 1, hp: 0.45, tags: ['small', 'poor'], say: ['Do not lean on it.', 'No te apoyes en ella.'] },
    { id: 'fixed', t: ['cannot be moved once built', 'no se puede mover una vez construida'], v: 0.4, w: 1, tags: ['stone', 'strong', 'old'], say: ['Think well where to put it.', 'Piensa bien dónde ponerla.'] }, { id: 'dear', t: ['needs a lot of material', 'necesita mucho material'], v: 0.5, w: 1, k: 1.8, tags: ['royal', 'strong'], say: ['Half of it is material that nobody sees.', 'La mitad es material que nadie ve.'] },
    { id: 'dirty', t: ['dirties the room', 'ensucia la habitación'], v: 0.4, w: 0.7, clean: -10, tags: ['rusty', 'blood', 'beast'], say: ['Something always drips from it.', 'Siempre le gotea algo.'] }, { id: 'bites', t: ['now and then its lid catches the fingers of whoever opens it', 'de vez en cuando su tapa pilla los dedos de quien la abre'], v: 0.6, w: 0.7, odd: 0.25, on: 'TakenOut', tags: ['alien', 'fierce', 'rusty', 'scary'], say: ['It does not like to be opened.', 'No le gusta que la abran.'] },
  ],
  what: (res) => WRK.by(STO.WHAT, res.what?.id) || STO.WHAT[0], sides: (res) => [...(res.good || []).map(i => WRK.by(STO.GOOD, i)), ...(res.weak || []).map(i => WRK.by(STO.WEAK, i))].filter(Boolean),
  num(res) {
    const W = STO.what(res), S = STO.sides(res), mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), last = (k, d) => S.reduce((a, s) => s[k] !== undefined ? s[k] : a, d), own = res.size?.own || {}, [w, d] = STO.SIZE[res.size?.id] || [2, 1], area = w * d, cold = WRK.by(STO.COLD, res.cold?.id) || STO.COLD[0], stuff = WRK.by(STO.STUFF, res.stuff?.id) || STO.STUFF[0], F = WRK.by(STO.FITS, res.fits?.id) || STO.FITS[0];
    const o = { W, S, w, d, area, cold, stuff, F, has: (i) => S.some(s => s.id === i) }; o.piles = Math.max(1, Math.round(own.piles ?? W.piles * mul('piles'))); o.at = cold.id === 'none' ? null : own.at ?? res.cold?.at ?? cold.at; o.cats = F.id === 'own' ? res.fits.cats || [] : F.cats; o.things = F.id === 'own' ? res.fits.things || [] : F.things || [];
    const k = W.k * (cold.k || 1) * mul('k') * (0.5 + 0.13 * o.piles); o.cost = Math.max(5, Math.round(own.cost ?? WRK.to(10 * area * k, 5))); o.hp = own.hp ?? WRK.to((40 + 30 * area) * mul('hp') * (stuff.cats ? 1 : 1.4), 5); o.mass = WRK.r1(4 * area * W.k); o.work = WRK.to(260 * area * k + (o.watts ? 400 : 0), 50); o.beauty = WRK.r1(last('beauty', 0.5)); o.flam = last('flam', 1); o.clean = last('clean', 0);
    o.runs = cold.runs || 'none'; o.watts = o.runs === 'power' ? own.watts ?? WRK.to(cold.per * area * (0.6 + 0.08 * o.piles), 5) : 0; o.fuel = o.runs === 'fuel' ? WRK.by(WRK.FUEL, res.cold?.fuel) || WRK.FUEL[0] : null; o.rate = o.fuel ? WRK.r1(0.6 + 0.35 * area) : 0; o.parts = o.runs === 'none' ? 0 : area > 1 ? 2 : 1;
    o.list = stuff.cats ? {} : W.id === 'fridge' || o.runs !== 'none' ? { Steel: o.cost } : { WoodLog: WRK.to(o.cost * 0.8, 5), Steel: WRK.to(o.cost * 0.2, 5) }; if (o.parts) o.list.ComponentIndustrial = o.parts; o.research = o.runs === 'power' ? 'AirConditioning' : o.runs === 'fuel' ? 'Electricity' : o.piles > 5 ? 'ComplexFurniture' : null; return o;
  },

  // ------------------------------------------------------------------------------------------------ rolling
  kinds: (id) => KIT.get('building').places.find(p => p.id === id).kinds,
  rollArt(c) {
    const kit = KIT.get('building'), W = STO.what(c.res), o = STO.num(c.res), l = W.form.map(id => STO.kinds('form').find(k => k.id === id)), f = c.pick(l, k => WRK.fit(c, k.tags)), box = ['cabinet', 'fridge', 'crate', 'bench', 'machine'].includes(f.id), keep = { form: { k: f.id, p: KIT.params(f, c) }, top: { k: 'none', p: {} } };
    kit.fromCard(keep, () => `(${o.w},${o.d})`); if (!box) keep.front = { k: 'none', p: {} }; else keep.front = WRK.piece('building', 'front', f.id === 'fridge' || W.show === 'Hidden' && f.id !== 'crate' ? 'doors' : c.pick(f.id === 'crate' ? ['none', 'emblemF'] : ['none', 'drawers', 'emblemF']), c); if (['pallet', 'basket', 'rack'].includes(f.id)) keep.side = { k: 'none', p: {} };
    const art = WRK.rollArt(c, 'building', {}, keep); if (o.stuff.cats) art.colour = SLIB.colour(kit, STO.pale()); else if (Builder.tx(art.colour?.name || ['']) === Builder.tx(kit.palettes[STO.pale()].t)) art.colour = SLIB.colour(kit, o.runs === 'none' ? 1 : 5); return art;
  },
  pale: () => KIT.get('building').palettes.findIndex(p => p.keep),
  // the things that must agree: what it is and its size, how its picture is coloured
  suit(res) {
    const W = STO.what(res), kit = KIT.get('building'); if (W.one && res.size && res.size.id !== '1x1') res.size = { ...res.size, id: '1x1' }; if (W.must && res.cold?.id === 'none') res.cold = { id: 'fridge' }; if (!res.art) return;
    if (!W.form.includes(res.art.form?.k) && !res.art.form?.mine) { const f = STO.kinds('form').find(k => k.id === W.form[0]); res.art.form = { k: f.id, p: SLIB.mid(f) }; for (const p of ['front', 'top', 'side']) res.art[p] = { k: 'none', p: {} }; delete res.art._docs; } kit.fromCard(res.art, () => { const [w, d] = STO.SIZE[res.size?.id] || [2, 1]; return `(${w},${d})`; });
    const pale = Builder.tx(res.art.colour?.name || ['']) === Builder.tx(kit.palettes[STO.pale()].t), stuffed = (WRK.by(STO.STUFF, res.stuff?.id) || STO.STUFF[0]).cats; if (stuffed && !pale) res.art.colour = SLIB.colour(kit, STO.pale()); else if (!stuffed && pale) res.art.colour = SLIB.colour(kit, 1);
  },
  // the name of a category: the one of the ready group that is only it, or the word of the game with spaces
  catText: (k, i) => (STO.FITS.find(f => f.cats.length === 1 && f.cats[0] === k && !f.things)?.t || STO.CATS[k])?.[i] || k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(),
  CATS: { Manufactured: ['made things', 'cosas fabricadas'], Items: ['other items', 'otros objetos'], BodyParts: ['body parts', 'partes del cuerpo'], MeatRaw: ['raw meat', 'carne cruda'], AnimalProductRaw: ['eggs and milk', 'huevos y leche'], PlantFoodRaw: ['vegetables', 'verduras'], Medicine: ['medicine', 'medicinas'], Drugs: ['drugs', 'drogas'], Apparel: ['clothes', 'ropa'], Corpses: ['bodies', 'cadáveres'], Buildings: ['furniture', 'muebles'] },
  fitsText: (o, i) => o.F.id === 'own' ? [...o.cats.map(k => STO.catText(k, i)), ...o.things].join(', ') || ['nothing yet', 'nada todavía'][i] : o.F.t[i],
  text(c) {
    const o = STO.num(c.res); return WRK.tell(c, 'storage', [[`It holds ${o.piles * o.area} piles of things: ${STO.fitsText(o, 0)}.`, `Le caben ${o.piles * o.area} montones de cosas: ${STO.fitsText(o, 1)}.`], o.at !== null ? [`It keeps them at ${o.at} °C${o.runs === 'power' ? ', as long as it has electricity' : o.runs === 'fuel' ? `, as long as it has ${o.fuel.t[0]}` : ''}.`, `Los conserva a ${o.at} °C${o.runs === 'power' ? ', mientras tenga electricidad' : o.runs === 'fuel' ? `, mientras tenga ${o.fuel.t[1]}` : ''}.`] : null, o.cold.say, ...o.S.slice(0, 2).map(s => s.say)]);
  },

  // ------------------------------------------------------------------------------------------------ the window
  facts(res) {
    const o = STO.num(res), tx = WRK.tx; return [[tx('It holds', 'Le caben'), tx(`${o.piles * o.area} piles (${o.piles} in each square; the game's shelf, 3)`, `${o.piles * o.area} montones (${o.piles} en cada casilla; la estantería del juego, 3)`), o.piles > 10 ? 'bad' : ''], [tx('What fits', 'Qué cabe'), STO.fitsText(o, PXL())], [tx('Takes', 'Ocupa'), `${o.w} × ${o.d}`], [tx('Keeps them at', 'Los conserva a'), o.at === null ? null : o.at + ' °C'], [tx('Needs', 'Necesita'), o.watts ? o.watts + ' W' : o.fuel ? tx(`${WRK.r1(o.rate / o.fuel.e)} ${o.fuel.t[0]} a day`, `${WRK.r1(o.rate / o.fuel.e)} de ${o.fuel.t[1]} al día`) : null],
      [tx('Endures', 'Aguanta'), String(o.hp)], [tx('Costs', 'Cuesta'), [o.stuff.cats ? `${o.cost} ${tx('of', 'de')} ${Builder.tx(o.stuff.t).replace(/^(only|solo) /, '')}` : '', WRK.costText(o.list)].filter(Boolean).join(' + ')]];
  },
  /** Chips of what fits, and two lists to add more. set({ cats, things }) */
  fitsBox(v, key, set) {
    const tx = WRK.tx, b = el('div'), row = el('div', 'bchips'), cats = v.cats || [], things = v.things || [], chip = (n, list, f) => { const x = el('button', 'mini active', `${n} ×`); x.dataset.key = `${key}#off#${n}`; x.onclick = () => set({ cats, things, [f]: list.filter(q => q !== n) }); row.appendChild(x); };
    cats.forEach(n => chip(n, cats, 'cats')); things.forEach(n => chip(n, things, 'things')); b.appendChild(row); const r = el('div', 'whrow'), add = (type, label, f, list) => { const w = StudioEventsUI.defInput(type, '', (n) => { if (n && !list.includes(n)) set({ cats, things, [f]: [...list, n] }); }); w.dataset.key = `${key}#add#${f}`; r.append(el('span', 'small', label), w); };
    add('ThingCategoryDef', tx('＋ a category', '＋ una categoría'), 'cats', cats); add('ThingDef', tx('＋ one thing', '＋ una cosa'), 'things', things); b.appendChild(r); return b;
  },
  recipe() {
    const tx = WRK.tx, num = (c) => STO.num(c.res), key = 'sto';
    return {
      id: 'storage', icon: '🗄', t: ['Storage', 'Almacenaje'], d: ['A shelf, a chest, a weapon rack, a wardrobe, a pantry, a fridge, barrels, a pallet… how many piles fit in a square, what fits, if the things are seen or hidden, and how cold it keeps them.', 'Una estantería, un cofre, un armero, un armario, una despensa, una nevera, barriles, un palé… cuántos montones caben en una casilla, qué cabe, si las cosas se ven o quedan escondidas y a qué frío las conserva.'],
      options: [{ id: 'what', t: ['What', 'Qué'], def: '', values: [['', ['any', 'cualquiera']], ...STO.WHAT.map(z => [z.id, z.t])] }, { id: 'size', t: ['Cells', 'Casillas'], def: '', values: [['', ['any', 'cualquiera']], ...Object.keys(STO.SIZE).map(f => [f, [f.replace('x', ' × '), f.replace('x', ' × ')]])] }],
      head: (res) => WRK.head('building', res.art, [0, 1, 2], key, STO.facts(res)), title: (res) => res.name?.[WRK.lang()] || '?', after: (st) => STO.suit(st.res),
      lines: [
        WRK.one(key, 'what', ['What it is', 'Qué es'], STO.WHAT, { w: (q, c) => c.opt.what ? (q.id === c.opt.what ? 1 : 0) : 1 }),
        { id: 'size', t: ['Size and piles', 'Tamaño y montones'], roll: (c) => ({ id: STO.what(c.res).one ? '1x1' : c.opt.size || c.pick(['1x1', '2x1', '2x1', '3x1', '2x2']) }), show: (v, c) => { const o = num(c); return `${o.w} × ${o.d}: ` + tx(`${o.piles} piles in each square`, `${o.piles} montones en cada casilla`); },
          edit: (v, c, set) => { const b = el('div'), o = num(c); b.append(PX.sel(Object.keys(STO.SIZE).filter(f => !o.W.one || f === '1x1').map(f => [f, f.replace('x', ' × ')]), v.id, 'mk#sto#size', (n) => set({ ...v, id: n })), WRK.numbers(key, [['piles', 'piles in each square', 'montones en cada casilla'], ...(o.watts ? [['watts', 'uses (W)', 'gasta (W)']] : []), ['hp', 'endures', 'aguanta'], ['cost', 'material', 'material']], o, v.own || {}, (n) => { if (n.piles !== undefined) n.piles = Math.max(1, Math.min(40, Math.round(n.piles))); set({ ...v, own: n }); })); return b; } },
        WRK.one(key, 'fits', ['What fits', 'Qué cabe'], STO.FITS, { ok: (q, c) => q.id !== 'own' || c.res.fits?.id === 'own' || true, w: (q, c) => STO.what(c.res).fits.includes(q.id) ? 1 : 0, fix: (q, old, c) => { const o = num(c); return q.id === 'own' ? { id: 'own', cats: [...o.cats], things: [...o.things] } : { id: q.id }; }, more: (v, c, set) => v.id === 'own' ? STO.fitsBox(v, 'mk#sto#fit', (n) => set({ id: 'own', ...n })) : el('span') }),
        WRK.one(key, 'show', ['How they are seen', 'Cómo se ven'], STO.SHOW, { w: (q, c) => q.id === STO.what(c.res).show ? 6 : q.id === 'One' ? 0.5 : q.id === 'Game' ? 0 : STO.what(c.res).show === 'Hidden' ? 0 : 0.2 }),
        WRK.one(key, 'cold', ['It keeps them at', 'Los conserva a'], STO.COLD, { w: (q, c) => { const W = STO.what(c.res); return W.must ? (q.id === 'none' ? 0 : ['fridge', 'freezer'].includes(q.id) ? 2 : 0.7) : W.cold ? 1 : q.id === 'none' ? 1 : 0; }, roll: (q, c) => ({ id: q.id, ...(q.runs === 'fuel' ? { fuel: c.pick(WRK.FUEL.filter(f => !f.odd || c.strange >= f.odd), f => f.w * WRK.fit(c, f.tags)).id } : {}) }), fix: (q) => ({ id: q.id, ...(q.runs === 'fuel' ? { fuel: 'chemfuel' } : {}) }),
          more: (v, c, set) => { const b = el('div', 'whrow'), o = num(c); if (o.at === null) return b; b.append(AR.num(o.at, '', 'mk#sto#at', (x) => x !== '' && !isNaN(+x) && set({ ...v, at: Math.max(-100, Math.min(100, +x)) }), '58px'), el('span', 'small', tx('°C (from 0 down nothing goes bad; the lower from 10, the slower)', '°C (de 0 para abajo nada se estropea; por debajo de 10, más despacio)'))); if (o.fuel) b.append(PX.sel(WRK.FUEL.map(f => [f.id, Builder.tx(f.t)]), v.fuel || 'chemfuel', 'mk#sto#fuel', (n) => set({ ...v, fuel: n }))); return b; } }),
        WRK.one(key, 'start', ['When it is built', 'Al construirla'], STO.STARTS),
        WRK.one(key, 'stuff', ['Made of', 'Hecha de'], STO.STUFF, { w: (q, c) => STO.what(c.res).must ? (q.id === 'paint' ? 4 : q.id === 'metal' ? 1 : 0.2) : 1 }),
        WRK.art(key, 'building', (c) => STO.rollArt(c), ['form', 'front', 'side', 'extra']),
        WRK.many(key, 'good', ['Good sides', 'Lados buenos'], STO.GOOD, '＋', { roll: (c) => WRK.rollMany(c, STO.GOOD, c.chance(0.55 + c.strange * 0.3) ? 1 : 0) }), WRK.many(key, 'weak', ['Weak sides', 'Puntos débiles'], STO.WEAK, '－', { roll: (c) => { const G = (c.res.good || []).map(i => WRK.by(STO.GOOD, i)); return G.length || c.chance(0.3) ? WRK.rollWeak(c, STO.WEAK, G) : []; } }),
        WRK.name(key, (c) => WRK.rollName(c, c.pick(STO.what(c.res).noun))), WRK.text(key, (c) => STO.text(c)),
      ],
      points: (res) => { const o = STO.num(res), good = WRK.r1((res.good || []).reduce((a, i) => a + WRK.by(STO.GOOD, i).v, 0) + Math.max(0, (o.piles - 3) * 0.12) + (o.at !== null && o.runs === 'none' ? 1 : 0)), bad = WRK.r1((res.weak || []).reduce((a, i) => a + WRK.by(STO.WEAK, i).v, 0) + Math.max(0, (o.W.k - 1) * 1.2)); return { good, bad, cls: good > bad + 1.6 ? 'bad' : '', text: good > bad + 1.6 ? tx('a lot of good for its price: add a weak side', 'mucho bueno para su precio: añade un punto débil') : tx('its price pays for the rest', 'su precio paga el resto') }; },
      card: (res) => { const d = el('div'), g = el('div', 'guncard'), o = STO.num(res); g.append(WRK.pic('building', res.art, 0, 110)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', tx(`${o.piles * o.area} piles`, `${o.piles * o.area} montones`) + (o.at === null ? '' : `, ${o.at} °C`))); return d; },
      make: (res, st) => STO.make(res, st),
    };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  /** Where the things stand on the drawing (the top of its box), in cells from the middle. */
  spot(art, cells) { const d = SPR.pics(KIT.get('building'), art, {})[0].doc, G = KIT.get('building').frame(art), y = { pallet: G.h, basket: G.h * 0.7, rack: G.h * 0.5 }[art.form?.k] ?? G.top ?? G.h, p = SH.project(d, 'front', [0, y, 0]); return WRK.r2(Math.max(-0.4, Math.min(0.6, p[1] * cells))); },
  filter: (cats, things, pad) => [cats.length ? `${pad}<categories>\n${WRK.li(cats, pad + '  ')}\n${pad}</categories>` : '', things.length ? `${pad}<thingDefs>\n${WRK.li(things, pad + '  ')}\n${pad}</thingDefs>` : ''].filter(Boolean).join('\n'),
  comp: (o, spot, area, pad = '      ') => `${pad}<li Class="{NS}.CompProperties_StudioStorage">\n${[['show', o.show], ...({ empty: [['startsEmpty', true]], lock: [['lockable', true]], shut: [['lockable', true], ['locked', true]] }[o.start] || []), ['temperature', o.at], ['area', area], ['offset', spot ? `(0, ${spot})` : null]].filter(x => x[1] !== null && x[1] !== undefined).map(([k, v]) => `${pad}  <${k}>${v}</${k}>`).join('\n')}\n${pad}</li>`,
  xml(dn, res, o, tex, moods) {
    const e = Builder.xmlEsc, S = o.has, C = [STO.comp({ show: res.show?.id || 'Rows', at: o.at, start: res.start?.id }, res.show?.id === 'Hidden' ? 0 : STO.spot(res.art, Math.max(o.w, o.d)), o.d > 1 || o.w === 1 && o.d === 1 ? '(0.72, 0.6)' : '(0.86, 0.5)')], R = [], big = Math.max(o.w, o.d);
    if (o.watts) C.push(WRK.power(o.watts), '      <li Class="CompProperties_Breakdownable" />'); if (o.fuel) C.push(WRK.refuel(o.fuel, { rate: o.rate, cap: Math.max(5, Math.round(o.rate * 8)), more: ['<showAllowAutoRefuelToggle>true</showAllowAutoRefuelToggle>', '<canEjectFuel>true</canEjectFuel>'] }), '      <li Class="CompProperties_Flickable" />'); if (S('glow')) C.push(WRK.glow(3, res.art.colour?.c?.accent));
    for (const [q, m] of moods) R.push({ on: q.on, onlyPlayer: undefined, cooldownTicks: 600, actions: [{ cls: 'Action_Thought', target: 'Other', thought: m }] }); if (S('bites')) R.push({ on: 'TakenOut', chance: 0.04, actions: [{ cls: 'Action_Damage', target: 'Other', damage: 'Blunt', amount: 3 }] }); if (R.length) C.push(`      <li Class="{NS}.CompProperties_Events">\n${POW.xml({ rules: R }, '        ')}\n      </li>`);
    return `  <ThingDef ParentName="ShelfBase">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>
    <thingClass>{NS}.Building_StudioStorage</thingClass>
    <tickerType>${o.fuel || o.watts ? 'Normal' : 'Rare'}</tickerType>
    <drawGUIOverlay>true</drawGUIOverlay>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Multi</graphicClass>
      <drawSize>(${big},${big})</drawSize>
    </graphicData>
    <size>(${o.w},${o.d})</size>${S('low') ? '\n    <pathCost>0</pathCost>' : ''}${S('fixed') ? '\n    <minifiedDef IsNull="True" />\n    <thingCategories Inherit="False" />' : ''}
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <WorkToBuild>${o.work}</WorkToBuild>
      <Mass>${o.mass}</Mass>
      <Flammability>${o.flam}</Flammability>
      <Beauty>${o.beauty}</Beauty>${o.clean ? `\n      <Cleanliness>${o.clean}</Cleanliness>` : ''}
    </statBases>${o.stuff.cats ? `\n    <stuffCategories Inherit="False">\n${WRK.li(o.stuff.cats, '      ')}\n    </stuffCategories>\n    <costStuffCount>${o.cost}</costStuffCount>` : '\n    <stuffCategories Inherit="False" />'}${Object.keys(o.list).length ? `\n    <costList>\n${WRK.rows(o.list, '      ')}\n    </costList>` : ''}
    <researchPrerequisites Inherit="False">${o.research ? `\n      <li>${o.research}</li>\n    ` : ''}</researchPrerequisites>
    <building>
      <maxItemsInCell>${o.piles}</maxItemsInCell>
      <storageGroupTag>${dn}</storageGroupTag>
      <fixedStorageSettings>
        <filter>
${STO.filter(o.cats, o.things, '          ')}
        </filter>
      </fixedStorageSettings>
      <defaultStorageSettings>
        <priority>Preferred</priority>
        <filter>
${STO.filter(o.cats, o.things, '          ')}
        </filter>
      </defaultStorageSettings>
    </building>
    <comps>
${C.join('\n')}
    </comps>
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), o = STO.num(res), name = WRK.names(P), dn = name(Builder.camel(res.name.en)), short = dn.slice(P.length + 1), kit = KIT.get('building'), w = await SPR.save(kit, res.art, {}, `Things/${P}/Storage/${short}`, { seed: st.seed, theme: st.theme, strange: st.strange });
    const moods = o.S.filter(s => s.mood).map(q => [q, name(`Tidy${short}`)]), es = { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es }, defs = [STO.xml(dn, res, o, w.tex, moods)], e = Builder.xmlEsc;
    for (const [q, m] of moods) { defs.push(`  <ThoughtDef>\n    <defName>${m}</defName>\n    <durationDays>1</durationDays>\n    <stackLimit>1</stackLimit>\n    <stages>\n      <li>\n        <label>${e(q.name[0])}</label>\n        <description>I closed the ${e(res.name.en)}, and everything was where it should be.</description>\n        <baseMoodEffect>${q.mood}</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`); es[m + '.stages.0.label'] = q.name[1]; es[m + '.stages.0.description'] = `Cerré ${res.name.es}, y todo estaba donde tenía que estar.`; }
    return WRK.write('Storage', defs, es, dn);
  },
};
MAKER.recipes.push(STO.recipe());

// ------------------------------------------------------------------------------------------------ the same on the card of any building
window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.storage = {
  val: (p) => { const q = Builder.desc && Builder.view.find(Builder.desc.root, p); return (q ? (q.present ? q.value : q.inherited) : '') || ''; },
  get: () => { const e = PX.el(), i = AR.compIndex(e, 'CompProperties_StudioStorage'); return i < 0 ? null : { x: PX.kids(PX.child(e, 'comps'))[i], P: `comps/li[${i}]/` }; }, has: () => !!window.BUILD_SPECIALS.storage.get(), any: () => window.BUILD_SPECIALS.storage.has() || /Building_Storage$/.test(window.BUILD_SPECIALS.storage.val('thingClass')),
  async add() {
    const me = window.BUILD_SPECIALS.storage, was = me.val('thingClass'), shelf = /^(RimWorld\.)?Building_Storage$/.test(was); if (was && !shelf && !/^(Verse\.)?(Building|ThingWithComps|Thing)$/.test(was)) { MAKER.note?.(''); $('stLibrary').textContent = PX.tx(`This building already does another work (${was}): it cannot be a storage too. Make a new one with Makers > Storage.`, `Este edificio ya hace otro trabajo (${was}): no puede ser además un almacén. Haz uno nuevo con Creadores > Almacenaje.`); return; }
    const ns = await StudioEventsUI.namespace(), ops = [{ op: 'set', path: 'thingClass', value: ns + '.Building_StudioStorage' }, { op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioStorage' }, { op: 'set', path: 'comps/li[last]/show', value: 'Rows' }, { op: 'set', path: 'drawGUIOverlay', value: 'true' }]; if (!me.val('tickerType') || me.val('tickerType') === 'Never') ops.push({ op: 'set', path: 'tickerType', value: 'Rare' });
    if (!shelf) ops.push(...[['surfaceType', 'Item'], ['canOverlapZones', 'false'], ['building/preventDeteriorationOnTop', 'true'], ['building/ignoreStoredThingsBeauty', 'true'], ['building/maxItemsInCell', '3'], ['building/blueprintClass', 'Blueprint_Storage'], ['building/storageGroupTag', Builder.node.defName], ['building/defaultStorageSettings/priority', 'Preferred']].map(([path, value]) => ({ op: 'set', path, value })), { op: 'addItem', path: 'inspectorTabs', value: 'ITab_Storage' }, ...WRK.by(STO.FITS, 'any').cats.flatMap(c => ['fixed', 'default'].map(k => ({ op: 'addItem', path: `building/${k}StorageSettings/filter/categories`, value: c }))));
    await Builder.edit(ops); await StudioEventsUI.build();
  },
  render(card) {
    const me = window.BUILD_SPECIALS.storage, c = me.get(); if (!c) return; const tx = WRK.tx, g = (f) => PX.child(c.x, f)?.textContent.trim(), set = (f, v) => PX.set(c.P + f, v === null || v === undefined ? '' : String(v)), row = el('div', 'whrow'), piles = me.val('building/maxItemsInCell') || '1', at = g('temperature');
    PX.help(card, tx('Things are kept on it (or in it), as on the shelves of the game, but you say how many piles go in each square, how they are seen and how cold they are.', 'Sobre él (o dentro) se guardan cosas, como en las estanterías del juego, pero tú dices cuántos montones van en cada casilla, cómo se ven y a qué temperatura están.'));
    row.append(el('span', 'small', tx('piles in each square', 'montones en cada casilla')), AR.num(piles, '', 'sg#piles', (x) => +x >= 1 && PX.set('building/maxItemsInCell', String(Math.min(40, Math.round(+x)))), '54px'), el('span', 'small', tx('they are seen', 'se ven')), PX.sel(STO.SHOW.map(q => [q.id, Builder.tx(q.t)]), g('show') || 'Rows', 'sg#show', (x) => set('show', x))); card.appendChild(row);
    const r2 = el('div', 'whrow'), chk = (t0, key, on, fn) => { const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = on; i.dataset.key = key; i.onchange = () => fn(i.checked); l.append(i, ' ' + t0); r2.appendChild(l); }; chk(tx('it keeps its things at', 'conserva sus cosas a'), 'sg#cold', at !== undefined && +at < 900, (on) => set('temperature', on ? '-5' : '')); if (at !== undefined && +at < 900) r2.append(AR.num(at, '', 'sg#at', (x) => x !== '' && !isNaN(+x) && set('temperature', x), '58px'), el('span', 'small', tx('°C, while it has the electricity or the fuel of its card (without those properties, always)', '°C, mientras tenga la electricidad o el combustible de su tarjeta (sin esas propiedades, siempre)'))); chk(tx('write on it how full it is', 'escribir encima lo llena que está'), 'sg#count', g('counter') !== 'false', (on) => set('counter', on ? '' : 'false')); card.appendChild(r2);
    { const r = el('div', 'whrow'), now = g('startsEmpty') === 'true' ? 'empty' : g('locked') === 'true' ? 'shut' : g('lockable') === 'true' ? 'lock' : ''; r.append(el('span', 'small', tx('when it is built', 'al construirla')), PX.sel(STO.STARTS.map(q => [q.id, Builder.tx(q.t)]), now, 'sg#start', (x) => Builder.edit([['startsEmpty', x === 'empty'], ['lockable', x === 'lock' || x === 'shut'], ['locked', x === 'shut']].filter(([f, on]) => on || g(f)).map(([f, on]) => on ? { op: 'set', path: c.P + f, value: 'true' } : { op: 'remove', path: c.P + f })))); card.appendChild(r); }
    // where the things stand on its picture
    const pair = (f, d) => (g(f) || d).replace(/[()\s]/g, '').split(',').map(Number), a = pair('area', '(0.92, 0.8)'), s = pair('offset', '(0, 0)'), r3 = el('div', 'whrow'), n = (t0, val, key, fn) => r3.append(el('span', 'small', t0), AR.num(val, '', key, (x) => x !== '' && !isNaN(+x) && fn(+x), '54px')); if ((g('show') || 'Rows') !== 'Hidden') { n(tx('their place: wide', 'su sitio: ancho'), a[0], 'sg#aw', (x) => set('area', `(${x}, ${a[1]})`)); n(tx('deep', 'fondo'), a[1], 'sg#ad', (x) => set('area', `(${a[0]}, ${x})`)); n(tx('up', 'arriba'), s[1], 'sg#up', (x) => set('offset', `(${s[0]}, ${x})`)); card.appendChild(r3); }
    const F = (k) => { const f = ['building', `${k}StorageSettings`, 'filter'].reduce((x, q) => x && PX.child(x, q), PX.el()), l = (q) => PX.kids(f && PX.child(f, q)).map(x => x.textContent.trim()); return { cats: l('categories'), things: l('thingDefs') }; }, f = F('fixed'); card.appendChild(el('div', 'small', tx('What fits:', 'Qué cabe:'))); if (!f.cats.length && !f.things.length) PX.help(card, tx('Now: what the shelf of the game takes. Add a category to choose it yourself.', 'Ahora: lo que admite la estantería del juego. Añade una categoría para elegirlo tú.'));
    card.appendChild(STO.fitsBox(f, 'sg#fit', (n2) => Builder.edit(['fixed', 'default'].flatMap(k => { const w = F(k), ops = []; for (const [q, tag] of [['cats', 'categories'], ['things', 'thingDefs']]) { const base = `building/${k}StorageSettings/filter/${tag}`; [...w[q]].map((x, i) => [x, i]).reverse().forEach(([x, i]) => { if (!n2[q].includes(x)) ops.push({ op: 'remove', path: `${base}/li[${i}]` }); }); for (const x of n2[q]) if (!w[q].includes(x)) ops.push({ op: 'addItem', path: base, value: x }); } return ops; }))));
    PX.help(card, tx('In the rules of this building there are two moments more, "a pile is put in it" and "a pile is taken out of it", and in rules and colours two conditions: how full it is, and that it holds a thing.', 'En las reglas de este edificio hay dos momentos más, «guardan un montón en ella» y «sacan un montón de ella», y en las reglas y los colores dos condiciones: lo llena que está, y que contiene una cosa.'));
  },
};
window.BUILD_CAPS.push({ id: 'storage', g: 'comps', special: 'storage', comp: 'CompProperties_StudioStorage', t: ['It stores things (piles in a square, seen or hidden, cold)', 'Guarda cosas (montones por casilla, a la vista o escondidos, en frío)'], kinds: ['building'] });
