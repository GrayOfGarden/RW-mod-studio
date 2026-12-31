// The Overview builder: "Add" (like Blender's Shift+A menu) makes a new thing from a tested template,
// and the panel on the right edits the selected thing in plain words: its picture, where it is made,
// what it is made from, and its properties ("+ Add property" for anything else). Every change is a
// small edit of the project's XML (the same engine as the forms), so the Script tab always agrees.
'use strict';

const Builder = {
  /** The 2nd, 3rd... of a name: B, C, D (the game does not allow names of things that end in a number). */
  nth: (k) => k < 27 ? String.fromCharCode(64 + k) : Builder.nth(Math.floor((k - 1) / 26) + 1) + String.fromCharCode(65 + (k - 1) % 26),
  sel: null, node: null, text: '', desc: null, links: null, cats: new Map(), view: null,

  L() { return S.lang === 'es' ? 1 : 0; },
  tx(pair) { return pair ? pair[Builder.L()] : ''; },

  // ---- the Add menu ------------------------------------------------------------------------------
  openAdd(anchor) {
    Builder.closeMenus();
    const menu = el('div', 'bmenu');
    menu.id = 'bAddMenu';
    const left = el('div', 'bmcats'), right = el('div', 'bmitems');
    const search = el('input', 'bmsearch'); search.type = 'text'; search.placeholder = t('bld.search'); search.id = 'bAddSearch';
    left.appendChild(search);
    const show = (cat, q) => {
      left.querySelectorAll('.bmcat').forEach(x => x.classList.toggle('active', !q && x.dataset.cat === cat));
      right.innerHTML = '';
      const list = q ? window.BUILD_TEMPLATES.filter(x => !x.hidden && (Builder.tx(x.t) + ' ' + Builder.tx(x.d) + ' ' + x.t[0] + ' ' + x.id).toLowerCase().includes(q))
                     : window.BUILD_TEMPLATES.filter(x => x.cat === cat && !x.hidden);
      for (const tp of list) {
        const b = el('div', 'bmitem');
        b.dataset.tpl = tp.id;
        b.innerHTML = `<span class="bmi">${tp.icon}</span><span><b>${esc(Builder.tx(tp.t))}</b><br><span class="small">${esc(Builder.tx(tp.d))}</span></span>`;
        b.onclick = () => { Builder.closeMenus(); Builder.askName(tp); };
        right.appendChild(b);
      }
    };
    for (const c of window.BUILD_CATS) {
      const b = el('div', 'bmcat');
      b.dataset.cat = c.id;
      b.textContent = `${c.icon}  ${Builder.tx(c.t)}`;
      b.onmouseenter = () => show(c.id);
      b.onclick = () => show(c.id);
      left.appendChild(b);
    }
    search.oninput = () => { const q = search.value.trim().toLowerCase(); show(q ? null : window.BUILD_CATS[0].id, q); };
    menu.append(left, right);
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect();
    menu.style.left = r.left + 'px'; menu.style.top = (r.bottom + 4) + 'px';
    show(window.BUILD_CATS[0].id);
    search.focus();
    setTimeout(() => document.addEventListener('mousedown', Builder.outside), 0);
    return menu;
  },
  outside(e) { if (!e.target.closest('.bmenu, .bmodal')) Builder.closeMenus(); },
  closeMenus() { document.querySelectorAll('.bmenu').forEach(x => x.remove()); document.removeEventListener('mousedown', Builder.outside); },

  // A small window with an input (name of the new thing) or a list to pick from.
  modal(title, bodyEl, buttons) {
    return new Promise(res => {
      const back = el('div', 'bmodal');
      const box = el('div', 'bmbox');
      box.appendChild(el('h3', '', title));
      box.appendChild(bodyEl);
      const row = el('div', 'bmbtns');
      for (const [label, val, cls] of buttons) {
        const b = el('button', cls || '', label);
        b.onclick = () => { back.remove(); res(typeof val === 'function' ? val() : val); };
        row.appendChild(b);
      }
      box.appendChild(row);
      back.appendChild(box);
      document.body.appendChild(back);
      // without a field to type in, the window itself takes the keys (Escape closes it)
      const first = box.querySelector('input, select'); if (first) first.focus(); else { box.tabIndex = -1; box.focus(); }
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') row.querySelector('button.primary')?.click(); if (e.key === 'Escape') { back.remove(); res(null); } });
    });
  },
  async askName(tp) {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    // templates that ask their own questions (a game animal made rideable by a patch...)
    if (tp.run) return tp.run(tp);
    // a copy of a def of the game or mods (bodies): pick which first, its XML becomes the template
    if (tp.copyOf) { const src = await BodyEditor.pickSource(tp); if (!src) return null; tp = Object.assign({}, tp, { xml: [src] }); }
    const body = el('div', 'bform');
    const lab = el('input'); lab.type = 'text'; lab.value = Builder.tx(tp.label); lab.id = 'bNewLabel';
    const desc = el('input'); desc.type = 'text'; desc.value = Builder.tx(tp.d); desc.id = 'bNewDesc';
    body.append(el('label', '', t('bld.name')), lab, el('label', '', t('bld.description')), desc, el('div', 'small', t('bld.nameHelp')));
    const ok = await Builder.modal(`${tp.icon} ${Builder.tx(tp.t)}`, body, [[t('bld.create'), () => ({ label: lab.value.trim(), desc: desc.value.trim() }), 'primary'], [t('bld.cancel'), null]]);
    if (!ok || !ok.label) return null;
    return Builder.create(tp, ok.label, ok.desc);
  },

  // ---- making defs ------------------------------------------------------------------------------
  camel(label) {
    const s = String(label).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim()
      .split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join('');
    return /^[0-9]/.test(s) ? 'X' + s : (s || 'Thing');
  },
  async prefix() {
    try {
      const count = new Map();
      for (const n of Overview.nodes || []) { const m = /^([A-Za-z0-9]+)_/.exec(n.defName || ''); if (m) count.set(m[1], (count.get(m[1]) || 0) + 1); }
      const best = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best) return best[0];
    } catch (e) { }
    return Home.prefixFrom(S.projectInfo?.name || (S.project || 'Mod').split(/[\\/]/).pop());
  },
  xmlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); },
  // Makes the defs of a template; returns the defName of the first one. Everything it writes is one step for Undo.
  create(tp, label, desc, extra) { return Safety.step(t('sf.make', { name: label }), () => Builder.createNow(tp, label, desc, extra)); },
  async createNow(tp, label, desc, extra) {
    const P = await Builder.prefix();
    const names = new Set((Overview.nodes || []).map(n => n.defName));
    let N = Builder.camel(label), k = 2;
    const taken = (n) => tp.xml.some(x => names.has(x.match(/<defName>([^<]*)<\/defName>/)[1].replace(/\{P\}/g, P).replace(/\{N\}/g, n)));
    while (taken(N)) N = Builder.camel(label) + Builder.nth(k++);
    // {NS} = the namespace of the mod's Studio Events DLL (templates that use rules)
    const NS = tp.xml.some(x => x.includes('{NS}')) ? await StudioEventsUI.namespace() : '';
    const fill = (x) => x.replace(/\{NS\}/g, NS).replace(/\{P\}/g, P).replace(/\{N\}/g, N).replace(/\{L\}/g, Builder.xmlEsc(label)).replace(/\{D\}/g, Builder.xmlEsc(desc || label));
    let xml = tp.xml.map(fill);
    if (extra) xml = xml.map(extra);
    await Builder.addDefs(tp.file, xml);
    if (NS) await StudioEventsUI.build();
    const main = xml[tp.main || 0].match(/<defName>([^<]*)<\/defName>/)[1];
    // some templates also write a patch or a file (tp.after gets the main defName)
    if (tp.after) await tp.after(main, P, N, label);
    // the Spanish of the texts the template wrote, at once (Languages\Spanish…\DefInjected; the Translate tab edits it)
    if (typeof AutoTr !== 'undefined') { try { Builder.lastSpanish = await AutoTr.afterCreate(xml.map(x => (x.match(/<defName>([^<]*)<\/defName>/) || [])[1]).filter(Boolean), label); } catch (e) { Builder.lastSpanish = 0; } }
    await Builder.afterChange(main);
    return main;
  },
  // Puts defs at the end of Defs/<file>.xml (made when missing). An open tab gets the change too.
  async addDefs(file, defs) {
    const path = S.project + '\\Defs\\' + file + '.xml';
    const tab = S.tabs.find(x => x.model && !x.readOnly && x.path.toLowerCase() === path.toLowerCase());
    let text = tab ? tab.model.getValue() : (await api.exists(path)) ? await api.read(path) : '<?xml version="1.0" encoding="utf-8"?>\n<Defs>\n\n</Defs>\n';
    const at = text.lastIndexOf('</Defs>');
    const block = defs.join('\n\n') + '\n\n';
    text = at < 0 ? text + '\n<Defs>\n' + block + '</Defs>\n' : text.slice(0, at).replace(/\s*$/, '\n\n') + block + text.slice(at);
    if (tab) { tab.model.setValue(text); await saveTab(tab); } else await api.write(path, text);
    return path;
  },
  async afterChange(selectName) {
    Builder.cats.clear();
    if (S.project) { try { await api.brain('openProject', { folder: S.project }); } catch (e) { } }
    await Overview.refresh();
    if (typeof refreshTree === 'function') refreshTree();
    if (selectName) await Builder.select(selectName);
  },
  // Where a def is still named: other defs, patches, stories (not itself, its helper parts "gone", nor translations).
  async usersOf(defName, gone) {
    const r = await api.search(S.project, defName, { cs: true, word: true }), own = [];
    for (const d of [defName, ...gone]) {
      const n = (Overview.nodes || []).find(x => x.defName === d), sp = n && await Builder.span(n);
      if (sp) own.push([n.file.toLowerCase(), sp.from, sp.to]);
    }
    return (r.hits || []).filter(h => !/[\\/]Languages[\\/]/.test(h.file) && !own.some(([f, a, z]) => f === h.file.toLowerCase() && h.line >= a && h.line <= z));
  },
  // the part of its file a def takes: { text, start, end } and its lines from..to
  async span(n) {
    const tab = S.tabs.find(x => x.model && !x.readOnly && x.path.toLowerCase() === n.file.toLowerCase());
    const text = tab ? tab.model.getValue() : await api.read(n.file);
    const at = text.indexOf('<defName>' + n.defName + '</defName>'), off = at >= 0 ? at : text.indexOf('Name="' + n.defName + '"');
    const d = off < 0 ? null : await api.brain('formOf', { text, offset: off, want: [] });
    const me = d && d.defs[d.index];
    if (!me) return null;
    const line = (i) => text.slice(0, i).split('\n').length;
    return { text, start: me.start, end: me.end, from: line(me.start), to: line(me.end) };
  },
  // Removes the selected def (asked first: who still uses it, and what to do with its helper parts). One step for Undo.
  async deleteDef() {
    const n = Builder.node;
    if (!n) return false;
    const name = n.label || n.defName;
    // helper parts that belong to it and that nothing else uses
    const mine = [...Overview.helperOwners(new Set())].filter(([, o]) => o && o.defName === n.defName).map(([h]) => h);
    // so do the recipes that make it, and the bullet only this gun shoots
    for (const x of Overview.nodes) {
      if (x === n || mine.includes(x)) continue;
      if (x.kind === 'RecipeDef' && x.refs.includes(n.defName)) { const sp = await Builder.span(x); if (sp && new RegExp('<products>\\s*<' + n.defName + '>').test(sp.text.slice(sp.start, sp.end))) mine.push(x); }
      else if (n.refs.includes(x.defName) && Overview.group(x) === 'Projectiles') mine.push(x);
    }
    const names = new Set([n.defName, ...mine.map(h => h.defName)]);
    const parts = mine.filter(h => !Overview.nodes.some(x => !names.has(x.defName) && x.refs.includes(h.defName)));
    const users = await Builder.usersOf(n.defName, mine.map(h => h.defName));
    let all = false;
    if (!parts.length && !users.length) { if (!confirm(t('bld.confirmDelete', { name }))) return false; }
    else {
      const box = el('div'); box.id = 'bDelete';
      const list = (items) => { const ul = el('ul', 'small'); for (const x of items) ul.appendChild(el('li', '', x)); box.appendChild(ul); };
      if (users.length) {
        box.appendChild(el('div', '', t('bld.usedBy')));
        // "iron sword - Defs\Weapons.xml:12": the def the line is in, when it is in one
        const where = (h) => {
          const o = Overview.nodes.filter(x => x.file.toLowerCase() === h.file.toLowerCase() && x.line <= h.line).sort((p, q) => q.line - p.line)[0];
          return (o ? (o.label || o.defName) + ' - ' : '') + h.file.slice(S.project.length + 1) + ':' + h.line;
        };
        const lines = [...new Set(users.map(where))];
        list([...lines.slice(0, 8), ...(lines.length > 8 ? [t('bld.usedMore', { n: lines.length - 8 })] : [])]);
        box.appendChild(el('div', 'small bad', t('bld.usedWarn')));
      }
      if (parts.length) { box.appendChild(el('div', '', t('bld.delParts'))); list(parts.map(h => (h.label || h.defName) + ' (' + KindNames.tx(Overview.group(h)) + ')')); }
      const r = await Builder.modal(t('bld.delTitle', { name }), box, parts.length
        ? [[t('bld.delAll'), 'all', 'primary'], [t('bld.delOnly'), 'one'], [t('bld.cancel'), null]] : [[t('bld.delGo'), 'one', 'primary'], [t('bld.cancel'), null]]);
      if (!r) return false;
      all = r === 'all';
    }
    await Safety.step(t('sf.delete', { name }), async () => { for (const x of all ? [n, ...parts] : [n]) await Builder.removeDef(x); });
    Builder.sel = null; Builder.node = null; Builder.desc = null;
    await Builder.afterChange(null);
    Builder.renderEmpty();
    return true;
  },
  async removeDef(n) {
    const sp = await Builder.span(n);
    if (!sp) return;
    const text = sp.text; let s = sp.start;
    while (s > 0 && (text[s - 1] === ' ' || text[s - 1] === '\t')) s--;
    if (s > 0 && text[s - 1] === '\n') s--;
    if (s > 0 && text[s - 1] === '\r') s--;
    await Builder.writeText(text.slice(0, s) + text.slice(sp.end), n.file);
    // the patches the Studio wrote only for it (map steps, biomes)
    for (const p of ['MapGen_', 'Biomes_', 'Xenotypes_']) { const f = `${S.project}\\Patches\\${p}${n.defName}.xml`; if (await api.exists(f)) await api.deleteFile(f); }
    // its translations go too: the game complains about a text for a def that does not exist
    const name = n.defName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const line = new RegExp('\\r?\\n[ \\t]*<(' + name + '\\.[^\\s<>/]+)>[^<]*</\\1>', 'g');
    const hits = await api.search(S.project + '\\Languages', '<' + n.defName + '.', { cs: true });
    for (const f of new Set((hits.hits || []).map(h => h.file))) {
      const old = await api.read(f), next = old.replace(line, '');
      if (next !== old) await Builder.writeText(next, f);
    }
  },
  async writeText(text, file) {
    const path = file || Builder.node.file;
    const tab = S.tabs.find(x => x.model && !x.readOnly && x.path.toLowerCase() === path.toLowerCase());
    if (tab) { tab.model.setValue(text); await saveTab(tab); } else await api.write(path, text);
  },

  // ---- catalogs (materials, workbenches, animals) -----------------------------------------------
  catalog(what) {
    if (!Builder.cats.has(what)) Builder.cats.set(what, api.brain('catalog', { what }).catch(() => []));
    return Builder.cats.get(what);
  },
  SRC_ORDER: { project: 0, game: 1, dep: 2, mod: 3 },
  // A list to pick from, grouped by where the things come from, with a search box.
  async pick(title, items, opts) {
    opts = opts || {};
    const body = el('div', 'bpick');
    const q = el('input'); q.type = 'text'; q.placeholder = t('bld.search');
    const list = el('div', 'bplist');
    body.append(q, list);
    let chosen = null;
    let back;
    const draw = () => {
      const s = q.value.trim().toLowerCase();
      list.innerHTML = '';
      const groups = new Map();
      for (const it of items) {
        if (s && !(it.label + ' ' + it.defName + ' ' + (it.from?.mod || '')).toLowerCase().includes(s)) continue;
        const g = it.from?.source || 'game';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(it);
      }
      for (const g of [...groups.keys()].sort((a, b) => Builder.SRC_ORDER[a] - Builder.SRC_ORDER[b])) {
        list.appendChild(el('div', 'bpgroup', t('bld.src.' + g) + ` (${groups.get(g).length})`));
        for (const it of groups.get(g).slice(0, 300)) {
          const r = el('div', 'bprow');
          r.dataset.def = it.defName;
          const sw = el('span', 'bpsw');
          if (it.color) sw.style.background = Builder.cssColor(it.color);
          r.appendChild(sw);
          r.appendChild(el('span', 'bpl', it.label));
          r.appendChild(el('span', 'small', it.defName + (it.from?.source === 'game' || it.from?.source === 'project' ? '' : ' · ' + it.from.mod) + (it.stuff ? ' · ' + (it.stuffCategories || []).join(', ') : '')));
          r.onclick = () => { chosen = it; back.remove(); done(it); };
          list.appendChild(r);
        }
      }
      if (!list.childNodes.length) list.appendChild(el('div', 'hint', t('ui.noResults')));
    };
    q.oninput = draw;
    let done;
    const p = new Promise(r => { done = r; });
    back = el('div', 'bmodal');
    const box = el('div', 'bmbox bmwide');
    box.appendChild(el('h3', '', title));
    box.appendChild(body);
    const row = el('div', 'bmbtns');
    if (opts.create) { const b = el('button', 'primary', opts.create.label); b.onclick = () => { back.remove(); done({ create: true }); }; row.appendChild(b); }
    const c = el('button', '', t('bld.cancel')); c.onclick = () => { back.remove(); done(null); }; row.appendChild(c);
    box.appendChild(row); back.appendChild(box); document.body.appendChild(back);
    draw(); q.focus();
    return p;
  },
  cssColor(txt) {
    const n = (String(txt).match(/-?[\d.]+/g) || []).map(Number);
    if (n.length < 3) return 'transparent';
    const big = n.slice(0, 3).some(v => v > 1);
    return `rgb(${n.slice(0, 3).map(v => Math.round(big ? v : v * 255)).join(',')})`;
  },
  // Using a thing of a mod the project does not list yet: add the mod as required, or only when it is active.
  async needMod(from) {
    if (!from || from.source !== 'mod') return { ok: true };
    // an optional partner (Addon Maker): use it only when it is there, without asking
    if (typeof AddonUI !== 'undefined' && await AddonUI.isOptional(from.packageId)) return { ok: true, mayRequire: from.packageId };
    const body = el('div', 'small', t('bld.modAsk', { mod: from.mod }));
    const r = await Builder.modal(t('bld.modTitle'), body, [[t('bld.modRequire'), 'require', 'primary'], [t('bld.modMayRequire'), 'may'], [t('bld.cancel'), null]]);
    if (!r) return { ok: false };
    if (r === 'require') { await Builder.addDependency(from); return { ok: true }; }
    return { ok: true, mayRequire: from.packageId };
  },
  // About.xml: <modDependencies> (with the Workshop link) and <loadAfter>.
  async addDependency(from) {
    const path = S.project + '\\About\\About.xml';
    let text = await api.read(path);
    if (text.includes('<packageId>' + from.packageId + '</packageId>') && /<modDependencies>/.test(text) && text.indexOf(from.packageId) > text.indexOf('<modDependencies>')) return;
    const li = `    <li>\n      <packageId>${from.packageId}</packageId>\n      <displayName>${Builder.xmlEsc(from.mod)}</displayName>${from.workshopId ? `\n      <steamWorkshopUrl>steam://url/CommunityFilePage/${from.workshopId}</steamWorkshopUrl>` : ''}\n    </li>\n`;
    const add = (tag, item) => {
      if (text.includes('</' + tag + '>')) text = text.replace(new RegExp('[ \\t]*</' + tag + '>'), () => item + '  </' + tag + '>');
      else text = text.replace('</ModMetaData>', `  <${tag}>\n${item}  </${tag}>\n</ModMetaData>`);
    };
    add('modDependencies', li);
    if (!new RegExp(`<loadAfter>[\\s\\S]*<li>\\s*${from.packageId.replace(/\./g, '\\.')}\\s*</li>`, 'i').test(text)) add('loadAfter', `    <li>${from.packageId}</li>\n`);
    await api.write(path, text);
    try { S.projectInfo = await api.brain('openProject', { folder: S.project }); } catch (e) { }
    Builder.cats.clear();
  },

  // ---- selecting and the panel ---------------------------------------------------------------------
  renderEmpty() {
    const box = $('ovSide');
    box.innerHTML = `<div class="hint">${esc(t('bld.pick'))}</div>`;
  },
  async select(defName) {
    Builder.sel = defName;
    document.querySelectorAll('.ovcard').forEach(c => c.classList.toggle('sel', c.dataset.def === defName));
    const n = (Overview.nodes || []).find(x => x.defName === defName);
    if (!n) { Builder.node = null; Builder.desc = null; Builder.renderEmpty(); return null; }
    Overview.reveal(defName);
    Builder.node = n;
    return Builder.reload();
  },
  async reload() {
    const n = Builder.node;
    if (!n) return null;
    const tab = S.tabs.find(x => x.model && x.path.toLowerCase() === n.file.toLowerCase());
    // while it reads, the person may choose another card: what comes back for the old one is thrown away (its values would be shown,
    // and written, under the name of the new one)
    const still = () => Builder.node && Builder.node.defName === n.defName && Builder.node.file === n.file;
    const text = tab ? tab.model.getValue() : await api.read(n.file);
    if (!still()) return null;
    Builder.text = text;
    const at = text.indexOf('<defName>' + n.defName + '</defName>');
    const off = at >= 0 ? at : text.indexOf('Name="' + n.defName + '"');
    try {
      const [desc, links] = await Promise.all([
        api.brain('formOf', { text, offset: off, want: window.BUILD_WANT }),
        api.brain('projectLinks', { defName: n.defName }),
      ]);
      if (!still()) return null;
      Builder.desc = desc; Builder.links = links;
    } catch (e) { if (still()) $('ovSide').innerHTML = `<div class="hint">${esc(e.message)}</div>`; return null; }
    Builder.render();
    return Builder.desc;
  },
  // A form view whose changes go into the selected def's file.
  makeView() {
    const v = Object.create(FormView);
    v.pinned = new Set(); v.open = new Set(); v.tab = null;
    v.desc = Builder.desc;
    v.currentText = () => Builder.text;
    v.edit = (ops) => Builder.edit(ops);
    v.refresh = () => Builder.reload();
    v.render = () => Builder.render();
    return v;
  },
  async edit(ops, defName) {
    const n = Builder.node;
    if (!n || !ops.length) return null;
    // text typed in Script and not saved yet is saved first: the panel's change (and its Undo) go on top of it
    const tab = S.tabs.find(x => x.dirty && x.path.toLowerCase() === n.file.toLowerCase());
    if (tab) await saveTab(tab);
    try { await Safety.step(t('sf.change', { name: n.label || n.defName }), () => FormView.applyToFile(n.file, defName || n.defName, ops)); }
    catch (e) { $('stLibrary').textContent = t('form.editFailed', { error: e.message }); return null; }
    await Builder.reload();
    // a pack animal needs pictures of its load (without them the game says an error the first time it carries something)
    if (ops.some(o => /packAnimal$/.test(o.path || '') && o.value === 'true') && typeof LIFE !== 'undefined') { const k = await LIFE.ensurePack(defName || n.defName).catch(() => 0); if (k) $('stLibrary').textContent = PX.tx(`Its load was drawn too: ${k} pictures ending in Pack.`, `También se dibujó su carga: ${k} imágenes que acaban en Pack.`); }
    return true;
  },

  render() {
    const box = $('ovSide'), d = Builder.desc, n = Builder.node;
    const scroll = box.scrollTop;
    box.innerHTML = '';
    if (!d || !d.root) { Builder.renderEmpty(); return; }
    const v = Builder.view = Builder.makeView();
    const kind = d.kind === 'auto' ? Builder.kindFromTag(d.tag) : d.kind;
    Builder.kind = kind;
    // header: picture, name, kind
    const head = el('div', 'bhead');
    const pic = el('div', 'bpic');
    pic.title = t('bld.dropPicture');
    head.appendChild(pic);
    const meta = el('div', 'bmeta');
    const lab = el('input', 'blabel'); lab.type = 'text'; lab.value = d.label || ''; lab.dataset.key = 'label';
    lab.placeholder = t('bld.name');
    lab.onchange = () => v.commit(v.find(d.root, 'label') || { path: 'label', present: false }, lab.value);
    const labRow = el('div', 'blabrow'); labRow.append(lab, LocLang.button(d.defName || n.defName));
    meta.appendChild(labRow);
    head.dataset.kind = kind;
    const kn = t('form.kind.' + kind);
    meta.appendChild(el('div', 'small', `${d.defName || n.defName} · ${kn.startsWith('form.kind.') ? d.tag : kn}`));
    const acts = el('div', 'bacts');
    const open = el('button', 'mini', t('bld.openScript'));
    open.onclick = async () => { WS.show('script'); await openFile(n.file, { line: n.line }); };
    const del = el('button', 'mini fdel', t('bld.delete'));
    del.onclick = () => Builder.deleteDef();
    acts.append(open, del);
    DUPE.buttons(acts, n);
    meta.appendChild(acts);
    head.appendChild(meta);
    box.append(SIMPLE.bar(), head);
    PIP.met(kind);
    // 📷 anything that can be drawn: a picture of it in the real game (biomes have it in their own card)
    const showIt = GameTest.showOf(n, BodyNodes.defElement()), useIt = n.kind === 'BiomeDef' ? null : GameTest.tryOf(n, BodyNodes.defElement());
    if (showIt || useIt) {
      const b = el('button', 'mini', '📷'); b.title = GameTest.tx('Try it in the game: starts RimWorld and takes a picture', 'Probar en el juego: arranca RimWorld y hace una foto'); b.dataset.key = 'gt#open';
      const holder = el('div'); let on = !!GameTest.results[n.defName] || GameTest.now?.def === n.defName;
      const draw = () => { holder.innerHTML = ''; if (on) GameTest.box(holder, n.defName, showIt && (() => ({ show: showIt })), '', useIt); };
      b.onclick = () => { on = !on; draw(); }; draw();
      acts.appendChild(b); box.appendChild(holder);
    }
    const descNode = v.find(d.root, 'description');
    if (descNode) { const dr = v.row(descNode, 'description'); const two = el('span', 'lldescs'); two.append(LocLang.button(d.defName || n.defName, 'lldesc'), FieldDice.sentence(d.defName || n.defName)); dr.appendChild(two); box.appendChild(dr); }
    Builder.pictureSection(box, pic, d, n, kind);
    if (['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building'].includes(kind)) Builder.costSection(box, d, v, kind);
    // properties: the ones always there for this kind, the ones it has, and "+ Add property"
    const caps = window.BUILD_CAPS.filter(c => c.kinds.includes(kind));
    const every = caps.filter(c => (c.core || []).includes(kind) || Builder.has(c, d));
    const active = every.filter(c => SIMPLE.hasCard(c, kind)), folded = every.filter(c => !active.includes(c));       // Simple: the ones that matter
    const sec = el('div', 'bsec');
    sec.appendChild(el('h4', '', t('bld.properties')));
    // the cards under a header for each moment: "When eaten", "Nearby"...
    let lastGroup = null;
    for (const g of window.BUILD_GROUPS) for (const c of active.filter(x => x.g === g.id)) {
      if (g.id !== lastGroup) {
        // the trigger's header, with its own "+" to stack more events on it
        const hd = el('div', 'bgrouphead', Builder.tx(g.t) + ' ');
        const more = caps.filter(x => x.g === g.id && !every.includes(x));
        if (more.length) { const pb = el('button', 'mini', '＋'); pb.title = t('bld.addHere'); pb.dataset.group = g.id; pb.onclick = () => Builder.capMenu(pb, more, d, g.id); hd.appendChild(pb); }
        sec.appendChild(hd); lastGroup = g.id;
      }
      sec.appendChild(Builder.capCard(c, d, v, kind));
    }
    const others = Builder.otherParts(d, v, caps);
    const foldParts = SIMPLE.on() && !SIMPLE.opened('parts');
    SIMPLE.also(sec, folded, foldParts ? others.length : 0);
    if (others.length && !foldParts) { sec.appendChild(el('div', 'bgrouphead', t('bld.otherParts'))); for (const c of others) sec.appendChild(c); }
    const addRow = el('div', 'baddrow');
    const add = el('button', 'primary', t('bld.addProperty'));
    add.onclick = () => Builder.capMenu(add, caps.filter(c => !every.includes(c)), d);
    addRow.appendChild(add);
    sec.appendChild(addRow);
    const anyField = el('div', 'banyfield' + (SIMPLE.on() ? ' hidden' : ''));
    anyField.appendChild(el('div', 'small', t('bld.anyField')));
    anyField.appendChild(v.addField(d.root));
    sec.appendChild(anyField);
    box.appendChild(sec);
    box.scrollTop = scroll;
  },
  kindFromTag(tag) {
    if (/\.LayoutDef$/.test(tag || '')) return 'layout';
    if (/\.StudioInspectTabDef$/.test(tag || '')) return 'inspectTab';
    if (/\.StudioValuesDef$/.test(tag || '')) return 'pawnValues';
    if (/\.StudioBodyPartDef$/.test(tag || '')) return 'bodyForAll';
    if (/\.StudioSettingsDef$/.test(tag || '')) return 'modSettings';
    if (/\.StudioSameThingDef$/.test(tag || '')) return 'sameThing';
    if (/\.StudioActivityDef$/.test(tag || '')) return 'activity';
    if (/\.StudioPoolDef$/.test(tag || '')) return 'pool';
    if (/\.StudioKitchenDef$/.test(tag || '')) return 'kitchen';
    if (/\.StudioAmmoDef$/.test(tag || '')) return 'ammoRules';
    if (/\.StudioLessonDef$/.test(tag || '')) return 'lesson'; if (/\.StudioRoutineDef$/.test(tag || '')) return 'routine'; if (/\.StudioColonyDef$/.test(tag || '')) return 'colony';
    if (/\.StudioEvolveDef$/.test(tag || '')) return 'evolving';
    if (/\.Studio(Scar|Touch|Nemesis)Def$/.test(tag || '')) return { Scar: 'scars', Touch: 'touch', Nemesis: 'nemesis' }[/Studio(\w+?)Def$/.exec(tag)[1]];
    return { ScenarioDef: 'scenario', StructureLayoutDef: 'structureLayout', LayoutRoomDef: 'layoutRoom', PawnKindDef: 'pawnKind', FactionDef: 'faction', GeneDef: 'gene', XenotypeDef: 'xenotype', AbilityDef: 'ability', BackstoryDef: 'backstory', BodyDef: 'body', BodyPartDef: 'bodyPart', NeedDef: 'need', ThinkTreeDef: 'behavior', MainButtonDef: 'mainTab', PawnTableDef: 'pawnTable', DesignationCategoryDef: 'designation', ResearchTabDef: 'researchTab', GameConditionDef: 'condition', BiomeDef: 'biome', TerrainDef: 'terrain', WeatherDef: 'weather', StatDef: 'stat', ThingCategoryDef: 'thingCategory', SoundDef: 'sound', SongDef: 'song', KeyBindingDef: 'keyBinding', RulePackDef: 'rulePack',
      DesignatorDropdownGroupDef: 'menuGroup', GeneCategoryDef: 'geneSection', XenotypeIconDef: 'xenoIcon', AbilityGroupDef: 'abilityGroup', TipSetDef: 'tips', ScenPartDef: 'scenPart', LandingOutcomeDef: 'landing', NegativeFishingOutcomeDef: 'badCatch',
      MemeDef: 'meme', IssueDef: 'issue', PreceptDef: 'precept', RitualPatternDef: 'ritual', RitualBehaviorDef: 'ritualSteps', RitualOutcomeEffectDef: 'ritualOutcome', StyleCategoryDef: 'style', ThingStyleDef: 'thingStyle' }[tag] || 'auto';
  },

  // Is a property there? (set here or by a parent)
  has(c, d) {
    const v = Builder.view || FormView;
    const live = (p) => { const x = v.find(d.root, p); return x && (x.present || x.inheritedObj || x.inherited != null || (x.fromParent && x.fromParent.length)); };
    if (c.special) return Builder.specialHas(c, d);
    if (c.comp || c.compClass) return !!Builder.compItem(c, d) || Builder.compInherited(c, d);
    if (c.has) return live(c.has);
    if (c.list) return live(c.list);
    return (c.f || []).some(live);
  },
  compItem(c, d) {
    const comps = (Builder.view || FormView).find(d.root, 'comps');
    return (comps?.children || []).find(x => c.comp ? (x.cls || '').endsWith(c.comp) : (x.children || []).some(y => y.name === 'compClass' && y.value === c.compClass));
  },
  compInherited(c, d) {
    const comps = (Builder.view || FormView).find(d.root, 'comps');
    return (comps?.fromParent || []).some(x => c.comp ? (x.cls || '').endsWith(c.comp) : String(x.value || '').includes(c.compClass));
  },
  ownComps(d) { const comps = (Builder.view || FormView).find(d.root, 'comps'); return comps && comps.present ? (comps.children || []).length : 0; },

  // The ops "+ Add property" writes for a property.
  // The ops "+ Add property" writes. Parts are added at the end of <comps>: "next" counts them so
  // setc writes into the main part (comp) and compOf adds a helper part with its own fields.
  addOps(c, d) {
    let next = Builder.ownComps(d), main = -1;
    const ops = [];
    for (const a of c.add || []) {
      switch (a[0]) {
        case 'set': ops.push({ op: 'set', path: a[1], value: a[2] }); break;
        case 'addItem': ops.push({ op: 'addItem', path: a[1], value: a[2] }); break;
        case 'add': ops.push({ op: 'add', path: a[1] }); break;
        // nsComp: a part from the mod's Studio Events DLL (its class needs the mod's namespace)
        case 'comp': main = next++; ops.push({ op: 'addItem', path: 'comps', cls: c.nsComp ? StudioEventsUI.ns + '.' + c.comp : c.comp }); break;
        case 'compc': main = next++; ops.push({ op: 'addItem', path: 'comps' }, { op: 'set', path: `comps/li[${main}]/compClass`, value: c.compClass }); break;
        case 'setc': ops.push({ op: 'set', path: `comps/li[${main}]/${a[1]}`, value: a[2] }); break;
        case 'addc': ops.push({ op: 'addItem', path: `comps/li[${main}]/${a[1]}`, value: a[2] }); break;
        case 'compOf': {
          // a helper part (CompProperties_Usable for a serum) - only when the def does not have it yet
          const has = (Builder.view.find(d.root, 'comps')?.children || []).some(x => (x.cls || '').endsWith(a[1]));
          if (has) break;
          const k = next++;
          ops.push({ op: 'addItem', path: 'comps', cls: a[1] });
          for (const [f, v] of a[2] || []) ops.push({ op: 'set', path: `comps/li[${k}]/${f}`, value: v });
          break;
        }
      }
    }
    Builder.lastMain = main;
    return ops;
  },
  removeOps(c, d) {
    const v = Builder.view || FormView;
    if (c.comp || c.compClass) {
      const it = Builder.compItem(c, d);
      const ops = it ? [{ op: 'remove', path: it.path }] : [];
      for (const p of c.pre || []) if (v.find(d.root, p)?.present) ops.push({ op: 'remove', path: p });
      return ops;
    }
    const paths = c.remove || (c.list ? [c.list] : c.f || []);
    // remove in reverse so earlier paths stay valid
    return paths.filter(p => v.find(d.root, p)?.present).reverse().map(p => ({ op: 'remove', path: p }));
  },

  // The "+" menu: the friendly properties and events first, then every part the game and the mods have
  // (read from their code, most used first), all with a search bar.
  capMenu(anchor, caps, d, onlyGroup) {
    Builder.closeMenus();
    const menu = el('div', 'bmenu bcapmenu');
    menu.id = 'bCapMenu';
    const search = el('input', 'bmsearch'); search.type = 'text'; search.placeholder = t('bld.searchParts'); search.id = 'bCapSearch';
    const list = el('div', 'bcaplist');
    menu.append(search, list);
    const families = Builder.partFamilies(Builder.kind);
    let parts = null, first = onlyGroup ? null : SIMPLE.adds(Builder.kind);
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      list.innerHTML = '';
      const hit = (txt) => !q || txt.toLowerCase().includes(q);
      for (const g of window.BUILD_GROUPS) {
        const items = caps.filter(c => c.g === g.id && (!first || q || first.has(c.id)) && hit(Builder.tx(c.t) + ' ' + c.t[0] + ' ' + (c.comp || '') + ' ' + (c.f || []).join(' ')));
        if (!items.length) continue;
        list.appendChild(el('div', 'bpgroup', Builder.tx(g.t)));
        for (const c of items) {
          const b = el('div', 'bmitem');
          b.dataset.cap = c.id;
          b.textContent = Builder.tx(c.t);
          b.onclick = async () => { Builder.closeMenus(); await Builder.addCap(c, d); };
          list.appendChild(b);
        }
      }
      if (onlyGroup) return;
      if (first && !q) { const b = el('div', 'bmitem'); b.dataset.cap = '*all'; b.textContent = SIMPLE.tx(`All of them (${caps.length})…`, `Todas (${caps.length})…`); b.onclick = () => { first = null; draw(); }; list.appendChild(b); return; }
      if (!parts) { list.appendChild(el('div', 'small dim', t('bld.loadingParts'))); return; }
      // every part, grouped by when it acts (from its name), most used first
      const groups = new Map();
      for (const p of parts) {
        if (!hit(p.cls + ' ' + Builder.human(p.cls) + ' ' + (p.example || '') + ' ' + p.asm)) continue;
        const g = Builder.partGroup(p);
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(p);
      }
      if (groups.size) list.appendChild(el('div', 'bpgroup ballparts', t('bld.allParts', { n: parts.length })));
      for (const [g, arr] of [...groups.entries()].sort((x, y) => y[1].length - x[1].length)) {
        arr.sort((x, y) => y.uses - x.uses || x.cls.localeCompare(y.cls));
        list.appendChild(el('div', 'bpgroup sub', t('bld.pg.' + g) + ` (${arr.length})`));
        for (const p of arr.slice(0, q ? 200 : 25)) {
          const b = el('div', 'bmitem bpart');
          b.dataset.part = p.cls;
          b.innerHTML = `<span>${esc(Builder.human(p.cls))}</span><span class="small dim">${esc(p.cls)}${p.asm !== 'Assembly-CSharp' ? ' · ' + esc(p.asm) : ''}${p.uses ? ' · ' + esc(t('form.used', { n: p.uses })) : ''}${p.example ? ' · ' + esc(t('bld.example', { d: p.example })) : ''}</span>`;
          b.onclick = async () => { Builder.closeMenus(); await Builder.addPart(p, d); };
          list.appendChild(b);
        }
        if (!q && arr.length > 25) list.appendChild(el('div', 'small dim', t('bld.searchMore', { n: arr.length - 25 })));
      }
      if (!list.childNodes.length) list.appendChild(el('div', 'hint', t('ui.noResults')));
    };
    search.oninput = draw;
    draw();
    if (families.length && !onlyGroup) Promise.all(families.map(f => api.brain('parts', { family: f }).then(r => r.map(x => ({ ...x, family: f }))).catch(() => []))).then(r => { parts = r.flat(); draw(); });
    list.appendChild(el('div', 'small dim bnote', t('bld.eventsHelp')));
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(window.innerWidth - 470, r.left - 120)) + 'px';
    menu.style.top = Math.max(8, Math.min(window.innerHeight - 560, r.top - 300)) + 'px';
    setTimeout(() => document.addEventListener('mousedown', Builder.outside), 0);
    search.focus();
    return menu;
  },
  // Which part families a kind of def can take.
  partFamilies(kind) {
    if (kind === 'hediff') return ['hediffComp'];
    if (kind === 'ability') return ['abilityComp'];
    if (['item', 'food', 'drug', 'medicine'].includes(kind)) return ['comp', 'outcome'];
    if (['meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant', 'projectile', 'animal', 'race'].includes(kind)) return ['comp'];
    return [];
  },
  // "CompProperties_GiveHediffSeverity" -> "Give hediff severity"
  human(cls) {
    const n = cls.split('.').pop().replace(/^(HediffCompProperties_|CompProperties_Ability|CompProperties_|IngestionOutcomeDoer_|HediffGiver_|CompAbilityEffect_|Comp)/, '');
    const w = n.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').trim();
    return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : cls;
  },
  // When a part acts, guessed from its name (the game names them well).
  partGroup(p) {
    if (p.family === 'outcome') return 'eaten';
    if (p.family === 'hediffComp') return /Kill|Death|Dies/.test(p.cls) ? 'dies' : /Severity|Disappear|Immuniz|Tend|Heal/.test(p.cls) ? 'time' : /Mental|Thought|Mood/.test(p.cls) ? 'mind' : 'has';
    if (p.family === 'abilityComp') return 'cast';
    const c = p.cls;
    if (/UseEffect|Usable|Targetable/.test(c)) return 'used';
    if (/Explosive|Explode|Detonat|Damage/.test(c)) return 'damaged';
    if (/Spawner|Spawn/.test(c)) return 'often';
    if (/CauseHediff|GiveHediff|Aura|AoE|Radius|Emanat|Psychic/.test(c)) return 'near';
    if (/Apparel|Wear/.test(c)) return 'worn';
    if (/Equippable|Verb|Reloadable|Biocod|Weapon/.test(c)) return 'held';
    if (/Milk|Shear|Egg|Gather|Hatch/.test(c)) return 'produces';
    if (/Rottable|Ingest|Drug|Food/.test(c)) return 'eaten';
    if (/Power|Refuel|Breakdown|Flick|Facility|Door|Bed|Glower|Heat|Temperature|Glow|Building|Storage|Gizmo/.test(c)) return 'building';
    if (/Plant|Harvest|Grow/.test(c)) return 'plant';
    return 'other';
  },
  // Adds any part of the game: the friendly card shows its fields, set or not, ready to fill in.
  async addPart(p, d) {
    if (p.family === 'outcome') return Builder.edit([{ op: 'addItem', path: 'ingestible/outcomeDoers', cls: p.cls }]);
    if (p.compClass) { const n = Builder.ownComps(d); return Builder.edit([{ op: 'addItem', path: 'comps' }, { op: 'set', path: `comps/li[${n}]/compClass`, value: p.cls }]); }
    return Builder.edit([{ op: 'addItem', path: 'comps', cls: p.cls }]);
  },
  // Parts (comps, outcome doers) the def has that no friendly card shows: one card each with all their fields.
  otherParts(d, v, caps) {
    const box = [];
    const known = (x) => caps.some(c => (c.comp && (x.cls || '').endsWith(c.comp)) || (c.compClass && (x.children || []).some(y => y.name === 'compClass' && y.value === c.compClass)) || (c.doer && (x.cls || '').endsWith(c.doer))
      || (c.hides && c.hides.test(x.cls || (x.children || []).find(y => y.name === 'compClass')?.value || '')));
    const lists = [['comps', v.find(d.root, 'comps')], ['outcome', v.find(d.root, 'ingestible/outcomeDoers')]];
    for (const [fam, node] of lists) for (const it of node?.children || []) {
      if (known(it)) continue;
      // Studio Events rules have their own card
      if (/^RMS_[A-Za-z0-9_]+\./.test(it.cls || '')) continue;
      const cls = it.cls || (it.children || []).find(y => y.name === 'compClass')?.value || '';
      const card = el('div', 'bcap');
      card.dataset.part = cls;
      const head = el('div', 'bcaphead');
      head.appendChild(el('b', '', Builder.human(cls || 'part') + ' '));
      head.lastChild.appendChild(el('span', 'small dim', cls));
      const x = el('button', 'mini fdel', '×'); x.title = t('bld.removeProperty'); x.onclick = () => Builder.edit([{ op: 'remove', path: it.path }]);
      head.appendChild(x);
      card.appendChild(head);
      if (it.kind === 'object') card.appendChild(v.object(it));
      box.push(card);
    }
    return box;
  },
  async addCap(c, d) {
    SIMPLE.expand('card:' + c.id); SIMPLE.expand('f:' + c.id);          // what the person adds stays in sight
    if (c.special) return Builder.specialAdd(c, d);
    if (c.nsComp) await StudioEventsUI.namespace();
    if (c.create) {
      // a property that points at a new def (a thought when eaten): pick one or make one
      return Builder.pickOrCreate(c.create.what, c.create.path);
    }
    const ops = Builder.addOps(c, d);
    if (!ops.length) { for (const p of c.f || []) Builder.view.pinned.add(p); Builder.render(); return null; }
    if (c.pick && Builder.lastMain >= 0) {
      // the part points at a def (the hediff it gives, the ability it grants): choose one or make one
      const main = Builder.lastMain;
      const keep = Builder.sel;
      const name = await Builder.pickDef(c.pick.what, c.pick.template);
      // making a new def selects it: come back to this one before writing the part
      if (Builder.sel !== keep) await Builder.select(keep);
      if (!name) return null;
      ops.push({ op: 'set', path: `comps/li[${main}]/${c.pick.field}`, value: name });
    }
    const r = await Builder.edit(ops);
    if (c.after === 'forcedMiss') await Builder.forcedMiss(true);
    if (c.nsComp) await StudioEventsUI.build();
    return r;
  },
  // The game wants a forced-miss radius on guns that fire exploding bullets (and only on those).
  async forcedMiss(on) {
    const n = Builder.node;
    for (const g of (Builder.links?.usedBy || [])) {
      if (g.tag !== 'ThingDef') continue;
      const text = await api.read(g.file);
      const i = text.indexOf('<defName>' + g.defName + '</defName>');
      const block = text.slice(i, text.indexOf('</ThingDef>', i));
      if (!block.includes('<defaultProjectile>' + n.defName + '</defaultProjectile>')) continue;
      try { await FormView.applyToFile(g.file, g.defName, [on ? { op: 'set', path: 'verbs/li[0]/forcedMissRadius', value: '1.9' } : { op: 'remove', path: 'verbs/li[0]/forcedMissRadius' }]); } catch (e) { }
    }
  },
  // Choose a def (hediff, ability, thought...) or make a new one from a template; returns its defName.
  async pickDef(what, templateId) {
    // a statue of somebody (makerart.js): only those of this mod
    if (what === 'statue') {
      const l = []; for (const n of Overview.nodes || []) if (/ThingDef$/.test(n.kind)) { const s = await api.read(n.file).catch(() => ''), i = s.indexOf(`<defName>${n.defName}</defName>`); if (i >= 0 && s.slice(i, s.indexOf('</ThingDef>', i)).includes('CompProperties_StudioPortrait')) l.push({ defName: n.defName, label: n.label || n.defName, from: { source: 'project' } }); }
      const r = await Builder.pick(PX.tx('Which statue?', '¿Qué estatua?'), l, { create: { label: PX.tx('Make a statue of somebody first (work of art maker)', 'Crear antes una estatua de alguien (creador de obras de arte)') } }); if (!r) return null; if (!r.create) return r.defName; await MAKER.open('artwork', { opt: { what: 'portrait' } }); return null;
    }
    const type = { hediff: 'HediffDef', thought: 'ThoughtDef', ability: 'AbilityDef', need: 'NeedDef', gene: 'GeneDef', menuGroup: 'DesignatorDropdownGroupDef' }[what];
    let items = [];
    try { items = (await api.brain('defOptions', { type, query: '', limit: 500 })).map(r => ({ defName: r.defName, label: r.label || r.defName, from: { source: r.project ? 'project' : 'game', mod: r.mod } })); } catch (e) { }
    const tp = templateId && window.BUILD_TEMPLATES.find(x => x.id === templateId);
    const r = await Builder.pick(t('bld.pick_' + what), items, tp ? { create: { label: t('bld.new_' + what) } } : null);
    if (!r) return null;
    if (!r.create) return r.defName;
    const keep = Builder.sel;
    const base = (Builder.desc.label || 'thing');
    const label = what === 'hediff' ? base + (templateId === 'auraHediff' ? ' exposure' : ' effect') : what === 'ability' ? base + ' power' : what === 'gene' ? base + ' gene' : what === 'menuGroup' ? base + (S.lang === 'es' ? ' y más' : ' and more') : base + ' thought';
    const made = await Builder.create(tp, label, label);
    await Builder.select(keep);
    return made;
  },

  // One property card: its title, its fields, × to remove it.
  capCard(c, d, v, kind) {
    const card = el('div', 'bcap');
    card.dataset.cap = c.id;
    const head = el('div', 'bcaphead');
    head.appendChild(el('b', '', Builder.tx(c.t)));
    if (!(c.core || []).includes(kind) && !c.special) {
      const x = el('button', 'mini fdel', '×');
      x.title = t('bld.removeProperty');
      x.onclick = async () => { const ops = Builder.removeOps(c, d); if (ops.length) await Builder.edit(ops); };
      head.appendChild(x);
    }
    card.appendChild(head);
    if (c.note) card.appendChild(el('div', 'small dim bnote', t(c.note)));
    if (c.noteT) card.appendChild(el('div', 'small dim bnote', Builder.tx(c.noteT)));
    if (c.special) { Builder.specialBody(c, d, v, card); return card; }
    if (c.comp || c.compClass) {
      for (const p of c.pre || []) { const x = v.find(d.root, p); if (x) card.appendChild(v.row(x, p)); }
      const it = Builder.compItem(c, d);
      if (it && c.presets) card.appendChild(Builder.presetRow(c, it.path, it));
      if (it) { for (const f of c.f || []) { const x = v.find(it, f); if (x) card.appendChild(v.row(x)); } }
      else if (Builder.compInherited(c, d)) {
        card.appendChild(el('div', 'small', t('form.compFromParent', { comp: c.comp || c.compClass })));
        const b = el('button', 'mini', t('form.copyItems'));
        b.onclick = () => Builder.edit([{ op: 'copyInherited', path: 'comps' }]);
        card.appendChild(b);
      }
      return card;
    }
    if (c.presets && c.presetBase) { const base = v.find(d.root, c.presetBase); if (base) card.appendChild(Builder.presetRow(c, c.presetBase, base)); }
    let more = 0;
    for (const p of c.f || []) {
      const x = v.find(d.root, p);
      if (!x) continue;
      if (SIMPLE.hasField(c, kind, p)) card.appendChild(v.row(x, p)); else more++;
    }
    SIMPLE.moreFields(card, c, more);
    if (c.list) { const x = v.find(d.root, c.list); if (x) card.appendChild(v.list(x, c.item)); }
    return card;
  },

  // ---- picture ------------------------------------------------------------------------------------
  texNode(d) {
    const v = Builder.view, icon = { meme: 'iconPath', issue: 'iconPath', style: 'iconPath', ritual: 'iconPathOverride' }[Builder.kind];      // ideology keeps its picture in another place
    return icon ? v.find(d.root, icon) : v.find(d.root, 'graphicData/texPath') || v.find(d.root, 'texPath');
  },
  pictureSection(box, pic, d, n, kind) {
    const v = Builder.view;
    const tn = Builder.texNode(d);
    const own0 = tn ? (tn.present ? tn.value : tn.inherited) : null, tex = own0 || (kind === 'animal' ? n.texPath : null);
    if (tex) FormView.picture(tex).then(src => { if (src) { const i = el('img'); i.src = src; pic.appendChild(i); } else pic.textContent = t('form.noPicture'); });
    else pic.textContent = t('form.noPicture');
    // drop a PNG on the picture
    pic.ondragover = (e) => { e.preventDefault(); pic.classList.add('drop'); };
    pic.ondragleave = () => pic.classList.remove('drop');
    pic.ondrop = async (e) => { e.preventDefault(); pic.classList.remove('drop'); const f = e.dataTransfer.files[0]; if (f) await Builder.usePicture(api.pathForFile(f)); };
    if (!own0 && kind === 'animal') { const s = el('div', 'bsec'), r = el('div', 'bbtns'); r.append(SPR.mineButton(kind), SPR.cardButtons(kind)); s.append(el('h4', '', t('bld.picture')), r); box.appendChild(s); return; }
    if (!tn) return;
    const sec = el('div', 'bsec');
    sec.appendChild(el('h4', '', t('bld.picture')));
    const row = el('div', 'bbtns');
    const choose = el('button', '', t('bld.chooseFile'));
    choose.onclick = async () => { const f = await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png'] }] }); if (f) await Builder.usePicture(f); };
    const draw = el('button', '', t('bld.drawArt'));
    draw.onclick = () => Builder.drawInArt();
    row.append(choose, SPR.mineButton(kind), draw);
    const shapes = SPR.cardButtons(kind); if (shapes) row.appendChild(shapes);
    sec.appendChild(row);
    sec.appendChild(v.row(tn, tn.path));
    const gc = v.find(d.root, 'graphicData/graphicClass');
    if (gc) sec.appendChild(v.row(gc, 'graphicData/graphicClass'));
    // vehicles and wearable helpers are drawn by their own class (seen from above, three sides), not as clothes
    const tc = v.find(d.root, 'thingClass');
    const own = /Apparel_Studio(Vehicle|Wearable)$/.test(String((tc && (tc.present ? tc.value : tc.inherited)) || ''));
    if (own) { sec.appendChild(el('div', 'small dim', t('veh.picNote'))); if (window.VehiclePaint) sec.appendChild(VehiclePaint.button()); }
    else if (kind === 'apparel') Builder.wornSection(sec, d);
    box.appendChild(sec);
  },
  // Where a picture of this def goes inside Textures/ (a path of its own in the project).
  picBase(d) {
    const n = Builder.node, name = n.defName.replace(/^[A-Za-z0-9]+_/, '');
    const folder = { building: 'Building', plant: 'Plant', projectile: 'Projectile', apparel: 'Item/Apparel', hair: 'Hair', animal: 'Pawn/Animal' }[Builder.kind] || 'Item';
    const ui = { meme: 'Memes', issue: 'Issues', style: 'StyleCategories', ritual: 'Rituals', xenoIcon: 'Xenotypes' }[Builder.kind];
    if (ui) return `UI/${ui}/${n.defName}`;
    return `Things/${folder}/${name}/${name}`;
  },
  async usePicture(file) {
    const d = Builder.desc, n = Builder.node;
    if (!file || !/\.png$/i.test(file)) { $('stLibrary').textContent = t('bld.onlyPng'); return null; }
    const tn = Builder.texNode(d);
    const gc = Builder.view.find(d.root, 'graphicData/graphicClass');
    const cls = gc ? (gc.present ? gc.value : gc.inherited) || 'Graphic_Single' : (tn.path === 'texPath' && Builder.kind !== 'xenoIcon' ? 'Graphic_Multi' : 'Graphic_Single');
    let base = Builder.picBase(d), dest;
    if (/Multi/.test(cls)) dest = base + '_south';                               // the game turns it for the other sides when they are missing
    else if (/StackCount|Random|Collection|Flicker|MealVariants/.test(cls)) { base = base.replace(/\/[^/]+$/, ''); dest = base + '/' + n.defName.replace(/^[A-Za-z0-9]+_/, '') + '_a'; }
    else dest = base;
    await api.writeBase64(S.project + '\\Textures\\' + dest.replace(/\//g, '\\') + '.png', await api.readBase64(file));
    await Builder.edit([{ op: 'set', path: tn.path, value: base }]); if (typeof TINT !== 'undefined' && !TINT.CREATURES.includes(Builder.kind)) await TINT.after({ kind: Builder.kind });
    Overview.thumbs.clear(); await Overview.refresh(); document.querySelectorAll(".ovcard").forEach(c => c.classList.toggle('sel', c.dataset.def === Builder.sel));
    $('stLibrary').textContent = t('bld.pictureSet', { path: 'Textures/' + dest + '.png' });
    return dest;
  },
  drawInArt() {
    const base = Builder.picBase(Builder.desc);
    WS.show('art');
    Art.newDoc(Builder.kind === 'building' ? 128 : 64, Builder.kind === 'building' ? 128 : 64);
    Art.state.lastExport = base;
    $('stLibrary').textContent = t('bld.drawHelp', { path: base });
  },
  // Apparel on the body: one picture per body type (wornGraphicPath_<Body>_south...), hats one picture.
  async wornSection(sec, d) {
    const v = Builder.view;
    const wn = v.find(d.root, 'apparel/wornGraphicPath');
    if (!wn) return;
    const layers = v.find(d.root, 'apparel/layers');
    const onHead = [...(layers?.children || []), ...(layers?.fromParent || [])].some(x => /Overhead|EyeCover/.test(x.value || ''));
    const box = el('div', 'bworn');
    box.appendChild(el('div', 'small', t(onHead ? 'bld.wornHat' : 'bld.wornHelp')));
    const cur = wn.present ? wn.value : wn.inherited;
    const name = Builder.node.defName.replace(/^[A-Za-z0-9]+_/, '');
    const base = `Things/Pawn/Humanlike/Apparel/${name}/${name}`;
    for (const body of onHead ? [''] : ['Male', 'Female', 'Thin', 'Hulk', 'Fat']) {
      const r = el('div', 'bwrow');
      const rel = (cur || base) + (body ? '_' + body : '') + '_south';
      const mine = S.project + '\\Textures\\' + rel.replace(/\//g, '\\') + '.png';
      const st = el('span', 'small', '…');
      api.exists(mine).then(x => { st.textContent = x ? '✓ ' + t('bld.yours') : (cur && !cur.startsWith(base) ? t('bld.gameOrMod') : t('bld.missing')); });
      const b = el('button', 'mini', t('bld.chooseFile'));
      b.onclick = async () => {
        const f = await api.openFileDialog({ filters: [{ name: 'PNG', extensions: ['png'] }] });
        if (!f) return;
        await api.writeBase64(S.project + '\\Textures\\' + (base + (body ? '_' + body : '') + '_south').replace(/\//g, '\\') + '.png', await api.readBase64(f));
        if (cur !== base) await Builder.edit([{ op: 'set', path: 'apparel/wornGraphicPath', value: base }]); else Builder.render();
      };
      r.append(el('span', 'bwname', body || t('bld.head')), st, b);
      box.appendChild(r);
    }
    sec.appendChild(box);
  },

  // ---- costs and materials --------------------------------------------------------------------------
  async costSection(box, d, v, kind) {
    const sec = el('div', 'bsec');
    sec.appendChild(el('h4', '', t(kind === 'building' ? 'bld.builtFrom' : 'bld.madeFrom')));
    const cost = v.find(d.root, 'costList');
    const mats = await Builder.catalog('materials');
    const byName = new Map(mats.map(m => [m.defName, m]));
    const list = el('div', 'bcost');
    const entries = [...(cost?.children || []).filter(x => x.kind === 'entry'), ...(cost?.fromParent || []).map(x => ({ ...x, inh: true, path: 'costList/' + x.name }))];
    for (const e of entries) {
      const r = el('div', 'bcrow' + (e.inh ? ' inh' : ''));
      const m = byName.get(e.name);
      const sw = el('span', 'bpsw'); if (m?.color) sw.style.background = Builder.cssColor(m.color);
      r.appendChild(sw);
      r.appendChild(el('span', 'bcname', (m?.label || e.name) + (m && m.from.source !== 'game' && m.from.source !== 'project' ? ' · ' + m.from.mod : '')));
      r.appendChild(v.entryValue({ ...e, present: !e.inh, inherited: e.inh ? e.value : null }));
      if (!e.inh) { const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.edit([{ op: 'remove', path: e.path }]); r.appendChild(x); }
      list.appendChild(r);
    }
    sec.appendChild(list);
    const addMat = el('button', '', t('bld.addMaterial'));
    addMat.onclick = async () => {
      const it = await Builder.pick(t('bld.pickMaterial'), mats, { create: { label: t('bld.newMaterial') } });
      if (!it) return;
      if (it.create) { const tp = await Builder.pickTemplate('materials'); if (tp) await Builder.askName(tp); return; }
      const need = await Builder.needMod(it.from);
      if (!need.ok) return;
      const ops = [{ op: 'set', path: 'costList/' + it.defName, value: '10' }];
      if (need.mayRequire) ops.push({ op: 'attr', path: 'costList/' + it.defName, name: 'MayRequire', value: need.mayRequire });
      await Builder.edit(ops);
    };
    sec.appendChild(addMat);
    // "made from any ...": the material kinds a player can choose
    const sc = v.find(d.root, 'stuffCategories');
    if (sc) {
      const have = new Set([...(sc.children || []).map(x => x.value), ...(sc.fromParent || []).map(x => x.value)]);
      const own = new Set((sc.children || []).map(x => x.value));
      const row = el('div', 'bstuff');
      row.appendChild(el('div', 'small', t('bld.anyMaterial')));
      let cats = [];
      try { cats = await api.brain('defOptions', { type: 'StuffCategoryDef', query: '', limit: 60 }); } catch (e) { }
      for (const c of cats) {
        const lab = el('label', 'bchip' + (have.has(c.defName) ? ' on' : ''));
        const cb = el('input'); cb.type = 'checkbox'; cb.checked = have.has(c.defName); cb.disabled = have.has(c.defName) && !own.has(c.defName);
        cb.dataset.key = 'stuff#' + c.defName;
        cb.onchange = () => Builder.edit([cb.checked ? { op: 'addItem', path: 'stuffCategories', value: c.defName } : { op: 'removeItem', path: 'stuffCategories', value: c.defName }]);
        lab.append(cb, document.createTextNode(' ' + (c.label || c.defName)));
        row.appendChild(lab);
      }
      sec.appendChild(row);
      const sn = v.find(d.root, 'costStuffCount');
      if (sn) sec.appendChild(v.row(sn, 'costStuffCount'));
    }
    box.insertBefore(sec, box.querySelector('.bsec:last-child') || null);
    if (box.lastChild !== sec) box.appendChild(sec);
  },
  pickTemplate(cat) {
    const items = window.BUILD_TEMPLATES.filter(x => x.cat === cat).map(x => ({ defName: x.id, label: x.icon + ' ' + Builder.tx(x.t), from: { source: 'project' } }));
    return Builder.pick(t('bld.whichKind'), items).then(r => r && window.BUILD_TEMPLATES.find(x => x.id === r.defName));
  },
  // A def picker that can also make a new one (a hediff, a thought...), then writes it into path.
  async pickOrCreate(what, path, wrap, templateId) {
    const defName = await Builder.pickDef(what, templateId || what);
    if (!defName) return null;
    const ops = wrap ? wrap(defName) : [{ op: 'set', path, value: defName }];
    await Builder.edit(ops);
    return defName;
  },

  // ---- properties with their own editors --------------------------------------------------------------
  specialHas(c, d) {
    const v = Builder.view || FormView, L = Builder.links || {};
    // cards registered by other files (window.BUILD_SPECIALS[name] = { has, add, render })
    const reg = (window.BUILD_SPECIALS || {})[c.special];
    if (reg) return reg.has ? !!reg.has(c, d, v) : true;
    switch (c.special) {
      case 'outcome': { const od = v.find(d.root, 'ingestible/outcomeDoers'); return [...(od?.children || []), ...(od?.fromParent || [])].some(x => (x.cls || '').endsWith(c.doer)); }
      case 'factionPeople': case 'needsCode': case 'bulletLink': return true;
      case 'speciesCard': case 'raceLook': case 'scenarioCard': case 'placeCard': case 'roomCard': case 'speciesMind': case 'harRestrict': return true;
      case 'hitHediff': return Builder.hitDefs(c, d).length > 0;
      case 'bodySwitches': return Builder.showSwitchesFor === Builder.node?.defName || BodySwitches.any();
      case 'hediffGiver': return (v.find(d.root, 'race/hediffGiverSets')?.children || []).some(x => (Overview.nodes || []).some(m => m.defName === x.value));
      case 'factionGear': return (L.factionGear || []).some(g => g.uses);
      case 'madeAt': { const r = v.find(d.root, 'recipeMaker'); return !!(r && (r.present || r.inheritedObj)) || (L.recipes || []).length > 0; }
      case 'mined': return (L.mineable || []).length > 0;
      case 'butchered': return (L.butcheredFrom || []).length > 0;
      case 'harvested': return (L.plants || []).length > 0;
      case 'hediffMood': return (L.thoughts || []).length > 0;
      case 'kindLink': return (L.kinds || []).length > 0;
      case 'bodyNodes': return !PX.ext(PX.el(), 'ModExtension_StudioMutation') && (Builder.showBodyFor === Builder.node?.defName || BodyNodes.nodes(Builder.kind).length > 0);   // a change of an animal is shown on the animal (lifeui.js), not on a person
      case 'studioEvents': return Builder.showEventsFor === Builder.node?.defName || !!StudioEventsUI.hostOf(Builder.kind);
      case 'givesNeed': return (v.find(d.root, NeedsUI.givesPath(Builder.kind))?.children || []).length > 0;
      case 'harvestPart': { const w = Builder.view.find(d.root, 'workerClass'); return String((w?.present ? w.value : w?.inherited) || '').endsWith('RecipeWorker_HarvestPart'); }
      case 'creatureCombat': return Builder.showCombatFor === Builder.node?.defName || (Builder.desc && CreatureAI.raceInfo(Builder.desc).shots.length > 0) || (Builder.links?.kinds || []).length > 0 && (Overview.nodes || []).some(n => n.file && /CreatureAI_/.test(n.file) && (Builder.links.kinds || []).some(k => n.defName === k.defName + '_CombatAI'));
    }
    return false;
  },
  async specialAdd(c, d) {
    const n = Builder.node, keep = Builder.sel;
    const reg = (window.BUILD_SPECIALS || {})[c.special];
    if (reg) return reg.add ? reg.add(c, d) : null;
    switch (c.special) {
      case 'outcome': {
        // one more effect when eaten: an IngestionOutcomeDoer of this kind with its first values
        const od = Builder.view.find(d.root, 'ingestible/outcomeDoers');
        const idx = od && od.present ? (od.children || []).length : 0;
        const ops = [{ op: 'addItem', path: 'ingestible/outcomeDoers', cls: c.doer }];
        for (const [f, val] of c.start || []) ops.push({ op: 'set', path: `ingestible/outcomeDoers/li[${idx}]/${f}`, value: val });
        if (c.pick) {
          const h = await Builder.pickDef(c.pick.what, c.pick.template);
          if (!h) return null;
          ops.push({ op: 'set', path: `ingestible/outcomeDoers/li[${idx}]/${c.pick.field}`, value: h });
        }
        return Builder.edit(ops);
      }
      case 'factionPeople': return Builder.addPerson();
      case 'bodySwitches': Builder.showSwitchesFor = n.defName; return Builder.render();
      case 'givesNeed': return NeedsUI.addGives(d, Builder.kind);
      case 'bulletLink': return null;
      case 'hitHediff': return Builder.addHitHediff(c, d);
      case 'factionGear': Builder.render(); return null;
      case 'needsCode': return null;
      case 'hediffGiver': {
        // a HediffGiverSetDef of the project (HediffGiver_Random: the hediff, every so many days) listed in race/hediffGiverSets
        const h = await Builder.pickDef('hediff', 'hediff');
        if (!h) return null;
        const tp = window.BUILD_TEMPLATES.find(x => x.id === 'giverSet');
        const set = await Builder.create({ ...tp, xml: tp.xml.map(x => x.replace(/\{H\}/g, h)) }, (d.label || n.defName), '');
        await Builder.select(keep);
        return Builder.edit([{ op: 'addItem', path: 'race/hediffGiverSets', value: set }]);
      }
      case 'madeAt': return Builder.edit([{ op: 'add', path: 'recipeMaker' }, { op: 'addItem', path: 'recipeMaker/recipeUsers', value: 'CraftingSpot' }, { op: 'set', path: 'statBases/WorkToMake', value: '1000' }]);
      case 'mined': {
        const rock = window.BUILD_TEMPLATES.find(x => x.id === 'mineral').xml[1];
        await Builder.create({ ...window.BUILD_TEMPLATES.find(x => x.id === 'mineral'), xml: [rock.replace(/<mineableThing>\{P\}_\{N\}<\/mineableThing>/, `<mineableThing>${n.defName}</mineableThing>`)], main: 0 }, d.label || n.defName, '');
        return Builder.select(keep);
      }
      case 'harvested': {
        const crop = window.BUILD_TEMPLATES.find(x => x.id === 'crop').xml[0];
        await Builder.create({ ...window.BUILD_TEMPLATES.find(x => x.id === 'crop'), xml: [crop.replace(/<harvestedThingDef>\{P\}_\{N\}<\/harvestedThingDef>/, `<harvestedThingDef>${n.defName}</harvestedThingDef>`)], main: 0 }, d.label || n.defName, '');
        return Builder.select(keep);
      }
      case 'hediffMood': {
        const tp = window.BUILD_TEMPLATES.find(x => x.id === 'moodThought');
        await Builder.create({ ...tp, xml: tp.xml.map(x => x.replace(/\{H\}/g, n.defName)) }, (d.label || n.defName), d.label || '');
        return Builder.select(keep);
      }
      case 'butchered': return Builder.addAnimal();
      case 'bodyNodes': Builder.showBodyFor = n.defName; Builder.render(); return null;
      case 'studioEvents': Builder.showEventsFor = n.defName; Builder.render(); return null;
      case 'creatureCombat': Builder.showCombatFor = n.defName; Builder.render(); return null;
      case 'harvestPart': $('stLibrary').textContent = t('tl.useHarvestTemplate'); return null;
      case 'kindLink': {
        const tp = window.BUILD_TEMPLATES.find(x => x.id === 'animalKind');
        await Builder.create({ ...tp, xml: tp.xml.map(x => x.replace(/\{R\}/g, n.defName)) }, d.label || n.defName, '');
        return Builder.select(keep);
      }
    }
    return null;
  },
  specialBody(c, d, v, card) {
    const L = Builder.links || {}, n = Builder.node;
    const linkRow = (x) => { const r = el('div', 'blink'); const a = el('a', '', x.label + ' (' + x.defName + ')'); a.href = '#'; a.onclick = (e) => { e.preventDefault(); Builder.select(x.defName); }; r.appendChild(a); return r; };
    const reg = (window.BUILD_SPECIALS || {})[c.special];
    if (reg && reg.render) { reg.render(card, d, v); return; }
    switch (c.special) {
      case 'bodyNodes': BodyNodes.render(card, d, Builder.kind); break;
      case 'studioEvents': StudioEventsUI.render(card, d, Builder.kind); break;
      case 'creatureCombat': CreatureAI.render(card, d); break;
      case 'harvestPart': Builder.harvestCard(card, d); break;
      case 'abilityTarget': Builder.abilityTargetCard(card, d); break;
      case 'bodyTree': BodyEditor.render(card, d); break;
      case 'needSetup': NeedsUI.needCard(card, d); break;
      case 'layoutPaint': LayoutUI.render(card, d); break;
      case 'mainTab': TabsUI.render(card, d); break;
      case 'pawnTable': TabsUI.tableCard(card, d); break;
      case 'inspectTab': TabsUI.inspectCard(card, d); break;
      case 'pawnValues': ValuesUI.render(card, d); break;
      case 'studioCondition': ConditionsUI.render(card, d); break;
      case 'biomeCard': WorldUI.biomeCard(card, d); break;
      case 'bodySwitches': BodySwitches.render(card, d); break;
      case 'soundCard': MediaUI.soundCard(card, d); break;
      case 'sameCard': SAME.card(card, d); break;
      case 'settingsCard': ToolsUI.settingsCard(card, d); break;
      case 'namesCard': NamesUI.render(card, d); break;
      case 'bodyForAll': PartsUI.render(card, d); break;
      case 'researchUnlocks': TechTree.unlocksCard(card, d); break;
      case 'lockedBehind': TechTree.lockedCard(card, d); break;
      case 'behaviorSetup': NeedsUI.behaviorCard(card, d); break;
      case 'givesNeed': NeedsUI.givesCard(card, d, Builder.kind); break;
      case 'raceBody': Builder.raceBodyCard(card, d); break;
      case 'speciesCard': SpeciesUI.card(card, d); break;
      case 'raceLook': SpeciesUI.lookCard(card, d); break;
      case 'speciesMind': SpeciesUI.mindCard(card, d); break;
      case 'harRestrict': SpeciesUI.restrictCard(card, d); break;
      case 'scenarioCard': ScenarioUI.render(card, d); break;
      case 'placeCard': PlacesUI.placeCard(card, d); break;
      case 'roomCard': PlacesUI.roomCard(card, d); break;
      case 'outcome': {
        const od = v.find(d.root, 'ingestible/outcomeDoers');
        for (const it of (od?.children || []).filter(x => (x.cls || '').endsWith(c.doer))) {
          const sub = el('div', 'bsub');
          for (const f of c.fields) { const x = v.find(it, f); if (x) sub.appendChild(v.row(x)); }
          const ref = c.pick && (it.children || []).find(x => x.name === c.pick.field)?.value;
          if (ref && (Overview.nodes || []).some(m => m.defName === ref)) sub.appendChild(linkRow({ defName: ref, label: t('bld.editIt') }));
          const x = el('button', 'mini fdel', t('bld.removeThis')); x.onclick = () => Builder.edit([{ op: 'remove', path: it.path }]);
          sub.appendChild(x);
          card.appendChild(sub);
        }
        for (const it of (od?.fromParent || []).filter(x => (x.cls || '').endsWith(c.doer))) card.appendChild(el('div', 'small dim', t('form.fromParent') + ': ' + it.value));
        const b = el('button', 'mini', t('bld.addAnother')); b.onclick = () => Builder.specialAdd(c, d); card.appendChild(b);
        break;
      }
      case 'factionPeople': {
        for (const r of L.factionKinds || []) card.appendChild(linkRow(r));
        if (!(L.factionKinds || []).length) card.appendChild(el('div', 'small', t('bld.noPeople')));
        const b = el('button', 'mini', t('bld.addPerson')); b.onclick = () => Builder.addPerson(); card.appendChild(b);
        card.appendChild(el('div', 'small dim', t('bld.peopleHelp')));
        break;
      }
      case 'factionGear': {
        // each weapon / apparel of the project: a box "they use it" (a shared tag on the item and the faction's people)
        const gear = L.factionGear || [];
        if (!gear.length) card.appendChild(el('div', 'small', t('bld.noGear')));
        for (const g of gear) {
          const lab = el('label', 'bchip' + (g.uses ? ' on' : ''));
          const cb = el('input'); cb.type = 'checkbox'; cb.checked = g.uses; cb.dataset.key = 'gear#' + g.defName;
          cb.onchange = () => Builder.setGear(g, cb.checked);
          lab.append(cb, document.createTextNode(' ' + g.label + ' (' + t(g.apparel ? 'bld.apparelWord' : 'bld.weaponWord') + ')'));
          card.appendChild(lab);
        }
        card.appendChild(el('div', 'small dim', t('bld.gearHelp', { tag: n.defName + '_Gear' })));
        break;
      }
      case 'needsCode':
        card.appendChild(el('div', 'small', t('bld.needsCode')));
        break;
      case 'bulletLink': {
        const vb = v.find(d.root, 'verbs');
        const proj = [...(vb?.children || [])].map(li => (li.children || []).find(x => x.name === 'defaultProjectile')?.value).find(Boolean);
        if (proj && (Overview.nodes || []).some(m => m.defName === proj)) card.appendChild(linkRow({ defName: proj, label: proj }));
        else card.appendChild(el('div', 'small', proj ? t('bld.gameBullet', { p: proj }) : t('bld.noBullet')));
        card.appendChild(el('div', 'small dim', t('bld.bulletHelp')));
        break;
      }
      case 'hitHediff': {
        for (const dn of Builder.hitDefs(c, d)) card.appendChild(linkRow({ defName: dn, label: dn }));
        card.appendChild(el('div', 'small dim', t('bld.hitHelp')));
        const b = el('button', 'mini', t('bld.addAnother')); b.onclick = () => Builder.addHitHediff(c, d); card.appendChild(b);
        break;
      }
      case 'hediffGiver': {
        const sets = (v.find(d.root, 'race/hediffGiverSets')?.children || []).filter(x => (Overview.nodes || []).some(m => m.defName === x.value));
        for (const x of sets) card.appendChild(linkRow({ defName: x.value, label: x.value }));
        card.appendChild(el('div', 'small dim', t('bld.giverHelp')));
        const b = el('button', 'mini', t('bld.addAnother')); b.onclick = () => Builder.specialAdd(c, d); card.appendChild(b);
        break;
      }
      case 'madeAt': {
        const users = v.find(d.root, 'recipeMaker/recipeUsers');
        const chips = el('div', 'bchips');
        for (const u of users?.children || []) {
          const ch = el('span', 'bchip on', u.value + ' ');
          const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.edit([{ op: 'removeItem', path: 'recipeMaker/recipeUsers', value: u.value }]);
          ch.appendChild(x); chips.appendChild(ch);
        }
        for (const u of users?.fromParent || []) chips.appendChild(el('span', 'bchip inh', u.value));
        Builder.catalog('workbenches').then(list => {
          const names = new Map(list.map(w => [w.defName, w.label]));
          chips.querySelectorAll('.bchip').forEach(ch => { const k = ch.firstChild.textContent.trim(); if (names.has(k)) ch.firstChild.textContent = names.get(k) + ' '; });
        });
        card.appendChild(chips);
        const add = el('button', 'mini', t('bld.addBench'));
        add.onclick = async () => {
          const it = await Builder.pick(t('bld.pickBench'), await Builder.catalog('workbenches'), { create: { label: t('bld.newBench') } });
          if (!it) return;
          let bench = it.defName;
          if (it.create) { const keep = Builder.sel; bench = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'workshop'), t('bld.newBenchName', { name: d.label || '' }), ''); await Builder.select(keep); }
          let may = null;
          if (!it.create) { const need = await Builder.needMod(it.from); if (!need.ok) return; may = need.mayRequire; }
          const ops = [{ op: 'addItem', path: 'recipeMaker/recipeUsers', value: bench }];
          if (may) ops.push({ op: 'attr', path: 'recipeMaker/recipeUsers/li[last]', name: 'MayRequire', value: may });
          await Builder.edit(ops);
        };
        card.appendChild(add);
        for (const p of ['recipeMaker/researchPrerequisite', 'recipeMaker/skillRequirements', 'statBases/WorkToMake']) { const x = v.find(d.root, p); if (x) card.appendChild(v.row(x, p)); }
        for (const r of L.recipes || []) card.appendChild(linkRow(r));
        break;
      }
      case 'mined':
        for (const r of L.mineable || []) card.appendChild(linkRow(r));
        if (!(L.mineable || []).length) card.appendChild(el('div', 'small', t('bld.noRock')));
        card.appendChild(el('div', 'small dim', t('bld.minedHelp')));
        break;
      case 'harvested':
        for (const r of L.plants || []) card.appendChild(linkRow(r));
        break;
      case 'hediffMood':
        for (const r of L.thoughts || []) card.appendChild(linkRow(r));
        break;
      case 'kindLink':
        for (const r of L.kinds || []) card.appendChild(linkRow(r));
        card.appendChild(el('div', 'small dim', t('bld.kindHelp')));
        break;
      case 'butchered': {
        const chips = el('div', 'bchips');
        for (const a of L.butcheredFrom || []) {
          const ch = el('span', 'bchip on', a + ' ');
          const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.writeButcher((L.butcheredFrom || []).filter(z => z !== a));
          ch.appendChild(x); chips.appendChild(ch);
        }
        card.appendChild(chips);
        const add = el('button', 'mini', t('bld.addAnimal')); add.onclick = () => Builder.addAnimal(); card.appendChild(add);
        card.appendChild(el('div', 'small dim', t('bld.butcherHelp')));
        break;
      }
    }
  },
  // Quick choices (explosion kinds): set a preset's fields, remove the ones another preset had set.
  presetRow(c, base, node) {
    const row = el('div', 'bpresets');
    const have = (f) => !!Builder.view.find(node, f)?.present;
    for (const pr of c.presets) {
      const b = el('button', 'mini', Builder.tx(pr.t));
      b.dataset.preset = pr.t[0];
      b.onclick = () => {
        const ops = [];
        for (const f of c.managed || []) if (!(f in pr.set) && have(f)) ops.push({ op: 'remove', path: base + '/' + f });
        for (const [f, val] of Object.entries(pr.set)) ops.push({ op: 'set', path: base + '/' + f, value: val });
        return Builder.edit(ops);
      };
      row.appendChild(b);
    }
    return row;
  },
  // The damage kinds of the project that give this bullet / these melee attacks their hediffs.
  hitDefs(c, d) {
    const v = Builder.view || FormView, mine = (x) => x && (Overview.nodes || []).some(m => m.defName === x && m.kind === 'DamageDef');
    if (c.mode === 'bullet') { const x = v.find(d.root, 'projectile/damageDef'); const val = x && (x.present ? x.value : x.inherited); return mine(val) ? [val] : []; }
    const out = new Set();
    for (const tool of v.find(d.root, 'tools')?.children || [])
      for (const ex of (tool.children || []).find(x => x.name === 'extraMeleeDamages')?.children || []) { const dv = (ex.children || []).find(x => x.name === 'def')?.value; if (mine(dv)) out.add(dv); }
    return [...out];
  },
  // One more hediff on hit: added to the damage kind the bullet / attacks already use, or a new damage kind is made.
  async addHitHediff(c, d) {
    const n = Builder.node, keep = Builder.sel;
    const h = await Builder.pickDef('hediff', 'hediff');
    if (!h) return null;
    const existing = Builder.hitDefs(c, d)[0];
    if (existing) {
      const dn = (Overview.nodes || []).find(m => m.defName === existing);
      await FormView.applyToFile(dn.file, existing, [{ op: 'addItem', path: 'additionalHediffs' }, { op: 'set', path: 'additionalHediffs/li[last]/hediff', value: h }, { op: 'set', path: 'additionalHediffs/li[last]/severityPerDamageDealt', value: '0.05' }]);
      return Builder.afterChange(keep);
    }
    const tp = window.BUILD_TEMPLATES.find(x => x.id === (c.mode === 'bullet' ? 'hitDamageBullet' : 'hitDamageMelee'));
    // a bullet keeps how it hits: the new damage kind's parent is the damage it already does (Flame, Bomb...) when the game names it
    const curNode = Builder.view.find(d.root, 'projectile/damageDef'), cur = curNode && (curNode.present ? curNode.value : curNode.inherited);
    const dp = ['Arrow', 'Beam', 'Bomb', 'Bullet', 'Flame', 'Stun', 'Vaporize'].includes(cur) ? cur : 'Bullet';
    const dmg = await Builder.create({ ...tp, xml: tp.xml.map(x => x.replace(/\{H\}/g, h).replace(/\{DP\}/g, dp)) }, d.label || n.defName, '');
    await Builder.select(keep);
    if (c.mode === 'bullet') return Builder.edit([{ op: 'set', path: 'projectile/damageDef', value: dmg }]);
    const ops = [];
    (Builder.view.find(Builder.desc.root, 'tools')?.children || []).forEach(tool => {
      ops.push({ op: 'addItem', path: tool.path + '/extraMeleeDamages' }, { op: 'set', path: tool.path + '/extraMeleeDamages/li[last]/def', value: dmg },
        { op: 'set', path: tool.path + '/extraMeleeDamages/li[last]/amount', value: '1' }, { op: 'set', path: tool.path + '/extraMeleeDamages/li[last]/chance', value: '1' });
    });
    return Builder.edit(ops);
  },
  // A new kind of person for the selected faction (a villager-like kind with this faction as its home).
  async addPerson() {
    const n = Builder.node, keep = Builder.sel;
    const tp = window.BUILD_TEMPLATES.find(x => x.id === 'person');
    const body = el('div', 'bform');
    const lab = el('input'); lab.type = 'text'; lab.value = (Builder.desc.label || '') + ' ' + Builder.tx(['guard', 'guardia']);
    body.append(el('label', '', t('bld.name')), lab);
    const ok = await Builder.modal('🧑 ' + Builder.tx(tp.t), body, [[t('bld.create'), () => lab.value.trim(), 'primary'], [t('bld.cancel'), null]]);
    if (!ok) return null;
    const kind = await Builder.create({ ...tp, xml: tp.xml.map(x => x.replace('<defaultFactionDef>OutlanderCivil</defaultFactionDef>', `<defaultFactionDef>${n.defName}</defaultFactionDef>`)) }, ok, '');
    // put the new kind in the faction's groups too, so it really comes in raids and towns
    await Builder.select(keep);
    const groups = Builder.view.find(Builder.desc.root, 'pawnGroupMakers');
    const ops = [];
    (groups?.children || []).forEach(gm => {
      for (const part of ['options', 'guards']) if ((gm.children || []).some(x => x.name === part)) ops.push({ op: 'set', path: gm.path + '/' + part + '/' + kind, value: '5' });
    });
    if (ops.length) await Builder.edit(ops);
    return kind;
  },
  // "They use it": a tag <Faction>_Gear on the weapon (weaponTags) or apparel (apparel/tags) and on every
  // person kind of the faction (weaponTags / apparelTags), so the game gives it to them.
  async setGear(g, on) {
    const fac = Builder.node.defName, tag = fac + '_Gear';
    const itemPath = g.apparel ? 'apparel/tags' : 'weaponTags';
    const kindPath = g.apparel ? 'apparelTags' : 'weaponTags';
    try {
      await FormView.applyToFile(g.file, g.defName, [on ? { op: 'addItem', path: itemPath, value: tag } : { op: 'removeItem', path: itemPath, value: tag }]);
      for (const k of Builder.links.factionKinds || []) {
        const has = (k.tags || []).includes(tag);
        if (on && !has) await FormView.applyToFile(k.file, k.defName, [{ op: 'addItem', path: kindPath, value: tag }]);
      }
    } catch (e) { $('stLibrary').textContent = t('form.editFailed', { error: e.message }); }
    return Builder.reload();
  },
  async addAnimal() {
    const it = await Builder.pick(t('bld.pickAnimal'), await Builder.catalog('animals'));
    if (!it) return null;
    const need = await Builder.needMod(it.from);
    if (!need.ok) return null;
    Builder.animalMods = Builder.animalMods || {};
    if (it.from.source !== 'game' && it.from.source !== 'project') Builder.animalMods[it.defName] = it.from.packageId;
    return Builder.writeButcher([...new Set([...(Builder.links?.butcheredFrom || []), it.defName])]);
  },
  // Patches/<Name>_Butchering.xml: adds this item to each animal's butcherProducts (made when missing).
  async writeButcher(animals) {
    const n = Builder.node, amount = 10;
    const file = S.project + '\\Patches\\' + n.defName + '_Butchering.xml';
    if (!animals.length) { await api.deleteFile(file); await Builder.reload(); return null; }
    const ops = animals.map(a => {
      const may = Builder.animalMods?.[a] ? ` MayRequire="${Builder.animalMods[a]}"` : '';
      return `  <!-- ${a} also gives ${n.defName} when butchered -->
  <Operation Class="PatchOperationConditional"${may}>
    <xpath>Defs/ThingDef[defName="${a}"]/butcherProducts</xpath>
    <match Class="PatchOperationAdd">
      <xpath>Defs/ThingDef[defName="${a}"]/butcherProducts</xpath>
      <value>
        <${n.defName}>${amount}</${n.defName}>
      </value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>Defs/ThingDef[defName="${a}"]</xpath>
      <value>
        <butcherProducts>
          <${n.defName}>${amount}</${n.defName}>
        </butcherProducts>
      </value>
    </nomatch>
  </Operation>`;
    });
    await api.write(file, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Made by RW-mod studio: what animals give ${n.defName} when butchered. -->\n<Patch>\n\n${ops.join('\n\n')}\n\n</Patch>\n`);
    if (typeof refreshTree === 'function') refreshTree();
    return Builder.reload();
  },
};

document.getElementById('ovAdd').onclick = (e) => Builder.openAdd(e.currentTarget);
window.addEventListener('load', () => Builder.renderEmpty());

// "Harvest from corpses" (recipe made by the harvestPart template): which part, what it gives, fresh only. The part is
// written both in the recipe (what the corpse loses) and in its ingredient filter <recipe>Filter (which corpses qualify).
Builder.harvestCard = function (card, d) {
  const n = Builder.node, v = Builder.view;
  const partNode = v.find(d.root, 'modExtensions/li[0]/part');
  const part = partNode?.value || '';
  const prods = v.find(d.root, 'products');
  const product = (prods?.children || [])[0];
  const filter = (Overview.nodes || []).find(m => m.defName === n.defName + 'Filter');
  const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); };
  const setPart = async (p) => {
    await Builder.edit([{ op: 'set', path: 'modExtensions/li[0]/part', value: p }]);
    if (filter) await FormView.applyToFile(filter.file, filter.defName, [{ op: 'set', path: 'modExtensions/li[0]/part', value: p }]);
  };
  const pw = StudioEventsUI.defInput('BodyPartDef', part, setPart); pw.dataset.key = 'hv#part';
  row(t('tl.part'), pw);
  const prw = StudioEventsUI.defInput('ThingDef', product?.name || '', async (p) => { if (p) await Builder.edit([{ op: 'remove', path: 'products' }, { op: 'set', path: 'products/' + p, value: product?.value || '1' }]); });
  prw.dataset.key = 'hv#product';
  row(t('tl.product'), prw);
  if (product) row(t('tl.count'), v.entryValue(product));
  if (filter) {
    const fl = el('input'); fl.type = 'checkbox'; fl.dataset.key = 'hv#fresh';
    api.read(filter.file).then(txt => { const i = txt.indexOf('<defName>' + filter.defName + '</defName>'); const block = txt.slice(i, txt.indexOf('</SpecialThingFilterDef>', i)); fl.checked = !/<fresh>false<\/fresh>/.test(block); });
    fl.onchange = () => FormView.applyToFile(filter.file, filter.defName, [{ op: 'set', path: 'modExtensions/li[0]/fresh', value: fl.checked ? 'true' : 'false' }]);
    row(t('tl.fresh'), fl);
  } else card.appendChild(el('div', 'small bad', t('tl.noFilter')));
  card.appendChild(el('div', 'small dim', t('tl.harvestHelp')));
};

// "Who it targets" for abilities and psycasts, in plain words (the game's own fields, as its psycasts use them):
// self (targetRequired false + canTargetSelf, like Neuroquake), a pawn at range, a place (an area), with or without
// line of sight, which kinds of targets, how far and how wide.
Builder.abilityTargetCard = function (card, d) {
  const v = Builder.view;
  const val = (p) => { const x = v.find(d.root, p); return x ? (x.present ? x.value : x.inherited) : null; };
  const yes = (p) => /^true$/i.test(val(p) || '');
  const tp = 'verbProperties/targetParams/';
  const now = val('targetRequired') && /^false$/i.test(val('targetRequired')) ? 'self' : yes(tp + 'canTargetLocations') ? 'place' : 'pawn';
  const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
  const sel = el('select'); sel.dataset.key = 'ab#target';
  for (const k of ['self', 'pawn', 'place']) sel.appendChild(opt(k, t('ab.target.' + k)));
  sel.value = now;
  sel.onchange = () => {
    const s = sel.value, ops = [];
    if (s === 'self') ops.push({ op: 'set', path: 'targetRequired', value: 'False' }, { op: 'set', path: tp + 'canTargetSelf', value: 'True' }, { op: 'set', path: tp + 'canTargetPawns', value: 'False' }, { op: 'set', path: tp + 'canTargetLocations', value: 'False' });
    if (s === 'pawn') ops.push({ op: 'remove', path: 'targetRequired' }, { op: 'set', path: tp + 'canTargetPawns', value: 'True' }, { op: 'set', path: tp + 'canTargetSelf', value: 'False' }, { op: 'set', path: tp + 'canTargetLocations', value: 'False' });
    if (s === 'place') ops.push({ op: 'remove', path: 'targetRequired' }, { op: 'set', path: tp + 'canTargetLocations', value: 'True' }, { op: 'set', path: tp + 'canTargetPawns', value: 'True' });
    return Builder.edit(ops);
  };
  row(t('ab.targets'), sel);
  // which kinds of targets (pawns and places)
  if (now !== 'self') {
    const kinds = el('div', 'bchips');
    for (const [f, k] of [['canTargetHumans', 'humans'], ['canTargetAnimals', 'animals'], ['canTargetMechs', 'mechs'], ['canTargetBuildings', 'buildings'], ['canTargetItems', 'items'], ['canTargetCorpses', 'corpses']]) {
      const x = v.find(d.root, tp + f);
      const on = x ? /^true$/i.test((x.present ? x.value : x.inherited ?? x.def) || '') : false;
      const l = el('label', 'bchip' + (on ? ' on' : '')); const c = el('input'); c.type = 'checkbox'; c.checked = on; c.dataset.key = 'ab#' + f;
      c.onchange = () => Builder.edit([{ op: 'set', path: tp + f, value: c.checked ? 'True' : 'False' }]);
      l.append(c, ' ' + t('ab.k.' + k)); kinds.appendChild(l);
    }
    row(t('ab.which'), kinds);
  }
  const num = (path, key, def) => { const x = el('input'); x.type = 'number'; x.step = '0.1'; x.style.width = '70px'; x.value = val(path) ?? ''; x.placeholder = def || ''; x.dataset.key = key; x.onchange = () => Builder.edit([x.value === '' ? { op: 'remove', path } : { op: 'set', path, value: x.value }]); return x; };
  row(t('ab.range'), num('verbProperties/range', 'ab#range', '24.9'));
  row(t('ab.radius'), num('statBases/Ability_EffectRadius', 'ab#radius', '0'));
  const los = el('input'); los.type = 'checkbox'; los.checked = !/^false$/i.test(val('verbProperties/requireLineOfSight') || 'true'); los.dataset.key = 'ab#los';
  los.onchange = () => Builder.edit([{ op: 'set', path: 'verbProperties/requireLineOfSight', value: los.checked ? 'True' : 'False' }]);
  row(t('ab.los'), los);
  card.appendChild(el('div', 'small dim', t('ab.targetHelp')));
};

// A creature's body: which BodyDef it uses, and "make my own copy" to change its parts (opens the body editor).
Builder.raceBodyCard = function (card, d) {
  const v = Builder.view, n = Builder.node;
  const b = v.find(d.root, 'race/body');
  if (b) card.appendChild(v.row(b, 'race/body'));
  const body = b ? (b.present ? b.value : b.inherited) : null;
  const own = body && (Overview.nodes || []).some(m => m.defName === body);
  const btn = el('button', 'mini', t(own ? 'bd.openBody' : 'bd.copyBody')); btn.dataset.key = 'bd#raceBody';
  btn.onclick = async () => {
    if (own) return Builder.select(body);
    const one = body ? (await api.brain('defsOfType', { type: 'BodyDef', xml: true, only: body }))[0] : null;
    const src = one?.xml ? '  ' + one.xml.replace(/<defName>[^<]*<\/defName>/, '<defName>{P}_{N}</defName>').replace(/<label>[^<]*<\/label>/, '<label>{L}</label>') : window.BUILD_TEMPLATES.find(x => x.id === 'bodyBlank').xml[0];
    const keep = n.defName;
    const made = await Builder.create(Object.assign({}, window.BUILD_TEMPLATES.find(x => x.id === 'bodyCopy'), { xml: [src] }), (d.label || 'creature') + ' body', '');
    await Builder.select(keep);
    await Builder.edit([{ op: 'set', path: 'race/body', value: made }]);
    return Builder.select(made);
  };
  card.appendChild(btn);
  card.appendChild(el('div', 'small dim', t('bd.raceHelp')));
};
