// THE PROJECTILE MAKER: a bullet, a laser, an arrow, a grenade, a spell… : what it does where it hits, how it flies, what it leaves
// behind, what else happens, its picture (kit "projectile" of spritekit5.js and spriteshots.js), for lasers the picture of the line to
// the target (kit "beam"), its size and its name; and it can be given to a weapon of the project or get a new one. The window shows it
// flying. What the game cannot do by itself (following, splitting, going through...) is done by the Studio's part (Armory.cs).
//   res = { hit: {id, own}, fly: {id, own}, trail: {id}, also: [ids], art, ray, size: {s, spin}, name, who: {id, role, seed} }
'use strict';

const SHOT = {
  // dmg, ap = from weak to strong; r = it explodes in a circle; art = the heads that suit it; noun = how it is called
  HIT: [
    { id: 'bullet', t: ['pierces, like a bullet', 'perfora, como una bala'], dd: 'Bullet', dmg: [8, 26], ap: [0.12, 0.45], speed: 70, stop: 1, w: 2.4, tags: ['machine', 'fierce', 'fast'], art: ['bullet', 'shell', 'needle', 'pellets', 'pill', 'shard', 'plane', 'missile'], noun: ['bullet', 'bala'] },
    { id: 'arrow', t: ['pierces, like an arrow', 'se clava, como una flecha'], dd: 'Arrow', dmg: [9, 22], ap: [0.1, 0.3], speed: 45, stop: 1, w: 1.2, tags: ['wood', 'old', 'bird', 'plant'], art: ['arrow', 'boltX', 'spear', 'leafS', 'dart'], noun: ['arrow', 'flecha'] },
    { id: 'cut', t: ['cuts', 'corta'], dd: 'Cut', dmg: [9, 24], ap: [0.1, 0.35], speed: 48, stop: 1, w: 1, tags: ['fierce', 'blood', 'beast', 'bird'], art: ['blade', 'saw', 'wave', 'splinter', 'leafS', 'crystalS'], noun: ['blade', 'cuchilla'] },
    { id: 'stab', t: ['stabs', 'pincha'], dd: 'Stab', dmg: [8, 22], ap: [0.15, 0.45], speed: 55, stop: 1, w: 1, tags: ['insect', 'plant', 'bone', 'poison'], art: ['thorn', 'needle', 'shard', 'dart', 'spear', 'crystalS', 'bug'], noun: ['spike', 'púa'] },
    { id: 'blunt', t: ['hits like a hammer', 'golpea como un martillo'], dd: 'Blunt', dmg: [9, 24], ap: [0.08, 0.25], speed: 40, stop: 2.5, w: 1, tags: ['stone', 'strong', 'poor', 'beast'], art: ['rockS', 'mine', 'chainB', 'boneS', 'gearS', 'coin', 'heartS', 'egg'], noun: ['ball', 'bola'] },
    { id: 'burn', t: ['burns, like a laser', 'quema, como un láser'], dd: 'Burn', dmg: [8, 24], ap: [0.2, 0.55], speed: 90, stop: 0.5, w: 1.8, tags: ['space', 'smart', 'holy', 'sun'], art: ['beam', 'lasers', 'plasma', 'zap', 'starS', 'flare', 'sigil', 'sunS'], noun: ['ray', 'rayo'] },
    { id: 'flame', t: ['burns and sets on fire', 'quema y prende fuego'], dd: 'Flame', dmg: [7, 18], ap: [0.05, 0.2], speed: 45, stop: 0.5, w: 1.2, tags: ['fire', 'sun', 'reptile'], art: ['fireball', 'sunS', 'skullS', 'plasma', 'wisp'], noun: ['flame', 'llama'] },
    { id: 'frost', t: ['freezes', 'congela'], dd: 'Frostbite', dmg: [7, 18], ap: [0.1, 0.3], speed: 50, stop: 1.5, w: 1, tags: ['cold', 'water', 'calm'], art: ['snow', 'crystalS', 'shard', 'orb', 'bubble'], noun: ['ice shard', 'esquirla de hielo'] },
    { id: 'acid', t: ['eats into the flesh, like acid', 'corroe, como el ácido'], dd: 'AcidBurn', dmg: [7, 18], ap: [0.15, 0.4], speed: 42, stop: 0.5, w: 1, tags: ['poison', 'insect', 'alien', 'fungus'], art: ['blob', 'dropS', 'flask', 'bubble', 'worm', 'eyeS'], noun: ['spit', 'escupitajo'] },
    { id: 'emp', t: ['stops machines (an electric pulse)', 'para las máquinas (un pulso eléctrico)'], dd: 'EMP', dmg: [14, 40], ap: [0.1, 0.1], speed: 65, stop: 0.5, w: 0.7, tags: ['machine', 'smart', 'space'], art: ['orb', 'zap', 'ringE', 'pill'], noun: ['pulse', 'pulso'] },
    { id: 'stun', t: ['stuns', 'aturde'], dd: 'Stun', dmg: [6, 20], ap: [0.1, 0.1], speed: 55, stop: 2, w: 0.7, tags: ['mind', 'calm', 'social', 'sleep'], art: ['ringE', 'note', 'swirlS', 'heartS', 'net', 'sigil'], noun: ['wave', 'onda'] },
    { id: 'bomb', t: ['explodes', 'explota'], dd: 'Bomb', dmg: [14, 45], ap: [0.1, 0.35], speed: 38, stop: 1.5, r: [1.5, 3.9], w: 1.6, tags: ['fierce', 'fire', 'strong', 'machine'], art: ['grenade', 'shell', 'rocket', 'missile', 'bombO', 'stickB', 'mine'], noun: ['bomb', 'bomba'] },
    { id: 'fireb', t: ['explodes in flames', 'explota en llamas'], dd: 'Flame', dmg: [7, 14], ap: [0, 0.1], speed: 34, stop: 0.5, r: [1.5, 3.5], w: 0.9, tags: ['fire', 'scary', 'poor'], art: ['flask', 'fireball', 'bombO', 'rocket', 'skullS'], noun: ['fire bomb', 'bomba de fuego'] },
    { id: 'none', t: ['does not hurt (only what else it does)', 'no hace daño (solo lo demás que haga)'], dd: 'Blunt', dmg: [0, 0], ap: [0, 0], speed: 50, stop: 0, w: 0.5, tags: ['calm', 'social', 'life', 'holy', 'water'], art: ['bubble', 'heartS', 'starS', 'note', 'seed', 'wisp', 'pill', 'orb'], noun: ['charm', 'hechizo'] },
  ],
  // sp = its speed × this; share = how much of its damage it keeps; x = what the Studio's part is told; pj = what the game is told; num = its own numbers
  FLY: [
    { id: 'straight', t: ['straight at the target', 'recto al blanco'], w: 2.6, tags: ['fast', 'machine'] },
    { id: 'fast', t: ['very fast', 'muy rápido'], sp: 1.6, v: 0.5, w: 0.9, tags: ['fast', 'bird'] },
    { id: 'slow', t: ['slowly', 'despacio'], sp: 0.4, v: -0.6, w: 0.7, tags: ['calm', 'water', 'mind'] },
    { id: 'arc', t: ['in a curve, like something thrown', 'en curva, como algo lanzado'], sp: 0.7, pj: (o) => ({ arcHeightFactor: o.high }), num: [['high', 'how high', 'altura', 0.5]], w: 1, tags: ['poor', 'stone', 'strong', 'fire'], ok: (h) => h.id !== 'burn' },
    { id: 'homing', t: ['follows its target', 'sigue a su blanco'], sp: 0.6, share: 0.85, x: () => ({ homing: true }), v: 1.4, w: 1, tags: ['smart', 'insect', 'mind', 'beast'] },
    { id: 'pierce', t: ['goes through several in a line', 'atraviesa a varios en fila'], share: 0.85, x: (o) => ({ pierce: true, maxHits: o.most, fullRange: true }), num: [['most', 'at most (0 = all)', 'como mucho (0 = todos)', 4]], v: 1.4, w: 1, tags: ['machine', 'bone', 'fast', 'strong'], ok: (h) => !h.r },
    { id: 'walls', t: ['goes through everybody and through walls', 'atraviesa a todos y las paredes'], share: 0.6, x: (o) => ({ pierce: true, maxHits: o.most, throughWalls: true, fullRange: true }), num: [['most', 'at most (0 = all)', 'como mucho (0 = todos)', 0]], v: 2.6, w: 0.4, odd: 0.35, tags: ['mind', 'dark', 'alien', 'space'], ok: (h) => !h.r },
    { id: 'split', t: ['splits in the air', 'se divide en el aire'], share: 0.5, x: (o) => ({ splitCount: Math.max(2, Math.round(o.parts)), splitAt: 0.4, splitSpread: o.open }), num: [['parts', 'into', 'en', 3], ['open', 'how open (degrees)', 'abertura (grados)', 24]], v: 0.8, w: 0.8, tags: ['fierce', 'insect', 'plant', 'bird'] },
    { id: 'instant', t: ['at once: a line of light to the target (laser)', 'al instante: una línea de luz hasta el blanco (láser)'], share: 0.85, line: true, x: () => ({ instant: true }), v: 1, w: 1.4, tags: ['space', 'smart', 'holy', 'sun', 'machine'], ok: (h) => h.id !== 'arrow' },
    { id: 'beamAll', t: ['at once, through all of them in a line (laser)', 'al instante, a través de todos en fila (láser)'], share: 0.65, line: true, x: (o) => ({ instant: true, pierce: true, maxHits: o.most, fullRange: true }), num: [['most', 'at most (0 = all)', 'como mucho (0 = todos)', 5]], v: 2, w: 0.7, tags: ['space', 'strong', 'fierce'], ok: (h) => h.id !== 'arrow' && !h.r },
  ],
  TRAIL: [
    { id: 'None', t: ['nothing', 'nada'], w: 3.2 }, { id: 'Smoke', t: ['smoke', 'humo'], w: 1, tags: ['fire', 'machine', 'fierce'], every: 1 }, { id: 'Sparks', t: ['sparks', 'chispas'], w: 0.8, tags: ['machine', 'mind', 'fast'], every: 1.5 }, { id: 'Glow', t: ['light', 'luz'], w: 1, tags: ['holy', 'space', 'sun', 'mind'], every: 1 },
    { id: 'Fire', t: ['fire on the ground', 'fuego en el suelo'], w: 0.5, v: 1, tags: ['fire', 'scary'], every: 3 }, { id: 'Filth', t: ['slime on the ground', 'baba en el suelo'], w: 0.5, v: -0.2, tags: ['insect', 'fungus', 'water', 'poison'], every: 2, x: { trailFilth: 'Filth_Slime' } },
    { id: 'Blood', kind: 'Filth', t: ['blood on the ground', 'sangre en el suelo'], w: 0.3, tags: ['blood', 'scary'], every: 2, x: { trailFilth: 'Filth_Blood' } }, { id: 'Tox', kind: 'Gas', t: ['poison gas', 'gas venenoso'], w: 0.4, v: 1, tags: ['poison', 'fungus'], every: 2, x: { trailGas: 'ToxGas' } },
  ],
  // what else happens where it hits. l = how strong (0..1), d = its damage
  ALSO: [
    { id: 'poison', t: ['poisons slowly', 'envenena poco a poco'], v: 1, w: 1.2, tags: ['poison', 'insect', 'reptile', 'fungus'], fx: (l) => [{ kind: 'Hediff', hediff: 'ToxicBuildup', amount: 0.05 + 0.07 * l }] },
    { id: 'sleep', t: ['puts to sleep', 'duerme'], v: 1.4, w: 0.7, tags: ['sleep', 'mind', 'calm', 'plant'], fx: (l) => [{ kind: 'Hediff', hediff: 'Anesthetic', amount: 0.15 + 0.2 * l }] },
    { id: 'chill', t: ['chills the body', 'enfría el cuerpo'], v: 0.8, w: 0.9, tags: ['cold', 'water'], not: ['fever', 'fire'], fx: (l) => [{ kind: 'Hediff', hediff: 'Hypothermia', amount: 0.06 + 0.08 * l }] },
    { id: 'fever', t: ['overheats the body', 'recalienta el cuerpo'], v: 0.8, w: 0.6, tags: ['sun', 'fire'], not: ['chill'], fx: (l) => [{ kind: 'Hediff', hediff: 'Heatstroke', amount: 0.06 + 0.08 * l }] },
    { id: 'fire', t: ['starts a fire', 'empieza un incendio'], v: 0.8, w: 1.1, tags: ['fire', 'sun'], not: ['chill'], fx: (l) => [{ kind: 'Fire', amount: 3 + 4 * l, chance: 0.6 }] },
    { id: 'boom', t: ['a small explosion', 'una pequeña explosión'], v: 1.6, w: 1, tags: ['fierce', 'fire', 'strong'], ok: (r) => !WRK.by(SHOT.HIT, r.hit?.id)?.r, fx: (l) => [{ kind: 'Explosion', radius: 1.5 + 0.9 * l, damage: 'Bomb', amount: Math.round(8 + 10 * l) }] },
    { id: 'late', t: ['sticks and explodes 3 seconds later', 'se queda pegado y explota 3 segundos después'], v: 1.4, w: 0.6, odd: 0.15, tags: ['smart', 'machine', 'fierce'], not: ['boom'], fx: (l) => [{ kind: 'Delayed', amount: 3, then: [{ kind: 'Explosion', radius: 1.9, damage: 'Bomb', amount: Math.round(10 + 14 * l) }] }] },
    { id: 'push', t: ['throws them back', 'los lanza hacia atrás'], v: 0.7, w: 0.9, tags: ['strong', 'bird', 'water'], not: ['pull'], fx: (l) => [{ kind: 'Push', amount: Math.round(2 + 2 * l) }] },
    { id: 'pull', t: ['pulls them closer', 'los atrae hacia el tirador'], v: 0.5, w: 0.6, tags: ['mind', 'plant', 'insect', 'water'], not: ['push'], fx: (l) => [{ kind: 'Pull', amount: Math.round(2 + 3 * l) }] },
    { id: 'daze', t: ['leaves them unable to move for a moment', 'los deja sin moverse un momento'], v: 1, w: 0.8, tags: ['mind', 'cold', 'machine'], fx: (l) => [{ kind: 'Stun', amount: Math.round((1 + 2 * l) * 10) / 10 }] },
    { id: 'jump', t: ['jumps to others nearby, like lightning', 'salta a otros cercanos, como un relámpago'], v: 1.6, w: 0.8, tags: ['bird', 'mind', 'holy', 'machine'], fx: (l, d) => [{ kind: 'Chain', damage: 'Burn', count: Math.round(2 + 2 * l), radius: 5.9, amount: Math.max(3, Math.round(d * 0.5)) }] },
    { id: 'pool', t: ['leaves burning ground for a while', 'deja el suelo ardiendo un rato'], v: 1.4, w: 0.6, tags: ['fire', 'poison', 'scary'], fx: (l) => [{ kind: 'Field', gas: 'Fire', radius: 1.9, amount: 8, then: [{ kind: 'Damage', damage: 'Burn', amount: Math.round(2 + 3 * l) }] }] },
    { id: 'icy', t: ['leaves freezing ground for a while', 'deja el suelo helado un rato'], v: 1.2, w: 0.6, tags: ['cold', 'water'], fx: (l) => [{ kind: 'Field', gas: 'Ice', radius: 1.9, amount: 10, then: [{ kind: 'Hediff', hediff: 'Hypothermia', amount: 0.03 + 0.03 * l }] }] },
    { id: 'pulse', t: ['also stops machines and shields', 'también para máquinas y escudos'], v: 1, w: 0.7, tags: ['machine', 'smart', 'space'], ok: (r) => r.hit?.id !== 'emp', fx: (l) => [{ kind: 'Damage', damage: 'EMP', amount: Math.round(12 + 16 * l) }] },
    { id: 'smoke', t: ['a cloud of smoke', 'una nube de humo'], v: 0.5, w: 0.7, tags: ['dark', 'fire', 'machine'], not: ['tox'], fx: (l) => [{ kind: 'Gas', gas: 'BlindSmoke', radius: 1.9 + 1.5 * l }] },
    { id: 'tox', t: ['a cloud of poison gas', 'una nube de gas venenoso'], v: 1.4, w: 0.6, tags: ['poison', 'fungus'], not: ['smoke'], fx: (l) => [{ kind: 'Gas', gas: 'ToxGas', radius: 1.5 + 1.5 * l }] },
    { id: 'fear', t: ['may make people run away', 'puede hacer huir a la gente'], v: 1.4, w: 0.6, odd: 0.15, tags: ['scary', 'dark', 'mind'], not: ['rage'], fx: (l) => [{ kind: 'MentalState', mentalState: 'PanicFlee', chance: 0.15 + 0.2 * l, who: 'People' }] },
    { id: 'rage', t: ['may drive people mad', 'puede volver loca a la gente'], v: 0.8, w: 0.4, odd: 0.3, tags: ['mind', 'blood', 'alien'], not: ['fear'], fx: (l) => [{ kind: 'MentalState', mentalState: 'Berserk', chance: 0.08 + 0.12 * l, who: 'People' }] },
    { id: 'tired', t: ['takes their strength away (tiredness)', 'les quita fuerzas (cansancio)'], v: 0.5, w: 0.5, tags: ['sleep', 'dark', 'calm'], fx: (l) => [{ kind: 'Need', need: 'Rest', amount: -(0.1 + 0.15 * l), who: 'People' }] },
    { id: 'gone', t: ['sends them somewhere else nearby', 'los manda a otro sitio cercano'], v: 0.8, w: 0.5, odd: 0.3, tags: ['mind', 'space', 'alien'], fx: (l) => [{ kind: 'Teleport', radius: Math.round(5 + 6 * l), chance: 0.5 }] },
    { id: 'heal', t: ['heals friends it hits', 'cura a los amigos a los que da'], v: 0.8, w: 0.5, tags: ['life', 'holy', 'social', 'plant'], fx: (l) => [{ kind: 'Heal', amount: Math.round(6 + 10 * l), who: 'Friends' }] },
    { id: 'bug', t: ['now and then a bug comes out and fights for you', 'a veces sale un bicho que pelea por ti'], v: 1.2, w: 0.5, odd: 0.35, tags: ['insect', 'alien', 'life'], fx: (l) => [{ kind: 'SpawnCreature', pawnKind: 'Megascarab', count: 1, chance: 0.04 + 0.05 * l }] },
    { id: 'old', t: ['makes them a year older', 'los envejece un año'], v: 0.4, w: 0.3, odd: 0.45, tags: ['old', 'alien', 'dark'], fx: () => [{ kind: 'Age', amount: 1 }] },
    { id: 'friend', t: ['very rarely, whoever it hits joins you', 'muy rara vez, quien lo recibe se une a ti'], v: 1.4, w: 0.25, odd: 0.45, tags: ['social', 'mind', 'holy'], fx: (l) => [{ kind: 'JoinShooter', chance: 0.01 + 0.02 * l, who: 'People' }] },
    { id: 'flash', t: ['a flash of light', 'un destello de luz'], v: 0.1, w: 0.5, tags: ['holy', 'sun', 'machine'], fx: () => [{ kind: 'Flash', radius: 2 }] },
    { id: 'mess', t: ['leaves everything dirty', 'lo deja todo sucio'], v: -0.4, w: 0.5, tags: ['blood', 'poison', 'fungus', 'insect'], fx: () => [{ kind: 'Filth', thing: 'Filth_Slime', count: 4, radius: 2 }] },
    { id: 'scrap', t: ['sometimes leaves a piece of scrap metal', 'a veces deja un trozo de chatarra'], v: 0, w: 0.4, tags: ['rusty', 'machine', 'poor'], fx: () => [{ kind: 'Spawn', thing: 'ChunkSlagSteel', count: 1, chance: 0.12 }] },
  ],
  LIGHT: ['orb', 'beam', 'plasma', 'lasers', 'ringE', 'wave', 'zap', 'sunS', 'voidS', 'sigil', 'flare', 'wisp', 'swirlS', 'fireball'],   // drawn bright, also at night
  TURNS: ['saw', 'gearS', 'rockS', 'grenade', 'stickB', 'bombO', 'flask', 'mine', 'boneS', 'coin', 'splinter', 'blade', 'snow', 'swirlS', 'egg'],   // these turn in the air
  // the game's own, to compare with
  GAME: [['minigun', 'ametralladora', 10], ['assault rifle', 'fusil de asalto', 11], ['charge rifle', 'fusil de carga', 16], ['shotgun', 'escopeta', 18], ['sniper rifle', 'fusil de francotirador', 25]],
  hit: (res) => WRK.by(SHOT.HIT, res.hit?.id) || SHOT.HIT[0], fly: (res) => WRK.by(SHOT.FLY, res.fly?.id) || SHOT.FLY[0], also: (res) => (res.also || []).map(i => WRK.by(SHOT.ALSO, i)).filter(Boolean),
  guns: [],

  async prepare() {
    await GUNS.prepare();
    // the weapons of the project that shoot something
    try { const r = await api.brain('balance', { kind: 'rangedWeapon', all: true }); SHOT.guns = (r.rows || r || []).filter(x => x.project && x.ranged).map(x => ({ id: x.defName, label: x.label || x.defName })); } catch (e) { SHOT.guns = []; }
  },

  /** Cells one drawing of the line covers: a plain line or a lightning is stretched whole (0), beads, links and waves are repeated. */
  pieceOf: (ray, wide) => ['plain', 'twin', 'bolt'].includes(ray?.core?.k) && !['hoops', 'sparksB', 'wrap'].includes(ray?.around?.k) || !ray?.core || ray.core.k === 'bolt' ? 0 : WRK.r1({ chainL: 2, beads: 2, chevrons: 2.5, dashB: 3 }[ray.core.k] || 3) * Math.max(0.5, Math.round((wide || 1) * 2) / 2),
  // what the game wants of a weapon: a forced miss with the explosives of the game, and only with those
  bursts: (o, beam) => !!o.r && !o.fx.length && !Object.keys(SHOT.ext(o, beam)).length,

  // ------------------------------------------------------------------------------------------------ its numbers (what was typed wins)
  num(res, opt = {}) {
    const h = SHOT.hit(res), f = SHOT.fly(res), own = res.hit?.own || {}, L = GUNS.lerp, l = { weak: 0.12, fair: 0.42, strong: 0.85 }[opt.power] ?? 0.42, o = { h, f, l };
    o.dmg = own.dmg ?? Math.round(L(h.dmg, l) * (f.share || 1)); o.ap = own.ap ?? WRK.r2(L(h.ap, l)); o.speed = own.speed ?? Math.max(8, Math.round(h.speed * (f.sp || 1))); o.r = h.r ? own.r ?? WRK.r1(L(h.r, l)) : 0; o.stop = h.stop;
    for (const [k, , , v] of f.num || []) o[k] = res.fly?.own?.[k] ?? v; o.s = res.size?.s ?? 1; o.wide = res.size?.wide ?? 1; o.piece = res.size?.piece ?? SHOT.pieceOf(res.ray, o.wide); o.fx = SHOT.also(res).flatMap(a => a.fx(l, o.dmg)); o.line = !!f.line; o.trail = o.line ? SHOT.TRAIL[0] : WRK.by(SHOT.TRAIL, res.trail?.id) || SHOT.TRAIL[0];
    o.light = SHOT.LIGHT.includes(res.art?.head?.k); return o;
  },

  // ------------------------------------------------------------------------------------------------ rolling
  headFor(c, h, f) { const kinds = KIT.get('projectile').places.find(p => p.id === 'head').kinds, l = (f?.line ? ['beam', 'lasers', 'plasma', 'zap'] : h.art).map(id => kinds.find(k => k.id === id)).filter(Boolean), ok = l.filter(k => !k.odd || c.strange > 0.25), k = c.pick(ok.length ? ok : l, q => 0.4 + 3 * TAGS.fit(q.tags || [], c.theme)); return { k: k.id, p: KIT.params(k, c) }; },
  rollArt(c) { return WRK.rollArt(c, 'projectile', {}, { head: SHOT.headFor(c, SHOT.hit(c.res), SHOT.fly(c.res)) }); },
  /** The line of a laser takes the colours of its projectile. */
  rollRay(c) { const a = c.res.art?.colour?.c, r = WRK.rollArt(c, 'beam'); if (a) r.colour = { c: { main: a.main, light: a.light, dark: a.dark, accent: a.accent }, pat: 'none' }; return r; },
  rollSize(c) { const h = SHOT.hit(c.res), k = c.res.art?.head?.k, big = h.r ? 1.15 : ['bullet', 'needle', 'pellets', 'dart', 'coin', 'dropS'].includes(k) ? 0.8 : 1; return { s: WRK.r2(big * (0.85 + 0.4 * c.rnd())), spin: SHOT.TURNS.includes(k) && !SHOT.fly(c.res).line, wide: WRK.r2(0.8 + 0.6 * c.rnd()) }; },
  roleFor(res, c) { const h = res.hit?.id, f = res.fly?.id; return SHOT.fly(res).line ? 'beam' : f === 'homing' ? 'seeker' : f === 'pierce' || f === 'walls' ? 'pierce' : f === 'split' ? 'burstair' : { bomb: 'blast', fireb: 'blast', flame: 'fire', frost: 'frost', acid: 'venom', emp: 'emp', stun: 'shove', blunt: 'shove' }[h] || c.pick(['rifle', 'pistol', 'reach', 'spray']); },
  rollName: (c) => { const h = SHOT.hit(c.res); return WRK.rollName(c, SHOT.fly(c.res).line ? ['ray', 'rayo'] : h.noun); },
  gunSay: (v) => v?.id === 'new' ? WRK.tx('a new weapon: ', 'un arma nueva: ') + GUNS.role(v.role).t[PXL()] : v?.id && v.id !== 'none' ? '🔫 ' + (SHOT.guns.find(g => g.id === v.id)?.label || v.id) : WRK.tx('nobody yet', 'nadie todavía'),

  // ------------------------------------------------------------------------------------------------ the window: it flies
  /** A small scene: somebody shoots it at somebody, over and over. It stops when the window is drawn again. */
  scene(res, st) {
    const o = SHOT.num(res, st.opt), c = el('canvas'), x = c.getContext('2d'), P = 128, CELL = 34, pic = SPR.canvas(P), ray = o.line ? SPR.canvas(P) : null; c.width = 520; c.height = 120; c.dataset.key = 'mk#shot#scene'; c.style.cssText = 'display:block;width:100%;max-width:640px;margin:0 auto';
    const doc = (kid, art) => SLIB.one(KIT.get(kid), art, {}).doc; SPR.later(c, () => { SPR.paint(pic, doc('projectile', res.art), KIT.docsOf(KIT.get('projectile'))[0].views[0]); if (ray && res.ray) SPR.paint(ray, doc('beam', res.ray), KIT.docsOf(KIT.get('beam'))[0].views[0]); c.ready = true; });
    const A = 46, B = 430, Y = 74, bodies = [B, ...(o.f.x?.(o)?.pierce ? [B - 95, B + 55] : [])], time = o.line ? 0.05 : Math.max(0.18, Math.min(3, 11 / o.speed * 1.4)), all = time + 1.3, puffs = [];
    const man = (px, col) => { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(px, Y + 25, 15, 5, 0, 0, 7); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#141210'; x.fillStyle = col; x.beginPath(); x.ellipse(px, Y + 9, 11, 16, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#e8bd92'; x.beginPath(); x.arc(px, Y - 11, 10, 0, 7); x.fill(); x.stroke(); };
    const fly = (px, py, a) => { const s = CELL * 1.25 * o.s; x.save(); x.translate(px, py); x.rotate(a); x.drawImage(pic, -s / 2, -s / 2, s, s); x.restore(); };
    const COL = { Smoke: 'rgba(170,170,165,', Fire: 'rgba(255,140,40,', Sparks: 'rgba(255,225,120,', Glow: 'rgba(255,240,190,', Filth: 'rgba(150,180,60,', Blood: 'rgba(150,25,25,', Tox: 'rgba(150,190,70,' }[o.trail.id];
    const t0 = performance.now(); let last = -1, burst = null;
    const step = () => {
      if (!c.isConnected && performance.now() - t0 > 1500) return; requestAnimationFrame(step); if (!c.ready || !c.isConnected) return;
      const t = ((performance.now() - t0) / 1000) % all, k = t / time; if (t < last) { puffs.length = 0; burst = null; } last = t;
      x.clearRect(0, 0, 520, 120); x.fillStyle = SPR.ground; x.fillRect(0, 0, 520, 120); man(A, '#5f7d9a'); for (const b of bodies) man(b, '#9a5f55');
      const end = o.f.x?.(o)?.fullRange ? 505 : B, from = A + 14, at = (q) => from + (end - from) * q;
      for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i], age = t - p.t; if (age > 0.8) { puffs.splice(i, 1); continue; } x.fillStyle = COL + (0.55 * (1 - age / 0.8)).toFixed(2) + ')'; x.beginPath(); x.arc(p.x, p.y, 3 + age * 11, 0, 7); x.fill(); }
      if (o.line) { const a = 1 - Math.max(0, t - 0.06) / 0.35; if (a > 0) { const w = CELL * 1.25 * o.wide; x.save(); x.globalAlpha = Math.min(1, a); x.translate(from, Y - 2); x.rotate(-Math.PI / 2); const n = o.piece ? Math.max(1, Math.round((end - from) / CELL / o.piece)) : 1, h = (end - from) / n; for (let i = 0; i < n; i++) x.drawImage(ray, -w / 2, i * h, w, h + 0.5); x.restore(); } }
      else if (k < 1) {
        const spin = res.size?.spin ? t * 9 : 0, up = o.f.id === 'arc' ? Math.sin(k * Math.PI) * 44 * Math.min(1.2, o.high * 2) : 0, sway = o.f.id === 'homing' ? Math.sin(k * 9) * 13 * (1 - k) : 0, px = at(k), py = Y - 2 - up + sway;
        if (o.f.id === 'split' && k > 0.4) for (let i = 0; i < Math.max(2, Math.round(o.parts)); i++) { const n = Math.max(2, Math.round(o.parts)), a = (i / (n - 1) - 0.5) * o.open * Math.PI / 180, d = px - at(0.4); fly(at(0.4) + Math.cos(a) * d, Y - 2 + Math.sin(a) * d, Math.PI / 2 + a + spin); } else fly(px, py, Math.PI / 2 + spin);
        if (COL && (!puffs.length || px - puffs[puffs.length - 1].x > 13 * (o.trail.every || 1))) puffs.push({ x: px - 8, y: py, t });
      }
      if (k >= 1 && t < time + 0.4) { const q = (t - time) / 0.4, rad = o.r ? o.r * CELL * 0.8 : 9; x.strokeStyle = `rgba(255,${o.r ? 170 : 240},${o.r ? 60 : 200},${(1 - q).toFixed(2)})`; x.lineWidth = o.r ? 5 : 2.5; x.fillStyle = `rgba(255,150,40,${(o.r ? 0.4 * (1 - q) : 0).toFixed(2)})`; x.beginPath(); x.arc(end > B ? B : end, Y, 4 + rad * q, 0, 7); x.fill(); x.stroke(); }
    };
    requestAnimationFrame(step); return c;
  },
  facts(res, st) {
    const o = SHOT.num(res, st.opt), tx = WRK.tx, near = SHOT.GAME.filter(g => g[2] <= o.dmg).pop();
    return [[tx('Each hit', 'Cada golpe'), o.dmg ? tx(`${o.dmg} damage, goes through ${Math.round(o.ap * 100)}% of the armour`, `${o.dmg} de daño, atraviesa el ${Math.round(o.ap * 100)}% de la armadura`) + (o.r ? tx(`, in a circle of ${o.r} cells`, `, en un círculo de ${o.r} casillas`) : '') : tx('no damage', 'sin daño')],
      [tx('In the game', 'En el juego'), o.dmg && !['emp', 'stun'].includes(o.h.id) ? SHOT.GAME.map(g => `${tx(g[0], g[1])} ${g[2]}`).join(' · ') : ''],
      [tx('Speed', 'Velocidad'), o.line ? tx('at once', 'al instante') : tx(`${o.speed} (a rifle bullet: 70, an arrow: 45)`, `${o.speed} (una bala de fusil: 70, una flecha: 45)`)],
      [tx('Also', 'Además'), SHOT.also(res).map(a => Builder.tx(a.t)).join(', ')], [tx('Shot by', 'Lo dispara'), SHOT.gunSay(res.who), !res.who || res.who.id === 'none' ? 'bad' : '']];
  },
  head(res, st) {
    const h = WRK.head('projectile', res.art, [0], 'shot', SHOT.facts(res, st)); h.prepend(SHOT.scene(res, st)); if (SHOT.num(res, st.opt).line && res.ray) h.querySelector('.sprpics').appendChild(WRK.pic('beam', res.ray, 0, 150, 'mk#shot#rayPic')); return h;
  },
  recipe() {
    const tx = WRK.tx, num = (c) => SHOT.num(c.res, c.opt), S = () => MAKER.s, line = (s) => SHOT.fly(s.res).line;
    // the picture follows another way of flying or hitting, unless it is locked
    const redraw = (n) => { const s = S(), res = Object.assign({}, s.res, n); if (!s.lock.name && s.res.name) s.res.name = SHOT.rollName(Object.assign({}, MAKER.ctx(s, 'name'), { res })); if (s.lock.art || !s.res.art) return; const c = MAKER.ctx(s, 'art'); s.res.art = Object.assign(MAKER.copy(s.res.art), { head: SHOT.headFor(c, SHOT.hit(res), SHOT.fly(res)), _docs: undefined }); if (!s.lock.size) s.res.size = Object.assign({}, s.res.size, { spin: SHOT.TURNS.includes(s.res.art.head.k) && !SHOT.fly(res).line }); if (!s.lock.who && s.res.who?.id === 'new') s.res.who = Object.assign({}, s.res.who, { role: SHOT.roleFor(res, c) }); };
    const art = WRK.art('shot', 'projectile', (c) => SHOT.rollArt(c), ['head', 'tip', 'fins', 'around', 'trail']), ray = WRK.art('ray', 'beam', (c) => SHOT.rollRay(c), ['core', 'around']);
    return {
      id: 'shot', icon: '💥', t: ['Bullet, laser or projectile', 'Bala, láser o proyectil'], d: ['Anything that is shot or thrown: what it does, how it flies, what it leaves behind, its picture. You see it fly.', 'Cualquier cosa que se dispara o se lanza: qué hace, cómo vuela, qué deja detrás, su imagen. Lo ves volar.'], prepare: () => SHOT.prepare(),
      options: [
        { id: 'like', t: ['Kind', 'Clase'], def: '', values: [['', ['anything', 'cualquiera']], ['bullet', ['bullets and arrows', 'balas y flechas']], ['laser', ['lasers', 'láseres']], ['blast', ['things that explode', 'cosas que explotan']], ['magic', ['magic and strange', 'mágico y raro']]] },
        { id: 'power', t: ['Strength', 'Fuerza'], def: 'fair', values: [['weak', ['weak', 'débil']], ['fair', ['like a good gun of the game', 'como una buena arma del juego']], ['strong', ['strong', 'fuerte']]] },
      ],
      head: (res, st) => SHOT.head(res, st), title: (res) => res.name?.[WRK.lang()] || '?',
      lines: [
        WRK.one('shot', 'hit', ['What it does', 'Qué hace'], SHOT.HIT, { w: (q, c) => ({ bullet: ['bullet', 'arrow', 'stab'].includes(q.id) ? 6 : 0.01, laser: q.id === 'burn' ? 9 : ['emp', 'frost'].includes(q.id) ? 0.4 : 0.01, blast: q.r ? 9 : 0.01, magic: ['burn', 'flame', 'frost', 'acid', 'stun', 'none', 'cut'].includes(q.id) ? 3 : 0.02 })[c.opt.like] ?? 1,
          fix: (q, v) => { redraw({ hit: { id: q.id } }); return { id: q.id, own: {} }; }, more: (v, c, set) => { const o = num(c); return WRK.numbers('shot', [['dmg', 'damage', 'daño'], ['ap', 'through armour (0-1)', 'atraviesa armadura (0-1)'], ['speed', 'speed', 'velocidad'], ...(o.r ? [['r', 'circle', 'círculo']] : [])], o, v.own || {}, (n) => { if (n.dmg !== undefined) n.dmg = Math.round(n.dmg); if (n.speed !== undefined) n.speed = Math.max(1, n.speed); set({ id: v.id, own: n }); }); } }),
        WRK.one('shot', 'fly', ['How it flies', 'Cómo vuela'], SHOT.FLY, { ok: (q, c) => !q.ok || q.ok(SHOT.hit(c.res)), w: (q, c) => c.opt.like === 'laser' ? (q.line ? 8 : q.id === 'straight' || q.id === 'fast' ? 1 : 0.05) : c.opt.like === 'bullet' ? (q.line ? 0.01 : 1) : q.line && !['burn', 'emp', 'stun', 'flame', 'frost'].includes(SHOT.hit(c.res).id) ? 0.04 : q.id === 'arc' && SHOT.hit(c.res).r ? 3 : 1,
          fix: (q) => { redraw({ fly: { id: q.id } }); return { id: q.id, own: {} }; }, more: (v, c, set) => { const f = SHOT.fly(c.res), o = num(c); return f.num ? WRK.numbers('shotfly', f.num, o, v.own || {}, (n) => set({ id: v.id, own: n })) : el('span'); } }),
        Object.assign(WRK.one('shot', 'trail', ['What it leaves behind', 'Qué deja detrás'], SHOT.TRAIL), { when: (s) => !line(s) }),
        WRK.many('shot', 'also', ['What else happens', 'Qué más pasa'], SHOT.ALSO, '＋', { ok: (q, c) => !q.ok || q.ok(c.res), roll: (c) => WRK.rollMany(c, SHOT.ALSO, (c.res.hit?.id === 'none' ? 1 : 0) + (c.chance(0.45 + c.strange * 0.4) ? 1 : 0) + (c.chance(c.strange * 0.6) ? 1 : 0), q => (!q.ok || q.ok(c.res)) && !(c.res.hit?.id === 'none' && ['mess', 'scrap', 'flash'].includes(q.id))) }),
        art, Object.assign(ray, { id: 'ray', t: ['The line of the laser', 'La línea del láser'], when: line }),
        { id: 'size', t: ['Size', 'Tamaño'], roll: (c) => SHOT.rollSize(c), show: (v) => v ? `${v.s} ${tx('cells', 'casillas')}${v.spin ? ' · ' + tx('turns in the air', 'gira en el aire') : ''}` : '—',
          edit: (v, c, set) => { const b = el('div', 'whrow'), put = (k, x) => set(Object.assign({}, v, { [k]: x })), one = (k, lab, key) => b.append(el('span', 'small', lab), AR.num(v[k], '', 'mk#shot#' + key, (x) => +x > 0 && put(k, WRK.cl(+x, 0.1, 12)), '62px')); one('s', tx('cells', 'casillas'), 'size'); if (line(S())) { one('wide', tx('width of the line', 'ancho de la línea'), 'wide'); b.append(el('span', 'small', tx('its drawing repeats every', 'su dibujo se repite cada')), AR.num(num(MAKER.ctx(S(), 'size')).piece, '0', 'mk#shot#piece', (x) => put('piece', +x > 0 ? WRK.cl(+x, 0.3, 60) : 0), '62px'), el('span', 'small dim', tx('cells (0 = once, stretched)', 'casillas (0 = una vez, estirado)'))); } const l = el('label', 'small'); l.append(PX.check(!!v.spin, 'mk#shot#spin', (on) => put('spin', on)), ' ' + tx('turns in the air', 'gira en el aire')); b.append(l); return b; } },
        WRK.name('shot', (c) => SHOT.rollName(c)),
        { id: 'who', t: ['Who shoots it', 'Quién lo dispara'], roll: (c) => ({ id: 'new', role: SHOT.roleFor(c.res, c), seed: Math.floor(c.rnd() * 1e9) }), show: (v) => SHOT.gunSay(v),
          edit: (v, c, set) => { const b = el('div', 'whrow'); b.append(PX.sel([['new', tx('a new weapon', 'un arma nueva')], ...SHOT.guns.map(g => [g.id, '🔫 ' + g.label]), ['none', tx('nobody yet (I give it to a weapon later)', 'nadie todavía (ya se lo daré a un arma)')]], v.id, 'mk#shot#who', (n) => set(Object.assign({}, v, { id: n }))));
            if (v.id === 'new') b.append(PX.sel(GUNS.ROLES.map(r => [r.id, r.t[PXL()]]), v.role, 'mk#shot#role', (n) => set(Object.assign({}, v, { role: n })))); else if (v.id !== 'none') b.append(el('div', 'small dim', tx('That weapon will shoot this instead of what it shoots now.', 'Esa arma disparará esto en vez de lo que dispara ahora.'))); return b; } },
      ],
      points: (res, st) => { const v = WRK.r1(SHOT.also(res).reduce((a, q) => a + q.v, 0) + (SHOT.fly(res).v || 0) + (SHOT.num(res, st.opt).trail.v || 0) + (st.opt.power === 'strong' ? 1.5 : 0)), weak = WRK.r1((SHOT.fly(res).share ? (1 - SHOT.fly(res).share) * 4 : 0) + (st.opt.power === 'weak' ? 1.5 : 0) + 1.6); return { good: v, bad: weak, cls: v > weak + 2.5 ? 'bad' : '', text: v > weak + 2.5 ? tx('it does a lot: give it to a slow or expensive weapon', 'hace muchas cosas: dáselo a un arma lenta o cara') : tx('fine for a normal weapon', 'va bien para un arma normal') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'), o = SHOT.num(res, st.opt); g.append(WRK.pic(o.line ? 'beam' : 'projectile', o.line ? res.ray : res.art, 0, 96)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', `${Builder.tx(o.h.t)} · ${Builder.tx(o.f.t)}${o.dmg ? ' · ' + o.dmg : ''}`)); return d; },
      make: (res, st) => SHOT.make(res, st),
    };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  rayDef: (name, path, art) => `  <FleckDef ParentName="FleckBase">\n    <defName>${name}</defName>\n    <graphicData>\n      <texPath>${path}</texPath>\n      <shaderType>${['chainL', 'vineL'].includes(art?.core?.k) ? 'Mote' : 'TransparentPostLight'}</shaderType>\n      <renderInstanced>true</renderInstanced>\n    </graphicData>\n    <altitudeLayer>MoteOverhead</altitudeLayer>\n    <solidTime>0.08</solidTime>\n    <fadeOutTime>0.3</fadeOutTime>\n  </FleckDef>`,
  /** The Studio's fields and the effects of a projectile: what is written into its extension. */
  ext(o, beam) { const x = Object.assign({}, o.f.x?.(o)); if (!x.maxHits) delete x.maxHits; if (o.trail.id !== 'None') Object.assign(x, { trail: o.trail.kind || o.trail.id, trailEvery: o.trail.every }, o.trail.x); if (beam) Object.assign(x, { beam, beamWidth: o.wide }, o.piece ? { beamPiece: o.piece } : {}); return x; },
  xml(dn, res, o, tex, beam) {
    const val = (v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, li = (e, pad) => `${pad}<li>\n${Object.entries(e).map(([k, v]) => Array.isArray(v) ? `${pad}  <${k}>\n${v.map(y => li(y, pad + '    ')).join('\n')}\n${pad}  </${k}>` : `${pad}  <${k}>${val(v)}</${k}>`).join('\n')}\n${pad}</li>`;
    const x = SHOT.ext(o, beam), studio = !!(o.fx.length || Object.keys(x).length), pj = Object.assign({ damageDef: o.h.dd, damageAmountBase: o.dmg, armorPenetrationBase: o.ap, stoppingPower: o.stop, speed: o.speed }, o.r ? { explosionRadius: o.r } : {}, o.f.pj?.(o), res.size?.spin && !o.line ? { spinRate: 3 } : {}, o.f.id === 'arc' ? { shadowSize: 0.6 } : {});
    return `  <ThingDef ParentName="BaseBullet">
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(res.name.en)}</label>${studio ? '\n    <thingClass>{NS}.Projectile_Studio</thingClass>' : o.r ? '\n    <thingClass>Projectile_Explosive</thingClass>' : ''}
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>${o.light ? '\n      <shaderType>TransparentPostLight</shaderType>' : ''}${o.s !== 1 ? `\n      <drawSize>${o.s}</drawSize>` : ''}
    </graphicData>
    <projectile>
${Object.entries(pj).map(([k, v]) => `      <${k}>${val(v)}</${k}>`).join('\n')}
    </projectile>${studio ? `
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioProjectile">${Object.entries(x).map(([k, v]) => `\n        <${k}>${val(v)}</${k}>`).join('')}${o.fx.length ? `
        <effects>
${o.fx.map(e => li(e, '          ')).join('\n')}
        </effects>` : ''}
      </li>
    </modExtensions>` : ''}
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), free = WRK.names(P), o = SHOT.num(res, st.opt), N = Builder.camel(res.name.en), dn = free('Shot_' + N), base = `Things/${P}/Projectiles/${dn.slice(P.length + 1)}`, how = { seed: st.seed, theme: st.theme, strange: st.strange }, defs = [], es = { [dn + '.label']: res.name.es };
    const pic = await SPR.save(KIT.get('projectile'), res.art, {}, base, how); let beam = null;
    if (o.line) { beam = free(dn.slice(P.length + 1) + '_Beam'); const w = await SPR.save(KIT.get('beam'), res.ray, {}, base + '_Beam', how); defs.push(SHOT.rayDef(beam, w.tex, res.ray)); }
    defs.unshift(SHOT.xml(dn, res, o, pic.tex, beam));
    if (res.who?.id === 'new') {   // a weapon of its own, with the numbers of its kind (see makerguns.js)
      const r = GUNS.role(res.who.role), g = { role: r.id, seed: res.who.seed || st.seed, own: {} }, lv = { weak: 0.1, fair: 0.45, strong: 0.85 }[st.opt.power] ?? 0.45, q = GUNS.num(g, lv, {}), gn = free('Gun_' + N), kit = KIT.get('gun'), rnd = NameGen.rng((st.seed ^ 0x3b1) >>> 0), theme = TAGS.theme(st.theme || '');
      const c = Object.assign(MAKER.ctx(st, 'gunlook')), look = { theme: st.theme || '', strange: Math.min(0.5, st.strange), colour: KIT.rollColour(kit, c), grip: r.art.grip ? r.art.grip[0] : 'curved', motif: null }; if (o.light && res.art.colour?.c?.accent && look.colour.c.accent) look.colour.c.accent = res.art.colour.c.accent;
      const gp = await SPR.save(kit, GUNS.sprite({ look }, g, lv), {}, `Things/${P}/Weapons/${gn.slice(P.length + 1)}`, how), label = [`${res.name.en} ${r.t[0]}`, `${r.t[1]} (${res.name.es})`], say = SENT.make('weapon', { rnd, theme });
      q.miss = SHOT.bursts(o, beam) ? q.miss || 1.4 : 0; const desc = [`A ${r.t[0]} that shoots this: ${res.name.en}. ${say.en}`, `${GUNS.up(r.t[1])} que dispara esto: ${res.name.es}. ${say.es}`];
      defs.push(GUNS.gunXml(gn, dn, r, q, label[0], desc[0], gp.tex, { opt: { foes: false } }, `${P}_${N}`)); Object.assign(es, { [gn + '.label']: label[1], [gn + '.description']: desc[1] });
    }
    await WRK.write('Projectiles', defs, es, dn);
    if (res.who?.id && !['new', 'none'].includes(res.who.id)) await AR.editOther(res.who.id, [{ op: 'set', path: 'verbs/li[0]/defaultProjectile', value: dn }, SHOT.bursts(o, beam) ? { op: 'set', path: 'verbs/li[0]/forcedMissRadius', value: '1.4' } : { op: 'remove', path: 'verbs/li[0]/forcedMissRadius' }]);
    return dn;
  },

  // ------------------------------------------------------------------------------------------------ the line of a laser, from the card of a projectile
  /** Opens the line's window for the projectile on the card; `beam` = the one it has. */
  async rayCard(beam) {
    const n = Builder.node, P = await Builder.prefix(), name = beam || n.defName + '_Beam', el0 = beam ? (await AR.other(beam))?.el : null, tex = el0 ? AR.val(AR.child(el0, 'graphicData'), 'texPath') : `Things/${P}/Projectiles/${name}`, target = { def: n.defName, kind: 'beam', label: Builder.desc.label || n.defName, base: tex, beam: name };
    let saved = null; try { const f = SPR.shapeFile(tex); if (await api.exists(f)) saved = JSON.parse(await api.read(f)); } catch (e) { }
    if (saved?.kit === 'beam') return MAKER.open('spr_beam', { state: SPR.stateOf(saved), target });
    const r = MAKER.recipes.find(x => x.id === 'spr_beam'), st = MAKER.blank(r); st.theme = SPR.themeOf(target.label); st.seed = MAKER.newSeed(); MAKER.roll(r, st); return MAKER.open('spr_beam', { state: st, target });
  },
  /** The new picture of the line: writes its def when there is none and tells the projectile. */
  async putRay(T, w) {
    const f = (Overview.nodes || []).find(n => n.defName === T.beam), sh = ['chainL', 'vineL'].includes(w.res?.core?.k) ? 'Mote' : 'TransparentPostLight';
    if (f?.file && !f.official) { await FormView.applyToFile(f.file, T.beam, [{ op: 'set', path: 'graphicData/texPath', value: w.tex }, { op: 'set', path: 'graphicData/shaderType', value: sh }]); await Builder.afterChange(T.def); }
    else { await Builder.addDefs('Beams', [SHOT.rayDef(T.beam, w.tex, w.res)]); await Builder.afterChange(T.def); }
    const piece = SHOT.pieceOf(w.res, 1); await PROJ.ensure((b) => [{ op: 'set', path: b + 'beam', value: T.beam }, piece ? { op: 'set', path: b + 'beamPiece', value: String(piece) } : { op: 'remove', path: b + 'beamPiece' }]);
  },
};
MAKER.recipes.push(SHOT.recipe());
