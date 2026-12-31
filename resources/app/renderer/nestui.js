// LIVING NESTS (runtime: brain/data/studioevents/Nests.cs). The card "🪺 Living nest" of any building:
//  who lives in it, how often it must be looked after, what it gives, if it makes more nests, into which bigger nest it grows, what it does to the ground,
//  each of those steps may wait for conditions (NEST.when), its creatures may get a bond (a hediff: whoever has it looks after the nest and protects it),
//  and its moments start rules (when it is destroyed: explode...). Also: which ground it likes (shallow water, mud, rock, sand...; in a cave, in the open), and if it is found in nature or appears later.
// NEST.KINDS are whole nests: the same data fills the card (NEST.ops) and writes the templates (NEST.xml).
'use strict';

const NEST = {
  tx: (a) => Builder.tx(a),
  GROUND: { ShallowWater: ['shallow water', 'agua poco profunda'], DeepWater: ['deep water', 'agua profunda'], Mud: ['mud, marsh', 'barro, pantano'], Rock: ['rock floor', 'suelo de roca'], Sand: ['sand', 'arena'], Gravel: ['gravel', 'grava'], Soil: ['soil', 'tierra'], RichSoil: ['rich soil', 'tierra fértil'], Ice: ['ice', 'hielo'], Floor: ['floors made by people', 'suelos hechos por gente'] },
  ROOF: { Any: ['anywhere', 'en cualquier sitio'], Cave: ['in a cave (under the mountain)', 'en una cueva (bajo la montaña)'], OpenAir: ['in the open air', 'al aire libre'], ByRock: ['against a rock wall', 'pegado a una pared de roca'] },
  OWNER: { Insects: ['the insects (they attack people)', 'los insectos (atacan a la gente)'], Wild: ['nobody: wild animals', 'nadie: animales salvajes'], Enemy: ['an enemy people', 'un pueblo enemigo'], Entities: ['the entities (Anomaly)', 'las entidades (Anomaly)'], Mechanoids: ['the mechanoids', 'los mecanoides'], Player: ['you', 'tú'] },
  // the usual numbers of the C# (what an empty field means)
  D: { owner: 'Insects', start: 3, most: 6, hours: '10~20', burst: 0, defends: 20, chase: true, wakesAt: 0, careDays: 0, careWait: 1, careDamage: 10, healPerDay: 10, spreadDays: '0~0', spreadRadius: 10, mostOnMap: 15, growDays: '5~8', creepRadius: 3, creepHours: 3, onMap: '0~0', mapChance: 1, together: '1~1', laterDays: 0, farFromYou: 35 },
  SAYS: { saysGrown: ['A nest has grown: {0}.', 'Un nido ha crecido: {0}.'], saysSpread: ['A new nest: {0}.', 'Un nido nuevo: {0}.'], saysNew: ['{0}', '{0}'], saysNewText: ['A nest has appeared not far from here: {0}. The longer it is left alone, the more comes out of it.', 'Ha aparecido un nido no lejos de aquí: {0}. Cuanto más se le deje en paz, más saldrá de él.'], saysGrows: ['Grows in: {0}', 'Crece en: {0}'], saysCare: ['Look after {0}', 'Cuidar {0}'] },

  MOMENTS: ['NestWoke', 'NestBorn', 'NestDied', 'NestAllDead', 'NestNeedsCare', 'NestCared', 'NestGave', 'NestSpread', 'NestGrown'],
  // ready-made rules: [id, icon, words, when, more of the rule, actions: [class, fields]]
  RULES: [
    ['boom', '💥', ['it explodes when it is destroyed', 'explota al destruirse'], 'Destroyed', {}, [['Action_Explode', { damage: 'Bomb', explosionRadius: '4.9' }]]],
    ['alone', '💀', ['it explodes when its last creature dies', 'explota cuando muere su última criatura'], 'NestAllDead', {}, [['Action_Explode', { damage: 'Bomb', explosionRadius: '3.9' }]]],
    ['gas', '☣️', ['toxic gas when it is hurt', 'gas tóxico cuando la dañan'], 'Damaged', { cooldownTicks: '2500' }, [['Action_Gas', { gas: 'Toxic', amount: '80', radius: '3' }]]],
    ['call', '📣', ['more creatures come out when it is hurt', 'salen más criaturas cuando la dañan'], 'Damaged', { chance: '0.25', cooldownTicks: '1250' }, [['Action_Nest', { what: 'MakeCreature', count: '2' }]]],
    ['revenge', '😡', ['all of them attack when one dies', 'atacan todas cuando muere una'], 'NestDied', {}, [['Action_Nest', { what: 'Attack' }]]],
    ['tell', '✉️', ['a message when it needs care', 'un mensaje cuando necesita cuidados'], 'NestNeedsCare', {}, [['Action_Message', { text: ['{THING} needs to be looked after.', '{THING} necesita cuidados.'] }]]],
    ['full', '🌱', ['it spreads by itself when it is full (6 alive)', 'se extiende sola cuando está llena (6 vivas)'], 'EveryTicks', { interval: '60000', when: [['NestAliveFrom', '6']] }, [['Action_Nest', { what: 'Spread' }]]],
    ['night', '🌙', ['at night, one more creature every 3 hours', 'de noche, una criatura más cada 3 horas'], 'EveryTicks', { interval: '7500', when: [['Night', '']] }, [['Action_Nest', { what: 'MakeCreature' }]]],
  ],

  // ------------------------------------------------------------ whole nests: [field, value] with lists as li
  KINDS: [
    { id: 'insects', icon: '🪲', t: ['Insect nest: jelly, care, more nests', 'Nido de insectos: gelatina, cuidados, más nidos'], pic: 'hive',
      v: { owner: 'Insects', creatures: [{ kind: 'Megascarab', weight: 3 }, { kind: 'Spelopede', weight: 2 }, { kind: 'Megaspider', weight: 1 }], start: 3, most: 6, hours: '10~20', burst: 2, defends: 20, careDays: 1, careWait: 1, careDamage: 10, gives: [{ thing: 'InsectJelly', count: '15~20', hours: '10~12', most: 40 }, { thing: 'GlowPod', count: '1~1', hours: '12~24', most: 1 }], spreadDays: '4~7', spreadRadius: 12, mostOnMap: 15, filth: 'Filth_Slime', place: { ground: ['Rock', 'Gravel', 'Soil'], roof: 'Cave' }, onMap: '0~2', mapChance: 0.6, together: '1~2' } },
    { id: 'flesh', icon: '🫀', t: ['Living flesh: spreads over the ground, bursts', 'Carne viva: se extiende por el suelo, revienta'], pic: 'fleshmass',
      v: { owner: 'Entities', creatures: [{ dlc: 'Ludeon.RimWorld.Anomaly', kind: 'Fingerspike', weight: 4 }, { dlc: 'Ludeon.RimWorld.Anomaly', kind: 'Trispike', weight: 2 }, { dlc: 'Ludeon.RimWorld.Anomaly', kind: 'Toughspike', weight: 1 }], start: 2, most: 5, hours: '14~26', burst: 3, defends: 16, healPerDay: 40, gives: [{ thing: 'Meat_Cow', count: '10~20', hours: '16~24', most: 30 }], spreadDays: '6~10', spreadRadius: 9, mostOnMap: 8, filth: 'Filth_Blood', creep: ['Flesh', 'Ludeon.RimWorld.Anomaly'], creepRadius: 4, creepHours: 2, place: { ground: ['Soil', 'RichSoil', 'Rock', 'Gravel'] }, laterDays: 40 } },
    { id: 'eggs', icon: '🥚', t: ['Sleeping eggs: they wake up when somebody comes near', 'Huevos dormidos: despiertan cuando se acerca alguien'], pic: 'queeneggs',
      v: { owner: 'Insects', creatures: [{ kind: 'Megascarab', weight: 3 }, { kind: 'Spelopede', weight: 1 }], start: 4, most: 4, hours: '48~72', burst: 3, wakesAt: 6, defends: 25, place: { roof: 'ByRock' }, onMap: '1~3', together: '1~3' } },
    { id: 'snakes', icon: '🐍', t: ['Snake nest: in shallow water and mud', 'Nido de serpientes: en agua poco profunda y barro'], pic: 'reef',
      v: { owner: 'Wild', creatures: [{ kind: 'Cobra', weight: 1 }], start: 2, most: 4, hours: '20~36', burst: 1, defends: 8, gives: [{ thing: 'EggCobraFertilized', count: '1~2', hours: '30~50', most: 4 }], spreadDays: '10~16', spreadRadius: 14, mostOnMap: 6, place: { ground: ['ShallowWater', 'Mud'] }, onMap: '1~3', mapChance: 0.8 } },
    { id: 'mine', icon: '🍯', t: ['A nest of yours: tame insects, people look after it', 'Un nido tuyo: insectos mansos, tu gente lo cuida'], pic: 'beehive',
      v: { owner: 'Player', creatures: [{ kind: 'Megascarab', weight: 1 }], start: 1, most: 3, hours: '40~60', defends: 12, careDays: 2, careWait: 2, careDamage: 4, gives: [{ thing: 'InsectJelly', count: '8~12', hours: '20~26', most: 40 }], place: {} } },
  ],
  /** The flat ops that write a value (an object, a list or a word) at `path`. */
  flat(path, v) {
    if (Array.isArray(v)) return v.flatMap((x, i) => NEST.flat(`${path}/li[${i}]`, x));
    if (v && typeof v === 'object') return Object.entries(v).filter(([k]) => k !== 'dlc').flatMap(([k, x]) => NEST.flat(`${path}/${k}`, x)).concat(v.dlc ? [{ op: 'attr', path, name: 'MayRequire', value: v.dlc }] : []);
    return [{ op: 'set', path, value: String(v) }];
  },
  /** creep is [def, the DLC it needs]. */
  ops(kind, P) { const o = [], v = kind.v; for (const k in v) { if (k === 'creep') o.push({ op: 'set', path: P + k, value: v[k][0] }, { op: 'attr', path: P + k, name: 'MayRequire', value: v[k][1] }); else o.push(...NEST.flat(P + k, v[k])); } for (const k in NEST.SAYS) o.push({ op: 'set', path: P + k, value: PX.tx(...NEST.SAYS[k]) }); return o; },
  xml(v, tab) {
    const T = '  '.repeat(tab), row = (k, x) => {
      if (k === 'creep' && Array.isArray(x)) return `${T}<creep MayRequire="${x[1]}">${x[0]}</creep>`;
      if (Array.isArray(x)) return `${T}<${k}>\n${x.map(q => typeof q === 'object' ? `${T}  <li${q.dlc ? ` MayRequire="${q.dlc}"` : ''}>\n${NEST.xml(q, tab + 2)}\n${T}  </li>` : `${T}  <li>${q}</li>`).join('\n')}\n${T}</${k}>`;
      if (typeof x === 'object') return Object.keys(x).length ? `${T}<${k}>\n${NEST.xml(x, tab + 1)}\n${T}</${k}>` : null; return `${T}<${k}>${x}</${k}>`;
    };
    return Object.entries(v).filter(([k]) => k !== 'dlc').map(([k, x]) => row(k, x)).filter(Boolean).join('\n');
  },
  /** One building of a template. o = { n: what follows the name, label, size, hp, hill (left when destroyed), v (what changes), mine } */
  def(kind, o) {
    const v = Object.assign({}, kind.v, o.v); for (const k in v) if (v[k] === null) delete v[k]; for (const k in NEST.SAYS) v[k] = NEST.SAYS[k][0]; const s = o.size || 1;
    return `  <ThingDef ParentName="${o.mine ? 'BuildingBase' : 'BuildingNaturalBase'}">
    <defName>{P}_{N}${o.n || ''}</defName>
    <label>${o.label || '{L}'}</label>
    <description>{D}</description>
    <thingClass>Building</thingClass>
    <graphicData>
      <texPath>Things/Building/Nest/{N}/{N}${o.n || ''}_set</texPath>
      <graphicClass>Graphic_Random</graphicClass>
      <drawSize>${NEST.draw(s)}</drawSize>
    </graphicData>
    <size>(${s},${s})</size>
    <altitudeLayer>Building</altitudeLayer>
    <rotatable>false</rotatable>
    <fillPercent>0.5</fillPercent>
    <pathCost>42</pathCost>
    <passability>PassThroughOnly</passability>
    <blockWind>true</blockWind>
    <tickerType>Normal</tickerType>
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <Flammability>1</Flammability>${o.mine ? '\n      <WorkToBuild>1200</WorkToBuild>\n      <Beauty>-2</Beauty>' : ''}
    </statBases>${o.mine ? '\n    <designationCategory>Production</designationCategory>\n    <costList>\n      <WoodLog>30</WoodLog>\n      <InsectJelly>20</InsectJelly>\n    </costList>' : ''}${o.left ? `\n    <killedLeavings>\n      <${o.left[0]}>${o.left[1]}</${o.left[0]}>\n    </killedLeavings>` : ''}
    <comps>
      <li Class="{NS}.CompProperties_StudioNest">
${NEST.xml(v, 4)}
      </li>
    </comps>
  </ThingDef>`;
  },
  draw: (s) => ['1.6', '2.8', '4', '5.2', '6.4'][Math.max(1, Math.min(5, s)) - 1],
  /** The pictures of a template: the same drawing young, grown and great. */
  async pictures(kind, N, list) { for (const [n, grown] of list) await NEST.picture(SLIB.of(KIT.get('nest')).find(x => x.id === kind.pic), `Things/Building/Nest/${N}/${N}${n}`, grown); },
  async picture(x, base, grown) { const st = SLIB.state(x); st.res.grown = { k: grown, p: {} }; return SPR.save(KIT.get('nest'), st.res, st.opt, base, st); },

  // ------------------------------------------------------------ the card
  get() { return PX.comp(PX.el(), 'CompProperties_StudioNest'); },
  async add() {
    const ns = await StudioEventsUI.namespace(), g = (p) => { const x = Builder.view.find(Builder.desc.root, p); return x ? (x.present ? x.value : x.inherited) || '' : ''; }, tick = g('tickerType'), ops = tick && tick !== 'Never' ? [] : [{ op: 'set', path: 'tickerType', value: 'Normal' }];
    ops.push({ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioNest' }, ...NEST.ops(NEST.KINDS[0], 'comps/li[last]/')); SIMPLE.expand('card:nest'); await Builder.edit(ops); return StudioEventsUI.build();
  },
  // two boxes for "from ~ to"
  range(val, usual, key, set, w = '52px') {
    const s = el('span', 'nsrange'), [a, b] = String(val || usual).split('~'), hi = b ?? a, put = (x, y) => { let p = parseFloat(x) || 0, q = parseFloat(y) || 0; set(`${p}~${q}`); };
    s.append(PX.num(a, '', key + '#from', (v) => put(v, Math.max(parseFloat(v) || 0, parseFloat(hi) || 0)), w), ' – ', PX.num(hi, '', key + '#to', (v) => put(Math.min(parseFloat(a) || 0, parseFloat(v) || 0), v), w)); return s;
  },
  card(card) {
    const c = NEST.get(); if (!c) return; const { x, P } = c, tx = PX.tx, D = NEST.D, V = (k) => AR.val(x, k), S1 = (k) => (v) => PX.set(P + k, v), num = (k, w = '58px') => PX.num(V(k), D[k], 'ns#' + k, S1(k), w), rng = (k) => NEST.range(V(k), D[k], 'ns#' + k, S1(k)), F = (k) => parseFloat(V(k) ?? D[k]) || 0, top = (k) => parseFloat(String(V(k) || D[k]).split('~').pop()) || 0;
    const def = (type, path, val, key) => { const d = StudioEventsUI.defInput(type, val || '', (v) => PX.set(P + path, v)); d.dataset.key = key; return d; }, sec = (id, icon, words) => { const b = el('div', 'nssec'); b.dataset.sec = id; b.appendChild(el('b', '', icon + ' ' + tx(...words))); card.appendChild(b); return b; };
    const line = (b, ...w) => { const r = el('div', 'tcrow'); for (const q of w) if (q) r.append(typeof q === 'string' ? el('span', 'small', q) : q); b.appendChild(r); return r; }, del = (path, key) => { const b = el('button', 'mini fdel', '×'); b.dataset.key = key; b.onclick = () => Builder.edit([{ op: 'remove', path }]); return b; };
    card.appendChild(el('div', 'small dim', tx('A building that lives: creatures come out of it, look after it, and it gives things, makes more nests and grows. Everything can be changed, or left empty.', 'Un edificio que vive: salen criaturas de él, lo cuidan, y da cosas, crea más nidos y crece. Todo se puede cambiar, o dejar vacío.')));
    const ideas = el('div', 'tcideas'); for (const k of NEST.KINDS) { const b = el('button', 'mini', k.icon + ' ' + NEST.tx(k.t)); b.dataset.key = 'ns#kind#' + k.id; b.title = tx('fill the card with this one', 'rellenar la tarjeta con este'); b.onclick = () => NEST.become(k); ideas.appendChild(b); } card.appendChild(ideas);
    NEST.chain(card, x);

    // ---- who lives in it
    const who = sec('who', '🐛', ['Who lives in it', 'Quién vive en él']), owner = V('owner') || D.owner; line(who, tx('It belongs to', 'Es de'), PX.sel(Object.entries(NEST.OWNER).map(([k, t]) => [k, NEST.tx(t)]), owner, 'ns#owner', S1('owner')));
    const cs = AR.kids(AR.child(x, 'creatures')); cs.forEach((li, i) => { const Q = `creatures/li[${i}]/`; line(who, def('PawnKindDef', Q + 'kind', AR.val(li, 'kind'), `ns#who#${i}`), tx('how often', 'frecuencia'), PX.num(AR.val(li, 'weight'), '1', `ns#who#${i}#weight`, (v) => PX.set(P + Q + 'weight', v), '50px'), del(P + `creatures/li[${i}]`, `ns#who#${i}#del`)); });
    const when = (b, node, path, key, words) => { const l = AR.kids(AR.child(node, path.split('/').pop())), d = el('div', 'nswhen small'); d.append(el('span', '', l.length ? words : tx('only if…', 'solo si…'))); TINT.conds(d, AR.child(node, path.split('/').pop()), P + path, key, 'building'); b.appendChild(d); };
    const plus = el('button', 'mini', tx('＋ creature', '＋ criatura')); plus.dataset.key = 'ns#who#add'; plus.onclick = () => Builder.edit([{ op: 'addItem', path: P + 'creatures' }, { op: 'set', path: P + 'creatures/li[last]/kind', value: 'Megascarab' }]); line(who, plus, tx('any animal, insect, robot or person, of the game or of your mod', 'cualquier animal, insecto, robot o persona, del juego o de tu mod'));
    if (cs.length) {
      line(who, tx('At first', 'Al principio'), num('start'), tx('then one more every', 'luego una más cada'), rng('hours'), tx('hours, up to', 'horas, hasta'), num('most'), tx('alive', 'vivas')); when(who, x, 'creatureWhen', 'ns#creatureWhen', tx('one more only if:', 'una más solo si:'));
      line(who, tx('They attack what comes nearer than', 'Atacan a lo que se acerca a menos de'), num('defends'), tx('cells', 'casillas'), (() => { const l = el('label', 'small'); l.append(PX.check(V('chase') !== 'false', 'ns#chase', (v) => PX.set(P + 'chase', v ? '' : 'false')), ' ' + tx('and chase whoever hurts the nest', 'y persiguen a quien daña el nido')); return l; })());
      line(who, tx('When it is destroyed,', 'Al destruirlo salen'), num('burst'), tx('more come out', 'más'));
    }
    // the bond
    const bond = V('bond'); line(who, '🔗 ' + tx('Each of them gets this hediff', 'Cada una recibe este hediff'), def('HediffDef', 'bond', bond, 'ns#bond'), bond ? (() => { const a = el('a', 'small', tx('open it', 'abrirlo')); a.href = '#'; a.dataset.key = 'ns#bond#open'; a.onclick = (e) => { e.preventDefault(); Builder.select(bond); }; return a; })() : null);
    if (!bond) { const b = el('button', 'mini', '🔗 ' + tx('Make its bond', 'Crear su vínculo')); b.dataset.key = 'ns#bond#make'; b.onclick = async () => { b.disabled = true; await NEST.makeBond(); }; line(who, b, tx('a hediff that makes whoever has it look after the nest and protect it. You can give it to others too: people, animals…', 'un hediff que hace que quien lo tiene cuide el nido y lo proteja. También se lo puedes dar a otros: personas, animales…')); }
    else who.appendChild(el('div', 'small dim', tx('Whoever has it looks after the nest and protects it. If it is taken away, they are free. Any power, weapon, drug or rule can give it to somebody else.', 'Quien lo tiene cuida el nido y lo protege. Si se le quita, queda libre. Cualquier poder, arma, droga o regla puede dárselo a otro.')));
    line(who, tx('It sleeps until a person comes nearer than', 'Duerme hasta que una persona se acerca a menos de'), num('wakesAt'), tx('cells (0 = always awake)', 'casillas (0 = siempre despierto)'));

    // ---- care
    const care = sec('care', '🩹', ['It must be looked after', 'Necesita cuidados']), cared = F('careDays') > 0; line(care, PX.check(cared, 'ns#care', (v) => PX.set(P + 'careDays', v ? '1' : '')), cared ? tx('every', 'cada') : tx('no: it lives by itself', 'no: vive solo'), cared ? num('careDays') : null, cared ? tx('days, by its own creatures', 'días, por sus propias criaturas') + (owner === 'Player' ? tx(' or by your people (right click)', ' o por tu gente (clic derecho)') : '') : null);
    if (cared) { line(care, tx('Without it, it holds on for', 'Sin ellos aguanta'), num('careWait'), tx('days, and then it loses', 'días, y luego pierde'), num('careDamage'), tx('health at a time (about', 'de salud cada vez (unos') + ` ${Math.round(F('careDamage') * 240)} ` + tx('a day) and neither spreads nor grows', 'al día) y ni se extiende ni crece')); if (!cs.length) care.appendChild(el('div', 'small bad', tx('It has no creatures: nobody will look after it.', 'No tiene criaturas: nadie lo cuidará.'))); }
    line(care, tx('It heals', 'Se cura'), num('healPerDay'), tx('health a day', 'de salud al día'));

    // ---- what it gives
    const give = sec('give', '🍯', ['What it gives', 'Lo que da']); AR.kids(AR.child(x, 'gives')).forEach((li, i) => { const Q = `gives/li[${i}]/`, W = (f) => (v) => PX.set(P + Q + f, v); line(give, def('ThingDef', Q + 'thing', AR.val(li, 'thing'), `ns#give#${i}`), NEST.range(AR.val(li, 'count'), '10~20', `ns#give#${i}#count`, W('count'), '46px'), tx('every', 'cada'), NEST.range(AR.val(li, 'hours'), '10~12', `ns#give#${i}#hours`, W('hours'), '46px'), tx('hours; it stops with', 'horas; para con'), PX.num(AR.val(li, 'most'), '40', `ns#give#${i}#most`, W('most'), '50px'), tx('around it', 'alrededor'), del(P + `gives/li[${i}]`, `ns#give#${i}#del`)); when(give, li, Q + 'when', `ns#give#${i}#when`, tx('but only if:', 'pero solo si:')); });
    const pg = el('button', 'mini', tx('＋ something it gives', '＋ algo que da')); pg.dataset.key = 'ns#give#add'; pg.onclick = () => Builder.edit([{ op: 'addItem', path: P + 'gives' }, { op: 'set', path: P + 'gives/li[last]/thing', value: 'InsectJelly' }]); line(give, pg);

    // ---- more nests, a bigger nest
    const more = sec('spread', '🌱', ['It makes other nests', 'Crea otros nidos']), spreads = top('spreadDays') > 0; line(more, PX.check(spreads, 'ns#spread', (v) => PX.set(P + 'spreadDays', v ? '4~7' : '')), spreads ? tx('one every', 'uno cada') : tx('no', 'no'), spreads ? rng('spreadDays') : null, spreads ? tx('days, at most', 'días, como mucho a') : null, spreads ? num('spreadRadius') : null, spreads ? tx('cells away', 'casillas') : null);
    if (spreads) line(more, tx('until there are', 'hasta que haya'), num('mostOnMap'), tx('on the map. The new one is', 'en el mapa. El nuevo es'), def('ThingDef', 'spreadsAs', V('spreadsAs'), 'ns#spreadsAs'), tx('(empty = the same)', '(vacío = el mismo)')), when(more, x, 'spreadWhen', 'ns#spreadWhen', tx('and only when:', 'y solo cuando:'));
    const grow = sec('grow', '⬆️', ['It grows into a bigger nest', 'Crece y se vuelve un nido mayor']), big = V('growsInto'); line(grow, tx('into', 'en'), def('ThingDef', 'growsInto', big, 'ns#growsInto'), big ? tx('after', 'tras') : null, big ? rng('growDays') : null, big ? tx('days, if it is looked after and there is room', 'días, si está cuidado y hay sitio') : null); if (big) when(grow, x, 'growWhen', 'ns#growWhen', tx('and only when:', 'y solo cuando:'));
    if (!big) { const b = el('button', 'primary', '⬆️ ' + tx('Make its bigger nest', 'Crear su nido mayor')); b.dataset.key = 'ns#bigger'; b.onclick = async () => { b.disabled = true; try { await NEST.bigger(); } catch (e) { grow.appendChild(el('div', 'small bad', String(e.message || e))); b.disabled = false; } }; line(grow, b, tx('a copy: one cell wider, stronger, with more creatures, and its picture grown', 'una copia: una casilla más ancha, más fuerte, con más criaturas y su imagen crecida')); }

    // ---- anything else: rules
    const ru = sec('rules', '⚡', ['When… do…', 'Cuando… haz…']), ri = el('div', 'tcideas'); for (const q of NEST.RULES) { const b = el('button', 'mini', q[1] + ' ' + NEST.tx(q[2])); b.dataset.key = 'ns#rule#' + q[0]; b.onclick = () => NEST.addRule(q[0]); ri.appendChild(b); } ru.append(el('div', 'small dim', tx('Anything can start anything: these are written on the card of rules of this building, where you can change them or make your own (born, dies, needs care, gives, spreads, grows, hurt, somebody near, every so many hours…).', 'Cualquier cosa puede causar cualquier cosa: estas se escriben en la tarjeta de reglas de este edificio, donde puedes cambiarlas o hacer las tuyas (nace, muere, necesita cuidados, da, se extiende, crece, la dañan, hay alguien cerca, cada tantas horas…).')), ri);

    // ---- the ground around
    const gr = sec('creep', '🟫', ['What it does to the ground', 'Lo que le hace al suelo']); line(gr, tx('dirt', 'suciedad'), def('ThingDef', 'filth', V('filth'), 'ns#filth'), tx('the ground becomes', 'el suelo se vuelve'), def('TerrainDef', 'creep', V('creep'), 'ns#creep')); if (V('filth') || V('creep')) line(gr, tx('up to', 'hasta'), num('creepRadius'), tx('cells, a little every', 'casillas, un poco cada'), num('creepHours'), tx('hours', 'horas'));

    // ---- where
    const pl = AR.child(x, 'place'), gl = AR.kids(AR.child(pl, 'ground')).map(q => q.textContent.trim()), tl = AR.kids(AR.child(pl, 'terrains')).map(q => q.textContent.trim()), bl = AR.kids(AR.child(pl, 'biomes')).map(q => q.textContent.trim()), where = sec('where', '📍', ['Where it lives', 'Dónde vive']);
    const list = (f, l) => Builder.edit([...(AR.child(pl, f) ? [{ op: 'remove', path: P + 'place/' + f }] : []), ...l.map((v, i) => ({ op: 'set', path: `${P}place/${f}/li[${i}]`, value: v }))]);
    const chips = el('div', 'nschips'); for (const k in NEST.GROUND) { const l = el('label', 'small'); l.append(PX.check(gl.includes(k), 'ns#ground#' + k, (v) => list('ground', v ? [...gl, k] : gl.filter(q => q !== k))), ' ' + NEST.tx(NEST.GROUND[k])); chips.appendChild(l); } where.append(chips); if (!gl.length && !tl.length) where.appendChild(el('div', 'small dim', tx('None ticked: any ground where one can stand.', 'Ninguno marcado: cualquier suelo donde se pueda estar.')));
    const names = (f, l, type, words) => { const w = [words]; l.forEach((v, i) => { const s = el('span', 'nstag', v + ' '); const q = el('button', 'mini fdel', '×'); q.dataset.key = `ns#${f}#${i}#del`; q.onclick = () => list(f, l.filter((_, j) => j !== i)); s.appendChild(q); w.push(s); }); const d = StudioEventsUI.defInput(type, '', (v) => { if (v && !l.includes(v)) list(f, [...l, v]); }); d.dataset.key = `ns#${f}#add`; w.push(d); line(where, ...w); };
    names('terrains', tl, 'TerrainDef', tx('or exactly on', 'o justo sobre')); line(where, tx('and', 'y'), PX.sel(Object.entries(NEST.ROOF).map(([k, t]) => [k, NEST.tx(t)]), AR.val(pl, 'roof') || 'Any', 'ns#roof', (v) => PX.set(P + 'place/roof', v === 'Any' ? '' : v))); names('biomes', bl, 'BiomeDef', tx('only in these biomes (none = all)', 'solo en estos biomas (ninguno = todos)'));

    // ---- in nature
    const nat = sec('nature', '🗺️', ['How one finds it', 'Cómo se encuentra']), found = top('onMap') > 0, later = F('laterDays') > 0; line(nat, PX.check(found, 'ns#found', (v) => PX.set(P + 'onMap', v ? '1~3' : '')), found ? tx('on new maps:', 'en mapas nuevos:') : tx('it is on new maps from the start', 'está en los mapas nuevos desde el principio'), found ? rng('onMap') : null, found ? tx('groups of', 'grupos de') : null, found ? rng('together') : null);
    if (found) line(nat, tx('on', 'en'), PX.num(String(Math.round(F('mapChance') * 100)), '100', 'ns#mapChance', (v) => PX.set(P + 'mapChance', v === '' ? '' : String(Math.max(0, Math.min(100, +v)) / 100)), '54px'), tx('% of the maps, not nearer to the start than', '% de los mapas, a no menos del inicio que'), num('farFromYou'), tx('cells', 'casillas'));
    line(nat, PX.check(later, 'ns#later', (v) => PX.set(P + 'laterDays', v ? '30' : '')), later ? tx('one appears near you about every', 'aparece uno cerca de ti más o menos cada') : tx('one appears later, with a letter', 'aparece uno más tarde, con una carta'), later ? num('laterDays') : null, later ? tx('days', 'días') : null);
    if (owner === 'Player') nat.appendChild(el('div', 'small dim', tx('Or your people build it: give it a tab of the build menu on the card "How it is built".', 'O lo construye tu gente: dale una pestaña del menú de construir en la tarjeta de construcción.')));

    // ---- what comes of these numbers
    const f = NEST.forecast({ cared, creatures: cs.length > 0, start: F('start'), most: F('most'), hours: V('hours') || D.hours, spread: spreads ? V('spreadDays') : null, top: F('mostOnMap') }), sum = sec('sum', '⏳', ['If nobody touches it', 'Si nadie lo toca']), t = el('div', 'nsdays'); t.dataset.key = 'ns#days';
    for (const q of f) { const d = el('div', 'nsday'); d.append(el('b', '', tx('day ', 'día ') + q.day), el('div', 'small', `${q.nests} ` + (q.nests === 1 ? tx('nest', 'nido') : tx('nests', 'nidos'))), el('div', 'small', `${q.creatures} ` + tx('creatures', 'criaturas'))); t.appendChild(d); } sum.appendChild(t);
    const last = f[f.length - 1]; if (last.creatures > 90) { const w = el('div', 'small bad', tx(`About ${last.creatures} creatures at the same time make the game slow. Fewer alive in each nest, or fewer nests on the map.`, `Unas ${last.creatures} criaturas a la vez ralentizan el juego. Menos vivas en cada nido, o menos nidos en el mapa.`)); w.dataset.key = 'ns#heavy'; sum.appendChild(w); }
    const art = el('button', '', '🧩 ' + tx('Draw it: nests, flesh, eggs, cocoons…', 'Dibujarlo: nidos, carne, huevos, capullos…')); art.dataset.key = 'ns#draw'; art.onclick = () => SPR.forCard('nest'); line(card, art);
  },
  /** One of the ready-made rules, on the card of rules of the building. */
  async addRule(id) {
    const [, , , on, more, acts] = NEST.RULES.find(q => q[0] === id), ns = await StudioEventsUI.namespace(), ev = PX.comp(PX.el(), 'CompProperties_Events'), B = ev ? ev.P.slice(0, -1) : 'comps/li[last]', R = B + '/rules/li[last]', ops = ev ? [] : [{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_Events' }];
    ops.push({ op: 'addItem', path: B + '/rules' }, { op: 'set', path: R + '/on', value: on }); for (const k in more) if (k !== 'when') ops.push({ op: 'set', path: `${R}/${k}`, value: more[k] });
    for (const [k, v] of more.when || []) { ops.push({ op: 'addItem', path: R + '/when', cls: ns + '.StudioThingWhen' }, { op: 'set', path: R + '/when/li[last]/kind', value: k }); if (v) ops.push({ op: 'set', path: R + '/when/li[last]/value', value: v }); }
    for (const [cls, f] of acts) { ops.push({ op: 'addItem', path: R + '/actions', cls: ns + '.' + cls }); for (const k in f) ops.push({ op: 'set', path: `${R}/actions/li[last]/${k}`, value: Array.isArray(f[k]) ? PX.tx(...f[k]) : f[k] }); }
    Builder.showEventsFor = Builder.node.defName; SIMPLE.expand('card:studioEvents'); await Builder.edit(ops); return StudioEventsUI.build();
  },
  /** The hediff of who belongs to this nest; its bigger sizes use the same one. */
  async makeBond() {
    const me = Builder.node.defName, l = (await NEST.line()).map(q => q.def), d = Builder.desc, dn = await Builder.create(window.BUILD_TEMPLATES.find(q => q.id === 'nestBond'), PX.tx('bond of the ' + (d.label || 'nest'), 'vínculo de ' + (d.label || 'nido')), '', (x) => x.replace('<nest />', `<nest>${l[0] || me}</nest>`));
    for (const q of l.length ? l : [me]) { await Builder.select(q); await PX.set(NEST.get().P + 'bond', dn); } await Builder.select(me); return dn;
  },
  /** How many nests and creatures there may be after some days (an idea, not a promise). */
  forecast(o) {
    const mid = (s) => { const [a, b] = String(s).split('~').map(Number); return Math.max(0.05, (a + (b ?? a)) / 2); }, out = [], every = o.spread ? mid(o.spread) : 0, h = mid(o.hours); let born = [0];
    for (let d = 0; d <= 30; d++) { if (every) { const n = born.length; for (let i = 0; i < n && born.length < o.top; i++) { const age = d - born[i]; if (age > 0 && Math.floor(age / every) > Math.floor((age - 1) / every)) born.push(d); } } if ([1, 5, 15, 30].includes(d)) out.push({ day: d, nests: born.length, creatures: o.creatures ? Math.round(born.reduce((s, b) => s + Math.min(o.most, o.start + (d - b) * 24 / h), 0)) : 0 }); }
    return out;
  },
  /** The card becomes one of the ready-made nests. The bigger nest it had stays. */
  async become(kind) {
    const c = NEST.get(), i = c.k, keep = ['growsInto', 'growDays', 'spreadsAs'].map(k => [k, AR.val(c.x, k)]).filter(q => q[1]), ops = AR.kids(c.x).map(q => q.tagName).filter((q, n, a) => a.indexOf(q) === n && !['growsInto', 'growDays', 'spreadsAs'].includes(q)).map(q => ({ op: 'remove', path: c.P + q }));
    return Builder.edit([...ops, ...NEST.ops(kind, `comps/li[${i}]/`)]);
  },

  // ------------------------------------------------------------ small, big, great
  /** Its sizes, from the smallest: [{ def, label }]. */
  async line() {
    const all = []; const files = new Map(); for (const n of (Overview.nodes || []).filter(q => /ThingDef$/.test(q.kind || '') && q.file)) { let doc = files.get(n.file); if (!doc) { try { doc = new DOMParser().parseFromString(await api.read(n.file), 'text/xml'); } catch (e) { continue; } files.set(n.file, doc); } const e = [...doc.documentElement.children].find(q => AR.val(q, 'defName') === n.defName); const c = e && PX.comp(e, 'CompProperties_StudioNest'); if (c) all.push({ def: n.defName, label: AR.val(e, 'label') || n.defName, to: AR.val(c.x, 'growsInto') }); }
    const me = Builder.node?.defName; let a = all.find(q => q.def === me); if (!a) return []; const out = [a]; for (let k = 0; k < 9; k++) { const b = all.find(q => q.to === out[0].def && !out.includes(q)); if (!b) break; out.unshift(b); } for (let k = 0; k < 9; k++) { const b = all.find(q => q.def === out[out.length - 1].to); if (!b || out.includes(b)) break; out.push(b); } return out;
  },
  chain(card, x) {
    const r = el('div', 'tcrow nschain'); r.dataset.key = 'ns#chain'; card.appendChild(r); const me = Builder.node?.defName;
    NEST.line().then(l => { if (l.length < 2 || !r.isConnected) return; r.append(el('span', 'small dim', PX.tx('it grows:', 'crece:'))); l.forEach((q, i) => { if (i) r.append(' → '); if (q.def === me) r.append(el('b', '', q.label)); else { const a = el('a', '', q.label); a.href = '#'; a.dataset.key = 'ns#go#' + q.def; a.onclick = (e) => { e.preventDefault(); Builder.select(q.def); }; r.append(a); } }); });
  },
  /** Makes the nest this one grows into: a copy, bigger. */
  bigger() { return Safety.step(PX.tx('the bigger nest', 'el nido mayor'), () => NEST.biggerNow()); },
  async biggerNow() {
    const n = Builder.node, me = n.defName, e = PX.el(), c = NEST.get(), saved = await SPR.saved(), names = new Set(Overview.nodes.map(q => q.defName)), step = /Grown\d*$/.test(me) ? 'Great' : 'Grown', root = me.replace(/(Grown|Great)\d*$/, ''); let to = root + step, k = 2; while (names.has(to)) to = root + step + k++;
    const text = await api.read(n.file), at = text.indexOf(`<defName>${me}</defName>`), from = text.lastIndexOf('<ThingDef', at), end = text.indexOf('</ThingDef>', at) + 11; if (at < 0 || from < 0 || end < 11) throw new Error(PX.tx('This building is not written in the usual way.', 'Este edificio no está escrito de la forma normal.'));
    const old = AR.val(e, 'label') || me, plain = old.replace(/^(big|great) | (grande|enorme)$/i, ''), label = step === 'Grown' ? PX.tx('big ' + plain, plain + ' grande') : PX.tx('great ' + plain, plain + ' enorme');
    const block = '  ' + text.slice(from, end).replace(`<defName>${me}</defName>`, `<defName>${to}</defName>`).replace(/<label>[^<]*<\/label>/, `<label>${Builder.xmlEsc(label)}</label>`).replace(/^<ThingDef([^>]*) Name="[^"]*"/, '<ThingDef$1');
    const V = (q) => AR.val(c.x, q), num = (q) => parseFloat(V(q) ?? NEST.D[q]) || 0, P = c.P, size = (AR.val(e, 'size') || '1').match(/\d+/g).map(Number), s = Math.min(5, Math.max(size[0], size[1] ?? size[0]) + 1), hp = AR.val(AR.child(e, 'statBases'), 'MaxHitPoints') || '130', first = (await NEST.line())[0]?.def || me;
    await Builder.addDefs(n.file.replace(/^.*[\\/]Defs[\\/]/, '').replace(/\.xml$/i, ''), [block]); await Builder.edit([{ op: 'set', path: P + 'growsInto', value: to }, ...(V('growDays') ? [] : [{ op: 'set', path: P + 'growDays', value: NEST.D.growDays }])]); await Builder.afterChange(to); await Builder.select(to);
    const ops = [{ op: 'set', path: 'size', value: `(${s},${s})` }, { op: 'set', path: 'graphicData/drawSize', value: NEST.draw(s) }, { op: 'set', path: 'statBases/MaxHitPoints', value: String(Math.round(parseFloat(hp) * 2)) }, { op: 'set', path: P + 'start', value: String(num('start') + 2) }, { op: 'set', path: P + 'most', value: String(Math.round(num('most') * 1.6)) }, { op: 'set', path: P + 'burst', value: String(num('burst') + 2) }];
    for (const f of ['growsInto', 'onMap', 'laterDays', 'mapChance', 'together']) if (V(f)) ops.push({ op: 'remove', path: P + f }); if (parseFloat(String(V('spreadDays') || '0~0').split('~').pop()) > 0 && !V('spreadsAs')) ops.push({ op: 'set', path: P + 'spreadsAs', value: first });
    AR.kids(AR.child(c.x, 'gives')).forEach((li, i) => { const q = AR.val(li, 'count'); if (q && !/^1(~1)?$/.test(q)) ops.push({ op: 'set', path: `${P}gives/li[${i}]/count`, value: q.split('~').map(z => Math.round(parseFloat(z) * 1.6)).join('~') }, { op: 'set', path: `${P}gives/li[${i}]/most`, value: String(Math.round((parseFloat(AR.val(li, 'most')) || 40) * 1.6)) }); });
    if (saved?.kit === 'nest') { const kit = KIT.get('nest'), st = SPR.stateOf(saved), now = st.res.grown?.k; st.res = MAKER.copy(st.res); st.res.grown = { k: now === 'young' ? 'grown' : 'great', p: {} }; const w = await SPR.save(kit, st.res, st.opt, `Things/Building/Nest/${to.replace(/^[^_]*_/, '')}/${to.replace(/^[^_]*_/, '')}`, st); ops.push({ op: 'set', path: 'graphicData/texPath', value: w.tex }, { op: 'set', path: 'graphicData/graphicClass', value: w.cls }); }
    await Builder.edit(ops); await StudioEventsUI.build(); Overview.thumbs.clear(); return to;
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
window.BUILD_SPECIALS.nestCard = { has: () => !!NEST.get(), add: () => NEST.add(), render: (card) => NEST.card(card) };
window.BUILD_CAPS.push({ id: 'nest', g: 'nest', special: 'nestCard', t: ['🪺 Living nest: creatures, care, jelly, more nests, growing, where it is found', '🪺 Nido vivo: criaturas, cuidados, gelatina, más nidos, crecer, dónde se encuentra'], kinds: ['building'] });
window.BUILD_GROUPS.splice(2, 0, { id: 'nest', t: ['Nests', 'Nidos'] });
SIMPLE.MAP.building?.adds?.push('nest');

{
  const K = (id) => NEST.KINDS.find(k => k.id === id), T = (id, icon, t, d, label, defs, pics, kind) => window.BUILD_TEMPLATES.push({ id, cat: 'buildings', icon, t, d, label, file: 'Nests', xml: defs, after: async (main, P, N) => { await NEST.pictures(kind, N, pics); } });
  const BOND = (nest) => `  <HediffDef>
    <defName>{P}_{N}${nest ? 'Bond' : ''}</defName>
    <label>${nest ? 'bond of the {L}' : '{L}'}</label>
    <description>${nest ? 'It feels the nest as its own: it looks after it, protects it and never goes far from it.' : '{D}'}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.75, 0.85, 0.45)</defaultLabelColor>
    <isBad>false</isBad>
    <initialSeverity>1</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <comps>
      <li Class="{NS}.HediffCompProperties_StudioNestBond">
        ${nest ? `<nest>${nest}</nest>` : '<nest />'}
        <maintains>true</maintains>
        <protects>true</protects>
        <stays>25</stays>
        <finds>60</finds>
        <endsWithNest>true</endsWithNest>
        <diesWithNest>false</diesWithNest>
      </li>
    </comps>
  </HediffDef>`;
  window.BUILD_TEMPLATES.push({ id: 'nestBond', cat: 'health', icon: '🔗', t: ['Bond with a nest (whoever has it looks after it and protects it)', 'Vínculo con un nido (quien lo tiene lo cuida y lo protege)'], d: ['It feels the nest as its own: it looks after it, protects it and never goes far from it.', 'Siente el nido como suyo: lo cuida, lo protege y nunca se aleja mucho de él.'], label: ['bond with the nest', 'vínculo con el nido'], file: 'Nests', xml: [BOND('').replace('        <nest />', '        <nest />')] });
  const i = K('insects'), three = [['', 'young'], ['Grown', 'grown'], ['Great', 'great']], later = { onMap: null, mapChance: null, together: null, laterDays: null, spreadsAs: '{P}_{N}' }, tied = { bond: '{P}_{N}Bond' };
  T('nestInsects', '🪲', ['Insect nest that grows (three sizes)', 'Nido de insectos que crece (tres tamaños)'], ['Its insects look after it and it gives jelly. It makes more nests around it and grows into a bigger one. Found in caves.', 'Sus insectos lo cuidan y da gelatina. Crea más nidos alrededor y crece hasta uno mayor. Se encuentra en cuevas.'], ['deep nest', 'nido profundo'], [
    NEST.def(i, { hp: 130, left: ['InsectJelly', 20], v: { ...tied, growsInto: '{P}_{N}Grown', growDays: '5~8' } }),
    NEST.def(i, { n: 'Grown', label: 'big {L}', size: 2, hp: 300, left: ['InsectJelly', 60], v: { ...later, ...tied, start: 5, most: 10, burst: 4, gives: [{ thing: 'InsectJelly', count: '25~35', hours: '10~12', most: 75 }, i.v.gives[1]], growsInto: '{P}_{N}Great', growDays: '8~12' } }),
    NEST.def(i, { n: 'Great', label: 'great {L}', size: 3, hp: 700, left: ['InsectJelly', 150], v: { ...later, ...tied, start: 7, most: 14, burst: 6, creatures: [{ kind: 'Megascarab', weight: 1 }, { kind: 'Spelopede', weight: 2 }, { kind: 'Megaspider', weight: 3 }], gives: [{ thing: 'InsectJelly', count: '45~60', hours: '10~12', most: 150 }, i.v.gives[1]], creepRadius: 5 } }), BOND('{P}_{N}'),
  ], three, i);
  const f = K('flesh'); T('nestFlesh', '🫀', ['Living flesh that spreads and grows', 'Carne viva que se extiende y crece'], ['A lump of flesh that covers the ground, makes more lumps, and grows. With Anomaly, flesh beasts come out of it.', 'Un bulto de carne que cubre el suelo, crea más bultos y crece. Con Anomaly, salen bestias de carne.'], ['flesh growth', 'brote de carne'], [
    NEST.def(f, { hp: 180, left: ['Meat_Cow', 30], v: { growsInto: '{P}_{N}Grown', growDays: '6~9' } }), NEST.def(f, { n: 'Grown', label: 'big {L}', size: 2, hp: 450, left: ['Meat_Cow', 90], v: { ...later, start: 4, most: 9, burst: 5, gives: [{ thing: 'Meat_Cow', count: '25~40', hours: '16~24', most: 75 }], creepRadius: 7 } }),
  ], [['', 'young'], ['Grown', 'great']], f);
  T('nestEggs', '🥚', ['Sleeping eggs (they hatch when somebody comes near)', 'Huevos dormidos (se abren cuando se acerca alguien)'], ['A pile of eggs against the rock. It does nothing until a person comes near.', 'Un montón de huevos junto a la roca. No hace nada hasta que se acerca una persona.'], ['strange eggs', 'huevos extraños'], [NEST.def(K('eggs'), { hp: 60, left: ['InsectJelly', 8] })], [['', 'grown']], K('eggs'));
  T('nestSnakes', '🐍', ['Nest in shallow water and mud (snakes)', 'Nido en agua poco profunda y barro (serpientes)'], ['Snakes live in it. It is found in the shallows and in the mud, and gives eggs.', 'Viven serpientes en él. Se encuentra en la orilla y en el barro, y da huevos.'], ['swamp nest', 'nido de pantano'], [NEST.def(K('snakes'), { hp: 90 })], [['', 'grown']], K('snakes'));
  T('nestMine', '🍯', ['A nest you build and keep (jelly)', 'Un nido que construyes y cuidas (gelatina)'], ['Your people build it. Tame insects are born in it and look after it; it gives jelly.', 'Lo construye tu gente. Nacen en él insectos mansos que lo cuidan; da gelatina.'], ['kept nest', 'nido cuidado'], [NEST.def(K('mine'), { hp: 150, mine: true, v: tied }), BOND('{P}_{N}')], [['', 'grown']], K('mine'));
  Object.assign(AutoTr.ES, { 'big {L}': '{L} grande', 'great {L}': '{L} enorme', 'bond of the {L}': 'vínculo de {L}' }); for (const k in NEST.SAYS) AutoTr.ES[NEST.SAYS[k][0]] = NEST.SAYS[k][1]; for (const t of window.BUILD_TEMPLATES) if (/^nest[A-Z]/.test(t.id)) AutoTr.ES[t.d[0]] = t.d[1];
}

// the words of the full moon (conditionsui.js loads before AutoTr)
Object.assign(AutoTr.ES, { "werewolf's curse": 'maldición del hombre lobo', 'When the moon is full, a beast comes out. It remembers nothing in the morning.': 'Cuando la luna está llena, sale una bestia. Por la mañana no recuerda nada.', 'The moon goes down.': 'La luna se pone.', 'The full moon rises.': 'Sale la luna llena.', '{PAWN} turns into a beast!': '¡{PAWN} se convierte en una bestia!', '{PAWN} is a person again.': '{PAWN} vuelve a ser una persona.', 'The moon is full. Something wakes up in those who carry the curse.': 'La luna está llena. Algo despierta en quienes llevan la maldición.' });
