// PROCEDURAL NAME MAKER (pure, no UI): rule sets with weighted letters and syllables, syllable shapes, lengths, start / end
// rules, banned pairs, limits in a row, ' or - between syllables, prefixes / suffixes, male / female endings, last names
// and titles; 14 language presets; "learn from names" (the rules and weights read from a dozen examples); generating
// names (every rule exact) and writing the rules as the game's own endless name grammar (RulePackDef, weights "(p=…)").
'use strict';

const NameGen = {
  // ---------------------------------------------------------------- the rule set
  blank() {
    return {
      name: 'my names',
      vowels: [], consonants: [],          // [{ t: 'a', w: 10 }] - a "letter" can be several characters (ch, sh, ll…)
      syllables: [], useSyllables: false,  // explicit syllables with weights (Japanese kana, Chinese parts…)
      shapes: [{ s: 'CV', w: 10 }, { s: 'CVC', w: 3 }, { s: 'V', w: 2 }],   // C consonant, V vowel, L capital letter, D digit, others literal
      lengths: [{ n: 2, w: 6 }, { n: 3, w: 3 }, { n: 1, w: 1 }],          // syllables per name
      startShapes: '', endShapes: '',      // e.g. "CV,V" - shapes allowed for the first / last syllable (empty = any)
      startLetters: '', endLetters: '',    // e.g. "aeiouns" - letters a name may begin / end with (empty = any)
      codas: '', clusters: [],              // consonants that may close a syllable (empty = any); pairs that may start one [{ t: 'br', w }]
      forbid: [], maxConsonants: 2, maxVowels: 2, allowDouble: true,
      sep: "'", sepChance: 0,              // a ' or - between syllables, with a chance (0..1)
      prefixes: [], prefixChance: 0, suffixes: [], suffixChance: 0,
      affixOn: 'both',                     // prefixes and suffixes on: 'first', 'last' or 'both' names
      male: [], female: [],                // endings [{ t: 'o', w }] added (replacing a last vowel) for men / women
      titles: [], titleChance: 0,          // "the Bold"…
      last: null,                          // another rule set for last names (null = no last name; "same" = these rules)
      capitalize: true,
    };
  },
  // ---------------------------------------------------------------- helpers
  pickW(list, rnd) {
    const items = list.filter(x => (x.w ?? 1) > 0);
    if (!items.length) return null;
    let s = 0; for (const x of items) s += x.w ?? 1;
    let r = rnd() * s;
    for (const x of items) { r -= x.w ?? 1; if (r <= 0) return x; }
    return items[items.length - 1];
  },
  rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 1e9) / 1e9; }; },
  isVowelChar(ch, m) { return m.vowels.some(v => v.t.includes(ch)) || /[aeiouyáéíóúàèìòùâêîôûäëïöüāēīōū]/i.test(ch); },
  shapeList(m, which) {
    const allow = (which === 'start' ? m.startShapes : which === 'end' ? m.endShapes : '').split(',').map(s => s.trim()).filter(Boolean);
    return allow.length ? m.shapes.filter(s => allow.includes(s.s)) : m.shapes;
  },
  syllable(m, which, rnd) {
    if (m.useSyllables && m.syllables.length) return NameGen.pickW(m.syllables, rnd)?.t || '';
    const shape = NameGen.pickW(NameGen.shapeList(m, which), rnd)?.s || 'CV';
    let out = '';
    const firstV = shape.indexOf('V');
    const codaList = m.codas ? m.consonants.filter(c => m.codas.split(/[ ,]+/).includes(c.t)) : m.consonants;
    for (let i = 0; i < shape.length; i++) {
      const ch = shape[i];
      // two consonants before the vowel: a known starting pair (br, st…) when the rule set has them
      if (ch === 'C' && shape[i + 1] === 'C' && (firstV < 0 || i < firstV) && m.clusters.length) { out += NameGen.pickW(m.clusters, rnd)?.t || ''; i++; continue; }
      if (ch === 'C' && firstV >= 0 && i > firstV) { out += NameGen.pickW(codaList.length ? codaList : m.consonants, rnd)?.t || ''; continue; }
      if (ch === '_') { out += ' '; continue; }
      if (ch === 'C') out += NameGen.pickW(m.consonants, rnd)?.t || '';
      else if (ch === 'V') out += NameGen.pickW(m.vowels, rnd)?.t || '';
      else if (ch === 'L') out += 'ABCDEFGHJKLMNPRSTVWXYZ'[Math.floor(rnd() * 22)];
      else if (ch === 'D') out += String(Math.floor(rnd() * 10));
      else out += ch;
    }
    return out;
  },
  // does a finished word break a clean-up rule?
  breaks(w, m) {
    const low = w.toLowerCase();
    for (const f of m.forbid) if (f && low.includes(f.toLowerCase())) return true;
    if (!m.allowDouble && /([a-z])\1/.test(low)) return true;
    let c = 0, v = 0;
    // letters written as several characters (sh, ch, ll…) count as one
    const multi = [...m.consonants, ...m.vowels].map(x => x.t.toLowerCase()).filter(t => t.length > 1 && /^[a-zà-ÿāēīōū]+$/.test(t)).sort((a, b) => b.length - a.length);
    for (const ch of NameGen.letters(low, multi)) {
      if (!/^[a-zà-ÿāēīōū]+$/.test(ch)) { c = 0; v = 0; continue; }
      if (NameGen.isVowelChar(ch, m)) { v++; c = 0; } else { c++; v = 0; }
      if ((m.maxConsonants > 0 && c > m.maxConsonants) || (m.maxVowels > 0 && v > m.maxVowels)) return true;
    }
    const letters = low.replace(/[^a-zà-ÿāēīōū]/g, '');
    if (m.startLetters && letters && !m.startLetters.toLowerCase().includes(letters[0])) return true;
    if (m.endLetters && letters && !m.endLetters.toLowerCase().includes(letters[letters.length - 1])) return true;
    return false;
  },
  // one word by the rules (tries again until no rule is broken)
  word(m, rnd, gender, part) {
    const affix = !m.affixOn || m.affixOn === 'both' || m.affixOn === (part || 'first');
    for (let tries = 0; tries < 80; tries++) {
      const n = NameGen.pickW(m.lengths, rnd)?.n || 2;
      const parts = [];
      for (let i = 0; i < n; i++) parts.push(NameGen.syllable(m, n === 1 ? 'start' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'mid', rnd));
      let w = parts[0] || '';
      for (let i = 1; i < parts.length; i++) w += (m.sepChance > 0 && rnd() < m.sepChance ? m.sep : '') + parts[i];
      const ends = gender === 'female' ? m.female : gender === 'male' ? m.male : [];
      if (ends.length) { const e = NameGen.pickW(ends, rnd)?.t || ''; w = (NameGen.isVowelChar(w.slice(-1), m) && NameGen.isVowelChar(e[0] || 'x', m) ? w.slice(0, -1) : w) + e; }
      if (affix && m.prefixes.length && rnd() < m.prefixChance) w = (NameGen.pickW(m.prefixes, rnd)?.t || '') + w;
      const gs = gender ? gender[0] : null, sufs = m.suffixes.filter(s => !s.g || s.g === gs);
      if (affix && sufs.length && rnd() < m.suffixChance) w = w + (NameGen.pickW(sufs, rnd)?.t || '');
      if (!w || NameGen.breaks(w, m)) continue;
      return m.capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }
    return null;
  },
  // a full name: first, last (another rule set or the same), title
  name(m, rnd, opts = {}) {
    const first = NameGen.word(m, rnd, opts.gender, 'first');
    if (!first) return null;
    let s = first;
    const lastSet = m.last === 'same' ? m : (m.last && opts.sets ? opts.sets[m.last] : null);
    if (lastSet) { const l = NameGen.word(lastSet, rnd, lastSet !== m && (lastSet.male.length || lastSet.female.length) ? opts.gender : undefined, 'last'); if (l) s += ' ' + l; }
    if (m.titles.length && rnd() < m.titleChance) s += ' ' + NameGen.pickW(m.titles, rnd).t;
    return s;
  },
  generate(m, count, opts = {}) {
    const rnd = NameGen.rng(opts.seed ?? (Date.now() & 0x7fffffff)), out = new Set();
    for (let i = 0; i < count * 20 && out.size < count; i++) { const n = NameGen.name(m, rnd, opts); if (n) out.add(n); }
    return [...out];
  },

  // ---------------------------------------------------------------- learn the rules from examples
  DIGRAPHS: ['sch', 'tch', 'ch', 'sh', 'th', 'ts', 'tz', 'tl', 'kh', 'gh', 'ph', 'zh', 'll', 'rr', 'qu', 'ng', 'ny', 'dh', 'ck'],
  // split a name into letters (digraphs kept together) and mark vowels
  letters(word, digraphs) {
    const w = word.toLowerCase(), out = [];
    for (let i = 0; i < w.length;) {
      const d = digraphs.find(g => w.startsWith(g, i));
      if (d) { out.push(d); i += d.length; continue; }
      out.push(w[i]); i++;
    }
    return out;
  },
  // syllables the usual way: each vowel group is a centre; one consonant between vowels starts the next syllable;
  // two or more: the last one starts the next (or two, if that pair also starts names in the examples)
  syllabify(ls, isV, onsets) {
    const sy = []; let cur = [], i = 0;
    const groups = [];   // [{v:bool, ls:[...]}]
    for (const l of ls) { const v = isV(l); if (groups.length && groups[groups.length - 1].v === v && v) groups[groups.length - 1].ls.push(l); else groups.push({ v, ls: [l] }); }
    // merge consonant runs
    const runs = []; for (const g of groups) { if (!g.v && runs.length && !runs[runs.length - 1].v) runs[runs.length - 1].ls.push(...g.ls); else runs.push(g); }
    for (let k = 0; k < runs.length; k++) {
      const g = runs[k];
      if (g.v) { cur.push(...g.ls); continue; }
      const before = k > 0, after = k < runs.length - 1;
      if (!before) { cur.push(...g.ls); continue; }                 // consonants at the start
      if (!after) { cur.push(...g.ls); continue; }                  // consonants at the end
      let take = 1;
      if (g.ls.length >= 2 && onsets.has(g.ls.slice(-2).join(''))) take = 2;
      const coda = g.ls.slice(0, g.ls.length - take), onset = g.ls.slice(g.ls.length - take);
      cur.push(...coda); sy.push(cur); cur = [...onset];
    }
    if (cur.length) sy.push(cur);
    return sy;
  },
  learn(names, base) {
    const m = Object.assign(NameGen.blank(), base ? JSON.parse(JSON.stringify(base)) : {});
    const words = names.map(s => s.trim()).filter(Boolean);
    const digraphs = NameGen.DIGRAPHS.filter(d => words.some(w => w.toLowerCase().includes(d)));
    const isV = (l) => /^[aeiouyáéíóúàèìòùâêîôûäëïöüāēīōū]+$/.test(l);
    const count = (map, k) => map.set(k, (map.get(k) || 0) + 1);
    const vow = new Map(), con = new Map(), syl = new Map(), shapes = new Map(), lens = new Map(), starts = new Set(), ends = new Set(), pairs = new Set();
    let maxC = 0, maxV = 0, seps = 0, joins = 0, doubles = false;
    // pairs of consonants that start a word can start a syllable inside a word too
    const onsets = new Set(words.map(w => NameGen.letters(w.replace(/['\-\s]/g, ''), digraphs)).filter(ls => ls.length > 1 && !isV(ls[0]) && !isV(ls[1])).map(ls => ls[0] + ls[1]));
    for (const raw of words) {
      const pieces = raw.split(/['\-]/);
      if (pieces.length > 1) seps += pieces.length - 1;
      const w = raw.replace(/['\-\s]/g, '');
      const ls = NameGen.letters(w, digraphs);
      if (!ls.length) continue;
      starts.add(ls[0][0]); ends.add(ls[ls.length - 1].slice(-1));
      let c = 0, v = 0;
      ls.forEach((l, i) => { if (isV(l)) { count(vow, l); v++; c = 0; } else { count(con, l); c++; v = 0; } maxC = Math.max(maxC, c); maxV = Math.max(maxV, v); if (i && ls[i - 1] === l) doubles = true; if (i) pairs.add(ls[i - 1] + l); });
      const sy = NameGen.syllabify(ls, isV, onsets);
      joins += sy.length - 1;
      count(lens, sy.length);
      for (const s of sy) { count(syl, s.join('')); count(shapes, s.map(l => isV(l) ? 'V' : 'C').join('').replace(/V+/g, 'V')); }
    }
    const toList = (map, key) => [...map].sort((a, b) => b[1] - a[1]).map(([t, w]) => ({ [key]: key === 'n' ? +t : t, w }));
    m.vowels = toList(vow, 't'); m.consonants = toList(con, 't');
    m.syllables = toList(syl, 't'); m.shapes = toList(shapes, 's'); m.lengths = toList(lens, 'n');
    m.startLetters = [...starts].join(''); m.endLetters = [...ends].join('');
    m.maxConsonants = Math.max(1, maxC); m.maxVowels = Math.max(1, maxV); m.allowDouble = doubles;
    m.sepChance = joins ? Math.round(seps / joins * 100) / 100 : 0; if (seps) m.sep = /'/.test(words.join('')) ? "'" : '-';
    m.learnedFrom = words;
    return m;
  },

  // ---------------------------------------------------------------- the game's endless grammar (RulePackDef rulesStrings)
  // r_name(p=w)->[s_start][s_mid][s_end] by length; s_x(p=w)->[C][V]… by shape; C(p=w)->m… (weights exact; banned pairs,
  // limits in a row and start / end letters can't be checked by the grammar: the result lists them as approximate)
  toGrammar(m, gender) {
    const L = [], esc = (s) => s.replace(/[\[\]]/g, '');
    const endsG = gender === 'female' ? m.female : gender === 'male' ? m.male : [];
    const g = (k, w, t) => L.push(`${k}(p=${Math.max(0.01, +(w ?? 1)).toFixed(2).replace(/\.?0+$/, '')})->${t}`);
    for (const l of m.lengths) {
      const n = l.n, parts = n === 1 ? ['[syl_start]'] : ['[syl_start]', ...Array(Math.max(0, n - 2)).fill('[syl_mid]'), '[syl_end]'];
      const glue = m.sepChance >= 0.5 ? esc(m.sep) : '';
      let body = parts.join(glue);
      if (m.prefixes.length && m.prefixChance > 0) body = '[prefix]' + body;
      if (m.suffixes.length && m.suffixChance > 0) body = body + '[suffix]';
      const ends = gender === 'female' ? m.female : gender === 'male' ? m.male : [];
      if (ends.length) body += '[ending]';
      if (m.titles.length && m.titleChance > 0) body += '[title]';
      g('r_name', l.w, body);
    }
    if (m.useSyllables && m.syllables.length) for (const which of ['start', 'mid', 'end']) for (const s of m.syllables) g('syl_' + which, s.w, esc(s.t));
    else for (const which of ['start', 'mid', 'end']) for (const s of NameGen.shapeList(m, which)) {
      let sh = s.s;
      if (m.clusters.length) sh = sh.replace(/^CC(?=V)/, 'Q');   // a starting pair (br, st…)
      if (which === 'end' && endsG.length && endsG.every(e => NameGen.isVowelChar(e.t[0] || 'x', m))) sh = sh.replace(/V$/, '') || sh;
      const firstV = sh.indexOf('V');
      g('syl_' + which, s.w, [...sh].map((ch, i) => ch === 'Q' ? '[CL]' : ch === 'C' && firstV >= 0 && i > firstV && m.codas ? '[K]' : ch === 'C' ? '[C]' : ch === 'V' ? '[V]' : ch === 'D' ? '[D]' : ch === 'L' ? '[L]' : ch === '_' ? ' ' : esc(ch)).join(''));
    }
    for (const c of m.clusters) g('CL', c.w, esc(c.t));
    if (m.codas) for (const c of m.consonants.filter(c => m.codas.split(/[ ,]+/).includes(c.t))) g('K', c.w, esc(c.t));
    for (const c of m.consonants) g('C', c.w, esc(c.t));
    for (const v of m.vowels) g('V', v.w, esc(v.t));
    if (m.shapes.some(s => s.s.includes('D'))) for (let d = 0; d < 10; d++) g('D', 1, String(d));
    if (m.shapes.some(s => s.s.includes('L'))) for (const ch of 'ABCDEFGHJKLMNPRSTVWXYZ') g('L', 1, ch);
    if (m.prefixes.length && m.prefixChance > 0) { for (const p of m.prefixes) g('prefix', p.w * m.prefixChance, esc(p.t)); g('prefix', Math.max(0.01, (1 - m.prefixChance) * m.prefixes.reduce((s, p) => s + (p.w ?? 1), 0)), ''); }
    if (m.suffixes.length && m.suffixChance > 0) { for (const p of m.suffixes) g('suffix', p.w * m.suffixChance, esc(p.t)); g('suffix', Math.max(0.01, (1 - m.suffixChance) * m.suffixes.reduce((s, p) => s + (p.w ?? 1), 0)), ''); }
    const ends = gender === 'female' ? m.female : gender === 'male' ? m.male : [];
    for (const e of ends) g('ending', e.w, esc(e.t));
    if (m.titles.length && m.titleChance > 0) { for (const t of m.titles) g('title', t.w * m.titleChance, ' ' + esc(t.t)); g('title', Math.max(0.01, (1 - m.titleChance) * m.titles.reduce((s, t) => s + (t.w ?? 1), 0)), ''); }
    // a capital first letter: the first letter of each starting syllable comes from upper-case copies of the letter lists
    // (the game prints the words as they come; "New [place]" would otherwise give "New sholto")
    if (m.capitalize !== false) {
      const up = (x) => x.charAt(0).toUpperCase() + x.slice(1);
      const need = new Set();
      for (let i = 0; i < L.length; i++) {
        const mm = /^(syl_start\(p=[\d.]+\)->)(.*)$/.exec(L[i]);
        if (!mm) continue;
        let body = mm[2];
        const first = /^\[(C|V|CL|K)\]/.exec(body);
        if (first) { need.add(first[1]); body = body.replace(/^\[(\w+)\]/, '[$1U]'); }
        else body = up(body);
        L[i] = mm[1] + body;
      }
      for (const k of need) for (const l of L.filter(x => x.startsWith(k + '(p='))) L.push(l.replace(/^(\w+)(\(p=[\d.]+\)->)(.*)$/, (all, kk, w, txt) => kk + 'U' + w + up(txt)));
    }
    const approx = [];
    if (m.forbid.length) approx.push('forbid'); if (m.maxConsonants > 0 || m.maxVowels > 0) approx.push('limits');
    if (m.startLetters || m.endLetters) approx.push('startEnd'); if (m.sepChance > 0 && m.sepChance < 1) approx.push('sep');
    if (!m.allowDouble) approx.push('double'); if (ends.length) approx.push('endingJoin'); if (m.last) approx.push('last');
    return { lines: L, approx };
  },
  // play the game's grammar here (for previews and tests): weights (p=), [keys], one level deep at a time
  expand(lines, root = 'r_name', rnd = Math.random) {
    const rules = new Map();
    for (const l of lines) { const m = /^(\w+)(?:\(p=([\d.]+)\))?->(.*)$/.exec(l); if (!m) continue; if (!rules.has(m[1])) rules.set(m[1], []); rules.get(m[1]).push({ w: m[2] ? +m[2] : 1, t: m[3] }); }
    const go = (k, d) => { const opts = rules.get(k); if (!opts || d > 20) return ''; return NameGen.pickW(opts, rnd).t.replace(/\[(\w+)\]/g, (_, x) => go(x, d + 1)); };
    const s = go(root, 0);
    return s.charAt(0).toUpperCase() + s.slice(1);
  },
};

// ---------------------------------------------------------------- presets (each one only fills the rule set; all editable)
NameGen.PRESETS = (() => {
  const L = (s) => s.split(' ').map(x => { const [t, w, g] = x.split(':'); return g ? { t, w: +(w || 1), g } : { t, w: +(w || 1) }; });
  const S = (s) => s.split(' ').map(x => { const [sh, w] = x.split(':'); return { s: sh, w: +(w || 1) }; });
  const N = (s) => s.split(' ').map(x => { const [n, w] = x.split(':'); return { n: +n, w: +(w || 1) }; });
  const P = (o) => Object.assign(NameGen.blank(), o);
  const kana = 'ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa ga gi gu ge go za ji zu ze zo da de do ba bi bu be bo a i u e o';
  return {
    spanish: P({ name: 'Spanish', affixOn: 'last', codas: 'n s r l d z', clusters: L('br:3 tr:3 pr:2 gr:2 cr:2 pl:2 bl:1 cl:2 fl:1 fr:1 dr:1 gl:1'), vowels: L('a:12 e:11 o:9 i:7 u:4'), consonants: L('r:8 n:7 l:6 s:6 d:5 t:5 m:5 c:4 b:3 g:3 j:2 v:2 p:3 f:1 ll:1 rr:1 ch:1 z:1 ñ:1'),
      shapes: S('CV:12 V:3 CVC:4 CCV:1'), lengths: N('2:4 3:6 4:3'), endShapes: 'CV,V,CVC', endLetters: 'aeionsrlzd', forbid: ['nn', 'aa', 'ee', 'oo', 'ii', 'uu', 'rl'], maxConsonants: 2, maxVowels: 2,
      male: L('o:6 io:2 el:1 an:1'), female: L('a:8 ia:3 ela:1'), last: 'same', suffixes: L('ez:3 es:1 ado:1'), suffixChance: 0.15 }),
    english: P({ name: 'English', clusters: L('st:3 tr:3 br:2 cl:2 sp:2 sk:1 fl:2 gr:2 pl:2 sm:1 sn:1 sw:1 bl:2 cr:2 dr:1 fr:1 gl:1 pr:2'), vowels: L('e:10 a:8 o:7 i:6 u:3 y:1'), consonants: L('n:7 r:7 t:6 s:6 l:5 d:5 m:4 h:3 b:3 c:3 w:3 j:2 g:2 k:2 th:2 sh:1 ck:1 st:1 ph:1'),
      shapes: S('CVC:10 CV:5 CCVC:3 VC:2 CVCC:2'), lengths: N('1:4 2:6 3:2'), forbid: ['hh', 'ww', 'jj', 'kk'], maxConsonants: 3, maxVowels: 2,
      female: L('a:3 ie:2 y:2 ine:1'), last: 'same', suffixes: L('son:4 ton:3 ley:2 ford:2 wood:1 field:1 er:2'), suffixChance: 0.35 }),
    japanese: P({ name: 'Japanese', vowels: L('a i u e o'), consonants: L('k s t n h m y r w g z d b'), syllables: L(kana), useSyllables: true,
      lengths: N('2:5 3:6 4:2'), forbid: ['yi', 'ye', 'wu', 'wi', 'we'], maxConsonants: 1, maxVowels: 2, male: L('ro:2 ta:2 ki:2 o:1'), female: L('ko:3 mi:3 na:2 e:1'), last: 'same' }),
    fantasy: P({ name: 'Fantasy with \'', vowels: L('a:8 e:6 i:5 o:5 u:3 y:2'), consonants: L('r:6 l:5 n:5 th:3 k:4 z:3 v:3 s:4 d:3 x:1 q:1 dr:1'),
      shapes: S('CV:8 CVC:5 V:2 VC:2'), lengths: N('2:5 3:5 4:1'), sep: "'", sepChance: 0.3, maxConsonants: 2, maxVowels: 2, titles: L('the Bold:2 the Wanderer:1 of the Ash Hills:1 Stormborn:1'), titleChance: 0.15 }),
    elvish: P({ name: 'Elvish', codas: 'n l r s th', vowels: L('a:8 e:9 i:9 o:4 ae:2 ie:2'), consonants: L('l:9 r:7 n:7 th:4 s:4 d:3 v:3 f:2 m:3 g:2'),
      shapes: S('CV:10 V:3 CVC:4'), lengths: N('2:3 3:6 4:3'), endLetters: 'nlrseia', maxConsonants: 2, maxVowels: 2, allowDouble: false,
      suffixes: L('iel:4 wen:3 dil:2 las:2 ion:2 ith:2'), suffixChance: 0.4 }),
    orcish: P({ name: 'Orcish', vowels: L('a:6 u:7 o:6 i:2'), consonants: L('g:8 r:8 k:7 z:5 t:4 d:4 sh:3 gr:3 kr:3 b:3 m:2 zz:2'),
      shapes: S('CVC:10 CV:3 CCVC:3'), lengths: N('1:4 2:6 3:2'), sep: '-', sepChance: 0.2, maxConsonants: 3, maxVowels: 1, suffixes: L('gash:3 nak:2 ug:2 rok:2 zug:1'), suffixChance: 0.35 }),
    latin: P({ name: 'Latin / Roman', codas: 'n s r l x m t c', clusters: L('pr:2 tr:2 cr:2 pl:1 cl:1 gr:1 fl:1'), vowels: L('a:8 i:8 u:7 e:6 o:5'), consonants: L('r:7 t:7 s:7 c:6 l:5 n:5 m:5 v:4 p:3 d:3 g:2 x:1 qu:1'),
      shapes: S('CV:10 CVC:6 V:2'), lengths: N('2:4 3:6 4:2'), maxConsonants: 2, maxVowels: 2, male: L('us:8 ius:4 o:2'), female: L('a:8 ia:5 ina:2'), last: 'same' }),
    norse: P({ name: 'Norse', affixOn: 'last', clusters: L('sk:3 st:2 gr:2 br:2 kr:1 fr:1 hr:1 sv:1 tr:1'), vowels: L('a:7 e:6 i:6 o:5 u:4 y:2 ø:1'), consonants: L('r:9 g:6 k:5 t:5 s:5 d:5 l:5 n:5 h:4 b:3 v:3 f:3 j:2 th:2 sk:1'),
      shapes: S('CVC:10 CV:4 CCVC:3 VC:2'), lengths: N('1:3 2:6 3:2'), maxConsonants: 3, maxVowels: 2, male: L('r:5 ar:3 ulf:2 bjorn:1'), female: L('a:5 rid:3 dis:2 hild:2'),
      last: 'same', suffixes: L('son:5:m sen:2:m dottir:5:f'), suffixChance: 0.5 }),
    arabic: P({ name: 'Arabic-like', codas: 'n m r l s d b k h', vowels: L('a:12 i:8 u:6 ee:2 oo:1'), consonants: L('m:6 h:6 r:6 s:6 l:5 n:5 d:5 b:4 k:3 kh:3 q:2 f:3 j:3 z:3 t:4 y:3'),
      shapes: S('CV:8 CVC:8 V:1'), lengths: N('2:6 3:5 1:1'), maxConsonants: 2, maxVowels: 2, female: L('a:6 ah:5 ira:2'), prefixes: L('al-:5 ibn :2 abu :1'), prefixChance: 0.25, last: 'same' }),
    nahuatl: P({ name: 'Nahuatl / Mesoamerican', codas: 'n tl tz x c l', vowels: L('a:10 i:7 o:7 e:5 u:2'), consonants: L('tl:8 tz:5 x:5 c:5 m:5 n:5 p:4 t:5 ch:4 qu:4 y:3 hu:4 l:3 z:3'),
      shapes: S('CV:10 CVC:4 V:2'), lengths: N('2:4 3:6 4:3'), maxConsonants: 2, maxVowels: 2, suffixes: L('tl:5 co:4 can:2 tzin:2 pan:2'), suffixChance: 0.4 }),
    chinese: P({ name: 'Chinese-like', syllables: L('li wang zhang liu chen yang huang zhao wu zhou xu sun ma zhu hu guo he lin gao luo wei fang hua jun ming xiao mei ling yu qing'), useSyllables: true,
      vowels: L('a e i o u'), consonants: L('zh ch sh x q j l w y m n h g'), lengths: N('1:3 2:7'), sep: ' ', sepChance: 0, maxConsonants: 2, maxVowels: 3, last: 'same' }),
    robot: P({ name: 'Robot / serial', shapes: S('LL-D:4 LLL-DD:4 L-DDD:2 LL-DDD:2 Unit_DDD:1'), lengths: N('1:1'), capitalize: false, maxConsonants: 0, maxVowels: 0 }),
    russian: P({ name: 'Russian', clusters: L('st:3 pr:3 kr:2 tr:2 sl:2 vl:2 zv:1 gr:2 br:2 dm:1'), vowels: L('a:10 o:9 e:7 i:8 u:3 y:2'), consonants: L('v:5 k:6 l:6 m:5 n:7 r:7 s:6 t:6 d:5 g:3 b:3 p:3 zh:2 sh:2 ch:2 sl:1 vl:1 str:1'),
      shapes: S('CV:10 CVC:6 CCV:3'), lengths: N('2:6 3:5'), maxConsonants: 3, maxVowels: 2, male: L('ei:2 ii:3 an:2 or:1 im:1'), female: L('a:6 ia:4 ina:2'),
      last: 'russianLast' }),
    russianLast: P({ name: 'Russian last names', clusters: L('st:2 pr:2 kr:2 sl:1 vl:1 gr:1'), shapesNote: '', vowels: L('a:10 o:9 e:7 i:8 u:3'), consonants: L('v:5 k:6 l:6 m:5 n:7 r:7 s:6 t:6 d:5 g:3 b:3 p:3 zh:2 sh:2'),
      shapes: S('CV:10 CVC:6'), lengths: N('2:6 3:3'), maxConsonants: 2, maxVowels: 2, male: L('ov:6 ev:3 in:3 sky:1'), female: L('ova:6 eva:3 ina:3 skaya:1') }),
  };
})();
