// INVENT A MOD WITH ME (plan 4, section 5): one theme goes through all the makers, and the things know each other. Each step shows
// a few cards and you choose; the one you take is written at once, so the next step can use it: the people, the animal they ride,
// their land, a drug from a plant of that land, their weapons and clothes, their faction, an illness, a ruin and a story that begins
// the day you meet them. Pip leads it. What was chosen is kept in Art\invent.json, so it can be left and taken up again.
'use strict';

const INV = {
  I: null, cards: [], sel: 0, view: 'theme', busy: '', msg: '', N: 6,
  file: () => S.project + '\\Art\\invent.json',
  // "a el pueblo" is not said in Spanish; goes through everything a card carries
  tidy: (v) => typeof v === 'string' ? v.replace(/(^|[^\wáéíóúñ])([Aa]|[Dd]e) el pueblo /g, '$1$2l pueblo ') : Array.isArray(v) ? v.map(INV.tidy) : v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, INV.tidy(x)])) : v,
  up: (s) => s ? s[0].toUpperCase() + s.slice(1) : '',
  i: () => PXL(),
  f: () => INV.I.f,
  // the people by name, inside a sentence: "the Kassoi" / "el pueblo Kassoi"
  folk: () => { const p = INV.f().people; return p ? [`the ${p.name}`, `el pueblo ${p.name}`] : ['the people of that land', 'la gente de esa tierra']; },
  li: (a, b) => a.map((x, i) => (x + ' ' + b[i]).trim()),

  // ------------------------------------------------------------------------------------------------ the steps
  // say = what Pip tells about it; pre(st) = what is already decided (locked); fix(res, st, k) = what ties card k to the rest;
  // before(res, st) / after(def, res, st) = what else must be written; tie(res) -> the sentence for the end
  STEPS: [
    { id: 'people', icon: '🧬', recipe: 'race', t: ['The people', 'El pueblo'],
      say: ['Everything begins with somebody. Which of these would you like to meet?', 'Todo empieza con alguien. ¿A quién de estos te gustaría conocer?'], why: ['In the game this is a **xenotype**: a list of genes that gives them their looks and what they are good and bad at. They also get their own language for names. (It needs Biotech.)', 'En el juego esto es un **xenotipo**: una lista de genes que les da su aspecto y en qué son buenos y malos. También tienen su propio idioma para los nombres. (Necesita Biotech.)'],
      pre: (st) => { st.opt.fresh = '1'; },
      // later they will be soldiers: nobody who cannot fight
      ok: (res) => { const j = JSON.stringify(res); return ![...RACE.by.values()].some(g => g.nofight && j.includes(`"${g.id}"`)); }, fix: (res) => { res.where = Object.assign({}, res.where, { faction: 'none', join: false, start: false }); },
      after: (def, res) => { INV.f().people = { def, name: RACE.up(res.name), tongue: res.tongue, tech: { Neolithic: 'T', Industrial: 'I', Spacer: 'S' }[res.where?.tech] || 'T' }; INV.register(); }, tie: () => [`The ${INV.f().people.name} are the heart of it.`, `El pueblo ${INV.f().people.name} es el corazón de todo.`] },
    { id: 'beast', icon: '🐎', recipe: 'creature', t: ['The animal they ride', 'El animal que montan'],
      say: ['They do not walk far: they ride. On what?', 'No andan mucho: montan. ¿En qué?'], why: ['An animal in RimWorld is two things: the **creature** (its body, food and picture) and its **kind** (how it appears in herds and raids). This one can also be ridden by your colonists.', 'Un animal en RimWorld son dos cosas: la **criatura** (su cuerpo, comida e imagen) y su **tipo** (cómo aparece en manadas y asaltos). Este también lo pueden montar tus colonos.'],
      pre: (st) => { st.opt.role = 'ride'; }, fix: (res) => { if (!res.gifts.some(g => g.id === 'ride')) res.gifts = [{ id: 'ride' }, ...res.gifts.filter(g => g.id !== 'pack')].slice(0, 4); const w = INV.folk(); INV.addText(res, [`${INV.up(w[0])} ride it.`, `${INV.up(w[1])} la monta.`]); },
      after: (def, res) => { INV.f().beast = { def, n: [res.name.en, res.name.es] }; }, tie: () => { const w = INV.folk(), b = INV.f().beast.n; return [`${INV.up(w[0])} ride a creature: the ${b[0]}.`, `${INV.up(w[1])} monta una criatura: ${b[1]}.`]; } },
    { id: 'land', icon: '🏞', recipe: 'biome', t: ['Their land', 'Su tierra'],
      say: ['Where do they come from? In each of these lands one rule of the world is not kept.', '¿De dónde vienen? En cada una de estas tierras hay una regla del mundo que no se cumple.'], why: ['A **biome** is a kind of place on the planet: its ground, sky, plants and animals. You can start a colony there. One of its plants gives something that we will need in the next step.', 'Un **bioma** es un tipo de lugar del planeta: su suelo, cielo, plantas y animales. Puedes empezar una colonia allí. Una de sus plantas da algo que nos hará falta en el paso siguiente.'],
      pre: (st) => { st.opt.beasts = '0'; st.opt.share = 'some'; }, before: (res, st) => INV.makeHarvest(res, st),
      after: (def, res) => { INV.f().land = { def, n: BIO.names(res) }; INV.register(); }, tie: () => { const f = INV.f(), w = INV.folk(); return INV.li([`${INV.up(w[0])} come from the ${f.land.n[0]}.`, `${INV.up(w[1])} viene de aquí: ${f.land.n[1]}.`], f.item ? [`There grows the ${f.item.plant[0]}, which gives ${f.item.n[0]}.`, `Allí crece ${f.item.plant[1]}, que da ${f.item.n[1]}.`] : ['', '']); } },
    { id: 'drug', icon: '🧪', recipe: 'body', t: ['What they take', 'Lo que toman'],
      say: ['They make something out of that plant. It helps them… and it asks for something back.', 'Hacen algo con esa planta. Les ayuda… y pide algo a cambio.'], why: ['A **drug** has a good part, a crash afterwards and, sometimes, a hook: an addiction. The recipe asks for what the plant of their land gives.', 'Una **droga** tiene una parte buena, un bajón después y, a veces, un enganche: una adicción. La receta pide lo que da la planta de su tierra.'],
      pre: (st) => { st.opt.what = 'drug'; const it = INV.f().item; if (it) { st.res.from = { id: it.def }; st.lock.from = true; } }, fix: (res) => { const it = INV.f().item, w = INV.folk(); if (it && res.from?.id === it.def) res.text = [`${INV.up(w[0])} make it from ${it.n[0]}.`, `${INV.up(w[1])} lo prepara con ${it.n[1]}.`]; },
      after: (def, res, st) => { INV.f().drug = { def, n: BOD.named(res, st) }; }, tie: () => { const f = INV.f(), w = INV.folk(); return f.item ? [`From ${f.item.n[0]} they make their ${f.drug.n[0]}.`, `Con ${f.item.n[1]} prepara esto: ${f.drug.n[1]}.`] : [`${INV.up(w[0])} take ${f.drug.n[0]}.`, `${INV.up(w[1])} toma esto: ${f.drug.n[1]}.`]; } },
    { id: 'guns', icon: '🔫', recipe: 'guns', t: ['Their weapons', 'Sus armas'],
      say: ['A family of weapons with one hand behind it. You will see them in their raids, and you will want them.', 'Una familia de armas hecha por la misma mano. Las verás en sus asaltos, y las querrás.'], why: ['Each weapon has another job (one stops a charge, one breaks walls…), and its numbers are measured against the ones of the game. A gun is really two things: the gun and its **bullet**.', 'Cada arma tiene un trabajo distinto (una frena una carga, otra rompe muros…), y sus números se miden con los del juego. Un arma son en realidad dos cosas: el arma y su **bala**.'],
      pre: (st) => { st.opt.count = '4'; const p = INV.f().people; if (p) { st.res.maker = { tongue: '@people', name: p.name }; st.lock.maker = true; } }, after: (def) => { INV.f().guns = { def, all: INV.fresh.filter(n => Overview.group(n) === 'Weapons').map(n => n.defName) }; }, tie: () => { const w = INV.folk(); return [`${INV.up(w[0])} make their own weapons.`, `${INV.up(w[1])} hace sus propias armas.`]; } },
    { id: 'clothes', icon: '🛡', recipe: 'set', t: ['Their clothes', 'Su ropa'],
      say: ['And how will you know them from far away? By this.', '¿Y cómo los reconocerás de lejos? Por esto.'], why: ['Head, body, legs and cloak with one look, and a bonus for who wears it all. **Armour** stops blows, **insulation** decides in which weather it can be worn.', 'Cabeza, cuerpo, piernas y capa con un solo aspecto, y un premio para quien lo lleva entero. La **armadura** frena golpes; el **aislamiento** decide con qué tiempo se puede llevar.'],
      fix: (res) => { const w = INV.folk(); INV.addText(res, [`The first ones were sewn by ${w[0]}.`, `Las primeras prendas las cosió ${w[1]}.`]); }, after: (def, res) => { INV.f().clothes = { def, n: SET.names(res).set }; }, tie: () => { const f = INV.f(), w = INV.folk(); return [`You know ${w[0]} by what they wear: ${f.clothes.n[0]}.`, `A ${w[1]} se le reconoce por su ropa: ${f.clothes.n[1]}.`]; } },
    { id: 'faction', icon: '🚩', recipe: 'faction', t: ['Their towns and soldiers', 'Sus pueblos y soldados'],
      say: ['Now they need a place on the world map. Friends or enemies? It changes everything that comes after.', 'Ahora necesitan un sitio en el mapa del mundo. ¿Amigos o enemigos? Cambia todo lo que viene después.'], why: ['A **faction** is a list of kinds of person with a price in points. When a raid has 500 points the game buys people with them. They carry the weapons and clothes you have just chosen, speak their language and some of them arrive riding.', 'Una **facción** es una lista de tipos de persona con un precio en puntos. Cuando un asalto tiene 500 puntos, el juego compra gente con ellos. Llevan las armas y la ropa que acabas de elegir, hablan su idioma y algunos llegan montados.'],
      pre: (st) => { const p = INV.f().people; st.opt.arms = st.opt.wear = true; if (!p) return; st.res.folk = { x: p.def, own: 1, part: 1 }; st.res.lang = { p: '@people', ex: [0, 1, 2].map(() => NameGen.word(p.tongue || NameGen.PRESETS.fantasy, Math.random) || p.name) }; st.res.tech = { id: INV.f().guns && p.tech === 'T' ? 'I' : p.tech };   // who makes guns is not a tribe any more
         for (const k of ['folk', 'lang', 'tech']) st.lock[k] = true; },
      fix: (res) => { const f = INV.f(), p = f.people; if (p) res.name = { word: { en: p.name, es: p.name }, who: res.name.who }; const l = [f.beast && [`They ride the ${f.beast.n[0]}.`, `Montan una criatura: ${f.beast.n[1]}.`], f.land && [`They come from the ${f.land.n[0]}.`, `Vienen de aquí: ${f.land.n[1]}.`]].filter(Boolean); for (const x of l) INV.addText(res, x); },
      after: async (def, res) => { const N = FAC.names(res), kinds = INV.fresh.filter(n => n.kind === 'PawnKindDef').map(n => n.defName); INV.f().faction = { def, n: [N.pl, N.plEs], kinds }; await INV.mountThem(def); }, tie: () => { const f = INV.f(), w = f.faction.n; return [`On the world map they are the ${w[0]}${f.beast ? `, and some arrive riding their animal, the ${f.beast.n[0]}` : ''}.`, `En el mapa del mundo se llaman así: ${w[1]}${f.beast ? `, y algunos llegan montados en su animal (${f.beast.n[1]})` : ''}.`]; } },
    { id: 'ill', icon: '🤒', recipe: 'body', t: ['An illness', 'Una enfermedad'],
      say: ['Something else travels with people. Each card says who brings it.', 'Con la gente viaja algo más. Cada carta dice quién la trae.'], why: ['An illness is a **condition** (HediffDef) with stages: each one takes something away. You win by resting until the body learns, or with its cure.', 'Una enfermedad es una **condición** (HediffDef) con etapas: cada una quita algo. Se gana descansando hasta que el cuerpo aprende, o con su cura.'],
      pre: (st, k) => { st.opt.what = 'ill'; if (INV.f().land) { st.res.comes = { id: '@land' }; st.lock.comes = true; } st.bring = INV.bringers()[k % INV.bringers().length]; },
      fix: (res, st) => { const it = INV.f().item; if (it && res.cure && ['potion', 'protect'].includes(res.cure.id)) res.cure.from = it.def; const b = INV.BRING[st.bring]; if (b) res.text = b.text(); }, note: (res, st) => INV.BRING[st.bring]?.t,
      after: async (def, res, st) => { INV.f().ill = { def, n: BOD.named(res, st), bring: st.bring }; await INV.carry(def, st.bring); }, tie: () => { const f = INV.f(), b = INV.BRING[f.ill.bring]; return INV.li([`There is an illness: ${f.ill.n[0]}.`, `Hay una enfermedad: ${f.ill.n[1]}.`], b ? b.text() : ['', '']); } },
    { id: 'ruin', icon: '🏚', recipe: 'ruin', t: ['A ruin that explains it', 'Una ruina que lo explica'],
      say: ['Before you, somebody else was here. They left pages. Who reads them understands the rest.', 'Antes de ti hubo alguien más. Dejó unas páginas. Quien las lee entiende lo demás.'], why: ['A place on the world map to visit with a caravan. The building falls down in another way each time, and the last page says where something is hidden: a thing of your own mod.', 'Un sitio del mapa del mundo al que ir en caravana. El edificio se cae de otra forma cada vez, y la última página dice dónde hay algo escondido: una cosa de tu propio mod.'],
      pre: (st, k) => { st.opt.where = 'world'; if (INV.f().ill && k % 2 === 0) { st.res.happened = { id: 'plague' }; st.lock.happened = true; } }, fix: (res, st, k) => INV.ruinTies(res, k),
      after: (def, res) => { INV.f().ruin = { def, n: RUIN.names(res) }; }, tie: () => { const f = INV.f(); return [`A ruin keeps the pages of who was there first: the ${f.ruin.n[0]}.`, `Una ruina guarda las páginas de quien estuvo primero: ${f.ruin.n[1]}.`]; } },
    { id: 'story', icon: '📜', recipe: 'quest', t: ['The day you meet them', 'El día que los conoces'],
      say: ['Last one. The first time they come to your colony, this begins.', 'La última. La primera vez que vengan a tu colonia, empieza esto.'], why: ['A **story** is a chain of nodes: somebody arrives, asks, waits, and what happens depends on you. You can see it drawn, and change it, in the tab [Stories].', 'Una **historia** es una cadena de nodos: alguien llega, pide, espera, y lo que pasa depende de ti. Puedes verla dibujada, y cambiarla, en la pestaña [Historias].'],
      pre: (st, k) => { const f = INV.f(); if (f.faction) { st.res.start = { id: 'Meet:' + f.faction.def }; st.lock.start = true; } if (f.drug && k % 3 === 0 && QST.items().some(x => x[0] === f.drug.def)) { st.res.want = { id: 'item', d: f.drug.def, n: 6 }; st.lock.want = true; } if (f.ill && k % 3 === 1 && QST.illList().some(x => x[0] === f.ill.def)) { st.res.want = { id: 'cure', d: f.ill.def }; st.lock.want = true; } },
      fix: (res, st, k) => { const f = INV.f(), own = f.faction && QST.folk.filter(n => f.faction.kinds.includes(n.defName) && !/Leader$/.test(n.defName)); if (own?.length) res.who = Object.assign({}, res.who, { kind: own[k % own.length].defName }); const things = [...(f.guns?.all || []), ...(f.clothes ? [] : [])].filter(d => QST.things.some(n => n.defName === d)); if (things.length && k % 2 === 0) res.pay = { id: things[k % things.length] }; },
      after: (def, res) => { INV.f().story = { def, n: QST.names(res) }; }, tie: () => { const f = INV.f(); return [`The first time you meet them a story begins: "${INV.up(f.story.n[0])}".`, `La primera vez que los conoces empieza una historia: «${INV.up(f.story.n[1])}».`]; } },
  ],
  step: (id) => INV.STEPS.find(s => s.id === id), cur: () => INV.STEPS[INV.I.at], rec: (s) => MAKER.recipes.find(r => r.id === s.recipe),
  addText(res, t) { if (!res.text) return; if (Array.isArray(res.text)) res.text = INV.li(res.text, t); else res.text = Object.assign({}, res.text, { en: `${res.text.en} ${t[0]}`.trim(), es: `${res.text.es} ${t[1]}`.trim() }); },

  // ------------------------------------------------------------------------------------------------ what ties them
  // things of this mod the makers do not know by themselves: the language of the people, what their plant gives, their land
  register() {
    delete NameGen.PRESETS['@people']; BOD.FROM = BOD.FROM.filter(x => !x.inv); BOD.COMES = BOD.COMES.filter(x => !x.inv); const f = INV.I?.f; if (!f) return;
    // not counted when somebody else rolls a language
    if (f.people?.tongue) Object.defineProperty(NameGen.PRESETS, '@people', { enumerable: false, configurable: true, writable: true, value: Object.assign({}, f.people.tongue, { name: [`the language of the ${f.people.name}`, `el idioma del pueblo ${f.people.name}`] }) });
    if (f.item) BOD.FROM.push({ inv: 1, id: f.item.def, t: f.item.n, n: 6, tags: ['plant'], v: 1.8, w: 0.0001 }); if (f.land) BOD.COMES.push({ inv: 1, id: '@land', t: [`in the ${f.land.n[0]}`, `aquí: ${f.land.n[1]}`], w: 0.0001, tags: [], b: [f.land.def] });
  },
  GIVES: [['dust', 'polvo', 'powder'], ['sap', 'savia', 'flask'], ['spores', 'esporas', 'mushG'], ['extract', 'extracto', 'flask']],
  /** The plant with fruit of the land gives something of its own. */
  async makeHarvest(res, st) {
    const p = res.plants.find(x => x.role === 'fruit'); if (!p) return; const P = await Builder.prefix(), g = INV.GIVES[(p.seed >>> 3) % INV.GIVES.length], short = [p.en.replace(/ (bush|tree|shrub|vine|plant)$/, ''), p.es.replace(/^(arbusto|árbol|mata|enredadera|planta) de /, '')], n = [`${short[0]} ${g[0]}`, `${g[1]} de ${short[1]}`], taken = new Set(Overview.nodes.map(x => x.defName)); let dn = `${P}_${Builder.camel(n[0])}`; for (let i = 2; taken.has(dn); i++) dn = `${P}_${Builder.camel(n[0])}${Builder.nth(i)}`;
    const a = { kit: 'gadget', art: g[2], seed: p.seed >>> 0, theme: st.theme }, pic = await SPR.save(KIT.get('gadget'), BOD.sprite(a), {}, `Things/${P}/Items/${dn.slice(P.length + 1)}`, { seed: a.seed, theme: a.theme, strange: 0.2 }), d = ['It grows only there, and it does not travel well. That is why it is worth something.', 'Solo crece allí y no viaja bien. Por eso vale algo.'];
    await Builder.addDefs('Items', [`  <ThingDef ParentName="ResourceBase">\n    <defName>${dn}</defName>\n    <label>${Builder.xmlEsc(n[0])}</label>\n    <description>${d[0]}</description>\n    <graphicData>\n      <texPath>${pic.tex}</texPath>\n      <graphicClass>${pic.cls}</graphicClass>\n    </graphicData>\n    <statBases>\n      <MarketValue>1.8</MarketValue>\n      <Mass>0.03</Mass>\n      <Flammability>1</Flammability>\n    </statBases>\n    <thingCategories>\n      <li>PlantMatter</li>\n    </thingCategories>\n  </ThingDef>`]);
    await SENT.setSpanish({ [dn + '.label']: n[1], [dn + '.description']: d[1] }); p.gives = dn; p.n = 7; INV.f().item = { def: dn, n, plant: [p.en, p.es] };
  },
  /** Some of their raiders arrive riding their animal. */
  async mountThem(fac) {
    const b = INV.f().beast; if (!b || !Overview.nodes.some(n => n.defName === b.def)) return; await Builder.select(b.def); const k = MOUNTS.idx(AR.el()); if (k < 0) return;
    await Builder.edit([{ op: 'set', path: `comps/li[${k}]/enemyChance`, value: '0.35' }, { op: 'addItem', path: `comps/li[${k}]/enemyFactions`, value: fac }]);
  },
  BRING: {
    land: { t: ['It lives in their land', 'Vive en su tierra'], text: () => [`It lives in the ${INV.f().land.n[0]}, and waits.`, `Vive en su tierra (${INV.f().land.n[1]}), y espera.`] },
    people: { t: ['They bring it themselves', 'La traen ellos'], text: () => { const w = INV.folk(); return [`Some of ${w[0]} carry it wherever they go.`, `Hay gente en ${w[1]} que la lleva a donde va.`]; } },
    enemies: { t: ['Their enemies bring it: the pirates', 'La traen sus enemigos: los piratas'], text: () => { const w = INV.folk(); return [`The pirates brought it to ${w[0]}. They still carry it.`, `Los piratas se la llevaron a ${w[1]}. Todavía la llevan.`]; } },
  },
  bringers: () => [INV.f().faction && 'enemies', INV.f().faction && 'people', INV.f().land && 'land'].filter(Boolean).concat(INV.f().faction || INV.f().land ? [] : ['none']),
  PIRATES: ['Drifter', 'Scavenger', 'Pirate', 'Thrasher'],
  async carry(ill, by) {
    if (by === 'people') { const l = (INV.f().faction?.kinds || []).filter(d => !/(Leader|Trader)$/.test(d)).slice(0, 3); for (const d of l) { const n = Overview.nodes.find(x => x.defName === d && x.kind === 'PawnKindDef'); if (n) await FormView.applyToFile(n.file, d, [{ op: 'set', path: 'startingHediffs/li[0]/def', value: ill }, { op: 'set', path: 'startingHediffs/li[0]/severity', value: '0.15' }, { op: 'set', path: 'startingHediffs/li[0]/chance', value: '0.12' }]); } }
    if (by === 'enemies') {
      const li = `<li>\n            <def>${ill}</def>\n            <severity>0.15</severity>\n            <chance>0.1</chance>\n          </li>`, op = (k) => `  <Operation Class="PatchOperationConditional">\n    <xpath>Defs/PawnKindDef[defName="${k}"]/startingHediffs</xpath>\n    <match Class="PatchOperationAdd">\n      <xpath>Defs/PawnKindDef[defName="${k}"]/startingHediffs</xpath>\n      <value>\n          ${li}\n      </value>\n    </match>\n    <nomatch Class="PatchOperationAdd">\n      <xpath>Defs/PawnKindDef[defName="${k}"]</xpath>\n      <value>\n        <startingHediffs>\n          ${li}\n        </startingHediffs>\n      </value>\n    </nomatch>\n  </Operation>`;
      await api.write(`${S.project}\\Patches\\Carriers_${ill}.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<!-- One in ten pirates of these kinds arrives with the illness. -->\n<Patch>\n${INV.PIRATES.map(op).join('\n')}\n</Patch>\n`);
    }
  },
  /** One more page, about the things of this mod, and something of theirs under the floor. */
  ruinTies(res, k) {
    const f = INV.f(), w = INV.folk(), sign = '\n\n- {dead1}', L = [
      f.ill && [`Today we gave it a name: ${f.ill.n[0]}. ${INV.up(w[0])} say that it was here before us, and that it will be here afterwards.`, `Hoy le pusimos nombre: ${f.ill.n[1]}. ${INV.up(w[1])} dice que estaba aquí antes que nosotros, y que estará después.`],
      f.beast && [`They came down the hill on their animals (${f.beast.n[0]}, they call them). They looked at the house for a long time. Nobody said a word, and nobody slept.`, `Bajaron la colina en sus animales (${f.beast.n[1]}, los llaman). Miraron la casa un buen rato. Nadie dijo nada, y nadie durmió.`],
      f.drug && [`I bought ${f.drug.n[0]} from ${w[0]}. Only to try it. I write this so that somebody knows that it was only to try it.`, `Le compré a ${w[1]} un poco de esto: ${f.drug.n[1]}. Solo para probar. Escribo esto para que alguien sepa que era solo para probar.`],
      f.land && [`I have seen the ${f.land.n[0]}. I have tried to tell it four times, and four times I have torn the page.`, `He visto su tierra: ${f.land.n[1]}. He intentado contarlo cuatro veces, y cuatro veces he roto la hoja.`]].filter(Boolean);
    if (L.length && res.pages?.length) { const x = L[k % L.length]; res.pages = [res.pages[0], { title: ['A loose page', 'Una hoja suelta'], text: x.map(s => s + sign) }, ...res.pages.slice(1)]; }
    const own = [...(f.guns?.all || []), f.drug?.def].filter(d => d && RUIN.mineThings().some(n => n.defName === d)); if (own.length && k % 3 !== 2) res.stash = { own: own[k % own.length], n: 1 };
  },

  // ------------------------------------------------------------------------------------------------ keeping it
  fresh: [],
  blank: () => ({ v: 1, theme: '', strange: 0.3, at: 0, started: false, done: {}, skip: [], f: {} }),
  async load() {
    INV.I = INV.blank(); if (!S.project) return; try { if (await api.exists(INV.file())) { const o = JSON.parse(await api.read(INV.file())); if (o?.v === 1) INV.I = Object.assign(INV.blank(), o); } } catch (e) { }
    // something was taken out of the mod since (Undo, or by hand): that step is open again
    for (const s of INV.STEPS) { const d = INV.I.done[s.id]; if (d && !Overview.nodes.some(n => n.defName === d.def)) { delete INV.I.done[s.id]; delete INV.I.f[s.id]; if (s.id === 'land') delete INV.I.f.item; } }
    INV.I.at = INV.next(0); INV.register();
  },
  next(from) { for (let i = from; i < INV.STEPS.length; i++) if (!INV.I.done[INV.STEPS[i].id] && !INV.I.skip.includes(INV.STEPS[i].id)) return i; return from > 0 ? INV.next(0) : INV.STEPS.length; },
  async save() { if (S.project) await api.write(INV.file(), JSON.stringify(INV.I, null, 1)); },

  // ------------------------------------------------------------------------------------------------ rolling and writing
  /** Card k of a step: a result of its maker with the theme, and with what is already decided. */
  roll(s, k) {
    const r = INV.rec(s), st = Object.assign(MAKER.blank(r), { theme: INV.I.theme, strange: Math.max(0, Math.min(1, INV.I.strange + (k % 3 - 1) * 0.12)) }); if (r.init) r.init(st);
    if (s.pre) s.pre(st, k); MAKER.roll(r, st); if (s.ok) for (let g = 0; g < 25 && !s.ok(st.res); g++) { st.seed = (Math.random() * 2 ** 31) | 0; MAKER.roll(r, st); } if (s.fix) { s.fix(st.res, st, k); st.res = INV.tidy(st.res); } return st;
  },
  async deal() {
    const s = INV.cur(); if (!s) { INV.cards = []; return; } const r = INV.rec(s); if (r.prepare) await r.prepare(); INV.cards = Array.from({ length: INV.N }, (_, k) => INV.roll(s, k)); INV.sel = 0;
  },
  async work(say, fn) { INV.busy = say; INV.draw(); try { return await fn(); } catch (e) { INV.msg = e.message; console.log('invent ' + e.stack); return null; } finally { INV.busy = ''; INV.draw(); } },
  /** Writes the result of the step; one Undo takes it all back. */
  async take(res, st) {
    const s = INV.cur(), r = INV.rec(s); if (!s || INV.busy) return null;
    return INV.work(PX.tx('Writing it into your mod…', 'Escribiéndolo en tu mod…'), async () => {
      const had = new Set(Overview.nodes.map(n => n.defName)), name = r.title(res, st), f0 = MAKER.copy(INV.I.f), label = t('sf.make', { name });
      const def = await Safety.step(label, async () => { if (s.before) await s.before(res, st); const d = await r.make(MAKER.copy(res), st); INV.fresh = Overview.nodes.filter(n => !had.has(n.defName)); await s.after(d, res, st); return d; });
      INV.I.done[s.id] = { def, title: name, all: INV.fresh.map(n => n.defName), tie: s.tie(res).map(INV.tidy), label, f0 }; INV.I.skip = INV.I.skip.filter(x => x !== s.id); INV.last = s.id;
      INV.I.at = INV.next(INV.I.at + 1); await INV.save(); INV.msg = PX.tx(`Made: ${name}.`, `Hecho: ${name}.`); if (INV.I.at >= INV.STEPS.length) INV.view = 'end'; else await INV.deal(); return def;
    });
  },
  // the maker itself, with this result: what is made there comes back here
  async edit() { const s = INV.cur(), c = INV.cards[INV.sel]; await MAKER.open(s.recipe, { state: c, take: (res, st) => INV.take(res, st) }); },
  async skip() { const s = INV.cur(); if (!s || INV.busy) return; if (!INV.I.skip.includes(s.id)) INV.I.skip.push(s.id); INV.I.at = INV.next(INV.I.at + 1); INV.msg = ''; if (INV.I.at >= INV.STEPS.length) { INV.view = 'end'; await INV.save(); INV.draw(); } else await INV.work(PX.tx('Rolling…', 'Tirando los dados…'), async () => { await INV.deal(); await INV.save(); }); },
  /** Takes back the last thing made here, if nothing else was done afterwards. */
  async back() {
    const id = INV.last, d = INV.I.done[id]; if (!d || INV.busy) return; if (Safety.st.undo !== d.label) { INV.msg = PX.tx('Something else was changed after that. Use ↶ in the Overview first.', 'Después de eso se cambió otra cosa. Usa antes ↶ en la Vista general.'); INV.draw(); return; }
    await INV.work(PX.tx('Taking it back…', 'Deshaciendo…'), async () => { await Safety.undo(); await Overview.refresh?.(); INV.I.f = d.f0; delete INV.I.done[id]; INV.last = null; INV.view = 'step'; INV.I.at = INV.STEPS.findIndex(s => s.id === id); INV.register(); await INV.deal(); await INV.save(); INV.msg = PX.tx('Taken back. Choose another one.', 'Deshecho. Elige otra.'); });
  },
  async go(id) { INV.I.skip = INV.I.skip.filter(x => x !== id); INV.I.at = INV.STEPS.findIndex(s => s.id === id); INV.view = 'step'; await INV.work(PX.tx('Rolling…', 'Tirando los dados…'), () => INV.deal()); },
  async begin(theme) { INV.I.theme = theme || INV.I.theme || INV.ideas(1)[0]; INV.I.started = true; INV.I.at = INV.next(0); INV.view = INV.I.at >= INV.STEPS.length ? 'end' : 'step'; if (INV.view === 'step') await INV.work(PX.tx('Rolling…', 'Tirando los dados…'), async () => { await INV.deal(); await INV.save(); }); else INV.draw(); },

  // ------------------------------------------------------------------------------------------------ the window
  // themes: two or three words that go together, or that do not go together at all
  ideas(n) { const ks = Object.keys(TAGS.T), out = [], any = (l) => l[Math.floor(Math.random() * l.length)]; for (let g = 0; out.length < n && g < 200; g++) { const a = any(ks), near = Object.keys(TAGS.NEAR[a] || {}), b = near.length ? any(near) : any(ks), c = any(ks), w = [...new Set([a, b, c])]; if (w.length === 3 && !out.some(o => o.startsWith(TAGS.name(a)))) out.push(w.map(TAGS.name).join(', ')); } return out; },
  async open() {
    INV.close(); const back = el('div', 'mkback'); back.id = 'inventWin'; back.tabIndex = -1; const box = el('div', 'mkwin invwin'); back.appendChild(box); document.body.appendChild(back); back.focus();
    back.onkeydown = (e) => { if (e.key === 'Escape' && !document.querySelector('.bmodal, #makerWin')) INV.close(); };
    INV.msg = ''; INV.busy = ''; INV.themes = INV.ideas(6); await SENT.load(); await INV.load(); INV.last = null; INV.view = !INV.I.started ? 'theme' : INV.I.at >= INV.STEPS.length ? 'end' : 'step'; if (INV.view === 'step') await INV.work(PX.tx('Rolling…', 'Tirando los dados…'), () => INV.deal()); else INV.draw(); return back;
  },
  close() { document.getElementById('inventWin')?.remove(); },
  btn(label, key, fn, cls, tip) { const b = el('button', cls || '', label); b.dataset.key = 'inv#' + key; b.onclick = fn; if (tip) b.title = tip; b.disabled = !!INV.busy; return b; },
  pip(t, why, face) { const d = el('div', 'invpip'), s = el('div'); s.appendChild(Object.assign(el('div', 'pipsay'), { innerHTML: PIP.rich(Builder.tx(t)) })); if (why) s.appendChild(Object.assign(el('div', 'small dim'), { innerHTML: PIP.rich(Builder.tx(why)) })); d.append(el('span', 'pipface', face || '◕‿◕'), s); return d; },
  draw() {
    const box = document.querySelector('#inventWin .mkwin'); if (!box) return; const tx = PX.tx, I = INV.I, old = box.querySelector('.invmain')?.scrollTop || 0; box.innerHTML = ''; box.dataset.view = INV.view; box.dataset.step = INV.cur()?.id || ''; box.dataset.busy = INV.busy ? '1' : '';
    const h = el('div', 'mkhead'); h.append(el('b', '', '✨ ' + tx('Invent a mod with me', 'Inventa un mod conmigo')), el('span', 'small dim', I.started && I.theme ? '  ' + I.theme : ''), el('span', 'spacer')); if (S.project && I.started && INV.view !== 'theme') h.appendChild(INV.btn(tx('another theme', 'otro tema'), 'retheme', () => { INV.view = 'theme'; INV.draw(); }, 'mini')); h.appendChild(INV.btn('✕', 'close', () => INV.close(), 'mini', tx('close it: what you made stays, and you can go on another day', 'cerrar: lo que hiciste se queda, y puedes seguir otro día'))); box.appendChild(h);
    const row = el('div', 'invrow'), side = el('div', 'invside'), main = el('div', 'invmain'); row.append(side, main); box.appendChild(row);
    INV.STEPS.forEach((s, k) => { const d = I.done[s.id], b = INV.btn('', 'step#' + s.id, () => d ? (INV.close(), WS.show('overview'), Builder.select(d.def)) : INV.go(s.id), 'invstep' + (d ? ' done' : I.skip.includes(s.id) ? ' skip' : k === I.at && INV.view === 'step' ? ' now' : '')); b.append(el('span', '', `${d ? '✔' : s.icon} ${Builder.tx(s.t)}`)); if (d) { b.appendChild(el('div', 'small dim', d.title)); b.title = tx('see it on its card', 'verlo en su tarjeta'); } b.disabled = b.disabled || !S.project || (!I.started && !d); side.appendChild(b); });
    INV['draw_' + INV.view](main, box); if (INV.busy) main.appendChild(el('div', 'invbusy', INV.busy)); main.scrollTop = old;
  },
  draw_theme(m) {
    const tx = PX.tx, I = INV.I; let name, who;
    m.appendChild(INV.pip(['Let us invent a whole mod, you and me. I roll the dice, you choose. In ten choices there will be a people with their land, their animal, their weapons, an illness, a ruin and a story, and they will all know each other.', 'Vamos a inventar un mod entero, tú y yo. Yo tiro los dados y tú eliges. En diez elecciones habrá un pueblo con su tierra, su animal, sus armas, una enfermedad, una ruina y una historia, y todo se conocerá entre sí.'], ['Everything stays a normal part of your mod: later you can change every number, picture and word.', 'Todo queda como una parte normal de tu mod: después puedes cambiar cada número, imagen y palabra.']));
    if (!S.project) { m.appendChild(el('div', 'stsub', tx('First, a name for the mod', 'Primero, un nombre para el mod'))); const r = el('div', 'whrow'); name = PX.txt('', tx('My Strange People', 'Mi Pueblo Extraño'), 'inv#name', () => { }, '220px'); who = PX.txt($('hAuthor').value, tx('your name', 'tu nombre'), 'inv#author', () => { }, '150px'); r.append(name, el('span', 'small', tx('by', 'de')), who); m.appendChild(r); }
    const start = async (theme) => { if (INV.busy) return; if (!S.project) { if (!name.value.trim()) { INV.msg = tx('Give your mod a name first.', 'Primero ponle un nombre a tu mod.'); m.querySelector('.invmsg').textContent = INV.msg; name.focus(); return; } $('hName').value = name.value.trim(); $('hAuthor').value = who.value.trim() || tx('me', 'yo'); for (const k of ['hName', 'hAuthor']) $(k).dispatchEvent(new Event('input')); const s0 = INV.I.strange; const made = await Home.create(window.TEMPLATES.find(x => x.id === 'blank')); if (!made) { m.querySelector('.invmsg').textContent = $('hMsg').textContent; return; } WS.show('overview'); await INV.load(); INV.I.strange = s0; } await INV.begin(theme); };
    m.appendChild(el('div', 'stsub', tx('What is it about?', '¿De qué va?'))); const g = el('div', 'invthemes'); INV.themes.forEach((w, k) => { const b = INV.btn('', 'theme#' + k, () => start(w), 'mkcard'); b.append(el('div', 'invicons', [...TAGS.theme(w)].filter(([, v]) => v >= 1).slice(0, 3).map(([k2]) => TAGS.icon(k2)).join(' ')), el('div', '', w)); g.appendChild(b); }); m.appendChild(g);
    const r = el('div', 'whrow'), own = PX.txt(I.theme, tx('or your own: fungus, sleep, old machines', 'o el tuyo: hongos, sueño, máquinas viejas'), 'inv#own', () => { }, '320px'); r.append(INV.btn('🎲 ' + tx('others', 'otros'), 'themes', () => { INV.themes = INV.ideas(6); INV.draw(); }, 'mini'), own, INV.btn(tx('Go', 'Vamos'), 'go', () => start(own.value.trim()), 'primary')); m.appendChild(r);
    const q = el('div', 'whrow'), sl = el('input'), word = el('span', 'small dim', MAKER.strangeWord(I.strange)); sl.type = 'range'; sl.min = '0'; sl.max = '1'; sl.step = '0.05'; sl.value = I.strange; sl.dataset.key = 'inv#strange'; sl.oninput = () => { INV.I.strange = +sl.value; word.textContent = MAKER.strangeWord(+sl.value); }; q.append(el('span', 'small', tx('Strangeness', 'Rareza')), sl, word); m.append(q, el('div', 'invmsg bad', INV.msg));
  },
  draw_step(m, box) {
    const s = INV.cur(), r = INV.rec(s), tx = PX.tx; m.appendChild(INV.pip(s.say, s.why)); const g = el('div', 'mkgrid invcards');
    INV.cards.forEach((c, k) => { const d = el('div', 'mkcard' + (k === INV.sel ? ' sel' : '')); d.dataset.key = 'inv#card#' + k; try { d.appendChild(r.card(c.res, c)); } catch (e) { d.appendChild(el('div', 'bad', e.message)); } const n = s.note?.(c.res, c); if (n) d.appendChild(el('div', 'small invnote', Builder.tx(n))); d.onclick = () => { INV.sel = k; for (const x of g.children) x.classList.toggle('sel', x === d); const b = box.querySelector('[data-key="inv#take"]'); if (b) b.textContent = INV.takeText(); }; d.ondblclick = () => INV.take(c.res, c); g.appendChild(d); }); m.appendChild(g);
    const bar = el('div', 'mkbar'); bar.append(INV.btn('🎲 ' + tx('Six others', 'Otras seis'), 'more', () => INV.work(tx('Rolling…', 'Tirando los dados…'), () => INV.deal())), INV.btn('✎ ' + tx('Change it first', 'Cambiarla antes'), 'edit', () => INV.edit(), '', tx('opens its maker: every line can be rolled again or written by hand', 'abre su creador: cada línea se puede volver a tirar o escribir a mano')), INV.btn(tx('Leave this out', 'Dejar esto fuera'), 'skip', () => INV.skip(), 'mini'));
    if (INV.last) bar.appendChild(INV.btn('↶ ' + tx('take back the last one', 'deshacer lo último'), 'back', () => INV.back(), 'mini')); bar.append(el('span', 'spacer'), el('span', 'small dim invmsg', INV.msg || ''), INV.btn(INV.takeText(), 'take', () => { const c = INV.cards[INV.sel]; if (c) INV.take(c.res, c); }, 'primary mkmake')); box.appendChild(bar);
  },
  takeText() { const c = INV.cards[INV.sel], s = INV.cur(); if (!c || !s) return '…'; let n = ''; try { n = INV.rec(s).title(c.res, c); } catch (e) { } return '✔ ' + PX.tx('This one', 'Esta') + (n ? ': ' + n : ''); },
  /** The mod told in a few sentences: how its things belong together. */
  tale(i) { return INV.STEPS.map(s => INV.I.done[s.id]?.tie?.[i]).filter(Boolean).join(' '); },
  draw_end(m) {
    const tx = PX.tx, I = INV.I, all = INV.STEPS.filter(s => I.done[s.id]), n = all.reduce((a, s) => a + I.done[s.id].all.length, 0);
    m.appendChild(INV.pip(all.length ? [`We did it! ${n} things that know each other.`, `¡Lo hicimos! ${n} cosas que se conocen entre sí.`] : ['Nothing was made this time. Shall we try another theme?', 'Esta vez no hicimos nada. ¿Probamos otro tema?'], all.length ? ['Now the best part: change what you do not like, and try it in the game.', 'Ahora lo mejor: cambia lo que no te guste, y pruébalo en el juego.'] : null, '◕▿◕')); if (!all.length) { m.appendChild(INV.btn(tx('Another theme', 'Otro tema'), 'again', () => { INV.I.skip = []; INV.view = 'theme'; INV.draw(); }, 'primary')); return; }
    const tale = el('div', 'invtale'); tale.dataset.key = 'inv#tale'; for (const s of all) tale.appendChild(el('div', '', `${s.icon} ${I.done[s.id].tie[INV.i()]}`)); m.appendChild(tale);
    const r = el('div', 'whrow'); r.append(INV.btn('▶ ' + tx('Try them in the game', 'Probarlo todo en el juego'), 'try', () => INV.tryAll(), 'primary', tx('RimWorld opens by itself, tries each thing and tells what happened (some minutes)', 'RimWorld se abre solo, prueba cada cosa y cuenta lo que pasó (unos minutos)')), INV.btn('📝 ' + tx('Use this as the mod\'s description', 'Usar esto como descripción del mod'), 'about', () => INV.about()), INV.btn('◕‿◕ ' + tx('Pip, teach me to change them', 'Pip, enséñame a cambiarlas'), 'teach', () => { INV.close(); PIP.start('alive'); }), INV.btn(tx('See them all', 'Verlas todas'), 'see', () => { INV.close(); WS.show('overview'); })); m.appendChild(r);
    if (INV.last) m.appendChild(INV.btn('↶ ' + tx('take back the last one', 'deshacer lo último'), 'back', () => INV.back(), 'mini')); const left = INV.STEPS.filter(s => !I.done[s.id]); if (left.length) m.appendChild(el('div', 'small dim', tx('What you left out can still be made: click it on the left.', 'Lo que dejaste fuera todavía se puede hacer: haz clic a la izquierda.'))); m.appendChild(el('div', 'small invmsg', INV.msg)); const out = el('div'); out.id = 'invOut'; if (INV.told) out.appendChild(INV.told); m.appendChild(out);
  },
  async about() {
    const f = S.project + '\\About\\About.xml', s = await api.read(f), text = INV.tale(INV.i()); await Safety.step(PX.tx('Description of the mod', 'Descripción del mod'), () => api.write(f, /<description>/.test(s) ? s.replace(/<description>[\s\S]*?<\/description>/, () => `<description>${Builder.xmlEsc(text)}</description>`) : s.replace('</ModMetaData>', () => `  <description>${Builder.xmlEsc(text)}</description>\n</ModMetaData>`))); INV.msg = PX.tx('Written in About.xml.', 'Escrito en About.xml.'); INV.draw();
  },
  /** What the game can try by itself: one of each step. */
  async trials() {
    const out = []; for (const s of INV.STEPS) for (const d of INV.I.done[s.id]?.all || []) { const n = Overview.nodes.find(x => x.defName === d); if (!n) continue; const doc = new DOMParser().parseFromString(await api.read(n.file), 'text/xml'), e = [...doc.documentElement.children].find(x => [...x.children].some(c => c.tagName === 'defName' && c.textContent.trim() === d)), q = GameTest.tryOf(n, e); if (!q || /^HediffDef:/.test(q) || (s.id === 'faction' && !/^FactionDef:/.test(q)) || (s.id === 'people') || (s.id === 'clothes' && !/^StudioSetDef:/.test(q)) || (s.id === 'ruin' && !/^Ruin:/.test(q)) || (s.id === 'story' && !/^StoryDef:/.test(q))) continue; out.push(q); if (s.id === 'guns' && out.filter(x => /^ThingDef:/.test(x)).length >= 2) break; } return [...new Set(out)];
  },
  async tryAll() {
    const l = await INV.trials(); if (!l.length) return null; INV.msg = PX.tx(`The game is trying ${l.length} things. You can go on working.`, `El juego está probando ${l.length} cosas. Puedes seguir trabajando.`); INV.told = null; INV.draw(); const a = await GameTest.run(INV.I.done[INV.STEPS.find(s => INV.I.done[s.id]).id].def, { trial: l.join(',') });
    INV.msg = a?.failed ? PX.tx('It did not work: ', 'No funcionó: ') + a.failed : PX.tx('What happened in the game:', 'Lo que pasó en el juego:'); INV.told = a && !a.failed && a.trials ? GameTest.told(a) : null; if (document.getElementById('inventWin')) INV.draw(); return a;
  },
};
