// THE RACE MAKER: a recipe of the Maker (maker.js). It invents a people - name and language, colours, looks, strong points
// that belong together, weak points that answer them, something special, new genes nobody has, how each person differs,
// backstories, where you meet them - and writes it as a xenotype (only genes) or on top of a Studio species.
// It picks from the gene book of the brain (every gene of the game and your mods, with its points and what it cannot be
// with) and has learned from the game's xenotypes which genes people put together.
'use strict';

const RACE = {
  BIO: 'ludeon.rimworld.biotech',
  book: null, by: new Map(), co: null, icons: new Map(),
  // ================================================================ reading the genes
  async prepare() {
    const b = await api.brain('geneBook');
    if (!b.genes.length) throw new Error(PX.tx('The game\'s genes could not be read (Biotech is needed for races).', 'No se han podido leer los genes del juego (hace falta Biotech para las razas).'));
    RACE.book = b; RACE.by = new Map();
    for (const g of b.genes) { g.tags = TAGS.ofGene(g); g.slot = RACE.slotOf(g); g.role = RACE.roleOf(g); g.fam = g.tpl || (g.excl || [])[0] || g.id; RACE.by.set(g.id, g); }
    RACE.learn(b.xenotypes);
  },
  slotOf(g) {
    const s = (g.id + ' ' + (g.excl || []).join(' ') + ' ' + (g.endo || '')).toLowerCase();
    if (g.skin || g.skinBase || g.cat === 'Cosmetic_Skin') return 'skin';
    if (g.hair || g.cat === 'Cosmetic_Hair') return 'hair';
    for (const [k, re] of [['ears', /\bears?|ears?_|_ear/], ['tail', /tail/], ['horns', /horn|antler|headbone|crest/], ['wings', /wing/], ['fur', /\bfur|furskin/], ['eyes', /eye/], ['nose', /nose|snout|muzzle/], ['jaw', /jaw|teeth|fang/], ['brow', /brow|facial|ridge|head_/], ['hands', /hand|finger/], ['beard', /beard/], ['hairstyle', /hair/], ['voice', /voice/], ['body', /body|bodytype/]]) if (re.test(s) && (g.looks || g.body || /^cosmetic/i.test(g.cat || '') || k === 'voice' || (g.endo && k !== 'eyes'))) return k;
    return g.looks || g.body ? 'extra' : null;
  },
  roleOf(g) {
    if (/_Human$|^Body_Standard|^Jaw_Baseline|^Inbred$|^XenogermReimplanter$/.test(g.id) || (g.noGen && !g.hair && !g.skinBase)) return 'skip';
    if (g.slot && Math.abs(g.met) <= 1 && !g.abil) return 'look';
    if (g.abil || g.arc > 0 || g.cat === 'Hemogen' || g.id === 'PsychicBonding' || g.id === 'Unstoppable') return 'special';
    if (/Temperature|Sleep|Reproduction|Drugs/.test(g.cat || '') || /digest|stomach|metabol|Aging|ageRate/i.test(g.id)) return 'life';
    return g.met < 0 ? 'strong' : g.met > 0 ? 'weak' : 'plain';
  },
  // B4: which genes people put together (all the xenotypes, or only the ones you like)
  learn(xenos) {
    const n = new Map(), pair = new Map(); let N = 0;
    for (const x of xenos) { if (x.genes.length < 3) continue; N++; const l = [...new Set(x.genes)]; for (const a of l) { n.set(a, (n.get(a) || 0) + 1); for (const b of l) if (a < b) pair.set(a + '|' + b, (pair.get(a + '|' + b) || 0) + 1); } }
    RACE.co = { n, pair, N };
  },
  // above 1: seen together more than by chance (gentle: few examples say little)
  together(a, b) { const c = RACE.co; if (!c?.N) return 1; const na = c.n.get(a) || 0, nb = c.n.get(b) || 0; if (!na || !nb) return 1; const p = c.pair.get(a < b ? a + '|' + b : b + '|' + a) || 0; return Math.min(3, (p + 1) / (na * nb / c.N + 1)); },
  fromGame: (g) => g.from?.source === 'game', mine: (g) => g.from?.source === 'project',
  allowed(g, st) { return RACE.fromGame(g) || RACE.mine(g) || !!st.opt.others; },
  clash(a, b) { if (a === b) return true; if (!a.excl || !b.excl || (a.rnd && b.rnd && a.slot === b.slot && a.slot === 'skin')) return false; return a.excl.some(x => b.excl.includes(x)); },
  g: (id) => RACE.by.get(id),
  genesOf(res) { const out = []; for (const k of ['skin', 'hair', 'look', 'strong', 'special', 'life', 'weak']) for (const id of res[k] || []) { const g = RACE.g(id); if (g && !out.includes(g)) { if (g.prereq && !out.some(o => o.id === g.prereq) && RACE.g(g.prereq)) out.push(RACE.g(g.prereq)); out.push(g); } } return out; },
  /** The weight of a gene for this roll: how usual it is, the theme, what it goes with, how strange things may get. */
  weight(g, c, have, more = {}) {
    if (!RACE.allowed(g, c.st) || g.role === 'skip' || have.some(h => RACE.clash(h, g) || (h.prereq === g.id))) return 0;
    if (g.prereq && !have.some(h => h.id === g.prereq) && have.some(h => RACE.g(g.prereq) && RACE.clash(h, RACE.g(g.prereq)))) return 0;
    const s = c.strange;
    let w = (0.3 + 0.7 * Math.min(1, g.w)) / Math.pow(more.fam?.get(g.fam) || 1, 0.7);
    if (g.arc > 0) w *= Math.max(0, s - 0.55) * 2; else if (g.arc < 0) w *= 0.3;
    if (Math.abs(g.met) >= 5) w *= Math.max(0.02, s);
    if (!RACE.fromGame(g)) w *= 0.35 + s;
    if (c.theme.size) w *= 0.08 + 6 * Math.pow(TAGS.fit(g.tags, c.theme), 1.4);
    let t = 1; for (const h of have) t *= RACE.together(g.id, h.id); w *= Math.pow(Math.min(20, t), 0.6 * (1 - s));
    if (more.tags) w *= 0.25 + 3 * Math.min(1, TAGS.fit(g.tags, more.tags));
    return Math.pow(Math.max(0, w), 1 - 0.5 * s);        // stranger = flatter odds
  },
  fams(list) { const m = new Map(); for (const g of list) m.set(g.fam, (m.get(g.fam) || 0) + 1); return m; },
  choose(c, role, n, have, more = {}) {
    const list = RACE.book.genes.filter(g => g.role === role && (!more.only || more.only(g))), out = [];
    const fam = RACE.fams(list);
    while (out.length < n) {
      const all = [...have, ...out];
      const tags = more.follow && out.length ? new Map(out.flatMap(g => g.tags).map(k => [k, 1])) : more.tags;
      const g = c.pick(list, x => RACE.weight(x, c, all, { fam, tags }) * (more.w ? more.w(x, all) : 1));
      if (!g || out.includes(g)) break;
      if (RACE.weight(g, c, all, { fam, tags }) <= 0) break;
      out.push(g);
    }
    return out;
  },
  cost: (genes) => genes.reduce((s, g) => s + g.met, 0),

  // ================================================================ the language and the name
  tongue(c) {
    const P = NameGen.PRESETS, th = c.theme, has = (k) => (th.get(k) || 0) >= 0.5;
    const near = [['norse', has('cold') || has('strong')], ['orcish', has('fierce') || has('scary') || has('stone')], ['elvish', has('plant') || has('mind') || has('holy') || has('bird')], ['latin', has('smart') || has('social')], ['nahuatl', has('reptile') || has('sun')], ['arabic', has('sun') || has('fire')], ['fantasy', has('dark') || has('blood') || has('insect') || has('poison')], ['russian', has('machine') || has('cold')], ['japanese', has('calm') || has('water')]];
    const base = c.pick(near, x => x[1] ? 4 : 0.7)[0];
    const m = MAKER.copy(P[base]);
    // its own language: some sounds go, the rest change weight, and it gets word endings of its own
    const thin = (l, keep) => { const k = l.filter(() => c.chance(keep)); return (k.length >= 3 ? k : l).map(x => ({ t: x.t, w: Math.max(0.5, Math.round(x.w * c.num(0.4, 1.9) * 10) / 10) })); };
    m.consonants = thin(m.consonants, 0.65); if (!m.useSyllables) m.vowels = thin(m.vowels, 0.85); else m.syllables = thin(m.syllables, 0.55);
    m.clusters = m.clusters.filter(x => c.chance(0.7));
    if (!m.useSyllables && c.chance(0.45)) { m.shapes = m.shapes.map(x => ({ s: x.s, w: Math.max(0.5, x.w * c.num(0.4, 1.8)) })); }
    const V = () => c.pick(m.vowels, x => x.w)?.t || 'a', C = () => c.pick(m.consonants.filter(x => x.t.length < 3), x => x.w)?.t || 'n';
    m.male = []; m.female = [{ t: V(), w: 3 }, { t: V() + C() + V(), w: 1 }];
    m.suffixes = Array.from({ length: 3 }, () => ({ t: V() + C(), w: 1 })); m.suffixChance = 0.35; m.affixOn = 'both'; m.prefixes = []; m.prefixChance = 0;
    m.titles = []; m.titleChance = 0; m.sepChance = c.strange > 0.4 && c.chance(0.4) ? 0.25 : 0; m.last = null; m.lengths = [{ n: 1, w: 1 }, { n: 2, w: 6 }, { n: 3, w: 3 }];
    m.maxConsonants = Math.max(2, m.maxConsonants); m.maxVowels = 2; m.name = base; m.capitalize = true;
    return m;
  },
  words(m, n, rnd, gender) { const out = new Set(); for (let i = 0; i < n * 12 && out.size < n; i++) { const w = NameGen.word(m, rnd, gender); if (w && w.length >= 3 && w.length <= 12) out.add(w); } return [...out]; },
  plural(name) { const n = name.toLowerCase(); return [/(s|x|z|ch|sh)$/.test(n) ? n + 'es' : n + 's', /[aeiouáéíóú]$/.test(n) ? n + 's' : /[xs]$/.test(n) ? n : n + 'es'].map(s => s.replace(/zes$/, (a) => a)); },

  // ================================================================ new genes
  inventOne(c, have, i) {
    const D = RACEDATA, th = c.theme.size ? c.theme : new Map(have.flatMap(g => g.tags || []).map(k => [k, 0.7]));
    const w = (x) => (0.15 + 4 * TAGS.fit(x.tags, th)) * (have.some(h => h.e === x.id) ? 0.05 : 1);
    const lv = () => Math.min(2, Math.floor(c.rnd() * (1.6 + c.strange * 1.6)));
    const e = c.pick(D.EFFECTS, w), when = c.chance(0.6) ? c.pick(D.WHENS, w) : null, L = Math.min(2, lv() + (when ? 1 : 0));
    const e2 = when && c.chance(0.35 + c.strange * 0.4) ? c.pick(D.EFFECTS.filter(x => x !== e && x.stat !== e.stat), w) : null;
    const price = c.chance(0.4 + c.strange * 0.3) ? c.pick(D.PRICES.filter(x => x.stat !== e.stat && x.stat !== e2?.stat), w) : null, PL = price ? lv() : 0;
    const good = Math.max(1, Math.round((e.met[L] + (e2 ? e2.met[Math.max(0, L - 1)] : 0)) * (when ? when.share : 1)));
    const met = -good + (price ? price.met[PL] : 0);
    const kw = c.pick(Object.keys(D.KINDWORD), k => 0.02 + (th.get(k) || 0)) || 'calm', front = when ? when.name : D.KINDWORD[kw];
    const f = /as$/.test(e.thing[1]) ? 'as' : /os$/.test(e.thing[1]) ? 'os' : '';
    const es1 = when?.id === 'alone' ? 'solitari' + (f || (/a$|z$|l$|e$/.test(e.thing[1]) && !/olor/.test(e.thing[1]) ? 'a' : 'o')) : front[1];
    const doIt = (i2) => e.say[i2] + (e2 ? (i2 ? ' y ' : ' and ') + e2.say[i2] : '') + (when ? ' ' + when.say[i2] : '') + (price ? (i2 ? ', pero ' : ', but ') + price.say[i2] : '');
    return { e: e.id, L, e2: e2?.id, when: when?.id, price: price?.id, PL, met, label: [`${front[0]} ${e.thing[0]}`, `${e.thing[1]} ${es1}`], say: [doIt(0), doIt(1)], tags: [...new Set([...e.tags.slice(0, 2), ...(when?.tags.slice(0, 2) || [kw])])] };
  },
  // the icon of the game's gene that changes the same stat
  iconFor(stat) { if (!RACE.icons.has(stat)) RACE.icons.set(stat, RACE.book.genes.find(g => RACE.fromGame(g) && g.icon && ((g.off && stat in g.off) || (g.fac && stat in g.fac)))?.icon || 'UI/Icons/Genes/Gene_Tough'); return RACE.icons.get(stat); },
  // the picture of a new gene, drawn by the sprite maker: what it does in the middle, when it does it in the corner
  GENEPIC: { speed: 'wing', melee: 'claw', dodge: 'spiral', aim: 'target', aimtime: 'eye', tough: 'shield', heal: 'heart', immune: 'plus', work: 'hand', mine: 'gear', plants: 'leaf', tame: 'paw', learn: 'brain', charm: 'person', cold: 'snow', hot: 'flame', psy: 'spiral', rest: 'clock', carry: 'bone', tox: 'potion' },
  WHENPIC: { night: 'moon', dark: 'moon', sun: 'sun', cold: 'snow', hot: 'flame', hurt: 'drop', rain: 'drop', water: 'drop', alone: 'person', pack: 'paw', fight: 'sword', mood: 'heart', indoors: 'shield' },
  async genePic(x, dn) {
    const set = (res, kit, pl, id) => { const k = id && kit.places.find(p => p.id === pl).kinds.find(q => q.id === id); if (k) res[pl] = { k: k.id, p: Object.fromEntries(Object.entries(k.p || {}).map(([n, v]) => [n, (v[0] + v[1]) / 2])) }; };
    const q = await SPR.quick('icon', { base: `UI/Genes/${dn}`, theme: (x.tags || []).slice(0, 2).join(', '), seed: MAKER.hash(dn), strange: 0.1, tweak: (res, kit) => { set(res, kit, 'sym', RACE.GENEPIC[x.e]); set(res, kit, 'small', x.when ? RACE.WHENPIC[x.when] || 'clock' : 'none'); set(res, kit, 'extra', 'none'); set(res, kit, 'around', 'none'); } });
    return q.tex;
  },
  newGeneXml(x, dn, text, icon) {
    const D = RACEDATA, e = D.EFFECTS.find(k => k.id === x.e), e2 = D.EFFECTS.find(k => k.id === x.e2), when = D.WHENS.find(k => k.id === x.when), pr = D.PRICES.find(k => k.id === x.price), q = Builder.xmlEsc;
    const block = (list, pad) => ['off', 'fac'].map(h => { const l = list.filter(k => k[0].how === h); return l.length ? `${pad}<stat${h === 'off' ? 'Offsets' : 'Factors'}>\n${l.map(([k, v]) => `${pad}  <${k.stat}>${v}</${k.stat}>`).join('\n')}\n${pad}</stat${h === 'off' ? 'Offsets' : 'Factors'}>\n` : ''; }).join('');
    const good = [[e, e.v[x.L]], ...(e2 ? [[e2, e2.v[Math.max(0, x.L - 1)]]] : [])], bad = pr ? [[pr, pr.v[x.PL]]] : [];
    const out = [`  <GeneDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>${dn}</defName>
    <label>${q(x.label[0])}</label>
    <description>${q(text.en)}</description>
    <iconPath>${icon || RACE.iconFor(e.stat)}</iconPath>
    <displayCategory>Miscellaneous</displayCategory>
${block(when ? bad : [...good, ...bad], '    ')}${when ? `    <customEffectDescriptions>
      <li>${q(x.say[0].split(', but ')[0])}</li>
    </customEffectDescriptions>
` : ''}    <biostatCpx>${1 + (e2 ? 1 : 0) + (pr ? 1 : 0)}</biostatCpx>
    <biostatMet>${x.met}</biostatMet>
  </GeneDef>`];
    if (when) out.push(`  <HediffDef MayRequire="Ludeon.RimWorld.Biotech">
    <defName>${dn}Active</defName>
    <label>${q(x.label[0])}</label>
    <description>${q(text.en)}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <defaultLabelColor>(0.75, 0.6, 1)</defaultLabelColor>
    <stages>
      <li>
${block(good, '        ')}      </li>
    </stages>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioWhen">
        <conditions>
          <li>
            <kind>${when.kind}</kind>${when.value !== undefined ? `\n            <value>${when.value}</value>` : ''}
          </li>
        </conditions>
        <who>
          <genes>
            <li>${dn}</li>
          </genes>
        </who>
        <lingerTicks>600</lingerTicks>${when.on ? `\n        <messageOn>${q(when.on[0])}</messageOn>` : ''}
      </li>
    </modExtensions>
  </HediffDef>`);
    return out;
  },

  // ================================================================ saying it
  say(g) {
    if (RACEDATA.SAY[g.id]) return RACEDATA.SAY[g.id];
    const m = /^Aptitude(Terrible|Poor|Strong|Remarkable)_(\w+)$/.exec(g.id);
    if (m) { const s = RACEDATA.SKILL[m[2]] || [m[2].toLowerCase(), m[2].toLowerCase()]; return { Terrible: ['are hopeless at ' + s[0], 'son un desastre ' + s[1]], Poor: ['are not good at ' + s[0], 'no son buenos ' + s[1]], Strong: ['are good at ' + s[0], 'son buenos ' + s[1]], Remarkable: ['are born for ' + s[0], 'han nacido para esto: ' + s[1].replace(/ando\b/, 'ar').replace(/iendo\b/, 'er')] }[m[1]]; }
    if (/^ChemicalDependency_/.test(g.id)) { const l = g.label.replace(/ dependency$/i, ''); return ['cannot live without ' + l, 'no pueden vivir sin ' + l]; }
    if (/^Addiction(Resistant|Immune)_/.test(g.id)) { const l = g.chem || g.label; return [`are hard to hook on ${l.toLowerCase()}`, `casi no se enganchan a ${l.toLowerCase()}`]; }
    return [`have ${g.label}`, `tienen ${g.label}`];
  },
  list(says, i) { const l = says.map(s => s[i]); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (i ? ' y ' : ' and ') + l[l.length - 1]; },
  describe(c) {
    const r = c.res, G = (k) => (r[k] || []).map(RACE.g).filter(Boolean);
    const good = [...G('special'), ...G('strong'), ...G('life').filter(g => g.met < 0)].slice(0, 4).map(RACE.say), bad = [...G('weak'), ...G('life').filter(g => g.met > 0)].slice(0, 3).map(RACE.say);
    for (const x of (r.newGenes || []).slice(0, 1)) good.push(x.say);
    const theme = c.theme.size ? c.theme : new Map([...G('strong'), ...G('special')].flatMap(g => g.tags).map(k => [k, 0.8]));
    const [en, es] = RACE.plural(r.name);
    return SENT.make('race', { rnd: c.rnd, theme, vars: { L: r.name.toLowerCase(), Ls: [en, es], GOOD: good.length ? [`They ${RACE.list(good, 0)}.`, RACE.up(RACE.list(good, 1)) + '.'] : '', BAD: bad.length ? [`But they ${RACE.list(bad, 0)}.`, `Pero ${RACE.list(bad, 1)}.`] : '' } });
  },
  up: (s) => s.charAt(0).toUpperCase() + s.slice(1),
  backstory(c, slot, had) {     // had: titles that are taken (they come again only when there are no others left)
    const theme = c.theme, word = SENT.pick(SENT.pool(slot === 'child' ? 'child' : 'job'), { theme }, c.rnd, had);
    const tx = SENT.make(slot === 'child' ? 'childhood' : 'adulthood', { rnd: c.rnd, theme, vars: { [slot === 'child' ? 'child' : 'job']: [word.en, word.es] } });
    const tags = word.tags.length ? word.tags : ['calm'], skills = {};
    const pool = [...new Set(tags.flatMap(k => RACEDATA.SKILL_OF[k] || []))];
    c.sample(pool.length ? pool : ['Social', 'Crafting'], 2).forEach((s, i) => { skills[s] = slot === 'child' ? 3 - i : 5 - 2 * i; });
    return { title: [word.en, word.es], text: tx, skills };
  },

  // ================================================================ the small picture (a person seen from the front)
  tex: new Map(),
  async img(path, exact) {
    if (!path) return null;
    if (!RACE.tex.has(path)) RACE.tex.set(path, (async () => { const r = await api.brain('gameTexture', { path: path + '_south', max: 128, exact: true }).catch(() => null) || (exact ? null : await api.brain('gameTexture', { path, max: 128, exact: true }).catch(() => null)); if (!r) return null; const i = new Image(); await new Promise(res => { i.onload = i.onerror = res; i.src = 'data:image/png;base64,' + r.png; }); return i.width ? i : null; })());
    return RACE.tex.get(path);
  },
  rgb(s) { const m = String(s || '').match(/[\d.]+/g); if (!m || m.length < 3) return null; const v = m.slice(0, 3).map(Number); return v.every(x => x <= 1) ? v.map(x => Math.round(x * 255)) : v.map(Math.round); },
  hex: (c) => c ? '#' + c.map(x => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('') : '#888',
  colorOf(id) { const g = RACE.g(id); return g ? RACE.rgb(g.skin || g.skinBase || g.hair) : null; },
  tint(img, col, n) { const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'); x.drawImage(img, 0, 0, n, n); if (col) { x.globalCompositeOperation = 'multiply'; x.fillStyle = RACE.hex(col); x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0, n, n); } return cv; },
  /** Draws a person of this people: `who` (0, 1, 2…) picks other colours and hair, like two people of the game. */
  async portrait(cv, res, who = 0) {
    const n = cv.width, x = cv.getContext('2d'), U = n / 1.75, cx = n / 2, cy = n * 0.62;
    const genes = RACE.genesOf(res), at = (l, i) => l?.length ? l[i % l.length] : null;
    const hair = RACE.colorOf(at(res.hair, who)) || [75, 55, 45], furry = genes.some(g => g.fur), skin = furry ? hair : RACE.colorOf(at(res.skin, who)) || [242, 210, 170];     // with fur the face takes the colour of the hair, like in the game
    const bodyG = genes.filter(g => g.body), bt = (at(bodyG, who)?.body || 'Standard').replace('Standard', 'Male');
    const draws = [];
    const add = (path, col, size, ox, oy, layer, flip, exact) => draws.push({ path, col, size, ox, oy, layer, flip, exact });
    add(`Things/Pawn/Humanlike/Bodies/Naked_${bt}`, skin, 1.5, 0, 0, 0);
    const fur = genes.find(g => g.fur)?.fur;
    if (fur) add((fur.find(f => f.body === bt) || fur[0])?.path, hair, 1.5, 0, 0, 5);
    const headG = genes.filter(g => g.heads?.length), hp = at(headG, who)?.heads;
    const HY = 0.34;
    add(hp ? hp[who % hp.length] : 'Things/Pawn/Humanlike/Heads/Male/Male_Average_Normal', skin, 1.5, 0, HY, 50);
    // one of each place: several ears, tails… in a people are given out one per person
    const bySlot = new Map(); for (const g of genes) if (g.nodes) { const k = g.rnd ? g.slot || g.id : g.id; if (!bySlot.has(k)) bySlot.set(k, []); bySlot.get(k).push(g); }
    for (const l of bySlot.values()) for (const nd of at(l, who).nodes) {
      const tex = nd.more?.length ? nd.more[who % nd.more.length] : nd.tex; if (!tex || (nd.facing && !nd.facing.includes('South'))) continue;
      const o = (String(nd.off || '').match(/-?[\d.]+/g) || [0, 0, 0]).map(Number), onHead = nd.on !== 'Body';
      const sz = (String(nd.size || '').match(/[\d.]+/g) || [])[0], dr = +(String(nd.draw || '').match(/[\d.]+/) || [1])[0];
      let ox = o[0] || 0, oy = (o[2] || 0) + (onHead ? HY : 0), size = (sz ? +sz : 1.5) * dr;
      if (nd.side) { ox = (nd.side === 'Left' ? 0.095 : -0.095) + (o[0] || 0); oy = HY + 0.18 + (o[2] || 0); size = 1.5 * dr; }
      add(tex, nd.color === 'Hair' ? hair : nd.color === 'Skin' ? skin : RACE.rgb(nd.rgb), size, ox, oy, nd.layer || (onHead ? 60 : 3), nd.side === 'Left');
    }
    const ht = genes.find(g => g.hairTags)?.hairTags || [], bald = ht.includes('Bald') || !!fur;
    if (!bald) add('Things/Pawn/Humanlike/Hairs/' + (ht.some(k => /Long/i.test(k)) ? ['Flowy', 'Long', 'Curly'] : ['Mop', 'Bob', 'Burgundy', 'Messy'])[who % 3], hair, 1.5, 0, HY, 62);
    draws.sort((a, b) => a.layer - b.layer);
    const imgs = await Promise.all(draws.map(d => RACE.img(d.path, d.exact)));
    x.clearRect(0, 0, n, n);
    draws.forEach((d, i) => { if (!imgs[i]) return; const s = d.size * U, t2 = RACE.tint(imgs[i], d.col, Math.max(8, Math.round(s))); x.save(); x.translate(cx + d.ox * U, cy - d.oy * U); if (d.flip) x.scale(-1, 1); x.drawImage(t2, -s / 2, -s / 2, s, s); x.restore(); });
    return draws.filter((d, i) => imgs[i]).length;
  },
  picture(res, n, who) { const cv = el('canvas', 'mkface'); cv.width = cv.height = n; RACE.portrait(cv, res, who); return cv; },
  // a gene as a chip: its icon, name, points; the tip says what it does and where it is from
  chip(id, onDel) {
    const g = RACE.g(id), c = el('span', 'bchip on mkgene'); c.dataset.gene = id;
    if (!g) { c.textContent = id + ' ?'; c.classList.add('bad'); if (onDel) c.appendChild(onDel); return c; }
    const col = RACE.rgb(g.skin || g.skinBase || g.hair);
    if (col) { const s = el('span', 'mksw'); s.style.background = RACE.hex(col); c.appendChild(s); }
    else if (g.icon) { const i = el('img', 'mkico'); api.brain('gameTexture', { path: g.icon, max: 32, exact: true }).then(r => { if (r) i.src = 'data:image/png;base64,' + r.png; }).catch(() => { }); c.appendChild(i); }
    c.append(col ? id.replace(/^(Skin|Hair)_/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() : g.label);
    if (g.met) c.appendChild(el('b', g.met > 0 ? 'mkbad' : 'mkgood', ` ${g.met > 0 ? '−' : '+'}${Math.abs(g.met)}`));
    if (!RACE.fromGame(g) && !RACE.mine(g)) c.appendChild(el('span', 'small dim', ' ' + (g.from?.mod || '')));
    c.title = (g.desc || '') + '\n' + g.tags.map(k => TAGS.icon(k) + ' ' + TAGS.name(k)).join('  ') + (g.from?.mod ? '\n' + g.from.mod : '');
    if (onDel) c.appendChild(onDel);
    return c;
  },
  showGenes(ids) { const b = el('span', 'mkchips'); if (!ids?.length) b.textContent = '—'; for (const id of ids || []) b.appendChild(RACE.chip(id)); return b; },
  // change a list of genes by hand: take one out, search for another
  editGenes(ids, filter, set) {
    const box = el('div'), cur = el('div', 'mkchips');
    (ids || []).forEach((id, i) => { const x = el('button', 'mini fdel', '×'); x.dataset.key = 'mk#gdel#' + id; x.onclick = () => set(ids.filter((_, j) => j !== i)); cur.appendChild(RACE.chip(id, x)); });
    const s = el('input'); s.type = 'text'; s.placeholder = PX.tx('search a gene (name, or a word like fire)', 'busca un gen (nombre, o una palabra como fuego)'); s.dataset.key = 'mk#gsearch'; s.style.width = '280px';
    const out = el('div', 'mkchips mkfound');
    const go = () => {
      out.innerHTML = ''; const q = s.value.trim().toLowerCase(), th = TAGS.theme(q);
      const have = RACE.genesOf(MAKER.s.res);
      const list = RACE.book.genes.filter(g => RACE.allowed(g, MAKER.s) && (!q || g.role !== 'skip') && !(ids || []).includes(g.id) && (q ? g.label.toLowerCase().includes(q) || g.id.toLowerCase().includes(q) || TAGS.fit(g.tags, th) >= 1 : filter(g))).slice(0, 60);
      for (const g of list) { const c = RACE.chip(g.id); c.classList.remove('on'); const cl = have.find(h => h !== g && RACE.clash(h, g)); if (cl) { c.classList.add('dim'); c.title = PX.tx('Cannot be with: ', 'No puede ir con: ') + cl.label + '\n' + c.title; } c.onclick = () => set([...(ids || []).filter(id => !RACE.g(id) || !RACE.clash(RACE.g(id), g) || (g.slot === 'skin' || g.slot === 'hair')), g.id]); out.appendChild(c); }
      if (!list.length) out.textContent = '—';
    };
    s.oninput = go; box.append(cur, s, out); go();
    return box;
  },
};

// ================================================================ the recipe
RACE.PLACES = { none: ['nowhere: you add them yourself', 'en ningún sitio: los pones tú'], friendly: ['a faction, usually friendly', 'una facción, normalmente amable'], rough: ['a faction that dislikes everybody', 'una facción que no quiere a nadie'], enemy: ['an enemy faction, always', 'una facción enemiga, siempre'] };
RACE.TECH = { Neolithic: ['tribal', 'tribal'], Industrial: ['industrial', 'industrial'], Spacer: ['spacer', 'espacial'] };
MAKER.add({
  id: 'race', icon: '🧬', t: ['Race maker', 'Creador de razas'], d: ['A people: genes, looks, names, stories, a faction.', 'Un pueblo: genes, aspecto, nombres, historias, una facción.'],
  prepare: RACE.prepare,
  options: [
    { id: 'kind', t: ['Result', 'Resultado'], def: 'xeno', values: [['xeno', ['a xenotype (only genes)', 'un xenotipo (solo genes)']], ['species', ['a species (own body and blood) + its xenotype', 'una especie (cuerpo y sangre propios) + su xenotipo']]] },
    { id: 'aim', t: ['Points', 'Puntos'], def: 'fair', values: [['fair', ['even', 'parejos']], ['strong', ['a strong people', 'un pueblo fuerte']], ['weak', ['a weak people', 'un pueblo débil']]], changed: (s) => { if (!s.lock.weak) MAKER.roll(MAKER.cur, s, 'weak'); } },
    { id: 'fresh', t: ['New genes', 'Genes nuevos'], def: '1', values: ['0', '1', '2', '3'].map(n => [n, [n, n]]), changed: (s) => { if (!s.lock.newGenes) MAKER.roll(MAKER.cur, s, 'newGenes'); } },
    { id: 'varied', t: ['every person a bit different', 'cada persona algo distinta'], def: true },
    { id: 'icons', t: ['draw a picture for each new gene', 'dibujar una imagen para cada gen nuevo'], def: true },
    { id: 'others', t: ['genes of my other mods too', 'también genes de mis otros mods'], def: false },
  ],
  title: (res) => RACE.up(res.name || '?'),
  lines: [
    { id: 'tongue', t: ['Language', 'Idioma'], roll: (c) => RACE.tongue(c), show: (m) => m ? RACE.words(m, 6, NameGen.rng(7)).join(', ') + '…' : '—',
      edit: (m, c, set) => { const b = el('div'); b.append(el('div', 'small dim', PX.tx('Write some names you like (at least 4): the language is learned from them.', 'Escribe algunos nombres que te gusten (al menos 4): el idioma se aprende de ellos.'))); const a = el('textarea'); a.dataset.key = 'mk#names'; a.style.height = '60px'; a.value = (m?.learnedFrom || []).join(', '); a.onchange = () => { const l = a.value.split(/[,\n]+/).map(s => s.trim()).filter(Boolean); if (l.length >= 4) { const n = NameGen.learn(l); n.last = null; set(n); } }; b.appendChild(a); return b; } },
    { id: 'name', t: ['Name', 'Nombre'], roll: (c) => (RACE.words(c.res.tongue, 1, c.rnd)[0] || 'Morvask').replace(/['\- ]/g, '').toLowerCase(), show: (v) => { const b = el('b', '', RACE.up(v || '')); return b; },
      edit: (v, c, set) => PX.txt(v, '', 'mk#name', (x) => x && set(x.toLowerCase()), '200px') },
    { id: 'skin', t: ['Skin', 'Piel'], roll: (c) => { const wild = c.chance(0.55 + c.strange * 0.4) || c.theme.size > 0; if (!wild) return c.sample(RACE.book.genes.filter(g => g.slot === 'skin' && g.skinBase && RACE.fromGame(g)), c.int(2, 3)).map(g => g.id);
      const list = RACE.book.genes.filter(g => g.slot === 'skin' && g.skin && RACE.allowed(g, c.st) && g.role !== 'skip'); const n = c.pick([1, 2, 3], x => [3, 2, 1][x - 1]);
      const first = c.pick(list, g => RACE.colorFit(g, c)); if (!first) return []; const c1 = RACE.rgb(first.skin);
      // the others are near the first one: a palette, not a rainbow
      const near = list.filter(g => g !== first).map(g => ({ g, d: RACE.rgb(g.skin).reduce((s, v, i) => s + Math.abs(v - c1[i]), 0) })).filter(x => x.d < 90 + 260 * c.strange).sort((a, b) => a.d - b.d);
      return [first, ...c.sample(near.slice(0, 5), n - 1).map(x => x.g)].map(g => g.id); }, show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.slot === 'skin', set) },
    { id: 'hair', t: ['Hair', 'Pelo'], roll: (c) => { const s = RACE.colorOf((c.res.skin || [])[0]) || [200, 170, 140], lum = (a) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11; const list = RACE.book.genes.filter(g => g.slot === 'hair' && g.hair && RACE.allowed(g, c.st) && (c.strange > 0.2 || c.theme.size || g.w > 0.1)); const first = c.pick(list, g => (0.2 + Math.min(1, Math.abs(lum(RACE.rgb(g.hair)) - lum(s)) / 90)) * RACE.colorFit(g, c)); if (!first) return []; const c1 = RACE.rgb(first.hair); const near = list.filter(g => g !== first).sort((a, b) => RACE.far(a.hair, c1) - RACE.far(b.hair, c1)).slice(0, 4); return [first, ...c.sample(near, c.int(1, 2))].map(g => g.id); }, show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.slot === 'hair', set) },
    { id: 'look', t: ['Looks', 'Aspecto'], roll: (c) => { const n = c.int(1, 3) + Math.round(c.strange * 4); const out = []; const list = RACE.book.genes.filter(g => g.role === 'look' && !['skin', 'hair', 'voice'].includes(g.slot)); const fam = new Map(); for (const g of list) fam.set(g.slot, (fam.get(g.slot) || 0) + 1);
      for (let i = 0; i < n; i++) { const g = c.pick(list, x => RACE.weight(x, c, out, {}) / Math.pow(fam.get(x.slot), 0.6) * (out.some(o => o.slot === x.slot) ? (x.rnd && c.strange > 0.5 ? 0.3 : 0) : 1)); if (!g || out.includes(g)) break; out.push(g); } if (c.chance(0.35)) { const v = c.pick(RACE.book.genes.filter(g => g.slot === 'voice' && g.role !== 'skip'), x => RACE.weight(x, c, out)); if (v) out.push(v); } return out.map(g => g.id); }, show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.role === 'look' && !['skin', 'hair'].includes(g.slot), set) },
    { id: 'strong', t: ['Good at', 'Buenos en'], roll: (c) => RACE.choose(c, 'strong', c.int(2, 3) + (c.strange > 0.7 ? c.int(0, 2) : 0), RACE.before(c, 'strong'), { follow: true }).map(g => g.id), show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.role === 'strong', set) },
    { id: 'special', t: ['Something special', 'Algo especial'], roll: (c) => { if (!c.chance(0.45 + c.strange * 0.6)) return []; const have = RACE.before(c, 'special'); const tags = c.theme.size ? null : new Map(have.flatMap(g => g.tags).map(k => [k, 0.6])); const got = RACE.choose(c, 'special', c.strange > 0.8 ? c.int(1, 3) : 1, have, { tags, only: (g) => g.met < 6 && g.id !== 'HemogenDrain' && g.id !== 'Hemogenic', w: (g) => g.cat === 'Hemogen' && !(c.theme.get('blood') >= 0.5) ? 0.15 : 1 });
      if (got.some(g => g.prereq === 'Hemogenic') && RACE.g('HemogenDrain') && !got.some(g => g.id === 'HemogenDrain')) got.push(RACE.g('HemogenDrain')); return got.map(g => g.id); }, show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.role === 'special', set) },
    { id: 'newGenes', t: ['New genes', 'Genes nuevos'], when: (s) => +s.opt.fresh > 0 || s.res.newGenes?.length, roll: (c) => { const out = []; for (let i = 0; i < +c.opt.fresh; i++) out.push(RACE.inventOne(c, [...RACE.before(c, 'newGenes'), ...out], i)); return out; },
      show: (v) => { const b = el('div'); if (!v?.length) b.textContent = '—'; for (const x of v || []) { const r = el('div', 'mknew'); r.append(el('b', '', '✦ ' + x.label[PXL()]), el('b', x.met > 0 ? 'mkbad' : 'mkgood', ` ${x.met > 0 ? '−' : x.met < 0 ? '+' : ''}${Math.abs(x.met)}`), el('span', 'small', '  ' + PX.tx('they ', '') + x.say[PXL()])); b.appendChild(r); } return b; },
      edit: (v, c, set) => RACE.editNew(v || [], c, set) },
    { id: 'life', t: ['How they live', 'Cómo viven'], roll: (c) => { const have = RACE.before(c, 'life'); const n = c.int(1, 2) + (c.strange > 0.6 ? 1 : 0); return RACE.choose(c, 'life', n, have, { only: (g) => !/^Addiction/.test(g.id) && (g.cat !== 'Drugs' || (c.theme.get('drug') || 0) > 0 || c.strange > 0.5), w: (g) => g.cat === 'Drugs' ? 0.2 : 1 }).map(g => g.id); }, show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.role === 'life', set) },
    { id: 'weak', t: ['Bad at', 'Malos en'], roll: (c) => RACE.weak(c), show: (v) => RACE.showGenes(v), edit: (v, c, set) => RACE.editGenes(v, g => g.role === 'weak', set) },
    { id: 'pool', t: ['One by one', 'Uno a uno'], when: (s) => s.opt.varied, roll: (c) => RACE.variety(c),
      show: (v) => { const b = el('div'); b.append(el('span', 'small dim', v ? PX.tx(`each person gets ${v.picks} of these, good and bad evened out:`, `cada persona recibe ${v.picks} de estos, lo bueno y lo malo compensado:`) : '—'), RACE.showGenes(v?.genes)); return b; },
      edit: (v, c, set) => { const b = el('div'); b.append(PX.line(el('span'), el('span', 'small', PX.tx('how many each person gets', 'cuántos recibe cada persona')), PX.num(v?.picks ?? 3, '3', 'mk#picks', (n) => set({ picks: Math.max(1, Math.min(8, Math.round(+n || 3))), genes: v?.genes || [] }), '60px')), RACE.editGenes(v?.genes || [], g => ['strong', 'weak', 'life'].includes(g.role) && Math.abs(g.met) <= 2, (l) => set({ picks: v?.picks || 3, genes: l }))); return b; } },
    { id: 'species', t: ['Body', 'Cuerpo'], when: (s) => s.opt.kind === 'species', roll: (c) => c.pick(SpeciesUI.LIST, s => 0.1 + 3 * TAGS.fit(TAGS.of(s.t[0], s.natureText), c.theme.size ? c.theme : new Map(RACE.before(c, 'species').flatMap(g => g.tags).map(k => [k, 0.5]))))?.id,
      show: (v) => { const s = SpeciesUI.LIST.find(x => x.id === v); return s ? `${s.icon} ${Builder.tx(s.t)}` : '—'; }, edit: (v, c, set) => PX.sel(SpeciesUI.LIST.map(s => [s.id, `${s.icon} ${Builder.tx(s.t)}`]), v, 'mk#species', set) },
    { id: 'people', t: ['Their stories', 'Sus historias'], roll: (c) => ({ child: RACE.stories(c, 'child', 4), adult: RACE.stories(c, 'adult', 5) }),
      show: (v) => { const b = el('div', 'small'); for (const k of ['child', 'adult']) b.appendChild(el('div', '', (k === 'child' ? '🧒 ' : '🧑 ') + (v?.[k] || []).map(x => x.title[PXL()]).join(', '))); b.title = [...(v?.child || []), ...(v?.adult || [])].map(x => x.title[PXL()] + ': ' + x.text[S.lang === 'es' ? 'es' : 'en']).join('\n\n'); return b; },
      edit: (v, c, set) => { const b = el('div', 'mkstories'); for (const k of ['child', 'adult']) (v?.[k] || []).forEach((x, i) => { const r = el('div', 'mkstory'); const lang = S.lang === 'es' ? 'es' : 'en'; r.append(el('b', '', x.title[PXL()]), el('div', 'small', x.text[lang])); const d = el('button', 'mini', '🎲'); d.dataset.key = `mk#story#${k}#${i}`; d.onclick = () => { const n = MAKER.copy(v); n[k][i] = RACE.backstory(Object.assign({}, c, { rnd: Math.random, pick: (l, w) => NameGen.pickW(l.map(q => ({ q, w: w ? w(q) : 1 })), Math.random)?.q, sample: (l, m) => l.slice().sort(() => Math.random() - 0.5).slice(0, m) }), k); set(n); }; const del = el('button', 'mini fdel', '×'); del.onclick = () => { const n = MAKER.copy(v); n[k].splice(i, 1); set(n); }; r.append(d, del); b.appendChild(r); }); return b; } },
    { id: 'where', t: ['Where you meet them', 'Dónde los encuentras'], roll: (c) => ({ faction: c.pick(['friendly', 'rough', 'enemy', 'none'], x => ({ friendly: 4, rough: 2 + 3 * (c.theme.get('fierce') || 0), enemy: 1 + 3 * (c.theme.get('scary') || 0), none: 1 })[x]), tech: c.pick(['Neolithic', 'Industrial', 'Spacer'], x => ({ Neolithic: 3 + 2 * (c.theme.get('beast') || 0), Industrial: 3, Spacer: 0.6 + 4 * (c.theme.get('space') || 0) + 3 * (c.theme.get('machine') || 0) })[x]), join: c.chance(0.6), start: c.chance(0.5) }),
      show: (v) => v ? [Builder.tx(RACE.PLACES[v.faction]) + (v.faction !== 'none' ? ` (${Builder.tx(RACE.TECH[v.tech])})` : ''), v.join ? PX.tx('one may ask to join you', 'alguno puede pedir unirse') : '', v.start ? PX.tx('a scenario to start as them', 'un escenario para empezar con ellos') : ''].filter(Boolean).join(' · ') : '—',
      edit: (v, c, set) => { const b = el('div', 'whrow'), up = (k, x) => set(Object.assign({}, v, { [k]: x })); b.append(PX.sel(Object.entries(RACE.PLACES).map(([k, x]) => [k, Builder.tx(x)]), v.faction, 'mk#faction', (x) => up('faction', x)), PX.sel(Object.entries(RACE.TECH).map(([k, x]) => [k, Builder.tx(x)]), v.tech, 'mk#tech', (x) => up('tech', x)));
        for (const [k, tx] of [['join', ['one may ask to join you', 'alguno puede pedir unirse']], ['start', ['a scenario to start as them', 'un escenario para empezar con ellos']]]) { const l = el('label', 'small'); l.append(PX.check(!!v[k], 'mk#' + k, (on) => up(k, on)), ' ' + Builder.tx(tx)); b.appendChild(l); } return b; } },
    { id: 'desc', t: ['Description', 'Descripción'], follow: true, roll: (c) => RACE.describe(c), show: (v) => { const d = el('div', 'small', v?.[S.lang === 'es' ? 'es' : 'en'] || ''); d.title = v?.[S.lang === 'es' ? 'en' : 'es'] || ''; return d; },
      edit: (v, c, set) => { const b = el('div'); for (const k of ['en', 'es']) { const a = el('textarea'); a.dataset.key = 'mk#desc#' + k; a.style.height = '70px'; a.value = v?.[k] || ''; a.onchange = () => set(Object.assign({}, v, { [k]: a.value.trim() })); b.append(el('div', 'small dim', k === 'en' ? 'English' : 'Español'), a); } return b; } },
  ],
  head(res) { const b = el('div', 'mkhero'); for (let i = 0; i < 4; i++) { const p = RACE.picture(res, Math.min(230, Math.floor((MAKER.room()[0] - 10) / 2)), i); p.dataset.key = 'mk#face#' + i; b.appendChild(p); } b.appendChild(el('div', 'small dim', PX.tx('Four people of this race: the game draws them like this, with other hair and clothes.', 'Cuatro personas de esta raza: el juego las dibuja así, con otro pelo y otra ropa.'))); return b; },
  card(res) { const b = el('div'); b.append(RACE.picture(res, 96, 0), el('b', '', RACE.up(res.name)), el('div', 'small', [...(res.special || []), ...(res.strong || [])].slice(0, 4).map(id => RACE.g(id)?.label).filter(Boolean).join(', ') + ((res.newGenes || []).length ? ' ✦' + res.newGenes[0].label[PXL()] : '')), el('div', 'small dim', (res.weak || []).slice(0, 3).map(id => RACE.g(id)?.label).filter(Boolean).join(', '))); return b; },
  points(res) {
    const all = [...RACE.genesOf(res).map(g => g.met), ...(res.newGenes || []).map(x => x.met)], good = -all.filter(m => m < 0).reduce((a, b) => a + b, 0), bad = all.filter(m => m > 0).reduce((a, b) => a + b, 0), d = bad - good;
    const f = d < 0 ? 1 + Math.min(5, -d) * 0.25 : 1 - Math.min(5, d) * 0.1;
    return { good, bad, cls: Math.abs(d) <= 2 ? 'ok' : d < 0 ? 'toogood' : 'toobad', text: (Math.abs(d) <= 2 ? PX.tx('even', 'parejo') : d < 0 ? PX.tx('better than people', 'mejores que la gente') : PX.tx('worse than people', 'peores que la gente')) + ` · ${PX.tx('they eat', 'comen')} ×${f.toFixed(2)} · ${PX.tx('an estimate, allowed either way', 'es una estimación; se permite igual')}` };
  },
  parents() {
    return RACE.book.xenotypes.filter(x => x.genes.length >= 3).slice(0, 400).map(x => ({ id: x.id, name: RACE.up(x.label) + (x.from?.source === 'game' ? '' : ` (${x.from?.mod || ''})`), res: RACE.fromXeno(x) })).sort((a, b) => a.name.localeCompare(b.name));
  },
  mix(line, a, b, c) {
    if (['look', 'strong', 'special', 'life', 'skin', 'hair', 'weak'].includes(line)) {
      const all = [...new Set([...a, ...b])].map(RACE.g).filter(Boolean), n = Math.max(line === 'special' ? 0 : 1, Math.round((a.length + b.length) / 2)), have = RACE.before(c, line), out = [];
      for (const g of c.sample(all, all.length)) if (out.length < n && !have.concat(out).some(h => RACE.clash(h, g))) out.push(g);
      return out.map(g => g.id);
    }
    if (line === 'name') { const cut = (s) => Math.max(1, Math.ceil(s.length / 2)); return (c.chance(0.5) ? a.slice(0, cut(a)) + b.slice(cut(b)) : b.slice(0, cut(b)) + a.slice(cut(a))).toLowerCase(); }
    return undefined;
  },
  more: (body, s) => RACE.family(body, s), moreT: ['👪 Family', '👪 Familia'],
  make: (res, st) => RACE.make([res], st),
});
const PXL = () => S.lang === 'es' ? 1 : 0;

Object.assign(RACE, {
  // the genes already chosen by other lines (locked ones too)
  before(c, line) { const r = Object.assign({}, c.res); delete r[line]; return RACE.genesOf(r); },
  far: (s, c1) => RACE.rgb(s).reduce((t2, v, i) => t2 + Math.abs(v - c1[i]), 0),
  // colours that suit a theme: hue by tag
  HUES: { fire: [15, 35], cold: [200, 215], water: [190, 220], plant: [90, 140], fungus: [30, 300], poison: [80, 100], dark: null, sun: [40, 50], blood: [0, 350], mind: [270, 290], beast: [25, 35], insect: [45, 80], reptile: [100, 130], machine: null, stone: null, holy: [50, 55], scary: [0, 280], bird: [200, 50], space: [230, 260], social: [320, 340] },
  colorFit(g, c) {
    const [r, gg, b] = RACE.rgb(g.skin || g.hair || g.skinBase), mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    let h = mx === mn ? 0 : mx === r ? ((gg - b) / (mx - mn)) * 60 : mx === gg ? 120 + ((b - r) / (mx - mn)) * 60 : 240 + ((r - gg) / (mx - mn)) * 60; if (h < 0) h += 360;
    let w = 0.12 + (c.theme.size ? 0 : 0.6);
    for (const [k, v] of c.theme) { if (!(k in RACE.HUES)) continue; const hs = RACE.HUES[k]; const f = hs === null ? (sat < 0.25 && (k !== 'dark' || mx < 150) ? 1 : 0) : sat > 0.12 ? Math.max(...hs.map(x => { const d = Math.min(Math.abs(x - h), 360 - Math.abs(x - h)); return Math.max(0, 1 - d / 45); })) : (k === 'cold' || k === 'holy') && mx > 215 ? 0.8 : 0; w += 3 * v * f; }
    return w * (RACE.fromGame(g) ? 1 : 0.4 + c.strange * 0.6);
  },
  // weak points until the balance is right: the other side of the strong ones first
  weak(c) {
    const have = RACE.before(c, 'weak'), good = have.filter(g => g.met < 0), aim = { fair: 0, strong: 4, weak: -4 }[c.opt.aim] || 0;
    const answers = new Map(); for (const g of good) for (const k of g.tags) for (const a of TAGS.ANSWER[k] || []) answers.set(a, 1);
    let left = -(RACE.cost(have) + (c.res.newGenes || []).reduce((s, x) => s + x.met, 0)) - aim;     // how many bad points are still missing
    const list = RACE.book.genes.filter(g => g.role === 'weak'), fam = RACE.fams(list), out = [];
    for (let i = 0; i < 7 && left >= 1; i++) {
      const g = c.pick(list, x => x.met > left + (c.strange > 0.5 ? 2 : 1) ? 0 : RACE.weight(x, Object.assign({}, c, { theme: new Map() }), have.concat(out), { fam }) * (0.25 + 4 * TAGS.fit(x.tags, answers) + 1.5 * TAGS.fit(x.tags, c.theme)) * (left >= 5 ? x.met : 1));
      if (!g) break; out.push(g); left -= g.met;
    }
    return out.map(g => g.id);
  },
  variety(c) {
    const have = RACE.before(c, 'pool'), list = RACE.book.genes.filter(g => ['strong', 'weak', 'life'].includes(g.role) && Math.abs(g.met) <= (c.strange > 0.6 ? 4 : 2) && g.cat !== 'Drugs'), fam = RACE.fams(list), out = [];
    // half good, half bad, so that every hand can even out
    for (let i = 0; i < 10; i++) { const want = i % 2 ? 1 : -1; const g = c.pick(list, x => Math.sign(x.met) !== want || out.includes(x) ? 0 : RACE.weight(x, c, have, { fam })); if (g) out.push(g); }
    return { picks: c.strange > 0.7 ? 4 : 3, genes: out.map(g => g.id) };
  },
  stories(c, slot, n) { const out = [], seen = new Set(); for (let i = 0; i < n * 6 && out.length < n; i++) { const s = RACE.backstory(c, slot); if (!seen.has(s.title[0])) { seen.add(s.title[0]); out.push(s); } } return out; },
  // one of the game's xenotypes as a result, to mix with
  fromXeno(x) {
    const r = { name: x.label.toLowerCase(), skin: [], hair: [], look: [], strong: [], special: [], life: [], weak: [] };
    for (const id of x.genes) { const g = RACE.g(id); if (!g) continue; const k = g.slot === 'skin' ? 'skin' : g.slot === 'hair' ? 'hair' : g.role === 'plain' || g.role === 'skip' ? 'look' : g.role; r[k].push(id); }
    return r;
  },
  // new genes by hand: choose their pieces
  editNew(v, c, set) {
    const b = el('div'), D = RACEDATA, sel = (l, cur, key, on, none) => PX.sel([...(none ? [['', '—']] : []), ...l.map(x => [x.id, x.say[PXL()]])], cur || '', key, on);
    const remake = (i, ch) => { const n = MAKER.copy(v), x = Object.assign(n[i], ch), e = D.EFFECTS.find(k => k.id === x.e), e2 = D.EFFECTS.find(k => k.id === x.e2), w = D.WHENS.find(k => k.id === x.when), p = D.PRICES.find(k => k.id === x.price);
      x.met = -Math.max(1, Math.round((e.met[x.L] + (e2 ? e2.met[Math.max(0, x.L - 1)] : 0)) * (w ? w.share : 1))) + (p ? p.met[x.PL] : 0);
      x.say = [0, 1].map(j => e.say[j] + (e2 ? (j ? ' y ' : ' and ') + e2.say[j] : '') + (w ? ' ' + w.say[j] : '') + (p ? (j ? ', pero ' : ', but ') + p.say[j] : '')); set(n); };
    const lvl = (cur, key, on) => PX.sel([['0', PX.tx('a little', 'un poco')], ['1', PX.tx('more', 'más')], ['2', PX.tx('a lot', 'mucho')]], String(cur), key, (x) => on(+x));
    v.forEach((x, i) => {
      const r = el('div', 'whrow');
      r.append(PX.txt(x.label[0], '', `mk#ng#${i}#en`, (s) => { const n = MAKER.copy(v); n[i].label[0] = s || x.label[0]; set(n); }, '120px'), PX.txt(x.label[1], '', `mk#ng#${i}#es`, (s) => { const n = MAKER.copy(v); n[i].label[1] = s || x.label[1]; set(n); }, '140px'),
        sel(D.EFFECTS, x.e, `mk#ng#${i}#e`, (k) => remake(i, { e: k })), lvl(x.L, `mk#ng#${i}#L`, (k) => remake(i, { L: k })), sel(D.EFFECTS, x.e2, `mk#ng#${i}#e2`, (k) => remake(i, { e2: k || undefined }), true), sel(D.WHENS, x.when, `mk#ng#${i}#when`, (k) => remake(i, { when: k || undefined }), true),
        el('span', 'small dim', PX.tx('but', 'pero')), sel(D.PRICES, x.price, `mk#ng#${i}#price`, (k) => remake(i, { price: k || undefined }), true), lvl(x.PL || 0, `mk#ng#${i}#PL`, (k) => remake(i, { PL: k })));
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#ng#${i}#del`; del.onclick = () => set(v.filter((_, j) => j !== i)); r.appendChild(del); b.appendChild(r);
    });
    const add = el('button', 'mini', PX.tx('＋ another new gene', '＋ otro gen nuevo')); add.dataset.key = 'mk#ng#add'; add.onclick = () => set([...v, RACE.inventOne(Object.assign({}, c, { rnd: Math.random, chance: (p) => Math.random() < p, pick: (l, w) => NameGen.pickW(l.map(q => ({ q, w: w ? w(q) : 1 })), Math.random)?.q }), v, v.length)]); b.appendChild(add);
    return b;
  },

  // ================================================================ the family: peoples that come from this one
  relatives(st, seed) {
    const base = st.res, rnd = NameGen.rng(MAKER.hash('family' + seed + base.name)); for (let i = 0; i < 5; i++) rnd();
    const lands = RACEDATA.LANDS.slice().sort(() => rnd() - 0.5).slice(0, 4), used = new Set([base.name]);
    return lands.map((L, i) => {
      const s = Object.assign({}, st, { seed: seed * 7 + i, theme: L[3], turn: {}, lock: {}, res: MAKER.copy(base) }), c = (line) => MAKER.ctx(s, 'fam' + line), res = s.res;
      const line = (id) => MAKER.cur.lines.find(x => x.id === id);
      // the same base; other colours, one look, one strong point and the weak ones that answer it
      const cc = c('x');
      res.skin = line('skin').roll(c('skin')); res.hair = line('hair').roll(c('hair'));
      if (res.look.length) res.look.splice(Math.floor(cc.rnd() * res.look.length), 1);
      const lk = RACE.choose(c('look'), 'look', 1, RACE.genesOf(res), { only: (g) => !['skin', 'hair', 'voice'].includes(g.slot) && !res.look.some(id => RACE.g(id)?.slot === g.slot) }); res.look.push(...lk.map(g => g.id));
      if (res.strong.length) { res.strong.splice(Math.floor(cc.rnd() * res.strong.length), 1); const sg = RACE.choose(c('strong'), 'strong', 1, RACE.genesOf(res)); res.strong.push(...sg.map(g => g.id)); }
      const keep = res.weak.slice(0, Math.max(0, res.weak.length - 1)); res.weak = keep; const extra = RACE.weak(Object.assign(c('weak'), { res: Object.assign({}, res, { look: [...res.look, ...keep] }) })).filter(id => !keep.includes(id) && !RACE.genesOf(res).some(h => RACE.clash(h, RACE.g(id)))); res.weak = [...keep, ...extra];
      // a related name: the same beginning, an ending of the same language
      const root = base.name.slice(0, Math.max(3, Math.ceil(base.name.length * 0.6))), sf = (base.tongue?.suffixes || [{ t: 'en' }]); let nm = '';
      for (let k = 0; k < 20; k++) { nm = (root + sf[Math.floor(cc.rnd() * sf.length)].t + (cc.chance(0.4) ? cc.pick(['a', 'i', 'o', 'e', 'u']) : '')).replace(/(.)\1\1+/g, '$1$1').toLowerCase(); if (!used.has(nm)) break; if (k > 12) nm += 'nrlsk'[k - 13] || 'n'; if (!used.has(nm)) break; }
      used.add(nm); res.name = nm; res.land = [L[1], L[2]]; res.newGenes = base.newGenes; res.pool = RACE.variety(c('pool')); res.where = Object.assign({}, base.where, { faction: 'none', join: false, start: false });
      res.desc = RACE.describe(c('desc'));
      return res;
    });
  },
  family(body, s) {
    if (RACE.famOf !== s.res.name || !RACE.fam) { RACE.famOf = s.res.name; RACE.famSeed = MAKER.newSeed(); RACE.fam = RACE.relatives(s, RACE.famSeed); RACE.famOn = [true, true, true, true]; }
    body.appendChild(el('div', 'small dim', PX.tx('Peoples that come from this one: the same base, other land, five or six genes different, names that sound related. Tick the ones to make together with it; they share its language and its faction.', 'Pueblos que vienen de este: la misma base, otra tierra, cinco o seis genes distintos, nombres que suenan parecidos. Marca los que quieras hacer junto con él; comparten su idioma y su facción.')));
    const g = el('div', 'mkgrid mkfam');
    const card = (res, i) => { const c = el('div', 'mkcard'); c.dataset.key = 'mk#fam#' + i; c.appendChild(RACE.picture(res, 96, 0)); c.append(el('b', '', RACE.up(res.name)), el('div', 'small dim', i < 0 ? PX.tx('the first one', 'el primero') : res.land[PXL()]), el('div', 'small', [...res.special, ...res.strong, ...res.weak].map(id => RACE.g(id)?.label).filter(Boolean).slice(0, 6).join(', '))); if (i >= 0) { const l = el('label', 'small'); l.append(PX.check(RACE.famOn[i], 'mk#famOn#' + i, (on) => { RACE.famOn[i] = on; }), ' ' + PX.tx('make it too', 'hacerlo también')); c.appendChild(l); } return c; };
    g.append(card(s.res, -1), ...RACE.fam.map(card)); body.appendChild(g);
    const r = el('div', 'whrow');
    const again = el('button', '', '🎲 ' + PX.tx('Other relatives', 'Otros parientes')); again.dataset.key = 'mk#famRoll'; again.onclick = () => { RACE.famSeed = MAKER.newSeed(); RACE.fam = RACE.relatives(s, RACE.famSeed); MAKER.draw(); };
    const mk = el('button', 'primary', '✔ ' + PX.tx('Make the whole family', 'Hacer toda la familia')); mk.dataset.key = 'mk#famMake'; mk.onclick = () => RACE.makeFamily();
    r.append(again, mk); body.appendChild(r);
  },
  async makeFamily() {
    const s = MAKER.s, all = [s.res, ...RACE.fam.filter((_, i) => RACE.famOn[i])].map(MAKER.copy);
    const made = await Busy.around(PX.tx('Writing it into your mod', 'Escribiéndolo en tu mod'), () => Safety.step(t('sf.make', { name: RACE.up(s.res.name) }), () => RACE.make(all, s)));
    MAKER.close(); WS.show('overview'); await Builder.select(made);
    return made;
  },

  // ================================================================ writing it into the mod
  /** list[0] is the people itself; the others are its relatives. Returns the defName of the first xenotype (or species). */
  async make(list, st) {
    const P = await Builder.prefix(), NS = await StudioEventsUI.namespace(), q = Builder.xmlEsc, taken = new Set((Overview.nodes || []).map(n => n.defName)), es = {}, files = { Genes: [], Names: [], Backstories: [], Factions: [], Scenarios: [], Events: [] };
    const main = list[0], MR = 'MayRequire="Ludeon.RimWorld.Biotech"';
    const free = (n) => { let k = 2, x = n; while (taken.has(x)) x = n + Builder.nth(k++); taken.add(x); return x; };
    const fill = (x) => x.replace(/\{NS\}/g, NS);
    const id0 = Builder.camel(main.name); let root = `${P}_${id0}`; for (let k = 2; [...taken].some(n => n === root || n.startsWith(root + 'Names')); k++) root = `${P}_${id0}${Builder.nth(k)}`;
    let species = null;
    if (st.opt.kind === 'species' && main.species) {
      const tp = window.BUILD_TEMPLATES.find(x => x.id === 'species_' + main.species);
      species = await Builder.createNow(tp, main.name, main.desc.en); taken.add(species); root = species; es[species + '.description'] = main.desc.es;
    }
    // ---- the names: the language as the game's own endless grammar, first and last names, men and women
    const tongue = main.tongue || NameGen.PRESETS.fantasy;
    const lastM = MAKER.copy(tongue); lastM.male = []; lastM.female = []; lastM.suffixChance = 0.6;
    const pack = (dn, gender) => { const L = ['r_name-&gt;[first] [last]', ...[...NameMaker.asPart(NameGen.toGrammar(tongue, gender).lines, 'first'), ...NameMaker.asPart(NameGen.toGrammar(lastM).lines, 'last')].map(q)].map(l => `        <li>${l.replace(/(?<!-)->/, '-&gt;')}</li>`); return `  <RulePackDef>\n    <defName>${dn}</defName>\n    <rulePack>\n      <rulesStrings>\n${L.join('\n')}\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`; };
    const nm = free(`${root}Names`), nf = free(`${root}NamesFemale`);
    files.Names.push(pack(nm), pack(nf, 'female'));
    // ---- new genes (shared by the family)
    const fresh = [];
    for (const x of main.newGenes || []) {
      const dn = free(`${P}_Gene${Builder.camel(x.label[0])}`); fresh.push(dn);
      const text = { en: `Carriers of this gene ${x.say[0]}.`, es: `Quienes llevan este gen ${x.say[1]}.` };
      files.Genes.push(...RACE.newGeneXml(x, dn, text, st.opt.icons === false ? null : await RACE.genePic(x, dn)).map(fill));
      es[dn + '.label'] = x.label[1]; es[dn + '.description'] = text.es;
      if (x.when) { es[dn + 'Active.label'] = x.label[1]; es[dn + 'Active.description'] = text.es; es[dn + '.customEffectDescriptions.0'] = x.say[1].split(', pero ')[0]; const w = RACEDATA.WHENS.find(k => k.id === x.when); if (w.on) es[dn + 'Active.modExtensions.0.messageOn'] = w.on[1]; }
    }
    // ---- a xenotype each
    const li = (g, pad) => `${pad}<li${RACE.may(g)}>${g.id}</li>`, xenos = [];
    for (const r of list) {
      const dn = free(r !== main ? `${P}_${Builder.camel(r.name)}` : species ? species + 'Xeno' : root); xenos.push(dn);
      const genes = RACE.genesOf(r);
      let vary = null;
      if (st.opt.varied && r.pool?.genes?.length) {
        vary = free(`${dn}Variety`);
        // what cannot be together is told to the pool; things of the same kind like to come together
        const pool = r.pool.genes.map(RACE.g).filter(Boolean);
        const entries = pool.map(g => { const never = pool.filter(o => o !== g && RACE.clash(o, g)).map(o => o.id), tags = g.tags.slice(0, 3), like = tags.filter(k => pool.some(o => o !== g && !RACE.clash(o, g) && o.tags.includes(k))).slice(0, 2);
          return `            <li${RACE.may(g)}>\n              <type>GeneDef</type>\n              <def>${g.id}</def>${tags.length ? `\n              <tags>\n${tags.map(k => `                <li>${k}</li>`).join('\n')}\n              </tags>` : ''}${like.length ? `\n              <goesWith>\n${like.map(k => `                <li>${k}</li>`).join('\n')}\n              </goesWith>\n              <goesFactor>2</goesFactor>` : ''}${never.length ? `\n              <neverWith>\n${never.map(k => `                <li>${k}</li>`).join('\n')}\n              </neverWith>` : ''}\n            </li>`; });
        const text = { en: `No two ${RACE.plural(r.name)[0]} are the same: this gene gives each one some traits of its own when they are born into the world.`, es: `No hay dos ${RACE.plural(r.name)[1]} iguales: este gen le da a cada uno algunos rasgos propios cuando aparece en el mundo.` };
        files.Genes.push(fill(`  <GeneDef ${MR}>
    <defName>${vary}</defName>
    <label>${q(r.name)} variety</label>
    <description>${q(text.en)}</description>
    <iconPath>UI/Icons/Genes/Gene_XenogermReimplanter</iconPath>
    <geneClass>{NS}.Gene_StudioVariety</geneClass>
    <displayCategory>Miscellaneous</displayCategory>
    <biostatCpx>0</biostatCpx>
    <selectionWeight>0</selectionWeight>
    <canGenerateInGeneSet>false</canGenerateInGeneSet>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioVariety">
        <pool>
          <picks>${r.pool.picks}</picks>
          <entries>
${entries.join('\n')}
          </entries>
        </pool>
      </li>
    </modExtensions>
  </GeneDef>`));
        es[vary + '.label'] = 'variedad de ' + r.name; es[vary + '.description'] = text.es;
      }
      files.Genes.push(`  <XenotypeDef ${MR}>
    <defName>${dn}</defName>
    <label>${q(r.name)}</label>
    <description>${q(r.desc.en)}</description>
    <descriptionShort>${q(r.desc.en)}</descriptionShort>
    <iconPath>${RACE.xenoIcon(r)}</iconPath>
    <inheritable>true</inheritable>
    <nameMaker>${nm}</nameMaker>
    <nameMakerFemale>${nf}</nameMakerFemale>
    <chanceToUseNameMaker>1</chanceToUseNameMaker>
    <factionlessGenerationWeight>${r.where?.join ? 2 : 0.5}</factionlessGenerationWeight>
    <genes>
${[...genes.map(g => li(g, '      ')), ...fresh.map(f => `      <li>${f}</li>`), ...(vary ? [`      <li>${vary}</li>`] : [])].join('\n')}
    </genes>
  </XenotypeDef>`);
      es[dn + '.label'] = r.name; es[dn + '.description'] = r.desc.es; es[dn + '.descriptionShort'] = r.desc.es;
    }
    // ---- backstories, and the kinds, faction, scenario and event that bring them
    const W = main.where || {}, cat = root, needKinds = W.faction !== 'none' || W.join || W.start || species;
    const stories = { Childhood: main.people?.child || [], Adulthood: main.people?.adult || [] };
    for (const slot in stories) for (const s of stories[slot]) {
      const dn = free(`${root}_${Builder.camel(s.title[0])}`), short = (x) => x.length > 14 ? x.split(' ')[0] : x;
      files.Backstories.push(`  <BackstoryDef>
    <defName>${dn}</defName>
    <title>${q(s.title[0])}</title>
    <titleShort>${q(short(s.title[0]))}</titleShort>
    <description>${q(s.text.en)}</description>
    <slot>${slot}</slot>
    <spawnCategories>
      <li>${cat}</li>
    </spawnCategories>
    <skillGains>
${Object.entries(s.skills).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </skillGains>${slot === 'Adulthood' ? '\n    <bodyTypeMale>Male</bodyTypeMale>\n    <bodyTypeFemale>Female</bodyTypeFemale>' : ''}
  </BackstoryDef>`);
      es[dn + '.title'] = s.title[1]; es[dn + '.titleShort'] = short(s.title[1]); es[dn + '.description'] = s.text.es;
    }
    if (needKinds) {
      const [pl, plEs] = RACE.plural(main.name), T = { Neolithic: { cl: ['Neolithic'], we: ['NeolithicMeleeBasic', 'NeolithicRangedBasic'], we2: ['NeolithicMeleeDecent', 'NeolithicRangedDecent', 'MedievalMeleeDecent'], base: 'TribeBase', money: ['80~250', '150~400'], gun: ['65~250', '250~700'], leader: ['chief', 'jefe'] }, Industrial: { cl: ['IndustrialBasic'], we: ['Gun', 'MedievalMeleeBasic'], we2: ['Gun', 'IndustrialGunAdvanced'], base: 'OutlanderFactionBase', money: ['200~500', '400~900'], gun: ['65~250', '250~700'], leader: ['councillor', 'consejero'] }, Spacer: { cl: ['IndustrialAdvanced', 'SpacerMilitary'], we: ['Gun', 'IndustrialGunAdvanced'], we2: ['IndustrialGunAdvanced', 'SpacerGun'], base: 'OutlanderFactionBase', money: ['600~1200', '1200~2600'], gun: ['160~500', '450~1500'], leader: ['captain', 'capitán'] } }[W.tech || 'Industrial'];
      const fac = W.faction && W.faction !== 'none' ? free(root + 'Faction') : null;
      const xset = `    <xenotypeSet>\n      <xenotypeChances>\n${xenos.map(x => `        <${x} ${MR}>${xenos.length > 1 ? (x === xenos[0] ? 400 : Math.round(600 / (xenos.length - 1))) : 999}</${x}>`).join('\n')}\n      </xenotypeChances>\n    </xenotypeSet>\n    <useFactionXenotypes>false</useFactionXenotypes>`;
      const filters = (tag, pad) => `${pad}<${tag}>\n${pad}  <li>\n${pad}    <categories>\n${pad}      <li>${cat}</li>\n${pad}    </categories>\n${pad}  </li>\n${pad}</${tag}>`;
      const kind = (sf, lab, labEs, fighter, lead) => { const dn = free(root + sf); files.Factions.push(`  <PawnKindDef ParentName="OutlanderBase">
    <defName>${dn}</defName>
    <label>${q(lab)}</label>${species ? `\n    <race>${species}</race>` : ''}
    <defaultFactionDef>${fac || 'OutlanderCivil'}</defaultFactionDef>
${xset}${stories.Adulthood.length && stories.Childhood.length ? '\n' + filters('backstoryFiltersOverride', '    ') : ''}
    <combatPower>${lead ? 100 : fighter ? 70 : 45}</combatPower>
    <isFighter>${!!fighter}</isFighter>${lead ? '\n    <factionLeader>true</factionLeader>' : ''}
    <gearHealthRange>${fighter ? '0.6~2' : '0.2~2'}</gearHealthRange>
    <apparelTags Inherit="False">
${T.cl.map(x => `      <li>${x}</li>`).join('\n')}
    </apparelTags>
    <apparelMoney>${T.money[fighter ? 1 : 0]}</apparelMoney>
    <weaponTags Inherit="False">
${(fighter ? T.we2 : T.we).map(x => `      <li>${x}</li>`).join('\n')}
    </weaponTags>
    <weaponMoney>${T.gun[fighter ? 1 : 0]}</weaponMoney>
    <initialWillRange>${fighter ? '1~3' : '0~1'}</initialWillRange>
    <initialResistanceRange>${fighter ? '15~24' : '10~17'}</initialResistanceRange>
  </PawnKindDef>`); es[dn + '.label'] = labEs; return dn; };
      const vil = kind('Villager', main.name + ' villager', 'aldeano ' + main.name, false);
      if (fac) {
        const trade = kind('Trader', main.name + ' trader', 'comerciante ' + main.name, false); files.Factions[files.Factions.length - 1] = files.Factions[files.Factions.length - 1].replace('    <combatPower>', '    <trader>true</trader>\n    <combatPower>');
        const fig = kind('Fighter', main.name + ' fighter', 'guerrero ' + main.name, true), lead = kind('Leader', main.name + ' ' + T.leader[0], T.leader[1] + ' ' + main.name, true, true);
        // the towns are named in the same language; the faction too
        const town = free(root + 'Towns'), fname = free(root + 'FactionNames'), gram = NameMaker.asPart(NameGen.toGrammar(Object.assign(MAKER.copy(tongue), { female: [], suffixChance: 0.5 })).lines, 'word').map(q).map(l => l.replace(/(?<!-)->/, '-&gt;'));
        const rp = (dn, heads) => `  <RulePackDef>\n    <defName>${dn}</defName>\n    <rulePack>\n      <rulesStrings>\n${[...heads.map(h => 'r_name-&gt;' + h), ...gram].map(l => `        <li>${l}</li>`).join('\n')}\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`;
        files.Names.push(rp(town, ['[word]', '[word] [word]']), rp(fname, [`${RACE.up(pl)} of [word]`, `The [word] ${RACE.up(pl)}`]));
        const c = RACE.colorOf((main.skin || [])[0]) || [160, 120, 80], tint = (f) => `(${c.map(v => Math.min(1, v / 255 * f).toFixed(2)).join(', ')})`, sent = SENT.make('faction', { theme: TAGS.theme(st.theme) });
        files.Factions.push(`  <FactionDef ParentName="${T.base}">
    <defName>${fac}</defName>
    <label>${q(main.name)} people</label>
    <description>${q(sent.en)}</description>
    <pawnSingular>${q(main.name)}</pawnSingular>
    <pawnsPlural>${q(pl)}</pawnsPlural>
    <leaderTitle>${T.leader[0]}</leaderTitle>${W.faction === 'enemy' ? '\n    <permanentEnemy>true</permanentEnemy>' : W.faction === 'rough' ? '\n    <naturalEnemy>true</naturalEnemy>' : ''}
    <factionNameMaker>${fname}</factionNameMaker>
    <settlementNameMaker>${town}</settlementNameMaker>
    <colorSpectrum>
      <li>${tint(0.7)}</li>
      <li>${tint(1.1)}</li>
    </colorSpectrum>${stories.Adulthood.length && stories.Childhood.length ? '\n' + filters('backstoryFilters', '    ').replace('<backstoryFilters>', '<backstoryFilters Inherit="False">') : ''}
    <xenotypeSet>
      <xenotypeChances>
${xenos.map(x => `        <${x} ${MR}>${xenos.length > 1 ? (x === xenos[0] ? 0.4 : +(0.6 / (xenos.length - 1)).toFixed(3)) : 1}</${x}>`).join('\n')}
      </xenotypeChances>
    </xenotypeSet>
    <maxConfigurableAtWorldCreation>9999</maxConfigurableAtWorldCreation>
    <configurationListOrderPriority>60</configurationListOrderPriority>
    <pawnGroupMakers Inherit="False">
      <li>
        <kindDef>Combat</kindDef>
        <options>
          <${fig}>10</${fig}>
          <${vil}>3</${vil}>
          <${lead}>1</${lead}>
        </options>
      </li>
      <li>
        <kindDef>Peaceful</kindDef>
        <options>
          <${vil}>10</${vil}>
          <${fig}>4</${fig}>
        </options>
      </li>
      <li>
        <kindDef>Trader</kindDef>
        <traders>
          <${trade}>1</${trade}>
        </traders>
        <carriers>
          <Muffalo>6</Muffalo>
        </carriers>
        <guards>
          <${fig}>10</${fig}>
        </guards>
      </li>
      <li>
        <kindDef>Settlement</kindDef>
        <options>
          <${vil}>10</${vil}>
          <${fig}>10</${fig}>
        </options>
      </li>
    </pawnGroupMakers>
  </FactionDef>`);
        Object.assign(es, { [fac + '.label']: 'pueblo ' + main.name, [fac + '.description']: sent.es, [fac + '.pawnSingular']: main.name, [fac + '.pawnsPlural']: plEs, [fac + '.leaderTitle']: T.leader[1] });
      }
      if (W.join) {
        const dn = free(root + 'Joins'), tx = { en: `{PAWN_nameFull}, a ${main.name}, has come out of the wild and asks to live with you.`, es: `{PAWN_nameFull}, un ${main.name}, ha salido de lo salvaje y pide vivir con vosotros.` };
        files.Events.push(`  <IncidentDef>
    <defName>${dn}</defName>
    <label>${q(main.name)} joins</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>IncidentWorker_WandererJoin</workerClass>
    <pawnKind>${vil}</pawnKind>
    <letterLabel>a ${q(main.name)} joins</letterLabel>
    <letterText>${q(tx.en)}</letterText>
    <baseChance>0.4</baseChance>
  </IncidentDef>`);
        Object.assign(es, { [dn + '.label']: 'se une un ' + main.name, [dn + '.letterLabel']: 'se une un ' + main.name, [dn + '.letterText']: tx.es });
      }
      if (W.start) {
        const dn = free(root + 'Start'), op = SENT.make('start', { theme: TAGS.theme(st.theme) });
        files.Scenarios.push(`  <ScenarioDef ParentName="ScenarioBase">
    <defName>${dn}</defName>
    <label>the ${q(pl)}</label>
    <description>${q(op.en)}</description>
    <scenario>
      <summary>Three ${q(pl)} start together.</summary>
      <playerFaction>
        <def>PlayerFaction</def>
        <factionDef>${W.tech === 'Neolithic' ? 'PlayerTribe' : 'PlayerColony'}</factionDef>
      </playerFaction>
      <parts>
        <li Class="ScenPart_ConfigPage_ConfigureStartingPawns_KindDefs">
          <def>ConfigurePawnsKindDefs</def>
          <pawnChoiceCount>8</pawnChoiceCount>
          <kindCounts>
            <li>
              <kindDef>${vil}</kindDef>
              <count>3</count>
              <requiredAtStart>true</requiredAtStart>
            </li>
          </kindCounts>
        </li>
        <li Class="ScenPart_PlayerPawnsArriveMethod">
          <def>PlayerPawnsArriveMethod</def>
          <method>Standing</method>
        </li>
        <li Class="ScenPart_StartingThing_Defined">
          <def>StartingThing_Defined</def>
          <thingDef>Pemmican</thingDef>
          <count>300</count>
        </li>
        <li Class="ScenPart_StartingThing_Defined">
          <def>StartingThing_Defined</def>
          <thingDef>WoodLog</thingDef>
          <count>300</count>
        </li>
        <li Class="ScenPart_GameStartDialog">
          <def>GameStartDialog</def>
          <text>${q(op.en)}</text>
          <closeSound>GameStartSting</closeSound>
        </li>
      </parts>
    </scenario>
  </ScenarioDef>`);
        Object.assign(es, { [dn + '.label']: 'los ' + plEs, [dn + '.description']: op.es, [dn + '.scenario.summary']: `Tres ${plEs} empiezan juntos.`, [dn + '.scenario.parts.GameStartDialog.text']: op.es });
      }
    }
    for (const f in files) if (files[f].length) await Builder.addDefs(f, files[f]);
    // the species' own people are born with the xenotype
    if (species) { await Builder.afterChange(species); await RACE.speciesXeno(species, xenos[0]); }
    await StudioEventsUI.build();
    // the language stays with the name list, so its panel can keep changing it
    await api.write(NameMaker.file(nm), JSON.stringify(tongue, null, 1));
    await Builder.afterChange(null);
    await SENT.setSpanish(es);
    return species || xenos[0];
  },
  // <li MayRequire="..."> for genes that need a DLC or another mod: without it the gene is simply left out
  may(g) { const p = g.from?.packageId || ''; return !p || RACE.mine(g) || p === 'ludeon.rimworld' || p === RACE.BIO ? '' : ` MayRequire="${p}"`; },
  modsOf(res) { return [...new Set([...RACE.genesOf(res), ...(res.pool?.genes || []).map(RACE.g).filter(Boolean)].filter(g => !RACE.fromGame(g) && !RACE.mine(g)).map(g => g.from?.mod))]; },
  xenoIcon(r) { const th = RACE.genesOf(r).flatMap(g => g.tags), pick = th.includes('scary') || (r.look || []).some(x => /horn/i.test(x)) ? 'Impid' : th.includes('beast') ? 'Yttakin' : th.includes('dark') ? 'Dirtmole' : th.includes('smart') ? 'Genie' : th.includes('strong') ? 'Neanderthal' : th.includes('poison') ? 'Waster' : th.includes('social') ? 'Highmate' : 'Hussar'; return 'UI/Icons/Xenotypes/' + pick; },
  async speciesXeno(species, xeno) {
    const kinds = (Overview.nodes || []).filter(n => n.kind === 'PawnKindDef' && n.defName.startsWith(species));
    for (const k of kinds) {
      let x = await api.read(k.file); const i = x.indexOf(`<defName>${k.defName}</defName>`); if (i < 0) continue;
      const end = x.indexOf('</PawnKindDef>', i); if (x.slice(i, end).includes('<xenotypeSet')) continue;
      x = x.slice(0, end).replace(/\s*$/, '') + `\n    <xenotypeSet>\n      <xenotypeChances>\n        <${xeno} MayRequire="Ludeon.RimWorld.Biotech">999</${xeno}>\n      </xenotypeChances>\n    </xenotypeSet>\n    <useFactionXenotypes>false</useFactionXenotypes>\n  ` + x.slice(end);
      const tab = S.tabs.find(q => q.model && !q.readOnly && q.path.toLowerCase() === k.file.toLowerCase());
      if (tab) { tab.model.setValue(x); await saveTab(tab); } else await api.write(k.file, x);
    }
  },
});
