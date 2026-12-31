// THE WEAPON SET MAKER (plan 4, K1): "8 guns for a swamp tribe". One family of names, colours and pieces; from cheap to
// expensive; each gun is good at ONE thing and no two are alike. Its strength is measured against the game's own guns.
//   res = { maker, look, naming, g1..g10 }    a gun = { role, seed, nick: [en, es], word, own: { dmg, burst, range... } }
// Numbers and pictures are worked out from that (GUNS.num, GUNS.sprite), so a changed line never leaves old numbers behind.
'use strict';

const GUNS = {
  MAX: 10, game: null, cache: new Map(),
  lerp: (a, x) => Array.isArray(a) ? a[0] + (a[1] - a[0]) * x : a,
  // ------------------------------------------------------------------------------------------------ what a gun is good at
  // d = the distance it is made for; share = how much of a normal gun's damage it keeps (the rest is paid by what it does);
  // n = its numbers from the cheapest to the dearest; b = its bullet (x, fx: the Studio's projectile); art = the pieces of its picture
  ROLES: [
    { id: 'pistol', t: ['pistol', 'pistola'], good: ['quick to draw', 'se dispara enseguida'], tags: ['small', 'fast', 'royal'], w: 1.4, d: 12, share: 0.95, mass: [1, 1.4], tag: 'SimpleGun', tech: 'Gunsmithing', snd: 'Shot_Revolver',
      n: { range: [23.9, 27.9], burst: 1, between: 0, warm: [0.4, 0.25], acc: [0.82, 0.72, 0.42, 0.25], ap: [0.12, 0.2], stop: 1 }, art: { body: ['slide', 'wheel'], barrel: [['plain', 'heavy'], 0], mag: ['none'], stock: ['none'], fore: ['none'], sight: ['iron', 'none'] } },
    { id: 'spray', t: ['machine pistol', 'subfusil'], good: ['many bullets, up close', 'muchas balas, de cerca'], tags: ['fast', 'fierce', 'insect'], w: 1.3, d: 9, share: 1, mass: [2, 3], tag: 'IndustrialGunAdvanced', tech: 'BlowbackOperation', snd: 'Shot_MachinePistol',
      n: { range: [18.9, 23.9], burst: [3, 6], between: 6, warm: [0.9, 0.7], acc: [0.88, 0.66, 0.32, 0.16], ap: [0.09, 0.16], stop: 1 }, art: { body: ['block', 'slide', 'tube'], barrel: [['plain', 'shroud'], 0.1], mag: ['straight', 'drum', 'curved'], stock: ['none', 'folded', 'frame'], fore: ['post', 'none'] } },
    { id: 'rifle', t: ['rifle', 'fusil'], good: ['good at everything, best at nothing', 'cumple en todo'], tags: ['fierce', 'machine', 'wood'], w: 1.4, d: 20, share: 1, mass: [3, 4.2], tag: 'IndustrialGunAdvanced', tech: 'GasOperation', snd: 'Shot_AssaultRifle',
      n: { range: [28.9, 32.9], burst: [2, 3], between: 10, warm: [1.2, 0.95], acc: [0.6, 0.72, 0.66, 0.54], ap: [0.15, 0.25], stop: 1 }, art: { body: ['block', 'slim', 'wedge', 'bull'], barrel: [['plain', 'charge', 'shroud'], 0.5], mag: ['curved', 'straight', 'cell'], stock: ['solid', 'wood', 'frame'], fore: ['guard', 'none'] } },
    { id: 'reach', t: ['long rifle', 'rifle largo'], good: ['reaches very far', 'llega muy lejos'], tags: ['smart', 'calm', 'bird', 'dark'], w: 1.2, d: 38, share: 1, mass: [4, 5], tag: 'SniperRifle', tech: 'PrecisionRifling', snd: 'Shot_SniperRifle',
      n: { range: [39.9, 46.9], burst: 1, between: 0, warm: [3.4, 2.9], acc: [0.42, 0.66, 0.86, 0.9], ap: [0.3, 0.5], stop: 1.5 }, art: { body: ['slim', 'bull'], barrel: [['plain', 'twin', 'coils'], 1], mag: ['none', 'straight'], stock: ['cheek', 'wood', 'solid'], sight: ['scope'], muzzle: ['brake', 'quiet', 'none'], fore: ['legs', 'guard'] } },
    { id: 'stopper', t: ['shotgun', 'escopeta'], good: ['stops whoever comes close', 'frena a quien se acerca'], tags: ['strong', 'beast', 'wood', 'rusty'], w: 1.2, d: 7, share: 1, mass: [3, 4], tag: 'ShortShots', tech: 'Gunsmithing', snd: 'Shot_Shotgun',
      n: { range: [12.9, 16.9], burst: 1, between: 0, warm: [1.2, 0.9], acc: [0.82, 0.88, 0.74, 0.5], ap: [0.1, 0.18], stop: 4 }, art: { body: ['slim', 'tube', 'block'], barrel: [['twin', 'heavy', 'trumpet'], 0.35], mag: ['tubeMag', 'none', 'drum'], stock: ['wood', 'solid'], muzzle: ['none', 'ring'], fore: ['guard', 'none'] } },
    { id: 'storm', t: ['minigun', 'ametralladora'], good: ['a wall of bullets', 'un muro de balas'], tags: ['strong', 'machine', 'fierce'], w: 0.9, d: 16, share: 1.15, high: true, mass: [8, 10], tag: 'GunHeavy', tech: 'MultibarrelWeapons', snd: 'Shot_Minigun',
      n: { range: [26.9, 30.9], burst: [12, 25], between: 5, warm: [2.5, 2.2], acc: [0.2, 0.27, 0.25, 0.16], ap: [0.13, 0.2], stop: 1 }, art: { body: ['block'], barrel: [['many'], 0.6], mag: ['belt', 'drum'], stock: ['none', 'solid'], grip: ['two'], fore: ['none', 'post'] } },
    { id: 'blast', t: ['launcher', 'lanzagranadas'], good: ['explodes and hits groups', 'explota y alcanza a grupos'], tags: ['fire', 'strong', 'fierce'], w: 1, high: true, blast: [14, 26], mass: [4, 7], tag: 'GunHeavy', tech: 'GasOperation', snd: 'Shot_IncendiaryLauncher',
      n: { range: [23.9, 28.9], burst: 1, between: 0, warm: [3.4, 2.8], acc: [0.6, 0.6, 0.6, 0.6], ap: [0.15, 0.3], stop: 1.5, miss: 1.9, cool: [4.6, 3.8], radius: [1.5, 2.4] }, b: { dd: 'Bomb' }, shot: ['shell', 'rocket'], art: { body: ['tube', 'block'], barrel: [['heavy', 'trumpet'], 0.2], mag: ['drum', 'none'], muzzle: ['ring', 'none'], fore: ['post', 'none'] } },
    { id: 'fire', t: ['flamer', 'lanzallamas'], good: ['sets on fire', 'prende fuego'], tags: ['fire', 'sun', 'reptile'], w: 1, d: 9, share: 0.6, mass: [4, 6], tag: 'GunHeavy', tech: 'GasOperation', snd: 'FireSpew_Resolve',
      n: { range: [13.9, 17.9], burst: [2, 4], between: 9, warm: [1.4, 1.1], acc: [0.85, 0.75, 0.5, 0.3], ap: [0.05, 0.1], stop: 0.5 }, b: { dd: 'Flame', x: { trail: 'Fire', trailEvery: '3' }, fx: (l) => [{ kind: 'Fire', amount: (3 + 3 * l).toFixed(1), chance: '0.6' }] }, shot: ['fireball'], art: { barrel: [['shroud', 'trumpet', 'heavy'], 0.3], extra: ['tank', 'hose'], mag: ['none', 'cell'], sight: ['none', 'iron'] } },
    { id: 'pierce', t: ['piercer', 'perforador'], good: ['goes through several enemies in a line', 'atraviesa a varios en fila'], tags: ['machine', 'bone', 'smart', 'space'], w: 1, d: 25, share: 0.8, mass: [4, 5.5], tag: 'SniperRifle', tech: 'PrecisionRifling', snd: 'Shot_NeedleGun',
      n: { range: [31.9, 37.9], burst: 1, between: 0, warm: [2.4, 1.9], acc: [0.55, 0.7, 0.8, 0.74], ap: [0.4, 0.7], stop: 1 }, b: { x: (l) => ({ pierce: 'true', maxHits: String(Math.round(2 + 3 * l)), fullRange: 'true' }) }, shot: ['shard', 'arrow', 'beam'], art: { body: ['slim', 'wedge'], barrel: [['rails', 'coils', 'plain', 'horn'], 0.9], sight: ['scope', 'dot'], mag: ['cell', 'straight'] } },
    { id: 'beam', t: ['beam gun', 'arma de rayos'], good: ['hits the moment it fires', 'acierta en el mismo instante'], tags: ['space', 'smart', 'sun', 'holy'], w: 0.8, high: true, d: 25, share: 0.8, mass: [3, 4], tag: 'SpacerGun', tech: 'ChargedShot', snd: 'Shot_ChargeRifle',
      n: { range: [27.9, 32.9], burst: 1, between: 0, warm: [1.4, 1.1], acc: [0.7, 0.8, 0.8, 0.7], ap: [0.3, 0.45], stop: 0.5 }, b: { dd: 'Burn', glow: true, beam: true, x: { instant: 'true' } }, shot: ['beam'], art: { body: ['wedge', 'crystal', 'block'], barrel: [['coils', 'charge', 'rails'], 0.6], mag: ['cell'], stock: ['frame', 'solid', 'none'] } },
    { id: 'venom', t: ['toxin gun', 'arma tóxica'], good: ['poisons slowly', 'envenena poco a poco'], tags: ['poison', 'fungus', 'insect', 'plant', 'reptile'], w: 1, d: 16, share: 0.65, mass: [2, 3], tag: 'IndustrialGunAdvanced', tech: 'Gunsmithing', snd: 'Shot_ToxicNeedleGun', dlcSnd: 'Shot_NeedleGun', plainSnd: 'Shot_Autopistol',
      n: { range: [22.9, 27.9], burst: [1, 2], between: 14, warm: [1.1, 0.9], acc: [0.7, 0.75, 0.6, 0.4], ap: [0.2, 0.3], stop: 0.5 }, b: { dd: 'Stab', fx: (l) => [{ kind: 'Hediff', hediff: 'ToxicBuildup', amount: (0.05 + 0.05 * l).toFixed(2) }] }, shot: ['blob', 'shard'], art: { barrel: [['plain', 'horn', 'branch'], 0.5], mag: ['sac', 'cell'], extra: ['tank', 'none'], body: ['tube', 'slim', 'eyeBody'] } },
    { id: 'frost', t: ['frost gun', 'arma de escarcha'], good: ['freezes and slows', 'congela y frena'], tags: ['cold', 'water', 'space'], w: 0.9, d: 14, share: 0.65, mass: [3, 4], tag: 'IndustrialGunAdvanced', tech: 'GasOperation', snd: 'Shot_ChargeRifle',
      n: { range: [20.9, 25.9], burst: [1, 2], between: 12, warm: [1.2, 1], acc: [0.75, 0.76, 0.58, 0.4], ap: [0.1, 0.2], stop: 2 }, b: { dd: 'Frostbite', glow: true, fx: (l) => [{ kind: 'Hediff', hediff: 'Hypothermia', amount: (0.06 + 0.06 * l).toFixed(2) }] }, shot: ['shard', 'orb'], art: { barrel: [['coils', 'shroud', 'heavy'], 0.4], extra: ['tank', 'hose'], body: ['crystal', 'block', 'wedge'] } },
    { id: 'emp', t: ['pulse gun', 'arma de pulsos'], good: ['stuns machines', 'aturde a las máquinas'], tags: ['machine', 'smart', 'mind', 'space'], w: 0.7, d: 18, share: 0.55, mass: [3, 4], tag: 'IndustrialGunAdvanced', tech: 'MicroelectronicsBasics', snd: 'Shot_ChargeRifle',
      n: { range: [22.9, 27.9], burst: 1, between: 0, warm: [1.5, 1.2], acc: [0.7, 0.75, 0.65, 0.5], ap: [0.15, 0.25], stop: 1 }, b: { glow: true, fx: (l) => [{ kind: 'Damage', damage: 'EMP', amount: String(Math.round(12 + 16 * l)) }] }, shot: ['orb', 'beam'], art: { barrel: [['coils', 'rails', 'charge'], 0.4], muzzle: ['prongs', 'none'], mag: ['cell'] } },
    { id: 'chain', t: ['lightning gun', 'arma de relámpagos'], good: ['jumps from one enemy to the next', 'salta de un enemigo a otro'], tags: ['mind', 'holy', 'bird', 'space'], w: 0.8, high: true, d: 14, share: 0.6, mass: [3, 5], tag: 'SpacerGun', tech: 'ChargedShot', snd: 'Shot_ChargeRifle',
      n: { range: [19.9, 24.9], burst: 1, between: 0, warm: [1.6, 1.3], acc: [0.78, 0.78, 0.6, 0.4], ap: [0.2, 0.3], stop: 1 }, b: { dd: 'Burn', glow: true, fx: (l, dmg) => [{ kind: 'Chain', count: String(Math.round(2 + 2 * l)), radius: '5.9', then: [{ kind: 'Damage', damage: 'Burn', amount: String(Math.max(3, Math.round(dmg * 0.6))) }] }] }, shot: ['orb'], art: { body: ['crystal', 'wedge'], barrel: [['coils', 'rails'], 0.4], muzzle: ['prongs'], mag: ['cell', 'none'] } },
    { id: 'shove', t: ['thumper', 'cañón de golpe'], good: ['throws them back', 'los lanza hacia atrás'], tags: ['strong', 'stone', 'water', 'beast'], w: 0.9, d: 10, share: 0.7, mass: [4, 6], tag: 'ShortShots', tech: 'BlowbackOperation', snd: 'Shot_Shotgun',
      n: { range: [15.9, 19.9], burst: 1, between: 0, warm: [1.4, 1.1], acc: [0.85, 0.82, 0.6, 0.4], ap: [0.1, 0.15], stop: 3 }, b: { dd: 'Blunt', fx: (l) => [{ kind: 'Push', amount: String(Math.round(2 + 2 * l)) }] }, shot: ['shell', 'orb'], art: { barrel: [['trumpet', 'heavy'], 0.3], body: ['block', 'tube'], stock: ['solid', 'wood'], muzzle: ['ring', 'none'] } },
    { id: 'seeker', t: ['seeker', 'buscador'], good: ['its bullets follow the target', 'sus balas siguen al blanco'], tags: ['smart', 'insect', 'bird', 'mind'], w: 0.7, high: true, d: 25, share: 0.8, mass: [3, 4], tag: 'SpacerGun', tech: 'ChargedShot', snd: 'Shot_ChargeRifle',
      n: { range: [27.9, 32.9], burst: [1, 2], between: 14, warm: [1.8, 1.5], acc: [0.85, 0.88, 0.86, 0.82], ap: [0.15, 0.25], stop: 0.5 }, b: { speed: 38, x: { homing: 'true', trail: 'Glow', trailEvery: '2' } }, shot: ['bug', 'rocket', 'orb'], art: { sight: ['eye', 'dot', 'scope'], barrel: [['twin', 'charge', 'plain'], 0.5], mag: ['drum', 'cell'] } },
    { id: 'burstair', t: ['scatter gun', 'arma de metralla'], good: ['its bullet splits in the air', 'su bala se parte en el aire'], tags: ['fierce', 'bone', 'plant', 'insect'], w: 0.7, d: 12, share: 0.95, mass: [3, 5], tag: 'ShortShots', tech: 'GasOperation', snd: 'Shot_Shotgun',
      n: { range: [18.9, 22.9], burst: 1, between: 0, warm: [1.5, 1.2], acc: [0.8, 0.8, 0.6, 0.4], ap: [0.12, 0.2], stop: 1 }, pieces: 3, b: { x: { splitCount: '3', splitAt: '0.35', splitSpread: '14' } }, shot: ['blade', 'shard', 'bullet'], art: { barrel: [['trumpet', 'twin', 'heavy'], 0.4], mag: ['drum', 'top'], body: ['block', 'tube'] } },
    { id: 'fear', t: ['fear gun', 'arma del miedo'], good: ['makes them run away', 'los hace huir'], tags: ['scary', 'dark', 'mind', 'blood'], w: 0.6, odd: 0.25, d: 14, share: 0.6, mass: [3, 4], tag: 'SpacerGun', tech: 'ChargedShot', snd: 'Shot_ChargeRifle',
      n: { range: [19.9, 24.9], burst: 1, between: 0, warm: [1.7, 1.4], acc: [0.75, 0.76, 0.6, 0.4], ap: [0.1, 0.2], stop: 1 }, b: { glow: true, fx: (l) => [{ kind: 'MentalState', mentalState: 'PanicFlee', chance: (0.15 + 0.15 * l).toFixed(2), who: 'People' }] }, shot: ['orb', 'shard'], art: { body: ['skullBody', 'eyeBody', 'tube'], barrel: [['horn', 'trumpet', 'coils'], 0.4], muzzle: ['jaws', 'none'] } },
    { id: 'smoke', t: ['smoke gun', 'arma de humo'], good: ['blinds with smoke', 'ciega con humo'], tags: ['dark', 'fire', 'fungus', 'rusty'], w: 0.6, d: 14, share: 0.5, mass: [2, 4], tag: 'SimpleGun', tech: 'Gunsmithing', snd: 'Shot_IncendiaryLauncher',
      n: { range: [21.9, 26.9], burst: 1, between: 0, warm: [1.8, 1.5], acc: [0.7, 0.75, 0.65, 0.5], ap: [0.08, 0.12], stop: 1 }, b: { dd: 'Blunt', fx: (l) => [{ kind: 'Gas', gas: 'BlindSmoke', radius: (1.9 + 1.5 * l).toFixed(1) }] }, shot: ['shell', 'fireball'], art: { barrel: [['heavy', 'trumpet'], 0.2], extra: ['tank', 'none'], body: ['tube', 'wheel'] } },
    { id: 'hive', t: ['hive gun', 'arma colmena'], good: ['now and then a bug comes out and fights for you', 'a veces sale un bicho que pelea por ti'], tags: ['insect', 'alien', 'scary', 'life'], w: 0.6, odd: 0.45, high: true, d: 14, share: 0.6, mass: [3, 5], tag: 'none', tech: 'GasOperation', snd: 'Shot_Autopistol',
      n: { range: [18.9, 23.9], burst: [1, 2], between: 14, warm: [1.5, 1.3], acc: [0.75, 0.75, 0.55, 0.35], ap: [0.1, 0.2], stop: 1 }, b: { dd: 'Stab', fx: (l) => [{ kind: 'SpawnCreature', pawnKind: 'Megascarab', count: '1', chance: (0.04 + 0.04 * l).toFixed(2) }] }, shot: ['bug'], art: { mag: ['sac', 'drum'], body: ['eyeBody', 'tube'], barrel: [['horn', 'branch', 'heavy'], 0.3], extra: ['none'] } },
  ],
  role: (id) => GUNS.ROLES.find(r => r.id === id) || GUNS.ROLES[2],

  // ------------------------------------------------------------------------------------------------ names
  NICKS: ['viper = víbora #reptile,poison', 'heron = garza #bird,water', 'toad = sapo #water,poison,small', 'leech = sanguijuela #blood,water', 'wasp = avispa #insect,fast', 'hornet = avispón #insect,fierce', 'mantis = mantis #insect,plant', 'spider = araña #insect,dark', 'moth = polilla #insect,dark,small', 'locust = langosta #insect,food',
    'wolf = lobo #beast,fierce', 'bear = oso #beast,strong', 'boar = jabalí #beast,strong', 'fox = zorro #beast,smart', 'lynx = lince #beast,fast', 'badger = tejón #beast,dark', 'bull = toro #beast,strong', 'hound = sabueso #beast,fast', 'crow = cuervo #bird,dark', 'owl = búho #bird,dark,smart', 'falcon = halcón #bird,fast', 'vulture = buitre #bird,scary',
    'lizard = lagarto #reptile,sun', 'dragon = dragón #reptile,fire,strong', 'crocodile = cocodrilo #reptile,water', 'thorn = espina #plant,fierce', 'nettle = ortiga #plant,poison', 'ivy = hiedra #plant', 'oak = roble #plant,strong,wood', 'root = raíz #plant,wood', 'spore = espora #fungus', 'amanita = amanita #fungus,poison', 'mould = moho #fungus,rusty',
    'ember = brasa #fire', 'spark = chispa #fire,mind', 'furnace = horno #fire,machine', 'ash = ceniza #fire,dark', 'comet = cometa #fire,space', 'frost = escarcha #cold', 'hail = granizo #cold,fierce', 'glacier = glaciar #cold,stone', 'tide = marea #water', 'rain = lluvia #water,calm', 'eel = anguila #water,mind', 'shark = tiburón #water,fierce',
    'night = noche #dark', 'shadow = sombra #dark', 'eclipse = eclipse #dark,sun', 'noon = mediodía #sun', 'dune = duna #sun,stone', 'mirage = espejismo #sun,mind', 'granite = granito #stone,strong', 'flint = pedernal #stone,fire', 'quarry = cantera #stone', 'anvil = yunque #machine,strong', 'piston = pistón #machine', 'rivet = remache #machine,rusty',
    'cricket = grillo #insect,small', 'star = estrella #space,holy', 'orbit = órbita #space,smart', 'nova = nova #space,fire', 'vow = promesa #holy,calm', 'saint = santo #holy', 'choir = coro #holy,social', 'duke = duque #royal', 'crown = corona #royal', 'fang = colmillo #beast,blood', 'bone = hueso #bone,scary', 'tomb = tumba #scary,dark',
    'widow = viuda #scary,dark', 'plague = plaga #poison,scary', 'whisper = susurro #mind,calm', 'dream = sueño #mind,sleep', 'riddle = enigma #mind,smart', 'thunder = trueno #strong,bird', 'gale = vendaval #bird,fast', 'hammer = martillo #strong,machine', 'mule = mula #beast,calm', 'rust = óxido #rusty', 'scrap = chatarra #rusty,machine'].map(l => { const [a, b] = l.split(' #'), [en, es] = a.split(' = '); return { en, es, tags: b.split(',') }; }),
  NAMING: { nick: ['a nickname: "viper rifle"', 'un apodo: "fusil víbora"'], maker: ['its people: "Morvask rifle"', 'su pueblo: "fusil Morvask"'], both: ['both: "Morvask viper"', 'los dos: "víbora Morvask"'], word: ['a name of its own: "Skarn"', 'un nombre propio: "Skarn"'] },
  label(res, g) {
    const r = GUNS.role(g.role), k = g.nick || ['', ''], M = res.maker?.name || '';
    if (res.naming === 'maker') return [`${M} ${r.t[0]}`, `${r.t[1]} ${M}`];
    if (res.naming === 'both') return [`${M} ${k[0]}`, `${k[1]} ${M}`];
    if (res.naming === 'word') return [`${g.word} ${r.t[0]}`, `${r.t[1]} ${g.word}`];
    return [`${k[0]} ${r.t[0]}`, `${r.t[1]} ${k[1]}`];
  },

  // ------------------------------------------------------------------------------------------------ how strong: the game's own guns
  async prepare() {
    if (GUNS.game) return;
    const rows = await api.brain('balance', { kind: 'rangedWeapon', all: false });
    GUNS.game = (rows.rows || rows || []).filter(r => r.official && !r.hidden && !r.project && r.ranged && r.ranged.damage > 0 && (r.ranged.range || 0) < 70).map(r => r.ranged).filter(g => Calc.ranged(g).raw > 0.5 && Calc.ranged(g).raw < 60);
  },
  // what the game's guns do per second at a distance, weakest first
  curve(d) { const k = 'c' + d; if (!GUNS.cache.has(k)) GUNS.cache.set(k, GUNS.game.filter(g => g.range >= d).map(g => Calc.ranged(g).raw * Calc.hit(g.acc || [1, 1, 1, 1], d)).filter(x => x > 0).sort((a, b) => a - b)); return GUNS.cache.get(k); },
  at(list, q) { if (!list.length) return 4; const x = Math.max(0, Math.min(1, q)) * (list.length - 1), i = Math.floor(x); return list[i] + ((list[i + 1] ?? list[i]) - list[i]) * (x - i); },
  /** All the numbers of a gun. lv = its place in the set (0 the cheapest, 1 the dearest); what was typed by hand wins. */
  num(g, lv, opt = {}) {
    const r = GUNS.role(g.role), n = r.n, own = g.own || {}, rnd = NameGen.rng(g.seed >>> 0), L = GUNS.lerp; for (let i = 0; i < 4; i++) rnd();
    const j = (x, by) => x * (1 + (rnd() * 2 - 1) * by), r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
    const o = { lv, range: own.range ?? Math.round(j(L(n.range, lv), 0.05)) + 0.9, burst: own.burst ?? Math.max(1, Math.round(L(n.burst, lv))), between: own.between ?? n.between, warm: own.warm ?? r2(j(L(n.warm, lv), 0.1)), ap: r2(j(L(n.ap, lv), 0.1)), stop: n.stop, miss: n.miss || 0, mass: r1(j(L(r.mass, lv), 0.1)), radius: n.radius ? r1(L(n.radius, lv)) : 0 };
    o.acc = n.acc.map(a => r2(Math.min(0.95, j(a, 0.04) + lv * 0.03))); if (o.burst > 1 && !o.between) o.between = 8;
    const force = { strong: 1.3, weak: 0.78 }[opt.power] || 1, share = (r.share || 1) * force, burstSec = (o.burst - 1) * o.between / 60;
    if (r.blast) { o.dmg = own.dmg ?? Math.round(L(r.blast, lv) * force); o.cool = own.cool ?? r2(j(L(n.cool, lv), 0.08)); }
    else {
      // the damage that puts it at its place among the game's guns, at the distance it is made for
      // (few guns reach far: never past the strongest of them unless "strong" was chosen)
      const cd = GUNS.curve(r.d), top = opt.power === 'strong' ? Infinity : (cd[cd.length - 1] || Infinity) * 0.92, want = Math.min(top, GUNS.at(cd, 0.2 + 0.55 * lv) * share), hit = Calc.hit(o.acc, r.d), rest = own.cool ?? r2(j(o.burst > 6 ? 2.2 : 1.6, 0.12)), pieces = r.pieces || 1;
      o.dmg = own.dmg ?? Math.max(3, Math.round(want * (o.warm + burstSec + rest) / (o.burst * hit * pieces)));
      // whole numbers move it a little: the rest after shooting puts it back
      o.cool = own.cool ?? (own.dmg || own.burst || own.warm ? rest : r2(Math.max(0.5, Math.min(4, o.burst * o.dmg * pieces * hit / want - o.warm - burstSec))));
    }
    const c = Calc.ranged({ burst: o.burst, warmup: o.warm, cooldown: o.cool, ticksBetween: o.between, damage: o.dmg * (r.pieces || 1), acc: o.acc, range: o.range });
    o.dps = r.blast ? c.raw : c.raw * Calc.hit(o.acc, r.d);
    const cv = r.blast ? [] : GUNS.curve(r.d); o.beats = cv.filter(x => x < o.dps).length; o.of = cv.length; o.rank = cv.length ? o.beats / cv.length : null; o.d = r.d || 0;
    return o;
  },

  // ------------------------------------------------------------------------------------------------ the picture: same colours and same small pieces
  sprite(res, g, lv) {
    const f = res.look, r = GUNS.role(g.role), key = JSON.stringify([f, g.role, g.seed, Math.round(lv * 100)]);
    if (GUNS.cache.has(key)) return GUNS.cache.get(key);
    const kit = KIT.get('gun'), rec = MAKER.recipes.find(x => x.id === 'spr_gun'), st = Object.assign(MAKER.blank(rec), { seed: g.seed, theme: f.theme, strange: Math.min(f.strange, 0.5) });
    MAKER.roll(rec, st);
    const v = st.res, rnd = NameGen.rng((g.seed ^ 0x5bd1) >>> 0), put = (pl, id, q) => { const k = kit.places.find(p => p.id === pl)?.kinds.find(x => x.id === id); if (k) v[pl] = { k: id, p: Object.fromEntries(Object.entries(k.p || {}).map(([n, m]) => { const x = m[0] + (m[1] - m[0]) * (n === 'len' && q !== undefined ? q : 0.25 + rnd() * 0.5); return [n, Number.isInteger(m[0]) && Number.isInteger(m[1]) ? Math.round(x) : Math.round(x * 1000) / 1000]; })) }; };
    // strange pieces only when the set is strange
    const pick = (pl, ids) => { const l = ids.map(id => kit.places.find(p => p.id === pl)?.kinds.find(x => x.id === id)).filter(Boolean), ok = l.filter(k => !k.odd || f.strange > 0.3); const from = ok.length ? ok : l; return from.length ? NameGen.pickW(from.map(k => ({ x: k.id, w: 0.3 + 3 * TAGS.fit(k.tags || [], TAGS.theme(f.theme)) })), rnd)?.x : null; };
    for (const pl of ['stock', 'mag', 'body', 'muzzle', 'fore', 'sight', 'extra']) if (r.art[pl]) put(pl, pick(pl, r.art[pl]));
    if (r.art.barrel) put('barrel', pick('barrel', r.art.barrel[0]), r.art.barrel[1]);
    put('grip', r.art.grip ? r.art.grip[0] : f.grip);
    if (f.motif && !r.art[f.motif.pl]) v[f.motif.pl] = MAKER.copy(f.motif.v);
    v.colour = MAKER.copy(f.colour); delete v._docs;
    GUNS.cache.set(key, v); if (GUNS.cache.size > 900) GUNS.cache.delete(GUNS.cache.keys().next().value);
    return v;
  },
  picture(res, g, lv, show, key) {
    const c = SPR.canvas(show * 2, show); if (key) c.dataset.key = key;
    SPR.later(c, () => SPR.paint(c, SPR.pics(KIT.get('gun'), GUNS.sprite(res, g, lv), {})[0].doc, 'side'));
    return c;
  },

  // ------------------------------------------------------------------------------------------------ rolling
  count: (st) => Math.max(2, Math.min(GUNS.MAX, +st.opt.count || 6)),
  list: (res, st) => Array.from({ length: GUNS.count(st) }, (_, i) => ({ g: res['g' + (i + 1)], i, lv: i / (GUNS.count(st) - 1) })).filter(x => x.g),
  rollGun(c, i) {
    const st = c.st, n = GUNS.count(st), lv = Math.min(1, i / (n - 1)), id = 'g' + (i + 1), diced = st.turn[id];
    const others = Array.from({ length: GUNS.MAX }, (_, k) => k).filter(k => k !== i && k < Math.max(n, i) && (k < i || diced || st.lock['g' + (k + 1)])).map(k => st.res['g' + (k + 1)]).filter(Boolean);
    const free = GUNS.ROLES.filter(r => !others.some(o => o.role === r.id) && (!r.odd || c.strange >= r.odd));
    const r = c.pick(free.length ? free : GUNS.ROLES, x => x.w * (x.high ? 0.15 + 1.6 * lv : 1.1 - 0.35 * lv) * (c.theme.size ? 0.35 + 3 * TAGS.fit(x.tags, c.theme) : 1) * (x.b ? 0.55 + c.strange : 1.2 - 0.6 * c.strange));
    const nick = c.pick(GUNS.NICKS.filter(x => !others.some(o => o.nick?.[0] === x.en)), x => 0.1 + 4 * TAGS.fit(x.tags, c.theme.size ? c.theme : new Map(r.tags.map(k => [k, 0.6]))) + (x.tags.some(k => r.tags.includes(k)) ? 0.6 : 0));
    return { role: r.id, seed: Math.floor(c.rnd() * 1e9), nick: [nick.en, nick.es], word: GUNS.word(c.rnd, st.res.maker?.tongue), own: {} };
  },
  word(rnd, tongue) { const w = NameGen.word(NameGen.PRESETS[tongue] || NameGen.PRESETS.fantasy, rnd) || 'Skarn'; return w[0].toUpperCase() + w.slice(1).toLowerCase(); },
  after(st) {
    // two guns with the same role can only come from mixing: the later one is rolled again
    const seen = new Set();
    for (const { g, i } of GUNS.list(st.res, st)) { if (seen.has(g.role) && !st.lock['g' + (i + 1)]) { const c = MAKER.ctx(st, 'g' + (i + 1) + 'again'); st.res['g' + (i + 1)] = GUNS.rollGun(Object.assign(c, { st: Object.assign({}, st, { turn: { ['g' + (i + 1)]: 1 } }) }), i); } seen.add(st.res['g' + (i + 1)].role); }
  },
  rankText(o) { return o.rank === null ? PX.tx(`${o.dmg} damage in a circle of ${o.radius}`, `${o.dmg} de daño en un círculo de ${o.radius}`) : PX.tx(`stronger than ${o.beats} of the ${o.of} guns of the game that reach ${o.d} cells`, `más fuerte que ${o.beats} de las ${o.of} armas del juego que llegan a ${o.d} casillas`); },
  show(g, i) {
    const s = MAKER.s, n = GUNS.count(s); if (!g || i >= n) return '—';
    const lv = i / (n - 1), o = GUNS.num(g, lv, s.opt), r = GUNS.role(g.role), d = el('div', 'gunrow'), tx = el('div');
    const L = GUNS.label(s.res, g); tx.append(el('b', '', L[PXL()]), el('span', 'small dim', '  ' + r.t[PXL()] + ' · ' + r.good[PXL()]), el('div', 'small dim', PX.tx(`damage ${o.dmg}${o.burst > 1 ? ' × ' + o.burst : ''} · range ${o.range} · aim ${o.warm} s · rest ${o.cool} s`, `daño ${o.dmg}${o.burst > 1 ? ' × ' + o.burst : ''} · alcance ${o.range} · apuntar ${o.warm} s · descanso ${o.cool} s`)));
    const rk = el('div', 'small ' + (o.rank !== null && o.rank > 0.93 ? 'bad' : 'dim'), GUNS.rankText(o)); rk.dataset.key = `mk#gun#${i + 1}#rank`; tx.appendChild(rk);
    d.append(GUNS.picture(s.res, g, lv, 72, `mk#gun#${i + 1}#pic`), tx); return d;
  },
  edit(g, i, set) {
    const s = MAKER.s, lv = i / (GUNS.count(s) - 1), o = GUNS.num(g, lv, s.opt), k = `mk#gun#${i + 1}#`, box = el('div'), put = (x) => set(Object.assign(MAKER.copy(g), x)), row = (...w) => { const r = el('div', 'whrow'); r.append(...w); box.appendChild(r); return r; };
    row(el('span', 'small', PX.tx('good at', 'buena en')), PX.sel(GUNS.ROLES.map(r => [r.id, `${r.t[PXL()]}: ${r.good[PXL()]}`]), g.role, k + 'role', (v) => put({ role: v, own: {} })));
    row(el('span', 'small', PX.tx('nickname', 'apodo')), PX.txt(g.nick[0], 'viper', k + 'nickEn', (v) => v && put({ nick: [v, g.nick[1]] }), '120px'), PX.txt(g.nick[1], 'víbora', k + 'nickEs', (v) => v && put({ nick: [g.nick[0], v] }), '120px'), el('span', 'small', PX.tx('own name', 'nombre propio')), PX.txt(g.word, '', k + 'word', (v) => v && put({ word: v }), '120px'));
    const r = row(); for (const [f, en, es] of [['dmg', 'damage', 'daño'], ['burst', 'bullets', 'balas'], ['range', 'range', 'alcance'], ['warm', 'aim (s)', 'apuntar (s)'], ['cool', 'rest (s)', 'descanso (s)']]) r.append(el('span', 'small' + (g.own?.[f] !== undefined ? '' : ' dim'), PX.tx(en, es)), AR.num(o[f], '', k + f, (v) => { const w = Object.assign({}, g.own); if (v === '' || !(+v > 0)) delete w[f]; else w[f] = f === 'burst' || f === 'dmg' ? Math.max(1, Math.round(+v)) : +v; put({ own: w }); }, '62px'));
    const b = row(), mk = (t, key, fn) => { const x = el('button', 'mini', t); x.dataset.key = k + key; x.onclick = fn; b.appendChild(x); };
    mk('🎲 ' + PX.tx('another picture', 'otra imagen'), 'pic2', () => put({ seed: Math.floor(Math.random() * 1e9), own: Object.assign({}, g.own, { dmg: o.dmg, burst: o.burst, range: o.range, warm: o.warm, cool: o.cool }) }));
    if (Object.keys(g.own || {}).length) mk('↺ ' + PX.tx('its normal numbers', 'sus números normales'), 'reset', () => put({ own: {} }));
    return box;
  },

  // ------------------------------------------------------------------------------------------------ writing it
  COST(lv, r) {
    const heavy = r.tag === 'GunHeavy' ? 1.5 : r.id === 'pistol' ? 0.55 : 1, spacer = r.tech === 'ChargedShot';
    const c = { Steel: Math.round((35 + 75 * lv) * heavy / 5) * 5, ComponentIndustrial: Math.max(1, Math.round((1 + 5 * lv) * heavy)) };
    if (spacer || lv > 0.8) c.Plasteel = Math.round((15 + 35 * lv) / 5) * 5; if (spacer) { c.ComponentSpacer = lv > 0.7 ? 2 : 1; c.ComponentIndustrial = 2; }
    return c;
  },
  bulletXml(dn, r, o, label, tex, beam) {
    const b = r.b || {}, x = typeof b.x === 'function' ? b.x(o.lv) : Object.assign({}, b.x), fx = b.fx ? b.fx(o.lv, o.dmg) : null, pj = { damageDef: b.dd || 'Bullet', damageAmountBase: o.dmg, armorPenetrationBase: o.ap, stoppingPower: o.stop, speed: b.speed || (r.id === 'reach' ? 95 : r.blast ? 42 : 70) };
    if (r.blast) pj.explosionRadius = o.radius;
    if (beam) { x.beam = beam; x.beamWidth = '1'; }
    const studio = !!(fx || Object.keys(x).length);
    const li = (e, pad) => `${pad}<li>\n${Object.entries(e).map(([k, v]) => Array.isArray(v) ? `${pad}  <${k}>\n${v.map(y => li(y, pad + '    ')).join('\n')}\n${pad}  </${k}>` : `${pad}  <${k}>${v}</${k}>`).join('\n')}\n${pad}</li>`;
    return { studio, xml: `  <ThingDef ParentName="BaseBullet">
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(label)}</label>${studio ? '\n    <thingClass>{NS}.Projectile_Studio</thingClass>' : r.blast ? '\n    <thingClass>Projectile_Explosive</thingClass>' : ''}
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>${b.glow ? '\n      <shaderType>MoteGlow</shaderType>' : ''}
    </graphicData>
    <projectile>
${Object.entries(pj).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </projectile>${studio ? `
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioProjectile">
${Object.entries(x).map(([k, v]) => `        <${k}>${v}</${k}>`).join('\n')}${fx ? `
        <effects>
${fx.map(e => li(e, '          ')).join('\n')}
        </effects>` : ''}
      </li>
    </modExtensions>` : ''}
  </ThingDef>` };
  },
  gunXml(dn, bullet, r, o, label, desc, tex, st, own, P) {
    const fx = own && st.opt.fx !== false ? GUNFX.look(GUNFX.forRole(r.id)) : null, cost = GUNS.COST(o.lv, r), tags = [own, ...(st.opt.foes && r.tag !== 'none' ? [r.tag] : [])];
    return `  <ThingDef ParentName="BaseHumanMakeableGun">
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(label)}</label>
    <description>${Builder.xmlEsc(desc)}</description>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <soundInteract>Interact_Rifle</soundInteract>
    <techLevel>${r.tech === 'ChargedShot' ? 'Spacer' : 'Industrial'}</techLevel>
    <statBases>
      <WorkToMake>${Math.round((6000 + 34000 * o.lv) / 500) * 500}</WorkToMake>
      <Mass>${o.mass}</Mass>
      <AccuracyTouch>${o.acc[0]}</AccuracyTouch>
      <AccuracyShort>${o.acc[1]}</AccuracyShort>
      <AccuracyMedium>${o.acc[2]}</AccuracyMedium>
      <AccuracyLong>${o.acc[3]}</AccuracyLong>
      <RangedWeapon_Cooldown>${o.cool}</RangedWeapon_Cooldown>
    </statBases>
    <costList>
${Object.entries(cost).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </costList>
    <recipeMaker>
      <researchPrerequisite>${r.tech}</researchPrerequisite>
      <skillRequirements>
        <Crafting>${Math.round(3 + 5 * o.lv)}</Crafting>
      </skillRequirements>
    </recipeMaker>
    <weaponTags Inherit="${st.opt.foes ? 'True' : 'False'}">
${tags.map(k => `      <li>${k}</li>`).join('\n')}
    </weaponTags>
    <verbs>
      <li>
        <verbClass>${r.blast ? 'Verb_LaunchProjectile' : 'Verb_Shoot'}</verbClass>
        <hasStandardCommand>true</hasStandardCommand>
        <defaultProjectile>${bullet}</defaultProjectile>
        <warmupTime>${o.warm}</warmupTime>
        <range>${o.range}</range>${o.burst > 1 ? `\n        <burstShotCount>${o.burst}</burstShotCount>\n        <ticksBetweenBurstShots>${o.between}</ticksBetweenBurstShots>` : ''}${o.miss ? `\n        <forcedMissRadius>${o.miss}</forcedMissRadius>\n        <targetParams>\n          <canTargetLocations>true</canTargetLocations>\n        </targetParams>` : ''}
        <soundCast>${r.plainSnd || r.snd}</soundCast>
        <soundCastTail>GunTail_${o.mass > 5 ? 'Heavy' : o.mass < 2 ? 'Light' : 'Medium'}</soundCastTail>
        <muzzleFlashScale>${fx?.flash ?? 9}</muzzleFlashScale>
      </li>
    </verbs>${fx && P ? `
    <comps>
${GUNFX.xml(P, fx)}
    </comps>` : ''}
    <tools>
      <li>
        <label>${r.id === 'pistol' ? 'grip' : 'stock'}</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2</cooldownTime>
      </li>
    </tools>
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), taken = new Set((Overview.nodes || []).map(n => n.defName)), free = (n) => { let k = 2, x = n; while (taken.has(x)) x = n + Builder.nth(k++); taken.add(x); return x; }, es = {}, defs = [], made = [];
    const own = `${P}_${Builder.camel(res.maker.name)}Guns`; let studio = st.opt.fx !== false; if (studio) await GUNFX.shared(P);
    for (const { g, lv } of GUNS.list(res, st)) {
      const r = GUNS.role(g.role), o = GUNS.num(g, lv, st.opt), L = GUNS.label(res, g), N = Builder.camel(L[0]), dn = free(`${P}_${N}`), bn = free(`${P}_Bullet_${N}`), base = dn.slice(P.length + 1);
      const text = SENT.make('weapon', { rnd: NameGen.rng(g.seed >>> 0), theme: TAGS.theme(res.look.theme) });
      const desc = [`A ${r.t[0]} of the ${res.maker.name}: ${r.good[0]}. ${text.en}`, `${GUNS.up(r.t[1])} del pueblo ${res.maker.name}: ${r.good[1]}. ${text.es}`];
      const pic = await SPR.save(KIT.get('gun'), GUNS.sprite(res, g, lv), {}, `Things/${P}/Weapons/${base}`, { seed: g.seed, theme: res.look.theme, strange: res.look.strange });
      const shotPic = await SPR.quick('projectile', { base: `Things/${P}/Projectiles/${base}`, theme: res.look.theme, seed: g.seed, strange: 0.2, tweak: (v, kit) => GUNS.shot(v, kit, r, res) });
      let beam = null; if (r.b?.beam) { beam = free(`${bn}_Beam`); await PROJ.makeBeamFor(bn, res.look.colour.c.accent, P); }
      const b = GUNS.bulletXml(bn, r, o, L[0] + ' bullet', shotPic.tex, beam); studio = studio || b.studio;
      defs.push(GUNS.gunXml(dn, bn, r, o, L[0], desc[0], pic.tex, st, own, P), b.xml); made.push(dn);
      Object.assign(es, { [dn + '.label']: L[1], [dn + '.description']: desc[1], [bn + '.label']: 'bala de ' + L[1] });
    }
    const NS = studio ? await StudioEventsUI.namespace() : '';
    await Builder.addDefs('Weapons', defs.map(x => x.replace(/\{NS\}/g, NS)));
    if (studio) await StudioEventsUI.build();
    await Builder.afterChange(null); await SENT.setSpanish(es);
    return made[0];
  },
  up: (s) => s ? s[0].toUpperCase() + s.slice(1) : '',
  // its bullet: what fits the role, in the colours of the family
  shot(v, kit, r, res) {
    const k = kit.places.find(p => p.id === 'head').kinds.find(x => x.id === (r.shot || ['bullet'])[0]); if (k) v.head = { k: k.id, p: Object.fromEntries(Object.entries(k.p || {}).map(([n, m]) => [n, Number.isInteger(m[0]) && Number.isInteger(m[1]) ? Math.round((m[0] + m[1]) / 2) : (m[0] + m[1]) / 2])) };
    // the newer places (a tip, fins, something around) stay empty here: the kinds of weapon have their own look
    for (const pl of ['tip', 'fins', 'around']) v[pl] = { k: 'none', p: {} };
    if (!r.shot) v.trail = { k: 'none', p: {} };
    else if (v.colour?.c) { v.colour.c.main = v.colour.c.accent = res.look.colour.c.accent; }
  },

  // ------------------------------------------------------------------------------------------------ the recipe
  recipe() {
    const gunLine = (i) => ({ id: 'g' + (i + 1), t: [`Gun ${i + 1}`, `Arma ${i + 1}`], when: (s) => i < GUNS.count(s), roll: (c) => GUNS.rollGun(c, i), show: (g) => GUNS.show(g, i), edit: (g, c, set) => GUNS.edit(g, i, set) });
    return {
      id: 'guns', icon: '🔫', t: ['Weapon set', 'Juego de armas'], d: ['A family of guns, cheap to expensive, each good at one thing. Balanced against the game\'s.', 'Una familia de armas, de barata a cara, cada una buena en una cosa. Equilibradas con las del juego.'],
      prepare: () => GUNS.prepare(), after: (st) => GUNS.after(st),
      options: [
        { id: 'count', t: ['How many', 'Cuántas'], def: '6', values: [3, 4, 5, 6, 7, 8, 9, 10].map(n => [String(n), [String(n), String(n)]]), changed: (s) => GUNS.after(s) },
        { id: 'power', t: ['Strength', 'Fuerza'], def: 'fair', values: [['weak', ['weaker than the game\'s', 'más débiles que las del juego']], ['fair', ['like the game\'s', 'como las del juego']], ['strong', ['stronger', 'más fuertes']]] },
        { id: 'foes', t: ['raiders can carry them too', 'los asaltantes también pueden llevarlas'], def: true },
        { id: 'fx', t: ['smoke, casings and trails of their own', 'humo, casquillos y estelas propias'], def: true },
      ],
      title: (res) => PX.tx(`Guns of the ${res.maker?.name || '?'}`, `Armas ${res.maker?.name || '?'}`),
      lines: [
        { id: 'maker', t: ['Who makes them', 'Quién las hace'], roll: (c) => { const tongue = c.pick(Object.keys(NameGen.PRESETS)); return { tongue, name: GUNS.word(c.rnd, tongue) }; }, show: (v) => el('b', '', v?.name || '—'), edit: (v, c, set) => PX.txt(v.name, '', 'mk#guns#maker', (x) => x && set({ tongue: v.tongue, name: x }), '200px') },
        { id: 'naming', t: ['How they are named', 'Cómo se llaman'], roll: (c) => c.pick(Object.keys(GUNS.NAMING), k => ({ nick: 3, maker: 1.2, both: 1.4, word: 1 })[k]), show: (v) => Builder.tx(GUNS.NAMING[v] || ['', '']), edit: (v, c, set) => PX.sel(Object.entries(GUNS.NAMING).map(([k, x]) => [k, Builder.tx(x)]), v, 'mk#guns#naming', set) },
        { id: 'look', t: ['Their look', 'Su aspecto'], roll: (c) => {
          const kit = KIT.get('gun'), pl = (id) => kit.places.find(p => p.id === id), grip = c.pick(pl('grip').kinds.filter(k => k.id !== 'two' && (!k.odd || c.strange > 0.4)), k => (k.w || 1) * (0.3 + 3 * TAGS.fit(k.tags || [], c.theme)));
          const at = c.pick(['muzzle', 'extra', 'sight']); let v = null; for (let n = 0; n < 12 && (!v || v.k === 'none'); n++) v = KIT.rollPlace(pl(at), c, {});
          return { theme: c.st.theme, strange: c.strange, colour: KIT.rollColour(kit, c), grip: grip.id, motif: v && v.k !== 'none' ? { pl: at, v } : null };
        }, show: (v) => { const kit = KIT.get('gun'), d = el('span'), nm = (pl, k) => Builder.tx(kit.places.find(p => p.id === pl).kinds.find(x => x.id === k)?.t || ['', '']); for (const k in kit.colours) { const s = el('span', 'sprsw'); s.style.background = v.colour.c[k] || '#999'; d.appendChild(s); } d.append(' ' + (v.colour.name ? Builder.tx(v.colour.name) : PX.tx('your own', 'tuyos')), el('span', 'small dim', '  ' + PX.tx('grip: ', 'empuñadura: ') + nm('grip', v.grip) + (v.motif ? ' · ' + PX.tx('all have: ', 'todas llevan: ') + nm(v.motif.pl, v.motif.v.k) : ''))); return d; },
          edit: (v, c, set) => { const kit = KIT.get('gun'), b = el('div', 'whrow'); for (const k in kit.colours) { const i = el('input'); i.type = 'color'; i.value = v.colour.c[k] || '#999999'; i.dataset.key = 'mk#guns#col#' + k; i.title = Builder.tx(kit.colours[k]); i.onchange = () => { const n = MAKER.copy(v); n.colour.c[k] = i.value; delete n.colour.name; set(n); }; b.append(el('span', 'small dim', Builder.tx(kit.colours[k])), i); }
            b.append(PX.sel(kit.places.find(p => p.id === 'grip').kinds.map(k => [k.id, Builder.tx(k.t)]), v.grip, 'mk#guns#grip', (x) => set(Object.assign(MAKER.copy(v), { grip: x })))); return b; } },
        ...Array.from({ length: GUNS.MAX }, (_, i) => gunLine(i)),
      ],
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'); for (const x of GUNS.list(res, st)) g.appendChild(GUNS.picture(res, x.g, x.lv, 48)); d.append(el('b', '', res.maker.name), g, el('div', 'small dim', GUNS.list(res, st).map(x => GUNS.role(x.g.role).t[PXL()]).join(', '))); return d; },
      make: (res, st) => GUNS.make(res, st),
    };
  },
};
MAKER.recipes.push(GUNS.recipe());
