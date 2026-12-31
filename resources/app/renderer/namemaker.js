// The "🎲 Procedural name maker" section of a name list's panel (the generator itself is namegen.js).
// The rule set of each name list is kept in <project>\Art\names\<defName>.json (a work file, never copied to the game) and
// can be exported / imported as .rmsnames files to reuse in other lists or mods.
'use strict';

const NameMaker = {
  models: {}, results: [],
  file(def) { return `${S.project}\\Art\\names\\${def}.json`; },
  async model(def) {
    if (NameMaker.models[def]) return NameMaker.models[def];
    let m = null;
    try { if (await api.exists(NameMaker.file(def))) m = JSON.parse(await api.read(NameMaker.file(def))); } catch (e) { }
    return (NameMaker.models[def] = Object.assign(NameGen.blank(), JSON.parse(JSON.stringify(NameGen.PRESETS.spanish)), m || {}));
  },
  saveSoon(def) { clearTimeout(NameMaker.t); NameMaker.t = setTimeout(() => api.write(NameMaker.file(def), JSON.stringify(NameMaker.models[def], null, 1)), 400); },
  sets(m) { return Object.assign({}, NameGen.PRESETS, m.lastSet ? { custom: m.lastSet } : {}); },

  async section(card) {
    const def = Builder.node?.defName;
    if (!def) return;   // drawn while nothing is selected (the panel redraws once a list is chosen)
    const box = el('details', 'nmmaker'); box.open = !!NameMaker.open;
    box.ontoggle = () => { NameMaker.open = box.open; };
    box.appendChild(el('summary', '', t('nmk.title')));
    const body = el('div', 'nmkbody'); box.appendChild(body);
    card.appendChild(box);
    const m = await NameMaker.model(def);
    NameMaker.draw(body, def, m);
  },
  draw(body, def, m) {
    body.innerHTML = '';
    const changed = (redraw) => { NameMaker.saveSoon(def); if (redraw) NameMaker.draw(body, def, m); };
    const row = (label, ...w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); body.appendChild(r); return r; };
    const sec = (title) => body.appendChild(el('div', 'stsub', title));
    const num = (v, k, onCh, step, wdt) => { const i = el('input'); i.type = 'number'; i.step = step || '1'; i.value = v; i.style.width = wdt || '60px'; i.dataset.key = 'nmk#' + k; i.onchange = () => onCh(+i.value); return i; };
    const txt = (v, k, onCh, wdt, ph) => { const i = el('input'); i.type = 'text'; i.value = v ?? ''; i.style.width = wdt || '120px'; i.placeholder = ph || ''; i.dataset.key = 'nmk#' + k; i.onchange = () => onCh(i.value); return i; };
    // a list of {t|s|n, w} as chips with a weight each, ✕ to remove, an input to add
    const chips = (list, field, k, ph, gendered) => {
      const b = el('div', 'bchips');
      list.forEach((x, i) => {
        const ch = el('span', 'bchip on nmkchip');
        ch.appendChild(el('b', '', String(x[field]) + (x.g ? (x.g === 'f' ? ' ♀' : ' ♂') : '')));
        const w = el('input'); w.type = 'number'; w.step = 'any'; w.value = x.w ?? 1; w.title = t('nmk.weight'); w.dataset.key = `nmk#${k}#${i}`;
        w.onchange = () => { x.w = +w.value; changed(); };
        const rm = el('button', 'mini fdel', '×'); rm.onclick = () => { list.splice(i, 1); changed(true); };
        ch.append(w, rm); b.appendChild(ch);
      });
      const add = el('input'); add.type = 'text'; add.placeholder = ph; add.style.width = '90px'; add.dataset.key = `nmk#${k}#add`;
      add.onchange = () => {
        for (const part of add.value.split(/[ ,]+/).filter(Boolean)) {
          const [v, w, g] = part.split(':');
          const item = { [field]: field === 'n' ? +v : v, w: +(w || 1) }; if (gendered && g) item.g = g;
          if (!list.some(o => o[field] === item[field])) list.push(item);
        }
        changed(true);
      };
      b.appendChild(add);
      return b;
    };
    // start from a preset or learn from examples
    const pre = el('select'); pre.dataset.key = 'nmk#preset';
    pre.appendChild(opt('', t('nmk.presetPick')));
    for (const [k, p] of Object.entries(NameGen.PRESETS)) if (k !== 'russianLast') pre.appendChild(opt(k, p.name));
    pre.onchange = () => { if (!pre.value) return; const keep = { learnedFrom: m.learnedFrom }; Object.keys(m).forEach(k => delete m[k]); Object.assign(m, NameGen.blank(), JSON.parse(JSON.stringify(NameGen.PRESETS[pre.value])), keep); changed(true); };
    row(t('nmk.preset'), pre);
    const ex = el('textarea'); ex.rows = 2; ex.style.width = '100%'; ex.placeholder = 'pazu, nani, mau, kite, ori, gura, ami, copo, tuma, alei'; ex.value = (m.learnedFrom || []).join(', '); ex.dataset.key = 'nmk#examples';
    const learn = el('button', 'mini', t('nmk.learn')); learn.dataset.key = 'nmk#learn';
    learn.onclick = () => { const names = ex.value.split(/[,\n]+/).map(s => s.trim()).filter(Boolean); if (names.length < 2) return; const l = NameGen.learn(names); Object.keys(m).forEach(k => delete m[k]); Object.assign(m, l); changed(true); };
    sec(t('nmk.learnTitle')); body.append(ex, learn, el('div', 'small dim', t('nmk.learnHelp')));
    // letters and syllables
    sec(t('nmk.letters'));
    row(t('nmk.vowels'), chips(m.vowels, 't', 'vowels', '+ a e…'));
    row(t('nmk.consonants'), chips(m.consonants, 't', 'consonants', '+ m ch…'));
    row(t('nmk.clusters'), chips(m.clusters, 't', 'clusters', '+ br st…'));
    row(t('nmk.codas'), txt(m.codas, 'codas', (v) => { m.codas = v.trim(); changed(); }, '140px', 'n s r l'));
    const useS = el('input'); useS.type = 'checkbox'; useS.checked = !!m.useSyllables; useS.dataset.key = 'nmk#useSyllables'; useS.onchange = () => { m.useSyllables = useS.checked; changed(); };
    row(t('nmk.syllables'), chips(m.syllables, 't', 'syllables', '+ ka shi…'));
    row(t('nmk.useSyllables'), useS);
    sec(t('nmk.shapeTitle'));
    row(t('nmk.shapes'), chips(m.shapes, 's', 'shapes', '+ CV CVC…'));
    row(t('nmk.lengths'), chips(m.lengths, 'n', 'lengths', '+ 2 3…'));
    row(t('nmk.startShapes'), txt(m.startShapes, 'startShapes', (v) => { m.startShapes = v; changed(); }, '120px', 'CV,V'), el('span', 'small', t('nmk.endShapes')), txt(m.endShapes, 'endShapes', (v) => { m.endShapes = v; changed(); }, '120px', 'CV'));
    row(t('nmk.startLetters'), txt(m.startLetters, 'startLetters', (v) => { m.startLetters = v; changed(); }, '120px', 'any'), el('span', 'small', t('nmk.endLetters')), txt(m.endLetters, 'endLetters', (v) => { m.endLetters = v; changed(); }, '120px', 'aeions'));
    sec(t('nmk.cleanTitle'));
    row(t('nmk.forbid'), txt(m.forbid.join(', '), 'forbid', (v) => { m.forbid = v.split(/[ ,]+/).filter(Boolean); changed(); }, '200px', 'kk, aa'));
    row(t('nmk.maxC'), num(m.maxConsonants, 'maxConsonants', (v) => { m.maxConsonants = v; changed(); }), el('span', 'small', t('nmk.maxV')), num(m.maxVowels, 'maxVowels', (v) => { m.maxVowels = v; changed(); }));
    const dbl = el('input'); dbl.type = 'checkbox'; dbl.checked = m.allowDouble !== false; dbl.dataset.key = 'nmk#allowDouble'; dbl.onchange = () => { m.allowDouble = dbl.checked; changed(); };
    row(t('nmk.double'), dbl);
    row(t('nmk.sep'), txt(m.sep, 'sep', (v) => { m.sep = v || "'"; changed(); }, '40px'), el('span', 'small', t('nmk.chance')), num(m.sepChance, 'sepChance', (v) => { m.sepChance = v; changed(); }, '0.05'));
    sec(t('nmk.affixTitle'));
    row(t('nmk.prefixes'), chips(m.prefixes, 't', 'prefixes', '+ al- mac…', true), el('span', 'small', t('nmk.chance')), num(m.prefixChance, 'prefixChance', (v) => { m.prefixChance = v; changed(); }, '0.05'));
    row(t('nmk.suffixes'), chips(m.suffixes, 't', 'suffixes', '+ son:3:m…', true), el('span', 'small', t('nmk.chance')), num(m.suffixChance, 'suffixChance', (v) => { m.suffixChance = v; changed(); }, '0.05'));
    const on = el('select'); on.dataset.key = 'nmk#affixOn'; for (const o of ['both', 'first', 'last']) on.appendChild(opt(o, t('nmk.on.' + o))); on.value = m.affixOn || 'both'; on.onchange = () => { m.affixOn = on.value; changed(); };
    row(t('nmk.affixOn'), on);
    row(t('nmk.male'), chips(m.male, 't', 'male', '+ o io…'));
    row(t('nmk.female'), chips(m.female, 't', 'female', '+ a ia…'));
    row(t('nmk.titles'), chips(m.titles, 't', 'titles', '+ the Bold…'), el('span', 'small', t('nmk.chance')), num(m.titleChance, 'titleChance', (v) => { m.titleChance = v; changed(); }, '0.05'));
    const last = el('select'); last.dataset.key = 'nmk#last';
    last.appendChild(opt('', t('nmk.lastNone'))); last.appendChild(opt('same', t('nmk.lastSame')));
    for (const [k, p] of Object.entries(NameGen.PRESETS)) last.appendChild(opt(k, p.name));
    last.value = m.last || ''; last.onchange = () => { m.last = last.value || null; changed(); };
    row(t('nmk.last'), last);
    const cap = el('input'); cap.type = 'checkbox'; cap.checked = m.capitalize !== false; cap.dataset.key = 'nmk#capitalize'; cap.onchange = () => { m.capitalize = cap.checked; changed(); };
    row(t('nmk.capitalize'), cap);
    // generate X names
    sec(t('nmk.generateTitle'));
    const count = num(NameMaker.count || 20, 'count', (v) => { NameMaker.count = v; }, '1');
    const gen = el('select'); gen.dataset.key = 'nmk#gender'; for (const g of ['', 'male', 'female']) gen.appendChild(opt(g, t('nmk.g.' + (g || 'any')))); gen.value = NameMaker.gender || '';
    gen.onchange = () => { NameMaker.gender = gen.value; };
    const go = el('button', 'primary mini', t('nmk.generate')); go.dataset.key = 'nmk#generate';
    const out = el('div', 'nmkout');
    go.onclick = () => { NameMaker.results = NameGen.generate(m, Math.max(1, Math.min(500, +count.value || 20)), { gender: gen.value || undefined, sets: NameMaker.sets(m) }); NameMaker.drawResults(out, def); };
    row(t('nmk.howMany'), count, gen, go);
    body.appendChild(out);
    if (NameMaker.results.length) NameMaker.drawResults(out, def);
    // endless grammar + files
    sec(t('nmk.useTitle'));
    // endless rules for the whole name, or only for one part of the list's patterns ([place] in "New [place]")
    const into = el('select'); into.dataset.key = 'nmk#into';
    const mdl0 = NamesUI.parse(NamesUI.lines());
    into.appendChild(opt('', t('nmk.wholeName')));
    for (const k of [...mdl0.parts.keys()].filter(k => !NameMaker.helper(k))) into.appendChild(opt(k, '[' + k + ']'));
    into.value = NameMaker.into && [...into.options].some(o => o.value === NameMaker.into) ? NameMaker.into : (mdl0.parts.has('place') ? 'place' : '');
    into.onchange = () => { NameMaker.into = into.value; };
    const gram = el('button', 'mini', t('nmk.grammar')); gram.dataset.key = 'nmk#grammar'; gram.onclick = () => NameMaker.writeGrammar(def, m, gen.value || undefined, into.value || undefined);
    const exp = el('button', 'mini', t('nmk.export')); exp.dataset.key = 'nmk#export'; exp.onclick = () => NameMaker.exportSet(m);
    const imp = el('button', 'mini', t('nmk.import')); imp.dataset.key = 'nmk#import'; imp.onclick = async () => { const s = await NameMaker.importSet(); if (s) { Object.keys(m).forEach(k => delete m[k]); Object.assign(m, NameGen.blank(), s); changed(true); } };
    const b2 = el('div', 'bbtns'); b2.append(el('span', 'small', t('nmk.intoPart')), into, gram, exp, imp); body.appendChild(b2);
    body.appendChild(el('div', 'small dim', t('nmk.useHelp')));
  },
  drawResults(out, def) {
    out.innerHTML = '';
    const grid = el('div', 'nmkres');
    for (const n of NameMaker.results) { const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.checked = true; c.value = n; l.append(c, ' ' + n); grid.appendChild(l); }
    const model = NamesUI.parse(NamesUI.lines());
    const part = el('select'); part.dataset.key = 'nmk#part';
    for (const k of [...model.parts.keys(), 'first', 'last', 'nick'].filter((v, i, a) => a.indexOf(v) === i)) part.appendChild(opt(k, '[' + k + ']'));
    const keep = el('button', 'mini', t('nmk.keep')); keep.dataset.key = 'nmk#keep';
    keep.onclick = async () => {
      const picked = [...grid.querySelectorAll('input:checked')].map(c => c.value);
      const mdl = NamesUI.parse(NamesUI.lines());
      if (!mdl.parts.has(part.value)) mdl.parts.set(part.value, []);
      const list = mdl.parts.get(part.value);
      for (const n of picked) if (!list.includes(n)) list.push(n);
      if (!mdl.patterns.length) mdl.patterns.push(`[${part.value}]`);
      await NamesUI.save(mdl);
      $('stLibrary').textContent = t('nmk.kept', { n: picked.length, p: part.value });
    };
    const none = el('button', 'mini', t('nmk.toggleAll')); none.onclick = () => { const all = [...grid.querySelectorAll('input')]; const on = !all.every(c => c.checked); all.forEach(c => c.checked = on); };
    const r = el('div', 'bbtns'); r.append(none, el('span', 'small', t('nmk.into')), part, keep);
    out.append(grid, r);
  },
  // the game invents names forever: the rules as its own grammar (and a women's list next to it when there are endings)
  // the grammar's own helper lists (syllables, letters…); written into a part they get that part's name in front
  HELPERS: ['syl_start', 'syl_mid', 'syl_end', 'CL', 'K', 'C', 'V', 'D', 'L', 'CU', 'VU', 'CLU', 'KU', 'prefix', 'suffix', 'ending', 'title'],
  helper(k) { return NameMaker.HELPERS.includes(k) || /_(syl_start|syl_mid|syl_end|CL|K|C|V|D|L|CU|VU|CLU|KU|prefix|suffix|ending|title)$/.test(k); },
  // grammar lines for part "key": r_name -> key, every helper k -> key_k (and their [k] uses)
  asPart(lines, key) {
    const ren = (k) => k === 'r_name' ? key : NameMaker.HELPERS.includes(k) ? key + '_' + k : k;
    return lines.map(l => l.replace(/^(\w+)/, (k) => ren(k)).replace(/->(.*)$/, (all, body) => '->' + body.replace(/\[(\w+)\]/g, (_, k) => '[' + ren(k) + ']')));
  },
  async writeGrammar(def, m, gender, key) {
    const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const g = NameGen.toGrammar(m, gender);
    if (key) {
      // only the part changes: its old words and old helper lists go, the patterns and other parts stay
      g.lines = NameMaker.asPart(g.lines, key);
      const mine = (l) => { const k = (/^\s*(\w+)/.exec(l) || [])[1]; return k === key || (k || '').startsWith(key + '_'); };
      const keep = NamesUI.lines().filter(l => !mine(l));
      await Builder.edit([{ op: 'raw', path: 'rulePack/rulesStrings', value: [...keep, ...g.lines].map(l => `<li>${x(l)}</li>`).join('') }]);
      $('stLibrary').textContent = t('nmk.grammarPart', { p: key }) + (g.approx.length ? ' ' + t('nmk.approx', { list: g.approx.map(a => t('nmk.ap.' + a)).join(', ') }) : '');
      return g;
    }
    await Builder.edit([{ op: 'raw', path: 'rulePack/rulesStrings', value: g.lines.map(l => `<li>${x(l)}</li>`).join('') }]);
    let extra = '';
    if (!gender && m.female.length) {
      const fdef = def + 'Female';
      if (!(Overview.nodes || []).some(n => n.defName === fdef)) {
        const fg = NameGen.toGrammar(m, 'female');
        await Builder.addDefs('Names', [`  <RulePackDef>\n    <defName>${fdef}</defName>\n    <rulePack>\n      <rulesStrings>\n${fg.lines.map(l => `        <li>${x(l)}</li>`).join('\n')}\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`]);
        await Builder.afterChange(def);
        extra = ' ' + t('nmk.femaleMade', { d: fdef });
      }
    }
    $('stLibrary').textContent = t('nmk.grammarDone') + (g.approx.length ? ' ' + t('nmk.approx', { list: g.approx.map(a => t('nmk.ap.' + a)).join(', ') }) : '') + extra;
    return g;
  },
  async exportSet(m) {
    const f = await api.saveFileDialog({ defaultPath: (m.name || 'names') + '.rmsnames', filters: [{ name: 'Name rules', extensions: ['rmsnames'] }] });
    if (f) await api.write(f, JSON.stringify(m, null, 1));
    return f;
  },
  async importSet(file) {
    file = file || await api.openFileDialog({ filters: [{ name: 'Name rules', extensions: ['rmsnames', 'json'] }] });
    if (!file) return null;
    try { return JSON.parse(await api.read(file)); } catch (e) { $('stLibrary').textContent = e.message; return null; }
  },
};
