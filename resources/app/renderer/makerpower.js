// THE POWER MAKER (plan 4, K2): when + who + what + price + drawback. The same power can live in six places: a psycast, a gene,
// a held weapon, a scroll or charm used once, a trap - or something you already have (a stand's gift, a gene, a weapon).
// Everything it writes is made of the Studio's normal rules (StudioEvents, Abilities, Armory), so its panel can change it later.
//   res = { form, when, who: { id, r }, what: [{ id, L, on }], price: { id, L }, draw: { id, L } | null, rest, name: [en, es], desc }
// Balance: what it does gives points, price and drawback take some off; what is left is paid with the rest between two uses.
'use strict';

const POW = {
  L3: (a, L) => a[Math.max(0, Math.min(2, L))],
  hit: (effect, target) => ({ cls: 'Action_HitEffect', target, effect }),
  // ------------------------------------------------------------------------------------------------ what it does
  // side: harm (needs an enemy), help (a friend or its owner), own (only its owner); c = points for its three sizes;
  // t = the noun of its name; say = "it ..." followed by who; act(L, target) = the rule's actions; buff = a state it leaves for a while
  WHAT: [
    { id: 'burn', side: 'harm', c: [2, 3, 4.5], tags: ['fire', 'sun'], sym: 'flame', t: ['burn', 'quemadura'], say: ['burns', 'quema a'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'Burn', amount: POW.L3([10, 18, 30], L) }, T)] },
    { id: 'cut', side: 'harm', c: [2, 3, 4.5], tags: ['fierce', 'bird', 'beast'], sym: 'claw', t: ['slash', 'tajo'], say: ['cuts', 'corta a'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'Cut', amount: POW.L3([12, 20, 32], L), armorPenetration: '0.3' }, T)] },
    { id: 'crush', side: 'harm', c: [1.8, 2.8, 4.2], tags: ['strong', 'stone'], sym: 'hand', t: ['blow', 'golpe'], say: ['crushes', 'aplasta a'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'Blunt', amount: POW.L3([12, 20, 32], L), armorPenetration: 0.3 }, T)] },
    { id: 'frost', side: 'harm', c: [2.2, 3.4, 5], tags: ['cold', 'water'], sym: 'snow', t: ['frost', 'helada'], say: ['freezes', 'congela a'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'Frostbite', amount: POW.L3([6, 11, 18], L) }, T), POW.hit({ kind: 'Hediff', hediff: 'Hypothermia', amount: POW.L3([0.1, 0.2, 0.35], L) }, T)] },
    { id: 'emp', side: 'harm', c: [1.2, 2, 3], tags: ['machine', 'smart'], sym: 'bolt', t: ['pulse', 'pulso'], say: ['stuns the machines of', 'aturde las máquinas de'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'EMP', amount: POW.L3([20, 40, 70], L) }, T)] },
    { id: 'stun', side: 'harm', c: [2, 3.2, 4.8], tags: ['mind', 'strong', 'holy'], sym: 'star', t: ['shock', 'aturdimiento'], say: ['stuns', 'aturde a'], act: (L, T) => [POW.hit({ kind: 'Stun', amount: POW.L3([2.5, 5, 9], L) }, T)] },
    { id: 'push', side: 'harm', c: [1, 1.6, 2.4], tags: ['bird', 'strong', 'water'], sym: 'arrowUp', t: ['gust', 'empujón'], say: ['throws back', 'empuja hacia atrás a'], act: (L, T) => [{ cls: 'Action_Push', target: T, cells: POW.L3([3, 5, 8], L) }] },
    { id: 'pull', side: 'harm', c: [1, 1.6, 2.4], tags: ['dark', 'alien', 'insect'], sym: 'spiral', t: ['pull', 'tirón'], say: ['drags closer', 'arrastra hacia sí a'], act: (L, T) => [{ cls: 'Action_Push', target: T, cells: POW.L3([-3, -5, -8], L) }] },
    { id: 'ignite', side: 'harm', c: [2, 3, 4], tags: ['fire'], sym: 'flame', t: ['fire', 'incendio'], say: ['sets fire to', 'prende fuego a'], act: (L, T) => [POW.hit({ kind: 'Fire', amount: POW.L3([3, 6, 10], L) }, T)] },
    { id: 'poison', side: 'harm', c: [1.5, 2.6, 4], tags: ['poison', 'fungus', 'reptile', 'insect'], sym: 'potion', t: ['venom', 'veneno'], say: ['poisons', 'envenena a'], act: (L, T) => [POW.hit({ kind: 'Hediff', hediff: 'ToxicBuildup', amount: POW.L3([0.12, 0.25, 0.42], L) }, T)] },
    { id: 'panic', side: 'harm', c: [2.5, 3.6, 5], tags: ['scary', 'dark'], sym: 'skull', t: ['dread', 'espanto'], say: ['terrifies', 'aterroriza a'], act: (L, T) => [POW.hit({ kind: 'MentalState', mentalState: 'PanicFlee', chance: POW.L3([0.4, 0.7, 1], L) }, T)] },
    { id: 'rage', side: 'harm', c: [3, 4.2, 6], odd: 0.2, tags: ['mind', 'blood', 'fierce'], sym: 'brain', t: ['frenzy', 'frenesí'], say: ['drives mad', 'vuelve loco a'], act: (L, T) => [POW.hit({ kind: 'MentalState', mentalState: 'Berserk', chance: POW.L3([0.35, 0.65, 1], L) }, T)] },
    { id: 'away', side: 'harm', c: [1.6, 2.4, 3.4], tags: ['space', 'mind'], sym: 'spiral', t: ['banishment', 'destierro'], say: ['sends far away', 'manda lejos a'], act: (L, T) => [POW.hit({ kind: 'Teleport', radius: POW.L3([10, 18, 30], L) }, T)] },
    { id: 'chain', side: 'harm', c: [2.6, 4, 6], tags: ['holy', 'mind', 'bird'], sym: 'bolt', t: ['lightning', 'relámpago'], say: ['throws lightning at', 'lanza un relámpago a'], act: (L, T) => [POW.hit({ kind: 'Chain', count: POW.L3([2, 3, 5], L), radius: 5.9, then: [{ kind: 'Damage', damage: 'Burn', amount: POW.L3([8, 12, 18], L) }] }, T)] },
    { id: 'mark', side: 'harm', c: [2.6, 3.8, 5.5], odd: 0.15, tags: ['fire', 'machine', 'scary'], sym: 'target', t: ['mark', 'marca'], say: ['puts a mark that bursts after three seconds on', 'pone una marca que estalla a los tres segundos a'], act: (L, T) => [POW.hit({ kind: 'Delayed', amount: 3, then: [{ kind: 'Explosion', damage: 'Bomb', radius: 1.9, amount: POW.L3([12, 20, 32], L) }] }, T)] },
    { id: 'leech', side: 'harm', c: [2.6, 4, 5.8], tags: ['blood', 'dark', 'water'], sym: 'fang', t: ['bite', 'mordisco'], say: ['drinks the life of', 'le bebe la vida a'], act: (L, T) => [POW.hit({ kind: 'Damage', damage: 'Cut', amount: POW.L3([8, 14, 22], L) }, T), POW.hit({ kind: 'Heal', amount: POW.L3([6, 12, 20], L) }, 'Holder')] },
    { id: 'age', side: 'harm', c: [1.5, 2.6, 4], odd: 0.4, tags: ['dark', 'holy', 'alien'], sym: 'clock', t: ['withering', 'marchitar'], say: ['ages', 'envejece a'], act: (L, T) => [POW.hit({ kind: 'Age', amount: POW.L3([4, 10, 25], L), who: 'People' }, T)] },
    { id: 'charmed', side: 'harm', c: [4, 5.5, 8], odd: 0.35, tags: ['social', 'mind'], sym: 'heart', t: ['charm', 'hechizo'], say: ['may win over', 'puede poner de su lado a'], act: (L, T) => [POW.hit({ kind: 'JoinShooter', chance: POW.L3([0.08, 0.16, 0.3], L) }, T)] },
    { id: 'slow', side: 'harm', c: [1.5, 2.4, 3.5], tags: ['cold', 'insect', 'plant'], sym: 'arrowDown', t: ['snare', 'lastre'], say: ['slows', 'frena a'], buff: { fac: { MoveSpeed: [0.7, 0.45, 0.2] } } },
    { id: 'clumsy', side: 'harm', c: [1.4, 2.2, 3.2], tags: ['dark', 'fungus', 'small'], sym: 'eye', t: ['haze', 'neblina'], say: ['makes clumsy', 'vuelve torpe a'], buff: { off: { ShootingAccuracyPawn: [-3, -6, -10], MeleeHitChance: [-3, -6, -10] } } },
    { id: 'sleep', side: 'harm', c: [3, 4.4, 6.2], tags: ['sleep', 'calm', 'plant'], sym: 'moon', t: ['slumber', 'letargo'], say: ['puts to sleep', 'duerme a'], buff: { cap: { Consciousness: 0.1 }, hours: [0.3, 0.7, 1.5] } },
    { id: 'softskin', side: 'harm', c: [1.6, 2.6, 4], tags: ['blood', 'poison', 'fierce'], sym: 'shield', t: ['curse', 'maldición'], say: ['makes easier to hurt', 'hace más frágil a'], buff: { fac: { IncomingDamageFactor: [1.25, 1.5, 2] } } },
    { id: 'heal', side: 'help', c: [2.2, 3.8, 5.6], tags: ['heal', 'holy', 'plant', 'life'], sym: 'plus', t: ['mending', 'cura'], say: ['heals', 'cura a'], act: (L, T) => [POW.hit({ kind: 'Heal', amount: POW.L3([10, 22, 45], L) }, T)] },
    { id: 'clean', side: 'help', c: [1, 1.4, 1.8], tags: ['heal', 'water', 'poison'], sym: 'drop', t: ['cleansing', 'purga'], say: ['takes the poison out of', 'saca el veneno a'], act: (L, T) => [POW.hit({ kind: 'RemoveHediff', hediff: 'ToxicBuildup' }, T)] },
    { id: 'wake', side: 'help', c: [1, 1.8, 2.8], tags: ['sun', 'sleep', 'calm'], sym: 'sun', t: ['wakefulness', 'desvelo'], say: ['takes the tiredness from', 'quita el cansancio a'], act: (L, T) => [{ cls: 'Action_Need', target: T, need: 'Rest', amount: POW.L3([0.25, 0.5, 1], L) }] },
    { id: 'feed', side: 'help', c: [1, 1.8, 2.8], tags: ['food', 'plant', 'life'], sym: 'leaf', t: ['feast', 'banquete'], say: ['feeds', 'alimenta a'], act: (L, T) => [{ cls: 'Action_Need', target: T, need: 'Food', amount: POW.L3([0.25, 0.5, 1], L) }] },
    { id: 'inspire', side: 'help', c: [4, 5, 6], fixed: true, tags: ['social', 'royal', 'holy', 'smart'], sym: 'star', t: ['inspiration', 'inspiración'], say: ['inspires', 'inspira a'], act: (L, T) => [{ cls: 'Action_Inspiration', target: T }] },
    { id: 'haste', side: 'help', c: [1.5, 2.6, 4], tags: ['fast', 'bird'], sym: 'wing', t: ['haste', 'prisa'], say: ['makes faster', 'da velocidad a'], buff: { fac: { MoveSpeed: [1.25, 1.5, 1.9] } } },
    { id: 'might', side: 'help', c: [1.5, 2.6, 4], tags: ['strong', 'fierce', 'beast'], sym: 'fang', t: ['might', 'fuerza'], say: ['makes stronger', 'da fuerza a'], buff: { fac: { MeleeDamageFactor: [1.25, 1.5, 2] } } },
    { id: 'hide', side: 'help', c: [1.8, 3, 4.6], tags: ['stone', 'reptile', 'machine', 'wood'], sym: 'shield', t: ['ward', 'coraza'], say: ['protects', 'protege a'], buff: { fac: { IncomingDamageFactor: [0.82, 0.65, 0.45] } } },
    { id: 'aim', side: 'help', c: [1.4, 2.4, 3.6], tags: ['smart', 'bird', 'calm'], sym: 'eye', t: ['sight', 'visión'], say: ['sharpens the aim of', 'afina la puntería a'], buff: { off: { ShootingAccuracyPawn: [3, 6, 10] } } },
    { id: 'work', side: 'help', c: [1.4, 2.4, 3.8], tags: ['smart', 'machine', 'insect'], sym: 'gear', t: ['zeal', 'empeño'], say: ['makes work faster', 'da ganas de trabajar a'], buff: { fac: { WorkSpeedGlobal: [1.2, 1.4, 1.75] }, hours: [4, 6, 8] } },
    { id: 'numb', side: 'help', c: [1, 1.8, 2.8], tags: ['calm', 'cold', 'fungus'], sym: 'hand', t: ['numbness', 'calma'], say: ['takes the pain from', 'quita el dolor a'], buff: { pain: [0.6, 0.3, 0] } },
    { id: 'summon', side: 'own', noWho: true, c: [2.8, 4.2, 6], tags: ['beast', 'insect', 'life', 'social'], sym: 'paw', t: ['call', 'llamada'], say: ['calls {X} to fight at its side', 'llama a {X} para que luche a su lado'], act: (L, T, p) => [{ cls: 'Action_Summon', target: 'Holder', kind: POW.beast(p).k, count: POW.L3(POW.beast(p).n, L), hours: POW.L3([4, 6, 10], L) }] },
    { id: 'blade', side: 'own', noWho: true, c: [1.8, 2.8, 4], tags: ['fierce', 'royal', 'mind'], sym: 'sword', t: ['blade', 'espada'], say: ['puts a sword in its owner\'s hand', 'pone una espada en la mano de su dueño'], act: (L) => [{ cls: 'Action_SummonWeapon', target: 'Holder', weapon: 'MeleeWeapon_LongSword', stuff: POW.L3(['Steel', 'Steel', 'Plasteel'], L), quality: POW.L3(['Normal', 'Excellent', 'Masterwork'], L), hours: POW.L3([1, 2, 4], L) }] },
    { id: 'leap', side: 'spot', noWho: true, c: [2, 2.8, 3.6], tags: ['fast', 'space', 'mind'], sym: 'arrowUp', t: ['step', 'salto'], say: ['takes its owner somewhere else in an instant', 'lleva a su dueño a otro sitio en un instante'], act: () => [{ cls: 'Action_Teleport', target: 'Holder', what: 'SelfToTarget' }] },
    { id: 'swap', side: 'harm', noArea: true, c: [2, 2.6, 3.2], fixed: true, tags: ['space', 'mind', 'fast'], sym: 'spiral', t: ['exchange', 'cambio'], say: ['swaps places with', 'cambia el sitio con'], act: () => [{ cls: 'Action_Teleport', target: 'Holder', what: 'SwapPlaces' }] },
  ],
  what: (id) => POW.WHAT.find(x => x.id === id),
  // who can come when it is called: [tags, kind, how many for each size, name]
  BEASTS: [{ id: 'wolf', k: 'Wolf_Timber', n: [1, 2, 4], tags: ['beast', 'cold', 'wood', 'fierce'], t: ['wolves', 'lobos'] }, { id: 'scarab', k: 'Megascarab', n: [2, 4, 7], tags: ['insect', 'poison', 'dark'], t: ['scarabs', 'escarabajos'] }, { id: 'cobra', k: 'Cobra', n: [2, 3, 6], tags: ['reptile', 'poison', 'sun'], t: ['cobras', 'cobras'] },
    { id: 'bear', k: 'Bear_Grizzly', n: [1, 1, 2], tags: ['beast', 'strong', 'plant'], t: ['bears', 'osos'] }, { id: 'warg', k: 'Warg', n: [1, 1, 3], tags: ['beast', 'scary', 'blood', 'dark'], t: ['wargs', 'huargos'] }, { id: 'rat', k: 'Rat', n: [4, 7, 12], tags: ['small', 'poison', 'rusty'], t: ['rats', 'ratas'] }, { id: 'cougar', k: 'Cougar', n: [1, 2, 3], tags: ['fast', 'beast', 'sun'], t: ['cougars', 'pumas'] }],
  beast: (id) => POW.BEASTS.find(x => x.id === id) || POW.BEASTS[0],

  // ------------------------------------------------------------------------------------------------ who, when, where
  WHO: {
    enemy: { t: ['one enemy', 'un enemigo'], sides: ['harm'], mul: 1, T: 'Other' }, area: { t: ['the enemies near a place', 'los enemigos cerca de un punto'], sides: ['harm'], mul: 1.8, T: 'NearbyEnemies', r: [2.9, 5.9] }, around: { t: ['the enemies around it', 'los enemigos de alrededor'], sides: ['harm'], mul: 1.6, T: 'NearbyEnemies', r: [3.9, 7.9] },
    me: { t: ['its owner', 'su dueño'], sides: ['help', 'own'], mul: 0.85, T: 'Holder' }, friend: { t: ['one friend', 'un amigo'], sides: ['help'], mul: 1, T: 'Other' }, allies: { t: ['the friends nearby', 'los amigos cercanos'], sides: ['help'], mul: 1.8, T: 'NearbyAllies', r: [5.9, 9.9] },
    spot: { t: ['a place', 'un punto'], sides: ['spot'], mul: 1, T: 'Holder' },
  },
  // forms: where this moment can live; who: whom it can reach then; often = how many points the moment itself is worth (it comes by itself)
  WHEN: {
    cast: { t: ['when its owner wants', 'cuando su dueño quiere'], w: 5, forms: ['psycast', 'gene', 'weapon', 'scroll', 'mine'], who: ['enemy', 'area', 'around', 'me', 'friend', 'allies', 'spot'], often: 0, tags: [] },
    hurt: { t: ['when someone hurts its owner', 'cuando alguien hiere a su dueño'], w: 2, forms: ['gene', 'scroll', 'mine'], who: ['enemy', 'around', 'me', 'allies'], often: 1.2, tags: ['blood', 'stone', 'fierce'], rule: { on: 'Damaged', otherIs: 'Enemy' } },
    last: { t: ['when its owner is badly hurt', 'cuando su dueño está malherido'], w: 1.6, forms: ['gene', 'scroll', 'mine'], who: ['around', 'me', 'allies'], often: 0.6, tags: ['blood', 'heal', 'holy'], rule: { on: 'Damaged', healthBelow: 0.4 } },
    kill: { t: ['when its owner kills someone', 'cuando su dueño mata a alguien'], w: 1.4, forms: ['gene', 'scroll', 'weapon', 'mine'], who: ['around', 'me', 'allies'], often: 0.4, tags: ['fierce', 'blood', 'scary'], rule: { on: 'Killed' } },
    near: { t: ['when an enemy comes close', 'cuando un enemigo se acerca'], w: 1.6, forms: ['gene', 'scroll', 'trap', 'mine'], who: ['enemy', 'around', 'me', 'allies'], often: 1.4, tags: ['insect', 'dark', 'smart'], rule: { on: 'PawnNear', nearWho: 'Enemy', value: 4.9 } },
    daily: { t: ['once a day, by itself', 'una vez al día, sola'], w: 0.9, forms: ['gene', 'scroll', 'mine'], who: ['me', 'allies'], often: 0, tags: ['calm', 'sun', 'plant'], rule: { on: 'EveryTicks', interval: 60000 }, own: true },
    strike: { t: ['each time the weapon hits', 'cada vez que el arma acierta'], w: 3, forms: ['weapon'], who: ['enemy', 'me'], often: 1.6, tags: ['fierce', 'strong'], rule: { on: 'Hit' } },
  },
  FORM: {
    psycast: { icon: '✨', w: 2, tags: ['mind', 'holy', 'royal'], t: ['a psycast (needs Royalty)', 'un psicohechizo (necesita Royalty)'] }, gene: { icon: '🧬', w: 2, tags: ['beast', 'blood', 'life', 'reptile', 'insect'], t: ['a gene (needs Biotech)', 'un gen (necesita Biotech)'] },
    weapon: { icon: '🗡', w: 2, tags: ['fierce', 'royal', 'strong'], t: ['a weapon that has it', 'un arma que lo lleva'] }, scroll: { icon: '📜', w: 2.4, tags: ['smart', 'holy', 'small', 'fungus'], t: ['a charm: whoever uses it keeps the power', 'un amuleto: quien lo usa se queda el poder'] },
    trap: { icon: '⚙', w: 1.4, tags: ['machine', 'dark', 'insect', 'plant'], t: ['a trap', 'una trampa'] }, mine: { icon: '📌', w: 0, tags: [], t: ['put it on something I already have…', 'ponerlo en algo que ya tengo…'] },
  },
  PRICE: [
    { id: 'none', c: [0, 0, 0], w: 0.6, t: ['nothing', 'nada'], tags: [] },
    { id: 'psy', c: [1.5, 2.8, 4.2], w: 5, only: 'psycast', t: ['psyfocus and heat', 'psicoconcentración y calor'], tags: ['mind'] },
    { id: 'hunger', c: [0.7, 1.4, 2.2], w: 2, need: 'Food', v: [0.15, 0.3, 0.5], cost: 'hunger', t: ['hunger', 'hambre'], tags: ['food', 'beast', 'insect'] },
    { id: 'rest', c: [0.6, 1.2, 2], w: 2, need: 'Rest', v: [0.15, 0.3, 0.5], cost: 'rest', t: ['tiredness', 'cansancio'], tags: ['sleep', 'dark', 'calm'] },
    { id: 'mood', c: [0.8, 1.6, 2.5], w: 1.4, need: 'Mood', v: [0.1, 0.2, 0.35], cost: 'mood', t: ['its mood', 'su ánimo'], tags: ['mind', 'social'] },
    { id: 'blood', c: [1, 2, 3], w: 2, v: [0.1, 0.2, 0.35], cost: 'bloodLoss', t: ['its own blood', 'su propia sangre'], tags: ['blood', 'scary', 'fierce'] },
    { id: 'silver', c: [0.7, 1.4, 2.4], w: 1, item: 'Silver', v: [10, 30, 80], castOnly: true, t: ['silver', 'plata'], tags: ['royal', 'machine'] },
    { id: 'herbs', c: [0.7, 1.3, 2], w: 1, item: 'MedicineHerbal', v: [1, 2, 4], castOnly: true, t: ['herbal medicine', 'medicina de hierbas'], tags: ['plant', 'heal', 'fungus'] },
    { id: 'finger', c: [3, 3, 3], w: 0.25, odd: 0.5, fixed: true, part: 'Finger', castOnly: true, t: ['a finger, each time', 'un dedo, cada vez'], tags: ['blood', 'scary', 'bone'] },
  ],
  price: (id) => POW.PRICE.find(x => x.id === id) || POW.PRICE[0],
  DRAW: [
    { id: 'daze', c: [0.6, 1.2, 2], tags: ['mind', 'strong'], t: ['its owner is dazed for {v} seconds', 'su dueño queda aturdido {v} segundos'], v: [2, 4, 8], act: (v) => [POW.hit({ kind: 'Stun', amount: v }, 'Holder')] },
    { id: 'singe', c: [0.8, 1.6, 2.6], tags: ['fire', 'sun'], t: ['it burns its owner ({v})', 'quema a su dueño ({v})'], v: [3, 6, 11], act: (v) => [POW.hit({ kind: 'Damage', damage: 'Burn', amount: v }, 'Holder')] },
    { id: 'toxin', c: [0.8, 1.6, 2.6], tags: ['poison', 'fungus'], t: ['it leaves poison in its owner ({v} %)', 'deja veneno en su dueño ({v} %)'], v: [4, 8, 15], act: (v) => [POW.hit({ kind: 'Hediff', hediff: 'ToxicBuildup', amount: v / 100 }, 'Holder')] },
    { id: 'chill', c: [0.6, 1.2, 2], tags: ['cold', 'water'], t: ['it chills its owner ({v} %)', 'enfría a su dueño ({v} %)'], v: [8, 15, 25], act: (v) => [POW.hit({ kind: 'Hediff', hediff: 'Hypothermia', amount: v / 100 }, 'Holder')] },
    { id: 'years', c: [0.8, 1.5, 2.6], odd: 0.3, tags: ['dark', 'holy', 'alien'], t: ['its owner ages {v} years', 'su dueño envejece {v} años'], v: [0.5, 1, 3], act: (v) => [POW.hit({ kind: 'Age', amount: v }, 'Holder')] },
    { id: 'vermin', c: [0.5, 1, 1.8], tags: ['insect', 'small', 'rusty', 'scary'], t: ['sometimes {v} angry rats come', 'a veces acuden {v} ratas furiosas'], v: [1, 3, 6], act: (v) => [{ cls: 'Action_SpawnPawn', target: 'Holder', chance: 0.35, kind: 'Rat', count: v, manhunter: true }] },
    { id: 'lost', c: [0.4, 0.8, 1.4], tags: ['space', 'mind'], t: ['its owner is moved up to {v} cells away', 'su dueño aparece hasta a {v} casillas'], v: [5, 10, 20], act: (v) => [{ cls: 'Action_HitEffect', target: 'Holder', delayTicks: 30, effect: { kind: 'Teleport', radius: v } }] },
    { id: 'mess', c: [0.3, 0.5, 0.8], tags: ['blood', 'fungus', 'water'], t: ['it leaves the floor filthy', 'deja el suelo hecho un asco'], v: [4, 8, 14], act: (v) => [{ cls: 'Action_SpawnFilth', target: 'Holder', filth: 'Filth_Slime', count: v }] },
  ],
  draw: (id) => POW.DRAW.find(x => x.id === id),
  SIZE: [['small', 'pequeño'], ['medium', 'mediano'], ['big', 'grande']],

  // ------------------------------------------------------------------------------------------------ what goes together
  whens: (form, st) => Object.keys(POW.WHEN).filter(k => POW.WHEN[k].forms.includes(form) && !(form === 'mine' && POW.mineKind(st) === 'gene' && k !== 'cast') && !(form === 'mine' && POW.mineKind(st) === 'weapon' && !['cast', 'kill'].includes(k))),
  whos: (form, when) => POW.WHEN[when].who.filter(w => form !== 'trap' || ['enemy', 'around'].includes(w)),
  whats: (who) => POW.WHAT.filter(x => POW.WHO[who].sides.includes(x.side) && !(x.noArea && who !== 'enemy')),
  prices: (form, when) => form === 'trap' ? [POW.PRICE[0]] : POW.PRICE.filter(p => (!p.only || p.only === form) && (!p.castOnly || when === 'cast')),
  draws: (form) => form === 'trap' ? [] : POW.DRAW,
  mineKind(st) { const n = (Overview.nodes || []).find(x => x.defName === st?.opt?.mine); return !n ? null : n.kind === 'GeneDef' ? 'gene' : n.kind === 'HediffDef' ? 'hediff' : 'weapon'; },
  mineList: () => (Overview.nodes || []).filter(n => ['GeneDef', 'HediffDef'].includes(n.kind) || Overview.group(n) === 'Weapons'),
  /** Every part that no longer fits the ones above it is rolled again (a trap cannot heal its owner). */
  after(st) {
    const r = st.res, c = (k) => MAKER.ctx(st, k + 'fix');
    if (r.form === 'mine' && !POW.mineKind(st)) r.form = 'scroll';
    if (!POW.whens(r.form, st).includes(r.when)) r.when = POW.rollWhen(c('when'));
    if (!r.who || !POW.whos(r.form, r.when).includes(r.who.id) || !POW.whats(r.who.id).length) r.who = POW.rollWho(c('who'));
    const main = r.what?.[0] && POW.what(r.what[0].id);
    if (!main || !POW.whats(r.who.id).includes(main)) r.what = POW.rollWhat(c('what'));
    if (r.form === 'trap') r.what = r.what.filter(x => x.on !== 'me' && !['leech', 'swap'].includes(x.id));
    if (!r.what.length) r.what = POW.rollWhat(c('what2'));
    if (!r.price || !POW.prices(r.form, r.when).some(p => p.id === r.price.id)) r.price = POW.rollPrice(c('price'));
    if (r.draw && !POW.draws(r.form).some(d => d.id === r.draw.id)) r.draw = null;
    if (!st.lock.rest) r.rest = POW.restFor(r);
    if (!st.lock.name && !r.name) r.name = POW.rollName(c('name'));
    r.desc = POW.describe(r);
  },
  fit: (c, tags) => c.theme.size ? 0.25 + 4 * TAGS.fit(tags, c.theme) : 1,
  lev: (c) => Math.min(2, Math.floor(c.rnd() * (1.9 + c.strange * 1.3))),
  rollForm: (c) => { const o = c.opt.form; return o && o !== 'any' ? o : c.pick(Object.keys(POW.FORM), k => POW.FORM[k].w * POW.fit(c, POW.FORM[k].tags)); },
  rollWhen: (c) => c.pick(POW.whens(c.res.form, c.st), k => POW.WHEN[k].w * POW.fit(c, POW.WHEN[k].tags)) || 'cast',
  rollWho(c) { const l = POW.whos(c.res.form, c.res.when), id = c.pick(l, k => ({ enemy: 4, area: 2, around: 2, me: 3, friend: 1.6, allies: 1.4, spot: 0.7 })[k]), w = POW.WHO[id]; return { id, r: w.r ? Math.round(c.num(w.r[0], w.r[1])) + 0.9 : 0 }; },
  rollWhat(c) {
    const r = c.res, ok = (x) => !x.odd || c.strange >= x.odd, l = POW.whats(r.who.id).filter(x => ok(x) && !(r.form === 'trap' && ['leech', 'swap'].includes(x.id)));
    const one = (x, on) => ({ id: x.id, L: x.fixed ? 0 : POW.lev(c), on, ...(x.id === 'summon' ? { beast: c.pick(POW.BEASTS, b => 0.1 + 4 * (c.theme.size ? TAGS.fit(b.tags, c.theme) : 0.3)).id } : {}) });
    const a = c.pick(l, x => POW.fit(c, x.tags)), out = [one(a, 'who')];
    // a second thing: for the same one, or - when it harms - something good for its owner
    if (c.chance(0.2 + c.strange * 0.45)) { const own = r.form !== 'trap' && POW.WHO[r.who.id].sides.includes('harm') && c.chance(0.4), l2 = (own ? POW.whats('me').filter(x => x.side === 'help' && ok(x)) : l.filter(x => x !== a && !x.noWho && !x.noArea)); const b = !a.noWho || own ? c.pick(l2, x => POW.fit(c, x.tags) * (x.tags.some(t => a.tags.includes(t)) ? 2 : 1)) : null; if (b) out.push(one(b, own ? 'me' : 'who')); }
    return out;
  },
  rollPrice(c) { const l = POW.prices(c.res.form, c.res.when).filter(p => !p.odd || c.strange >= p.odd), p = c.pick(l, x => x.w * POW.fit(c, x.tags)) || POW.PRICE[0]; return { id: p.id, L: p.fixed ? 0 : POW.lev(c) }; },
  rollDraw(c) { if (!c.chance(0.25 + c.strange * 0.5)) return null; const d = c.pick(POW.draws(c.res.form).filter(x => !x.odd || c.strange >= x.odd), x => POW.fit(c, x.tags)); return d ? { id: d.id, L: POW.lev(c) } : null; },
  rollName(c) { const w = POW.what(c.res.what?.[0]?.id) || POW.WHAT[0], n = c.pick(GUNS.NICKS, x => 0.1 + 4 * TAGS.fit(x.tags, c.theme.size ? c.theme : new Map(w.tags.map(k => [k, 0.7])))); return [`${n.en} ${w.t[0]}`, `${w.t[1]} de ${n.es}`]; },

  // ------------------------------------------------------------------------------------------------ the points
  good(r) { const w = POW.WHO[r.who.id]; return Math.round((r.what.reduce((s, x) => { const k = POW.what(x.id); return s + POW.L3(k.c, x.L) * (x.on === 'me' ? 0.8 : k.noWho ? 1 : w.mul * (w.r ? 0.8 + 0.2 * (r.who.r - w.r[0]) / (w.r[1] - w.r[0]) * 2 : 1)); }, 0) + POW.WHEN[r.when].often) * 10) / 10; },
  bad(r) { return Math.round((POW.L3(POW.price(r.price.id).c, r.price.L) + (r.draw ? POW.L3(POW.draw(r.draw.id).c, r.draw.L) : 0)) * 10) / 10; },
  // what the price does not pay, time pays: about double for each point (in ticks: 2500 = an hour, 60000 = a day)
  restFor(r) { if (POW.WHEN[r.when].own) return 60000; const t = 600 * Math.pow(1.8, Math.max(0, POW.good(r) - POW.bad(r))), step = t < 2500 ? 60 : t < 60000 ? 500 : 5000; return Math.max(r.when === 'strike' ? 180 : 300, Math.min(600000, Math.round(t / step) * step)); },
  time(k) { const s = k / 60, h = k / 2500, d = k / 60000; return h < 1 ? [`${Math.round(s)} seconds`, `${Math.round(s)} segundos`] : d < 1 ? [`${Math.round(h * 10) / 10} hours`, `${Math.round(h * 10) / 10} horas`] : [`${Math.round(d * 10) / 10} days`, `${Math.round(d * 10) / 10} días`]; },
  points(r) {
    const g = POW.good(r), b = POW.bad(r), want = POW.restFor(r), T = POW.time(r.rest)[PXL()], free = r.rest < want * 0.5;
    return { good: g, bad: b, cls: free ? 'bad' : '', text: free ? PX.tx(`strong for a rest of ${T}: ${POW.time(want)[0]} would be fair. You can keep it.`, `fuerte para un descanso de ${T}: lo justo serían ${POW.time(want)[1]}. Puedes dejarlo así.`) : PX.tx(`the rest is paid with ${T} between two uses`, `lo demás se paga con ${T} entre dos usos`) };
  },

  // ------------------------------------------------------------------------------------------------ in words
  sayWhat(x, r, i) { const k = POW.what(x.id), who = POW.WHO[x.on === 'me' ? 'me' : r.who.id].t[i], s = k.say[i].replace('{X}', x.beast ? POW.beast(x.beast).t[i] : ''); return k.noWho ? s : `${s} ${who}`.replace(/ a el /, ' al ').replace(/ de el /, ' del '); },
  sayPrice(r, i) { const p = POW.price(r.price.id); if (p.id === 'none') return ''; const v = p.v ? POW.L3(p.v, r.price.L) : 0; return p.item ? `${v} × ${p.t[i]}` : p.v ? `${Math.round(v * 100)} % ${p.id === 'blood' ? (i ? 'de su propia sangre' : 'of its own blood') : p.id === 'mood' ? (i ? 'de su ánimo' : 'of its mood') : (i ? 'de ' : 'of ') + p.t[i]}` : p.t[i]; },
  sayDraw(r, i) { if (!r.draw) return ''; const d = POW.draw(r.draw.id); return d.t[i].replace('{v}', POW.L3(d.v, r.draw.L)); },
  describe(r) {
    const cap = GUNS.up, f = (i) => { const w = POW.WHEN[r.when].t[i].replace(/^(when|cuando) its owner wants|^cuando su dueño quiere/, ''), l = r.what.map(x => POW.sayWhat(x, r, i)), p = POW.sayPrice(r, i), d = POW.sayDraw(r, i), T = POW.time(r.rest)[i];
      return [cap(`${w ? w + ', ' : ''}${w ? (i ? '' : 'it ') : i ? '' : 'it '}${l.join(i ? ' y ' : ' and ')}.`), p ? (i ? `Cuesta ${p}.` : `It costs ${p}.`) : '', d ? (i ? `Después, ${d}.` : `Afterwards, ${d}.`) : '', i ? `Descansa ${T}.` : `It rests for ${T}.`].filter(Boolean).join(' '); };
    return { en: f(0), es: f(1) };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  /** A JS object as XML lines; { cls } = a class of the Studio. */
  xml(o, pad) {
    return Object.entries(o).filter(([k, v]) => k !== 'cls' && v !== undefined && v !== null).map(([k, v]) => Array.isArray(v) ? `${pad}<${k}>\n${v.map(x => typeof x === 'object' ? `${pad}  <li${x.cls ? ` Class="{NS}.${x.cls}"` : ''}>\n${POW.xml(x, pad + '    ')}\n${pad}  </li>` : `${pad}  <li>${x}</li>`).join('\n')}\n${pad}</${k}>` : typeof v === 'object' ? `${pad}<${k}>\n${POW.xml(v, pad + '  ')}\n${pad}</${k}>` : `${pad}<${k}>${v}</${k}>`).join('\n');
  },
  /** The rule: when it happens and everything it does. dn = the start of the names of the states it needs. */
  rule(r, dn, states) {
    const W = POW.WHEN[r.when], who = POW.WHO[r.who.id], acts = [];
    for (const x of r.what) {
      const k = POW.what(x.id), T = x.on === 'me' ? 'Holder' : who.T; let l;
      if (k.buff) { const h = `${dn}${GUNS.up(k.id)}`; states.push({ h, k, L: x.L, bad: k.side === 'harm' }); l = [{ cls: 'Action_GiveHediff', target: T, hediff: h, severity: 1 }]; }
      else l = k.act(x.L, T, x.beast);
      // a trap has no owner whose enemies it could tell apart by itself: it reaches whoever is near
      for (const a of l) acts.push(Object.assign({ cls: a.cls, target: a.target }, String(a.target).startsWith('Nearby') ? { radius: r.who.r } : {}, a));
    }
    const p = POW.price(r.price.id);
    if (r.when !== 'cast' && p.need) acts.push({ cls: 'Action_Need', target: 'Holder', need: p.need, amount: -POW.L3(p.v, r.price.L) });
    if (r.when !== 'cast' && p.id === 'blood') acts.push(POW.hit({ kind: 'Hediff', hediff: 'BloodLoss', amount: POW.L3(p.v, r.price.L) }, 'Holder'));
    if (r.draw) { const d = POW.draw(r.draw.id); acts.push(...d.act(POW.L3(d.v, r.draw.L))); }
    if (r.who.id !== 'spot') acts.push({ cls: 'Action_Fleck', target: who.T.startsWith('Nearby') ? 'Self' : who.T, fleck: 'PsycastAreaEffect', scale: who.r ? 1.6 : 0.8 });
    return Object.assign({}, W.rule || { on: 'Cast' }, r.when === 'cast' || W.own ? {} : { cooldownTicks: r.rest }, { actions: acts });
  },
  stateXml(s, label) {
    const b = s.k.buff, v = (l) => Array.isArray(l) ? POW.L3(l, s.L) : l, h = (b.hours ? POW.L3(b.hours, s.L) : POW.L3([1, 2, 3], s.L)) * 2500, li = (o) => Object.entries(o).map(([k, x]) => `          <${k}>${v(x)}</${k}>`).join('\n');
    return `  <HediffDef>
    <defName>${s.h}</defName>
    <label>${Builder.xmlEsc(label)}</label>
    <description>The mark of a power: ${Builder.xmlEsc(label)}. It wears off by itself.</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>${s.bad}</isBad>
    <maxSeverity>1</maxSeverity>
    <defaultLabelColor>${s.bad ? '(0.9, 0.5, 0.5)' : '(0.6, 0.85, 1)'}</defaultLabelColor>
    <comps>
      <li Class="HediffCompProperties_Disappears">
        <disappearsAfterTicks>${Math.round(h * 0.9)}~${Math.round(h * 1.1)}</disappearsAfterTicks>
        <showRemainingTime>true</showRemainingTime>
      </li>
    </comps>
    <stages>
      <li>
${[b.pain ? `        <painFactor>${v(b.pain)}</painFactor>` : '', b.fac ? `        <statFactors>\n${li(b.fac)}\n        </statFactors>` : '', b.off ? `        <statOffsets>\n${li(b.off)}\n        </statOffsets>` : '', b.cap ? `        <capMods>\n${Object.entries(b.cap).map(([k, x]) => `          <li>\n            <capacity>${k}</capacity>\n            <setMax>${x}</setMax>\n          </li>`).join('\n')}\n        </capMods>` : ''].filter(Boolean).join('\n')}
      </li>
    </stages>
  </HediffDef>`;
  },
  /** The ability with its button (psycast or plain). */
  abilityXml(r, dn, icon, rule) {
    const w = r.who.id, psy = r.form === 'psycast', harm = POW.WHO[w].sides.includes('harm'), g = POW.good(r), p = POW.price(r.price.id), v = p.v ? POW.L3(p.v, r.price.L) : 0, aimed = ['enemy', 'friend', 'area', 'spot'].includes(w);
    const cost = {}; if (p.cost) cost[p.cost] = v; if (p.item) { cost.item = p.item; cost.itemCount = v; } if (p.part) cost.sacrificePart = p.part;
    const place = w === 'area' || w === 'spot';
    return `  <AbilityDef${psy ? ' ParentName="PsycastBase" MayRequire="Ludeon.RimWorld.Royalty"' : ''}>
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(r.name[0])}</label>
    <description>${Builder.xmlEsc(r.desc.en)}</description>
    <iconPath>${icon}</iconPath>${psy ? `\n    <level>${Math.max(1, Math.min(6, Math.round(g / 1.7)))}</level>` : ''}
    <cooldownTicksRange>${r.rest}</cooldownTicksRange>
    <hostile>${harm}</hostile>
    <casterMustBeCapableOfViolence>${harm}</casterMustBeCapableOfViolence>${harm || w === 'me' ? '\n    <aiCanUse>true</aiCanUse>' : ''}
    <displayGizmoWhileUndrafted>true</displayGizmoWhileUndrafted>
    <disableGizmoWhileUndrafted>false</disableGizmoWhileUndrafted>${POW.WHO[w].r ? '\n    <canUseAoeToGetTargets>false</canUseAoeToGetTargets>' : ''}${aimed ? '' : '\n    <targetRequired>false</targetRequired>'}${psy ? `
    <statBases>
      <Ability_EntropyGain>${p.id === 'psy' ? POW.L3([10, 20, 32], r.price.L) : 5}</Ability_EntropyGain>
      <Ability_PsyfocusCost>${p.id === 'psy' ? POW.L3([0.02, 0.05, 0.1], r.price.L) : 0.01}</Ability_PsyfocusCost>${POW.WHO[w].r ? `\n      <Ability_EffectRadius>${r.who.r}</Ability_EffectRadius>` : ''}
    </statBases>` : POW.WHO[w].r ? `
    <statBases>
      <Ability_EffectRadius>${r.who.r}</Ability_EffectRadius>
    </statBases>` : ''}
    <verbProperties>
      <verbClass>${psy ? 'Verb_CastPsycast' : 'Verb_CastAbility'}</verbClass>
      <warmupTime>${aimed ? 0.8 : 0.5}</warmupTime>
      <range>${aimed ? (w === 'spot' ? 19.9 : 24.9) : r.who.r || 3.9}</range>
      <targetParams>
        <canTargetPawns>${w !== 'spot'}</canTargetPawns>
        <canTargetSelf>${!harm && w !== 'spot'}</canTargetSelf>
        <canTargetAnimals>${w !== 'spot'}</canTargetAnimals>
        <canTargetBuildings>false</canTargetBuildings>${place ? '\n        <canTargetLocations>true</canTargetLocations>' : ''}
      </targetParams>
    </verbProperties>
    <comps>${Object.keys(cost).length ? `
      <li Class="{NS}.CompProperties_AbilityStudioCost">
${POW.xml(cost, '        ')}
      </li>` : ''}
      <li Class="{NS}.CompProperties_AbilityEvents">
${POW.xml({ rules: [rule] }, '        ')}
      </li>
    </comps>
  </AbilityDef>`;
  },
  markXml(r, dn, rule, seen) {
    return `  <HediffDef>
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(r.name[0])}</label>
    <description>${Builder.xmlEsc(r.desc.en)}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <everCurableByItem>false</everCurableByItem>
    <defaultLabelColor>(0.75, 0.65, 1)</defaultLabelColor>${seen ? '' : '\n    <stages>\n      <li>\n        <becomeVisible>false</becomeVisible>\n      </li>\n    </stages>'}
    <comps>
      <li Class="{NS}.HediffCompProperties_Events">
${POW.xml({ rules: [rule] }, '        ')}
      </li>
    </comps>
  </HediffDef>`;
  },
  async make(res, st) {
    const r = res, P = await Builder.prefix(), NS = await StudioEventsUI.namespace(), taken = new Set((Overview.nodes || []).map(n => n.defName)), free = (n) => { let k = 2, x = n; while (taken.has(x)) x = n + Builder.nth(k++); taken.add(x); return x; };
    const q = Builder.xmlEsc, dn = free(`${P}_${Builder.camel(r.name[0])}`), base = dn.slice(P.length + 1), states = [], es = {}, files = { Powers: [] }, D = files.Powers, cast = r.when === 'cast', rule = POW.rule(r, dn, states);
    const k0 = POW.what(r.what[0].id), theme = st.theme || k0.tags.slice(0, 2).join(', '), nm = (d, a, b) => { es[d + '.label'] = a; if (b) es[d + '.description'] = b; };
    const icon = (await SPR.quick('icon', { base: `UI/Powers/${base}`, theme, seed: MAKER.hash(dn), strange: 0.15, tweak: (v, kit) => { const k = kit.places.find(p => p.id === 'sym').kinds.find(x => x.id === k0.sym); if (k) v.sym = { k: k.id, p: Object.fromEntries(Object.entries(k.p || {}).map(([n, m]) => [n, (m[0] + m[1]) / 2])) }; } })).tex;
    // the power itself: an ability with a button, or a mark that waits for its moment
    let main = dn;
    const ability = cast ? (r.form === 'psycast' ? dn : free(dn + 'Ability')) : null, holds = ['weapon', 'trap'].includes(r.form) || (r.form === 'mine' && POW.mineKind(st) === 'weapon'), mark = !cast && !holds ? (r.form === 'scroll' ? free(dn + 'Mark') : free(dn + 'Mark')) : null;
    if (ability) { D.push(POW.abilityXml(r, ability, icon, rule)); nm(ability, r.name[1], r.desc.es); }
    if (mark) { D.push(POW.markXml(r, mark, rule, r.form !== 'gene')); nm(mark, r.name[1], r.desc.es); }
    for (const s of states) { D.push(POW.stateXml(s, r.name[0])); nm(s.h, r.name[1], `La marca de un poder: ${r.name[1]}. Se pasa sola.`); }
    const rulesLi = (pad) => `${pad}<li Class="{NS}.CompProperties_Events">\n${POW.xml({ rules: [rule] }, pad + '  ')}\n${pad}</li>`, abLi = (pad) => `${pad}<li Class="CompProperties_EquippableAbility">\n${pad}  <abilityDef>${ability}</abilityDef>\n${pad}</li>`;
    if (r.form === 'gene') {
      D.push(`  <GeneDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>${dn}</defName>
    <label>${q(r.name[0])}</label>
    <description>${q('Carriers of this gene have a power. ' + r.desc.en)}</description>
    <iconPath>${icon}</iconPath>
    <displayCategory>Ability</displayCategory>${cast ? `
    <abilities>
      <li>${ability}</li>
    </abilities>
    <descriptionHyperlinks>
      <AbilityDef>${ability}</AbilityDef>
    </descriptionHyperlinks>` : `
    <geneClass>{NS}.Gene_Events</geneClass>
    <customEffectDescriptions>
      <li>${q(r.desc.en.split('. ')[0])}</li>
    </customEffectDescriptions>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
${POW.xml({ rules: [{ on: 'Added', actions: [{ cls: 'Action_GiveHediff', target: 'Holder', hediff: mark }] }, { on: 'Removed', actions: [{ cls: 'Action_RemoveHediff', target: 'Holder', hediff: mark }] }] }, '        ')}
      </li>
    </modExtensions>`}
    <biostatCpx>${Math.max(1, Math.min(4, Math.round(POW.good(r) / 2.5)))}</biostatCpx>
    <biostatMet>${-Math.max(0, Math.min(5, Math.round((POW.good(r) - POW.bad(r)) / 2.5)))}</biostatMet>
  </GeneDef>`); nm(dn, r.name[1], 'Quienes llevan este gen tienen un poder. ' + r.desc.es); if (!cast) es[dn + '.customEffectDescriptions.0'] = r.desc.es.split('. ')[0];
    } else if (r.form === 'weapon') {
      const pic = (await SPR.quick('melee', { base: `Things/${P}/Weapons/${base}`, theme, seed: MAKER.hash(dn + 'w'), strange: 0.3 })).tex;
      D.push(`  <ThingDef ParentName="BaseMeleeWeapon_Sharp_Quality">
    <defName>${dn}</defName>
    <label>${q(r.name[0])}</label>
    <description>${q('A blade with a power inside. ' + r.desc.en)}</description>
    <graphicData>
      <texPath>${pic}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <techLevel>Medieval</techLevel>
    <costStuffCount>80</costStuffCount>
    <stuffCategories>
      <li>Metallic</li>
    </stuffCategories>
    <costList>
      <Gold>${Math.round(10 + POW.good(r) * 8)}</Gold>
    </costList>
    <recipeMaker>
      <researchPrerequisite>LongBlades</researchPrerequisite>
      <skillRequirements>
        <Crafting>7</Crafting>
      </skillRequirements>
      <recipeUsers>
        <li>ElectricSmithy</li>
        <li>FueledSmithy</li>
      </recipeUsers>
    </recipeMaker>
    <equippedAngleOffset>-65</equippedAngleOffset>
    <statBases>
      <WorkToMake>18000</WorkToMake>
      <Mass>1.8</Mass>
    </statBases>
    <comps>
${cast ? abLi('      ') : rulesLi('      ')}
    </comps>
    <tools>
      <li>
        <label>edge</label>
        <capacities>
          <li>Cut</li>
        </capacities>
        <power>18</power>
        <cooldownTime>2.3</cooldownTime>
      </li>
      <li>
        <label>point</label>
        <capacities>
          <li>Stab</li>
        </capacities>
        <power>18</power>
        <cooldownTime>2.3</cooldownTime>
      </li>
    </tools>
  </ThingDef>`); nm(dn, r.name[1], 'Una hoja con un poder dentro. ' + r.desc.es);
    } else if (r.form === 'scroll') {
      const pic = (await SPR.quick('gadget', { base: `Things/${P}/Items/${base}`, theme, seed: MAKER.hash(dn + 'i'), strange: 0.3 })).tex;
      D.push(`  <ThingDef ParentName="ResourceBase">
    <defName>${dn}</defName>
    <label>${q(r.name[0])}</label>
    <description>${q('Whoever uses it keeps its power for good, and it is spent. ' + r.desc.en)}</description>
    <graphicData>
      <texPath>${pic}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>${Math.round(200 + POW.good(r) * 130)}</MarketValue>
      <Mass>0.3</Mass>
      <Beauty>2</Beauty>
    </statBases>
    <thingCategories>
      <li>Items</li>
    </thingCategories>
    <tradeTags>
      <li>ExoticMisc</li>
    </tradeTags>
    <comps>
      <li Class="CompProperties_Usable">
        <useJob>UseItem</useJob>
        <useLabel>Use {0_label}</useLabel>
        <useDuration>240</useDuration>
      </li>
      <li Class="{NS}.CompProperties_UseEvents">
${POW.xml({ rules: [{ on: 'Used', actions: [cast ? { cls: 'Action_GiveAbility', target: 'Other', ability } : { cls: 'Action_GiveHediff', target: 'Other', hediff: mark }] }] }, '        ')}
      </li>
      <li Class="CompProperties_UseEffectDestroySelf" />
    </comps>
  </ThingDef>`); nm(dn, r.name[1], 'Quien lo usa se queda su poder para siempre, y el objeto se gasta. ' + r.desc.es); es[dn + '.comps.CompUsable.useLabel'] = 'Usar {0_label}';
    } else if (r.form === 'trap') {
      const pic = (await SPR.quick('gadget', { base: `Things/${P}/Buildings/${base}`, theme, seed: MAKER.hash(dn + 't'), strange: 0.4 })).tex;
      D.push(`  <ThingDef ParentName="BuildingBase">
    <defName>${dn}</defName>
    <label>${q(r.name[0])} trap</label>
    <description>${q('It waits. ' + r.desc.en)}</description>
    <graphicData>
      <texPath>${pic}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(1, 1)</drawSize>
    </graphicData>
    <altitudeLayer>FloorEmplacement</altitudeLayer>
    <passability>Standable</passability>
    <tickerType>Normal</tickerType>
    <rotatable>false</rotatable>
    <statBases>
      <MaxHitPoints>90</MaxHitPoints>
      <WorkToBuild>1800</WorkToBuild>
      <Flammability>0.4</Flammability>
      <Beauty>-4</Beauty>
    </statBases>
    <costList>
      <Steel>${Math.round(20 + POW.good(r) * 8)}</Steel>
      <ComponentIndustrial>1</ComponentIndustrial>
    </costList>
    <designationCategory>Security</designationCategory>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <comps>
${rulesLi('      ')}
    </comps>
  </ThingDef>`); nm(dn, 'trampa: ' + r.name[1], 'Espera. ' + r.desc.es);
    }
    for (const f in files) if (files[f].length) await Builder.addDefs(f, files[f].map(x => x.replace(/\{NS\}/g, NS)));
    if (r.form === 'mine') { main = st.opt.mine; await POW.attach(main, POW.mineKind(st), { ability, mark, rules: holds && !cast ? rulesLi('      ').replace(/\{NS\}/g, NS) : null, NS }); }
    await StudioEventsUI.build();
    await Builder.afterChange(null);
    if (r.form === 'weapon' && r.when === 'strike') { await Builder.select(dn); await StudioEventsUI.hitHooks('meleeWeapon', Builder.desc); await Builder.afterChange(null); }
    await SENT.setSpanish(es);
    return main;
  },
  /** Puts the power on a def of the project: a gene gets the ability; a hediff gives it, or wakes the mark; a weapon holds it. */
  async attach(def, kind, o) {
    const n = Overview.nodes.find(x => x.defName === def), tag = n.kind; let x = await api.read(n.file); const i = x.indexOf(`<defName>${def}</defName>`), end = x.indexOf(`</${tag}>`, i); let b = x.slice(i, end);
    const put = (list, li) => { const at = b.lastIndexOf(`\n    </${list}>`); if (at >= 0) b = b.slice(0, at) + '\n' + li + b.slice(at); else { b = b.replace(new RegExp(`\\s*<${list}\\s*/>`), ''); b = b.replace(/\s*$/, '') + `\n    <${list}>\n${li}\n    </${list}>\n  `; } };
    if (kind === 'gene') put('abilities', `      <li>${o.ability}</li>`);
    else if (kind === 'hediff') {
      if (!/<hediffClass>/.test(b)) b = b.replace(/\s*$/, '') + '\n    <hediffClass>HediffWithComps</hediffClass>\n  ';
      put('comps', o.ability ? `      <li Class="HediffCompProperties_GiveAbility">\n        <abilityDef>${o.ability}</abilityDef>\n      </li>` : `      <li Class="${o.NS}.HediffCompProperties_Events">\n${POW.xml({ rules: [{ on: 'Added', actions: [{ cls: 'Action_GiveHediff', target: 'Holder', hediff: o.mark }] }] }, '        ').replace(/\{NS\}/g, o.NS)}\n      </li>`);
    } else put('comps', o.ability ? `      <li Class="CompProperties_EquippableAbility">\n        <abilityDef>${o.ability}</abilityDef>\n      </li>` : o.rules);
    x = x.slice(0, i) + b + x.slice(end);
    const tab = S.tabs.find(q => q.model && !q.readOnly && q.path.toLowerCase() === n.file.toLowerCase());
    if (tab) { tab.model.setValue(x); await saveTab(tab); } else await api.write(n.file, x);
  },

  // ------------------------------------------------------------------------------------------------ the recipe
  recipe() {
    const lv = (L, key, on) => PX.sel(POW.SIZE.map((x, i) => [String(i), Builder.tx(x)]), String(L), key, (v) => on(+v)), res = () => MAKER.s.res, row = (...w) => { const d = el('div', 'whrow'); d.append(...w.filter(Boolean)); return d; };
    return {
      id: 'power', icon: '⚡', t: ['Power', 'Poder'], d: ['When, who, what, its price and its drawback: a psycast, a gene, a weapon, a charm or a trap.', 'Cuándo, a quién, qué, su precio y su pega: psicohechizo, gen, arma, amuleto o trampa.'],
      after: (st) => POW.after(st), points: (r) => POW.points(r), title: (r) => GUNS.up((r.name || ['?', '?'])[PXL()]),
      options: [
        { id: 'form', t: ['It lives in', 'Vive en'], def: 'any', values: [['any', ['anything', 'cualquier cosa']], ...Object.entries(POW.FORM).map(([k, f]) => [k, f.t])], changed: (s) => { if (s.opt.form !== 'any') s.res.form = s.opt.form; if (s.opt.form === 'mine' && !POW.mineKind(s)) s.opt.mine = POW.mineList()[0]?.defName || ''; POW.after(s); } },
        { id: 'mine', t: ['which one', 'cuál'], def: '', when: (s) => s.opt.form === 'mine', get values() { const l = POW.mineList(); return l.length ? l.map(n => [n.defName, [n.label || n.defName, n.label || n.defName]]) : [['', ['(no gene, hediff or weapon of yours yet)', '(aún no tienes genes, hediffs ni armas)']]]; }, changed: (s) => POW.after(s) },
      ],
      lines: [
        { id: 'form', t: ['Where it lives', 'Dónde vive'], roll: (c) => POW.rollForm(c), show: (v) => `${POW.FORM[v].icon} ${Builder.tx(POW.FORM[v].t)}`, edit: (v, c, set) => PX.sel(Object.entries(POW.FORM).filter(([k]) => k !== 'mine' || v === 'mine').map(([k, f]) => [k, Builder.tx(f.t)]), v, 'mk#pow#form', set) },
        { id: 'when', t: ['When', 'Cuándo'], roll: (c) => POW.rollWhen(c), show: (v) => Builder.tx(POW.WHEN[v].t), edit: (v, c, set) => PX.sel(POW.whens(res().form, MAKER.s).map(k => [k, Builder.tx(POW.WHEN[k].t)]), v, 'mk#pow#when', set) },
        { id: 'who', t: ['To whom', 'A quién'], roll: (c) => POW.rollWho(c), show: (v) => Builder.tx(POW.WHO[v.id].t) + (v.r ? PX.tx(` (${v.r} cells)`, ` (${v.r} casillas)`) : ''), edit: (v, c, set) => row(PX.sel(POW.whos(res().form, res().when).map(k => [k, Builder.tx(POW.WHO[k].t)]), v.id, 'mk#pow#who', (id) => set({ id, r: POW.WHO[id].r ? POW.WHO[id].r[0] : 0 })), v.r ? AR.num(v.r, '', 'mk#pow#radius', (x) => +x > 0 && set({ id: v.id, r: +x })) : null) },
        { id: 'what', t: ['What it does', 'Qué hace'], roll: (c) => POW.rollWhat(c), show: (v) => { const d = el('span'); d.append(el('b', '', GUNS.up(v.map(x => POW.sayWhat(x, res(), PXL())).join(PX.tx(' and ', ' y ')))), el('span', 'small dim', '  ' + v.map(x => Builder.tx(POW.SIZE[x.L])).join(' + '))); return d; },
          edit: (v, c, set) => { const b = el('div'); v.forEach((x, i) => { const ls = x.on === 'me' ? POW.whats('me').filter(w => w.side === 'help') : POW.whats(res().who.id); const up = (n) => set(v.map((y, j) => j === i ? Object.assign({}, y, n) : y)); const r = row(PX.sel(ls.map(w => [w.id, GUNS.up(w.t[PXL()])]), x.id, `mk#pow#what#${i}`, (id) => up({ id, beast: id === 'summon' ? 'wolf' : undefined })), lv(x.L, `mk#pow#what#${i}#L`, (L) => up({ L })), x.beast ? PX.sel(POW.BEASTS.map(w => [w.id, Builder.tx(w.t)]), x.beast, `mk#pow#what#${i}#beast`, (q) => up({ beast: q })) : null, x.on === 'me' ? el('span', 'small dim', PX.tx('(for its owner)', '(para su dueño)')) : null);
            if (i) { const d = el('button', 'mini', '✕'); d.dataset.key = `mk#pow#what#${i}#del`; d.onclick = () => set(v.filter((_, j) => j !== i)); r.appendChild(d); } b.appendChild(r); });
            const add = (on, t, key) => { const a = el('button', 'mini', '＋ ' + t); a.dataset.key = key; a.onclick = () => { const l = (on === 'me' ? POW.whats('me').filter(w => w.side === 'help') : POW.whats(res().who.id)).filter(w => !v.some(y => y.id === w.id)); if (l.length) set([...v, { id: l[0].id, L: 0, on }]); }; return a; };
            if (v.length < 4) b.appendChild(row(add('who', PX.tx('something more', 'algo más'), 'mk#pow#add'), res().form !== 'trap' && res().who.id !== 'me' ? add('me', PX.tx('something for its owner', 'algo para su dueño'), 'mk#pow#addMe') : null)); return b; } },
        { id: 'price', t: ['Its price', 'Su precio'], roll: (c) => POW.rollPrice(c), show: (v) => POW.sayPrice(res(), PXL()) || PX.tx('nothing', 'nada'), edit: (v, c, set) => row(PX.sel(POW.prices(res().form, res().when).map(p => [p.id, Builder.tx(p.t)]), v.id, 'mk#pow#price', (id) => set({ id, L: v.L })), lv(v.L, 'mk#pow#price#L', (L) => set({ id: v.id, L }))) },
        { id: 'draw', t: ['Its drawback', 'Su pega'], roll: (c) => POW.rollDraw(c), show: () => POW.sayDraw(res(), PXL()) || PX.tx('none', 'ninguna'), edit: (v, c, set) => row(PX.sel([['', PX.tx('none', 'ninguna')], ...POW.draws(res().form).map(d => [d.id, Builder.tx(d.t).replace(/ ?\(?\{v\} ?%?\)?/, ' ')])], v?.id || '', 'mk#pow#draw', (id) => set(id ? { id, L: v?.L || 0 } : null)), v ? lv(v.L, 'mk#pow#draw#L', (L) => set({ id: v.id, L })) : null) },
        { id: 'rest', t: ['Rest between two uses', 'Descanso entre dos usos'], follow: true, roll: (c) => c.res.what ? POW.restFor(c.res) : 2500, show: (v) => Builder.tx(POW.time(v)), edit: (v, c, set) => row(AR.num(Math.round(v / 250) / 10, '', 'mk#pow#rest', (x) => +x >= 0 && set(Math.max(60, Math.round(+x * 2500)))), el('span', 'small dim', PX.tx('hours of the game', 'horas del juego'))) },
        { id: 'name', t: ['Name', 'Nombre'], roll: (c) => POW.rollName(c), show: (v) => el('b', '', GUNS.up(v[PXL()])), edit: (v, c, set) => row(PX.txt(v[0], 'English', 'mk#pow#nameEn', (x) => x && set([x, v[1]]), '180px'), PX.txt(v[1], 'español', 'mk#pow#nameEs', (x) => x && set([v[0], x]), '180px')) },
        { id: 'desc', t: ['In words', 'En palabras'], follow: true, roll: (c) => c.res.what && c.res.name ? POW.describe(c.res) : { en: '', es: '' }, show: (v) => v?.[S.lang === 'es' ? 'es' : 'en'] || '' },
      ],
      card: (r) => { const d = el('div'); d.append(el('b', '', POW.FORM[r.form].icon + ' ' + GUNS.up(r.name[PXL()])), el('div', 'small', r.desc[S.lang === 'es' ? 'es' : 'en'])); return d; },
      make: (r, st) => POW.make(r, st),
    };
  },
};
MAKER.recipes.push(POW.recipe());
