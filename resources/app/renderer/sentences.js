// THE SENTENCE MAKER: the name maker, for texts. Patterns with pools of words inside ("{Ls} come from {place}. They {do}."),
// in English and Spanish at once: every word is written in both, and one roll picks the same one in both languages.
//   {pool}          a word of that pool            {pool:2}   another one of the same pool
//   {pool|o|a}      Spanish endings that follow the word last picked from the pool (male | female)
//   {L} {Ls}        the name of the thing, and its plural (given by whoever asks)
//   [PAWN_nameDef]  the game's own words: left as they are
// Used by the race maker (descriptions, backstories), by the ✍ button next to every description, and by the other makers.
// The words that come with it: sentencedata.js. Yours: <project>\Art\sentences.json (a work file, never copied to the game).
'use strict';

const SENT = {
  POOLS: SENTDATA.POOLS, KINDS: SENTDATA.KINDS, mine: null, mineOf: null,
  // "english = español :f #tag,tag *2"  ->  { en, es, g, tags, w }     (g: m f mp fp, w: weight)
  parse(line) {
    const m = /^(.*?)\s=\s(.*?)(?:\s:(m|f|mp|fp))?(?:\s#([\w,]+))?(?:\s\*([\d.]+))?$/.exec(line.trim());
    if (!m) return { en: line.trim(), es: line.trim(), g: 'm', tags: [], w: 1 };
    return { en: m[1].trim(), es: m[2].trim(), g: m[3] || 'm', tags: (m[4] || '').split(',').filter(Boolean), w: +(m[5] || 1) };
  },
  line(x) { return `${x.en} = ${x.es}${x.g && x.g !== 'm' ? ' :' + x.g : ''}${x.tags?.length ? ' #' + x.tags.join(',') : ''}${x.w && x.w !== 1 ? ' *' + x.w : ''}`; },
  file() { return `${S.project}\\Art\\sentences.json`; },
  async load() {
    if (SENT.mine && SENT.mineOf === S.project) return SENT.mine;
    SENT.mineOf = S.project; SENT.mine = { pools: {}, kinds: {} };
    try { if (S.project && await api.exists(SENT.file())) SENT.mine = Object.assign(SENT.mine, JSON.parse(await api.read(SENT.file()))); } catch (e) { }
    return SENT.mine;
  },
  save() { return S.project ? api.write(SENT.file(), JSON.stringify(SENT.mine, null, 1)) : null; },
  // the words of a pool / the patterns of a kind: yours replace the ones that come with the Studio
  pool(name) { const l = SENT.mine?.pools?.[name] || SENT.POOLS[name]; return (l || []).map(x => typeof x === 'string' ? SENT.parse(x) : x); },
  texts(kind) { const l = SENT.mine?.kinds?.[kind] || SENT.KINDS[kind]?.texts; return (l || []).map(x => typeof x === 'string' ? SENT.parse(x) : x); },
  poolNames() { return [...new Set([...Object.keys(SENT.POOLS), ...Object.keys(SENT.mine?.pools || {})])]; },

  /** One text in both languages. ctx: { rnd, theme (Map of TAGS), vars: { L: 'morvask' or [en, es] } }. */
  make(kind, ctx = {}) {
    const rnd = ctx.rnd || Math.random;
    const p = SENT.pick(SENT.texts(kind), ctx, rnd);
    return p ? SENT.fill(p, ctx, rnd) : { en: '', es: '' };
  },
  // words that fit the theme are more likely; a word with tags the theme does not have is less so
  pick(list, ctx, rnd, used) {
    let l = list.filter(x => !used || !used.has(x.en));
    if (!l.length) l = list;
    return NameGen.pickW(l.map(x => ({ x, w: x.w * (!ctx.theme?.size || !x.tags.length ? 1 : 0.15 + 4 * TAGS.fit(x.tags, ctx.theme)) })), rnd)?.x;
  },
  fill(pat, ctx, rnd) {
    const got = new Map(), used = new Map(), last = new Map(), vars = ctx.vars || {};
    const word = (key) => {
      const [name] = key.split(':');
      if (!got.has(key)) {
        const l = SENT.pool(name);
        if (!l.length) got.set(key, { en: '{' + key + '}', es: '{' + key + '}', g: 'm' });
        else {
          if (!used.has(name)) used.set(name, new Set());
          const x = SENT.pick(l, ctx, rnd, used.get(name));
          used.get(name).add(x.en);
          got.set(key, { g: x.g, en: go(x.en, 0), es: go(x.es, 1) });
        }
      }
      last.set(name, got.get(key));
      return got.get(key);
    };
    const go = (s, i, d = 0) => s.replace(/\{([^{}]+)\}/g, (all, k) => {
      const parts = k.split('|');
      if (parts.length === 3) { const w = last.get(parts[0].split(':')[0]) || word(parts[0]); return /^f/.test(w.g || 'm') ? parts[2] : parts[1]; }
      if (vars[k] !== undefined) return Array.isArray(vars[k]) ? vars[k][i] : vars[k];
      if (/^PAWN|^[A-Z]+_/.test(k) || d > 6) return all;
      return word(k)[i ? 'es' : 'en'];
    });
    const tidy = (s) => s.replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').replace(/\ba el\b/g, 'al').replace(/\bde el\b/g, 'del')
      .replace(/(^|[.!?…]\s+|["“])([a-záéíóúñü])/g, (a, b, c) => b + c.toUpperCase()).trim();
    const en = tidy(go(pat.en, 0)).replace(/\b([Aa]) (?=[aeiouAEIOU])/g, '$1n ');   // "a ash hill" -> "an ash hill"
    return { en, es: tidy(go(pat.es, 1)) };
  },
  many(kind, n, ctx = {}) { const out = [], seen = new Set(); for (let i = 0; i < n * 12 && out.length < n; i++) { const x = SENT.make(kind, ctx); if (x.en && !seen.has(x.en)) { seen.add(x.en); out.push(x); } } return out; },
  // which kind of text fits the selected def
  kindOf(tag, builderKind) {
    if (tag === 'BackstoryDef') return /<slot>Childhood/.test(Builder.text || '') ? 'childhood' : 'adulthood';
    return { XenotypeDef: 'race', GeneDef: 'gene', FactionDef: 'faction', IncidentDef: 'letter', ScenarioDef: 'start' }[tag] || ({ animal: 'animal', race: 'race' }[builderKind]) || 'weapon';
  },

  // ---------------------------------------------------------------- writing it: English in the def, Spanish in Languages
  /** { 'Def.field': 'español' }: into the files the Translate tab uses. Returns how many it found. */
  async setSpanish(map) {
    if (typeof Translate === 'undefined' || !Object.keys(map).length) return 0;
    const keepLang = Translate.lang, keepRows = Translate.rows;
    try {
      Translate.lang = AutoTr.LANG;
      const [rows, done] = await Promise.all([Translate.collect(), Translate.existing()]);
      let n = 0;
      for (const r of rows) { r.tr = done.get(r.key) ?? done.get(r.old) ?? ''; const x = map[r.alt] ?? map[r.old] ?? (r.shifted ? undefined : map[r.key]); if (x) { r.tr = x; n++; } }
      if (n) { Translate.rows = rows; await AutoTr.write(rows); }
      return n;
    } finally { Translate.lang = keepLang; Translate.rows = keepRows; }
  },

  // ---------------------------------------------------------------- the window
  /** Opens the maker. opts: { kind, vars, theme, onPick({en, es}) }. */
  async open(opts = {}) {
    await SENT.load();
    document.getElementById('sentWin')?.remove();
    const back = el('div', 'mkback'); back.id = 'sentWin';
    const box = el('div', 'mkwin sentwin'); back.appendChild(box);
    const st = { kind: opts.kind || 'race', theme: opts.theme || '', edit: false };
    const vars = Object.assign({ L: 'morvask', Ls: 'morvasks', GOOD: '', BAD: '', EFFECT: ['are hard to forget', 'es difícil de olvidar'] }, opts.vars || {});
    const close = () => back.remove();
    const draw = () => {
      box.innerHTML = '';
      const h = el('div', 'mkhead'); h.append(el('b', '', '✍ ' + PX.tx('Sentence maker', 'Creador de frases')), el('span', 'spacer'));
      const x = el('button', 'mini', '✕'); x.dataset.key = 'sm#close'; x.onclick = close; h.appendChild(x);
      const top = el('div', 'mktop');
      top.append(PX.sel(Object.keys(SENT.KINDS).map(k => [k, Builder.tx(SENT.KINDS[k].t)]), st.kind, 'sm#kind', (v) => { st.kind = v; draw(); }), el('span', 'small dim', PX.tx('theme', 'tema')),
        PX.txt(st.theme, PX.tx('swamp, fungus', 'pantano, hongos'), 'sm#theme', (v) => { st.theme = v; draw(); }, '170px'));
      const roll = el('button', 'primary', '🎲 ' + PX.tx('Roll', 'Tirar')); roll.dataset.key = 'sm#roll'; roll.onclick = () => fill(); top.appendChild(roll);
      const ed = el('button', st.edit ? 'active' : '', '✎ ' + PX.tx('Patterns and words', 'Patrones y palabras')); ed.dataset.key = 'sm#edit'; ed.onclick = () => { st.edit = !st.edit; draw(); }; top.appendChild(ed);
      const list = el('div', 'sentlist');
      box.append(h, top, list);
      const fill = () => {
        list.innerHTML = '';
        for (const s of SENT.many(st.kind, 8, { theme: TAGS.theme(st.theme), vars })) {
          const c = el('div', 'sentcard'); c.append(el('div', '', S.lang === 'es' ? s.es : s.en), el('div', 'small dim', S.lang === 'es' ? s.en : s.es));
          c.onclick = async () => {
            if (opts.onPick) { close(); await opts.onPick(s); return; }
            try { await navigator.clipboard.writeText(S.lang === 'es' ? s.es : s.en); } catch (e) { }
            $('stLibrary').textContent = PX.tx('Copied.', 'Copiado.');
          };
          list.appendChild(c);
        }
      };
      fill();
      if (st.edit) box.appendChild(SENT.editor(st, fill));
      else box.appendChild(el('div', 'small dim', opts.onPick ? PX.tx('Click a text: it goes into your thing in English, and its Spanish into the translation at the same time.', 'Haz clic en un texto: va a tu cosa en inglés, y su español a la traducción a la vez.') : PX.tx('Click a text to copy it.', 'Haz clic en un texto para copiarlo.')));
    };
    draw();
    back.onmousedown = (e) => { if (e.target === back) close(); };
    back.tabIndex = -1; back.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    document.body.appendChild(back); back.focus();
    return back;
  },
  // the patterns of this kind and the words of the pools they use, as plain lines you can change
  editor(st, again) {
    const box = el('div', 'sentedit');
    const redraw = () => box.replaceWith(SENT.editor(st, again));
    const area = (lines, key, onCh, h) => { const a = el('textarea'); a.value = lines.join('\n'); a.dataset.key = key; a.style.height = h; a.spellcheck = false; a.onchange = async () => { onCh(a.value.split('\n').map(s => s.trim()).filter(Boolean)); await SENT.save(); again(); }; return a; };
    box.appendChild(el('div', 'stsub', PX.tx('Patterns: one per line, English = Spanish  (*2 at the end: twice as likely)', 'Patrones: uno por línea, inglés = español  (*2 al final: el doble de probable)')));
    box.appendChild(area(SENT.texts(st.kind).map(SENT.line), 'sm#patterns', (l) => { SENT.mine.kinds[st.kind] = l; }, '110px'));
    const names = new Set();
    const look = (s, d = 0) => { for (const m of s.matchAll(/\{([a-z]\w*)/g)) if (!names.has(m[1]) && SENT.pool(m[1]).length && d < 4) { names.add(m[1]); SENT.pool(m[1]).forEach(w => look(w.en, d + 1)); } };
    SENT.texts(st.kind).forEach(x => look(x.en + x.es));
    st.pool = st.pool && SENT.poolNames().includes(st.pool) ? st.pool : [...names][0];
    const r = el('div', 'whrow');
    r.append(el('span', 'small', PX.tx('words of the pool', 'palabras del grupo')), PX.sel(SENT.poolNames().map(n => [n, (names.has(n) ? '● ' : '') + n]), st.pool || '', 'sm#pool', (v) => { st.pool = v; redraw(); }));
    const nw = el('button', 'mini', '＋ ' + PX.tx('new pool', 'grupo nuevo')); nw.dataset.key = 'sm#newPool';
    nw.onclick = async () => {
      const i = el('input'); i.type = 'text'; i.placeholder = 'weather';
      const n = await Builder.modal(PX.tx('Name of the pool (one word, small letters)', 'Nombre del grupo (una palabra, minúsculas)'), i, [[t('bld.create'), () => i.value.trim().toLowerCase().replace(/[^a-z0-9]/g, ''), 'primary'], [t('bld.cancel'), null]]);
      if (n && !SENT.pool(n).length) { SENT.mine.pools[n] = ['word = palabra']; await SENT.save(); st.pool = n; redraw(); }
    };
    const re = el('button', 'mini', PX.tx("back to the Studio's own", 'volver a los del Studio')); re.dataset.key = 'sm#reset';
    re.onclick = async () => { delete SENT.mine.kinds[st.kind]; if (st.pool && SENT.POOLS[st.pool]) delete SENT.mine.pools[st.pool]; await SENT.save(); redraw(); again(); };
    r.append(nw, re); box.appendChild(r);
    if (st.pool) box.appendChild(area(SENT.pool(st.pool).map(SENT.line), 'sm#words', (l) => { SENT.mine.pools[st.pool] = l; }, '150px'));
    box.appendChild(el('div', 'small dim', PX.tx('{place} = a word of the pool "place"; {place:2} = another one. After a word: :f :mp :fp = Spanish gender and number, #fire,dark = for themes, *2 = more likely. In Spanish {place|o|a} gives the ending. {L} and {Ls} are the name and its plural.',
      '{place} = una palabra del grupo "place"; {place:2} = otra. Después de una palabra: :f :mp :fp = género y número en español, #fire,dark = para los temas, *2 = más probable. En español {place|o|a} da la terminación. {L} y {Ls} son el nombre y su plural.')));
    return box;
  },
};
