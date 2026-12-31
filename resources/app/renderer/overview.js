// Overview workspace: every def of the mod as a card (picture, label, defName), grouped
// by kind, with lines for what points at what. Click a card to open it in Script.
'use strict';
const Overview = {
  nodes: [], thumbs: new Map(),
  // a refresh that a newer one replaces waits for that newer one (callers then see the newest cards and nodes)
  refresh() { const p = Overview.doRefresh(); Overview.latest = p; return p; },
  async doRefresh() {
    const cards = document.getElementById('ovCards'), svg = document.getElementById('ovSvg');
    // only the newest refresh draws (two quick refreshes used to both add their cards: every def twice)
    const seq = Overview.seq = (Overview.seq || 0) + 1;
    cards.innerHTML = ''; svg.innerHTML = '';
    if (!S.project || !S.ready) { cards.innerHTML = `<div class="hint">${esc(t(S.project ? 'pip.building' : 'ov.noProject'))}</div>`; if (S.project && !S.ready) setTimeout(() => WS.current === 'overview' && Overview.refresh(), 1500); return; }
    let nodes = [], check = null;
    // loading bar: checking the defs, then the pictures one by one (ends when the last picture is in, or a newer refresh starts)
    if (Overview.job) Busy.end(Overview.job);
    const job = Overview.job = Busy.start(t('busy.ovDefs'));
    const done = () => { if (Overview.job === job) { Busy.end(job); Overview.job = null; } };
    try { [nodes, check] = await Promise.all([api.brain('projectGraph'), api.brain('checkProject')]); } catch (e) { done(); cards.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return; }
    if (seq !== Overview.seq) { done(); return Overview.latest; }   // a newer refresh is on its way: don't write older results over it
    Overview.nodes = nodes || [];
    const errs = new Map();
    for (const f of (check?.files || [])) for (const d of f.diags) if (d.sev === 'error') {
      const k = f.path.toLowerCase(); if (!errs.has(k)) errs.set(k, []); errs.get(k).push(d.line);
    }
    // your own folders first (Art\folders.json, never copied to the game); what is in a folder leaves its kind column
    await OvFolders.load();
    if (seq !== Overview.seq) { done(); return Overview.latest; }
    cards.innerHTML = ''; svg.innerHTML = '';
    const inFolder = OvFolders.placed();
    // group into columns
    const groups = new Map();
    // helper parts leave the columns: they go folded under the thing they belong to (kids) or in "Shared parts"
    const owners = $('ovHelpers').checked ? new Map() : Overview.helperOwners(inFolder), kids = new Map(), shared = [];
    for (const [h, o] of owners) { if (o === null) shared.push(h); else { if (!kids.has(o)) kids.set(o, []); kids.get(o).push(h); } }
    for (const n of Overview.nodes) { if (inFolder.has(n.defName) || owners.has(n)) continue; const g = Overview.group(n); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(n); }
    const order = ['Weapons', 'Projectiles', 'Apparel', 'Buildings', 'Plants', 'Animals', 'Items', 'ThingDef', 'RecipeDef', 'HediffDef', 'ResearchProjectDef', 'HairDef'];
    const keys = [...groups.keys()].sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || KindNames.tx(a).localeCompare(KindNames.tx(b)));
    const byName = new Map(Overview.nodes.map(n => [n.defName, n]));
    // starting lines of the defs of each file, to give each card its own errors
    const starts = new Map();
    for (const n of Overview.nodes) { const k = n.file.toLowerCase(); if (!starts.has(k)) starts.set(k, []); starts.get(k).push(n.line); }
    for (const v of starts.values()) v.sort((a, b) => a - b);
    let pics = 0, links = 0, loaded = 0;
    const thumbs = [];
    const columns = [...OvFolders.data.folders.map(f => ({ folder: f, title: f.name, items: f.defs.map(d => byName.get(d)).filter(Boolean) })), ...keys.map(g => ({ title: KindNames.tx(g), kind: g, items: groups.get(g) }))];
    if (shared.length) columns.push({ title: t('ov.shared'), items: [], shared });
    for (const c of columns) {
      const col = document.createElement('div');
      col.className = 'ovcol' + (c.folder ? ' ovfolder' : '');
      col.innerHTML = `<h3>${c.folder ? '📁 ' : ''}${esc(c.title)} (${c.items.length})</h3>`;
      OvFolders.dropTarget(col, c.folder);
      if (c.folder) OvFolders.header(col, c.folder);
      if (c.kind) { col.dataset.kind = c.kind; col.querySelector('h3').title = c.kind; }
      const makeCard = (n, into) => {
        const card = document.createElement('div');
        card.className = 'ovcard' + (n.isAbstract ? ' abstract' : '');
        card.dataset.def = n.defName;
        card.draggable = true;
        card.ondragstart = (e) => { e.dataTransfer.setData('text/rms-def', n.defName); };
        const usedBy = Overview.nodes.filter(m => m.refs.includes(n.defName)).map(m => m.defName);
        links += n.refs.filter(r => byName.has(r)).length;
        const k = n.file.toLowerCase(), st = starts.get(k) || [], next = st.find(l => l > n.line) || 1e9;
        const myErr = (errs.get(k) || []).filter(l => l >= n.line && l < next).length;
        card.innerHTML = `<div class="thumb">${esc(n.texPath ? '…' : t('ov.noPicture'))}</div><div class="meta"><div class="lab">${esc(n.label || n.defName)}</div>
          <div class="dn">${esc(n.defName)} · ${esc(n.kind)}${n.isAbstract ? ' · ' + esc(t('ov.abstract')) : ''}</div>
          ${n.refs.length ? `<div class="ref">→ ${esc(n.refs.join(', '))}</div>` : ''}${usedBy.length ? `<div class="ref">← ${esc(usedBy.join(', '))}</div>` : ''}
          ${myErr ? `<div class="err">✖ ${myErr}</div>` : ''}</div>`;
        card.onclick = () => Builder.select(n.defName);
        card.ondblclick = async () => { WS.show('script'); await openFile(n.file, { line: n.line }); };
        if (n.defName === Builder.sel) card.classList.add('sel');
        card.onmouseenter = () => Overview.highlight(n.defName, true);
        card.onmouseleave = () => Overview.highlight(n.defName, false);
        card.dataset.find = [n.label, n.defName, n.kind, c.title, KindNames.tx(Overview.group(n))].join(' ').toLowerCase();
        if (myErr) card.dataset.err = myErr;
        into.appendChild(card);
        // the pieces it needs to work (layers, jobs, hidden conditions…): folded under it
        const mine = kids.get(n) || [];
        if (mine.length) {
          card.querySelector('.meta').appendChild(Overview.partsButton(n.defName, t(mine.length === 1 ? 'ov.part1' : 'ov.parts', { n: mine.length })));
          const box = Overview.partsBox(n.defName);
          into.appendChild(box);
          for (const h of mine) makeCard(h, box);
        }
        if (n.texPath) { pics++; thumbs.push(Overview.loadThumb(n, card.querySelector('.thumb')).catch(() => { }).then(() => Busy.step(job, null, ++loaded))); }
      };
      for (const n of c.items) makeCard(n, col);
      if (c.shared) {
        col.querySelector('h3').textContent = `${c.title} (${c.shared.length})`;
        const b = el('div', 'small ovshared', t('ov.sharedText') + ' ');
        b.appendChild(Overview.partsButton('*shared', t(c.shared.length === 1 ? 'ov.part1' : 'ov.parts', { n: c.shared.length })));
        const box = Overview.partsBox('*shared');
        col.append(b, box);
        for (const n of c.shared) makeCard(n, box);
      }
      cards.appendChild(col);
    }
    // the mods this project is an addon for: a column of their things each (Addon Maker)
    if (typeof AddonUI !== 'undefined') await AddonUI.sections(cards);
    document.getElementById('ovStats').dataset.all = t('ov.stats', { defs: Overview.nodes.length, kinds: new Set(Overview.nodes.map(n => Overview.group(n))).size, pics, links });
    Overview.filter();
    if (thumbs.length) { Busy.step(job, t('busy.ovPics'), loaded, thumbs.length); Promise.all(thumbs).then(done); } else done();
  },
  group(n) {
    if (n.kind !== 'ThingDef') return n.kind.replace(/^RMS_\w+\./, '');
    if (n.race) return 'Animals';
    const p = (n.texPath || '').toLowerCase();
    if (/weapon/.test(p) || /weapon|gun(?!fert)|sword/.test((n.parent || '').toLowerCase())) return 'Weapons';
    if (/projectile|bullet/.test(p) || /bullet/i.test(n.parent || '')) return 'Projectiles';
    if (/apparel/.test(p) || /apparel/i.test(n.parent || '')) return 'Apparel';
    if (/building|furniture/.test(p) || /furniture|building/i.test(n.parent || '')) return 'Buildings';
    if (/\/plant\//.test(p) || /^plant(?!foodraw)/i.test(n.parent || '')) return 'Plants';
    return 'Items';
  },
  // ---- helper parts: pieces that only exist so another thing works ----
  HELPERS: new Set(['ApparelLayerDef', 'JobDef', 'WorkGiverDef', 'ThinkTreeDef', 'GenStepDef', 'ManeuverDef', 'ToolCapacityDef', 'SpecialThingFilterDef', 'BodyPartGroupDef', 'HediffDef']),
  openParts: new Set(),
  // Map: helper node -> the node it belongs to (null = shared by the whole mod). Nothing in a folder of yours is folded.
  helperOwners(inFolder) {
    const out = new Map(), nodes = Overview.nodes.filter(n => !inFolder.has(n.defName));
    const isShared = (n) => /^Studio(Shared|Events)_/.test(n.file.split(/[\\/]/).pop());
    const kind = (n) => n.kind.replace(/^RMS_\w+\./, '');
    for (const n of nodes) if (isShared(n)) out.set(n, null);
    const maybe = nodes.filter(n => !out.has(n) && Overview.HELPERS.has(kind(n))), isMaybe = new Set(maybe);
    const real = Overview.nodes.filter(n => !isMaybe.has(n) && !out.has(n));
    const linked = (a, b) => a.refs.includes(b.defName) || b.refs.includes(a.defName);
    // "AmberWheelchairStandIn" starts with "AmberWheelchair" and goes on with a new word
    const startsWith = (h, r) => h.defName.startsWith(r.defName) && /^[A-Z0-9_]/.test(h.defName.slice(r.defName.length));
    for (const h of maybe) {
      // a health condition is often a thing of its own (an illness you made): only folded when its owner also names it
      let o = real.filter(r => startsWith(h, r) && (kind(h) !== 'HediffDef' || linked(h, r))).sort((a, b) => b.defName.length - a.defName.length)[0];
      // or the only thing that uses it
      if (!o && kind(h) !== 'HediffDef') { const users = Overview.nodes.filter(r => r !== h && r.refs.includes(h.defName)); if (users.length === 1 && real.includes(users[0])) o = users[0]; }
      if (o) out.set(h, o);
    }
    return out;
  },
  partsButton(owner, text) {
    const b = el('button', 'mini ovparts'); b.dataset.parts = owner; b.dataset.text = text;
    b.textContent = (Overview.openParts.has(owner) ? '▾ ' : '▸ ') + text;
    b.onclick = (e) => { e.stopPropagation(); Overview.showParts(owner, !Overview.openParts.has(owner)); };
    b.ondblclick = (e) => e.stopPropagation();
    return b;
  },
  partsBox(owner) { const b = el('div', 'ovkids'); b.dataset.owner = owner; return b; },
  showParts(owner, on) {
    if (on) Overview.openParts.add(owner); else Overview.openParts.delete(owner);
    for (const b of document.querySelectorAll('#ovCards .ovparts')) b.textContent = (Overview.openParts.has(b.dataset.parts) ? '▾ ' : '▸ ') + b.dataset.text;
    Overview.filter();
  },
  // the card of a def can be seen (its owner is unfolded when it is a helper part)
  reveal(def) {
    const c = document.querySelector(`#ovCards .ovcard[data-def="${CSS.escape(def)}"]`), box = c && c.closest('.ovkids');
    if (box && !Overview.openParts.has(box.dataset.owner)) Overview.showParts(box.dataset.owner, true);
    // a card the find box hides (a thing just made, for example): the box is emptied
    if (c && c.classList.contains('hidden')) { $('ovFind').value = ''; $('ovShow').value = ''; Overview.filter(); }
  },
  // ---- the "find a card" box and "show: everything / with errors / picture missing" ----
  filter() {
    const words = $('ovFind').value.trim().toLowerCase().split(/\s+/).filter(Boolean), show = $('ovShow').value, on = words.length > 0 || !!show;
    let seen = 0;
    for (const c of document.querySelectorAll('#ovCards .ovcol:not(.adcol) .ovcard')) {
      const ok = words.every(w => c.dataset.find.includes(w)) && (show !== 'errors' || !!c.dataset.err) && (show !== 'nopic' || !!c.dataset.nopic);
      c.classList.toggle('hidden', !ok); if (ok) seen++;
    }
    for (const b of document.querySelectorAll('#ovCards .ovkids')) b.classList.toggle('hidden', on ? !b.querySelector('.ovcard:not(.hidden)') : !Overview.openParts.has(b.dataset.owner));
    for (const col of document.querySelectorAll('#ovCards .ovcol:not(.adcol)')) col.classList.toggle('hidden', on && !col.querySelector('.ovcard:not(.hidden)'));
    const st = $('ovStats');
    st.textContent = (st.dataset.all || '') + (on ? t('ov.hiddenCount', { n: seen }) : '');
    requestAnimationFrame(() => Overview.drawLines());
  },
  highlight(def, on) {
    const n = Overview.nodes.find(x => x.defName === def);
    if (!n) return;
    const linked = new Set([def, ...n.refs, ...Overview.nodes.filter(m => m.refs.includes(def)).map(m => m.defName)]);
    document.querySelectorAll('.ovcard').forEach(c => c.classList.toggle('hl', on && linked.has(c.dataset.def)));
    document.querySelectorAll('#ovSvg path').forEach(p => p.setAttribute('stroke-opacity', !on ? '0.55' : (p.dataset.a === def || p.dataset.b === def ? '1' : '0.12')));
  },
  drawLines() {
    const svg = document.getElementById('ovSvg'), cards = document.getElementById('ovCards');
    svg.innerHTML = '';
    svg.setAttribute('width', cards.scrollWidth); svg.setAttribute('height', cards.scrollHeight);
    if (!document.getElementById('ovLines').checked) return;
    const base = cards.getBoundingClientRect();
    const rect = (def) => { const el = cards.querySelector(`.ovcard[data-def="${CSS.escape(def)}"]`); if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width) return null; return { l: r.left - base.left, r: r.right - base.left, y: r.top - base.top + r.height / 2 }; };
    for (const n of Overview.nodes) for (const ref of n.refs) {
      const a = rect(n.defName), b = rect(ref);
      if (!a || !b) continue;
      const fromRight = a.r <= b.l, x1 = fromRight ? a.r : a.l, x2 = fromRight ? b.l : b.r;
      const dx = Math.max(40, Math.abs(x2 - x1) / 2) * (fromRight ? 1 : -1);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const sameCol = Math.abs(a.l - b.l) < 5;
      const d = sameCol ? `M${a.r},${a.y} C${a.r + 50},${a.y} ${b.r + 50},${b.y} ${b.r},${b.y}` : `M${x1},${a.y} C${x1 + dx},${a.y} ${x2 - dx},${b.y} ${x2},${b.y}`;
      path.setAttribute('d', d); path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#79c0ff'); path.setAttribute('stroke-width', '2'); path.setAttribute('stroke-opacity', '0.55');
      path.dataset.a = n.defName; path.dataset.b = ref;
      svg.appendChild(path);
    }
  },
  // The picture of a def: from the mod's Textures folder first, then from the game.
  async thumbFor(texPath) {
    if (Overview.thumbs.has(texPath)) return Overview.thumbs.get(texPath);
    let url = null;
    const base = S.project + '\\Textures\\' + texPath.replace(/\//g, '\\');
    for (const sfx of await SPR.sides(texPath)) {
      for (const ext of ['.png', '.jpg']) if (await api.exists(base + sfx + ext)) { url = 'data:image/png;base64,' + await api.readBase64(base + sfx + ext); break; }
      if (url) break;
    }
    if (!url && await api.exists(base)) { const f = (await api.list(base, '.png'))[0]; if (f) url = 'data:image/png;base64,' + await api.readBase64(f); }
    if (!url) {
      let r = await api.brain('gameTexture', { path: texPath, max: 128 }).catch(() => null);
      if (!r) { const inside = await api.brain('pictures', { folder: texPath, limit: 1 }).catch(() => []); const f = (inside || []).find(x => !x.dir); if (f) r = await api.brain('gameTexture', { path: f.path, max: 128 }).catch(() => null); }
      if (r) url = 'data:image/png;base64,' + r.png;
    }
    Overview.thumbs.set(texPath, url);
    return url;
  },
  async loadThumb(n, box) {
    const url = await Overview.thumbFor(n.texPath);
    box.innerHTML = url ? `<img src="${url}">` : esc(t('ov.noPicture'));
    // it names a picture that is not in the mod nor in the game
    const card = box.closest('.ovcard');
    if (!url && card) { card.dataset.nopic = '1'; if ($('ovShow').value === 'nopic') Overview.filter(); }
  },
};
document.getElementById('ovRefresh').onclick = () => { Overview.thumbs.clear(); Overview.refresh(); };
document.getElementById('ovLines').onchange = () => Overview.drawLines();
document.getElementById('ovHelpers').onchange = () => Overview.refresh();
document.getElementById('ovFind').oninput = () => Overview.filter();
document.getElementById('ovShow').onchange = () => Overview.filter();
window.addEventListener('resize', () => { if (typeof WS !== 'undefined' && WS.current === 'overview') Overview.drawLines(); });
// The bar takes a second row when the window is too narrow for all its buttons: the cards and the panel begin below it.
new ResizeObserver(() => { const h = document.querySelector('.ovbar').offsetHeight; if (h) document.getElementById('ws-overview').style.setProperty('--ovbar-h', h + 'px'); }).observe(document.querySelector('.ovbar'));
document.getElementById('ovAddon').onclick = () => AddonUI.pickMod();

// YOUR OWN FOLDERS in the Overview: make a folder, drag cards into it (a card is in one folder at most; drag it to a kind
// column to take it out). Saved in <project>\Art\folders.json: Art\ is a work folder, never copied to the game or uploaded.
const OvFolders = {
  data: { folders: [] },
  file() { return S.project + '\\Art\\folders.json'; },
  async load() {
    OvFolders.data = { folders: [] };
    try { if (await api.exists(OvFolders.file())) OvFolders.data = JSON.parse(await api.read(OvFolders.file())); } catch (e) { }
    if (!Array.isArray(OvFolders.data.folders)) OvFolders.data.folders = [];
    // defs that no longer exist leave their folders
    const have = new Set(Overview.nodes.map(n => n.defName));
    for (const f of OvFolders.data.folders) f.defs = (f.defs || []).filter(d => have.has(d));
  },
  async save() { await Safety.step(t('sf.folders'), () => api.write(OvFolders.file(), JSON.stringify(OvFolders.data, null, 2))); },
  placed() { return new Set(OvFolders.data.folders.flatMap(f => f.defs)); },
  async add(name) {
    if (!S.project) return null;
    name = (name || '').trim();
    if (!name) {
      const input = el('input'); input.type = 'text'; input.value = t('ov.folderNew'); input.style.width = '100%';
      const r = await Builder.modal(t('ov.folderName'), input, [[t('ov.folderMake'), 'ok', 'primary'], [t('bld.cancel'), null]], () => input.select());
      if (r !== 'ok' || !input.value.trim()) return null;
      name = input.value.trim();
    }
    const f = { id: 'f' + Date.now().toString(36), name, defs: [] };
    OvFolders.data.folders.push(f);
    await OvFolders.save();
    await Overview.refresh();
    return f;
  },
  async put(def, folder) {
    for (const f of OvFolders.data.folders) f.defs = f.defs.filter(d => d !== def);
    if (folder) { const f = OvFolders.data.folders.find(x => x.id === folder.id); if (f) f.defs.push(def); }
    await OvFolders.save();
    return Overview.refresh();
  },
  async rename(folder, name) { const f = OvFolders.data.folders.find(x => x.id === folder.id); if (!f || !name.trim()) return; f.name = name.trim(); await OvFolders.save(); return Overview.refresh(); },
  async remove(folder) { OvFolders.data.folders = OvFolders.data.folders.filter(x => x.id !== folder.id); await OvFolders.save(); return Overview.refresh(); },
  async move(folder, by) {
    const a = OvFolders.data.folders, i = a.findIndex(x => x.id === folder.id), j = i + by;
    if (i < 0 || j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    await OvFolders.save();
    return Overview.refresh();
  },
  // a column takes dropped cards: into a folder, or out of folders (a kind column)
  dropTarget(col, folder) {
    col.ondragover = (e) => { if ([...e.dataTransfer.types].includes('text/rms-def')) { e.preventDefault(); col.classList.add('drop'); } };
    col.ondragleave = (e) => { if (!col.contains(e.relatedTarget)) col.classList.remove('drop'); };
    col.ondrop = (e) => { const def = e.dataTransfer.getData('text/rms-def'); col.classList.remove('drop'); if (!def) return; e.preventDefault(); OvFolders.put(def, folder || null); };
  },
  // the folder's title: double click renames; ◀ ▶ move it; × deletes it (its things go back to their kinds)
  header(col, folder) {
    const h = col.querySelector('h3');
    h.title = t('ov.folderHelp');
    h.ondblclick = async () => {
      const input = el('input'); input.type = 'text'; input.value = folder.name; input.style.width = '100%';
      const r = await Builder.modal(t('ov.folderName'), input, [[t('ov.folderRename'), 'ok', 'primary'], [t('bld.cancel'), null]], () => input.select());
      if (r === 'ok') OvFolders.rename(folder, input.value);
    };
    const tools = el('span', 'ovftools');
    const b = (txt, key, fn) => { const x = el('button', 'mini', txt); x.dataset.key = key; x.onclick = (e) => { e.stopPropagation(); fn(); }; tools.appendChild(x); };
    b('◀', 'ovf#left', () => OvFolders.move(folder, -1));
    b('▶', 'ovf#right', () => OvFolders.move(folder, 1));
    b('×', 'ovf#del', () => OvFolders.remove(folder));
    h.appendChild(tools);
  },
};
document.getElementById('ovFolder').onclick = () => OvFolders.add();
