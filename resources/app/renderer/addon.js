// ADDON MAKER (P4): "＋ Addon for a mod" in the Overview picks any installed mod; it becomes a dependency of the
// project (About.xml: modDependencies + loadAfter), its things show in the Overview like a folder of its own, and
// the builder's pickers list them next to the game's and the DLCs'. Clicking one of its things opens a panel:
//  - change its values: a form of the def (as patched); every change is written as a patch operation into
//    Patches/Addon_<Mod>.xml, inside a FindMod guard so the addon never breaks when that mod is missing;
//  - give it a new picture (same path in your Textures: your mod loads after theirs, so yours wins);
//  - make something for it (a recipe at their workbench, apparel for their race, an item made of their material);
//  - test the addon's patch (hits, before / after).
'use strict';

const AddonUI = {
  mods: [], open: new Map(), filter: new Map(), defsCache: new Map(),

  // ---- the mods this project is an addon for (its dependencies that are installed mods) ----
  async addonMods() {
    try { AddonUI.mods = await api.brain('installedMods'); } catch (e) { AddonUI.mods = []; }
    return AddonUI.mods.filter(m => (m.dependency || m.optional) && !m.official && !/brrainz\.harmony|unlimitedhugs\.hugslib/.test(m.packageId));
  },
  async defsOf(packageId) {
    if (!AddonUI.defsCache.has(packageId)) AddonUI.defsCache.set(packageId, await api.brain('modDefs', { packageId }).catch(() => ({ defs: [] })));
    return AddonUI.defsCache.get(packageId);
  },

  // ---- "＋ Addon for a mod" ----
  async pickMod() {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    const all = await api.brain('installedMods').catch(() => []);
    const body = el('div', 'adpick');
    const q = el('input'); q.type = 'text'; q.placeholder = t('ad.search'); q.id = 'adSearch';
    const onlyActive = el('label', 'small'); const oa = el('input'); oa.type = 'checkbox'; oa.checked = true; onlyActive.append(oa, ' ' + t('ad.onlyActive'));
    const list = el('div', 'adlist');
    body.append(q, onlyActive, list);
    let chosen = null, resolve;
    const done = new Promise(r => resolve = r);
    const draw = () => {
      list.innerHTML = '';
      const s = q.value.trim().toLowerCase();
      const items = all.filter(m => !m.official && (!oa.checked || m.active) && (!s || (m.name + ' ' + m.packageId).toLowerCase().includes(s))).slice(0, 300);
      for (const m of items) {
        const it = el('div', 'aditem' + (m.dependency ? ' dep' : '')); it.dataset.pkg = m.packageId;
        it.append(el('b', '', m.name), el('span', 'small dim', ' · ' + m.packageId + (m.active ? '' : ' · ' + t('ad.inactive')) + (m.dependency ? ' · ' + t('ad.already') : '')));
        it.onclick = () => { chosen = m; resolve(true); };
        list.appendChild(it);
      }
      if (!items.length) list.appendChild(el('div', 'hint', t('ad.none')));
    };
    q.oninput = draw; oa.onchange = draw; draw();
    const modal = Builder.modal(t('ad.title'), body, [[t('bld.cancel'), null]]);
    setTimeout(() => q.focus(), 50);
    const r = await Promise.race([done, modal]);
    document.querySelectorAll('.bmodal').forEach(x => x.remove());
    if (!r || !chosen) return null;
    // needed (my mod depends on it) or optional (my mod is compatible: it adds to it only when it is there)
    const how = chosen.dependency || chosen.optional ? (chosen.optional ? 'optional' : 'needed') : await Builder.modal(t('ad.howTitle', { mod: chosen.name }), el('div', 'small', t('ad.howText')), [[t('ad.needed'), 'needed', 'primary'], [t('ad.optional'), 'optional'], [t('bld.cancel'), null]]);
    if (!how) return null;
    return AddonUI.addMod(chosen, how === 'optional');
  },
  async addMod(m, optional) {
    if (optional) await AddonUI.setNeeded(m, false); else await Builder.addDependency({ packageId: m.packageId, mod: m.name, workshopId: m.workshopId });
    AddonUI.open.set(m.packageId, true);
    $('stLibrary').textContent = t(optional ? 'ad.addedOptional' : m.active ? 'ad.added' : 'ad.addedInactive', { mod: m.name });
    await Overview.refresh();
    return m.packageId;
  },

  // Needed: About.xml modDependencies + loadAfter. Optional: loadAfter only (the game loads it first when it is
  // there, and nothing breaks when it is not; things that use it get MayRequire, patches keep their FindMod guard).
  async setNeeded(m, needed) {
    if (needed) return Builder.addDependency({ packageId: m.packageId, mod: m.name, workshopId: m.workshopId });
    const path = S.project + '\\About\\About.xml';
    let text = await api.read(path);
    const id = m.packageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // remove its <li> from modDependencies (the whole list when it was the only one)
    text = text.replace(new RegExp(`\\s*<li>\\s*<packageId>\\s*${id}\\s*</packageId>[\\s\\S]*?</li>`, 'i'), '');
    text = text.replace(/\s*<modDependencies>\s*<\/modDependencies>/, '');
    if (!new RegExp(`<loadAfter>[\\s\\S]*<li>\\s*${id}\\s*</li>[\\s\\S]*</loadAfter>`, 'i').test(text)) {
      const li = `    <li>${m.packageId}</li>\n`;
      if (text.includes('</loadAfter>')) text = text.replace(/[ \t]*<\/loadAfter>/, () => li + '  </loadAfter>');
      else text = text.replace('</ModMetaData>', `  <loadAfter>\n${li}  </loadAfter>\n</ModMetaData>`);
    }
    await api.write(path, text);
    try { S.projectInfo = await api.brain('openProject', { folder: S.project }); } catch (e) { }
    Builder.cats.clear();
    return true;
  },
  // Is this mod an optional partner of the project? (then things that use it get MayRequire, without asking)
  async isOptional(packageId) {
    const list = await api.brain('installedMods').catch(() => []);
    return list.some(m => m.optional && m.packageId === String(packageId || '').toLowerCase());
  },

  // ---- in the Overview: one column per mod, like a folder of its things ----
  async sections(cards) {
    const mods = await AddonUI.addonMods();
    for (const m of mods) {
      const col = el('div', 'ovcol adcol'); col.dataset.addon = m.packageId;
      const h = el('h3', '', '📦 ' + m.name);
      h.title = m.packageId + (m.license ? ' · ' + t('ad.hasLicense') : '');
      col.appendChild(h);
      // needed or optional, and a switch between the two
      const how = el('select', 'adhow'); how.dataset.key = 'ad#how#' + m.packageId;
      how.append(opt('needed', t('ad.neededShort')), opt('optional', t('ad.optionalShort')));
      how.value = m.optional ? 'optional' : 'needed';
      how.onchange = async () => { await AddonUI.setNeeded(m, how.value === 'needed'); await Overview.refresh(); };
      col.appendChild(how);
      col.appendChild(el('div', 'small dim adnote', t(m.active ? 'ad.colNote' : 'ad.colInactive')));
      const q = el('input'); q.type = 'text'; q.placeholder = t('ad.searchDefs'); q.value = AddonUI.filter.get(m.packageId) || ''; q.className = 'adq';
      const typeSel = el('select', 'adtype');
      col.append(q, typeSel);
      const list = el('div', 'adcards');
      col.appendChild(list);
      cards.appendChild(col);
      const data = await AddonUI.defsOf(m.packageId);
      const types = [...new Set((data.defs || []).map(d => d.type))].sort();
      typeSel.appendChild(opt('', t('ad.allTypes', { n: (data.defs || []).length })));
      for (const ty of types) typeSel.appendChild(opt(ty, ty + ' (' + data.defs.filter(d => d.type === ty).length + ')'));
      typeSel.value = AddonUI.filter.get(m.packageId + '#type') || '';
      const draw = () => {
        AddonUI.filter.set(m.packageId, q.value); AddonUI.filter.set(m.packageId + '#type', typeSel.value);
        list.innerHTML = '';
        const s = q.value.trim().toLowerCase();
        const items = (data.defs || []).filter(d => (!typeSel.value || d.type === typeSel.value) && (!s || ((d.label || '') + ' ' + d.defName).toLowerCase().includes(s)));
        for (const d of items.slice(0, 120)) {
          const card = el('div', 'ovcard adcard'); card.dataset.def = d.defName; card.dataset.addon = m.packageId;
          card.innerHTML = `<div class="thumb">${esc(d.texPath ? '…' : t('ov.noPicture'))}</div><div class="meta"><div class="lab">${esc(d.label || d.defName)}</div><div class="dn">${esc(d.defName)} · ${esc(d.type)}</div></div>`;
          card.onclick = () => AddonUI.select(m, d);
          list.appendChild(card);
          if (d.texPath) AddonUI.thumb(d.texPath, card.querySelector('.thumb'));
        }
        if (items.length > 120) list.appendChild(el('div', 'small dim', t('ad.more', { n: items.length - 120 })));
      };
      q.oninput = draw; typeSel.onchange = draw; draw();
    }
    return mods.length;
  },
  async thumb(texPath, box) {
    const r = await api.brain('gameTexture', { path: texPath, max: 128 }).catch(() => null);
    box.innerHTML = r ? `<img src="data:image/png;base64,${r.png}">` : esc(t('ov.noPicture'));
  },

  // ---- the panel of one of their things ----
  patchFile(m) { return S.project + '\\Patches\\Addon_' + Builder.camel(m.name) + '.xml'; },
  async select(m, d) {
    AddonUI.cur = { m, d };
    document.querySelectorAll('.ovcard').forEach(c => c.classList.toggle('sel', c.dataset.def === d.defName && c.dataset.addon === m.packageId));
    return AddonUI.render();
  },
  async render() {
    const { m, d } = AddonUI.cur || {};
    const box = $('ovSide');
    if (!m) return null;
    const scroll = box.scrollTop;
    box.innerHTML = '';
    const head = el('div', 'bhead');
    const pic = el('div', 'bpic');
    if (d.texPath) AddonUI.thumb(d.texPath, pic); else pic.textContent = t('ov.noPicture');
    const meta = el('div', 'bmeta');
    meta.append(el('div', 'blabel adlabel', d.label || d.defName), el('div', 'small', `${d.defName} · ${d.type} · 📦 ${m.name}`));
    const acts = el('div', 'bacts');
    const open = el('button', 'mini', t('ad.openXml')); open.onclick = async () => { WS.show('script'); await openFile(d.file, { line: d.line, readOnly: true }); };
    const test = el('button', 'mini', t('ad.testPatch')); test.dataset.key = 'ad#test';
    test.onclick = async () => { const f = AddonUI.patchFile(m); if (!(await api.exists(f))) { $('stLibrary').textContent = t('ad.noPatchYet'); return; } PatchTestUI.open(await api.read(f)); };
    acts.append(open, test);
    meta.appendChild(acts);
    head.append(pic, meta);
    box.appendChild(head);
    box.appendChild(el('div', 'small dim adlicense', t('ad.licenseNote')));
    // make something for it
    const make = AddonUI.makeButtons(m, d);
    if (make.childNodes.length) { const sec = el('div', 'bsec'); sec.appendChild(el('h4', '', t('ad.makeFor'))); sec.appendChild(make); box.appendChild(sec); }
    // new picture
    if (d.texPath) {
      const sec = el('div', 'bsec');
      sec.appendChild(el('h4', '', t('ad.picture')));
      sec.appendChild(el('div', 'small dim', t('ad.pictureHelp', { path: d.texPath })));
      const row = el('div', 'bbtns');
      const choose = el('button', '', t('bld.chooseFile'));
      choose.onclick = async () => { const f = await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png'] }] }); if (f) await AddonUI.newPicture(d, f); };
      const draw = el('button', '', t('bld.drawArt'));
      draw.onclick = () => { WS.show('art'); Art.newDoc(128, 128); Art.state.lastExport = d.texPath; $('stLibrary').textContent = t('bld.drawHelp', { path: d.texPath }); };
      row.append(choose, draw);
      sec.appendChild(row);
      box.appendChild(sec);
    }
    // change its values (a patch)
    const sec = el('div', 'bsec');
    sec.appendChild(el('h4', '', t('ad.values')));
    sec.appendChild(el('div', 'small dim', t('ad.valuesHelp', { file: 'Patches/Addon_' + Builder.camel(m.name) + '.xml' })));
    const formBox = el('div', 'adform'); formBox.id = 'adForm';
    formBox.appendChild(el('div', 'hint', t('pip.building')));
    sec.appendChild(formBox);
    box.appendChild(sec);
    box.scrollTop = scroll;
    await AddonUI.drawForm(formBox);
    return true;
  },
  // Their def as it is with this addon's patch applied, as a form whose edits become patch operations.
  async drawForm(formBox) {
    const { m, d } = AddonUI.cur;
    let xml = null;
    const pf = AddonUI.patchFile(m);
    if (await api.exists(pf)) {
      try {
        const r = await api.brain('patchTest', { text: await api.read(pf), full: false });
        const mine = (r.defs || []).find(x => x.name === d.defName && x.type === d.type);
        if (mine && mine.after !== '(removed)') xml = mine.after;
      } catch (e) { }
    }
    let text, offset;
    if (xml) { text = '<?xml version="1.0" encoding="utf-8"?>\n<Defs>\n' + xml + '\n</Defs>'; offset = text.indexOf('<' + d.type); }
    else { text = await api.read(d.file); offset = text.indexOf('<defName>' + d.defName + '</defName>'); }
    let desc;
    try { desc = await api.brain('formOf', { text, offset, want: window.BUILD_WANT }); } catch (e) { formBox.innerHTML = `<div class="bad">${esc(e.message)}</div>`; return; }
    const v = Object.create(FormView);
    v.pinned = new Set(); v.open = new Set(['#all']); v.tab = null; v.desc = desc;
    v.currentText = () => text;
    v.edit = (ops) => AddonUI.patch(ops);
    v.refresh = () => AddonUI.render();
    v.render = () => AddonUI.render();
    AddonUI.view = v;
    formBox.innerHTML = '';
    if (!desc || !desc.root) { formBox.appendChild(el('div', 'hint', t('form.empty'))); return; }
    const shown = new Set();
    const layout = window.FRIENDLY[desc.kind];
    if (layout) for (const s of layout) formBox.appendChild(v.section(s, desc, shown));
    const all = el('details', 'fsec fall'); all.open = !layout;
    all.appendChild(el('summary', '', t(layout ? 'form.otherFields' : 'form.fields')));
    for (const c of desc.root.children || []) if (!shown.has(c.path)) all.appendChild(v.row(c));
    all.appendChild(v.addField(desc.root));
    formBox.appendChild(all);
  },

  // ---- writing patches ----
  xp(d, path) {
    // form paths are 0-based li[n]; XPath counts from 1
    return `Defs/${d.type}[defName="${d.defName}"]` + (path ? '/' + path.replace(/li\[(\d+)\]/g, (_, n) => `li[${+n + 1}]`).replace(/li\[last\]/g, 'li[last()]') : '');
  },
  // the element at a path in their def (as patched), or null
  findIn(defEl, path) {
    let cur = defEl;
    for (const part of path.split('/')) {
      if (!cur) return null;
      const mm = /^(\w+)\[(\d+|last)\]$/.exec(part);
      const kids = [...cur.children].filter(c => c.tagName === (mm ? mm[1] : part));
      cur = mm ? (mm[2] === 'last' ? kids[kids.length - 1] : kids[+mm[2]]) : kids[0];
    }
    return cur || null;
  },
  async patch(ops) {
    const { m, d } = AddonUI.cur;
    // what exists is judged on THEIR def as they wrote it, so changing a field again gives the same operation (replaced, not stacked)
    const doc = new DOMParser().parseFromString(await api.read(d.file), 'text/xml');
    const defEl = [...doc.documentElement.children].find(e => [...e.children].some(c => c.tagName === 'defName' && c.textContent.trim() === d.defName));
    const e = Builder.xmlEsc;
    const out = [];
    for (const o of ops) {
      const parts = (o.path || '').split('/'), last = parts[parts.length - 1].replace(/\[.*$/, '');
      if (o.op === 'set') {
        if (defEl && AddonUI.findIn(defEl, o.path)) out.push({ xpath: AddonUI.xp(d, o.path), cls: 'PatchOperationReplace', value: `<${last}>${e(o.value)}</${last}>` });
        else {
          // the deepest part that exists gets the rest added inside it
          let k = parts.length - 1;
          while (k > 0 && !(defEl && AddonUI.findIn(defEl, parts.slice(0, k).join('/')))) k--;
          let inner = `<${last}>${e(o.value)}</${last}>`;
          for (let j = parts.length - 2; j >= k; j--) { const tag = parts[j].replace(/\[.*$/, ''); inner = `<${tag}>${inner}</${tag}>`; }
          out.push({ xpath: AddonUI.xp(d, parts.slice(0, k).join('/')), cls: 'PatchOperationAdd', value: inner });
        }
      } else if (o.op === 'remove') out.push({ xpath: AddonUI.xp(d, o.path), cls: 'PatchOperationRemove' });
      else if (o.op === 'addItem' || o.op === 'add') {
        const item = o.op === 'add' ? '' : o.cls ? `<li Class="${e(o.cls)}"></li>` : o.name ? `<${o.name}>${e(o.value || '')}</${o.name}>` : `<li>${e(o.value || '')}</li>`;
        if (defEl && AddonUI.findIn(defEl, o.path)) { if (item) out.push({ xpath: AddonUI.xp(d, o.path), cls: 'PatchOperationAdd', value: item }); }
        else out.push({ xpath: AddonUI.xp(d, parts.slice(0, -1).join('/')), cls: 'PatchOperationAdd', value: `<${last}>${item}</${last}>` });
      } else if (o.op === 'removeItem') out.push({ xpath: AddonUI.xp(d, o.path) + `/li[text()="${o.value}"]`, cls: 'PatchOperationRemove' });
      else { $('stLibrary').textContent = t('ad.cannotPatch', { op: o.op }); }
    }
    if (!out.length) return null;
    await AddonUI.writeOps(m, out);
    $('stLibrary').textContent = t('ad.patched', { n: out.length, file: 'Addon_' + Builder.camel(m.name) + '.xml' });
    await AddonUI.render();
    return out;
  },
  // Patches/Addon_<Mod>.xml: one FindMod guard with a sequence; an operation for the same xpath and kind is replaced.
  async writeOps(m, ops) {
    const f = AddonUI.patchFile(m);
    let items = [];
    if (await api.exists(f)) {
      const doc = new DOMParser().parseFromString(await api.read(f), 'text/xml');
      for (const li of doc.querySelectorAll('match > operations > li')) {
        const value = li.querySelector(':scope > value');
        items.push({ cls: li.getAttribute('Class'), xpath: li.querySelector(':scope > xpath')?.textContent || '', value: value ? [...value.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('').trim() : null });
      }
    }
    for (const o of ops) {
      // the same field changed again: the new value replaces the old operation (same kind, same place, same field)
      const k = items.findIndex(x => x.cls === o.cls && x.xpath === o.xpath && AddonUI.chain(x.value) === AddonUI.chain(o.value));
      if (k >= 0) items[k] = o; else items.push(o);
    }
    const lines = ['<?xml version="1.0" encoding="utf-8"?>', '<Patch>', `  <!-- Addon for "${Builder.xmlEsc(m.name)}" (made with the Addon Maker of RW-mod studio). FindMod: nothing happens when that mod is not loaded. -->`,
      '  <Operation Class="PatchOperationFindMod">', '    <mods>', `      <li>${Builder.xmlEsc(m.name)}</li>`, '    </mods>', '    <match Class="PatchOperationSequence">', '      <operations>'];
    for (const o of items) {
      lines.push(`        <li Class="${o.cls}">`, `          <xpath>${Builder.xmlEsc(o.xpath)}</xpath>`);
      if (o.value != null) lines.push(`          <value>`, `            ${o.value}`, `          </value>`);
      lines.push('        </li>');
    }
    lines.push('      </operations>', '    </match>', '  </Operation>', '</Patch>', '');
    await api.write(f, lines.join('\n'));
    if (typeof refreshTree === 'function') refreshTree();
    return f;
  },
  // the nested tags a value builds ("<statBases><MarketValue>5</MarketValue></statBases>" -> "statBases/MarketValue")
  chain(value) {
    if (!value) return '';
    const out = []; let s = value.trim();
    for (let g = 0; g < 8; g++) { const m = /^<([A-Za-z_][\w.]*)[^>]*>([\s\S]*)<\/\1>$/.exec(s); if (!m) break; out.push(m[1]); s = m[2].trim(); if (!s.startsWith('<')) break; }
    return out.join('/');
  },
  async newPicture(d, file) {
    if (!/\.png$/i.test(file)) { $('stLibrary').textContent = t('bld.onlyPng'); return null; }
    // a Graphic_Multi picture is <path>_south.png; a single one is <path>.png (we write the one their files use)
    const r = await api.brain('gameTexture', { path: d.texPath, max: 8, exact: true }).catch(() => null);
    const dest = S.project + '\\Textures\\' + d.texPath.replace(/\//g, '\\') + (r ? '' : '_south') + '.png';
    await api.writeBase64(dest, await api.readBase64(file));
    $('stLibrary').textContent = t('ad.pictureSet', { path: dest.slice(S.project.length + 1) });
    return dest;
  },

  // ---- "make something for it" ----
  makeButtons(m, d) {
    const box = el('div', 'bbtns');
    const btn = (label, fn) => { const b = el('button', 'mini', label); b.onclick = fn; box.appendChild(b); };
    const dn = d.defName;
    // made for an optional partner: the new def gets MayRequire (the game skips it when that mod is missing)
    const make = async (id, extra) => { const tp = window.BUILD_TEMPLATES.find(x => x.id === id); const made = await Builder.create(tp, Builder.tx(tp.label), Builder.tx(tp.d), extra); await Builder.select(made); if (m.optional) await Builder.edit([{ op: 'attr', path: '', name: 'MayRequire', value: m.packageId }]); return made; };
    if (d.type === 'ThingDef' && /Bench|Table|Station|Workshop|Forge|Smithy|Stove|Lab|Spot/i.test(dn + ' ' + (d.parent || '')))
      btn(t('ad.makeRecipe'), () => make('meal', (x) => x.replace(/<li>[A-Za-z_]*(Stove|Campfire)[A-Za-z_]*<\/li>/g, `<li>${dn}</li>`)));
    if (d.type === 'ThingDef' && /Stuff|Metal|Wood|Leather|Fabric|Steel|Ore|Ingot|Cloth|Hide/i.test(dn + ' ' + (d.parent || '')))
      btn(t('ad.makeFromMaterial'), () => make('melee', (x) => x.replace(/<costList>[\s\S]*?<\/costList>/, `<costList>\n      <${dn}>20</${dn}>\n    </costList>`)));
    if (d.type === 'ThingDef' && /Race|Alien|Human|Pawn/i.test(d.parent || '') || d.type === 'AlienRace.ThingDef_AlienRace')
      btn(t('ad.makeApparel'), () => make('clothing'));
    if (d.type === 'FactionDef') btn(t('ad.makePerson'), () => make('person', (x) => x.replace(/<defaultFactionDef>[^<]*<\/defaultFactionDef>/, `<defaultFactionDef>${dn}</defaultFactionDef>`)));
    if (d.type === 'XenotypeDef' || d.type === 'GeneDef') btn(t('ad.makeGene'), () => make('gene'));
    return box;
  },
};
