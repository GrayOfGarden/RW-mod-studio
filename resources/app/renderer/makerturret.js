// THE TURRET MAKER: a turret that works, with its picture (spritekit9.js), what it shoots (the kinds of the weapon set maker), how
// dear it is, what it runs on, good and bad sides, name and text. Its strength is measured against the game's own turrets.
//   res = { role, grade, art, runs, good, weak, name, text }    the numbers are worked out by TUR.num (never stored)
'use strict';

const TUR = {
  // the game's own turrets, in case they cannot be read: [name, damage, bullets, between, rest, range, accuracy]
  GAME: [['mini-turret', 'minitorreta', 12, 2, 8, 4.8, 28.9, [0.77, 0.7, 0.45, 0.24]], ['autocannon turret', 'torreta de autocañón', 27, 3, 17, 3.5, 32.9, [0.28, 0.72, 0.66, 0.5]], ['uranium slug turret', 'torreta de uranio', 55, 1, 0, 3.2, 45.9, [0.22, 0.33, 0.44, 0.95]]],
  GRADE: [
    { id: 'cheap', t: ['cheap and simple (like the mini-turret)', 'barata y simple (como la minitorreta)'], lv: 0.08, w: 1.5, cells: 1, tags: ['poor', 'small', 'rusty', 'wood'] },
    { id: 'fair', t: ['a good one', 'una buena'], lv: 0.45, w: 1.4, cells: 1, tags: ['machine', 'smart'] },
    { id: 'heavy', t: ['big and dear (like the autocannon)', 'grande y cara (como el autocañón)'], lv: 0.9, w: 1.2, cells: 2, tags: ['strong', 'fierce', 'space', 'royal'] },
  ],
  // for each kind of weapon: the pieces its picture can have, and how the turret is called
  ART: { pistol: ['single'], spray: ['multi', 'shoulders', 'single'], rifle: ['single', 'shoulders'], reach: ['long', 'rails'], stopper: ['trumpet', 'cannon'], storm: ['gatling', 'multi'], blast: ['cannon', 'rockets', 'mortar'], fire: ['flame', 'jaws'], pierce: ['rails', 'harpoon', 'bow', 'long'], beam: ['laser', 'coils'], venom: ['spitter', 'trumpet', 'single'], frost: ['coils', 'trumpet'], emp: ['tesla', 'dish', 'coils'], chain: ['tesla'], shove: ['trumpet', 'cannon'], seeker: ['rockets', 'shoulders'], burstair: ['cannon', 'trumpet'], fear: ['horn', 'dish', 'lamp'], smoke: ['mortar', 'trumpet'], hive: ['spitter', 'jaws', 'mortar'] },
  NOUN: { pistol: ['turret', 'torreta'], spray: ['swarm turret', 'torreta de ráfagas'], rifle: ['turret', 'torreta'], reach: ['long turret', 'torreta de largo alcance'], stopper: ['shotgun turret', 'torreta escopeta'], storm: ['minigun turret', 'torreta ametralladora'], blast: ['cannon', 'cañón'], fire: ['flame turret', 'torreta de fuego'], pierce: ['lance turret', 'torreta de lanza'], beam: ['beam turret', 'torreta de rayos'], venom: ['toxin turret', 'torreta tóxica'], frost: ['frost turret', 'torreta de escarcha'], emp: ['pulse turret', 'torreta de pulsos'], chain: ['storm turret', 'torreta de relámpagos'], shove: ['thumper', 'cañón de golpe'], seeker: ['seeker turret', 'torreta buscadora'], burstair: ['scatter turret', 'torreta de metralla'], fear: ['howler', 'torreta del miedo'], smoke: ['smoke turret', 'torreta de humo'], hive: ['hive turret', 'torreta colmena'] },
  FOR: { near: ['pistol', 'spray', 'stopper', 'fire', 'shove'], far: ['rifle', 'reach', 'pierce', 'beam', 'seeker'], many: ['storm', 'blast', 'burstair', 'chain'], hold: ['frost', 'emp', 'smoke', 'fear', 'shove', 'venom'] },
  // what it needs. watts and shots come from its grade
  RUNS: [
    { id: 'both', t: ['electricity and ammunition (like the game\'s)', 'electricidad y munición (como las del juego)'], power: 1, ammo: 1, w: 2.4, tags: ['machine'], say: ['It needs electricity and {ammo}.', 'Necesita electricidad y {ammo}.'] },
    { id: 'power', t: ['only electricity', 'solo electricidad'], power: 2.2, w: 1.3, v: 0.4, tags: ['smart', 'space', 'mind'], say: ['It needs a lot of electricity, and nothing else.', 'Necesita mucha electricidad, y nada más.'] },
    { id: 'ammo', t: ['only ammunition', 'solo munición'], ammo: 1.6, w: 1.2, v: 0.4, tags: ['poor', 'old', 'rusty', 'fire', 'wood'], say: ['It works without electricity as long as it has {ammo}.', 'Funciona sin electricidad mientras tenga {ammo}.'] },
    { id: 'crew', t: ['someone must fire it, and ammunition', 'alguien tiene que dispararla, y munición'], ammo: 1, manned: true, w: 0.7, v: -0.8, tags: ['old', 'fierce', 'wood', 'social'], say: ['Somebody has to stand behind it, and it eats {ammo}.', 'Alguien tiene que ponerse detrás, y gasta {ammo}.'] },
    { id: 'none', t: ['nothing', 'nada'], w: 0.5, v: 1.4, odd: 0.4, tags: ['holy', 'alien', 'space', 'life'], say: ['Nobody knows what keeps it working.', 'Nadie sabe qué la mantiene en marcha.'] },
  ],
  AMMO: [
    { id: 'Steel', t: ['steel', 'acero'], shots: 0.75, w: 3, tags: ['machine', 'rusty', 'poor'] }, { id: 'Chemfuel', t: ['chemfuel', 'quimiocombustible'], shots: 1, w: 1, tags: ['fire'], best: ['fire', 'smoke', 'blast'] }, { id: 'Uranium', t: ['uranium', 'uranio'], shots: 1.2, w: 0.6, tags: ['space', 'poison'], best: ['reach', 'pierce'] },
    { id: 'WoodLog', t: ['wood', 'madera'], shots: 0.4, w: 0.7, tags: ['wood', 'plant', 'old'], best: ['pierce'] }, { id: 'Plasteel', t: ['plasteel', 'plastiacero'], shots: 3, w: 0.5, tags: ['space', 'strong'] }, { id: 'InsectJelly', t: ['insect jelly', 'gelatina de insecto'], shots: 2, w: 0.3, odd: 0.3, tags: ['insect', 'alien'], best: ['hive', 'venom'] }, { id: 'Silver', t: ['silver', 'plata'], shots: 0.5, w: 0.25, odd: 0.3, tags: ['royal', 'holy'] },
  ],
  // v = how good it is; what it changes: hp, cool, watts, work = x; the rest by name in num() and xml()
  GOOD: [
    { id: 'choose', t: ['you choose what it shoots at', 'eliges a qué dispara'], v: 0.7, w: 1.3, tags: ['smart', 'calm'], say: ['It asks who the enemy is.', 'Pregunta quién es el enemigo.'] }, { id: 'hunter', t: ['also shoots wild animals near home', 'también dispara a los animales salvajes cerca de casa'], v: 0.7, w: 0.8, tags: ['beast', 'food', 'fierce'], say: ['It also puts meat on the table.', 'También pone carne en la mesa.'] },
    { id: 'thick', t: ['thick armour', 'blindaje grueso'], v: 1, w: 1.2, hp: 1.7, tags: ['strong', 'stone', 'machine'], say: ['It takes a lot to break it.', 'Cuesta mucho romperla.'] }, { id: 'quick', t: ['fires more often', 'dispara más a menudo'], v: 1.3, w: 1, cool: 0.75, tags: ['fast', 'fierce', 'insect'], say: ['It hardly rests.', 'Apenas descansa.'] },
    { id: 'reach', t: ['reaches farther', 'llega más lejos'], v: 1, w: 1, range: 6, tags: ['smart', 'bird', 'space'], say: ['It sees them before they see it.', 'Los ve antes de que la vean.'] }, { id: 'sharp', t: ['good aim', 'buena puntería'], v: 0.8, w: 1, aim: 1, tags: ['smart', 'calm', 'mind'], say: ['It seldom misses.', 'Casi nunca falla.'] },
    { id: 'thrifty', t: ['spends little', 'gasta poco'], v: 0.6, w: 1, watts: 0.5, tags: ['calm', 'poor', 'plant'], say: ['It lives on almost nothing.', 'Vive de casi nada.'] }, { id: 'pocket', t: ['light and quick to build', 'ligera y rápida de construir'], v: 0.5, w: 0.9, work: 0.35, tags: ['small', 'fast', 'poor'], say: ['Two people can carry it and set it up before dinner.', 'Dos personas la llevan y la montan antes de cenar.'] },
    { id: 'cover', t: ['people can take cover behind it', 'la gente puede cubrirse detrás'], v: 0.5, w: 0.9, tags: ['stone', 'strong', 'social'], say: ['Its base is a good place to hide behind.', 'Su base es un buen sitio para esconderse.'] }, { id: 'solid', t: ['never breaks down', 'nunca se avería'], v: 0.5, w: 0.8, tags: ['old', 'holy', 'space'], say: ['Nobody has ever had to repair one.', 'Nadie ha tenido que arreglar una nunca.'] },
    { id: 'fireproof', t: ['does not burn', 'no arde'], v: 0.3, w: 0.7, tags: ['fire', 'cold', 'stone'], say: ['Fire does nothing to it.', 'El fuego no le hace nada.'] }, { id: 'light', t: ['gives light', 'da luz'], v: 0.3, w: 0.7, tags: ['sun', 'holy', 'space', 'fungus'], say: ['At night it is also a lamp.', 'De noche también es una lámpara.'] }, { id: 'pretty', t: ['nice to look at', 'agradable de ver'], v: 0.3, w: 0.5, tags: ['royal', 'calm', 'holy', 'plant'], not: ['ugly'], say: ['It is even pretty.', 'Hasta es bonita.'] },
  ],
  WEAK: [
    { id: 'heats', t: ['overheats and must cool down', 'se calienta y tiene que enfriarse'], v: 1, w: 1.4, tags: ['fire', 'machine'], say: ['After a while it is too hot to go on.', 'Al rato está demasiado caliente para seguir.'] }, { id: 'boom', t: ['explodes when it is destroyed', 'explota cuando la destruyen'], v: 0.6, w: 1.2, tags: ['fire', 'fierce'], say: ['Do not stand next to it when it dies.', 'No te pongas al lado cuando muera.'] },
    { id: 'blind', t: ['cannot shoot what is close', 'no puede disparar de cerca'], v: 0.9, w: 1.1, ok: (r) => !['near'].some(k => TUR.FOR[k].includes(r.role?.id)), tags: ['smart', 'bird'], say: ['What gets close to it is safe.', 'Lo que se le acerca está a salvo.'] }, { id: 'frail', t: ['breaks easily', 'se rompe con facilidad'], v: 0.9, w: 1.1, hp: 0.55, not: ['thick'], tags: ['small', 'poor'], say: ['A few good blows and it is over.', 'Unos buenos golpes y se acabó.'] },
    { id: 'hungry', t: ['uses twice the electricity', 'gasta el doble de electricidad'], v: 0.7, w: 1, watts: 2, not: ['thrifty'], ok: (r) => !!WRK.by(TUR.RUNS, r.runs?.id)?.power, tags: ['smart', 'space'], say: ['The lights go dim when it works.', 'Las luces bajan cuando funciona.'] }, { id: 'greedy', t: ['eats a lot of ammunition', 'come mucha munición'], v: 0.7, w: 1, not: ['thrifty'], ok: (r) => !!WRK.by(TUR.RUNS, r.runs?.id)?.ammo, tags: ['strong', 'fierce'], say: ['It is always empty.', 'Siempre está vacía.'] },
    { id: 'wild', t: ['bad aim', 'mala puntería'], v: 0.9, w: 1, aim: -1, not: ['sharp'], tags: ['fast', 'rusty'], say: ['It hits, but not always what you wanted.', 'Acierta, pero no siempre donde querías.'] }, { id: 'lazy', t: ['rests longer', 'descansa más'], v: 0.9, w: 0.9, cool: 1.35, not: ['quick'], tags: ['calm', 'sleep', 'old'], say: ['It takes its time between shots.', 'Se toma su tiempo entre disparos.'] },
    { id: 'fixed', t: ['cannot be moved once built', 'no se puede mover una vez construida'], v: 0.4, w: 0.8, not: ['pocket'], tags: ['stone', 'strong'], say: ['Where it is built, it stays.', 'Donde se construye, se queda.'] }, { id: 'ugly', t: ['very ugly', 'muy fea'], v: 0.2, w: 0.6, tags: ['scary', 'rusty', 'alien'], say: ['Nobody wants it by the window.', 'Nadie la quiere junto a la ventana.'] }, { id: 'burns', t: ['burns easily', 'arde con facilidad'], v: 0.4, w: 0.7, not: ['fireproof'], tags: ['wood', 'fire', 'plant'], say: ['Keep it away from fire.', 'Mantenla lejos del fuego.'] },
  ],
  sides: (res) => [...(res.good || []).map(i => WRK.by(TUR.GOOD, i)), ...(res.weak || []).map(i => WRK.by(TUR.WEAK, i))].filter(Boolean),

  async prepare() {
    await GUNS.prepare(); if (TUR.known) return; TUR.known = TUR.GAME;
    try { const r = await api.brain('balance', { kind: 'rangedWeapon', all: true }), l = (r.rows || r || []).filter(x => x.official && !x.project && x.ranged && x.ranged.damage > 0 && x.ranged.range < 70 && /^Gun_(Mini|Auto|Turret)?\w*Turret/.test(x.defName) && !/Foam/.test(x.defName)).map(x => [x.label, x.label, x.ranged.damage, x.ranged.burst || 1, x.ranged.ticksBetween || 0, x.ranged.cooldown, x.ranged.range, x.ranged.acc || [1, 1, 1, 1]]); if (l.length >= 3) TUR.known = l; } catch (e) { }
  },
  dps: (dmg, n, between, cool, warm, acc, d) => dmg * n / Math.max(0.1, cool + warm + (n - 1) * between / 60) * Calc.hit(acc, d),

  // ------------------------------------------------------------------------------------------------ the numbers of what it shoots (also for the guns of the vehicles)
  /** lv: 0 = like the mini-turret, 1 = like the autocannon. */
  gun(role, seed, lv, x = {}) {
    const r = GUNS.role(role), b = GUNS.num({ role, seed, own: {} }, lv, {}), own = x.own || {}, L = GUNS.lerp, force = { strong: 1.35, weak: 0.75 }[x.power] || 1, pieces = r.pieces || 1;
    const o = { lv, range: own.range ?? Math.min(48.9, b.range + (x.range || 0)), burst: own.burst ?? b.burst, between: b.between, ap: b.ap, stop: b.stop, miss: b.miss, radius: b.radius, warm: 0, acc: b.acc.map(a => WRK.r2(WRK.cl(a + (x.aim || 0) * 0.1, 0.1, 0.97))) };
    const burstSec = (o.burst - 1) * o.between / 60, base = L([4.8, 3.4], lv) * (o.burst > 6 ? 1.35 : 1);
    if (r.blast) { o.dmg = own.dmg ?? Math.round(L(r.blast, lv) * force); o.cool = L([9, 6.5], lv); }
    else { const want = L([3.4, 13], lv) * (r.share || 1) * force, hit = Calc.hit(b.acc, r.d); o.dmg = own.dmg ?? Math.max(3, Math.round(want * (base + burstSec) / (o.burst * hit * pieces))); o.cool = own.dmg || own.burst ? base : WRK.cl(o.burst * o.dmg * pieces * hit / want - burstSec, 1.2, 9); }
    o.cool = own.cool ?? WRK.r1(o.cool * (x.cool || 1)); o.d = r.blast ? 16 : r.d; o.dps = r.blast ? o.dmg * o.burst / (o.cool + burstSec) : TUR.dps(o.dmg * pieces, o.burst, o.between, o.cool, 0, o.acc, r.d);
    const reach = (TUR.known || TUR.GAME).filter(g => g[6] >= o.d); o.of = reach.length; o.beats = r.blast ? null : reach.filter(g => TUR.dps(g[2], g[3], g[4], g[5], 0, g[7], o.d) < o.dps).length; return o;
  },
  num(res, opt = {}) {
    const g = WRK.by(TUR.GRADE, res.grade?.id) || TUR.GRADE[0], runs = WRK.by(TUR.RUNS, res.runs?.id) || TUR.RUNS[0], S = TUR.sides(res), mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), sum = (k) => S.reduce((a, s) => a + (s[k] || 0), 0), has = (i) => S.some(s => s.id === i), r = GUNS.role(res.role?.id), own = res.grade?.own || {};
    const o = Object.assign(TUR.gun(r.id, res.role?.seed || 1, g.lv, { own: res.role?.own, power: opt.power, cool: mul('cool'), range: sum('range'), aim: sum('aim') }), { g, runs, S, has, r });
    o.cells = own.cells ?? g.cells; o.minRange = has('blind') ? 8.9 : r.blast && !has('blind') ? 5.9 : 0; if (o.minRange > o.range - 8) o.minRange = 0;
    o.hp = own.hp ?? WRK.to(GUNS.lerp([100, 380], g.lv) * mul('hp'), 5); o.watts = runs.power ? own.watts ?? WRK.to(GUNS.lerp([75, 170], g.lv) * runs.power * mul('watts'), 5) : 0;
    const am = WRK.by(TUR.AMMO, res.runs?.ammo) || TUR.AMMO[0]; o.ammo = runs.ammo ? am : null; o.perShot = has('greedy') ? 2 : 1; o.shots = o.ammo ? WRK.to(Math.max(30, o.burst * 30) * (r.blast ? 0.6 : 1), 10) : 0; o.perOne = o.ammo ? WRK.r2(am.shots * Math.max(0.4, Math.min(4, o.burst / 2)) * (has('thrifty') ? 2 : 1) / runs.ammo / (r.blast ? 3 : 1)) : 0;
    const spacer = r.tech === 'ChargedShot', big = o.cells === 2, k = (1 + (sum('v') > 0 ? 0 : 0) + 0.12 * (res.good || []).length) * (runs.id === 'none' ? 1.4 : 1);
    o.cost = { Steel: WRK.to(GUNS.lerp([60, 340], g.lv) * k, 10), ComponentIndustrial: Math.max(2, Math.round(GUNS.lerp([3, 6], g.lv) * k)) }; if (g.lv > 0.6) o.cost.Plasteel = WRK.to(40 * k, 5); if (spacer) { o.cost.ComponentSpacer = g.lv > 0.6 ? 2 : 1; o.cost.Plasteel = (o.cost.Plasteel || 0) + 15; } if (runs.id === 'none' && !o.cost.ComponentSpacer) o.cost.ComponentSpacer = 1;
    if (['wood', 'beams'].includes(res.art?.mount?.k === 'frame' ? 'wood' : '')) { o.cost.WoodLog = Math.round(o.cost.Steel / 2); o.cost.Steel = WRK.to(o.cost.Steel / 2, 5); }
    o.work = WRK.to((big ? 12000 : 3500) * (0.6 + g.lv) * mul('work'), 100); o.mass = Math.round((big ? 90 : 14) * (has('pocket') ? 0.5 : 1)); o.research = [r.id === 'reach' && g.lv > 0.6 ? 'SniperTurret' : g.lv > 0.6 ? 'HeavyTurrets' : 'GunTurrets', ...(spacer ? ['ChargedShot'] : [])];
    o.beauty = has('pretty') ? 8 : has('ugly') ? -60 : -20; o.flam = has('fireproof') ? 0 : has('burns') ? 1.3 : 0.5; o.combat = Math.round((25 + o.dps * 9 + (o.hp - 100) / 8) / 5) * 5; o.studio = has('choose') || has('hunter') || has('heats'); o.heat = Math.max(6, Math.round(o.cool * 5 + 3)); return o;
  },

  // ------------------------------------------------------------------------------------------------ rolling
  rollRole(c, x = {}) {
    const want = TUR.FOR[c.opt.job] || null, lv = WRK.by(TUR.GRADE, c.res.grade?.id)?.lv ?? 0.4, l = GUNS.ROLES.filter(r => (!r.odd || c.strange >= r.odd) && (!want || want.includes(r.id)) && (!x.ok || x.ok(r)));
    const r = c.pick(l.length ? l : GUNS.ROLES, q => (q.id === 'pistol' ? 0.3 : q.w) * (q.high ? 0.3 + 1.2 * lv : 1) * WRK.fit(c, q.tags)); return { id: r.id, seed: Math.floor(c.rnd() * 1e9), own: {} };
  },
  gunPiece(c, role, kid = 'turret') { const kinds = KIT.get(kid).places.find(p => p.id === 'gun').kinds, l = (TUR.ART[role] || ['single']).map(id => kinds.find(k => k.id === id)).filter(Boolean), ok = l.filter(k => !k.odd || c.strange > 0.25), k = c.pick(ok.length ? ok : l, q => 0.3 + 3 * TAGS.fit(q.tags || [], c.theme)); return { k: k.id, p: KIT.params(k, c) }; },
  rollArt(c) { const keep = { gun: TUR.gunPiece(c, c.res.role?.id) }; if (c.res.runs?.id === 'crew') keep.mount = WRK.piece('turret', 'mount', 'seat', c); return WRK.rollArt(c, 'turret', {}, keep); },
  text(c) { const o = TUR.num(c.res, c.opt), am = o.ammo?.t || ['', ''], n = TUR.NOUN[o.r.id]; return WRK.tell(c, 'turret', [[`${WRK.up(/^[aeiou]/.test(n[0]) ? 'an ' : 'a ')}${n[0]}: ${o.r.good[0]}.`, `${/^cañón/.test(n[1]) ? 'Un' : 'Una'} ${n[1]}: ${o.r.good[1]}.`], o.runs.say.map((s, i) => s.replace('{ammo}', am[i])), ...o.S.slice(0, 3).map(s => s.say)]); },

  // ------------------------------------------------------------------------------------------------ the window
  facts(res, st) {
    const o = TUR.num(res, st.opt), tx = WRK.tx;
    return [[tx('Each time', 'Cada vez'), tx(`${o.burst > 1 ? o.burst + ' × ' : ''}${o.dmg} damage, then rests ${o.cool} s`, `${o.burst > 1 ? o.burst + ' × ' : ''}${o.dmg} de daño, luego descansa ${o.cool} s`)], [tx('Range', 'Alcance'), `${o.range}${o.minRange ? tx(` (not closer than ${o.minRange})`, ` (no a menos de ${o.minRange})`) : ''}`],
      [tx('Next to the game\'s', 'Junto a las del juego'), o.beats === null ? tx(`explodes in a circle of ${o.radius}`, `explota en un círculo de ${o.radius}`) : tx(`stronger than ${o.beats} of the ${o.of} turrets that reach ${o.d} cells`, `más fuerte que ${o.beats} de las ${o.of} torretas que llegan a ${o.d} casillas`), o.beats !== null && o.beats === o.of && o.of ? 'bad' : ''],
      [tx('Takes', 'Ocupa'), `${o.cells} × ${o.cells}`], [tx('Endures', 'Aguanta'), String(o.hp)], [tx('Needs', 'Necesita'), [o.watts ? o.watts + ' W' : '', o.ammo ? tx(`${Builder.tx(o.ammo.t)} (${o.perOne} shots each)`, `${Builder.tx(o.ammo.t)} (${o.perOne} disparos cada uno)`) : '', o.runs.manned ? tx('a person', 'una persona') : ''].filter(Boolean).join(', ') || tx('nothing', 'nada')], [tx('Costs', 'Cuesta'), WRK.costText(o.cost)]];
  },
  recipe() {
    const tx = WRK.tx, num = (c) => TUR.num(c.res, c.opt);
    return {
      id: 'turret', icon: '🎯', t: ['Turret', 'Torreta'], d: ['A turret that works: what it shoots, its picture, electricity and ammunition, good and bad sides. Measured against the game\'s.', 'Una torreta que funciona: qué dispara, su imagen, electricidad y munición, lados buenos y malos. Medida con las del juego.'], prepare: () => TUR.prepare(),
      options: [
        { id: 'job', t: ['Good for', 'Buena para'], def: '', values: [['', ['anything', 'cualquier cosa']], ['near', ['what comes close', 'lo que se acerca']], ['far', ['what is far away', 'lo que está lejos']], ['many', ['groups', 'grupos']], ['hold', ['slowing, stunning, scaring', 'frenar, aturdir, asustar']]] },
        { id: 'power', t: ['Strength', 'Fuerza'], def: 'fair', values: [['weak', ['weaker than the game\'s', 'más débil que las del juego']], ['fair', ['like the game\'s', 'como las del juego']], ['strong', ['stronger', 'más fuerte']]] },
      ],
      head: (res, st) => WRK.head('turret', res.art, [0, 1, 2], 'tur', TUR.facts(res, st)), title: (res) => res.name?.[WRK.lang()] || '?',
      lines: [
        WRK.one('tur', 'grade', ['How good', 'Cómo es de buena'], TUR.GRADE, { more: (v, c, set) => { const o = num(c); return WRK.numbers('tur', [['cells', 'cells wide', 'casillas de ancho'], ['hp', 'endures', 'aguanta'], ['watts', 'watts', 'vatios']], o, v.own || {}, (n) => { if (n.cells) n.cells = WRK.cl(Math.round(n.cells), 1, 2); set({ id: v.id, own: n }); }); } }),
        { id: 'role', t: ['What it shoots', 'Qué dispara'], roll: (c) => TUR.rollRole(c), show: (v) => { const r = GUNS.role(v?.id); return `${r.t[PXL()]}: ${r.good[PXL()]}`; },
          edit: (v, c, set) => { const b = el('div'), o = num(c), r = el('div', 'whrow'); r.append(PX.sel(GUNS.ROLES.map(q => [q.id, `${q.t[PXL()]}: ${q.good[PXL()]}`]), v.id, 'mk#tur#role', (n) => { if (!MAKER.s.lock.art) MAKER.s.res.art = Object.assign(MAKER.copy(MAKER.s.res.art), { gun: TUR.gunPiece(c, n), _docs: undefined }); set({ id: n, seed: v.seed, own: {} }); })); b.append(r, WRK.numbers('tur', [['dmg', 'damage', 'daño'], ['burst', 'bullets', 'balas'], ['range', 'range', 'alcance'], ['cool', 'rest (s)', 'descanso (s)']], o, v.own || {}, (n) => { for (const k of ['dmg', 'burst']) if (n[k] !== undefined) n[k] = Math.max(1, Math.round(n[k])); set({ id: v.id, seed: v.seed, own: n }); })); return b; } },
        WRK.one('tur', 'runs', ['What it needs', 'Qué necesita'], TUR.RUNS, { roll: (q, c) => ({ id: q.id, ammo: c.pick(TUR.AMMO.filter(a => !a.odd || c.strange >= a.odd), a => a.w * WRK.fit(c, a.tags) * (a.best?.includes(c.res.role?.id) ? 5 : a.best ? 0.3 : 1)).id }), fix: (q, old) => ({ id: q.id, ammo: old?.ammo || 'Steel' }), show: (q, v) => q ? Builder.tx(q.t) + (q.ammo ? ': ' + Builder.tx((WRK.by(TUR.AMMO, v.ammo) || TUR.AMMO[0]).t) : '') : '—',
          more: (v, c, set) => { const b = el('div', 'whrow'); if (WRK.by(TUR.RUNS, v.id)?.ammo) b.append(el('span', 'small', tx('ammunition', 'munición')), PX.sel(TUR.AMMO.map(a => [a.id, Builder.tx(a.t)]), v.ammo, 'mk#tur#ammo', (n) => set({ id: v.id, ammo: n }))); return b; } }),
        WRK.art('tur', 'turret', (c) => TUR.rollArt(c), ['mount', 'gun', 'feed', 'shield', 'base']),
        WRK.many('tur', 'good', ['Good sides', 'Lados buenos'], TUR.GOOD, '＋', { roll: (c) => WRK.rollMany(c, TUR.GOOD, 1 + (c.chance(0.4 + c.strange * 0.4) ? 1 : 0), q => !(q.id === 'thrifty' && c.res.runs?.id === 'none')) }),
        WRK.many('tur', 'weak', ['Weak sides', 'Puntos débiles'], TUR.WEAK, '－', { ok: (q, c) => !q.ok || q.ok(c.res), roll: (c) => WRK.rollWeak(c, TUR.WEAK, (c.res.good || []).map(i => WRK.by(TUR.GOOD, i)), q => (!q.ok || q.ok(c.res)) && !(q.not || []).some(i => (c.res.good || []).includes(i))) }),
        WRK.name('tur', (c) => { const n = TUR.NOUN[c.res.role?.id] || TUR.NOUN.rifle; if (c.chance(0.3)) return WRK.rollName(c, n); const k = c.pick(GUNS.NICKS, x => 0.1 + 4 * TAGS.fit(x.tags, c.theme.size ? c.theme : new Map(GUNS.role(c.res.role?.id).tags.map(q => [q, 0.6])))); return { en: `${k.en} ${n[0]}`, es: `${n[1]} "${k.es}"` }; }),
        WRK.text('tur', (c) => TUR.text(c)),
      ],
      points: (res, st) => { const o = TUR.num(res, st.opt), good = WRK.r1((res.good || []).reduce((a, i) => a + WRK.by(TUR.GOOD, i).v, 0) + Math.max(0, o.runs.v || 0) + (st.opt.power === 'strong' ? 1.5 : 0)), bad = WRK.r1((res.weak || []).reduce((a, i) => a + WRK.by(TUR.WEAK, i).v, 0) + Math.max(0, -(o.runs.v || 0)) + (st.opt.power === 'weak' ? 1.5 : 0)); return { good, bad, cls: good > bad + 1.8 ? 'bad' : '', text: good > bad + 1.8 ? tx('very good for its price: add a weak side', 'muy buena para su precio: añade un punto débil') : tx('its price pays for the rest', 'su precio paga el resto') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'), o = TUR.num(res, st.opt); g.append(WRK.pic('turret', res.art, 0, 120)); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', `${o.r.t[PXL()]} · ${o.burst > 1 ? o.burst + ' × ' : ''}${o.dmg} · ${tx('range', 'alcance')} ${o.range}`)); return d; },
      make: (res, st) => TUR.make(res, st),
    };
  },

  // ------------------------------------------------------------------------------------------------ writing it
  /** The gun of a turret or of a vehicle: a hidden weapon and its bullet (with its picture). -> { defs, es, bullet } */
  async weapon(P, dn, name, r, o, art, seed, theme, top) {
    const free = WRK.names(P), base = dn.slice(P.length + 1), gun = dn + '_Gun', bn = `${dn}_Shot`, look = { look: { colour: art.colour } };
    const pic = await SPR.quick('projectile', { base: `Things/${P}/Projectiles/${base}`, theme: theme || '', seed, strange: 0.2, tweak: (v, kit) => GUNS.shot(v, kit, r, look) });
    let beam = null; if (r.b?.beam) { beam = `${bn}_Beam`; free(beam.slice(P.length + 1)); await PROJ.makeBeamFor(bn, art.colour?.c?.accent || '#ff5030', P); }
    const b = GUNS.bulletXml(bn, r, o, name.en + ' shot', pic.tex, beam), snd = r.id === 'reach' ? 'Shot_TurretSniper' : r.plainSnd || r.snd;
    return { gun, bullet: bn, es: { [gun + '.label']: 'arma de ' + name.es, [gun + '.description']: `El arma de ${name.es}.`, [bn + '.label']: 'disparo de ' + name.es }, defs: [`  <ThingDef ParentName="BaseWeaponTurret">
    <defName>${gun}</defName>
    <label>${Builder.xmlEsc(name.en)} gun</label>
    <description>The weapon of the ${Builder.xmlEsc(name.en)}.</description>
    <graphicData>
      <texPath>${top}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <statBases>
      <AccuracyTouch>${o.acc[0]}</AccuracyTouch>
      <AccuracyShort>${o.acc[1]}</AccuracyShort>
      <AccuracyMedium>${o.acc[2]}</AccuracyMedium>
      <AccuracyLong>${o.acc[3]}</AccuracyLong>
      <RangedWeapon_Cooldown>${o.cool}</RangedWeapon_Cooldown>
      <DeteriorationRate>0</DeteriorationRate>
      <Mass>5</Mass>
      <Flammability>0</Flammability>
    </statBases>
    <verbs>
      <li>
        <verbClass>Verb_Shoot</verbClass>
        <defaultProjectile>${bn}</defaultProjectile>
        <warmupTime>0</warmupTime>${o.minRange ? `\n        <minRange>${o.minRange}</minRange>` : ''}
        <range>${o.range}</range>
        <burstShotCount>${o.burst}</burstShotCount>
        <ticksBetweenBurstShots>${o.between || 8}</ticksBetweenBurstShots>${o.miss ? `\n        <forcedMissRadius>${o.miss}</forcedMissRadius>` : ''}
        <soundCast>${snd}</soundCast>
        <soundCastTail>GunTail_${o.lv > 0.6 ? 'Heavy' : 'Medium'}</soundCastTail>
        <muzzleFlashScale>9</muzzleFlashScale>${o.ammo ? `\n        <consumeFuelPerShot>${o.perShot}</consumeFuelPerShot>` : ''}
      </li>
    </verbs>
  </ThingDef>`, b.xml] };
  },
  // how big its base and its top are drawn: the base a bit bigger than its cells, the top to the same scale
  draw(art, cells) { const kit = KIT.get('turret'), [, top, base] = KIT.docs(kit, art, {}), size = cells === 2 ? 2.5 : 1.6; return { base: size, top: WRK.r2(WRK.cl(size * base.zoom / top.zoom, size * 0.5, size * 1.9)) }; },
  xml(dn, gun, res, o, tex, d) {
    const e = Builder.xmlEsc, S = o.has, comps = [WRK.stun, '      <li Class="CompProperties_Forbiddable" />'];
    if (o.watts) comps.push(WRK.power(o.watts)); if (o.watts && !S('solid')) comps.push('      <li Class="CompProperties_Breakdownable" />');
    if (o.runs.manned) comps.push('      <li Class="CompProperties_Mannable">\n        <manWorkType>Violent</manWorkType>\n      </li>');
    if (o.ammo) comps.push(WRK.refuel({ thing: o.ammo.id, e: o.perOne }, { cap: o.shots, more: ['<fuelLabel>Shots left</fuelLabel>', '<fuelGizmoLabel>Ammunition</fuelGizmoLabel>', `<outOfFuelMessage>Needs ${o.ammo.t[0]}</outOfFuelMessage>`, '<initialFuelPercent>1</initialFuelPercent>', '<autoRefuelPercent>0.5</autoRefuelPercent>', '<showFuelGizmo>true</showFuelGizmo>', '<minimumFueledThreshold>1</minimumFueledThreshold>', '<consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>', '<fuelIconPath>UI/Overlays/Barrel</fuelIconPath>'] }));
    if (S('boom')) comps.push(WRK.explode(o.cells === 2 ? 5.9 : 3.9)); if (S('light')) comps.push(WRK.glow(5, res.art.colour?.c?.accent));
    const ext = o.studio ? `\n    <modExtensions>\n      <li Class="{NS}.ModExtension_StudioTurret">${S('hunter') ? '\n        <mode>HuntWild</mode>' : ''}${S('choose') ? '' : `\n        <modes>\n          <li>Enemies</li>${S('hunter') ? '\n          <li>HuntWild</li>' : ''}\n          <li>HoldFire</li>\n        </modes>`}${S('heats') ? `\n        <heatPerBurst>${o.heat}</heatPerBurst>\n        <maxHeat>100</maxHeat>\n        <coolPerSecond>3</coolPerSecond>\n        <heatToRoom>5</heatToRoom>` : ''}\n      </li>\n    </modExtensions>` : '';
    return `  <ThingDef ParentName="BuildingBase">
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>
    <thingClass>${o.studio ? '{NS}.Building_StudioTurret' : 'Building_TurretGun'}</thingClass>
    <drawerType>MapMeshAndRealTime</drawerType>
    <drawHighlight>true</drawHighlight>
    <drawHighlightOnlyForHostile>true</drawHighlightOnlyForHostile>
    <graphicData>
      <texPath>${tex}_Base</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(${d.base}, ${d.base})</drawSize>
      <damageData>
        <rect>(0.2,0.2,0.6,0.6)</rect>
      </damageData>
    </graphicData>
    <uiIconPath>${tex}_Icon</uiIconPath>${S('fixed') ? '' : '\n    <minifiedDef>MinifiedThing</minifiedDef>'}
    <altitudeLayer>Building</altitudeLayer>
    <stealable>false</stealable>
    <rotatable>false</rotatable>${o.cells > 1 ? `\n    <size>(${o.cells},${o.cells})</size>` : ''}${S('fixed') ? '' : '\n    <thingCategories>\n      <li>BuildingsSecurity</li>\n    </thingCategories>'}
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <Flammability>${o.flam}</Flammability>
      <WorkToBuild>${o.work}</WorkToBuild>
      <Mass>${o.mass}</Mass>
      <Beauty>${o.beauty}</Beauty>
      <ShootingAccuracyTurret>${S('sharp') ? 0.985 : S('wild') ? 0.93 : 0.96}</ShootingAccuracyTurret>
    </statBases>
    <tickerType>Normal</tickerType>
    <comps>
${comps.join('\n')}
    </comps>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <fillPercent>${S('cover') ? 0.7 : o.cells > 1 ? 0.5 : 0.4}</fillPercent>
    <hasTooltip>true</hasTooltip>${o.runs.manned ? `\n    <hasInteractionCell>true</hasInteractionCell>\n    <interactionCellOffset>(0,0,-1)</interactionCellOffset>` : ''}
    <costList>
${WRK.rows(o.cost, '      ')}
    </costList>
    <terrainAffordanceNeeded>${o.cells > 1 ? 'Heavy' : 'Light'}</terrainAffordanceNeeded>
    <designationCategory>Security</designationCategory>
    <constructionSkillPrerequisite>${o.g.lv > 0.6 ? 6 : 5}</constructionSkillPrerequisite>
    <researchPrerequisites>
${WRK.li(o.research, '      ')}
    </researchPrerequisites>
    <building>
      <combatPower>${o.combat}</combatPower>
      <ai_combatDangerous>true</ai_combatDangerous>
      <turretGunDef>${gun}</turretGunDef>
      <turretBurstCooldownTime>${o.cool}</turretBurstCooldownTime>
      <turretTopDrawSize>${d.top}</turretTopDrawSize>
    </building>
    <placeWorkers>
      <li>PlaceWorker_TurretTop</li>
      <li>PlaceWorker_ShowTurretRadius</li>${o.runs.manned ? '\n      <li>PlaceWorker_PreventInteractionSpotOverlap</li>' : ''}
    </placeWorkers>${ext}
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), o = TUR.num(res, st.opt), dn = WRK.names(P)(Builder.camel(res.name.en)), base = `Things/${P}/Turrets/${dn.slice(P.length + 1)}`;
    await SPR.save(KIT.get('turret'), res.art, {}, base, { seed: st.seed, theme: st.theme, strange: st.strange });
    const w = await TUR.weapon(P, dn, res.name, o.r, o, res.art, res.role.seed, st.theme, base + '_Top');
    return WRK.write('Turrets', [TUR.xml(dn, w.gun, res, o, base, TUR.draw(res.art, o.cells)), ...w.defs], Object.assign({ [dn + '.label']: res.name.es, [dn + '.description']: res.text.es }, w.es), dn);
  },
};
MAKER.recipes.push(TUR.recipe());
