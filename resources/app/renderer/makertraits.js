// THE MAKER OF TRAITS AND BACKSTORIES (plan 4, K12): by dozens. A trait = a good side, a bad side, a skill, one thing they do not do and
// sometimes something they love; a backstory = a story with its skills. Each one has its own dice and lock.
//   res = { t0..t23: trait, s0..s23: story }   trait = { good, bad, skill, cannot, love, name, text, rare }   story = { title, text, skills, cannot, slot }
'use strict';

const TRB = {
  MAX: 24, by: (l, id) => l.find(x => x.id === id),
  // names that hint at it (no gender, so that they fit anybody in Spanish)
  NAMES: {
    speed: 'quick feet = pies rápidos|always in a hurry = siempre con prisa|long legs = piernas largas', melee: 'heavy hands = manos pesadas|bone breaker = rompehuesos|iron fists = puños de hierro', dodge: 'hard to catch = difícil de atrapar|like an eel = como una anguila', aim: 'steady eye = ojo firme|bird\'s eye = ojo de pájaro', aimtime: 'quick trigger = gatillo rápido|shoots first = dispara primero',
    tough: 'thick skin = piel gruesa|made of roots = de raíces duras', heal: 'closes well = cicatriza bien|good blood = buena sangre', immune: 'never coughs = nunca tose|swamp childhood = infancia de pantano', work: 'cannot sit still = no sabe estarse quieto|early bird = madruga siempre', mine: 'mole hands = manos de topo|hears the stone = oye la piedra', plants: 'green thumb = mano verde|talks to seeds = habla con las semillas',
    tame: 'smells of hay = huele a heno|friend of beasts = amistad con las bestias', learn: 'open book = libro abierto|asks everything = lo pregunta todo', charm: 'warm voice = voz cálida|tells good stories = cuenta buenas historias', psy: 'thin mind = mente fina|hears whispers = oye susurros', cold: 'winter child = de cuna invernal|warm blood = sangre caliente', hot: 'desert born = de cuna desértica|likes the oven = le gusta el horno',
    carry: 'broad back = espalda ancha|mule = mula de carga', tox: 'drinks anything = bebe cualquier cosa|copper stomach = estómago de cobre', rest: 'sleeps like a stone = duerme como una piedra|light sleeper = de sueño ligero',
    slow: 'takes its time = sin prisa|heavy steps = pasos pesados', hungry: 'yawns a lot = bosteza mucho', soft: 'bruises easily = se llena de moratones', pain: 'low pain = poco aguante', mental: 'short fuse = mecha corta|on the edge = al borde', rude: 'sharp tongue = lengua afilada|bad manners = malos modales', ill: 'always a cold = siempre con catarro', clumsy: 'two left hands = dos manos izquierdas|drops things = se le caen las cosas',
  },
  // what ONE person does, when the plural of the race maker does not become a good singular by itself
  ONE: { rude: ['makes people uneasy', 'incomoda a la gente'], charm: ['is listened to', 'consigue que le escuchen'], slow: ['walks slowly', 'camina despacio'], soft: ['is easy to hurt', 'se hiere con facilidad'], psy: ['has a sharper mind', 'tiene la mente más despierta'], clumsy: ['works slowly', 'trabaja más lento'], hungry: ['gets tired sooner', 'se cansa antes'], mental: ['loses control sooner', 'pierde los nervios antes'], pain: ['gives in to pain sooner', 'cede antes al dolor'], ill: ['gets ill more easily', 'enferma con más facilidad'] },
  CANNOT: [
    { id: 'Violent', t: ['will not fight', 'no pelea'], v: 2.5, tags: ['calm', 'holy', 'life'], names: 'soft heart = corazón blando' }, { id: 'Social', t: ['does not talk to strangers', 'no habla con desconocidos'], v: 0.8, tags: ['dark', 'beast', 'mind'], names: 'few words = pocas palabras' }, { id: 'Caring', t: ['does not look after the sick', 'no cuida enfermos'], v: 1, tags: ['fierce', 'machine'], names: 'cold hands = manos frías' },
    { id: 'Intellectual', t: ['will not do research', 'no investiga'], v: 0.7, tags: ['strong', 'beast'], names: 'hates books = odia los libros' }, { id: 'ManualDumb', t: ['does not clean or haul', 'no limpia ni acarrea'], v: 1.2, tags: ['royal', 'smart'], names: 'fine hands = manos finas' }, { id: 'Cooking', t: ['does not cook', 'no cocina'], v: 0.5, tags: ['food', 'poison'], names: 'burns water = quema el agua' },
    { id: 'Animals', t: ['does not touch animals', 'no toca animales'], v: 0.5, tags: ['machine', 'small'], names: 'afraid of dogs = con miedo a los perros' }, { id: 'Firefighting', t: ['runs from fire', 'huye del fuego'], v: 0.8, tags: ['fire', 'scary'], names: 'once burned = con viejas quemaduras' }, { id: 'Artistic', t: ['makes no art', 'no hace arte'], v: 0.3, tags: ['machine', 'strong'], names: 'practical = de vida práctica' }, { id: 'PlantWork', t: ['does not work the land', 'no trabaja la tierra'], v: 0.8, tags: ['space', 'machine', 'royal'], names: 'city shoes = zapatos de ciudad' }, { id: 'Mining', t: ['does not go underground to dig', 'no baja a cavar'], v: 0.6, tags: ['dark', 'stone'], names: 'needs the sky = necesita ver el cielo' },
  ],
  // what cannot go together: nobody hits hard and refuses to fight
  CLASH: { Violent: ['melee', 'aim', 'aimtime', 'Shooting', 'Melee'], Social: ['charm', 'Social'], Caring: ['Medicine'], Intellectual: ['Intellectual'], Cooking: ['Cooking'], Animals: ['tame', 'Animals'], Artistic: ['Artistic'], PlantWork: ['plants', 'Plants'], Mining: ['mine', 'Mining'], ManualDumb: ['carry'], Firefighting: [] },
  clash: (id, l) => (TRB.CLASH[id] || []).some(x => l.includes(x)),
  SKILLS: { Shooting: ['Shooting', 'Disparar'], Melee: ['Melee', 'Cuerpo a cuerpo'], Construction: ['Construction', 'Construcción'], Mining: ['Mining', 'Minería'], Cooking: ['Cooking', 'Cocina'], Plants: ['Plants', 'Plantas'], Animals: ['Animals', 'Animales'], Crafting: ['Crafting', 'Artesanía'], Artistic: ['Artistic', 'Arte'], Medicine: ['Medicine', 'Medicina'], Social: ['Social', 'Social'], Intellectual: ['Intellectual', 'Intelecto'] },
  sk: (k) => TRB.SKILLS[k]?.[PXL()] || k,
  WHO: { all: ['Offworld', 'Outlander', 'Tribal', 'Pirate'], land: ['Offworld', 'Outlander'], tribe: ['Tribal'], pirate: ['Pirate'], mine: null },
  names: (s) => (s || '').split('|').filter(Boolean).map(x => { const [en, es] = x.split(' = '); return { en, es }; }),
  // "run faster" -> "runs faster"; "corren más" -> "corre más"
  one(e) {
    if (TRB.ONE[e.id]) return TRB.ONE[e.id]; const irr = { are: 'is', have: 'has', do: 'does', carry: 'carries' };
    const en = e.say[0].replace(/^(\w+)/, (w) => irr[w] || w + (/(s|sh|ch|x|o)$/.test(w) ? 'es' : 's')), p = e.say[1].split(' '), i = p.findIndex(w => !/^(no|se|le)$/.test(w)); p[i] = { son: 'es' }[p[i]] || p[i].replace(/n$/, ''); return [en, p.join(' ')];
  },
  value: (e, L) => e.met[L],
  // a name that came from a side it no longer has is changed for one that fits (a name typed by hand stays)
  hints: (t) => [t.good?.id, t.bad?.id, t.cannot].filter(Boolean).flatMap(x => TRB.names(TRB.NAMES[x] || TRB.by(TRB.CANNOT, x)?.names)),
  rename(t) { const own = [...Object.values(TRB.NAMES), ...TRB.CANNOT.map(x => x.names)].some(l => TRB.names(l).some(n => n.en === t.name.en && n.es === t.name.es)), l = TRB.hints(t); if (own && l.length && !l.some(n => n.en === t.name.en)) t.name = l[0]; },

  // ------------------------------------------------------------------------------------------------ rolling
  others(c, line) { const k = line[0], out = []; for (let i = 0; i < TRB.MAX; i++) if (k + i !== line && c.res[k + i]) out.push(c.res[k + i]); return out; },
  trait(c, line) {
    const D = RACEDATA, had = TRB.others(c, line), used = new Set(had.map(t => t.name.en)), pairs = new Set(had.map(t => `${t.good?.id}|${t.bad?.id}`)), fit = (tags, a = 0.35) => c.theme.size ? a + 3 * TAGS.fit(tags, c.theme) : 1, kind = c.opt.side, seen = (id, k) => had.filter(t => t[k]?.id === id).length;
    for (let tr = 0; tr < 30; tr++) {
      const t = { rare: c.pick([[1, 2], [0.5, 1.4], [0.2, 0.8]], x => x[1])[0] }, L = (bias) => c.pick([0, 1, 2], l => [3 - bias, 2, 0.4 + c.strange * 2 + bias][l]);
      if (kind !== 'bad') { const e = c.pick(D.EFFECTS, x => fit(x.tags) / (1 + 2 * seen(x.id, 'good'))); t.good = { id: e.id, L: L(0) }; }
      if (kind !== 'good') { const opp = { slow: 'speed', soft: 'tough', ill: 'immune', rude: 'charm', clumsy: 'work', hungry: 'rest' }, ans = new Set((TRB.by(D.EFFECTS, t.good?.id)?.tags || []).flatMap(k => TAGS.ANSWER[k] || [])), e = c.pick(D.PRICES.filter(x => opp[x.id] !== t.good?.id), x => (1 + (x.tags.some(k => ans.has(k)) ? 1.5 : 0)) / (1 + seen(x.id, 'bad'))); if (c.chance(kind === 'bad' ? 1 : 0.75)) t.bad = { id: e.id, L: Math.max(0, Math.min(2, (t.good?.L ?? 1) + c.pick([-1, 0, 0]))) }; }
      if (c.chance(0.4)) { const s = c.pick(Object.keys(D.SKILL)); t.skill = { id: s, n: c.pick([2, 3, 4]) * (kind === 'bad' && c.chance(0.6) ? -1 : 1) }; }
      if (c.chance(0.15 + c.strange * 0.25)) t.love = t.skill?.n > 0 ? t.skill.id : c.pick(Object.keys(D.SKILL));
      if (kind !== 'good' && (!t.bad || c.chance(0.18 + c.strange * 0.2))) t.cannot = c.pick(TRB.CANNOT, x => TRB.clash(x.id, [t.good?.id, t.skill?.id, t.love]) ? 0 : (1 / x.v) * fit(x.tags, 0.6)).id; if (pairs.has(`${t.good?.id}|${t.bad?.id}`)) continue;
      // the name comes from one of its sides, not always from the good one
      const from = c.pick([[t.good?.id, 3], [t.bad?.id, 1.5], [t.cannot, 1.5]].filter(x => x[0]), x => x[1])[0], l = TRB.names(TRB.NAMES[from] || TRB.by(TRB.CANNOT, from)?.names).filter(n => !used.has(n.en)); if (!l.length) continue; t.name = c.pick(l); t.text = TRB.tell(t); return t;
    }
    return had.length ? Object.assign(MAKER.copy(had[0]), { name: { en: `${had[0].name.en} ${line.slice(1)}`, es: `${had[0].name.es} ${line.slice(1)}` } }) : null;
  },
  /** The text says exactly what the numbers do. */
  tell(t) {
    const D = RACEDATA, g = t.good && TRB.one(TRB.by(D.EFFECTS, t.good.id)), b = t.bad && TRB.one(TRB.by(D.PRICES, t.bad.id)), k = t.cannot && TRB.by(TRB.CANNOT, t.cannot).t, out = [];
    for (const i of [0, 1]) { let s = '[PAWN_nameDef] ' + (g ? g[i] : ''); if (b) s += g ? (i ? ', pero ' : ', but ') + b[i] : b[i]; if (k) s += g || b ? (i ? ', y ' : ', and ') + k[i] : k[i]; s += '.'; if (t.skill) { const w = D.SKILL[t.skill.id][i]; s += t.skill.n > 0 ? (i ? ` Lleva años ${w}.` : ` There are years of ${w} behind it.`) : (i ? ` No tiene mano ${w}.` : ` But not much talent for ${w}.`); } if (t.love) s += i ? ` Lo pasa bien ${D.SKILL[t.love][1]}.` : ` [PAWN_pronoun] loves ${D.SKILL[t.love][0]}.`; out.push(s); }
    return { en: out[0], es: out[1] };
  },
  story(c, line) {
    const had = new Set(TRB.others(c, line).map(s => s.title[0])), slot = c.opt.age === 'both' ? (+line.slice(1) % 2 ? 'Childhood' : 'Adulthood') : c.opt.age, s = RACE.backstory(c, slot === 'Childhood' ? 'child' : 'adult', had), out = { title: s.title, text: s.text, skills: s.skills, slot };
    if (c.chance(0.25)) out.cannot = c.pick(TRB.CANNOT, x => TRB.clash(x.id, Object.keys(s.skills)) ? 0 : 1 / x.v).id; return out;
  },
  storyText(s) { if (!s.cannot) return s.text; const k = TRB.by(TRB.CANNOT, s.cannot).t; return { en: `${s.text.en} Since then [PAWN_pronoun] ${k[0]}.`, es: `${s.text.es} Desde entonces ${k[1]}.` }; },
  cost(t) { const D = RACEDATA, g = t.good ? TRB.value(TRB.by(D.EFFECTS, t.good.id), t.good.L) : 0, b = t.bad ? TRB.value(TRB.by(D.PRICES, t.bad.id), t.bad.L) : 0, k = t.cannot ? TRB.by(TRB.CANNOT, t.cannot).v : 0, s = t.skill ? t.skill.n * 0.35 : 0; return { good: g + Math.max(0, s) + (t.love ? 0.5 : 0), bad: b + k + Math.max(0, -s) }; },
  num: (e, L) => { const v = e.v[L]; return e.how === 'fac' ? '×' + v : (v > 0 ? '+' : '') + v; },

  // ------------------------------------------------------------------------------------------------ the window
  showTrait(t) {
    if (!t) return '—'; const D = RACEDATA, d = el('div'), i = PXL(), facts = []; d.append(el('b', '', t.name[i ? 'es' : 'en']), ' ', el('span', 'small dim', TRB.clean(t.text[i ? 'es' : 'en'])));
    if (t.good) facts.push('＋ ' + PXSTAT(TRB.by(D.EFFECTS, t.good.id), t.good.L)); if (t.bad) facts.push('－ ' + PXSTAT(TRB.by(D.PRICES, t.bad.id), t.bad.L)); if (t.skill) facts.push(`${TRB.sk(t.skill.id)} ${t.skill.n > 0 ? '+' : ''}${t.skill.n}`); if (t.cannot) facts.push('⛔ ' + TRB.by(TRB.CANNOT, t.cannot).t[i]); if (t.love) facts.push('🔥 ' + TRB.sk(t.love)); d.appendChild(el('div', 'small', facts.join('   '))); return d;
  },
  clean: (s) => s.replace(/\[PAWN_nameDef\]/g, 'Kim').replace(/\[PAWN_pronoun\]/g, PX.tx('Kim', 'esa persona')).replace(/\[PAWN_\w+\]/g, PX.tx('them', 'su')),
  editTrait(t, c, set, key) {
    const D = RACEDATA, b = el('div', 'cregrid'), tx = PX.tx, put = (k, v) => { const n = MAKER.copy(t); if (v === null || v === undefined) delete n[k]; else n[k] = v; if (!['name', 'text', 'rare'].includes(k)) { n.text = TRB.tell(n); TRB.rename(n); } set(n); }, row = (l, ...x) => { const r = el('label', 'small'); r.append(el('span', 'dim', l + ' '), ...x); b.appendChild(r); }, NO = ['', tx('nothing', 'nada')], cap = (s) => s[0].toUpperCase() + s.slice(1), lv = [[0, tx('a little', 'un poco')], [1, tx('quite', 'bastante')], [2, tx('a lot', 'mucho')]];
    const side = (k, list, label) => { row(label, PX.sel([NO, ...list.map(e => [e.id, cap(TRB.one(e)[PXL()])])], t[k]?.id || '', `${key}#${k}`, (id) => put(k, id ? { id, L: t[k]?.L ?? 1 } : null)), ...(t[k] ? [PX.sel(lv, String(t[k].L), `${key}#${k}L`, (L) => put(k, { id: t[k].id, L: +L }))] : [])); };
    side('good', D.EFFECTS, tx('Good side', 'Lado bueno')); side('bad', D.PRICES, tx('Bad side', 'Lado malo')); row(tx('Does not do', 'No hace'), PX.sel([NO, ...TRB.CANNOT.map(x => [x.id, cap(x.t[PXL()])])], t.cannot || '', key + '#cannot', (v) => put('cannot', v || null)));
    const sk = Object.keys(D.SKILL).map(k => [k, TRB.sk(k)]); row(tx('Skill', 'Habilidad'), PX.sel([NO, ...sk], t.skill?.id || '', key + '#skill', (v) => put('skill', v ? { id: v, n: t.skill?.n || 3 } : null)), ...(t.skill ? [AR.num(t.skill.n, '', key + '#skillN', (v) => put('skill', { id: t.skill.id, n: Math.round(+v) || 1 }), '52px')] : [])); row(tx('Loves', 'Le encanta'), PX.sel([NO, ...sk], t.love || '', key + '#love', (v) => put('love', v || null)));
    row(tx('How common (1 = like the game\'s)', 'Cómo de común (1 = como los del juego)'), AR.num(t.rare, '', key + '#rare', (v) => put('rare', +v || 1), '60px')); for (const k of ['en', 'es']) row(k === 'en' ? 'English' : 'Español', PX.txt(t.name[k], '', `${key}#name${k}`, (v) => v && put('name', Object.assign({}, t.name, { [k]: v })), '170px')); return b;
  },
  recipe() {
    const tx = PX.tx, lines = [], n = (st, k) => +st.opt[k] || 0;
    for (let i = 0; i < TRB.MAX; i++) lines.push({ id: 't' + i, t: [`Trait ${i + 1}`, `Rasgo ${i + 1}`], when: (s) => i < n(s, 'traits'), roll: (c) => TRB.trait(c, 't' + i), show: (v) => TRB.showTrait(v), edit: (v, c, set) => TRB.editTrait(v, c, set, 'mk#tr#t' + i) });
    for (let i = 0; i < TRB.MAX; i++) lines.push({ id: 's' + i, t: [`Story ${i + 1}`, `Historia ${i + 1}`], when: (s) => i < n(s, 'stories'), roll: (c) => TRB.story(c, 's' + i), show: (v) => { if (!v) return '—'; const d = el('div'); d.append(el('b', '', v.title[PXL()]), ' ', el('span', 'small dim', `(${v.slot === 'Childhood' ? tx('childhood', 'infancia') : tx('adult life', 'vida adulta')})`), el('div', 'small', TRB.clean(TRB.storyText(v)[PXL() ? 'es' : 'en'])), el('div', 'small dim', Object.entries(v.skills).map(([k, x]) => `${TRB.sk(k)} +${x}`).join(', ') + (v.cannot ? '   ⛔ ' + TRB.by(TRB.CANNOT, v.cannot).t[PXL()] : ''))); return d; },
      edit: (v, c, set) => { const b = el('div'), put = (k, x) => { const m = MAKER.copy(v); if (x === '') delete m[k]; else m[k] = x; set(m); }, key = 'mk#tr#s' + i, r = el('div', 'whrow'); for (const j of [0, 1]) r.append(el('span', 'small', j ? 'Español' : 'English'), PX.txt(v.title[j], '', `${key}#title${j}`, (x) => { if (!x) return; const l = v.title.slice(); l[j] = x; put('title', l); }, '170px')); r.append(PX.sel([['', tx('does everything', 'hace de todo')], ...TRB.CANNOT.map(x => [x.id, x.t[PXL()]])], v.cannot || '', key + '#cannot', (x) => put('cannot', x))); b.appendChild(r); for (const k of ['en', 'es']) { const a = el('textarea'); a.rows = 2; a.style.width = '100%'; a.value = v.text[k]; a.dataset.key = `${key}#text${k}`; a.onchange = () => put('text', Object.assign({}, v.text, { [k]: a.value })); b.appendChild(a); } return b; } });
    const many = (from) => ['0', '3', '6', '9', '12', '18', '24'].slice(from).map(x => [x, [x, x]]);
    return {
      id: 'traits', icon: '🎭', t: ['Traits and backstories, by dozens', 'Rasgos y trasfondos, por docenas'], d: ['People with character: a good side, a bad side, a skill and one thing they do not do. Each with its own dice.', 'Gente con carácter: un lado bueno, un lado malo, una habilidad y una cosa que no hacen. Cada uno con su dado.'],
      options: [
        { id: 'traits', t: ['Traits', 'Rasgos'], def: '6', values: many(0) }, { id: 'side', t: ['of', 'de'], def: 'both', values: [['both', ['both sides', 'dos caras']], ['good', ['only good', 'solo buenos']], ['bad', ['only bad', 'solo malos']]] }, { id: 'stories', t: ['Stories', 'Historias'], def: '3', values: many(0) },
        { id: 'age', t: ['of', 'de'], def: 'both', values: [['both', ['childhoods and adult lives', 'infancias y vidas adultas']], ['Childhood', ['childhoods', 'infancias']], ['Adulthood', ['adult lives', 'vidas adultas']]] }, { id: 'who', t: ['Who can have the stories', 'Quién puede tener las historias'], def: 'all', values: [['all', ['anybody', 'cualquiera']], ['land', ['newcomers and settlers', 'recién llegados y colonos']], ['tribe', ['tribes', 'tribus']], ['pirate', ['pirates', 'piratas']], ['mine', ['only people of this mod', 'solo gente de este mod']]] },
      ],
      lines, head: (res, st) => { const h = el('div', 'small dim'); h.dataset.key = 'mk#tr#head'; h.textContent = tx('Roll until you like some, lock them 🔒 and roll the rest.', 'Tira hasta que te gusten algunos, bloquéalos 🔒 y tira el resto.'); return h; }, title: (res, st) => tx('people with character', 'gente con carácter'),
      points: (res, st) => { let good = 0, bad = 0, k = 0; for (let i = 0; i < n(st, 'traits'); i++) if (res['t' + i]) { const c = TRB.cost(res['t' + i]); good += c.good; bad += c.bad; k++; } if (!k) return null; good = Math.round(good / k * 10) / 10; bad = Math.round(bad / k * 10) / 10; return { good, bad, cls: Math.abs(good - bad) > 2.5 && st.opt.side === 'both' ? 'bad' : '', text: tx('each trait, on average', 'cada rasgo, de media') }; },
      card: (res, st) => { const d = el('div'); for (let i = 0; i < Math.min(6, n(st, 'traits')); i++) if (res['t' + i]) d.appendChild(el('div', '', res['t' + i].name[PXL() ? 'es' : 'en'])); for (let i = 0; i < Math.min(4, n(st, 'stories')); i++) if (res['s' + i]) d.appendChild(el('div', 'small dim', res['s' + i].title[PXL()])); return d; },
      make: (res, st) => TRB.make(res, st),
    };
  },
  // ------------------------------------------------------------------------------------------------ writing them
  async make(res, st) {
    const q = Builder.xmlEsc, P = await Builder.prefix(), taken = new Set((Overview.nodes || []).map(n => n.defName)), free = (d) => { let x = d; for (let i = 2; taken.has(x); i++) x = d + Builder.nth(i); taken.add(x); return x; }, es = {}, T = [], B = [], D = RACEDATA; let first = null;
    for (let i = 0; i < +st.opt.traits; i++) {
      const t = res['t' + i]; if (!t) continue; const dn = free(`${P}_Trait${Builder.camel(t.name.en)}`), off = [], fac = []; first = first || dn; for (const [s, l] of [[t.good, D.EFFECTS], [t.bad, D.PRICES]]) if (s) { const e = TRB.by(l, s.id); (e.how === 'fac' ? fac : off).push(`          <${e.stat}>${e.v[s.L]}</${e.stat}>`); }
      T.push(`  <TraitDef>\n    <defName>${dn}</defName>\n    <commonality>${t.rare}</commonality>${t.cannot ? `\n    <disabledWorkTags>\n      <li>${t.cannot}</li>\n    </disabledWorkTags>` : ''}${t.love ? `\n    <forcedPassions>\n      <li>${t.love}</li>\n    </forcedPassions>` : ''}\n    <degreeDatas>\n      <li>\n        <label>${q(t.name.en)}</label>\n        <description>${q(t.text.en)}</description>${off.length ? `\n        <statOffsets>\n${off.join('\n')}\n        </statOffsets>` : ''}${fac.length ? `\n        <statFactors>\n${fac.join('\n')}\n        </statFactors>` : ''}${t.skill ? `\n        <skillGains>\n          <${t.skill.id}>${t.skill.n}</${t.skill.id}>\n        </skillGains>` : ''}\n      </li>\n    </degreeDatas>\n  </TraitDef>`);
      es[dn + '.degreeDatas.0.label'] = t.name.es; es[dn + '.degreeDatas.0.description'] = t.text.es;
    }
    const cats = TRB.WHO[st.opt.who] || [P], short = (x) => x.length > 14 ? x.split(' ')[0] : x;
    for (let i = 0; i < +st.opt.stories; i++) {
      const s = res['s' + i]; if (!s) continue; const dn = free(`${P}_${Builder.camel(s.title[0])}`), text = TRB.storyText(s); first = first || dn;
      B.push(`  <BackstoryDef>\n    <defName>${dn}</defName>\n    <title>${q(s.title[0])}</title>\n    <titleShort>${q(short(s.title[0]))}</titleShort>\n    <description>${q(text.en)}</description>\n    <slot>${s.slot}</slot>\n    <spawnCategories>\n${cats.map(c => `      <li>${c}</li>`).join('\n')}\n    </spawnCategories>\n    <skillGains>\n${Object.entries(s.skills).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}\n    </skillGains>${s.cannot ? `\n    <workDisables>\n      <li>${s.cannot}</li>\n    </workDisables>` : ''}${s.slot === 'Adulthood' ? '\n    <bodyTypeMale>Male</bodyTypeMale>\n    <bodyTypeFemale>Female</bodyTypeFemale>' : ''}\n  </BackstoryDef>`);
      es[dn + '.title'] = s.title[1]; es[dn + '.titleShort'] = short(s.title[1]); es[dn + '.description'] = text.es;
    }
    if (T.length) await Builder.addDefs('Traits', T); if (B.length) await Builder.addDefs('Backstories', B); await Builder.afterChange(first); await SENT.setSpanish(es); return first;
  },
};
// "+0.5 speed" in the words of the Studio
const PXSTAT = (e, L) => `${TRB.one(e)[PXL()]} (${TRB.num(e, L)})`;
MAKER.recipes.push(TRB.recipe());
