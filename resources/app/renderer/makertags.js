// TAGS: words about a thing ("fire", "cold", "scary"), found by reading its name, its description and what it changes.
// The makers use them for themes ("swamp" makes poison, water and plants more likely) and to give a race weak points that
// answer its strong ones ("sees in the dark" <-> "hurt by sunlight"). Pools can use them too (goes with / never with).
'use strict';

const TAGS = {
  // tag: [icon, name en, name es, words that mean it (a pattern, English and Spanish)]
  T: {
    fire: ['🔥', 'fire', 'fuego', /\bfire|flame|flamm|burn|heat\b|hot\b|lava|ember|\bash\b|scorch|incendi|fuego|llama|ardi|brasa|ceniz|quema|calor/i],
    cold: ['❄', 'cold', 'frío', /cold|frost|\bice|icy|snow|freez|winter|hypotherm|mintemp|comfytemperaturemin|frio|frío|hielo|nieve|helad|invierno|glaci/i],
    water: ['💧', 'water', 'agua', /water|swim|aqua|\bsea\b|ocean|\bfish|gill|webbed|rain|river|\bagua|nadar|\bmar\b|oc[eé]ano|\bpez|peces|lluvia|r[ií]o\b|acu[aá]t/i],
    plant: ['🌿', 'plants', 'plantas', /plant|leaf|leaves|flower|root|wood|tree|forest|photosynth|vegeta|sprout|hoja|flor|ra[ií]z|bosque|[aá]rbol|selva|jungle|jungla|savia/i],
    fungus: ['🍄', 'fungus', 'hongos', /fung|mushroom|spore|mycel|\bmold|hongo|seta|espora|micel|moho/i],
    poison: ['☠', 'poison', 'veneno', /poison|venom|toxi|pollut|acid|waste|\btox|venen|t[oó]xic|[aá]cid|contamin|residuo/i],
    dark: ['🌑', 'dark', 'oscuridad', /\bdark|night|shadow|\bcave|undergr|tunnel|dirtmole|light sensitiv|uvsens|noct|oscur|noche|sombra|cueva|subterr|t[uú]nel/i],
    sun: ['☀', 'sun and light', 'sol y luz', /sunlight|\bsun\b|\blight\b|bright|solar|desert|\buv|radian|\bsol\b|\bluz|brillo|desierto|solar/i],
    blood: ['🩸', 'blood', 'sangre', /blood|hemogen|vampir|sangu|bleed|sangre|sangrad/i],
    mind: ['🔮', 'mind powers', 'poderes mentales', /psych|psyli|mind\b|telepat|mental power|psíqu|ps[ií]quic|mente\b/i],
    beast: ['🐾', 'beasts', 'bestias', /beast|animal|\bfur|furry|\btail|\bpaw|claw|fang|\bwild|yttak|wolf|\bcat\b|\bbear|bestia|pelaje|\bcola\b|garra|colmillo|salvaj|lobo|\bgato|\boso/i],
    insect: ['🐞', 'insects', 'insectos', /insect|\bbug\b|chitin|hive|antenna|mandible|spider|insecto|bicho|quitina|colmena|ara[ñn]a/i],
    reptile: ['🦎', 'reptiles', 'reptiles', /reptil|scale[sd]?\b|scaly|lizard|snake|dragon|draco|\bdrak|saur|escama|lagart|serpiente|drag[oó]n/i],
    bird: ['🕊️', 'wings and air', 'alas y aire', /\bwing|feather|\bfly|flight|bird|avian|\bwind\b|\bsky\b|\bala\b|\balas\b|pluma|volar|vuelo|p[aá]jaro|\bave\b|viento|cielo/i],
    machine: ['⚙', 'machines', 'máquinas', /machine|mech|robot|android|synth|cyber|metal|electric|\bemp\b|m[aá]quina|rob[oó]t|androide|cibern|el[eé]ctri/i],
    stone: ['⛰️', 'stone', 'piedra', /stone|\brock|mountain|mining|\bmine\b|\bdig|earth\b|crystal|piedra|roca|monta[ñn]a|miner[ií]a|cavar|tierra|cristal/i],
    strong: ['💪', 'strength', 'fuerza', /strong melee|melee damage|meleedamage|robust|hulk|tough|\bbrute|muscle|power(ful)? (?:fist|hit)|strength|armor|fuerte|fuerza|robust|musc|armadura|duro\b/i],
    fast: ['💨', 'speed', 'velocidad', /movespeed|\bfast walk|quick|\bfast\b|\bspeed|\brun|jump|longjump|swift|veloc|r[aá]pid|\bsalt|corr/i],
    smart: ['🧠', 'learning', 'saber', /intellect|learning|research|smart|clever|genius|scholar|crafting|inteli|aprend|investig|listo|sabio|genio/i],
    social: ['💬', 'charm', 'encanto', /social|beaut|pretty|charm|voice|libido|\blove|highmate|\bkind|negotiat|tradeprice|belleza|guap|encanto|voz\b|amor|amable/i],
    calm: ['🧘', 'calm', 'calma', /dead ?calm|\bcalm|optimis|sanguine|\bhappy|mood_opt|mood_sang|serene|mentalbreak|calma|optimist|feliz|seren/i],
    fierce: ['⚔', 'war', 'guerra', /aggress|kill ?thirst|violen|warcall|\bwar\b|rage|fierce|hussar|soldier|shooting|melee\b|combat|pain|agresi|guerra|furia|rabia|fiero|soldado|comba/i],
    heal: ['❤', 'healing', 'curación', /heal|immun|regener|clot|disease|deathless|ageless|medic|cura|inmun|regener|m[eé]dic|enfermedad/i],
    food: ['🍖', 'food', 'comida', /digest|stomach|raw food|nutrition|hunger|cooking|\beat|\bfood|comida|est[oó]mago|hambre|cocina|\bcom[eo]n?\b|digest/i],
    sleep: ['💤', 'sleep', 'sueño', /sleep|\brest\b|deathrest|dream|tired|sue[ñn]o|dormi|descans|cansad/i],
    life: ['👶', 'children', 'hijos', /fertil|sterile|child|baby|pregnan|birth|growth|f[eé]rtil|hijo|beb[eé]|ni[ñn]|embaraz/i],
    space: ['🚀', 'space', 'espacio', /space|vacuum|\bstar|orbit|\bship|astr|espaci|vac[ií]o|estrella|[oó]rbita|\bnave/i],
    scary: ['👹', 'scary', 'terror', /horn|demon|devil|\bugly|horror|undead|\bdeath|ghoul|skull|monst|cuern|demonio|diabl|\bfeo|terror|muert|calaver/i],
    holy: ['✨', 'holy', 'sagrado', /holy|angel|celest|divin|\bhalo|sacred|\bgod|archite|santo|[aá]ngel|divin|sagrad|\bdios/i],
    drug: ['💊', 'drugs', 'drogas', /addict|dependen|chemical|\bdrug|alcohol|smokeleaf|psychite|go-?juice|wake-?up|luciferium|adicci|droga|dependenc/i],
    rusty: ['🔩', 'rusty and old', 'oxidado y viejo', /\brust|scrap|\bold\b|worn|junk|óxido|oxidad|\bviej|chatarra|gastad/i],
    royal: ['👑', 'royal', 'real', /royal|\bking|queen|crown|\bgold|noble|imperial|\breal\b|\breyes|\breina|corona|\boro\b|\bdorad/i],
    alien: ['👽', 'alien', 'alienígena', /alien|tentacle|flesh|eldritch|extraterrest|alien[ií]gena|tent[aá]cul|\bcarne viva/i],
    wood: ['🌲', 'wood', 'madera', /\bwood|timber|\blog\b|carpent|madera|tronco|\bmadero/i],
    bone: ['🦴', 'bone', 'hueso', /\bbone|skelet|\bhueso|esquelet|\bóseo/i],
    small: ['🐁', 'small and weak', 'pequeño y débil', /delicate|\bthin\b|frail|\bsmall|weak melee|fragile|\btiny|delgad|fr[aá]gil|peque[ñn]|d[eé]bil/i],
  },
  // a theme word pulls its neighbours too (how strongly 0..1)
  NEAR: {
    fire: { sun: .4, scary: .3, reptile: .3, fierce: .2 }, cold: { beast: .4, strong: .3 }, water: { cold: .2, food: .2 }, plant: { sun: .5, heal: .3, calm: .2 }, fungus: { dark: .7, poison: .6, plant: .3, food: .2 },
    poison: { reptile: .3, scary: .3, insect: .3 }, dark: { stone: .5, scary: .3, blood: .2 }, sun: { fire: .4, plant: .2, holy: .3 }, blood: { dark: .6, scary: .5, heal: .3 }, mind: { calm: .4, holy: .3, smart: .3 },
    beast: { food: .4, fast: .3, fierce: .3, strong: .2 }, insect: { stone: .3, food: .3, life: .3 }, reptile: { sun: .3, fierce: .2 }, bird: { fast: .6, small: .5 }, machine: { smart: .5, calm: .3 }, stone: { strong: .6, dark: .4 },
    strong: { fierce: .4, food: .2 }, fast: { bird: .2, small: .2 }, smart: { calm: .2 }, social: { calm: .3 }, calm: { social: .3 }, fierce: { strong: .4 }, heal: { calm: .2 }, food: {}, sleep: {}, life: { social: .3 }, space: { machine: .4, cold: .2 },
    scary: { fierce: .4, dark: .3 }, holy: { sun: .5, heal: .4, social: .2 }, drug: { fierce: .2 }, small: { fast: .3, smart: .3 },
  },
  // places and ideas that are not tags of things but mean several of them
  IDEAS: [
    [/swamp|marsh|\bbog\b|pantano|ci[eé]naga|marisma/i, { water: .9, poison: 1, plant: .6, fungus: .6, insect: .4 }], [/cave|cueva|underground|subterr/i, { dark: 1, stone: .9, fungus: .4 }],
    [/desert|desierto|dune|duna/i, { sun: 1, fire: .7, reptile: .4 }], [/tundra|arctic|[aá]rtic|polar/i, { cold: 1, beast: .5 }], [/volcan|volc[aá]n/i, { fire: 1, stone: .7 }], [/forest|bosque|jungle|selva|jungla/i, { plant: 1, beast: .7 }],
    [/vampir/i, { blood: 1, dark: 1, scary: .5 }], [/dragon|drag[oó]n/i, { reptile: 1, fire: .9, strong: .5, bird: .4 }], [/werewol|hombre lobo|licántrop/i, { beast: 1, dark: .7, fierce: .8 }], [/angel|[aá]ngel/i, { holy: 1, bird: .8 }], [/demon|devil|diabl|demonio|infern/i, { scary: 1, fire: .9 }],
    [/\bfae\b|fairy|\bhada|elf|elfo/i, { plant: .7, mind: .7, small: .7, social: .5 }], [/dwar[fv]|enano/i, { stone: 1, strong: .7, dark: .4 }], [/\borc|ogre|ogro|goblin|troll/i, { strong: 1, fierce: 1, scary: .6 }], [/pirat/i, { fierce: .8, water: .5, drug: .5 }], [/city|ciudad|urban/i, { smart: .6, social: .6, drug: .4 }],
    [/mermaid|sirena|merfolk/i, { water: 1, social: .7 }], [/zombi|undead|muerto/i, { scary: 1, poison: .5, dark: .5 }], [/nomad|n[oó]mad/i, { fast: .7, beast: .5, sun: .4 }], [/monk|monje/i, { calm: 1, mind: .7 }], [/storm|tormenta/i, { bird: .6, cold: .4, water: .5, machine: .3 }],
  ],
  // the other side of a strength: tag -> [tags its weak points should have]
  ANSWER: {
    dark: ['sun'], fire: ['cold', 'water'], cold: ['fire', 'sun'], strong: ['food', 'smart', 'fast', 'sleep'], fast: ['small', 'strong', 'food'], smart: ['strong', 'fierce', 'social', 'small'], social: ['fierce', 'strong'], mind: ['small', 'strong', 'sleep'],
    fierce: ['social', 'calm', 'smart'], calm: ['social', 'fierce'], heal: ['food', 'life', 'sleep'], blood: ['sun', 'food', 'fire'], plant: ['fire', 'cold', 'dark'], poison: ['social', 'heal'], beast: ['smart', 'social', 'fire'], bird: ['small', 'strong'], water: ['fire', 'fast'], stone: ['fast', 'sun'], insect: ['fire', 'social', 'life'], reptile: ['cold', 'sleep'], machine: ['social', 'water'], sleep: ['fierce', 'calm'], fungus: ['fire', 'sun'], holy: ['fierce', 'drug'], scary: ['social'], food: ['fast', 'small'],
  },
  name(tag) { const x = TAGS.T[tag]; return x ? Builder.tx([x[1], x[2]]) : tag; },
  icon(tag) { return TAGS.T[tag]?.[0] || '•'; },
  // the tags of a text (names count, long descriptions a little less: a word said twice is stronger)
  of(...texts) {
    const s = texts.filter(Boolean).join(' \n ');
    const res = [];
    for (const [k, x] of Object.entries(TAGS.T)) if (x[3].test(s)) res.push(k);
    return res;
  },
  // a gene: its name, what it changes, and only the first sentence of its description (the rest is history)
  ofGene(g) {
    const first = String(g.desc || '').split(/(?<=[.!?])\s/)[0];
    return TAGS.of(String(g.id).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'), g.label, first, Object.keys(g.off || {}).join(' '), Object.keys(g.fac || {}).join(' '), (g.abil || []).join(' '), (g.traits || []).join(' '));
  },
  /** Theme words ("swamp, fungus") -> Map tag -> how much (1 = said, less = a neighbour). Unknown words stay in `unknown`. */
  theme(text) {
    const m = new Map(), unknown = [];
    const add = (k, w) => m.set(k, Math.max(m.get(k) || 0, w));
    for (const word of String(text || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)) {
      let any = false;
      for (const [re, tags] of TAGS.IDEAS) if (re.test(word)) { any = true; for (const k in tags) add(k, tags[k]); }
      for (const k in TAGS.T) if (k === word.toLowerCase() || TAGS.name(k).toLowerCase() === word.toLowerCase() || TAGS.T[k][3].test(word)) { any = true; add(k, 1); }
      if (!any) unknown.push(word);
    }
    for (const [k, w] of [...m]) for (const n in TAGS.NEAR[k] || {}) add(n, w * TAGS.NEAR[k][n] * 0.8);
    m.unknown = unknown;
    return m;
  },
  // how well tags fit a theme: 0 nothing in common, about 1 for a hit
  fit(tags, theme) { let f = 0; if (theme) for (const k of tags || []) f = Math.max(f, theme.get(k) || 0); return f; },
};
