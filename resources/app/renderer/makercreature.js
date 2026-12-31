// THE CREATURE MAKER (plan 4, K3): an animal with its body and picture (the animal skeleton of the sprite kit), size, food,
// temper, what it is good for, a weak side, where it lives, its voice and its text. Everything answers to the body: what has
// horns gores, what has paws scratches, what has a beak pecks. Its strength is compared with the animals of the game.
//   res = { name, art, size, life, temper, gifts, weak, home, voice, text }   numbers are worked out by CRE.num (never stored)
'use strict';

const CRE = {
  game: null,
  // ------------------------------------------------------------------------------------------------ what there is to pick from
  SIZES: [
    { id: 'tiny', t: ['tiny', 'diminuta'], v: 0.2, w: 1, tags: ['small', 'fast', 'insect'] }, { id: 'small', t: ['small', 'pequeña'], v: 0.45, w: 1.5, tags: ['small', 'fast', 'bird'] },
    { id: 'medium', t: ['the size of a dog or a deer', 'del tamaño de un perro o un ciervo'], s: ['medium', 'mediana'], v: 0.95, w: 2, tags: ['beast', 'fierce'] }, { id: 'big', t: ['big', 'grande'], v: 2.1, w: 1.6, tags: ['strong', 'beast', 'cold'] },
    { id: 'huge', t: ['huge', 'enorme'], v: 3.6, w: 0.8, tags: ['strong', 'stone'] }, { id: 'giant', t: ['gigantic', 'gigantesca'], v: 5.5, w: 0.5, odd: 0.45, tags: ['strong', 'scary', 'space'] },
  ],
  LIFE: [
    { id: 'graze', t: ['grazes', 'pasta'], food: 'VegetarianRoughAnimal', herd: 1, w: 2.4, tags: ['plant', 'calm', 'food', 'sun'] }, { id: 'wood', t: ['eats trees', 'come árboles'], food: 'VegetarianRoughAnimal, DendrovoreAnimal', w: 0.7, tags: ['wood', 'plant', 'fungus'] },
    { id: 'omni', t: ['eats anything', 'come de todo'], food: 'OmnivoreRoughAnimal', w: 1.4, tags: ['rusty', 'smart', 'poison'] }, { id: 'hunt', t: ['hunts', 'caza'], food: 'CarnivoreAnimal', hunter: 1, w: 1.8, tags: ['fierce', 'blood', 'dark', 'reptile'] },
    { id: 'pack', t: ['hunts in packs', 'caza en manada'], food: 'CarnivoreAnimal', hunter: 1, herd: 1, w: 1, tags: ['fierce', 'beast', 'cold', 'smart'] }, { id: 'fuel', t: ['nothing: it is a machine', 'nada: es una máquina'], food: 'None', mech: 1, w: 6, tags: ['machine', 'space', 'smart'] }, { id: 'eggs', t: ['steals eggs and hunts small things', 'roba huevos y caza cosas pequeñas'], food: 'CarnivoreAnimal, OvivoreAnimal', hunter: 1, small: 1, w: 0.7, tags: ['reptile', 'small', 'bird'] },
  ],
  TEMPER: [
    { id: 'tame', t: ['gentle, easy to tame', 'mansa, fácil de domar'], wild: 0.08, mad: 0.01, train: 'Intermediate', w: 1.2, tags: ['calm', 'social', 'food'] }, { id: 'shy', t: ['shy: runs away', 'tímida: huye'], wild: 0.5, mad: 0, train: 'None', w: 1.2, tags: ['small', 'fast', 'plant'] },
    { id: 'proud', t: ['proud: fights back', 'orgullosa: se defiende'], wild: 0.7, mad: 0.35, train: 'Intermediate', w: 1.3, tags: ['strong', 'royal', 'beast'] }, { id: 'clever', t: ['clever: learns everything', 'lista: lo aprende todo'], wild: 0.55, mad: 0.1, train: 'Advanced', w: 0.9, tags: ['smart', 'mind', 'social'] },
    { id: 'fierce', t: ['fierce: hates people', 'fiera: odia a la gente'], wild: 0.88, mad: 0.8, train: 'Advanced', w: 1, tags: ['fierce', 'scary', 'blood', 'fire'] }, { id: 'ghost', t: ['almost impossible to tame', 'casi imposible de domar'], wild: 0.975, mad: 0.5, train: 'Advanced', w: 0.4, odd: 0.4, tags: ['space', 'holy', 'alien', 'mind'] },
  ],
  // use = which kinds of animal it makes; v = how good it is (points); say = the sentence of the description
  GIFTS: [
    { id: 'milk', t: ['gives milk', 'da leche'], use: ['farm'], v: 1.2, w: 1.3, tags: ['food', 'calm', 'life'], say: ['Farmers keep it for its milk.', 'Los granjeros la crían por su leche.'], comps: (o) => `<li Class="CompProperties_Milkable">\n        <milkDef>Milk</milkDef>\n        <milkIntervalDays>1</milkIntervalDays>\n        <milkAmount>${CRE.cl(Math.round(7 * o.size ** 0.7), 2, 24)}</milkAmount>\n      </li>` },
    { id: 'wool', t: ['gives wool', 'da lana'], use: ['farm'], v: 1.4, w: 1.2, tags: ['cold', 'beast', 'calm'], say: ['Its wool keeps whole villages warm.', 'Su lana abriga a pueblos enteros.'], comps: (o) => `<li Class="CompProperties_Shearable">\n        <woolDef>${o.cold ? 'WoolMuffalo' : 'WoolSheep'}</woolDef>\n        <shearIntervalDays>${o.size > 1.5 ? 15 : 10}</shearIntervalDays>\n        <woolAmount>${CRE.cl(Math.round(38 * o.size ** 0.8), 12, 160)}</woolAmount>\n      </li>` },
    { id: 'egg', t: ['lays eggs', 'pone huevos'], use: ['farm'], v: 1, w: 1.2, tags: ['bird', 'reptile', 'insect', 'food'], say: ['Its eggs feed the family that keeps it.', 'Sus huevos alimentan a la familia que la cuida.'] },
    { id: 'makes', t: ['leaves something of value now and then', 'deja algo de valor de vez en cuando'], use: ['farm'], v: 1.6, w: 0.9, odd: 0.2, tags: ['stone', 'machine', 'rusty', 'alien', 'fungus'], what: [['Chemfuel', 'chemfuel', 'quimiocombustible', ['fire', 'machine']], ['Steel', 'steel', 'acero', ['machine', 'rusty', 'stone']], ['MedicineHerbal', 'herbal medicine', 'medicina de hierbas', ['heal', 'plant', 'fungus']], ['Silver', 'silver', 'plata', ['royal', 'smart']], ['WoodLog', 'wood', 'madera', ['wood', 'plant']], ['Jade', 'jade', 'jade', ['stone', 'holy']], ['Cloth', 'cloth', 'tela', ['insect', 'social']]], say: ['Nobody knows how it makes {what}, but it does.', 'Nadie sabe cómo hace {what}, pero lo hace.'],
      comps: (o, g) => { const n = { Chemfuel: 14, Steel: 12, MedicineHerbal: 2, Silver: 12, WoodLog: 22, Jade: 4, Cloth: 14 }[g.what] || 5; return `<li Class="CompProperties_Spawner">\n        <thingToSpawn>${g.what}</thingToSpawn>\n        <spawnCount>${CRE.cl(Math.round(n * o.size ** 0.6), 1, 75)}</spawnCount>\n        <spawnIntervalRange>150000~210000</spawnIntervalRange>\n        <spawnMaxAdjacent>1</spawnMaxAdjacent>\n        <spawnForbidden>false</spawnForbidden>\n      </li>`; } },
    { id: 'pack', t: ['carries loads in caravans', 'lleva carga en caravanas'], use: ['ride'], v: 1, w: 1, min: 1, tags: ['strong', 'sun', 'beast'], say: ['Caravans are judged by how many of these they have.', 'Una caravana vale por cuántas de estas tiene.'], race: '<packAnimal>true</packAnimal>' },
    { id: 'ride', t: ['can be ridden', 'se puede montar'], use: ['ride'], v: 1.6, w: 1, min: 0.9, tags: ['fast', 'royal', 'strong'], say: ['Whoever learns to ride it does not want to walk again.', 'Quien aprende a montarla no quiere volver a andar.'], race: '<packAnimal>true</packAnimal>', after: async () => { await MOUNTS.addCard(); } },
    { id: 'venom', t: ['its bite is poisonous', 'su mordisco es venenoso'], use: ['fight'], v: 1.4, w: 1.2, tags: ['poison', 'reptile', 'insect', 'fungus'], say: ['One bite is enough; the rest is waiting.', 'Un mordisco basta; lo demás es esperar.'] },
    { id: 'stun', t: ['its blows stun', 'sus golpes aturden'], use: ['fight'], v: 1.4, w: 0.9, tags: ['strong', 'machine', 'mind', 'water'], say: ['Hunters wake up without knowing what hit them.', 'Los cazadores despiertan sin saber qué los golpeó.'], extra: ['Stun', 9, 0.35] },
    { id: 'hot', t: ['its bite burns', 'su mordisco quema'], use: ['fight'], v: 1.4, w: 0.9, odd: 0.15, tags: ['fire', 'sun', 'scary'], say: ['The grass is black where it has fought.', 'La hierba queda negra donde ha peleado.'], extra: ['Burn', 5, 1] },
    { id: 'spit', t: ['spits from afar', 'escupe de lejos'], use: ['fight'], v: 2.2, w: 1, odd: 0.25, tags: ['fire', 'poison', 'reptile', 'insect', 'alien'], what: [['fire', 'fire', 'fuego', ['fire']], ['acid', 'acid', 'ácido', ['poison', 'insect', 'alien']], ['spines', 'spines', 'púas', ['plant', 'bone', 'beast']], ['lightning', 'lightning', 'relámpagos', ['mind', 'machine', 'space']]], say: ['It spits {what} at whatever scares it.', 'Escupe {what} a lo que la asusta.'], after: async (g) => { const k = CreatureAI.kinds()[0]; if (k) await CreatureAI.newShot(Builder.desc, k, CreatureAI.SHOTS.find(s => s.id === g.what)); } },
    { id: 'boom', t: ['explodes when it dies', 'explota al morir'], use: ['fight'], v: 0.4, w: 0.7, odd: 0.1, tags: ['fire', 'poison', 'scary'], say: ['It is not hunted: nobody wants to be near it at the end.', 'Nadie la caza: nadie quiere estar cerca de ella al final.'], race: (o) => `<deathAction>\n        <workerClass>DeathActionWorker_${o.size > 1.2 ? 'Big' : 'Small'}Explosion</workerClass>\n      </deathAction>` },
    { id: 'hide', t: ['has a hide like armour', 'tiene una piel como una armadura'], use: ['fight', 'ride'], v: 1.6, w: 1, tags: ['stone', 'strong', 'bone', 'machine'], say: ['Arrows break on it.', 'Las flechas se rompen contra ella.'], stats: { ArmorRating_Sharp: 0.35, ArmorRating_Blunt: 0.25 } },
    { id: 'mend', t: ['its wounds close quickly', 'sus heridas se cierran deprisa'], use: ['fight', 'pet'], v: 1.2, w: 0.8, tags: ['heal', 'plant', 'life', 'water'], say: ['By the next morning there is no wound.', 'A la mañana siguiente ya no hay herida.'], stats: { InjuryHealingFactor: 3 } },
    { id: 'quick', t: ['very fast', 'muy rápida'], use: ['ride', 'fight'], v: 1.1, w: 1, tags: ['fast', 'bird', 'sun'], say: ['You see where it was, never where it is.', 'Ves dónde estaba, nunca dónde está.'], speed: 1.5 },
    { id: 'light', t: ['glows', 'brilla'], use: ['pet'], v: 0.6, w: 0.8, odd: 0.1, tags: ['fungus', 'holy', 'dark', 'space', 'fire'], say: ['At night it is a lamp that walks.', 'De noche es una lámpara que anda.'], comps: (o, g, res) => { const c = SH.rgb(res.art.colour?.c?.accent || '#ffd890'); return `<li Class="CompProperties_Glower">\n        <glowRadius>5</glowRadius>\n        <glowColor>(${c.map(Math.round).join(', ')}, 0)</glowColor>\n      </li>`; } },
    { id: 'warm', t: ['warms the room', 'calienta la habitación'], use: ['pet', 'farm'], v: 0.8, w: 0.7, odd: 0.1, tags: ['fire', 'sun', 'cold'], say: ['In winter everybody wants to sleep next to it.', 'En invierno todos quieren dormir a su lado.'], comps: (o) => `<li Class="CompProperties_HeatPusher">\n        <heatPerSecond>${CRE.cl(Math.round(9 * o.size ** 0.6), 4, 24)}</heatPerSecond>\n        <heatPushMaxTemperature>24</heatPushMaxTemperature>\n      </li>` },
    { id: 'cool', t: ['cools the room', 'enfría la habitación'], use: ['pet', 'farm'], v: 0.8, w: 0.6, odd: 0.15, tags: ['cold', 'water'], say: ['Cooks keep one next to the meat.', 'Los cocineros tienen una junto a la carne.'], comps: (o) => `<li Class="CompProperties_HeatPusher">\n        <heatPerSecond>-${CRE.cl(Math.round(9 * o.size ** 0.6), 4, 24)}</heatPerSecond>\n        <heatPushMinTemperature>4</heatPushMinTemperature>\n      </li>` },
    { id: 'love', t: ['looks for people to be petted', 'busca a la gente para que la acaricien'], use: ['pet'], v: 0.7, w: 1.1, max: 1.5, tags: ['social', 'calm', 'small', 'life'], say: ['It sits on your feet and there is nothing to discuss.', 'Se sienta en tus pies y no hay nada que discutir.'], race: '<nuzzleMtbHours>12</nuzzleMtbHours>\n      <petness>1</petness>' },
    { id: 'walls', t: ['walks through walls', 'atraviesa las paredes'], use: ['fight', 'pet'], v: 1.8, w: 0.6, odd: 0.55, tags: ['mind', 'space', 'dark', 'alien', 'holy'], say: ['Doors mean nothing to it.', 'Las puertas no significan nada para ella.'], after: async () => { await PHASE.add(); } },
  ],
  WEAK: [
    { id: 'slow', t: ['slow', 'lenta'], v: 1, tags: ['fast'], speed: -1.3 }, { id: 'hungry', t: ['eats a lot', 'come muchísimo'], v: 0.8, tags: ['food'], hunger: 1.8 }, { id: 'frail', t: ['frail', 'frágil'], v: 1.1, tags: ['small'], health: 0.65 },
    { id: 'coldBad', t: ['suffers in the cold', 'sufre con el frío'], v: 0.6, tags: ['cold'], tmin: 14 }, { id: 'heatBad', t: ['suffers in the heat', 'sufre con el calor'], v: 0.6, tags: ['fire', 'sun'], tmax: -12 }, { id: 'dirty', t: ['very dirty', 'muy sucia'], v: 0.5, tags: ['rusty'], stats: { FilthRate: 24 } },
    { id: 'few', t: ['has few young, slowly', 'tiene pocas crías, despacio'], v: 0.7, tags: ['life'], gest: 2.6 }, { id: 'short', t: ['lives only a few years', 'vive pocos años'], v: 0.5, tags: ['sleep'], years: 0.35 }, { id: 'burns', t: ['burns easily', 'arde con facilidad'], v: 0.7, tags: ['fire'], stats: { Flammability: 1.6 } }, { id: 'sick', t: ['toxins hurt it more', 'los tóxicos le hacen más daño'], v: 0.4, tags: ['poison', 'heal'], stats: { ToxicResistance: 0 } },
  ],
  HOME: [
    { id: 'TemperateForest', t: ['temperate forest', 'bosque templado'], place: ['the green forests', 'los bosques verdes'], tags: ['plant', 'beast', 'calm'], temp: [-22, 40] }, { id: 'BorealForest', t: ['boreal forest', 'bosque boreal'], place: ['the northern forests', 'los bosques del norte'], tags: ['cold', 'plant', 'beast', 'wood'], temp: [-45, 34] }, { id: 'Tundra', t: ['tundra', 'tundra'], place: ['the tundra', 'la tundra'], tags: ['cold', 'stone'], temp: [-58, 28] },
    { id: 'IceSheet', t: ['ice sheet', 'capa de hielo'], place: ['the ice', 'el hielo'], tags: ['cold', 'space'], w: 0.3, temp: [-90, 22] }, { id: 'TemperateSwamp', t: ['temperate swamp', 'pantano templado'], place: ['the swamps', 'los pantanos'], tags: ['water', 'poison', 'fungus'], temp: [-22, 42] }, { id: 'ColdBog', t: ['cold bog', 'ciénaga fría'], place: ['the cold bogs', 'las ciénagas frías'], tags: ['water', 'cold', 'fungus', 'dark'], temp: [-45, 32] },
    { id: 'TropicalRainforest', t: ['rainforest', 'selva tropical'], place: ['the rainforest', 'la selva'], tags: ['plant', 'insect', 'poison', 'bird'], temp: [-4, 48] }, { id: 'TropicalSwamp', t: ['tropical swamp', 'pantano tropical'], place: ['the hot swamps', 'los pantanos calientes'], tags: ['water', 'insect', 'reptile', 'poison'], temp: [-4, 50] }, { id: 'AridShrubland', t: ['arid shrubland', 'matorral árido'], place: ['the dry plains', 'las llanuras secas'], tags: ['sun', 'fast', 'beast'], temp: [-12, 52] },
    { id: 'Desert', t: ['desert', 'desierto'], place: ['the desert', 'el desierto'], tags: ['sun', 'reptile', 'stone', 'fire'], temp: [-10, 58] }, { id: 'ExtremeDesert', t: ['extreme desert', 'desierto extremo'], place: ['the great sands', 'las grandes arenas'], tags: ['sun', 'fire', 'bone'], w: 0.4, temp: [-6, 68] },
  ],
  // [the voice, what it sounds like, for bodies, from size, to size]
  VOICES: [['Muffalo', 'muffalo', 'muffalo', 'barrel hump round', 1, 9], ['Bison', 'bison', 'bisonte', 'barrel hump', 1.2, 9], ['Rhinoceros', 'rhinoceros', 'rinoceronte', 'barrel hump', 1.6, 9], ['Wildboar', 'boar', 'jabalí', 'barrel round long', 0.4, 2], ['Deer', 'deer', 'ciervo', 'slim barrel', 0.5, 2.5], ['Elk', 'elk', 'uapití', 'slim hump barrel', 1.2, 6], ['Goat', 'goat', 'cabra', 'slim round barrel', 0.3, 1.6], ['Horse', 'horse', 'caballo', 'slim barrel', 1.4, 5], ['Dromedary', 'dromedary', 'dromedario', 'slim hump', 1.4, 6], ['Warg', 'warg', 'warg', 'slim hump long tower', 0.6, 9], ['Rodent', 'rodent', 'roedor', 'slim round long fish blob', 0, 0.6], ['Hare', 'hare', 'liebre', 'round slim', 0, 0.6],
    ['Boomrat', 'boomrat', 'ratabomba', 'round blob slim', 0, 1], ['Iguana', 'iguana', 'iguana', 'long snake fish blob', 0, 2.5], ['Tortoise', 'tortoise', 'tortuga', 'long round fish blob', 0.2, 9], ['Cobra', 'cobra', 'cobra', 'snake long', 0, 9], ['Megascarab', 'megascarab', 'megaescarabajo', 'insect blob', 0, 9], ['Spelopede', 'spelopede', 'espelópodo', 'insect', 0.6, 3], ['BigInsect', 'megaspider', 'megaaraña', 'insect', 1, 9], ['Mech_Centipede', 'mechanoid centipede', 'ciempiés mecanoide', 'mech', 1.4, 9], ['Mech_Scyther', 'scyther', 'scyther', 'mech', 0.5, 3], ['Mech_Pikeman', 'pikeman', 'piquero', 'mech', 0.6, 9], ['Mech_Termite', 'termite mechanoid', 'termita mecanoide', 'mech', 0, 9], ['Goose', 'goose', 'ganso', 'bird', 0.4, 9], ['Duck', 'duck', 'pato', 'bird', 0, 0.8], ['Chicken', 'chicken', 'gallina', 'bird', 0, 0.6], ['Monkey', 'monkey', 'mono', 'tower round person hunch brute robot bones centaur', 0.2, 3]],
  // names: "ash strider" = "zancuda de ceniza"
  FIRST: ['ash = de ceniza #fire,dark', 'ember = de brasa #fire', 'frost = de escarcha #cold', 'snow = de nieve #cold', 'moss = de musgo #plant,water', 'thorn = de espinas #plant,fierce', 'bog = de ciénaga #water,poison', 'reed = de juncos #water,plant', 'river = de río #water', 'spore = de esporas #fungus,poison', 'cave = de cueva #dark,stone', 'night = nocturna #dark', 'dusk = del crepúsculo #dark,calm', 'dune = de las dunas #sun', 'sun = del sol #sun,holy', 'rock = de roca #stone,strong', 'iron = de hierro #machine,strong', 'rust = de óxido #rusty,machine', 'glass = de cristal #stone,mind', 'bone = de hueso #bone,scary', 'blood = de sangre #blood', 'silk = de seda #insect,social', 'amber = de ámbar #insect,sun', 'cloud = de nubes #bird,calm', 'storm = de tormenta #bird,water', 'star = de las estrellas #space', 'moon = de la luna #space,dark', 'dream = de sueños #mind,sleep', 'crown = coronada #royal', 'hollow = hueca #scary,wood', 'bark = de corteza #wood,plant', 'honey = de miel #food,insect', 'salt = de sal #water,sun', 'mist = de niebla #water,mind'],
  NOUN: { person: ['walker = caminante', 'watcher = vigilante', 'singer = cantora'], hunch: ['imp = diablilla', 'lurker = acechadora', 'thief = ladrona'], brute: ['giant = giganta', 'crusher = aplastadora', 'brute = bestia'], bones: ['wraith = aparecida', 'rattler = castañeteadora'], robot: ['machine = máquina', 'guardian = guardiana'], centaur: ['rider = amazona', 'lancer = lancera'], naga: ['coiler = enroscadora', 'charmer = encantadora'], barrel: ['ox = buey', 'grunter = gruñona', 'grazer = pastadora', 'hog = cerda'], slim: ['strider = zancuda', 'prowler = merodeadora', 'hound = sabuesa', 'runner = corredora'], round: ['puff = bola', 'nibbler = mordisqueadora', 'bun = pelusa'], long: ['skink = lagartija', 'weasel = comadreja', 'crawler = reptadora'], hump: ['bull = tora', 'mammoth = mamuta', 'back = lomuda'], bird: ['hopper = saltadora', 'crane = grulla', 'fowl = ave'], mech: ['sentinel = centinela', 'machine = máquina', 'walker = andadora', 'engine = máquina', 'unit = unidad', 'hunter = cazadora'], insect: ['beetle = escarabaja', 'mite = ácara', 'clicker = chasqueadora'], snake: ['viper = víbora', 'coil = espiral', 'serpent = serpiente'], fish: ['flopper = aleteadora', 'gulper = tragona'], blob: ['ooze = baba', 'lump = masa'], tower: ['walker = caminante', 'watcher = vigilante'] },
  list(a) { return a.map(l => { const [x, tags] = l.split(' #'), [en, es] = x.split(' = '); return { en, es, tags: tags ? tags.split(',') : [] }; }); },
  by: (list, id) => list.find(x => x.id === id), cl: (x, a, b) => Math.max(a, Math.min(b, x)),

  // ------------------------------------------------------------------------------------------------ its body in the game: which one, and what it hits with
  /** The skeleton its picture was made with: animal, insectoid or mechanoid. */
  kitOf: (art) => KIT.get(art?.base ? 'mech' : art?.rear ? 'insect' : 'animal'),
  build: (art) => art?.base ? 'mech' : art?.rear ? 'insect' : art?.body?.k || 'slim',
  // the blow of the limbs in front: [what it does, how hard, English, Spanish]
  CLAW: { hooks: ['Cut', 0.8, 'hook', 'gancho'], scythes: ['Cut', 1.15, 'scythe', 'guadaña'], claws: ['Blunt', 1.05, 'pincer', 'pinza'], raised: ['Cut', 1.1, 'blade', 'cuchilla'], shields: ['Blunt', 0.9, 'plate', 'placa'], dig: ['Scratch', 0.85, 'claw', 'garra'], needles: ['Stab', 1.1, 'needle', 'aguja'], clubs: ['Blunt', 1.2, 'club', 'maza'] },
  MECHARM: { blades: ['Cut', 1.2, 'blade', 'cuchilla'], claws: ['Scratch', 1.1, 'claw', 'garra'], fists: ['Blunt', 1, 'fist', 'puño'], guns: ['Blunt', 0.75, 'barrel', 'cañón'], pincers: ['Blunt', 0.95, 'pincer', 'pinza'], drill: ['Stab', 1.2, 'drill', 'taladro'], saws: ['Cut', 1.25, 'saw', 'sierra'], lances: ['Stab', 1.15, 'lance', 'lanza'], tools: ['Stab', 0.75, 'tool', 'herramienta'], cables: ['Blunt', 0.8, 'cable', 'cable'], fork: ['Blunt', 0.9, 'fork', 'horquilla'], hooks: ['Stab', 0.8, 'hook', 'gancho'] },
  bodyOf(art) {
    const kit = CRE.kitOf(art).id; if (kit === 'insect') { const cl = CRE.CLAW[art.arms?.k]; return { body: cl ? 'BeetleLikeWithClaw' : 'BeetleLike', bite: 'Mouth', feet: null, horn: 'HeadAttackTool', claw: cl }; }
    if (kit === 'mech') { const up = ['skirt', 'ball', 'sled', 'legs2', 'prongs', 'wheel1', 'hover', 'queen'].includes(art.base?.k), a = CRE.MECHARM[art.arms?.k], hand = up || !!a; return { body: hand ? 'MechArms' : 'MechFeet', mech: true, slash: a && a[0] !== 'Blunt', bite: null, feet: hand ? ['LeftHand', 'RightHand', ...(a ? [a[0], a[2], a[3], a[1]] : ['Blunt', 'arm', 'brazo', 0.75])] : ['FrontLeftLeg', 'FrontRightLeg', 'Blunt', 'foot', 'pie', 0.8], horn: 'HeadAttackTool' }; }
    const b = art.body?.k, l = art.legs?.k, back = art.back?.k, m = art.mouth?.k, h = art.horns?.k;
    if (KIT.isUp(art)) { const a = art.arms?.k, cut = ['clawed', 'boneA', 'pincers'].includes(a); return { body: 'Monkey', bite: 'Teeth', feet: ['none', 'wingA', undefined].includes(a) ? null : ['LeftHand', 'RightHand', cut ? 'Scratch' : 'Blunt', cut ? 'claw' : 'fist', cut ? 'garra' : 'mano'], horn: 'HeadAttackTool' }; }
    if (b === 'naga') return { body: 'Snake', bite: 'Mouth', feet: null, horn: 'HeadAttackTool' };
    if (b === 'snake' || b === 'fish' || l === 'none' || l === 'tent') return { body: 'Snake', bite: 'Mouth', feet: null, horn: 'HeadAttackTool' };
    if (b === 'bird' || l === 'bird2') return { body: 'Bird', bite: 'Beak', feet: null, horn: 'HeadAttackTool' };
    if (b === 'insect' || l === 'six' || l === 'many') return { body: 'BeetleLike', bite: 'Mouth', feet: null, horn: 'HeadAttackTool' };
    if (back === 'shell') return { body: 'TurtleLike', bite: 'TurtleBeakAttackTool', feet: null, horn: 'HeadAttackTool' };
    if (l === 'paws' || l === 'splayed') return { body: art.tail?.k === 'none' ? 'QuadrupedAnimalWithPaws' : 'QuadrupedAnimalWithPawsAndTail', bite: 'Teeth', feet: ['FrontLeftPaw', 'FrontRightPaw', 'Scratch', 'claw', 'garra'], horn: 'HeadAttackTool' };
    const feet = ['FrontLeftLeg', 'FrontRightLeg', 'Blunt', 'hoof', 'pezuña'];
    if (h === 'one') return { body: 'QuadrupedAnimalWithHoovesAndHorn', bite: 'Teeth', feet, horn: 'HornAttackTool' };
    if (m === 'tusks') return { body: 'QuadrupedAnimalWithHoovesAndTusks', bite: 'Teeth', feet, horn: 'HeadAttackTool', tusk: 'TuskAttackTool' };
    return { body: back === 'humps' ? 'QuadrupedAnimalWithHoovesAndHump' : 'QuadrupedAnimalWithHooves', bite: 'Teeth', feet, horn: 'HeadAttackTool' };
  },
  /** Everything that is a number, worked out from the result. */
  num(res, opt = {}) {
    const art = res.art || {}, sz = CRE.by(CRE.SIZES, res.size?.id) || CRE.SIZES[2], life = CRE.by(CRE.LIFE, res.life?.id) || CRE.LIFE[0], temper = CRE.by(CRE.TEMPER, res.temper?.id) || CRE.TEMPER[0], own = res.size?.own || {};
    const gifts = (res.gifts || []).map(g => ({ g, d: CRE.by(CRE.GIFTS, g.id) })).filter(x => x.d), weak = (res.weak || []).map(id => CRE.by(CRE.WEAK, id)).filter(Boolean), home = (res.home?.list || []).map(id => CRE.by(CRE.HOME, id)).filter(Boolean);
    const size = own.size ?? Math.round(sz.v * (res.size?.j ?? 1) * 100) / 100, force = { weak: 0.75, strong: 1.35 }[opt.power] || 1, r2 = (x) => Math.round(x * 100) / 100, B = CRE.bodyOf(art);
    const kid = CRE.kitOf(art).id, pace = kid === 'insect' ? ({ none: 3.6, stubs: 3.5, six: 4.3, eight: 4.5, jump: 5.2, pegs: 3.7, crab: 3.8, stilts: 4.9, grub: 2.7, tent: 3 }[art.legs?.k] ?? 3.6) + (art.wings?.k && art.wings.k !== 'none' ? 0.5 : 0) - (['boulder', 'pede'].includes(art.body?.k) ? 0.5 : 0) : kid === 'mech' ? { skirt: 4.7, ball: 4.6, sled: 3.9, legs2: 4.8, hover: 4.9, prongs: 4, wheel1: 5.4, tread: 2.4, treads2: 2.8, feet4: 2.7, claws4: 3.4, wheels2: 4, wheels4: 4.6, legs4: 5.3, spider: 4.4, queen: 2.1, none: 1.7 }[art.base?.k] ?? 3.5 : null; const legs = pace ?? { man: 4.6, beastL: 5.2, hoofL: 5, pillar: 3.8, boneL: 4.3, metalL: 4.2, thin: 5.3, paws: 4.9, stubs: 3.9, splayed: 3.6, bird2: 4.4, six: 3.7, none: 2.7, many: 4.2, tent: 3 }[art.legs?.k] ?? 3.2, build = pace !== null ? 0 : { slim: 0.4, round: -0.3, hump: -0.1, barrel: -0.1 }[art.body?.k] || 0, sum = (k, base) => weak.reduce((a, w) => a + (w[k] || 0), gifts.reduce((a, x) => a + (x.d[k] || 0), base)), mul = (k, base) => weak.reduce((a, w) => a * (w[k] || 1), base);
    const o = { size, life, temper, gifts, weak, home, body: B.body, B, speed: own.speed ?? r2(CRE.cl(sum('speed', legs + build) + (res.size?.j ? (res.size.j - 1) * 2 : 0), 1.4, 8.5)), health: own.health ?? r2(Math.max(0.2, mul('health', 1.15 * size ** 0.95 * (art.back?.k === 'shell' || art.coat?.k === 'rocky' || ['plates', 'dome', 'rock'].includes(art.shell?.k) || B.mech ? 1.2 : 1) * (0.7 + 0.3 * force)))), hunger: r2(Math.max(0.05, mul('hunger', 0.28 * size ** 0.7))) };
    const p = own.power ?? r2(10 * size ** 0.45 * (life.hunter ? 1.25 : 0.88) * (temper.id === 'fierce' ? 1.1 : 1) * force), cool = size < 0.5 ? 1.7 : size > 3 ? 2.4 : 2; o.power = p;
    const T = o.tools = [], tool = (label, cap, group, k, chance, more) => T.push({ label, cap, group, power: Math.round(p * k * 10) / 10, cool, chance, ...more }), venom = gifts.some(x => x.d.id === 'venom');
    if (art.horns?.k && art.horns.k !== 'none') tool(['horns', 'cuernos'], ['ram', 'crown', 'axe'].includes(art.horns.k) ? 'Blunt' : 'Stab', B.horn, 1.1, 1);
    if (art.mouth?.k === 'tusks') tool(['tusks', 'colmillos'], 'Stab', B.tusk || 'HeadAttackTool', 1.1, 1);
    if (B.feet) { tool(['left ' + B.feet[3], B.feet[4] + ' izquierda'], B.feet[2], B.feet[0], B.feet[5] ?? (B.feet[2] === 'Scratch' ? 1 : 0.8), 1); tool(['right ' + B.feet[3], B.feet[4] + ' derecha'], B.feet[2], B.feet[1], B.feet[5] ?? (B.feet[2] === 'Scratch' ? 1 : 0.8), 1); }
    if (B.claw) tool([B.claw[2], B.claw[3]], B.claw[0], 'HeadClaw', B.claw[1], 1); if (kid === 'insect' && ['wasp', 'scorp'].includes(art.rear?.k)) tool(['sting', 'aguijón'], venom ? 'ToxicBite' : 'Stab', '', venom ? 0.9 : 1.1, 1);
    if (B.mech && venom) tool(['injector', 'inyector'], 'ToxicBite', 'HeadAttackTool', 0.9, 1);
    const beak = B.body === 'Bird' || B.body === 'TurtleLike'; if (!B.mech) tool(beak ? ['beak', 'pico'] : kid === 'insect' && art.jaws?.k && !['none', 'fangs'].includes(art.jaws.k) ? ['jaws', 'mandíbulas'] : ['teeth', 'dientes'], venom ? 'ToxicBite' : beak && !life.hunter ? 'Blunt' : 'Bite', B.bite, (life.hunter ? 1.15 : 0.7) * (venom ? 0.8 : 1), life.hunter || venom ? 1 : 0.5);
    if (!T.some(t => t.group === 'HeadAttackTool' && t.cap === 'Blunt') && (B.mech || !T.some(t => t.group === 'HeadAttackTool'))) tool(['head', 'cabeza'], 'Blunt', 'HeadAttackTool', 0.6, 0.2, { always: true });
    // the game uses the hardest blow three times out of four: what has venom must hit hardest with it
    if (venom) { const v = T.filter(t => t.cap === 'ToxicBite').sort((x, y) => y.power - x.power)[0], top = Math.max(...T.filter(t => t !== v).map(t => t.power)); if (v && v.power < top * 1.1) v.power = Math.round(top * 11) / 10; }
    o.yield = res.yield || CRE.yieldOf(res, o);
    o.dps = T.reduce((a, t) => a + t.power / t.cool * t.chance, 0) / T.reduce((a, t) => a + t.chance, 0);
    o.fight = o.dps * o.health; o.combat = Math.max(25, Math.round((28 + 5.2 * o.fight + gifts.reduce((a, x) => a + (x.d.use.includes('fight') ? 14 : 0), 0)) / 5) * 5);
    o.tmin = Math.round((home.length ? home.reduce((a, h) => a + h.temp[0], 0) / home.length : -20) + sum('tmin', 0)); o.tmax = Math.round((home.length ? home.reduce((a, h) => a + h.temp[1], 0) / home.length : 40) + sum('tmax', 0)); o.cold = o.tmin <= -38;
    if (B.mech) { o.tmin = Math.min(-80, o.tmin - 60) + sum('tmin', 0) * 2; o.tmax = Math.max(120, o.tmax + 60) + sum('tmax', 0) * 2; o.cold = false; } o.gest = r2(mul('gest', 4.5 + 4.5 * size)); o.years = Math.max(2, Math.round(mul('years', 8 + 9 * size ** 0.6))); o.wild = temper.wild; o.group = life.herd ? (size > 3 ? '2~4' : '3~8') : size < 0.5 ? '1~3' : '1~1'; o.common = r2(CRE.cl(0.32 / (0.6 + size) * (life.hunter ? 0.35 : 1), 0.02, 0.6));
    o.price = Math.round((60 + 150 * size + gifts.reduce((a, x) => a + x.d.v * 90, 0) + (temper.train === 'Advanced' ? 120 : 0) + o.fight * 6) / 10) * 10; o.draw = r2(0.55 + 1.6 * Math.sqrt(size)); o.stats = Object.assign({}, B.mech ? { ToxicResistance: 1, Flammability: 0.4 } : {}, ...gifts.map(x => x.d.stats || {}), ...weak.map(w => w.stats || {}));
    const L = CRE.game || []; o.beats = L.filter(x => x.fight < o.fight).length; o.of = L.length; o.like = L.slice().sort((a, b) => Math.abs(Math.log(a.size / size)) - Math.abs(Math.log(b.size / size)))[0] || null;
    return o;
  },
  // ------------------------------------------------------------------------------------------------ what it is made of, and what it gives when butchered
  // { of, rots: false = its body never rots (data/studioevents/NoRot.cs), blood: def | '' (it does not bleed), meat, meatN: '' (the game's) | how much, leather: def | '', leatherN, items: [{ d: def, n } | { own: 'bone', n }] }
  MADE: [{ id: 'flesh', t: ['flesh and blood', 'carne y hueso'] }, { id: 'insect', t: ['an insect\'s flesh', 'carne de insecto'] }, { id: 'bone', t: ['only bones', 'solo huesos'] }, { id: 'machine', t: ['metal and wires', 'metal y cables'] }, { id: 'stone', t: ['stone', 'piedra'] }],
  BLOOD: [['Filth_Blood', 'red blood', 'sangre roja'], ['Filth_BloodInsect', 'insect blood', 'sangre de insecto'], ['', 'it does not bleed', 'no sangra']],
  madeOf(art, B) { if (B.mech) return 'machine'; if (CRE.kitOf(art).id === 'insect') return 'insect'; const b = art.body?.k; return b === 'bones' ? 'bone' : b === 'robot' || (art.legs?.k === 'metalL' && art.arms?.k === 'metalA') ? 'machine' : KIT.isUp(art) && art.coat?.k === 'rocky' ? 'stone' : /^BeetleLike/.test(B.body) ? 'insect' : 'flesh'; },
  yieldOf(res, o, of) {
    o = o || CRE.num(Object.assign({}, res, { yield: { items: [] } })); const art = res.art || {}, B = o.B, n = (k, p = 0.8) => Math.max(1, Math.round(k * o.size ** p)); of = of || CRE.madeOf(art, B);
    const none = { of, rots: of === 'flesh' || of === 'insect', blood: '', meat: false, meatN: '', leather: '', leatherN: '', items: [] };
    if (of === 'bone') return { ...none, items: [{ own: 'bone', n: n(25) }] };
    if (of === 'machine') return { ...none, items: [{ d: 'Steel', n: n(20) }, ...(o.size >= 0.8 ? [{ d: 'ComponentIndustrial', n: n(1) }] : [])] };
    if (of === 'stone') return { ...none, items: [{ d: 'BlocksGranite', n: n(20) }] };
    if (of === 'insect') return { ...none, blood: 'Filth_BloodInsect', meat: true };
    return { ...none, blood: 'Filth_Blood', meat: true, leather: B.body === 'Bird' ? 'Leather_Bird' : ['Snake', 'TurtleLike'].includes(B.body) || art.coat?.k === 'scaly' ? 'Leather_Lizard' : o.size < 0.6 ? 'Leather_Light' : o.size > 3 ? 'Leather_Heavy' : ['fur', 'shaggy'].includes(art.coat?.k) && o.life.hunter ? 'Leather_Wolf' : 'Leather_Plain' };
  },
  thingName(d) { const x = (CRE.things || []).find(q => q.defName === d); return x?.label || d; },
  itemName: (i) => i.own === 'bone' ? PX.tx('bones', 'huesos') : CRE.thingName(i.d),
  /** The list in words: "meat 140 · leather 40 · steel 20". The game's own amounts: 140 of meat and 40 of leather for a body of size 1. */
  yieldText(y, o) { const l = []; if (y.meat) l.push(PX.tx('meat', 'carne') + ' ' + (y.meatN || Math.round(140 * o.size))); if (y.leather) l.push(CRE.thingName(y.leather) + ' ' + (y.leatherN || Math.round(40 * o.size))); for (const i of y.items) l.push(CRE.itemName(i) + ' ' + i.n); return l.join(' · ') || PX.tx('nothing', 'nada'); },
  yieldEdit(v, c, set) {
    const o = CRE.num(c.res, c.opt), y = v || o.yield, tx = PX.tx, b = el('div'), ch = (f) => { const n = MAKER.copy(y); f(n); set(n); }, row = (...x) => { const r = el('div', 'whrow'); r.append(...x); b.appendChild(r); return r; }, lab = (s) => el('span', 'small', s);
    row(lab(tx('It is made of', 'Está hecha de')), PX.sel(CRE.MADE.map(x => [x.id, Builder.tx(x.t)]), y.of, 'mk#cre#made', (of) => set(CRE.yieldOf(c.res, null, of))), PX.sel(CRE.BLOOD.map(x => [x[0], x[PXL() + 1]]), y.blood, 'mk#cre#blood', (q) => ch(n => { n.blood = q; })));
    const meat = el('input'); meat.type = 'checkbox'; meat.checked = y.meat; meat.dataset.key = 'mk#cre#meat'; meat.onchange = () => ch(n => { n.meat = meat.checked; }); const ml = el('label', 'small'); ml.append(meat, ' ' + tx('meat', 'carne'));
    const rot = el('input'); rot.type = 'checkbox'; rot.checked = y.rots !== false; rot.dataset.key = 'mk#cre#rots'; rot.onchange = () => ch(n => { n.rots = rot.checked; }); const rl = el('label', 'small'); rl.append(rot, ' ' + tx('its body rots', 'su cuerpo se pudre')); rl.title = CRE.ROT_T(); row(rl, el('span', 'small dim', y.rots === false ? tx('no: it only wears away outdoors, like a mechanoid', 'no: solo se deteriora al aire libre, como un mecanoide') : ''));
    const amount = (f, auto) => PX.num(y[f], auto, 'mk#cre#' + f, (x) => ch(n => { n[f] = +x > 0 ? Math.round(+x) : ''; }), '70px'), r = row(ml); if (y.meat) r.append(amount('meatN', Math.round(140 * o.size)));
    const skins = (CRE.things || []).filter(x => (x.categories || []).includes('Leathers')).map(x => [x.defName, x.label]); if (y.leather && !skins.some(x => x[0] === y.leather)) skins.unshift([y.leather, y.leather]); r.append(lab(tx('leather', 'cuero')), PX.sel([['', tx('none', 'ninguno')], ...skins], y.leather, 'mk#cre#leather', (q) => ch(n => { n.leather = q; }))); if (y.leather) r.append(amount('leatherN', Math.round(40 * o.size)));
    y.items.forEach((it, i) => { const x = el('button', 'mini fdel', '×'); x.dataset.key = 'mk#cre#item#del#' + i; x.onclick = () => ch(n => { n.items.splice(i, 1); }); row(lab('＋ ' + CRE.itemName(it)), PX.num(it.n, '', 'mk#cre#item#' + i, (q) => ch(n => { if (+q > 0) n.items[i].n = Math.round(+q); else n.items.splice(i, 1); }), '70px'), x); });
    const add = el('button', 'mini', '＋ ' + tx('another thing…', 'otra cosa…')); add.dataset.key = 'mk#cre#item#add'; add.onclick = async () => { const p = await Builder.pick(tx('What does it give?', '¿Qué da?'), await Builder.catalog('materials')); if (p && !p.create) ch(n => { const h = n.items.find(q => q.d === p.defName); if (!h) n.items.push({ d: p.defName, n: 10 }); }); };
    const r2 = row(add); if (!y.items.some(i => i.own === 'bone')) { const k = el('button', 'mini', '＋ ' + tx('bones', 'huesos')); k.dataset.key = 'mk#cre#item#bone'; k.title = tx('the game has no bones: your mod gets them, as a material to build with', 'el juego no tiene huesos: tu mod los tendrá, como material para construir'); k.onclick = () => ch(n => { n.items.push({ own: 'bone', n: 10 }); }); r2.appendChild(k); }
    b.appendChild(el('div', 'small dim', tx('Meat and leather with nothing written: what the game gives for its size. The amounts are for a grown one that is butchered well; the young give less meat and leather, but the same of the other things.', 'Carne y cuero sin número: lo que da el juego por su tamaño. Las cantidades son para una adulta bien despiezada; las crías dan menos carne y cuero, pero lo mismo de las otras cosas.'))); return b;
  },
  ROT_T: () => PX.tx('Without the tick the body never rots: it can always be butchered. It wears away outdoors like any thing left there, and not at all in a closed room with a roof.', 'Sin la marca el cuerpo nunca se pudre: siempre se puede despiezar. Al aire libre se deteriora como cualquier objeto, y en una habitación cerrada con techo nada.'),
  /** A thing that does not bleed: its wounds are scratches, not red, and no blood jumps out. Still an animal for the game (isOrganic). One for each mod. */
  async dryFlesh(P, metal, taken) {
    const dn = P + (metal ? '_FleshMetal' : '_FleshDry'); if (taken.has(dn)) return dn; const w = (l) => l.map(x => `      <li>\n        <texture>Things/Pawn/Wounds/${x}</texture>${metal ? '' : '\n        <color>(0.35, 0.32, 0.28)</color>'}\n      </li>`).join('\n');
    await Builder.addDefs('Animals', [`  <!-- how the wounds look on what does not bleed (${metal ? 'metal' : 'bone, stone'}) -->\n  <FleshTypeDef>\n    <defName>${dn}</defName>\n    <corpseCategory>CorpsesAnimal</corpseCategory>${metal ? '\n    <damageEffecter>Damage_HitMechanoid</damageEffecter>' : ''}\n    <isOrganic>true</isOrganic>\n    <genericWounds>\n${w(metal ? ['WoundMechA', 'WoundMechB', 'WoundMechC'] : ['WoundA', 'WoundB', 'WoundC'])}\n    </genericWounds>\n  </FleshTypeDef>`]); taken.add(dn); return dn;
  },
  /** The body of a machine, from the mechanoid parts of the game plus what an animal of the game cannot live without (it breathes and digests). One of each for the mod. */
  async mechBody(P, which, taken) {
    const dn = `${P}_${which.replace('Mech', 'MechBody')}`, arms = which === 'MechArms'; if (taken.has(dn)) return dn; const pump = P + '_MechPump', intake = P + '_MechIntake', out = [];
    const part = (d, label, tags) => `  <BodyPartDef>\n    <defName>${d}</defName>\n    <label>${label}</label>\n    <hitPoints>15</hitPoints>\n    <permanentInjuryChanceFactor>0</permanentInjuryChanceFactor>\n    <skinCovered>false</skinCovered>\n    <solid>true</solid>\n    <alive>false</alive>\n    <bleedRate>0</bleedRate>\n    <tags>\n${tags.map(x => `      <li>${x}</li>`).join('\n')}\n    </tags>\n  </BodyPartDef>`;
    if (!taken.has(pump)) out.push('  <!-- an animal of the game must be able to breathe, digest and eat: these are the parts of a machine that do it -->\n' + part(pump, 'air pump', ['BreathingSource', 'MetabolismSource']), part(intake, 'intake', ['EatingSource', 'ManipulationLimbCore']));
    const li = (d, cov, o = {}, kids = [], n = 8) => { const s = ' '.repeat(n); return `${s}<li>\n${s}  <def>${d}</def>${o.label ? `\n${s}  <customLabel>${o.label}</customLabel>` : ''}\n${s}  <coverage>${cov}</coverage>${o.height ? `\n${s}  <height>${o.height}</height>` : ''}${o.inside ? `\n${s}  <depth>Inside</depth>` : ''}${o.group ? `\n${s}  <groups>\n${s}    <li>${o.group}</li>\n${s}  </groups>` : ''}${kids.length ? `\n${s}  <parts>\n${kids.map(k => li(...k, n + 4)).join('\n')}\n${s}  </parts>` : ''}\n${s}</li>`; }, L = (d, cov, o, kids) => [d, cov, o || {}, kids || []];
    const head = L('MechanicalNeck', 0.1, { height: 'Top' }, [L('MechanicalHead', 0.8, { group: 'HeadAttackTool' }, [L('ArtificialBrain', 0.1, { inside: 1 }), L('SightSensor', 0.13, { label: 'left sight sensor' }), L('SightSensor', 0.13, { label: 'right sight sensor' }), L('HearingSensor', 0.08, { label: 'left hearing sensor' }), L('HearingSensor', 0.08, { label: 'right hearing sensor' }), L('SmellSensor', 0.06), L(intake, 0.06)])]);
    const limbs = arms ? [...['left', 'right'].map(s => L('MechanicalShoulder', 0.15, { label: s + ' shoulder' }, [L('MechanicalArm', 0.85, { label: s + ' arm' }, [L('MechanicalHand', 0.3, { label: s + ' hand', group: s === 'left' ? 'LeftHand' : 'RightHand' })])])), ...['left', 'right'].map(s => L('MechanicalLeg', 0.18, { label: s + ' leg', height: 'Bottom' }, [L('MechanicalFoot', 0.3, { label: s + ' foot' })]))]
      : ['front left', 'front right', 'rear left', 'rear right'].map(s => L('MechanicalLeg', 0.16, { label: s + ' leg', height: 'Bottom' }, [L('MechanicalFoot', 0.5, { label: s + ' foot', group: { 'front left': 'FrontLeftLeg', 'front right': 'FrontRightLeg' }[s] })]));
    out.push(`  <BodyDef>\n    <defName>${dn}</defName>\n    <label>machine</label>\n    <corePart>\n      <def>MechanicalThorax</def>\n      <height>Middle</height>\n      <depth>Outside</depth>\n      <parts>\n${[head, ...limbs, L('Reactor', 0.05, { inside: 1 }), L('FluidReprocessor', 0.03, { inside: 1 }), L('FluidReprocessor', 0.03, { inside: 1 }), L(pump, 0.04, { inside: 1 })].map(x => li(...x)).join('\n')}\n      </parts>\n    </corePart>\n  </BodyDef>`);
    await Builder.addDefs('Animals', out); for (const x of [dn, pump, intake]) taken.add(x);
    const es = { [dn + '.label']: 'máquina', [pump + '.label']: 'bomba de aire', [intake + '.label']: 'toma' }; await SENT.setSpanish(es); return dn;
  },
  /** The game has no bones: a material of the mod, made once. */
  async ownBone(P, taken) {
    const dn = P + '_Bone'; if (taken.has(dn)) return dn; const kit = KIT.get('material'), pic = await SPR.save(kit, MAKER.copy(SLIB.of(kit).find(x => x.id === 'thing_bones').res), {}, `Things/${P}/Resources/Bone`, { seed: 1, theme: '', strange: 0 });
    await Builder.addDefs('Materials', [`  <ThingDef ParentName="ResourceBase">
    <defName>${dn}</defName>
    <label>bone</label>
    <description>Dry bones. Hard and light: good for furniture, clubs and scaring the neighbours.</description>
    <graphicData>
      <texPath>${pic.tex}</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
    </graphicData>
    <soundInteract>Wood_Drop</soundInteract>
    <soundDrop>Wood_Drop</soundDrop>
    <statBases>
      <MarketValue>1.4</MarketValue>
      <MaxHitPoints>150</MaxHitPoints>
      <Mass>0.4</Mass>
      <Flammability>0.2</Flammability>
      <Beauty>-1</Beauty>
      <DeteriorationRate>0.5</DeteriorationRate>
      <StuffPower_Armor_Sharp>0.6</StuffPower_Armor_Sharp>
      <StuffPower_Armor_Blunt>0.5</StuffPower_Armor_Blunt>
      <StuffPower_Armor_Heat>0.5</StuffPower_Armor_Heat>
      <SharpDamageMultiplier>0.6</SharpDamageMultiplier>
      <BluntDamageMultiplier>0.9</BluntDamageMultiplier>
    </statBases>
    <healthAffectsPrice>false</healthAffectsPrice>
    <stuffProps>
      <stuffAdjective>bone</stuffAdjective>
      <categories>
        <li>Woody</li>
      </categories>
      <commonality>0</commonality>
      <color>(222, 212, 188)</color>
      <constructEffect>ConstructWood</constructEffect>
      <appearance>Planks</appearance>
      <soundImpactBullet>BulletImpact_Wood</soundImpactBullet>
      <soundMeleeHitSharp>MeleeHit_Wood</soundMeleeHitSharp>
      <soundMeleeHitBlunt>MeleeHit_Wood</soundMeleeHitBlunt>
      <statFactors>
        <MaxHitPoints>0.8</MaxHitPoints>
        <Flammability>0.2</Flammability>
      </statFactors>
    </stuffProps>
    <thingCategories>
      <li>ResourcesRaw</li>
    </thingCategories>
  </ThingDef>`]); taken.add(dn); await SENT.setSpanish({ [dn + '.label']: 'hueso', [dn + '.description']: 'Huesos secos. Duros y ligeros: buenos para muebles, garrotes y asustar a los vecinos.', [dn + '.stuffProps.stuffAdjective']: 'de hueso' }); return dn;
  },
  async prepare() {
    CRE.things = await Builder.catalog('materials').catch(() => CRE.things || []); if (CRE.game) return; const r = await api.brain('balance', { kind: 'animal', all: false }), rows = (r.rows || r || []).filter(x => x.official && !x.project && x.race && x.melee?.length && x.race.size > 0);
    CRE.game = rows.map(x => { const w = x.melee.reduce((a, m) => a + (m.chance || 0), 0) || 1, dps = x.melee.reduce((a, m) => a + m.power / (m.cooldown || 2) * (m.chance || 0), 0) / w; return { d: x.defName, label: x.label, size: x.race.size, health: x.race.health, dps, fight: dps * x.race.health }; });
  },

  // ------------------------------------------------------------------------------------------------ rolling
  fit: (c, tags, a = 0.35) => c.theme.size ? a + 3 * TAGS.fit(tags || [], c.theme) : 1,
  // what kind of thing: what was asked for, or an animal most of the time; a theme of insects or machines calls them
  rollKit(c) { const [k, fam = ''] = String(c.opt?.shape || '').split(':'); if (k === 'insect' || k === 'mech') return [k, fam]; if (k) return ['animal', k]; const th = (x) => c.theme.get(x) || 0, farm = ['farm', 'pet'].includes(c.opt?.role); return [c.pick(['animal', 'insect', 'mech'], x => x === 'animal' ? 1 : x === 'insect' ? 0.1 + 1.6 * th('insect') : (farm ? 0 : 0.06) + (farm ? 0.3 : 1.6) * th('machine')), '']; },
  rollArt(c, keep) {
    const [kid, fam] = keep ? [CRE.kitOf(keep.res).id, ''] : CRE.rollKit(c), r = MAKER.recipes.find(x => x.id === 'spr_' + kid), st = Object.assign(MAKER.blank(r), { seed: Math.floor(c.rnd() * 1e9), theme: c.st.theme, strange: Math.min(0.9, c.strange) }); if (kid === 'animal') st.opt.shape = fam; else st.opt.family = fam; if (keep) { st.res = MAKER.copy(keep.res); st.lock = keep.lock; }
    MAKER.roll(r, st); delete st.res._docs; return st.res;
  },
  rollGifts(c) {
    const want = c.opt.role, size = CRE.by(CRE.SIZES, c.res.size?.id)?.v || 1, mech = !!c.res.art?.base, can = (g) => !(mech && ['milk', 'wool', 'egg'].includes(g.id)) && (!g.odd || c.strange >= g.odd) && (!g.min || size >= g.min) && (!g.max || size <= g.max), n = 1 + (c.chance(0.35 + c.strange * 0.5) ? 1 : 0) + (c.chance(c.strange * 0.35) ? 1 : 0), out = [];
    const make = (g) => { const x = { id: g.id }; if (g.what) x.what = c.pick(g.what, w => 0.3 + 4 * TAGS.fit(w[3], c.theme))[0]; return x; };
    while (out.length < n) { const l = CRE.GIFTS.filter(g => can(g) && !out.some(o => o.id === g.id) && !(g.id === 'cool' && out.some(o => o.id === 'warm')) && !(g.id === 'warm' && out.some(o => o.id === 'cool')) && !(g.id === 'pack' && out.some(o => o.id === 'ride')) && !(g.id === 'ride' && out.some(o => o.id === 'pack'))); const g = c.pick(l, x => x.w * CRE.fit(c, x.tags) * (want && want !== 'any' ? (x.use.includes(want) ? (out.length ? 2 : 1) : (out.length ? 0.3 : 0)) : 1)); if (!g) break; out.push(make(g)); }
    return out;
  },
  rollWeak(c) { const strong = new Set((c.res.gifts || []).flatMap(g => CRE.by(CRE.GIFTS, g.id)?.tags || [])), answer = new Set([...strong].flatMap(k => TAGS.ANSWER[k] || [])), mech = !!c.res.art?.base, gl = (c.res.gifts || []).map(g => g.id), l = CRE.WEAK.filter(w => !(mech && ['hungry', 'few', 'short', 'sick', 'dirty'].includes(w.id)) && !(w.id === 'slow' && gl.includes('quick')) && !(w.id === 'coldBad' && c.theme.get('cold') > 0.5) && !(w.id === 'burns' && c.theme.get('fire') > 0.5) && !(w.id === 'heatBad' && (c.theme.get('sun') > 0.5 || c.theme.get('fire') > 0.5))); return c.sample(l, c.chance(0.3) ? 2 : 1, w => (w.tags.some(k => answer.has(k)) ? 2.5 : 1) * w.v).map(w => w.id); },
  rollName(c) {
    const body = CRE.build(c.res.art), W = NameGen.word(NameGen.PRESETS[c.pick(['fantasy', 'elvish', 'orcish', 'norse', 'nahuatl', 'latin'])], c.rnd) || 'mirrak', w = W.toLowerCase(), cm = c.chance(0.45);
    if (cm) return { en: w, es: w }; const a = c.pick(CRE.list(CRE.FIRST), x => CRE.fit(c, x.tags, 0.2)), n = c.pick(CRE.list(CRE.NOUN[body] || CRE.NOUN.slim)); return { en: `${a.en} ${n.en}`, es: `${n.es} ${a.es}` };
  },
  text(c) {
    const o = CRE.num(c.res, c.opt), g = o.gifts[0], what = g?.d.what?.find(w => w[0] === g.g.what), say = g ? g.d.say.map((s, i) => s.replace('{what}', what?.[i + 1] || '')) : null, s = CRE.by(CRE.SIZES, c.res.size?.id) || CRE.SIZES[2], h = o.home[0];
    const v = { size: s.s || s.t }; if (h) v.place = h.place; if (say) v.use = say; return SENT.make('animal', { rnd: c.rnd, theme: c.theme, vars: v });
  },

  // ------------------------------------------------------------------------------------------------ the window
  pic(res, view, w, key) { const c = SPR.canvas(w * 2, w); if (key) c.dataset.key = key; SPR.later(c, () => { const l = SPR.pics(CRE.kitOf(res.art), res.art, {}), p = l.find(x => x.view === view) || l[0]; SPR.paint(c, p.doc, p.view); }); return c; },
  head(res, st) {
    const o = CRE.num(res, st.opt), [W, H] = MAKER.room(), h = el('div', 'sprhead'), pics = el('div', 'sprpics'); h.style.background = SPR.ground; for (const v of ['side', 'front', 'back']) pics.appendChild(CRE.pic(res, v, Math.round(v === 'side' ? Math.min(W, H * 0.5, 360) : Math.min((W - 14) / 2, H * 0.34, 240)), 'mk#cre#' + v)); h.appendChild(pics);
    const f = el('div', 'crefacts'), line = (k, v, cls) => { const d = el('div', 'small ' + (cls || '')); d.append(el('b', '', k + ' '), v); f.appendChild(d); }, tx = PX.tx; f.dataset.key = 'mk#cre#facts';
    line(tx('Size', 'Tamaño'), `${o.size}${o.like ? tx(` (like a ${o.like.label})`, ` (como: ${o.like.label})`) : ''}`); line(tx('Speed', 'Velocidad'), String(o.speed)); line(tx('Health', 'Salud'), '×' + o.health);
    line(tx('It hits with', 'Golpea con'), o.tools.map(t => `${t.label[PXL()]} ${t.power}`).join(', ')); line(tx('In a fight', 'En una pelea'), tx(`stronger than ${o.beats} of the ${o.of} animals of the game`, `más fuerte que ${o.beats} de los ${o.of} animales del juego`), o.beats / Math.max(1, o.of) > 0.95 ? 'bad' : '');
    line(tx('Butchered it gives', 'Al despiezarla da'), CRE.yieldText(o.yield, o) + (o.yield.blood ? '' : tx(' (it does not bleed)', ' (no sangra)')) + (o.yield.rots === false ? tx(' (its body does not rot)', ' (su cuerpo no se pudre)') : ''));
    line(tx('Lives between', 'Vive entre'), `${o.tmin} ${tx('and', 'y')} ${o.tmax} °C`); line(tx('Price', 'Precio'), String(o.price)); h.appendChild(f); return h;
  },
  editList(key, all, have, set, max) {
    const b = el('div', 'bchips'); for (const x of all) { const on = have.includes(x.id), c = el('button', 'mini' + (on ? ' active' : ''), Builder.tx(x.t)); c.dataset.key = `mk#cre#${key}#${x.id}`; c.onclick = () => { const n = on ? have.filter(i => i !== x.id) : [...have, x.id]; if (n.length <= max) set(n); else MAKER.note(PX.tx(`At most ${max}.`, `Como mucho ${max}.`)); }; b.appendChild(c); } return b;
  },
  recipe() {
    const tx = PX.tx, one = (id, t, list, extra) => ({ id, t, roll: (c) => { const x = c.pick(list.filter(q => !q.odd || c.strange >= q.odd), q => q.w * CRE.fit(c, q.tags) * (extra?.w ? extra.w(q, c) : 1)); return extra?.roll ? extra.roll(x, c) : { id: x.id }; }, show: (v) => { const x = CRE.by(list, v?.id); return x ? Builder.tx(x.t) : '—'; }, edit: (v, c, set) => PX.sel(list.map(x => [x.id, Builder.tx(x.t)]), v?.id, 'mk#cre#' + id, (n) => set(extra?.set ? extra.set(n, v) : { id: n })) });
    return {
      id: 'creature', icon: '🐾', t: ['Creature', 'Criatura'], d: ['An animal with its body, picture, food, temper, gifts and home. What has horns gores, what has paws scratches.', 'Un animal con su cuerpo, imagen, comida, carácter, dones y hogar. Lo que tiene cuernos embiste, lo que tiene zarpas araña.'], prepare: () => CRE.prepare(),
      options: [
        { id: 'role', t: ['What for', 'Para qué'], def: 'any', values: [['any', ['anything', 'cualquier cosa']], ['farm', ['the farm', 'la granja']], ['ride', ['to ride and carry', 'montar y cargar']], ['fight', ['to fight', 'pelear']], ['pet', ['company', 'compañía']]] },
        { id: 'shape', t: ['Shape', 'Forma'], def: '', values: [...KIT.get('animal').ask[0].values, ...[['insect', ['an insectoid', 'un insectoide']], ['mech', ['a mechanoid', 'un mecanoide']]].flatMap(([k, n]) => KIT.get(k).ask[0].values.map(([id, l]) => id ? [k + ':' + id, l.map((x, i) => n[i].replace(/^\S+ /, '') + ': ' + x)] : [k, n]))] },
        { id: 'power', t: ['Strength', 'Fuerza'], def: 'fair', values: [['weak', ['weak for its size', 'débil para su tamaño']], ['fair', ['like the game\'s', 'como los del juego']], ['strong', ['strong for its size', 'fuerte para su tamaño']]] },
        { id: 'evolve', t: ['its young can be born different (colours, sizes, gifts)', 'sus crías pueden nacer diferentes (colores, tamaños, dones)'], def: false },
      ],
      head: (res, st) => CRE.head(res, st), title: (res) => res.name?.[PXL() ? 'es' : 'en'] || '?',
      lines: [
        { id: 'art', t: ['Body and picture', 'Cuerpo e imagen'], roll: (c) => CRE.rollArt(c), show: (v) => { const kit = CRE.kitOf(v), nm = (pl) => { const k = kit.places.find(p => p.id === pl)?.kinds.find(x => x.id === v[pl]?.k); return k && k.id !== 'none' ? Builder.tx(k.t) : null; }, d = el('span'); for (const k in kit.colours) { const s = el('span', 'sprsw'); s.style.background = v.colour?.c?.[k] || '#999'; d.appendChild(s); } d.append(' ' + ({ insect: ['body', 'rear', 'head', 'arms', 'legs', 'shell', 'wings'], mech: ['base', 'trunk', 'head', 'arms', 'weapon', 'back'] }[kit.id] || ['body', 'legs', 'head', 'horns', 'tail', 'back', 'coat']).map(nm).filter(Boolean).join(' · ')); return d; },
          edit: (v, c, set) => {
            const kit = CRE.kitOf(v), box = el('div', 'cregrid'), put = (k, n) => { const x = MAKER.copy(v); delete x._docs; x[k] = n; set(x); };
            for (const pl of kit.places) { const l = el('label', 'small'); l.append(el('span', 'dim', Builder.tx(pl.t) + ' '), PX.sel(pl.kinds.map(k => [k.id, Builder.tx(k.t)]), v[pl.id]?.k || pl.kinds[0].id, 'mk#cre#pl#' + pl.id, (id) => { const kd = pl.kinds.find(k => k.id === id); put(pl.id, { k: id, p: KIT.params(kd, c) }); })); box.appendChild(l); }
            for (const k in kit.colours) { const l = el('label', 'small'), i = el('input'); i.type = 'color'; i.value = v.colour?.c?.[k] || '#999999'; i.dataset.key = 'mk#cre#col#' + k; i.onchange = () => { const n = MAKER.copy(v.colour); n.c[k] = i.value; delete n.name; put('colour', n); }; l.append(el('span', 'dim', Builder.tx(kit.colours[k]) + ' '), i); box.appendChild(l); }
            box.appendChild(el('div', 'small dim', tx('The shapes themselves (longer, thicker…) are changed on its card afterwards: "Make it with shapes".', 'Las formas en sí (más largas, más gruesas…) se cambian después en su tarjeta: "Hacerlo con formas".'))); return box;
          } },
        Object.assign(one('size', ['Size', 'Tamaño'], CRE.SIZES, { roll: (x, c) => ({ id: x.id, j: Math.round(c.num(0.82, 1.2) * 100) / 100 }), set: (n) => ({ id: n, j: 1 }), w: (q, c) => (CRE.build(c.res.art) === 'insect' && q.v > 1 && c.strange < 0.5 ? 0.3 : 1) * (c.opt.role === 'ride' && q.v < 0.9 ? 0 : c.opt.role === 'pet' && q.v > 2 ? 0.25 : 1) }), {
          edit: (v, c, set) => { const o = CRE.num(c.res, c.opt), b = el('div', 'whrow'), own = v.own || {}; b.append(PX.sel(CRE.SIZES.map(x => [x.id, Builder.tx(x.t)]), v.id, 'mk#cre#size', (n) => set({ id: n, j: 1 }))); for (const [f, en, es] of [['size', 'body size', 'tamaño'], ['health', 'health', 'salud'], ['speed', 'speed', 'velocidad'], ['power', 'blow', 'golpe']]) b.append(el('span', 'small' + (own[f] !== undefined ? '' : ' dim'), tx(en, es)), AR.num(o[f], '', 'mk#cre#own#' + f, (x) => { const n = Object.assign({}, own); if (x === '' || !(+x > 0)) delete n[f]; else n[f] = +x; set(Object.assign(MAKER.copy(v), { own: n })); }, '62px')); return b; } }),
        one('life', ['What it eats', 'Qué come'], CRE.LIFE, { w: (q, c) => { const s = CRE.by(CRE.SIZES, c.res.size?.id)?.v || 1, hd = c.res.art?.head?.k; if (!!q.mech !== !!c.res.art?.base) return 0; return (q.small && s > 1 ? 0.1 : 1) * (hd === 'wolf' || hd === 'jaws' ? (q.hunter ? 3 : 0.4) : hd === 'muzzle' || hd === 'trunk' ? (q.hunter ? 0.1 : 2) : 1) * (c.opt.role === 'farm' ? (q.hunter ? 0.1 : 2) : c.opt.role === 'fight' && q.hunter ? 2 : 1); } }),
        one('temper', ['Temper', 'Carácter'], CRE.TEMPER, { w: (q, c) => ({ farm: { tame: 4, fierce: 0.1, ghost: 0 }, pet: { tame: 3, clever: 3, fierce: 0.1, ghost: 0.2 }, fight: { fierce: 2, clever: 2, shy: 0.1, tame: 0.4 }, ride: { shy: 0.2, fierce: 0.3 } }[c.opt.role]?.[q.id] ?? 1) }),
        { id: 'gifts', t: ['What makes it special', 'Qué la hace especial'], roll: (c) => CRE.rollGifts(c), show: (v) => { const d = el('div'); for (const g of v || []) { const x = CRE.by(CRE.GIFTS, g.id), w = x?.what?.find(q => q[0] === g.what); d.appendChild(el('div', '', '＋ ' + Builder.tx(x.t) + (w ? ': ' + w[PXL() + 1] : ''))); } return v?.length ? d : '—'; },
          edit: (v, c, set) => { const b = el('div'); b.appendChild(CRE.editList('gift', CRE.GIFTS, v.map(g => g.id), (ids) => set(ids.map(id => v.find(g => g.id === id) || { id, ...(CRE.by(CRE.GIFTS, id).what ? { what: CRE.by(CRE.GIFTS, id).what[0][0] } : {}) })), 5)); v.forEach((g, i) => { const x = CRE.by(CRE.GIFTS, g.id); if (x.what) { const r = el('div', 'whrow'); r.append(el('span', 'small', Builder.tx(x.t)), PX.sel(x.what.map(w => [w[0], w[PXL() + 1]]), g.what, 'mk#cre#what#' + g.id, (n) => { const l = MAKER.copy(v); l[i].what = n; set(l); })); b.appendChild(r); } }); return b; } },
        { id: 'weak', t: ['Its weak side', 'Su punto débil'], roll: (c) => CRE.rollWeak(c), show: (v) => (v || []).map(id => '－ ' + Builder.tx(CRE.by(CRE.WEAK, id).t)).join('  ') || tx('none', 'ninguno'), edit: (v, c, set) => CRE.editList('weak', CRE.WEAK, v, set, 4) },
        { id: 'yield', t: ['What it gives when butchered', 'Lo que da al despiezarla'], follow: true, roll: (c) => CRE.yieldOf(c.res, CRE.num(Object.assign({}, c.res, { yield: { items: [] } }), c.opt)), show: (v, c) => { const o = CRE.num(c.res, c.opt), y = v || o.yield; return CRE.yieldText(y, o) + (y.blood ? '' : tx(' · it does not bleed', ' · no sangra')) + (y.rots === false ? tx(' · its body does not rot', ' · su cuerpo no se pudre') : ''); }, edit: (v, c, set) => CRE.yieldEdit(v, c, set) },
        { id: 'home', t: ['Where it lives', 'Dónde vive'], roll: (c) => { const f = c.pick(CRE.HOME, h => (h.w || 1) * CRE.fit(c, h.tags, 0.25)), near = CRE.HOME.filter(h => h.id !== f.id && Math.abs(h.temp[0] - f.temp[0]) < 24); return { list: [f.id, ...c.sample(near, c.int(0, 2), h => (h.w || 1) * (0.4 + (h.tags.some(k => f.tags.includes(k)) ? 1 : 0))).map(h => h.id)] }; }, show: (v) => v.list.length ? v.list.map(id => Builder.tx(CRE.by(CRE.HOME, id).t)).join(', ') : tx('nowhere: only traders bring it', 'en ningún sitio: solo la traen comerciantes'), edit: (v, c, set) => CRE.editList('home', CRE.HOME, v.list, (l) => set({ list: l }), 11) },
        { id: 'voice', t: ['Its voice', 'Su voz'], roll: (c) => { const b = CRE.build(c.res.art), s = CRE.by(CRE.SIZES, c.res.size?.id)?.v || 1, ok = CRE.VOICES.filter(v => v[3].split(' ').includes(b)), inSize = (l) => l.filter(v => s >= v[4] && s <= v[5]), fit = inSize(ok).length ? inSize(ok) : inSize(CRE.VOICES.filter(v => !/^(Goose|Duck|Chicken|Megascarab|Cobra|Spelopede|BigInsect|Mech_.*)$/.test(v[0]))); return (c.pick(fit.length ? fit : CRE.VOICES))[0]; }, show: (v) => { const x = CRE.VOICES.find(q => q[0] === v); return tx('like a ', 'como: ') + (x ? x[PXL() + 1] : v); }, edit: (v, c, set) => PX.sel(CRE.VOICES.map(x => [x[0], x[PXL() + 1]]), v, 'mk#cre#voice', set) },
        { id: 'name', t: ['Name', 'Nombre'], roll: (c) => CRE.rollName(c), show: (v) => el('b', '', v[PXL() ? 'es' : 'en']), edit: (v, c, set) => { const b = el('div', 'whrow'); b.append(el('span', 'small', 'English'), PX.txt(v.en, '', 'mk#cre#nameEn', (x) => x && set({ en: x, es: v.es === v.en ? x : v.es }), '170px'), el('span', 'small', 'Español'), PX.txt(v.es, '', 'mk#cre#nameEs', (x) => x && set({ en: v.en, es: x }), '170px')); return b; } },
        { id: 'text', t: ['What is told about it', 'Lo que se cuenta de ella'], follow: true, roll: (c) => CRE.text(c), show: (v) => v?.[PXL() ? 'es' : 'en'] || '—', edit: (v, c, set) => { const b = el('div'); for (const k of ['en', 'es']) { const a = el('textarea'); a.rows = 3; a.style.width = '100%'; a.value = v[k]; a.dataset.key = 'mk#cre#text#' + k; a.onchange = () => set(Object.assign({}, v, { [k]: a.value })); b.append(el('div', 'small dim', k === 'en' ? 'English' : 'Español'), a); } return b; } },
      ],
      points: (res, st) => { const o = CRE.num(res, st.opt), good = Math.round((o.gifts.reduce((a, x) => a + x.d.v, 0) + (o.temper.train === 'Advanced' ? 0.6 : 0)) * 10) / 10, bad = Math.round((o.weak.reduce((a, w) => a + w.v, 0) + o.wild * 1.2) * 10) / 10; return { good, bad, cls: good > bad + 2.6 ? 'bad' : '', text: good > bad + 2.6 ? tx('a lot for so little: another weak side, or wilder', 'mucho por muy poco: otro punto débil, o más salvaje') : tx('its price and its wildness pay for the rest', 'su precio y su salvajismo pagan el resto') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'); g.append(CRE.pic(res, 'side', 96), CRE.pic(res, 'front', 60)); d.append(el('b', '', res.name[PXL() ? 'es' : 'en']), g, el('div', 'small dim', `${Builder.tx(CRE.by(CRE.SIZES, res.size.id).s || CRE.by(CRE.SIZES, res.size.id).t)} · ${res.gifts.map(x => Builder.tx(CRE.by(CRE.GIFTS, x.id).t)).join(', ')}`)); return d; },
      make: (res, st) => CRE.make(res, st),
    };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  xml(dn, kind, res, o, tex, eggs, flesh, ns) {
    const y = o.yield, per = (n) => Math.max(1, Math.round(n / o.size)); // the game multiplies meat and leather by the size of the body
    const e = Builder.xmlEsc, small = o.size < 0.6, V = res.voice, eat = o.B.body === 'Bird' ? 'Bird_Eat' : /^BeetleLike/.test(o.B.body) ? 'Insectoid_Eat' : o.B.body === 'Snake' || o.B.body === 'TurtleLike' ? 'Reptile_Eat' : o.life.hunter ? (small ? 'PredatorSmall_Eat' : 'PredatorLarge_Eat') : small ? 'Rodent_Eat' : 'Herbivore_Eat', mech = !!o.B.mech, hit = mech ? (o.B.slash ? 'MechanoidSlash' : 'MechanoidBash') : small ? 'SmallScratch' : 'BigBash', put = (x, g) => typeof x === 'function' ? x(o, g, res) : x;
    const race = o.gifts.map(x => put(x.d.race, x.g)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i), comps = o.gifts.map(x => x.d.comps ? x.d.comps(o, x.g, res) : null).filter(Boolean), extra = o.gifts.map(x => x.d.extra).filter(Boolean);
    if (eggs) comps.push(`<li Class="CompProperties_EggLayer">\n        <eggUnfertilizedDef>${eggs}Unfertilized</eggUnfertilizedDef>\n        <eggFertilizedDef>${eggs}Fertilized</eggFertilizedDef>\n        <eggFertilizationCountMax>3</eggFertilizationCountMax>\n        <eggLayIntervalDays>${o.size < 0.5 ? 1.5 : Math.round(20 * (1.4 + o.size)) / 10}</eggLayIntervalDays>\n        <eggProgressUnfertilizedMax>0.5</eggProgressUnfertilizedMax>\n        <eggCountRange>1</eggCountRange>\n      </li>`);
    const leather = y.leather || null;
    const stats = { MoveSpeed: o.speed, MarketValue: o.price, ComfyTemperatureMin: o.tmin, ComfyTemperatureMax: o.tmax, FilthRate: small ? 1 : 8, Wildness: o.wild, ...(!y.meat ? { MeatAmount: 0 } : y.meatN ? { MeatAmount: per(y.meatN) } : {}), ...(!leather ? { LeatherAmount: 0 } : y.leatherN ? { LeatherAmount: per(y.leatherN) } : {}), ...o.stats };
    const stage = (def, age, voice) => `        <li>\n          <def>${def}</def>\n          <minAge>${age}</minAge>${voice ? ['Wounded', 'Death', 'Call', 'Angry'].map(k => `\n          <sound${k}>Pawn_${V}_${k === 'Wounded' && ['Spelopede', 'BigInsect'].includes(V) ? 'Pain' : k === 'Angry' && V.startsWith('Mech_') ? 'Call' : k}</sound${k}>`).join('') : ''}\n        </li>`;
    const bones = { Bird: 'Chicken/Dessicated_Chicken', Snake: 'Cobra/Dessicated_Cobra', BeetleLike: 'Megascarab/Dessicated_Megascarab', BeetleLikeWithClaw: 'Megascarab/Dessicated_Megascarab', MechArms: 'Megascarab/Dessicated_Megascarab', MechFeet: 'Megascarab/Dessicated_Megascarab', TurtleLike: 'Tortoise/Dessicated_Tortoise' }[o.B.body] || (o.B.feet?.[2] === 'Scratch' ? (small ? 'Cat/Dessicated_Cat' : 'Warg/Dessicated_Warg') : small ? 'Hare/Dessicated_Hare' : o.size > 1.6 ? 'Muffalo/Dessicated_Muffalo' : 'Deer/Dessicated_DeerFemale');
    const look = (k) => { const d = Math.round(o.draw * k * 100) / 100; return `      <li>\n        <bodyGraphicData>\n          <texPath>${tex}</texPath>\n          <drawSize>${d}</drawSize>\n        </bodyGraphicData>\n        <dessicatedBodyGraphicData>\n          <texPath>Things/Pawn/Animal/${bones}</texPath>\n          <drawSize>${d}</drawSize>\n        </dessicatedBodyGraphicData>\n      </li>`; };
    return `  <ThingDef ParentName="AnimalThingBase">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>
    <statBases>
${Object.entries(stats).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </statBases>
    <race>
      <body>${o.B.def || o.B.body}</body>${mech ? '\n      <hasGenders>false</hasGenders>' : ''}${o.life.herd ? '\n      <herdAnimal>true</herdAnimal>' : ''}${o.life.hunter ? `\n      <predator>true</predator>\n      <maxPreyBodySize>${Math.round(o.size * (o.life.small ? 0.5 : o.life.herd ? 1.4 : 1) * 100) / 100}</maxPreyBodySize>` : ''}
      <baseBodySize>${o.size}</baseBodySize>
      <baseHealthScale>${o.health}</baseHealthScale>
      <baseHungerRate>${o.hunger}</baseHungerRate>
      <foodType>${o.life.food}</foodType>${leather ? `\n      <leatherDef>${leather}</leatherDef>` : ''}${y.blood === 'Filth_Blood' ? '' : y.blood ? `\n      <bloodDef>${y.blood}</bloodDef>` : `\n      ${y.of === 'machine' ? '<bloodDef>Filth_MachineBits</bloodDef>' : '<bloodDef IsNull="True" />'}\n      <bloodSmearDef IsNull="True" />\n      <bleedRateFactor>0</bleedRateFactor>`}${flesh ? `\n      <fleshType>${flesh}</fleshType>` : ''}${!y.meat ? '\n      <hasMeat>false</hasMeat>' : y.of === 'insect' ? '\n      <useMeatFrom>Megaspider</useMeatFrom>' : ''}
      <trainability>${o.temper.train}</trainability>
${eggs || mech ? '' : `      <gestationPeriodDays>${o.gest}</gestationPeriodDays>\n`}${small && !eggs && !mech ? '      <litterSizeCurve>\n        <points>\n          <li>(0.5, 0)</li>\n          <li>(1, 1)</li>\n          <li>(3, 0.6)</li>\n          <li>(3.5, 0)</li>\n        </points>\n      </litterSizeCurve>\n' : ''}      <lifeExpectancy>${o.years}</lifeExpectancy>
      <manhunterOnDamageChance>${o.temper.mad}</manhunterOnDamageChance>
      <manhunterOnTameFailChance>${Math.round(o.temper.mad * 10) / 100}</manhunterOnTameFailChance>${race.map(x => '\n      ' + x).join('')}${o.home.length ? `\n      <wildBiomes>\n${o.home.map((h, i) => `        <${h.id}>${Math.max(0.01, Math.round(o.common * (i ? 0.6 : 1) * 100) / 100)}</${h.id}>`).join('\n')}\n      </wildBiomes>` : ''}
      <lifeStageAges>
${mech ? stage('AnimalAdult', 0, true) : `${stage('AnimalBaby', 0)}
${stage('AnimalJuvenile', small ? 0.1 : 0.25)}
${stage('AnimalAdult', small ? 0.22 : Math.round(Math.min(1.2, 0.35 + 0.15 * o.size) * 100) / 100, true)}`}
      </lifeStageAges>
      <soundMeleeHitPawn>Pawn_Melee_${hit}_HitPawn</soundMeleeHitPawn>
      <soundMeleeHitBuilding>Pawn_Melee_${hit}_HitBuilding</soundMeleeHitBuilding>
      <soundMeleeMiss>Pawn_Melee_${hit}_Miss</soundMeleeMiss>
      <soundEating>${eat}</soundEating>
    </race>
${y.items.length ? `    <butcherProducts>\n${y.items.map(i => `      <${i.d}>${i.n}</${i.d}>`).join('\n')}\n    </butcherProducts>\n` : ''}    <tradeTags>
      <li>${o.life.hunter || o.wild > 0.6 ? 'AnimalFighter' : small ? 'AnimalUncommon' : 'AnimalFarm'}</li>
    </tradeTags>
    <tools>
${o.tools.map(t => `      <li>\n        <label>${t.label[0]}</label>\n        <capacities>\n          <li>${t.cap}</li>\n        </capacities>\n        <power>${t.power}</power>\n        <cooldownTime>${t.cool}</cooldownTime>${t.group ? `\n        <linkedBodyPartsGroup>${t.group}</linkedBodyPartsGroup>` : ''}${t.always || t.group === 'HeadAttackTool' ? '\n        <ensureLinkedBodyPartsGroupAlwaysUsable>true</ensureLinkedBodyPartsGroupAlwaysUsable>' : ''}${t.chance !== 1 ? `\n        <chanceFactor>${t.chance}</chanceFactor>` : ''}${extra.length && !t.always ? `\n        <extraMeleeDamages>\n${extra.map(x => `          <li>\n            <def>${x[0]}</def>\n            <amount>${x[1]}</amount>\n            <chance>${x[2]}</chance>\n          </li>`).join('\n')}\n        </extraMeleeDamages>` : ''}\n      </li>`).join('\n')}
    </tools>${comps.length ? `\n    <comps>\n${comps.map(x => '      ' + x).join('\n')}\n    </comps>` : ''}${ns ? `\n    <modExtensions>\n      <!-- its body does not rot: it only wears away outdoors, like a mechanoid's -->\n      <li Class="${ns}.ModExtension_StudioNoRot" />\n    </modExtensions>` : ''}
  </ThingDef>

  <PawnKindDef ParentName="AnimalKindBase">
    <defName>${kind}</defName>
    <label>${e(res.name.en)}</label>
    <race>${dn}</race>
    <combatPower>${o.combat}</combatPower>
    <ecoSystemWeight>${Math.round(Math.max(0.1, 0.45 * o.size ** 0.8) * 100) / 100}</ecoSystemWeight>
    <wildGroupSize>${o.group}</wildGroupSize>
    <lifeStages>
${mech ? look(1) : `${look(0.55)}
${look(0.78)}
${look(1)}`}
    </lifeStages>
  </PawnKindDef>`;
  },
  eggXml(egg, kind, name, col, nutrition) {
    const c = `(${SH.rgb(col).map(Math.round).join(', ')})`, e = Builder.xmlEsc;
    return `  <ThingDef ParentName="EggUnfertBase">
    <defName>${egg}Unfertilized</defName>
    <label>${e(name)} egg (unfert.)</label>
    <description>An unfertilized ${e(name)} egg. It can be eaten raw, but it is much better cooked.</description>
    <graphicData>
      <color>${c}</color>
    </graphicData>
    <statBases>
      <Nutrition>${nutrition}</Nutrition>
      <MarketValue>${Math.round(nutrition * 32)}</MarketValue>
    </statBases>
  </ThingDef>

  <ThingDef ParentName="EggFertBase">
    <defName>${egg}Fertilized</defName>
    <label>${e(name)} egg (fert.)</label>
    <description>A fertilized ${e(name)} egg. If all goes well, it will hatch. It can be eaten raw, but it is much better cooked.</description>
    <graphicData>
      <color>${c}</color>
    </graphicData>
    <statBases>
      <Nutrition>${nutrition}</Nutrition>
      <MarketValue>${Math.round(nutrition * 32)}</MarketValue>
    </statBases>
    <comps>
      <li Class="CompProperties_Hatcher">
        <hatcherDaystoHatch>${nutrition > 0.4 ? 5 : 3.5}</hatcherDaystoHatch>
        <hatcherPawn>${kind}</hatcherPawn>
      </li>
    </comps>
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), taken = new Set((Overview.nodes || []).map(n => n.defName)), N = Builder.camel(res.name.en); let dn = `${P}_${N}`; for (let i = 2; taken.has(dn); i++) dn = `${P}_${N}${Builder.nth(i)}`;
    const o = CRE.num(res, st.opt), kind = dn + 'Kind', base = dn.slice(P.length + 1), eggs = !o.B.mech && o.gifts.some(x => x.d.id === 'egg') ? `${P}_Egg${base}` : null;
    const pic = await SPR.save(CRE.kitOf(res.art), res.art, {}, `Things/${P}/Animals/${base}`, { seed: st.seed, theme: st.theme, strange: st.strange }), nut = Math.round(CRE.cl(0.25 * o.size ** 0.5, 0.15, 0.9) * 100) / 100;
    const y = o.yield = MAKER.copy(o.yield), flesh = y.blood ? (y.of === 'insect' && CRE.kitOf(res.art).id === 'insect' ? 'Insectoid' : null) : await CRE.dryFlesh(P, y.of === 'machine', taken); if (o.B.mech) o.B.def = await CRE.mechBody(P, o.B.body, taken); for (const i of y.items) if (i.own) { i.d = await CRE.ownBone(P, taken); }
    const ns = y.rots === false ? await StudioEventsUI.namespace() : null;
    y.items = y.items.filter((i, k, a) => a.findIndex(q => q.d === i.d) === k); // one line for each thing
    await Builder.addDefs('Animals', [CRE.xml(dn, kind, res, o, pic.tex, eggs, flesh, ns), ...(eggs ? [CRE.eggXml(eggs, kind, res.name.en, res.art.colour?.c?.under || '#e8dcc0', nut)] : [])]); await Builder.afterChange(dn);
    const es = { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es, [kind + '.label']: res.name.es }; o.tools.forEach((t, i) => { es[`${dn}.tools.${i}.label`] = t.label[1]; });
    if (eggs) Object.assign(es, { [eggs + 'Unfertilized.label']: `huevo de ${res.name.es} (sin fecundar)`, [eggs + 'Unfertilized.description']: `Un huevo sin fecundar de ${res.name.es}. Se puede comer crudo, pero está mucho mejor cocinado.`, [eggs + 'Fertilized.label']: `huevo de ${res.name.es} (fecundado)`, [eggs + 'Fertilized.description']: `Un huevo fecundado de ${res.name.es}. Si todo va bien, nacerá una cría. Se puede comer crudo, pero está mucho mejor cocinado.` });
    if (o.gifts.some(x => /packAnimal/.test(x.d.race))) await LIFE.packPics(pic.tex);
    for (const x of o.gifts) if (x.d.after) { await Builder.select(dn); await x.d.after(x.g); }
    if (ns) await StudioEventsUI.build();
    if (st.opt.evolve && !o.B.mech) { await Builder.select(dn); await LIFE.evolveThis(); await StudioEventsUI.build(); }
    await SENT.setSpanish(es); return dn;
  },
};
MAKER.recipes.push(CRE.recipe());
// the same on the card of any animal or people
window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.noRot = {
  has: () => !!PX.ext(PX.el(), 'ModExtension_StudioNoRot'), add: () => PX.addExt('ModExtension_StudioNoRot'),
  render(card) {
    const c = PX.ext(PX.el(), 'ModExtension_StudioNoRot'); if (!c) return; PX.help(card, CRE.ROT_T().replace(/^(Without the tick|Sin la marca) (\S)/, (m, a, b) => b.toUpperCase()));
    const x = el('button', 'mini', PX.tx('let it rot again', 'que vuelva a pudrirse')); x.dataset.key = 'nr#off'; x.onclick = () => PX.set(c.P.slice(0, -1), ''); card.appendChild(x);
  },
};
window.BUILD_CAPS.push({ id: 'noRot', g: 'butcher', special: 'noRot', t: ['Its body does not rot (like a mechanoid\'s)', 'Su cuerpo no se pudre (como el de un mecanoide)'], kinds: ['animal', 'race'] });
