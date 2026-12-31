// STORIES workspace: the node editor for events and quests of any length (Studio Stories, Stories.cs in the
// mod's own Studio Events DLL). Each story is one file Defs/Story_<Name>.xml written by this editor: a StoryDef
// (the graph: nodes with their place in the editor) and, when the storyteller should start it, an IncidentDef.
// Nodes: message, choice window, someone comes to talk, wait, check (yes / no / timeout), someone arrives,
// someone leaves, pick a role, do actions, game event (raid, visitors...), place on the world map, number, split, end.
'use strict';

const StoryEd = {
  files: [], file: null, story: null, sel: null, view: { x: 40, y: 40, z: 1 }, undo: [], redo: [], wired: false, ns: null, saveTimer: null,

  // ---- the node kinds: colour, outputs and fields [name, kind, default] ----
  NODES: {
    Node_Message: { c: '#3f6aa1', t: ['Message (letter)', 'Mensaje (carta)'], outs: ['then'], f: [['label', 'text', 'Something happens'], ['text', 'long', '{PAWN} ...'], ['role', 'role', ''], ['letter', 'def:LetterDef', '']] },
    Node_Choice: { c: '#8a5a2b', t: ['Choice (window with buttons)', 'Elección (ventana con botones)'], outs: 'options', f: [['title', 'text', ''], ['text', 'long', 'What do you do?']], options: true },
    Node_Talk: { c: '#a8432f', t: ['Someone wants to talk', 'Alguien quiere hablar'], outs: 'talk', f: [['role', 'role', 'visitor'], ['buttonLabel', 'text', ''], ['title', 'text', ''], ['text', 'long', 'Hello. Can I ask you something?'], ['timeoutDays', 'float', '2']], options: true },
    Node_Wait: { c: '#5a5f66', t: ['Wait', 'Esperar'], outs: ['then'], f: [['hours', 'range', '24~48']] },
    Node_Check: { c: '#6b4f8f', t: ['Check (yes / no)', 'Comprobar (sí / no)'], outs: ['yes', 'no / timeout'], f: [['check', 'enum:Chance,ColonyHasItem,RoleAlive,RoleDead,RoleDowned,RoleInColony,RoleHasHediff,RoleGone,VarAtLeast,DaysPassed,ColonistsAtLeast,PlaceGone,PlaceVisited,PlaceCleared', 'Chance'], ['chance', 'float', '0.5'], ['role', 'role', ''], ['place', 'text', ''], ['var', 'text', ''], ['thing', 'def:ThingDef', ''], ['hediff', 'def:HediffDef', ''], ['value', 'float', ''], ['not', 'bool', ''], ['wait', 'bool', ''], ['timeoutHours', 'float', '']] },
    Node_Person: { c: '#2f6a4a', t: ['Someone arrives', 'Llega alguien'], outs: ['then', 'failed'], f: [['role', 'role', 'visitor'], ['kind', 'def:PawnKindDef', 'Villager'], ['count', 'int', '1'], ['join', 'enum:Visit,JoinColony,Hostile,Wild', 'Visit'], ['arrive', 'enum:WalkIn,DropPod,Near', 'WalkIn'], ['faction', 'enum:None,Player,Hostile,Def', 'None'], ['factionDef', 'def:FactionDef', ''], ['stayDays', 'float', '3']] },
    Node_Leave: { c: '#4f5a3a', t: ['Someone leaves', 'Alguien se va'], outs: ['then'], f: [['role', 'role', 'visitor']] },
    Node_SetRole: { c: '#4a6a7a', t: ['Pick someone (a role)', 'Elegir a alguien (un papel)'], outs: ['found', 'nobody'], f: [['role', 'role', 'chosen'], ['pick', 'enum:RandomColonist,RandomPrisoner,RandomColonyAnimal,Source', 'RandomColonist']] },
    Node_Do: { c: '#b98a3a', t: ['Do actions', 'Hacer acciones'], outs: ['then'], f: [['role', 'role', '']], actions: true },
    Node_Incident: { c: '#9a3030', t: ['Game event (raid, visitors…)', 'Evento del juego (asalto, visitas…)'], outs: ['then', 'failed'], f: [['incident', 'def:IncidentDef', 'RaidEnemy'], ['pointsFactor', 'float', '1'], ['faction', 'def:FactionDef', '']] },
    Node_Place: { c: '#2a6a6a', t: ['Place on the world map', 'Lugar en el mapa del mundo'], outs: ['then', 'no place found'], f: [['place', 'text', 'place'], ['sitePart', 'def:SitePartDef', 'Manhunters'], ['label', 'text', 'Strange place'], ['text', 'long', 'Go there.'], ['minTiles', 'int', '3'], ['maxTiles', 'int', '9'], ['hostile', 'bool', ''], ['threatPoints', 'float', '300'], ['monster', 'def:PawnKindDef', ''], ['monsterRole', 'role', 'monster'], ['monsterCount', 'int', '1'], ['item', 'def:ThingDef', ''], ['itemCount', 'int', '1']] },
    Node_SetVar: { c: '#55606a', t: ['Number (remember)', 'Número (recordar)'], outs: ['then'], f: [['var', 'text', 'points'], ['value', 'float', '1'], ['add', 'bool', 'true']] },
    Node_Split: { c: '#606060', t: ['Split (side by side)', 'Dividir (a la vez)'], outs: 'split', f: [] },
    Node_End: { c: '#303a30', t: ['End', 'Fin'], outs: [], f: [['success', 'bool', 'true'], ['label', 'text', ''], ['text', 'long', '']] },
  },
  W: 210,

  async onShow() {
    if (!StoryEd.wired) StoryEd.wire();
    if (!S.project) { $('stList').innerHTML = `<div class="hint">${esc(t('ov.noProject'))}</div>`; return null; }
    StoryEd.ns = await StudioEventsUI.namespace();
    await StoryEd.loadList();
    if (!StoryEd.file && StoryEd.files.length) await StoryEd.open(StoryEd.files[0].file);
    StoryEd.draw();
    return StoryEd.files;
  },
  wire() {
    StoryEd.wired = true;
    $('stNew').onclick = () => StoryEd.newMenu($('stNew'));
    $('stAddNode').onclick = () => StoryEd.nodeMenu($('stAddNode'), null);
    $('stUndo').onclick = () => StoryEd.doUndo();
    $('stRedo').onclick = () => StoryEd.doRedo();
    $('stDelete').onclick = () => StoryEd.deleteStory();
    $('stFit').onclick = () => { StoryEd.fit(); StoryEd.draw(); };
    const cv = $('stCanvas');
    cv.addEventListener('pointerdown', (e) => {
      if (e.target !== cv && e.target.id !== 'stSvg') return;
      StoryEd.select(null);
      const sx = e.clientX, sy = e.clientY, vx = StoryEd.view.x, vy = StoryEd.view.y;
      const mv = (ev) => { StoryEd.view.x = vx + ev.clientX - sx; StoryEd.view.y = vy + ev.clientY - sy; StoryEd.applyView(); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const z0 = StoryEd.view.z, z = Math.max(0.3, Math.min(2, z0 * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      StoryEd.view.x = mx - (mx - StoryEd.view.x) * z / z0; StoryEd.view.y = my - (my - StoryEd.view.y) * z / z0; StoryEd.view.z = z;
      StoryEd.applyView();
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (WS.current !== 'stories') return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? StoryEd.doRedo() : StoryEd.doUndo(); }
      if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); return StoryEd.doRedo(); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && StoryEd.sel) { e.preventDefault(); StoryEd.deleteNode(StoryEd.sel); }
    });
  },

  // ---- files ----
  async loadList() {
    const files = await api.list(S.project + '\\Defs', '.xml').catch(() => []);
    const out = [];
    for (const f of files) {
      const txt = await api.read(f);
      if (!/\.StoryDef>/.test(txt)) continue;
      const block = (/<RMS_\w+\.StoryDef>([\s\S]*?)<\/RMS_\w+\.StoryDef>/.exec(txt) || [])[1] || '';
      const dn = /<defName>([^<]+)<\/defName>/.exec(block), lb = /<label>([^<]*)<\/label>/.exec(block);
      out.push({ file: f, defName: dn ? dn[1] : f.split('\\').pop(), label: lb ? lb[1] : '' });
    }
    StoryEd.files = out;
    const box = $('stList');
    box.innerHTML = '';
    for (const it of out) {
      const d = el('div', 'stfile' + (it.file === StoryEd.file ? ' sel' : ''), it.label || it.defName);
      d.title = it.file; d.dataset.file = it.file;
      d.onclick = () => StoryEd.open(it.file);
      box.appendChild(d);
    }
    if (!out.length) box.appendChild(el('div', 'hint', t('st.noStories')));
  },
  async open(file) {
    StoryEd.file = file;
    StoryEd.story = StoryEd.parse(await api.read(file));
    StoryEd.undo = []; StoryEd.redo = []; StoryEd.sel = null;
    StoryEd.fit();
    document.querySelectorAll('.stfile').forEach(x => x.classList.toggle('sel', x.dataset.file === file));
    StoryEd.draw();
    return StoryEd.story;
  },

  // ---- XML <-> story ----
  parse(xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml');
    const kids = (e, n) => [...(e?.children || [])].filter(c => c.tagName === n);
    const kid = (e, n) => kids(e, n)[0];
    const txt = (e, n) => kid(e, n)?.textContent ?? null;
    const sd = [...doc.documentElement.children].find(e => /\.StoryDef$/.test(e.tagName));
    const inc = [...doc.documentElement.children].find(e => e.tagName === 'IncidentDef');
    const short = (c) => String(c || '').replace(/^.*\./, '');
    const story = {
      defName: txt(sd, 'defName') || 'Story', label: txt(sd, 'label') || '', description: txt(sd, 'description') || '',
      start: txt(sd, 'start') || 'Incident', repeatable: txt(sd, 'repeatable') !== 'false', startNode: txt(sd, 'startNode') || '',
      watch: { kind: txt(sd, 'watch') || 'ColonistsDownedShare', value: txt(sd, 'watchValue') || '0.5', every: txt(sd, 'watchEveryHours') || '1', chance: txt(sd, 'watchChance') || '1', cooldown: txt(sd, 'cooldownDays') || '', faction: txt(sd, 'watchFaction') || '' },
      incident: { baseChance: inc ? txt(inc, 'baseChance') || '1' : '1', minRefireDays: inc ? txt(inc, 'minRefireDays') || '15' : '15', earliestDay: inc ? txt(inc, 'earliestDay') || '' : '' },
      nodes: [],
    };
    for (const li of kids(kid(sd, 'nodes'), 'li')) {
      const n = { cls: short(li.getAttribute('Class')), id: txt(li, 'id') || ('n' + (story.nodes.length + 1)), x: +(txt(li, 'x') || 0), y: +(txt(li, 'y') || 0), next: kids(kid(li, 'next'), 'li').map(x => x.textContent.trim()), f: {}, options: [], actions: [] };
      for (const c of li.children) if (!['id', 'x', 'y', 'next', 'options', 'actions'].includes(c.tagName)) n.f[c.tagName] = c.textContent;
      for (const o of kids(kid(li, 'options'), 'li')) n.options.push({ text: txt(o, 'text') || '', silver: txt(o, 'silver') || '', needsRole: txt(o, 'needsRole') || '', item: txt(o, 'item') || '', itemCount: txt(o, 'itemCount') || '', later: txt(o, 'later') || '' });
      for (const a of kids(kid(li, 'actions'), 'li')) { const vals = {}; for (const c of a.children) vals[c.tagName] = c.textContent; n.actions.push({ cls: short(a.getAttribute('Class')), vals }); }
      story.nodes.push(n);
    }
    return story;
  },
  esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'); },
  serialize(s) {
    const ns = StoryEd.ns, e = StoryEd.esc;
    const L = [];
    L.push('<?xml version="1.0" encoding="utf-8"?>', '<Defs>', '', `  <!-- Made with the Stories node editor of RW-mod studio. Open this story there to change it. -->`);
    L.push(`  <${ns}.StoryDef>`, `    <defName>${e(s.defName)}</defName>`, `    <label>${e(s.label || s.defName)}</label>`);
    if (s.description) L.push(`    <description>${e(s.description)}</description>`);
    L.push(`    <start>${e(s.start)}</start>`);
    if (!s.repeatable) L.push('    <repeatable>false</repeatable>');
    if (s.startNode) L.push(`    <startNode>${e(s.startNode)}</startNode>`);
    if (s.start === 'Watch' && s.watch) {
      L.push(`    <watch>${e(s.watch.kind)}</watch>`, `    <watchValue>${e(s.watch.value || '0.5')}</watchValue>`); if (s.watch.kind === 'FactionHere' && s.watch.faction) L.push(`    <watchFaction>${e(s.watch.faction)}</watchFaction>`);
      if (s.watch.every && s.watch.every !== '1') L.push(`    <watchEveryHours>${e(s.watch.every)}</watchEveryHours>`);
      if (s.watch.chance && s.watch.chance !== '1') L.push(`    <watchChance>${e(s.watch.chance)}</watchChance>`);
      if (s.watch.cooldown) L.push(`    <cooldownDays>${e(s.watch.cooldown)}</cooldownDays>`);
    }
    // "Talk to …": the colonist walks over first (a JobDef of this story, below)
    const talks = s.nodes.some(n => n.cls === 'Node_Talk');
    if (talks) L.push(`    <talkJob>${e(s.defName)}_Talk</talkJob>`);
    L.push('    <nodes>');
    for (const n of s.nodes) {
      L.push(`      <li Class="${ns}.${n.cls}">`, `        <id>${e(n.id)}</id>`, `        <x>${Math.round(n.x)}</x>`, `        <y>${Math.round(n.y)}</y>`);
      for (const [k, v] of Object.entries(n.f)) if (v !== '' && v != null) L.push(`        <${k}>${e(v)}</${k}>`);
      if (n.options.length) {
        L.push('        <options>');
        for (const o of n.options) { L.push('          <li>', `            <text>${e(o.text)}</text>`); if (o.silver) L.push(`            <silver>${e(o.silver)}</silver>`); if (o.needsRole) L.push(`            <needsRole>${e(o.needsRole)}</needsRole>`); if (o.item) L.push(`            <item>${e(o.item)}</item>`); if (o.item && o.itemCount && +o.itemCount > 1) L.push(`            <itemCount>${e(o.itemCount)}</itemCount>`); if (o.later === 'true') L.push('            <later>true</later>'); L.push('          </li>'); }
        L.push('        </options>');
      }
      if (n.actions.length) {
        L.push('        <actions>');
        for (const a of n.actions) { L.push(`          <li Class="${ns}.${a.cls}">`); for (const [k, v] of Object.entries(a.vals)) if (v !== '' && v != null) L.push(`            <${k}>${e(v)}</${k}>`); L.push('          </li>'); }
        L.push('        </actions>');
      }
      // trailing empty outputs are dropped; empty ones in the middle stay empty
      const nx = n.next.slice(); while (nx.length && !nx[nx.length - 1]) nx.pop();
      if (nx.length) { L.push('        <next>'); for (const x of nx) L.push(`          <li>${e(x)}</li>`); L.push('        </next>'); }
      L.push('      </li>');
    }
    L.push('    </nodes>', `  </${ns}.StoryDef>`);
    if (talks) L.push('', '  <!-- "Talk to …": the colonist walks to the person, then the window opens. -->', '  <JobDef>', `    <defName>${e(s.defName)}_Talk</defName>`, `    <driverClass>${ns}.JobDriver_StoryTalk</driverClass>`, '    <reportString>going to talk to TargetA.</reportString>', '    <casualInterruptible>false</casualInterruptible>', '  </JobDef>');
    if (s.start === 'Incident') {
      L.push('', '  <!-- The storyteller starts the story through this event. -->', '  <IncidentDef>', `    <defName>${e(s.defName)}_Incident</defName>`, `    <label>${e(s.label || s.defName)}</label>`,
        '    <category>Misc</category>', '    <targetTags>', '      <li>Map_PlayerHome</li>', '    </targetTags>', `    <workerClass>${ns}.IncidentWorker_Story</workerClass>`,
        `    <baseChance>${e(s.incident.baseChance || '1')}</baseChance>`, `    <minRefireDays>${e(s.incident.minRefireDays || '15')}</minRefireDays>`);
      if (s.incident.earliestDay) L.push(`    <earliestDay>${e(s.incident.earliestDay)}</earliestDay>`);
      L.push('    <modExtensions>', `      <li Class="${ns}.ModExtension_Story">`, `        <story>${e(s.defName)}</story>`, '      </li>', '    </modExtensions>', '  </IncidentDef>');
    }
    L.push('', '</Defs>', '');
    return L.join('\n');
  },

  // ---- changes: every change is an undo step and is saved right away ----
  change(fn) {
    StoryEd.undo.push(JSON.stringify(StoryEd.story)); if (StoryEd.undo.length > 100) StoryEd.undo.shift();
    StoryEd.redo = [];
    fn(StoryEd.story);
    StoryEd.draw();
    return StoryEd.save();
  },
  doUndo() { const s = StoryEd.undo.pop(); if (!s) return null; StoryEd.redo.push(JSON.stringify(StoryEd.story)); StoryEd.story = JSON.parse(s); StoryEd.draw(); return StoryEd.save(); },
  doRedo() { const s = StoryEd.redo.pop(); if (!s) return null; StoryEd.undo.push(JSON.stringify(StoryEd.story)); StoryEd.story = JSON.parse(s); StoryEd.draw(); return StoryEd.save(); },
  async save() {
    if (!StoryEd.file || !StoryEd.story) return null;
    await api.write(StoryEd.file, StoryEd.serialize(StoryEd.story));
    // the editor's file may be open in the Script tab: show the new text there
    const tab = S.tabs.find(x => x.model && x.path.toLowerCase() === StoryEd.file.toLowerCase());
    if (tab) { tab.model.setValue(await api.read(StoryEd.file)); tab.dirty = false; }
    clearTimeout(StoryEd.saveTimer);
    StoryEd.saveTimer = setTimeout(() => StoryEd.checkFile(), 400);
    return true;
  },
  async checkFile() {
    try {
      const r = await api.brain('check', { path: StoryEd.file, text: await api.read(StoryEd.file) });
      const bad = (r || []).filter(d => d.sev === 'error' || d.sev === 'warning');
      $('stStatus').textContent = bad.length ? t('st.problems', { n: bad.length, first: bad[0].msg }) : t('st.saved', { file: StoryEd.file.split('\\').pop() });
      $('stStatus').className = 'small ' + (bad.length ? 'bad' : 'dim');
      StoryEd.lastCheck = r;
      return r;
    } catch (e) { return null; }
  },

  // ---- making stories ----
  newId(s) { let i = s.nodes.length + 1; while (s.nodes.some(n => n.id === 'n' + i)) i++; return 'n' + i; },
  makeNode(cls, x, y) {
    const spec = StoryEd.NODES[cls];
    const n = { cls, id: StoryEd.newId(StoryEd.story), x, y, next: [], f: {}, options: [], actions: [] };
    for (const [k, , def] of spec.f) if (def !== '' && def != null) n.f[k] = def;
    if (spec.options) n.options = cls === 'Node_Talk' ? [{ text: t('st.yes'), silver: '', needsRole: '' }, { text: t('st.no'), silver: '', needsRole: '' }] : [{ text: t('st.optionA'), silver: '', needsRole: '' }, { text: t('st.optionB'), silver: '', needsRole: '' }];
    if (cls === 'Node_Split') n.next = ['', ''];
    return n;
  },
  outsOf(n) {
    const spec = StoryEd.NODES[n.cls] || { outs: ['then'] };
    if (spec.outs === 'options') return n.options.map((o, i) => o.text || '#' + (i + 1));
    if (spec.outs === 'talk') return [...n.options.map((o, i) => o.text || '#' + (i + 1)), t('st.nobodyTalked')];
    if (spec.outs === 'split') return n.next.map((_, i) => t('st.branch', { n: i + 1 }));
    return spec.outs.map(o => t('st.out.' + o.replace(/[^a-z]/gi, '')) || o);
  },
  async newMenu(anchor) {
    if (!S.project) return null;
    Builder.closeMenus();
    const m = el('div', 'bmenu'); m.id = 'stNewMenu';
    for (const tp of window.STORY_TEMPLATES) {
      const b = el('div', 'bmitem'); b.dataset.tpl = tp.id;
      b.append(el('b', '', Builder.tx(tp.t)), el('div', 'small dim', Builder.tx(tp.d)));
      b.onclick = () => { m.remove(); StoryEd.create(tp); };
      m.appendChild(b);
    }
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = (r.bottom + 2) + 'px';
    setTimeout(() => document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }), 0);
    return m;
  },
  async create(tp, name) {
    StoryEd.ns = await StudioEventsUI.namespace();
    const prefix = await Builder.prefix();
    const label = name || Builder.tx(tp.label);
    const base = prefix + '_' + Builder.camel(label);
    let defName = base, file = S.project + '\\Defs\\Story_' + Builder.camel(label) + '.xml';
    for (let k = 2; await api.exists(file); k++) { defName = base + k; file = S.project + '\\Defs\\Story_' + Builder.camel(label) + k + '.xml'; }
    const story = { defName, label, description: Builder.tx(tp.d), start: tp.start || 'Incident', repeatable: true, startNode: '', incident: { baseChance: '1', minRefireDays: '15', earliestDay: '' }, nodes: JSON.parse(JSON.stringify(tp.nodes(Builder.tx))) };
    StoryEd.file = file; StoryEd.story = story;
    await StoryEd.save();
    await StudioEventsUI.build();
    await StoryEd.loadList();
    await StoryEd.open(file);
    return file;
  },
  async deleteStory() {
    if (!StoryEd.file || !confirm(t('st.confirmDelete', { name: StoryEd.story?.label || '' }))) return null;
    await api.deleteFile(StoryEd.file);
    StoryEd.file = null; StoryEd.story = null;
    await StoryEd.loadList();
    if (StoryEd.files.length) await StoryEd.open(StoryEd.files[0].file); else StoryEd.draw();
    await StudioEventsUI.build();
    return true;
  },
  addNode(cls, x, y, from) {
    let made = null;
    StoryEd.change(s => {
      made = StoryEd.makeNode(cls, x, y);
      s.nodes.push(made);
      if (from) { const src = s.nodes.find(n => n.id === from.id); if (src) { while (src.next.length <= from.k) src.next.push(''); src.next[from.k] = made.id; } }
    });
    StoryEd.select(made.id);
    return made;
  },
  deleteNode(id) {
    StoryEd.change(s => {
      s.nodes = s.nodes.filter(n => n.id !== id);
      for (const n of s.nodes) n.next = n.next.map(x => x === id ? '' : x);
      if (s.startNode === id) s.startNode = '';
    });
    StoryEd.select(null);
  },
  connect(fromId, k, toId) {
    return StoryEd.change(s => { const n = s.nodes.find(x => x.id === fromId); if (!n) return; while (n.next.length <= k) n.next.push(''); n.next[k] = toId || ''; });
  },
  nodeMenu(anchor, from, at) {
    Builder.closeMenus();
    if (!StoryEd.story) return null;
    const m = el('div', 'bmenu stmenu'); m.id = 'stNodeMenu';
    const q = el('input', 'bmsearch'); q.type = 'text'; q.placeholder = t('bld.search');
    const list = el('div');
    m.append(q, list);
    const draw = () => {
      list.innerHTML = '';
      for (const [cls, spec] of Object.entries(StoryEd.NODES)) {
        const tx = Builder.tx(spec.t);
        if (q.value && !tx.toLowerCase().includes(q.value.toLowerCase())) continue;
        const it = el('div', 'bmitem'); it.dataset.node = cls;
        const sw = el('span', 'stsw'); sw.style.background = spec.c;
        it.append(sw, document.createTextNode(' ' + tx));
        it.onclick = () => {
          m.remove();
          const r = $('stCanvas').getBoundingClientRect();
          const p = at || { x: (r.width / 2 - StoryEd.view.x) / StoryEd.view.z - StoryEd.W / 2, y: (r.height / 3 - StoryEd.view.y) / StoryEd.view.z };
          StoryEd.addNode(cls, p.x, p.y, from);
        };
        list.appendChild(it);
      }
    };
    q.oninput = draw; draw();
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor;
    m.style.left = Math.min(r.left, window.innerWidth - 300) + 'px'; m.style.top = Math.min(r.bottom + 2, window.innerHeight - 440) + 'px';
    setTimeout(() => { q.focus(); document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }); }, 0);
    return m;
  },

  // ---- drawing the graph ----
  fit() {
    const s = StoryEd.story;
    if (!s || !s.nodes.length) { StoryEd.view = { x: 40, y: 40, z: 1 }; return; }
    const minX = Math.min(...s.nodes.map(n => n.x)), minY = Math.min(...s.nodes.map(n => n.y));
    StoryEd.view = { x: 40 - minX, y: 40 - minY, z: 1 };
  },
  applyView() {
    const v = StoryEd.view;
    $('stWorld').style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
  },
  draw() {
    const world = $('stWorld'), s = StoryEd.story;
    if (!world) return;
    world.innerHTML = '<svg id="stSvg" class="stsvg"></svg>';
    StoryEd.applyView();
    StoryEd.drawSide();
    $('stEmpty').classList.toggle('hidden', !!s);
    if (!s) return;
    const first = s.startNode || s.nodes[0]?.id;
    for (const n of s.nodes) {
      const spec = StoryEd.NODES[n.cls] || { c: '#555', t: [n.cls, n.cls] };
      const d = el('div', 'stnode' + (n.id === StoryEd.sel ? ' sel' : ''));
      d.dataset.id = n.id;
      d.style.left = n.x + 'px'; d.style.top = n.y + 'px'; d.style.width = StoryEd.W + 'px';
      const head = el('div', 'sthead');
      head.style.background = spec.c;
      head.append(el('span', '', (n.id === first ? '★ ' : '') + Builder.tx(spec.t)), el('span', 'stid', n.id));
      d.appendChild(head);
      d.appendChild(el('div', 'stin'));
      d.appendChild(el('div', 'stbody', StoryEd.summary(n)));
      StoryEd.outsOf(n).forEach((label, k) => {
        const o = el('div', 'stout'); o.dataset.k = String(k);
        o.appendChild(el('span', 'small', label));
        const port = el('span', 'stport' + (n.next[k] ? ' on' : '')); port.dataset.port = n.id + ':' + k;
        port.onpointerdown = (e) => StoryEd.dragLink(e, n, k);
        port.oncontextmenu = (e) => { e.preventDefault(); StoryEd.connect(n.id, k, ''); };
        o.appendChild(port);
        d.appendChild(o);
      });
      head.onpointerdown = (e) => StoryEd.dragNode(e, n);
      d.onclick = (e) => { if (!e.target.classList.contains('stport')) StoryEd.select(n.id); };
      world.appendChild(d);
    }
    requestAnimationFrame(() => StoryEd.drawLinks());
  },
  summary(n) {
    const f = n.f;
    switch (n.cls) {
      case 'Node_Message': return (f.label || '') + (f.text ? ': ' + f.text : '');
      case 'Node_Choice': case 'Node_Talk': return (n.cls === 'Node_Talk' ? '{' + (f.role || '') + '} ' : '') + (f.text || '');
      case 'Node_Wait': return (f.hours || '') + ' h';
      case 'Node_Check': return (f.check || '') + (f.role ? ' {' + f.role + '}' : '') + (f.wait === 'true' ? ' · ' + t('st.waits') : '') + (f.timeoutHours ? ' · ' + f.timeoutHours + ' h' : '');
      case 'Node_Person': return `{${f.role || ''}} ${f.kind || ''} · ${f.join || ''}`;
      case 'Node_Leave': case 'Node_SetRole': return `{${f.role || ''}} ${f.pick || ''}`;
      case 'Node_Do': return (f.role ? '{' + f.role + '} ' : '') + n.actions.map(a => StoryEd.actionName(a.cls)).join(', ');
      case 'Node_Incident': return f.incident || '';
      case 'Node_Place': return `${f.place || ''}: ${f.sitePart || ''}` + (f.monster ? ' · ' + f.monster : '') + (f.item ? ' · ' + f.item : '');
      case 'Node_SetVar': return `${f.var || ''} ${f.add === 'true' ? '+=' : '='} ${f.value || ''}`;
      case 'Node_End': return (f.success === 'false' ? '✗ ' : '✓ ') + (f.text || '');
    }
    return '';
  },
  actionName(cls) { const a = StudioEventsUI.ACTIONS.find(x => x.cls === cls); return a ? Builder.tx(a.t) : cls; },
  // lines from each output to its node (positions read from the page, so they follow the real sizes)
  drawLinks(temp) {
    const svg = $('stSvg'), world = $('stWorld'), s = StoryEd.story;
    if (!svg || !s) return;
    const z = StoryEd.view.z, wr = world.getBoundingClientRect();
    const pos = (elx, side) => { const r = elx.getBoundingClientRect(); return { x: ((side === 'in' ? r.left : r.right) - wr.left) / z, y: ((r.top + r.bottom) / 2 - wr.top) / z }; };
    let paths = '';
    for (const n of s.nodes) n.next.forEach((to, k) => {
      if (!to) return;
      const port = world.querySelector(`[data-port="${CSS.escape(n.id + ':' + k)}"]`), target = world.querySelector(`.stnode[data-id="${CSS.escape(to)}"] .stin`);
      if (!port || !target) return;
      const a = pos(port, 'out'), b = pos(target, 'in');
      const dx = Math.max(40, Math.abs(b.x - a.x) / 2);
      paths += `<path d="M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}" class="stlink" data-link="${esc(n.id + ':' + k)}"/>`;
    });
    if (temp) paths += `<path d="M${temp.a.x},${temp.a.y} C${temp.a.x + 60},${temp.a.y} ${temp.b.x - 60},${temp.b.y} ${temp.b.x},${temp.b.y}" class="stlink temp"/>`;
    svg.innerHTML = paths;
  },
  dragNode(e, n) {
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sy = e.clientY, x0 = n.x, y0 = n.y, z = StoryEd.view.z;
    const elx = $('stWorld').querySelector(`.stnode[data-id="${CSS.escape(n.id)}"]`);
    let moved = false;
    const mv = (ev) => { moved = true; n.x = x0 + (ev.clientX - sx) / z; n.y = y0 + (ev.clientY - sy) / z; elx.style.left = n.x + 'px'; elx.style.top = n.y + 'px'; StoryEd.drawLinks(); };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      if (moved) { const nx = n.x, ny = n.y; n.x = x0; n.y = y0; StoryEd.change(s => { const m = s.nodes.find(q => q.id === n.id); m.x = nx; m.y = ny; }); }
      StoryEd.select(n.id);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  },
  // drag from an output: drop on a node to link it, on empty space to make a new node there
  dragLink(e, n, k) {
    e.preventDefault(); e.stopPropagation();
    const world = $('stWorld'), z = StoryEd.view.z;
    const wr = () => world.getBoundingClientRect();
    const pr = e.target.getBoundingClientRect();
    const a = { x: (pr.right - wr().left) / z, y: ((pr.top + pr.bottom) / 2 - wr().top) / z };
    const mv = (ev) => StoryEd.drawLinks({ a, b: { x: (ev.clientX - wr().left) / z, y: (ev.clientY - wr().top) / z } });
    const up = (ev) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.stnode');
      if (hit && hit.dataset.id !== n.id) return StoryEd.connect(n.id, k, hit.dataset.id);
      if (hit) { StoryEd.drawLinks(); return null; }
      const at = { x: (ev.clientX - wr().left) / z, y: (ev.clientY - wr().top) / z - 20 };
      return StoryEd.nodeMenu({ left: ev.clientX, bottom: ev.clientY }, { id: n.id, k }, at);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  },
  select(id) {
    StoryEd.sel = id;
    document.querySelectorAll('.stnode').forEach(x => x.classList.toggle('sel', x.dataset.id === id));
    StoryEd.drawSide();
  },

  // ---- the side panel: the story's settings, or the selected node ----
  drawSide() {
    const box = $('stSide');
    if (!box) return;
    box.innerHTML = '';
    const s = StoryEd.story;
    if (!s) return;
    const n = s.nodes.find(x => x.id === StoryEd.sel);
    const row = (label, w) => { const r = el('div', 'strow'); r.append(el('span', 'small stlab', label), w); box.appendChild(r); return r; };
    const input = (val, key, onCh, long) => { const x = el(long ? 'textarea' : 'input'); if (!long) x.type = 'text'; x.value = val ?? ''; x.dataset.key = key; x.onchange = () => onCh(x.value); return x; };
    if (!n) {
      box.appendChild(el('h4', '', t('st.story')));
      row(t('st.label'), input(s.label, 'st#label', (v) => StoryEd.change(q => q.label = v)));
      row(t('st.description'), input(s.description, 'st#description', (v) => StoryEd.change(q => q.description = v), true));
      const st = el('select'); st.dataset.key = 'st#start';
      for (const k of ['Incident', 'GameStart', 'Rule', 'Watch', 'Never']) st.appendChild(opt(k, t('st.start.' + k)));
      st.value = s.start; st.onchange = () => StoryEd.change(q => q.start = st.value);
      row(t('st.startWhen'), st);
      if (s.start === 'Incident') {
        row(t('st.baseChance'), input(s.incident.baseChance, 'st#baseChance', (v) => StoryEd.change(q => q.incident.baseChance = v)));
        row(t('st.minRefire'), input(s.incident.minRefireDays, 'st#minRefire', (v) => StoryEd.change(q => q.incident.minRefireDays = v)));
        row(t('st.earliestDay'), input(s.incident.earliestDay, 'st#earliestDay', (v) => StoryEd.change(q => q.incident.earliestDay = v)));
      }
      if (s.start === 'Watch') {
        const w = s.watch || (s.watch = { kind: 'ColonistsDownedShare', value: '0.5', every: '1', chance: '1', cooldown: '' });
        const wk = el('select'); wk.dataset.key = 'st#watch';
        for (const k of ['ColonistsDownedShare', 'ColonistsAtMost', 'ColonistsAtLeast', 'EnemiesAtLeast', 'WealthAtLeast', 'DaysPassed', 'Night', 'FactionHere']) wk.appendChild(opt(k, t('st.watch.' + k)));
        wk.value = w.kind; wk.onchange = () => StoryEd.change(q => q.watch.kind = wk.value);
        row(t('st.watchWhen'), wk);
        if (w.kind === 'FactionHere') { const fi = StudioEventsUI.defInput('FactionDef', w.faction, (v) => StoryEd.change(q => q.watch.faction = v)); fi.dataset.key = 'st#watchFaction'; row(t('st.watchFaction'), fi); } else if (w.kind !== 'Night') row(t('st.watchValue'), input(w.value, 'st#watchValue', (v) => StoryEd.change(q => q.watch.value = v)));
        row(t('st.watchEvery'), input(w.every, 'st#watchEvery', (v) => StoryEd.change(q => q.watch.every = v)));
        row(t('st.watchChance'), input(w.chance, 'st#watchChance', (v) => StoryEd.change(q => q.watch.chance = v)));
        row(t('st.watchCooldown'), input(w.cooldown, 'st#watchCooldown', (v) => StoryEd.change(q => q.watch.cooldown = v)));
      }
      const rp = el('input'); rp.type = 'checkbox'; rp.checked = s.repeatable; rp.dataset.key = 'st#repeatable'; rp.onchange = () => StoryEd.change(q => q.repeatable = rp.checked);
      row(t('st.repeatable'), rp);
      box.appendChild(el('div', 'small dim', t('st.help')));
      box.appendChild(el('div', 'small dim', t('st.roles', { list: StoryEd.roles().join(', ') || '—' })));
      return;
    }
    const spec = StoryEd.NODES[n.cls] || { f: [] };
    box.appendChild(el('h4', '', Builder.tx(spec.t || [n.cls, n.cls]) + ' · ' + n.id));
    const setF = (k, v) => StoryEd.change(q => { const m = q.nodes.find(x => x.id === n.id); if (v === '' || v == null) delete m.f[k]; else m.f[k] = v; });
    for (const [k, type] of spec.f) {
      const label = t('st.f.' + k) !== 'st.f.' + k ? t('st.f.' + k) : (t('se.f.' + k) !== 'se.f.' + k ? t('se.f.' + k) : k);
      if (type === 'role') {
        const x = input(n.f[k], `st#f#${k}`, (v) => setF(k, v.trim()));
        const dl = el('datalist'); dl.id = 'stRoles'; for (const r of StoryEd.roles()) dl.appendChild(opt(r, r)); x.setAttribute('list', 'stRoles');
        row(label, x).appendChild(dl);
      } else if (type === 'long') row(label, input(n.f[k], `st#f#${k}`, (v) => setF(k, v), true));
      else if (type === 'bool') { const c = el('input'); c.type = 'checkbox'; c.checked = n.f[k] === 'true'; c.dataset.key = `st#f#${k}`; c.onchange = () => setF(k, c.checked ? 'true' : ''); row(label, c); }
      else if (type.startsWith('enum:')) { const sel = el('select'); sel.dataset.key = `st#f#${k}`; for (const o of type.slice(5).split(',')) sel.appendChild(opt(o, t('st.enum.' + o) !== 'st.enum.' + o ? t('st.enum.' + o) : o)); sel.value = n.f[k] || type.slice(5).split(',')[0]; sel.onchange = () => setF(k, sel.value); row(label, sel); }
      else if (type === 'color') row(label, TINT.input(TINT.hex(n.f[k]), `st#f#${k}`, (v) => setF(k, TINT.out(v))));
      else if (type.startsWith('def:')) { const w = StudioEventsUI.defInput(type.slice(4), n.f[k], (v) => setF(k, v)); w.dataset.key = `st#f#${k}`; row(label, w); }
      else row(label, input(n.f[k], `st#f#${k}`, (v) => setF(k, v.trim())));
    }
    if (spec.options) StoryEd.optionsEditor(box, n);
    if (spec.actions) StoryEd.actionsEditor(box, n);
    if (n.cls === 'Node_Split') {
      const b = el('button', 'mini', t('st.addBranch')); b.onclick = () => StoryEd.change(q => q.nodes.find(x => x.id === n.id).next.push(''));
      box.appendChild(b);
    }
    const acts = el('div', 'stacts');
    const mk = el('button', 'mini', t('st.makeStart')); mk.dataset.key = 'st#makeStart'; mk.onclick = () => StoryEd.change(q => q.startNode = n.id);
    const del = el('button', 'mini fdel', t('st.deleteNode')); del.onclick = () => StoryEd.deleteNode(n.id);
    acts.append(mk, del);
    box.appendChild(acts);
    box.appendChild(el('div', 'small dim', t('st.nodeHelp.' + n.cls) !== 'st.nodeHelp.' + n.cls ? t('st.nodeHelp.' + n.cls) : ''));
  },
  roles() {
    const s = StoryEd.story, set = new Set(['source']);
    for (const n of s?.nodes || []) { if (n.f.role) set.add(n.f.role); if (n.f.monsterRole) set.add(n.f.monsterRole); }
    return [...set];
  },
  optionsEditor(box, n) {
    box.appendChild(el('div', 'stsub', t('st.options')));
    n.options.forEach((o, i) => {
      const r = el('div', 'stoption');
      const x = el('input'); x.type = 'text'; x.value = o.text; x.dataset.key = `st#opt#${i}`;
      x.onchange = () => StoryEd.change(q => { q.nodes.find(m => m.id === n.id).options[i].text = x.value; });
      const sv = el('input'); sv.type = 'number'; sv.value = o.silver || ''; sv.placeholder = t('st.silver'); sv.title = t('st.silverHelp'); sv.dataset.key = `st#opt#${i}#silver`;
      sv.onchange = () => StoryEd.change(q => { q.nodes.find(m => m.id === n.id).options[i].silver = sv.value; });
      const del = el('button', 'mini fdel', '×');
      del.onclick = () => StoryEd.change(q => { const m = q.nodes.find(z => z.id === n.id); m.options.splice(i, 1); m.next.splice(i, 1); });
      r.append(x, sv, del);
      box.appendChild(r);
      // what it costs besides silver, and "not yet"
      const put = (k, v) => StoryEd.change(q => { q.nodes.find(m => m.id === n.id).options[i][k] = v; }), r2 = el('div', 'stoption stopt2'), it = StudioEventsUI.defInput('ThingDef', o.item || '', (v) => put('item', v || '')); it.dataset.key = `st#opt#${i}#item`; it.title = PX.tx('The colony gives these things to pick it', 'La colonia entrega estas cosas para elegirlo');
      const ct = el('input'); ct.type = 'number'; ct.min = 1; ct.value = o.itemCount || ''; ct.placeholder = '1'; ct.dataset.key = `st#opt#${i}#count`; ct.onchange = () => put('itemCount', ct.value);
      const lt = el('label', 'small'), lc = el('input'); lc.type = 'checkbox'; lc.checked = o.later === 'true'; lc.dataset.key = `st#opt#${i}#later`; lc.onchange = () => put('later', lc.checked ? 'true' : ''); lt.append(lc, ' ' + PX.tx('"not yet" (they can be asked again)', '"todavía no" (se puede volver a hablar)'));
      r2.append(el('span', 'small dim', PX.tx('gives', 'entrega')), it, ct, lt); box.appendChild(r2);
    });
    const add = el('button', 'mini', t('st.addOption')); add.dataset.key = 'st#addOption';
    // a new button goes before the Talk node's "nobody talked" output
    add.onclick = () => StoryEd.change(q => { const m = q.nodes.find(z => z.id === n.id); const k = m.options.length; m.options.push({ text: t('st.optionNew'), silver: '', needsRole: '' }); if (m.cls === 'Node_Talk' && m.next.length > k) m.next.splice(k, 0, ''); });
    box.appendChild(add);
  },
  actionsEditor(box, n) {
    box.appendChild(el('div', 'stsub', t('st.actions')));
    n.actions.forEach((a, j) => {
      const spec = StudioEventsUI.ACTIONS.find(x => x.cls === a.cls) || { t: [a.cls, a.cls], f: [] };
      const r = el('div', 'seaction');
      const top = el('div', 'seatop'); top.appendChild(el('b', '', Builder.tx(spec.t)));
      const del = el('button', 'mini fdel', '×'); del.onclick = () => StoryEd.change(q => q.nodes.find(m => m.id === n.id).actions.splice(j, 1));
      top.appendChild(del); r.appendChild(top);
      const set = (path, v) => StoryEd.change(q => { const act = q.nodes.find(m => m.id === n.id).actions[j]; const f = path.split('/').pop(); if (v === '' || v == null) delete act.vals[f]; else act.vals[f] = String(v); });
      for (const [f, type] of spec.f) r.appendChild(StudioEventsUI.fieldRow(f, type, a.vals[f], f, set, `st#act#${j}#${f}`));
      box.appendChild(r);
    });
    const add = el('button', 'mini', t('se.addAction')); add.dataset.key = 'st#addAction';
    add.onclick = () => {
      Builder.closeMenus();
      const m = el('div', 'bmenu secmenu'); m.id = 'stActMenu';
      for (const a of StudioEventsUI.ACTIONS) {
        const it = el('div', 'bmitem', Builder.tx(a.t)); it.dataset.action = a.cls;
        it.onclick = async () => {
          m.remove();
          const vals = {};
          for (const [f, , def] of a.f) { let v = def; if (String(def).startsWith('ask:')) v = await Builder.pickDef(def.slice(4), def.slice(4)); if (v) vals[f] = v; }
          StoryEd.change(q => q.nodes.find(z => z.id === n.id).actions.push({ cls: a.cls, vals }));
        };
        m.appendChild(it);
      }
      document.body.appendChild(m);
      const r = add.getBoundingClientRect(); m.style.left = Math.min(r.left, window.innerWidth - 330) + 'px'; m.style.top = Math.min(r.bottom + 2, window.innerHeight - 420) + 'px';
      setTimeout(() => document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }), 0);
    };
    box.appendChild(add);
  },
};
