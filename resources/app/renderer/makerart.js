// THE WORK OF ART MAKER (plan 6, A1 and A2): a sculpture (spritekit13.js) or something for a wall (spritekit14.js: painting, tapestry,
// relief, poster, mosaic, stained glass) with its picture, its size, what it is made of, how its beauty
// changes with its quality, what happens to whoever admires it, and what the game tells about it. It is made at the art bench.
//   res = { what, size, art, stuff, qual, good, weak, told, name, text }    the numbers are worked out by SCU.num (never stored)
'use strict';

const SCU = {
  Q: [['awful', 'horrible'], ['poor', 'pobre'], ['normal', 'normal'], ['good', 'buena'], ['excellent', 'excelente'], ['masterwork', 'obra maestra'], ['legendary', 'legendaria']],
  // what it is. wall = it hangs on a wall; stuffs = what it can be made of; cost = when it has its own colours (k = its number)
  WHAT: [
    { id: 'sculpture', t: ['a sculpture', 'una escultura'], w: 4, kit: 'statue', stuffs: ['any', 'stone', 'metal', 'wood', 'cloth', 'paint'] },
    { id: 'portrait', t: ['a statue of somebody of the colony, with their real look', 'una estatua de alguien de la colonia, con su aspecto de verdad'], w: 2, kit: 'statue', person: true, stuffs: ['any', 'stone', 'metal', 'wood', 'paint'], noun: [['likeness', 'efigie fiel'], ['statue of honour', 'estatua de honor'], ['figure', 'figura'], ['tribute', 'homenaje']], tags: ['social', 'royal', 'old'] },
    { id: 'painting', t: ['a painting', 'un cuadro'], w: 2, kit: 'wallart', wall: true, stuffs: ['paint'], noun: [['painting', 'cuadro'], ['portrait', 'retrato'], ['landscape', 'paisaje']], cost: (k) => ({ WoodLog: k * 0.6, Cloth: k * 0.3, Chemfuel: k * 0.1 }), tags: ['social', 'royal', 'smart'] },
    { id: 'tapestry', t: ['a tapestry', 'un tapiz'], w: 1, kit: 'wallart', wall: true, stuffs: ['paint', 'cloth'], noun: [['tapestry', 'tapiz'], ['hanging', 'colgadura']], cost: (k) => ({ Cloth: k * 1.2 }), tags: ['royal', 'old', 'social'] },
    { id: 'relief', t: ['a relief carved in a slab', 'un relieve tallado en una losa'], w: 1, kit: 'wallart', wall: true, stuffs: ['any', 'stone', 'metal', 'wood'], noun: [['relief', 'relieve'], ['carved slab', 'losa tallada'], ['frieze', 'friso']], tags: ['stone', 'holy', 'strong'] },
    { id: 'poster', t: ['a poster', 'un cartel'], w: 0.6, kit: 'wallart', wall: true, stuffs: ['paint'], easy: 0.3, noun: [['poster', 'cartel'], ['sign', 'letrero']], cost: (k) => ({ Cloth: k * 0.4 }), tags: ['smart', 'poor', 'social'] },
    { id: 'mosaic', t: ['a mosaic of small tiles', 'un mosaico de teselas'], w: 0.6, kit: 'wallart', wall: true, stuffs: ['paint'], noun: [['mosaic', 'mosaico']], cost: (k) => ({ BlocksMarble: k * 0.6, BlocksSlate: k * 0.4 }), tags: ['old', 'water', 'sun'] },
    { id: 'glass', t: ['stained glass', 'una vidriera'], w: 0.5, kit: 'wallart', wall: true, stuffs: ['paint'], noun: [['stained glass', 'vidriera'], ['glass window', 'vitral']], cost: (k) => ({ Steel: k * 0.7, Chemfuel: k * 0.3 }), tags: ['holy', 'royal', 'sun'] },
  ],
  THING: { WoodLog: ['wood', 'madera'], Cloth: ['cloth', 'tela'], Chemfuel: ['chemfuel', 'quimiocombustible'], BlocksMarble: ['marble blocks', 'bloques de mármol'], BlocksSlate: ['slate blocks', 'bloques de pizarra'], Steel: ['steel', 'acero'] },
  what: (res) => WRK.by(SCU.WHAT, res?.what?.id) || SCU.WHAT[0], kit: (res) => KIT.get(SCU.what(res).kit),
  // the first three are the numbers of the game's own sculptures. draw = how big the picture is, in cells
  SIZE: [
    { id: 'small', t: ['small (1 cell)', 'pequeña (1 casilla)'], w: 2, cells: 1, draw: 1.15, beauty: 50, work: 18000, stuff: 50, hp: 90, mass: 3, fill: 0.35, noun: [['figurine', 'figurilla'], ['bust', 'busto'], ['idol', 'ídolo'], ['small sculpture', 'escultura pequeña']] },
    { id: 'large', t: ['large (1 cell, tall)', 'grande (1 casilla, alta)'], w: 2.4, cells: 1, draw: 2, beauty: 100, work: 30000, stuff: 100, hp: 150, mass: 7, fill: 0.5, noun: [['statue', 'estatua'], ['sculpture', 'escultura'], ['effigy', 'efigie']] },
    { id: 'grand', t: ['grand (2 × 2)', 'enorme (2 × 2)'], w: 1.4, cells: 2, draw: 3, beauty: 400, work: 105000, stuff: 400, hp: 300, mass: 28, fill: 0.5, noun: [['great statue', 'gran estatua'], ['monument', 'monumento'], ['memorial', 'monumento conmemorativo']] },
    { id: 'colossal', t: ['colossal (3 × 3)', 'colosal (3 × 3)'], w: 0.5, odd: 0.25, cells: 3, draw: 4.6, beauty: 850, work: 230000, stuff: 850, hp: 700, mass: 90, fill: 0.7, noun: [['colossus', 'coloso'], ['titan', 'titán']] },
  ],
  WALL: [
    { id: 'w1', t: ['1 cell of wall', '1 casilla de muro'], w: 2.4, cells: 1, draw: 1, beauty: 25, work: 9000, stuff: 25, hp: 50, mass: 1.5, like: 'small' },
    { id: 'w2', t: ['2 cells of wall', '2 casillas de muro'], w: 1.8, cells: 2, draw: 1.9, beauty: 60, work: 20000, stuff: 55, hp: 80, mass: 4, like: 'large' },
    { id: 'w3', t: ['3 cells: it fills the wall', '3 casillas: llena el muro'], w: 0.8, cells: 3, draw: 2.8, beauty: 150, work: 50000, stuff: 130, hp: 120, mass: 10, like: 'grand' },
  ],
  sizes: (res) => SCU.what(res).wall ? SCU.WALL : SCU.SIZE,
  STUFF: [
    { id: 'any', t: ['metal, wood or stone (as in the game)', 'metal, madera o piedra (como en el juego)'], w: 3, cats: ['Metallic', 'Woody', 'Stony'] }, { id: 'stone', t: ['only stone', 'solo piedra'], w: 1.2, cats: ['Stony'], tags: ['stone', 'old', 'holy'] },
    { id: 'metal', t: ['only metal', 'solo metal'], w: 1, cats: ['Metallic'], tags: ['machine', 'strong', 'royal'] }, { id: 'wood', t: ['only wood', 'solo madera'], w: 1, cats: ['Woody'], tags: ['wood', 'plant', 'poor', 'old'] },
    { id: 'cloth', t: ['cloth and leather', 'tela y cuero'], w: 0.4, odd: 0.2, cats: ['Fabric', 'Leathery'], tags: ['social', 'beast', 'small'] },
    { id: 'paint', t: ['painted in its own colours', 'pintada con sus propios colores'], w: 1.2, cats: null, tags: ['social', 'food', 'sun'] },
  ],
  // beauty by quality: seven numbers that multiply it. null = the game's
  GAME: [-0.1, 0.5, 1, 2, 3, 5, 8],
  QUAL: [
    { id: 'game', t: ['as in the game', 'como en el juego'], w: 3, k: null },
    { id: 'even', t: ['for everybody: nearly the same whoever makes it', 'para todos: casi igual la haga quien la haga'], w: 1, k: [0.7, 0.9, 1.1, 1.4, 1.8, 2.3, 3], tags: ['social', 'poor', 'calm'], say: ['Even a beginner makes a good one.', 'Hasta quien empieza hace una buena.'] },
    { id: 'genius', t: ['only for the great: ugly until it is excellent', 'solo para grandes artistas: fea hasta que es excelente'], w: 1, k: [-1, -0.3, 0.4, 1.4, 4, 8, 14], tags: ['mind', 'royal', 'smart'], say: ['Most people should not even try.', 'La mayoría no debería ni intentarlo.'] },
    { id: 'charm', t: ['the worse, the better', 'cuanto peor, mejor'], w: 0.5, odd: 0.2, k: [4, 2.5, 1, 1, 1.5, 3, 6], tags: ['social', 'small', 'food'], say: ['The clumsy ones are the ones everybody loves.', 'Las torpes son las que quiere todo el mundo.'] },
    { id: 'flat', t: ['always the same', 'siempre igual'], w: 0.5, k: [1, 1, 1, 1, 1, 1, 1], tags: ['machine', 'stone'], say: ['They all come out of the same mould.', 'Todas salen del mismo molde.'] },
    { id: 'own', t: ['my own numbers', 'mis propios números'], w: 0, k: [0, 0.5, 1, 2, 3, 5, 8] },
  ],
  // what it does to whoever admires it is a rule on its card ("somebody enjoys it"), so it can be changed there like any other
  GOOD: [
    { id: 'calm', t: ['whoever admires it feels better', 'quien la admira se siente mejor'], v: 0.8, w: 1.4, not: ['eerie'], mood: 4, tags: ['calm', 'holy', 'life', 'sleep'], say: ['Looking at it for a while helps.', 'Mirarla un rato ayuda.'], th: ['admired %', 'admirar: %', 'I looked at it for a long time. Something in me got quiet.', 'La miré mucho rato. Algo en mí se quedó tranquilo.'] },
    { id: 'muse', t: ['now and then it inspires somebody', 'de vez en cuando inspira a alguien'], v: 1.2, w: 0.9, tags: ['mind', 'smart', 'royal', 'social'], say: ['People come back from it with ideas.', 'La gente vuelve de verla con ideas.'] },
    { id: 'wakes', t: ['admiring it takes away some tiredness', 'admirarla quita algo de cansancio'], v: 0.7, w: 0.8, tags: ['sun', 'fast', 'life'], say: ['Nobody yawns in front of it.', 'Nadie bosteza delante de ella.'] },
    { id: 'glow', t: ['gives light', 'da luz'], v: 0.3, w: 0.9, tags: ['fire', 'holy', 'space', 'fungus'], say: ['It shines a little in the dark.', 'Brilla un poco en la oscuridad.'] },
    { id: 'proud', t: ['whoever it shows is proud of it', 'a quien muestra le hace sentir orgullo'], v: 0.5, w: 2, person: true, mood: 6, days: 4, rule: (m) => [{ on: 'Portrayed', actions: [{ cls: 'Action_Thought', target: 'Other', thought: m }] }], tags: ['royal', 'social'], say: ['It is hard to pass by your own statue without a smile.', 'Cuesta pasar delante de tu propia estatua sin sonreír.'], th: ['a statue of me: %', 'una estatua de mí: %', 'They have made a statue of me. Of me!', 'Han hecho una estatua de mí. ¡De mí!'] },
    { id: 'dearest', t: ['comforts the friends and the family of whoever it shows', 'consuela a los amigos y a la familia de quien muestra'], v: 0.8, w: 2, person: true, mood: 5, days: 2, rule: (m) => ['Lover', 'Family', 'Friend'].map(b => ({ on: 'Enjoyed', otherBond: b, actions: [{ cls: 'Action_Thought', target: 'Other', thought: m }] })), tags: ['heal', 'calm', 'holy', 'life'], say: ['Those who loved them come here when it gets late.', 'Quienes le querían vienen aquí cuando se hace tarde.'], th: ['somebody dear, in %', 'alguien querido, en %', 'I went to see the statue. For a moment it was like being together.', 'Fui a ver la estatua. Por un momento fue como estar juntos.'] },
    { id: 'quick', t: ['quick to make', 'rápida de hacer'], v: 0.8, w: 0.9, not: ['slow'], work: 0.6, tags: ['fast', 'poor', 'small'], say: ['It is done before you know it.', 'Se termina antes de darse cuenta.'] },
    { id: 'tough', t: ['endures a lot, does not burn', 'aguanta mucho y no arde'], v: 0.4, w: 0.8, hp: 2.5, not: ['frail'], tags: ['strong', 'stone', 'machine'], say: ['It has outlived whole towns.', 'Ha sobrevivido a pueblos enteros.'] },
    { id: 'grandest', t: ['more beautiful than most', 'más bella que la mayoría'], v: 0.9, w: 1, not: ['plain'], beauty: 1.3, tags: ['royal', 'holy', 'old'], say: ['Conversations stop in front of it.', 'Delante de ella se paran las conversaciones.'] },
  ],
  WEAK: [
    { id: 'eerie', t: ['whoever admires it feels watched', 'quien la admira se siente observado'], v: 0.8, w: 1, mood: -3, tags: ['scary', 'dark', 'alien', 'mind'], say: ['Its eyes follow you to the door.', 'Sus ojos te siguen hasta la puerta.'], th: ['watched by %', 'observado: %', 'I was looking at it, and then I felt that it was looking at me.', 'La estaba mirando y entonces sentí que ella me miraba a mí.'] },
    { id: 'rival', t: ['whoever cannot stand the one it shows gets angry near it', 'quien no soporta a la persona que muestra se enfada al pasar cerca'], v: 0.5, w: 1.6, person: true, mood: -4, days: 1, rule: (m) => [{ on: 'PawnNear', nearWho: 'Colonist', value: 4, cooldownTicks: 15000, otherBond: 'Rival', actions: [{ cls: 'Action_Thought', target: 'Other', thought: m }] }], tags: ['social', 'blood', 'mind'], say: ['Not everybody likes who it is.', 'No a todo el mundo le gusta quién es.'], th: ['that face again: %', 'otra vez esa cara: %', 'Of all the people here, they had to make a statue of that one.', 'Con toda la gente que hay, y le han hecho una estatua a esa persona.'] },
    { id: 'slow', t: ['takes much longer to make', 'cuesta mucho más tiempo hacerla'], v: 0.8, w: 1.1, not: ['quick'], work: 1.7, tags: ['old', 'calm', 'smart'], say: ['There are a thousand small details.', 'Tiene mil detalles pequeños.'] },
    { id: 'dear', t: ['needs a lot of material', 'necesita mucho material'], v: 0.6, w: 1, stuff: 1.7, tags: ['royal', 'strong', 'stone'], say: ['Half of the block ends up on the floor.', 'Medio bloque acaba en el suelo.'] },
    { id: 'expert', t: ['only for people who know (Artistic 8)', 'solo para quien sabe (Arte 8)'], v: 0.5, w: 1, skill: 8, tags: ['mind', 'smart', 'royal'], say: ['A beginner would only ruin the material.', 'Alguien que empieza solo estropearía el material.'] },
    { id: 'frail', t: ['breaks easily', 'se rompe con facilidad'], v: 0.4, w: 0.9, hp: 0.4, not: ['tough'], tags: ['small', 'poor', 'plant'], say: ['Please do not touch it.', 'Por favor, no la toques.'] },
    { id: 'heavy', t: ['weighs a lot', 'pesa mucho'], v: 0.3, w: 0.9, mass: 4, tags: ['stone', 'strong'], say: ['Choose well where to put it.', 'Elige bien dónde ponerla.'] },
    { id: 'plain', t: ['less beautiful than it could be', 'menos bella de lo que podría'], v: 0.7, w: 0.8, beauty: 0.7, tags: ['poor', 'rusty'], say: ['It means well.', 'Tiene buena intención.'] },
  ],
  // a statue of somebody (Portraits.cs): who it shows, how they stand
  WHO: [
    { id: 'Friend', t: ['somebody dear to whoever makes it', 'alguien querido por quien la hace'], w: 3 }, { id: 'Maker', t: ['whoever makes it', 'quien la hace'], w: 0.8, tags: ['royal'] }, { id: 'Anyone', t: ['anybody of the colony', 'cualquiera de la colonia'], w: 1 },
    { id: 'BestArtist', t: ['the best artist', 'quien mejor hace arte'], w: 0.5, tags: ['smart', 'mind'] }, { id: 'BestFighter', t: ['the best fighter', 'quien mejor lucha'], w: 1, tags: ['strong', 'fierce', 'blood'] }, { id: 'Oldest', t: ['the oldest one', 'la persona de más edad'], w: 0.5, tags: ['old', 'calm'] }, { id: 'Newest', t: ['the last one to arrive', 'la última persona en llegar'], w: 0.4 },
    { id: 'LastDead', t: ['the last one who died', 'la última persona que murió'], w: 1.4, tags: ['dark', 'holy', 'old', 'calm'] }, { id: 'Leader', t: ['the one who leads (or the best with people)', 'quien manda (o quien mejor trata a la gente)'], w: 0.8, tags: ['royal', 'holy'] },
  ],
  POSE: [
    { id: 'Plain', t: ['standing, with empty hands', 'de pie, con las manos vacías'], w: 2, tags: ['calm', 'social'] }, { id: 'Rest', t: ['with their weapon at rest', 'con su arma en reposo'], w: 1.6, tags: ['strong'] }, { id: 'Raised', t: ['with their weapon raised to the sky', 'con su arma levantada al cielo'], w: 1.4, tags: ['fierce', 'royal', 'sun'] },
    { id: 'Aiming', t: ['aiming their weapon', 'apuntando con su arma'], w: 1, tags: ['fierce', 'strong'] }, { id: 'PointDown', t: ['with the weapon pointing to the ground', 'con el arma apoyada hacia el suelo'], w: 1.2, tags: ['old', 'holy', 'calm'] },
    { id: 'Bust', t: ['a bust: only head and shoulders', 'un busto: solo cabeza y hombros'], w: 1.4, tags: ['smart', 'royal', 'small'] }, { id: 'Lying', t: ['lying down, as on a tomb', 'con el cuerpo tumbado, como en una tumba'], w: 0.6, tags: ['dark', 'holy', 'sleep', 'old'] },
  ],
  LOOK: [['Front', ['to the front', 'al frente']], ['Right', ['to the right', 'a la derecha']], ['Left', ['to the left', 'a la izquierda']], ['Back', ['away', 'de espaldas']], ['Any', ['each one to a side', 'cada una a un lado']]],
  ARMS: [['MeleeWeapon_LongSword', ['a longsword', 'una espada larga']], ['MeleeWeapon_Spear', ['a spear', 'una lanza']], ['MeleeWeapon_Mace', ['a mace', 'una maza']], ['Gun_BoltActionRifle', ['a rifle', 'un rifle']], ['', ['nothing', 'nada']]],
  /** The controls of how somebody stands, for the window and for the card. */
  poseBox(v, key, set) {
    const b = el('div', 'whrow'), tx = WRK.tx, chk = (f, t, d) => { const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = v[f] ?? d; i.dataset.key = `${key}#${f}`; i.onchange = () => set({ ...v, [f]: i.checked }); l.append(i, ' ' + t); return l; };
    b.append(el('span', 'small', tx('looks', 'mira')), PX.sel(SCU.LOOK.map(([i, t]) => [i, Builder.tx(t)]), v.look || 'Front', key + '#look', (x) => set({ ...v, look: x })), chk('hat', tx('with their hat', 'con su sombrero'), true));
    if (!['Plain', 'Bust', 'Lying'].includes(v.id)) b.append(el('span', 'small', tx('without a weapon of their own:', 'si no tiene arma:')), PX.sel([...SCU.ARMS.map(([i, t]) => [i, Builder.tx(t)]), ...(SCU.ARMS.some(a => a[0] === (v.weapon ?? SCU.ARMS[0][0])) ? [] : [[v.weapon, v.weapon]])], v.weapon ?? SCU.ARMS[0][0], key + '#weapon', (x) => set({ ...v, weapon: x })), chk('sameWeapon', tx('always this one', 'siempre esta'), false));
    if (v.id !== 'Lying') b.append(el('span', 'small', tx('leaning', 'inclinada')), AR.num(v.lean || 0, '', key + '#lean', (x) => set({ ...v, lean: Math.max(-60, Math.min(60, +x || 0)) }), '52px'), el('span', 'small dim', '°')); return b;
  },
  TOLD: [
    { id: 'game', t: ['scenes of the life of the colony (as in the game)', 'escenas de la vida de la colonia (como en el juego)'], w: 2 },
    { id: 'shows', t: ['what the picture shows', 'lo que se ve en la imagen'], w: 2 },
    { id: 'own', t: ['my own words', 'mis propias palabras'], w: 0 },
  ],
  // how each thing that can stand on the base is called in a sentence
  SHOWS: { someone: ['somebody of the colony', 'alguien de la colonia'], person: ['a person', 'una persona'], animal: ['an animal', 'un animal'], insect: ['a giant insect', 'un insecto gigante'], mech: ['a mechanoid', 'un mecanoide'], head: ['a head', 'una cabeza'], gun: ['a gun', 'un arma'], melee: ['a blade', 'una hoja'], vehicle: ['a vehicle', 'un vehículo'], turret: ['a turret', 'una torreta'], machine: ['a machine', 'una máquina'], building: ['a building', 'un edificio'], nest: ['a nest', 'un nido'], tree: ['a tree', 'un árbol'], plant: ['a plant', 'una planta'], rock: ['a strange rock', 'una roca extraña'], food: ['something to eat', 'algo de comer'], gadget: ['a small treasure', 'un pequeño tesoro'], material: ['a heap of riches', 'un montón de riquezas'], icon: ['a symbol', 'un símbolo'], hat: ['a hat', 'un sombrero'], clothes: ['empty clothes', 'ropa vacía'], hair: ['a head of hair', 'una cabellera'], beard: ['a beard', 'una barba'] },
  shows(art) {
    const kit = KIT.get(art?.form ? 'wallart' : 'statue'), l = [], n = {}, back = art?.back && (kit.places.find(p => p.id === 'back').kinds.find(k => k.id === art.back.k)?.t); for (const pl of KIT.placesOf(kit, art)) { const id = KIT.baseId(pl.id), x = KIT.valueOf(art, pl.id); if (!['figure', 'second'].includes(id) || !x || x.gone || x.k === 'none') continue; const w = SCU.SHOWS[x.k] || ['something nobody can name', 'algo que nadie sabe nombrar']; if (n[x.k]) { n[x.k]++; continue; } n[x.k] = 1; l.push([x.k, w]); }
    const say = (i) => { const t = l.map(([k, w]) => n[k] > 1 ? [`${w[0].replace(/^an? /, '')}: ${n[k]}`, `${w[1].replace(/^una? /, '')}: ${n[k]}`][i] : w[i]); return t.length < 2 ? t[0] || (back ? back[i] : ['an empty base', 'una base vacía'][i]) : t.slice(0, -1).join(', ') + [' and ', ' y '][i] + t[t.length - 1]; }; return [say(0), say(1)];
  },

  sides: (res) => [...(res.good || []).map(i => WRK.by(SCU.GOOD, i)), ...(res.weak || []).map(i => WRK.by(SCU.WEAK, i))].filter(Boolean),
  num(res) {
    const W = SCU.what(res), z = WRK.by(SCU.sizes(res), res.size?.id) || SCU.sizes(res)[W.wall ? 0 : 1], stuff = WRK.by(SCU.STUFF, res.stuff?.id) || SCU.STUFF[0], q = WRK.by(SCU.QUAL, res.qual?.id) || SCU.QUAL[0], S = SCU.sides(res), own = res.size?.own || {}, mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), has = (i) => S.some(s => s.id === i);
    const o = { W, z, stuff, q, S, has, beauty: own.beauty ?? WRK.to(z.beauty * mul('beauty'), 5), work: own.work ?? WRK.to(z.work * mul('work') * (W.easy || 1), 500), cost: Math.max(1, Math.round(own.cost ?? WRK.to(z.stuff * mul('stuff'), 5))), hp: own.hp ?? WRK.to(z.hp * mul('hp'), 5), mass: WRK.r1(z.mass * mul('mass')), draw: own.draw ?? z.draw, skill: Math.max(0, ...S.map(s => s.skill || 0)) };
    o.k = q.id === 'game' ? null : q.id === 'own' ? (res.qual.k || q.k) : q.k; o.table = (o.k || SCU.GAME).map(k => Math.round(o.beauty * k)); return o;
  },

  // ------------------------------------------------------------------------------------------------ the picture
  /** Everything that must go together: the size and the material of what it is, its picture; one material = greys that the game paints. */
  suit(res) {
    const W = SCU.what(res), Z = SCU.sizes(res); if (res.size && !WRK.by(Z, res.size.id)) { const was = WRK.by(SCU.WALL, res.size.id)?.like; res.size = { id: (W.wall ? Z.find(z => z.like === res.size.id) || Z[2] : WRK.by(Z, was) || Z[1]).id }; } if (res.stuff && !W.stuffs.includes(res.stuff.id)) res.stuff = { id: W.stuffs[0] };
    // a name that says another sort of thing ("cloud statue" on a painting)
    if (res.name) { const mine = W.noun || SCU.num(res).z.noun, all = [...SCU.SIZE, ...SCU.WHAT].flatMap(z => z.noun || []).sort((a, b) => b[0].length - a[0].length), was = all.find(n => res.name.en.endsWith(n[0]) && res.name.es.startsWith(n[1])); if (was && !mine.includes(was) && !(!W.wall && SCU.SIZE.some(z => z.noun.includes(was)))) res.name = { en: res.name.en.slice(0, -was[0].length) + mine[0][0], es: mine[0][1] + res.name.es.slice(was[1].length) }; }
    for (const f of ['good', 'weak']) if (!W.person && res[f]) res[f] = res[f].filter(i => !WRK.by(f === 'good' ? SCU.GOOD : SCU.WEAK, i)?.person);
    const paint = res.stuff?.id === 'paint', kit = KIT.get(W.kit), one = (a) => { if (a.paint?.k === 'painted') a.paint = { k: 'one', p: {} }; if (Builder.tx(a.colour?.name || ['']) !== Builder.tx(kit.palettes[0].t)) a.colour = SLIB.colour(kit, 0); };
    let a = res.art; if (!a) return; if (!!a.form !== !!W.wall) a = res.art = SCU.turn(a, kit); if (W.wall) { if (a.make?.k !== W.id) { a.make = { k: W.id, p: {} }; if (W.id === 'tapestry' && a.frame?.k !== 'rod') a.frame = WRK.piece(kit.id, 'frame', 'rod', { rnd: () => 0.5, strange: 0, pick: (l) => l[0] }); delete a._docs; } if (!paint) one(a); return; }
    if (W.person !== (a.figure?.k === 'someone') && (W.person || a.figure?.k === 'someone')) { const f = a.figure, k = kit.places.find(p => p.id === 'figure').kinds.find(q => q.id === (W.person ? 'someone' : 'person')); a.figure = { k: k.id, p: { ...SLIB.mid(k), ...(f?.p?.x !== undefined ? { x: f.p.x, z: f.p.z } : {}) }, sub: ['person', 'someone'].includes(f?.k) && f.sub ? f.sub : SLIB.guestFor('person', null, null, k) }; delete a._docs; }
    if (paint) { if (a.paint?.k !== 'painted') a.paint = { k: 'painted', p: {} }; } else one(a);
  },
  /** The same figures as a sculpture and as a painting: from one kit to the other. */
  turn(a, kit) {
    const to = SLIB.read(kit, ['', '', '', kit.id === 'wallart' ? 1 + MAKER.hash(JSON.stringify(a.figure || {})) % (kit.palettes.length - 1) : 0, kit.id === 'wallart' ? 'back:hills frame:wood' : 'base:plinth']);
    for (const id in a) if (['figure', 'second'].includes(KIT.baseId(id)) && a[id]) { to[id] = MAKER.copy(a[id]); if (to[id].p) for (const f of ['x', 'up']) if (Math.abs(to[id].p[f] || 0) > 0.6) to[id].p[f] = 0; } return to;
  },
  rollArt(c) {
    const W = SCU.what(c.res), kit = KIT.get(W.kit), paint = c.res.stuff?.id === 'paint', keep = {}; if (W.wall) keep.make = { k: W.id, p: {} }; if (!paint) keep.paint = { k: 'one', p: {} }; else if (!W.wall) keep.paint = { k: 'painted', p: {} }; if (W.person) { const k = kit.places.find(p => p.id === 'figure').kinds.find(q => q.id === 'someone'); keep.figure = { k: 'someone', p: SLIB.mid(k), sub: SLIB.guestFor('person', null, null, k) }; }
    const a = WRK.rollArt(c, W.kit, {}, keep); if (!paint) a.colour = SLIB.colour(kit, 0); else if (W.wall && Builder.tx(a.colour.name) === Builder.tx(kit.palettes[0].t)) a.colour = SLIB.colour(kit, 1 + Math.floor(c.rnd() * (kit.palettes.length - 1))); return a;
  },
  artLine() {
    const key = 'scu', tx = WRK.tx, kit = () => SCU.kit(MAKER.s?.res);
    return { id: 'art', t: ['Its picture', 'Su imagen'], roll: SCU.rollArt, show: (v) => WRK.up(SCU.shows(v)[PXL()]),
      edit: (v, c, set) => {
        const b = el('div'), g = el('div', 'cregrid'), put = (f) => { const n = MAKER.copy(v); delete n._docs; f(n); set(n); };
        b.appendChild(SPR.moreFigures(kit(), v, put, 'mk#' + key));
        for (const pl of KIT.placesOf(kit(), v)) { if (['paint', 'colour', 'make'].includes(pl.id) || (pl.id === 'figure' && v.figure?.k === 'someone') || (pl.when && !pl.when(v))) continue; const l = el('label', 'small'), x = KIT.valueOf(v, pl.id); l.append(el('span', 'dim', Builder.tx(pl.t) + ' '), PX.sel(pl.kinds.filter(k => k.id !== 'someone').map(k => [k.id, Builder.tx(k.t)]), x?.gone ? 'none' : x?.k, `mk#${key}#pl#${pl.id}`, (id) => put(n => { const k = pl.kinds.find(q => q.id === id), was = n[pl.id]?.p || {}; n[pl.id] = { k: id, p: SLIB.mid(k), ...(k.guest ? { sub: SLIB.guestFor(k.guest, null, pl, k) } : {}) }; for (const f of ['x', 'z']) if (was[f] !== undefined && f in n[pl.id].p) n[pl.id].p[f] = was[f]; }))); g.appendChild(l); }
        b.append(g, el('div', 'small dim', tx('To dress each figure, move it or change its colours: make it and press "Make it with shapes" on its card.', 'Para vestir cada figura, moverla o cambiar sus colores: hazla y pulsa «Hacerlo con formas» en su tarjeta.'))); return b;
      } };
  },

  // ------------------------------------------------------------------------------------------------ the window
  table(o) { const d = el('div', 'scutable'); o.table.forEach((n, i) => { const c = el('span', n < 0 ? 'bad' : ''); c.append(el('span', 'small dim', Builder.tx(SCU.Q[i])), el('b', '', String(n))); d.appendChild(c); }); return d; },
  facts(res) {
    const o = SCU.num(res), tx = WRK.tx;
    const P = o.W.person && WRK.by(SCU.POSE, res.pose?.id), who = o.W.person && WRK.by(SCU.WHO, res.who?.id);
    return [[tx('Beauty', 'Belleza'), SCU.Q.map((q, i) => `${Builder.tx(q)} ${o.table[i]}`).join(' · ')], [tx('Takes', 'Ocupa'), o.W.wall ? tx(`${o.z.cells} on a wall`, `${o.z.cells} en un muro`) : `${o.z.cells} × ${o.z.cells}`], [tx('Needs', 'Necesita'), o.stuff.cats ? `${o.cost} ${tx('of', 'de')} ${Builder.tx(o.stuff.t).replace(/ \(.*/, '')}` : Object.entries(SCU.paintCost(o)).map(([k, n]) => `${n} ${Builder.tx(SCU.THING[k] || [k, k])}`).join(', ')],
      [tx('Work', 'Trabajo'), tx(`${o.work} (about ${WRK.r1(o.work / 24000)} days)`, `${o.work} (unos ${WRK.r1(o.work / 24000)} días)`)], [tx('Made at', 'Se hace en'), tx('the art bench', 'la mesa de escultura') + (o.skill ? tx(`, Artistic ${o.skill}`, `, Arte ${o.skill}`) : '')], [tx('Shows', 'Muestra'), P && who ? `${Builder.tx(who.t)}, ${Builder.tx(P.t)}` : SCU.shows(res.art)[PXL()]], ...(P ? [['', tx('The person of this picture is an example: in the game each statue takes the clothes, the hair, the body and the weapon of the person it shows.', 'La persona de esta imagen es un ejemplo: en el juego cada estatua toma la ropa, el pelo, el cuerpo y el arma de la persona que muestra.')]] : [])];
  },
  text(c) { const o = SCU.num(c.res), s = SCU.shows(c.res.art); return WRK.tell(c, 'art', [o.W.person ? [`It shows ${WRK.by(SCU.WHO, c.res.who?.id)?.t[0] || s[0]}, ${(WRK.by(SCU.POSE, c.res.pose?.id) || SCU.POSE[0]).t[0]}.`, `Muestra a ${WRK.by(SCU.WHO, c.res.who?.id)?.t[1] || s[1]}, ${(WRK.by(SCU.POSE, c.res.pose?.id) || SCU.POSE[0]).t[1]}.`] : o.W.wall ? [`${WRK.up(o.W.t[0])} for a wall: ${s[0]}.`, `${WRK.up(o.W.t[1])} para un muro: ${s[1]}.`] : [`A sculpture of ${s[0]}.`, `Una escultura: ${s[1]}.`], o.q.say, ...o.S.slice(0, 2).map(x => x.say)]); },
  recipe() {
    const key = 'scu', tx = WRK.tx;
    return {
      id: 'artwork', icon: '🗿', t: ['Work of art (sculpture, statue of a colonist, painting, tapestry, relief)', 'Obra de arte (escultura, estatua de un colono, cuadro, tapiz, relieve)'], d: ['A sculpture, or something to hang on a wall, for the art bench: its picture, its size, what it is made of, how beautiful it is by quality, what it does to whoever admires it.', 'Una escultura, o algo para colgar en un muro, para la mesa de escultura: su imagen, su tamaño, de qué se hace, lo bella que es según su calidad, qué le hace a quien la admira.'],
      options: [
        { id: 'what', t: ['What', 'Qué'], def: '', values: [['', ['any', 'cualquiera']], ...SCU.WHAT.map(z => [z.id, z.t])] },
        { id: 'size', t: ['Size', 'Tamaño'], def: '', values: [['', ['any', 'cualquiera']], ...SCU.SIZE.map(z => [z.id, z.t]), ...SCU.WALL.map(z => [z.id, z.t])] },
        { id: 'stuff', t: ['Colours', 'Colores'], def: '', values: [['', ['any', 'cualquiera']], ['one', ['of its material', 'de su material']], ['paint', ['painted', 'pintada']]] },
      ],
      head: (res, st) => WRK.head(SCU.what(res).kit, res.art, [0], key, SCU.facts(res)), title: (res) => res.name?.[WRK.lang()] || '?', after: (st) => { if (st.res.stuff && st.res.art) SCU.suit(st.res); },
      lines: [
        WRK.one(key, 'what', ['What it is', 'Qué es'], SCU.WHAT, { ok: (q, c) => (!c.opt.what || q.id === c.opt.what) && (c.opt.what || !c.opt.size || !!WRK.by(SCU.WALL, c.opt.size) === !!q.wall) }),
        WRK.one(key, 'size', ['Size', 'Tamaño'], [...SCU.SIZE, ...SCU.WALL], { ok: (q, c) => SCU.sizes(c.res).includes(q) && (!c.opt.size || q.id === c.opt.size || !WRK.by(SCU.sizes(c.res), c.opt.size)), more: (v, c, set) => { const o = SCU.num(c.res); return WRK.numbers(key, [['beauty', 'beauty', 'belleza'], ['work', 'work', 'trabajo'], ['cost', 'material', 'material'], ['hp', 'hit points', 'vida'], ['draw', 'picture (cells)', 'imagen (casillas)']], o, v.own || {}, (own) => set({ id: v.id, own })); } }),
        WRK.one(key, 'stuff', ['Made of', 'Hecha de'], SCU.STUFF, { ok: (q, c) => { const l = SCU.what(c.res).stuffs, f = (id) => !c.opt.stuff || (c.opt.stuff === 'paint') === (id === 'paint'); return l.includes(q.id) && (f(q.id) || !l.some(f)); } }), SCU.artLine(),
        { ...WRK.one(key, 'who', ['Who it shows', 'A quién muestra'], SCU.WHO, { roll: (q) => ({ id: q.id, choose: true }), fix: (q, old) => ({ id: q.id, choose: old?.choose ?? true }), more: (v, c, set) => { const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = v.choose !== false; i.dataset.key = `mk#${key}#who#choose`; i.onchange = () => set({ ...v, choose: i.checked }); l.append(i, ' ' + tx('in the game, a button to choose somebody else (also somebody dead)', 'en el juego, un botón para elegir a otra persona (también a alguien que murió)')); return l; } }), when: (s) => SCU.what(s.res).person },
        { ...WRK.one(key, 'pose', ['How they stand', 'Cómo está'], SCU.POSE, { roll: (q, c) => ({ id: q.id, look: c.chance(0.6) ? 'Front' : c.pick(['Right', 'Left', 'Any']) }), fix: (q, old) => ({ ...old, id: q.id }), more: (v, c, set) => SCU.poseBox(v, `mk#${key}#pose`, set) }), when: (s) => SCU.what(s.res).person },
        WRK.one(key, 'qual', ['Beauty by quality', 'Belleza según la calidad'], SCU.QUAL, { roll: (q) => ({ id: q.id }), fix: (q, old, c) => q.id === 'own' ? { id: 'own', k: (SCU.num({ ...c.res, qual: old }).k || SCU.GAME).slice() } : { id: q.id }, more: (v, c, set) => { const o = SCU.num(c.res), b = el('div'); if (v.id === 'own') b.appendChild(SCU.seven(o.k, 'mk#' + key + '#k', (k) => set({ id: 'own', k }))); b.appendChild(SCU.table(o)); return b; } }),
        WRK.many(key, 'good', ['Good sides', 'Lados buenos'], SCU.GOOD, '＋', { ok: (q, c) => !q.person || SCU.what(c.res).person, roll: (c) => WRK.rollMany(c, SCU.GOOD, c.chance(0.55 + c.strange * 0.3) ? 1 + (c.chance(0.25) ? 1 : 0) : 0, q => !q.person || SCU.what(c.res).person) }),
        WRK.many(key, 'weak', ['Weak sides', 'Puntos débiles'], SCU.WEAK, '－', { ok: (q, c) => !q.person || SCU.what(c.res).person, roll: (c) => { const G = (c.res.good || []).map(i => WRK.by(SCU.GOOD, i)); return G.length || c.chance(0.3) ? WRK.rollWeak(c, SCU.WEAK, G, q => !q.person || SCU.what(c.res).person) : []; } }),
        WRK.one(key, 'told', ['What its plaque tells', 'Lo que cuenta su placa'], SCU.TOLD, { ok: (q, c) => q.id !== 'game' || !SCU.what(c.res).person, fix: (q, old, c) => q.id === 'own' ? { id: 'own', ...SCU.words({ told: { id: 'shows' }, art: c.res.art }) } : { id: q.id }, more: (v, c, set) => {
          const b = el('div'); if (v.id !== 'own') { if (v.id === 'shows') b.appendChild(el('div', 'small dim', SCU.words(c.res)[WRK.lang()])); return b; } for (const k of ['en', 'es']) { const a = el('textarea'); a.rows = 2; a.style.width = '100%'; a.value = v[k]; a.dataset.key = `mk#${key}#told#${k}`; a.onchange = () => set({ ...v, [k]: a.value.trim() || v[k] }); b.append(el('div', 'small dim', k === 'en' ? 'English' : 'Español'), a); } return b; } }),
        WRK.name(key, (c) => WRK.rollName(c, c.pick(SCU.what(c.res).noun || SCU.num(c.res).z.noun))), WRK.text(key, (c) => SCU.text(c)),
      ],
      points: (res) => { const g = (res.good || []).reduce((a, i) => a + WRK.by(SCU.GOOD, i).v, 0), b = (res.weak || []).reduce((a, i) => a + WRK.by(SCU.WEAK, i).v, 0); return { good: WRK.r1(g), bad: WRK.r1(b), cls: g > b + 1.6 ? 'bad' : '', text: '' }; },
      card: (res) => { const d = el('div'), g = el('div', 'guncard'), o = SCU.num(res); g.append(WRK.pic(SCU.what(res).kit, res.art, 0, 110)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', `${Builder.tx(o.z.t)} · ${tx('beauty', 'belleza')} ${o.beauty}`)); return d; },
      make: (res, st) => SCU.make(res, st),
    };
  },
  /** Seven numbers, from awful to legendary. */
  seven(k, key, set) { const b = el('div', 'whrow scuseven'); SCU.Q.forEach((q, i) => { const l = el('label', 'small'); l.append(Builder.tx(q) + ' × ', AR.num(k[i], '', `${key}#${i}`, (x) => { if (x === '' || isNaN(+x)) return; const n = k.slice(); n[i] = +x; set(n); }, '58px')); b.appendChild(l); }); return b; },
  words(res) { if (SCU.what(res).person && res.told?.id !== 'own') return { en: '{0}.', es: '{0}.' }; if (res.told?.id === 'own') return { en: res.told.en, es: res.told.es }; const s = SCU.shows(res.art); return { en: `It shows ${s[0]}.`, es: `Muestra ${s[1]}.` }; },

  // ------------------------------------------------------------------------------------------------ writing it
  rules(o, dn, moods) {
    const R = moods.flatMap(([q, m]) => q.rule ? q.rule(m) : [{ on: 'Enjoyed', actions: [{ cls: 'Action_Thought', target: 'Other', thought: m }] }]);
    if (o.has('muse')) R.push({ on: 'Enjoyed', chance: 0.06, cooldownTicks: 60000, onlyPlayer: true, actions: [{ cls: 'Action_Inspiration', target: 'Other' }] });
    if (o.has('wakes')) R.push({ on: 'Enjoyed', actions: [{ cls: 'Action_Need', target: 'Other', need: 'Rest', amount: 0.12 }] }); return R;
  },
  // what the game's sculptures have, for one with its own plaque: written on SculptureBase it would have two art parts
  BASE: (plaque, skill, wall) => `
    <minifiedDef>MinifiedThing</minifiedDef>
    <thingCategories>
      <li>BuildingsArt</li>
    </thingCategories>
    <thingSetMakerTags>
      <li>RewardStandardLowFreq</li>
    </thingSetMakerTags>
    <placeWorkers>
      <li>${wall ? '{NS}.PlaceWorker_StudioWallArt' : 'PlaceWorker_MeditationOffsetBuildingsNear'}</li>
    </placeWorkers>
    <tradeTags>
      <li>Art</li>
    </tradeTags>
    <recipeMaker>
      <workSpeedStat>GeneralLaborSpeed</workSpeedStat>
      <workSkill>Artistic</workSkill>
      <unfinishedThingDef>UnfinishedSculpture</unfinishedThingDef>
      <effectWorking>Sculpt</effectWorking>
      <soundWorking>Recipe_Sculpt</soundWorking>
      <recipeUsers>
        <li>TableSculpting</li>
      </recipeUsers>
      <defaultIngredientFilter>
        <categories>
          <li>Root</li>
        </categories>
        <disallowedThingDefs>
          <li>Gold</li>
          <li>Silver</li>
          <li>Plasteel</li>
          <li>Jade</li>
          <li>Uranium</li>
        </disallowedThingDefs>
      </defaultIngredientFilter>${skill}
    </recipeMaker>
    <building>
      <paintable>true</paintable>${wall ? '\n      <isEdifice>false</isEdifice>\n      <isAttachment>true</isAttachment>' : ''}
    </building>`,
  xml(dn, res, o, tex, moods, plaque, spot) {
    const wall = o.W.wall, who = o.W.person, own = who || plaque || (wall ? 'ArtDescription_Sculpture' : null), e = Builder.xmlEsc, R = SCU.rules(o, dn, moods), C = [], z = o.z, big = z.cells > 1 && !wall, skill = o.skill ? `\n      <skillRequirements>\n        <Artistic>${o.skill}</Artistic>\n      </skillRequirements>` : '';
    if (who) C.push(SCU.comp(res, spot)); else if (own) C.push(`      <li Class="CompProperties_Art">\n        <nameMaker>NamerArtSculpture</nameMaker>\n        <descriptionMaker>${own}</descriptionMaker>\n        <canBeEnjoyedAsArt>true</canBeEnjoyedAsArt>\n      </li>`);
    if (R.length) C.push(`      <li Class="{NS}.CompProperties_Events">\n${POW.xml({ rules: R }, '        ')}\n      </li>`); if (o.has('glow')) C.push(WRK.glow(4 + z.cells, res.art.colour?.c?.accent));
    const art = C.length ? `    <comps>\n${C.join('\n')}\n    </comps>` : '';
    return `  <ThingDef ParentName="${own ? 'ArtBuildingBase' : 'SculptureBase'}">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>${own ? SCU.BASE(own, skill, wall).replace('<minifiedDef>MinifiedThing<', who ? '<minifiedDef>MinifiedThingRealtimeDraw<' : '<minifiedDef>MinifiedThing<') : ''}${who ? `\n    <drawerType>MapMeshAndRealTime</drawerType>\n    <minifiedManualDraw>true</minifiedManualDraw>\n    <uiIconPath>${tex}_Icon</uiIconPath>` : ''}${z.id === 'small' || wall ? '' : '\n    <castEdgeShadows>true</castEdgeShadows>'}
    <graphicData>
      <graphicClass>${wall ? 'Graphic_Multi' : 'Graphic_Single'}</graphicClass>
      <texPath>${tex}</texPath>
      <drawSize>(${o.draw},${o.draw})</drawSize>${wall ? SCU.HANG : ''}
    </graphicData>${wall ? SCU.WALLS(z, tex) : ''}${o.draw > 1.3 ? `\n    <uiIconScale>${WRK.r2(Math.max(0.55, Math.min(1, z.cells / o.draw * 1.4)))}</uiIconScale>` : ''}
    <fillPercent>${wall ? 0 : z.fill}</fillPercent>
    <rotatable>${wall ? 'true' : 'false'}</rotatable>${big ? `\n    <size>(${z.cells},${z.cells})</size>\n    <canOverlapZones>false</canOverlapZones>` : ''}${R.length || who ? '\n    <tickerType>Rare</tickerType>' : ''}
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <Mass>${o.mass}</Mass>
      <Beauty>${o.beauty}</Beauty>
      <WorkToMake>${o.work}</WorkToMake>${o.has('tough') ? '\n      <Flammability>0</Flammability>' : ''}${own ? '\n      <SellPriceFactor>1.10</SellPriceFactor>' : ''}
    </statBases>
${o.stuff.cats ? `    <stuffCategories>\n${WRK.li(o.stuff.cats, '      ')}\n    </stuffCategories>\n    <costStuffCount>${o.cost}</costStuffCount>` : `    <costList>\n${WRK.rows(SCU.paintCost(o), '      ')}\n    </costList>`}${skill && !own ? `\n    <recipeMaker>${skill}\n    </recipeMaker>` : ''}${art ? '\n' + art : ''}${o.k ? `\n    <modExtensions>\n      <!-- its beauty by quality: awful, poor, normal, good, excellent, masterwork, legendary -->\n      <li Class="{NS}.ModExtension_StudioArt">\n        <beauty>\n${WRK.li(o.k, '          ')}\n        </beauty>\n      </li>\n    </modExtensions>` : ''}
  </ThingDef>`;
  },
  /** Where the feet of the person are, and how tall they are, in cells: from the drawing itself. */
  spot(kit, art, draw) {
    const d = SPR.pics(kit, art, {})[0].doc, p = art.figure?.p || {}, at = (h) => SH.project(d, 'side', [p.x || 0, (p.up || 0) + h, p.z || 0]), a = at(0), b = at(p.h || 0.6); return { feet: [WRK.r2(a[0] * draw), WRK.r2(a[1] * draw)], height: WRK.r2(Math.max(0.2, (b[1] - a[1]) * draw)) };
  },
  comp(res, spot) {
    const v = res.pose || {}, arm = v.weapon ?? SCU.ARMS[0][0], armed = !['Plain', 'Bust', 'Lying'].includes(v.id || 'Plain'), f = [['who', res.who?.id || 'Friend'], ['pose', v.id || 'Plain'], ['look', v.look && v.look !== 'Front' ? v.look : ''], ['hat', v.hat === false ? 'false' : ''], ['choose', res.who?.choose === false ? 'false' : ''], ['height', spot.height], ['feet', `(${spot.feet.join(', ')})`], ['lean', v.lean || ''], ['weapon', armed ? arm : ''], ['sameWeapon', armed && v.sameWeapon ? 'true' : ''], ['words', res.told?.id === 'own' ? Builder.xmlEsc(res.told.en) : '']];
    return `      <li Class="{NS}.CompProperties_StudioPortrait">\n${f.filter(x => x[1] !== '').map(([k, x]) => `        <${k}>${x}</${k}>`).join('\n')}\n      </li>`;
  },
  // on the face of the wall above it; from the side and from behind only its edge is seen, at the foot of its wall
  HANG: `
      <drawOffsetNorth>(0,0,0.86)</drawOffsetNorth>
      <drawOffsetSouth>(0,0,-0.44)</drawOffsetSouth>
      <drawOffsetEast>(0.44,0,0)</drawOffsetEast>
      <drawOffsetWest>(-0.44,0,0)</drawOffsetWest>
      <damageData>
        <enabled>false</enabled>
      </damageData>`,
  WALLS: (z, tex) => `
    <uiIconPath>${tex}_north</uiIconPath>
    <size>(${z.cells},1)</size>
    <altitudeLayer>BuildingOnTop</altitudeLayer>
    <passability>Standable</passability>
    <pathCost>0</pathCost>
    <terrainAffordanceNeeded IsNull="True" />
    <defaultPlacingRot>North</defaultPlacingRot>
    <overrideMinifiedRot>North</overrideMinifiedRot>
    <minifiedDrawOffset>(0,0,-0.86)</minifiedDrawOffset>`,
  // a painted one is wood with cloth and oil on it
  paintCost: (o) => Object.fromEntries(Object.entries(o.W.cost ? o.W.cost(o.cost) : { WoodLog: o.cost * 0.8, Cloth: o.cost * 0.15, Chemfuel: o.cost * 0.05 }).map(([k, n]) => [k, WRK.to(n, 5)])),
  thought(dn, res, q) { const e = Builder.xmlEsc, n = res.name; return { xml: `  <ThoughtDef>\n    <defName>${dn}</defName>\n    <durationDays>${q.days || 1}</durationDays>\n    <stackLimit>1</stackLimit>\n    <stages>\n      <li>\n        <label>${e(q.th[0].replace('%', n.en))}</label>\n        <description>${e(q.th[2])}</description>\n        <baseMoodEffect>${q.mood}</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`, es: { [dn + '.stages.0.label']: q.th[1].replace('%', n.es), [dn + '.stages.0.description']: q.th[3] } }; },
  // the scenes of the game, told of a painting or a tapestry instead of "this sculpture"
  tales(dn, W) { const [en, es] = [0, 1].map(i => W.t[i].replace(/^(an?|un|una) /, '').replace(/ (carved in|of small|tallado|de teselas).*/, '')), the = /^una /.test(W.t[1]) ? 'Esta' : 'Este', E = [`This ${en} [depicts] [image]. [desc_sentence_group]`, `On this ${en} is a [depiction] of [image]. [desc_sentence_group]`], X = [`${the} ${es} [depicts] [image]. [desc_sentence_group]`, `En ${the.toLowerCase()} ${es}, [depiction]: [image]. [desc_sentence_group]`]; return { xml: `  <RulePackDef>\n    <defName>${dn}</defName>\n    <rulePack>\n      <rulesStrings>\n${E.map(r => `        <li>physical_description_root->${r}</li>`).join('\n')}\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`, es: Object.fromEntries(X.map((r, i) => [`${dn}.rulePack.rulesStrings.${i}`, r])) }; },
  plaque(dn, w) { const e = Builder.xmlEsc, clean = (s) => s.replace(/[\[\]\r\n\s]+/g, ' ').trim(); return { xml: `  <RulePackDef>\n    <defName>${dn}</defName>\n    <rulePack>\n      <rulesStrings>\n        <li>physical_description_root->${e(clean(w.en))} [desc_sentence_group]</li>\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`, es: { [dn + '.rulePack.rulesStrings.0']: `${clean(w.es)} [desc_sentence_group]` } }; },
  async make(res, st) {
    const P = await Builder.prefix(), o = SCU.num(res), name = WRK.names(P), dn = name(Builder.camel(res.name.en)), short = dn.slice(P.length + 1), kit = SCU.kit(res), w = await SPR.save(kit, res.art, {}, `Things/Building/Art/${dn}/${dn}`, { seed: st.seed, theme: st.theme, strange: st.strange }), defs = [], es = { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es };
    const who = o.W.person, moods = o.S.filter(s => s.mood).map(q => [q, name(`Admired${short}`)]), own = !who && res.told?.id && res.told.id !== 'game', plaque = own || o.W.wall ? name(`Plaque${short}`) : null; defs.push(SCU.xml(dn, res, o, w.tex, moods, plaque, who && SCU.spot(kit, res.art, o.draw)));
    if (who) { const d = SPR.pics(kit, res.art, {})[0].doc; await api.writeBase64(`${S.project}\\Textures\\${w.tex.replace(/\//g, '\\')}_Icon.png`, SPR.png(Object.assign({}, d, { room: false, parts: d.parts.map(p => ({ ...p, ghost: undefined })) }), 'side', 256)); if (res.told?.id === 'own') es[`${dn}.comps.CompStudioPortrait.words`] = res.told.es; }
    for (const x of [...moods.map(([q, m]) => SCU.thought(m, res, q)), plaque && (own ? SCU.plaque(plaque, SCU.words(res)) : SCU.tales(plaque, o.W))]) if (x) { defs.push(x.xml); Object.assign(es, x.es); }
    return WRK.write('Art', defs, es, dn);
  },
};
MAKER.recipes.push(SCU.recipe());

// ------------------------------------------------------------------------------------------------ the same on the card of anything with a quality
window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.artBeauty = {
  get: () => PX.ext(PX.el(), 'ModExtension_StudioArt'), has: () => !!window.BUILD_SPECIALS.artBeauty.get(), k: (c) => { const l = PX.kids(PX.child(c.x, 'beauty')).map(x => +x.textContent); return SCU.GAME.map((g, i) => Number.isFinite(l[i]) ? l[i] : g); },
  async add() { await PX.addExt('ModExtension_StudioArt'); const c = window.BUILD_SPECIALS.artBeauty.get(); if (c) await Builder.edit(SCU.GAME.map(k => ({ op: 'addItem', path: c.P + 'beauty', value: String(k) }))); },
  render(card) {
    const me = window.BUILD_SPECIALS.artBeauty, c = me.get(); if (!c) return; const k = me.k(c), all = (n) => Builder.edit(PX.child(c.x, 'beauty') && PX.kids(PX.child(c.x, 'beauty')).length === 7 ? n.map((x, i) => ({ op: 'set', path: `${c.P}beauty/li[${i}]`, value: String(x) })) : [{ op: 'set', path: c.P + 'beauty', value: '' }, ...n.map(x => ({ op: 'addItem', path: c.P + 'beauty', value: String(x) }))]);
    PX.help(card, WRK.tx('In the game all things with a quality use the same table. This one has its own: each number multiplies its beauty. It needs a quality (the property "Quality").', 'En el juego todas las cosas con calidad usan la misma tabla. Esta tiene la suya: cada número multiplica su belleza. Necesita tener calidad (la propiedad «Calidad»).'));
    card.appendChild(SCU.seven(k, 'ab#k', all)); const r = el('div', 'whrow'); r.append(el('span', 'small', WRK.tx('ready-made', 'ya hechas')), PX.sel([['', '…'], ...SCU.QUAL.filter(q => q.id !== 'own').map(q => [q.id, Builder.tx(q.t)])], '', 'ab#ready', (id) => { if (id) all(WRK.by(SCU.QUAL, id).k || SCU.GAME); }));
    const x = el('button', 'mini', WRK.tx('back to the table of the game', 'volver a la tabla del juego')); x.dataset.key = 'ab#off'; x.onclick = () => PX.set(c.P.slice(0, -1), ''); r.appendChild(x); card.appendChild(r);
  },
};
window.BUILD_CAPS.push({ id: 'artBeauty', g: 'comps', special: 'artBeauty', hides: /ModExtension_StudioArt$/, t: ['Its own beauty by quality', 'Su propia belleza según la calidad'], kinds: ['building', 'item', 'meleeWeapon', 'rangedWeapon', 'apparel'] });

// ------------------------------------------------------------------------------------------------ a building that shows somebody (Portraits.cs)
window.BUILD_SPECIALS.portrait = {
  get: () => { const e = PX.el(), i = AR.compIndex(e, 'CompProperties_StudioPortrait'); return i < 0 ? null : { x: PX.kids(PX.child(e, 'comps'))[i], P: `comps/li[${i}]/` }; }, has: () => !!window.BUILD_SPECIALS.portrait.get(),
  async add() {
    const ns = await StudioEventsUI.namespace(), l = PX.kids(PX.child(PX.el(), 'comps')), art = l.findIndex(c => c.getAttribute('Class') === 'CompProperties_Art');
    await Builder.edit([...(art >= 0 ? [{ op: 'remove', path: `comps/li[${art}]` }] : []), { op: 'addItem', path: 'comps', cls: `${ns}.CompProperties_StudioPortrait` }, ...[['who', 'Friend'], ['pose', 'Plain'], ['height', '1'], ['feet', '(0, 0)']].map(([k, v]) => ({ op: 'set', path: `comps/li[last]/${k}`, value: v })), { op: 'set', path: 'drawerType', value: 'MapMeshAndRealTime' }, { op: 'set', path: 'tickerType', value: 'Rare' }]); await StudioEventsUI.build();
  },
  render(card) {
    const c = window.BUILD_SPECIALS.portrait.get(); if (!c) return; const tx = WRK.tx, g = (f) => PX.child(c.x, f)?.textContent.trim(), set = (f, v) => PX.set(c.P + f, v === null || v === undefined ? '' : String(v)), row = el('div', 'whrow'), v = { id: g('pose') || 'Plain', look: g('look') || 'Front', hat: g('hat') !== 'false', weapon: g('weapon') || '', sameWeapon: g('sameWeapon') === 'true', lean: +(g('lean') || 0) }, feet = (g('feet') || '(0, 0)').replace(/[()\s]/g, '').split(',').map(Number);
    PX.help(card, tx('Somebody of the colony is drawn on this building, with their real look: body, hair, clothes, genes and weapon, in the colour of its material (or in their own colours when it has none). The picture of the building is only the base.', 'Alguien de la colonia se dibuja encima de este edificio, con su aspecto de verdad: cuerpo, pelo, ropa, genes y arma, del color de su material (o con sus propios colores si no lo tiene). La imagen del edificio es solo la base.'));
    row.append(el('span', 'small', tx('It shows', 'Muestra a')), PX.sel(SCU.WHO.map(q => [q.id, Builder.tx(q.t)]), g('who') || 'Friend', 'po#who', (x) => set('who', x)), PX.sel(SCU.POSE.map(q => [q.id, Builder.tx(q.t)]), v.id, 'po#pose', (x) => set('pose', x))); card.appendChild(row);
    card.appendChild(SCU.poseBox(v, 'po', (n) => { for (const k of ['look', 'weapon']) if (n[k] !== v[k]) return set(k, n[k]); for (const k of ['hat', 'sameWeapon']) if (n[k] !== v[k]) return set(k, n[k] ? 'true' : 'false'); if (n.lean !== v.lean) return set('lean', n.lean || ''); }));
    const r2 = el('div', 'whrow'), num = (t, val, key, fn) => r2.append(el('span', 'small', t), AR.num(val, '', key, (x) => { if (x !== '' && !isNaN(+x)) fn(+x); }, '58px')); num(tx('how tall (cells)', 'alto (casillas)'), g('height') || 1, 'po#height', (x) => set('height', Math.max(0.1, x))); num(tx('feet: to the right', 'pies: a la derecha'), feet[0] || 0, 'po#feetX', (x) => set('feet', `(${x}, ${feet[1] || 0})`)); num(tx('feet: up', 'pies: arriba'), feet[1] || 0, 'po#feetY', (x) => set('feet', `(${feet[0] || 0}, ${x})`));
    const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = g('choose') !== 'false'; i.dataset.key = 'po#choose'; i.onchange = () => set('choose', i.checked ? 'true' : 'false'); l.append(i, ' ' + tx('a button in the game to choose somebody else', 'un botón en el juego para elegir a otra persona')); r2.appendChild(l); card.appendChild(r2);
    const w = PX.txt(g('words') || '', tx('about the pose', 'sobre la postura'), 'po#words', (x) => set('words', x), '420px'), r3 = el('div', 'whrow'); r3.append(el('span', 'small', tx('its plaque tells ({0} = their name)', 'su placa cuenta ({0} = su nombre)')), w); card.appendChild(r3);
    PX.help(card, tx('In the rules of this building there are two moments more, "it takes the look of somebody" and "whoever it shows dies", and in every rule you can ask who the other one is for whoever it shows: a lover, family, a friend, a rival.', 'En las reglas de este edificio hay dos momentos más, «toma el aspecto de alguien» y «muere quien muestra», y en cada regla puedes pedir quién es el otro para la persona que muestra: su pareja, familia, un amigo, un rival.'));
  },
};
window.BUILD_CAPS.push({ id: 'portrait', g: 'comps', special: 'portrait', comp: 'CompProperties_StudioPortrait', t: ['It shows somebody of the colony (a statue with their look)', 'Muestra a alguien de la colonia (una estatua con su aspecto)'], kinds: ['building'] });
