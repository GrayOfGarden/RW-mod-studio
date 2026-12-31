// OTHER LANGUAGES for one def (R1): a 🌐 button next to a def's name and description in the builder. It opens a small
// window: pick any of the game's languages, see this def's English texts (name, description, job texts…) and write them
// in that language. Saved the game's way, like the Translate tab: Languages/<language>/DefInjected/<DefType>/<file>.xml.
// The Studio itself stays English + Spanish; this is for the mod's own texts.
'use strict';

const LocLang = {
  last: null,   // the language picked last time (kept while the Studio is open)

  // the 🌐 button (cls: extra class for the small one under the description)
  button(defName, cls) {
    const b = el('button', 'mini loclang' + (cls ? ' ' + cls : ''), '🌐');
    b.title = t('ll.button');
    b.dataset.key = 'loclang';
    b.onclick = () => LocLang.open(defName);
    return b;
  },

  // which languages already have a text of this def (for the chips on top)
  async langsWith(defName) {
    const have = [];
    let dirs = [];
    try { dirs = await api.list(S.project + '\\Languages', '.xml'); } catch (e) { return have; }
    const byLang = new Map();
    for (const f of dirs) {
      const m = /[\\/]Languages[\\/]([^\\/]+)[\\/]DefInjected[\\/]/i.exec(f);
      if (m) { if (!byLang.has(m[1])) byLang.set(m[1], []); byLang.get(m[1]).push(f); }
    }
    for (const [lang, files] of byLang) {
      for (const f of files) {
        let x = ''; try { x = await api.read(f); } catch (e) { continue; }
        if (x.includes('<' + defName + '.')) { have.push(lang); break; }
      }
    }
    return have;
  },

  async open(defName) {
    if (!S.project || !defName) return;
    const body = el('div', 'bform llform');
    const sel = el('select'); sel.id = 'llLang'; sel.dataset.key = 'll#lang';
    for (const l of Translate.LANGS) sel.appendChild(opt(l, l));
    sel.value = LocLang.last || S.settings?.translateLang || Translate.LANGS[0];
    const chips = el('div', 'bchips');
    const rowsBox = el('div', 'llrows');
    body.append(el('label', '', t('ll.lang')), sel, chips, rowsBox, el('div', 'small dim', t('ll.help')));
    let rows = [], all = [];
    const keep = { lang: Translate.lang, rows: Translate.rows };
    // the language's texts: every text of the project (so the files are written whole) and this def's rows shown
    let gen = 0;
    const load = async () => {
      const my = ++gen;   // a newer language pick wins over a slower older one
      Translate.lang = sel.value;
      const [r, done] = await Promise.all([Translate.collect(), Translate.existing()]);
      Translate.lang = keep.lang;
      if (my !== gen) return;
      for (const x of r) x.tr = done.get(x.key) ?? '';
      all = r;
      rows = r.filter(x => x.key.split('.')[0] === defName);
      rowsBox.innerHTML = '';
      if (!rows.length) { rowsBox.appendChild(el('div', 'hint', t('ll.none'))); return; }
      for (const x of rows) {
        const field = x.key.slice(defName.length + 1);
        const line = el('div', 'llrow');
        line.appendChild(el('div', 'small dim', `${field} · EN: ${x.en}`));
        const inp = x.en.length > 60 ? el('textarea') : el('input');
        if (inp.tagName === 'INPUT') inp.type = 'text';
        inp.value = x.tr; inp.placeholder = x.en; inp.dataset.key = 'll#' + field;
        inp.oninput = () => { x.tr = inp.value; };
        line.appendChild(inp);
        rowsBox.appendChild(line);
      }
    };
    const showChips = async () => {
      chips.innerHTML = '';
      for (const l of await LocLang.langsWith(defName)) {
        const c = el('span', 'bchip on', l.replace(/ \(.*$/, ''));
        c.title = l; c.onclick = () => { sel.value = l; LocLang.last = l; load(); };
        chips.appendChild(c);
      }
    };
    sel.onchange = () => { LocLang.last = sel.value; load(); };
    await load();
    showChips();
    const ok = await Builder.modal('🌐 ' + t('ll.title', { def: defName }), body, [[t('ui.save'), 'save', 'primary'], [t('bld.cancel'), null]]);
    Translate.lang = keep.lang; Translate.rows = keep.rows;
    if (ok !== 'save') return null;
    LocLang.last = sel.value;
    await AutoTr.write(all, sel.value);
    const n = rows.filter(x => x.tr.trim()).length;
    $('stLibrary').textContent = t('ll.saved', { n, lang: sel.value });
    return { lang: sel.value, n };
  },
};
