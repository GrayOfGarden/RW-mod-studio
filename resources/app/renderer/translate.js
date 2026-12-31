// TRANSLATE workspace: every text of the mod's defs (labels, descriptions, job texts, letters, messages of rules…) next to
// its translation in the chosen language, saved the game's way: Languages/<language>/DefInjected/<DefType>/<file>.xml with
// keys like <BuilderTest_Sword.label> or <BuilderTest_Sick.stages.0.label>. Missing ones are marked; English can be copied
// as a start.
'use strict';

const Translate = {
  LANGS: ['Spanish (Español(Castellano))', 'SpanishLatin (Español(Latinoamérica))', 'Catalan (Català)', 'ChineseSimplified (简体中文)', 'ChineseTraditional (繁體中文)', 'Czech (Čeština)', 'Danish (Dansk)',
    'Dutch (Nederlands)', 'Estonian (Eesti)', 'Finnish (Suomi)', 'French (Français)', 'German (Deutsch)', 'Greek (Ελληνικά)', 'Hungarian (Magyar)', 'Italian (Italiano)', 'Japanese (日本語)', 'Korean (한국어)',
    'Norwegian (Norsk Bokmål)', 'Polish (Polski)', 'Portuguese (Português)', 'PortugueseBrazilian (Português Brasileiro)', 'Romanian (Română)', 'Russian (Русский)', 'Slovak (Slovenčina)', 'Swedish (Svenska)',
    'Turkish (Türkçe)', 'Ukrainian (Українська)', 'Vietnamese (tiếng Việt)'],
  // fields the game translates (and the Studio's own texts: messages, letters, tab texts…)
  FIELDS: new Set(['learnt', 'words', 'report', 'orderLabel', 'stashTitle', 'stashText', 'readLabel', 'readOn', 'summonLabel', 'dismissLabel', 'buttonLabel', 'backMessage', 'saysStart', 'message', 'messageOn', 'messageOff', 'saysGrown', 'saysSpread', 'saysNew', 'saysNewText', 'saysGrows', 'saysCare', 'label', 'description', 'labelNoun', 'labelShort', 'labelPlural', 'labelMale', 'labelFemale', 'labelMechanoids', 'jobString', 'reportString', 'letterLabel', 'letterText',
    'text', 'customLabel', 'gerundLabel', 'pawnLabel', 'verb', 'gerund', 'baseDesc', 'title', 'titleShort', 'endMessage', 'pawnSingular', 'pawnsPlural', 'leaderTitle', 'collectLabel',
    'emptyText', 'useLabel', 'beginLetter', 'beginLetterLabel', 'recoveryMessage', 'successfulText', 'labelTendedWell', 'labelTended', 'deathMessage', 'formatString', 'ingestCommandString', 'ingestReportString', 'successfullyRemovedHediffMessage']),
  lang: null, rows: [], filter: '', of: null, ofFor: null,      // of = the mod whose texts are shown (null: this project)
  onShow() { Translate.lang = Translate.lang || S.settings?.translateLang || (S.lang === 'es' ? Translate.LANGS[0] : Translate.LANGS[10]); Translate.load(); },
  // every text of the project's Defs files
  RULE: /^\s*(physical_description_root->)\s*([\s\S]+)$/,
  async collect(of) {
    let files, rows = [];
    if (!of) files = (await api.list(S.project + '\\Defs', '.xml')).filter(f => !/[\\/]Languages[\\/]/i.test(f));
    else {
      // the files the game reads of that mod (a file of a later folder takes the place of the same one before), and the texts of its C# (Keyed)
      const by = new Map(), keyed = new Map(); for (const d of await api.brain('modFolders', { packageId: of })) { for (const f of await api.list(d + '\\Defs', '.xml').catch(() => [])) by.set(f.slice(d.length).toLowerCase(), f); for (const f of await api.list(d + '\\Languages\\English\\Keyed', '.xml').catch(() => [])) keyed.set(f.slice(d.length).toLowerCase(), f); }
      files = [...by.values()]; const seen = new Set();
      for (const f of keyed.values()) try { for (const c of new DOMParser().parseFromString(await api.read(f), 'text/xml').documentElement?.children || []) if (c.textContent.trim() && !seen.has(c.tagName)) { seen.add(c.tagName); rows.push({ key: c.tagName, type: 'Keyed', file: f.split(/[\\/]/).pop(), en: c.textContent.trim() }); } } catch (e) { }
    }
    for (const f of files) {
      let doc, raw = ''; try { raw = await api.read(f); doc = new DOMParser().parseFromString(raw, 'text/xml'); } catch (e) { continue; }
      const file = f.split(/[\\/]/).pop();
      for (const def of doc.documentElement?.children || []) {
        const dn = [...def.children].find(c => c.tagName === 'defName')?.textContent.trim();
        if (!dn || def.getAttribute('Abstract') === 'True') continue;
        const type = def.tagName;   // with its namespace: the game only finds the Studio's own types (RMS_X.StudioSetDef) by their whole name
        const from = rows.length;
        const walk = (e, path, old) => {
          const kids = [...e.children];
          kids.forEach((c, i) => {
            const name = c.tagName === 'li' ? String(kids.slice(0, i).filter(x => x.tagName === 'li').length) : c.tagName;
            const id = c.tagName === 'li' && (e.tagName === 'nodes' && /\.StoryDef$/.test(type) || e.tagName === 'steps' && /\.StudioRoutineDef$/.test(type)) ? [...c.children].find(x => x.tagName === 'id')?.textContent.trim() : null;   // a story node, or a step of a routine: by its id, so it survives moving them
            const p = path ? path + '.' + (id || name) : name, o = path ? (old ?? path) + '.' + name : name;
            if (c.children.length) walk(c, p, o);
            // a sentence of a rule pack (the plaque of a work of art): what is before the arrow is for the game, and stays out of the way
            else if (e.tagName === 'rulesStrings' && Translate.RULE.test(c.textContent)) { const m = Translate.RULE.exec(c.textContent.trim()); rows.push({ key: dn + '.' + p, type, file, en: m[2], pre: m[1] }); }
            else if (c.tagName !== 'li' && Translate.FIELDS.has(c.tagName) && c.textContent.trim() && !/\{[PN]\}/.test(c.textContent)) rows.push({ key: dn + '.' + p, type, file, en: c.textContent.trim(), old: o !== p ? dn + '.' + o : undefined });
          });
        };
        walk(def, '');
        await Translate.shift(raw, def, dn, rows.slice(from));
      }
    }
    return rows;
  },
  /** A list goes on where the one of the parent ends: the game counts the parent's entries first, so the third one of this file may be the seventh.
   *  alt = the same text by the kind of its part (Def.comps.CompUsable.useLabel), as the makers may write it. */
  async shift(raw, def, dn, rows) {
    const list = rows.map(r => [r, /^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*?)\.(\d+)(?=\.|$)/.exec(r.key.slice(dn.length + 1))]).filter(x => x[1]); if (!list.length) return;
    const at = (root, path) => path.split('.').reduce((e, n) => e && [...e.children].find(c => c.tagName === n), root), lis = (e) => e ? [...e.children].filter(c => c.tagName === 'li') : [];
    for (const [r, m] of list) { const c = lis(at(def, m[1]))[+m[2]]?.getAttribute('Class'); if (m[1] === 'comps' && c) r.alt = `${dn}.comps.${c.split('.').pop().replace(/^CompProperties_/, 'Comp')}${r.key.slice(dn.length + 1 + m[0].length)}`; }
    if (!def.getAttribute('ParentName')) return; const i = new RegExp(`<defName>\\s*${dn}\\s*</defName>`).exec(raw); if (!i) return;
    const got = await api.brain('mergedDef', { text: raw, offset: i.index + 3 }).catch(() => null); if (!got?.xml) return; const root = new DOMParser().parseFromString(got.xml, 'text/xml').documentElement, whole = [...(root?.children || [])].some(c => c.tagName === 'defName') ? root : root?.children[0]; if (!whole) return;
    for (const [r, m] of list) { const n = lis(at(whole, m[1])).length - lis(at(def, m[1])).length; if (n > 0) { r.old = r.old || r.key; r.shifted = true; r.key = `${dn}.${m[1]}.${+m[2] + n}${r.key.slice(dn.length + 1 + m[0].length)}`; } }
  },
  /** The texts of that mod which its author has already translated to this language. */
  async theirs(of) {
    const have = new Set(), names = [Translate.lang, Translate.lang.split(' ')[0]];
    for (const d of await api.brain('modFolders', { packageId: of })) for (const n of names) for (const f of await api.list(`${d}\\Languages\\${n}`, '.xml').catch(() => [])) try { for (const c of new DOMParser().parseFromString(await api.read(f), 'text/xml').documentElement?.children || []) if (c.textContent.trim() && c.textContent.trim() !== 'TODO') have.add(c.tagName); } catch (e) { }
    return have;
  },
  dir() { return `${S.project}\\Languages\\${Translate.lang}\\DefInjected`; },
  async existing() {
    const map = new Map();
    let files = []; try { files = await api.list(Translate.dir(), '.xml'); } catch (e) { }
    try { files.push(...await api.list(Translate.dir().replace(/DefInjected$/, 'Keyed'), '.xml')); } catch (e) { }
    for (const f of files) {
      try { const doc = new DOMParser().parseFromString(await api.read(f), 'text/xml'); for (const c of doc.documentElement?.children || []) map.set(c.tagName, /\.rulesStrings\.\d+$/.test(c.tagName) ? c.textContent.trim().replace(Translate.RULE, '$2') : c.textContent); } catch (e) { }
    }
    return map;
  },
  async load() {
    const box = $('translateBody');
    if (!box) return;
    if (!S.project) { box.innerHTML = `<div class="hint">${esc(t('ov.noProject'))}</div>`; return; }
    Translate.mods = (await AddonUI.addonMods()).map(m => ({ id: m.packageId, name: m.name })); if (Translate.ofFor !== S.project) { Translate.of = null; Translate.ofFor = S.project; }
    let [rows, done] = await Promise.all([Translate.collect(Translate.of), Translate.existing()]);
    // a project with no texts of its own that is an addon of a mod: a translation, opened again
    if (!Translate.of && !rows.length && Translate.mods.length === 1) { Translate.of = Translate.mods[0].id; rows = await Translate.collect(Translate.of); }
    Translate.has = 0; if (Translate.of) { const theirs = await Translate.theirs(Translate.of), n = rows.length; rows = rows.filter(r => done.has(r.key) || !theirs.has(r.key)); Translate.has = n - rows.length; }
    for (const r of rows) r.tr = done.get(r.key) ?? done.get(r.old) ?? '';
    Translate.rows = rows;
    Translate.render();
  },
  render() {
    const box = $('translateBody');
    box.innerHTML = '';
    const top = el('div', 'trtop');
    const sel = el('select'); sel.id = 'trLang';
    for (const l of Translate.LANGS) sel.appendChild(opt(l, l));
    sel.value = Translate.lang; sel.onchange = async () => { Translate.lang = sel.value; if (!S.settings.test) S.settings = await api.setSettings({ translateLang: sel.value }); Translate.load(); };
    const n = Translate.rows.length, ok = Translate.rows.filter(r => r.tr.trim()).length;
    const q = el('input'); q.type = 'search'; q.placeholder = t('tr.search'); q.value = Translate.filter; q.id = 'trSearch'; q.oninput = () => { Translate.filter = q.value; Translate.drawRows(table); };
    const copy = el('button', '', t('tr.copyEnglish')); copy.id = 'trCopy'; copy.onclick = () => { for (const r of Translate.rows) if (!r.tr.trim()) r.tr = r.en; Translate.save(); };
    const save = el('button', 'primary', t('ui.save')); save.id = 'trSave'; save.onclick = () => Translate.save();
    const of = el('select'); of.id = 'trOf'; of.append(opt('', Builder.tx(['my mod', 'mi mod'])), ...(Translate.mods || []).map(m => opt(m.id, m.name))); of.value = Translate.of || ''; of.onchange = () => { Translate.of = of.value || null; Translate.load(); };
    if (Translate.mods?.length) top.append(el('b', '', Builder.tx(['Texts of', 'Textos de']) + ' '), of);
    top.append(el('b', '', t('tr.language') + ' '), sel, q, el('span', 'small dim', ' ' + t('tr.progress', { ok, n, pct: n ? Math.round(ok / n * 100) : 100 }) + ' '), copy, save);
    const table = el('div', 'trtable');
    box.append(top, el('div', 'small dim', t('tr.help')), table);
    if (Translate.has) top.append(el('span', 'small', Builder.tx([`The mod itself already has ${Translate.has} more in this language.`, `El propio mod ya trae ${Translate.has} más en este idioma.`])));
    Translate.drawRows(table);
  },
  drawRows(table) {
    table.innerHTML = '';
    const f = Translate.filter.toLowerCase();
    for (const r of Translate.rows) {
      if (f && !(r.key + ' ' + r.en + ' ' + r.tr).toLowerCase().includes(f)) continue;
      const row = el('div', 'trrow' + (r.tr.trim() ? '' : ' missing'));
      const k = el('div', 'trkey small', r.key); k.title = `${r.type} · ${r.file}`;
      const en = el('div', 'tren', r.en);
      const inp = el(r.en.length > 60 ? 'textarea' : 'input'); if (inp.tagName === 'INPUT') inp.type = 'text'; else inp.rows = 2;
      inp.value = r.tr; inp.dataset.key = r.key;
      inp.oninput = () => { r.tr = inp.value; row.classList.toggle('missing', !inp.value.trim()); };
      row.append(k, en, inp);
      table.appendChild(row);
    }
  },
  // one file per def type and source file, like the game's own translations
  async save() {
    await AutoTr.write(Translate.rows, Translate.lang);
    $('stLibrary').textContent = t('tr.saved', { n: Translate.rows.filter(r => r.tr.trim()).length, lang: Translate.lang });
    Translate.render();
  },
};
