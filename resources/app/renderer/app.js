// RW-mod studio - the window.
// Editor (Monaco), file tree, Library browser, Problems list and Pip, the helper.
'use strict';

const S = {
  settings: null, lang: 'en', monaco: null, editor: null,
  tabs: [], active: null, project: null, ready: false,
  diags: new Map(),        // path -> diagnostics from the brain
  modDiags: null,          // results of "Check mod"
  tips: [], showSpelling: true, libTypes: [],
};
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- texts in two languages -----------------------------------------------
function t(key, args) {
  const table = S.lang === 'es' ? window.I18N_ES : window.I18N_EN;
  let s = table[key] ?? window.I18N_EN[key] ?? key;
  args = args || {};
  // {key? text} shows text only when key has a value
  s = s.replace(/\{(\w+)\?((?:[^{}]|\{\w+\})*)\}/g, (m, k, inner) => (args[k] ? inner : ''));
  return s.replace(/\{(\w+)\}/g, (m, k) => (args[k] !== undefined ? args[k] : m));
}
function applyTexts() {
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $('libSearch').placeholder = t('ui.searchDefs');
  $('qaSearch').placeholder = t('ui.qaSearch');
  if ($('balSearch')) $('balSearch').placeholder = t('bal.search');
  if ($('resSearch')) $('resSearch').placeholder = t('res.search');
  $('faQuery').placeholder = t('fa.query'); $('faTo').placeholder = t('fa.to'); $('faInfo').textContent = t('fa.help');
  $('ovFind').placeholder = t('ov.find'); $('ovHelpersL').title = t('ov.helpersTip');
  $('btnEn').classList.toggle('active', S.lang === 'en');
  $('btnEs').classList.toggle('active', S.lang === 'es');
}
function diagText(d) { return d.cs ? d.msg : d.code && (window.I18N_EN[d.code]) ? t(d.code, d.args) : d.msg; }

// ---- start ----------------------------------------------------------------
async function init() {
  S.settings = await api.getSettings();
  if (typeof Splitter !== "undefined") Splitter.init();
  S.lang = S.settings.lang || 'en';
  applyTexts();
  $('stLibrary').textContent = t('status.starting');
  updatePip();
  wireUi();
  if (typeof FormView !== 'undefined') FormView.init();
  api.onBrainEvent(onBrainEvent);
  api.onMenu(onMenu);
  // The brain starts reading the game at once; the editor loads at the same time.
  startBrain(S.settings.version || null);
  await loadMonaco();
}

// Builds the library for a game version (null = the installed game's).
function startBrain(version) {
  return api.brain('init', { gamePath: S.settings.gamePath || null, version, project: S.project || S.settings.lastProject || null, userWords: S.settings.userWords || [] })
    .then(r => { if (r && r.started === false) pollReady(); })
    .catch(e => { $('stLibrary').textContent = t('status.failed', { error: e.message }); });
}

// The game version switch (1.6 / 1.7). A version that is not installed needs its reference
// package once (asked first), then the library is read again for that version.
async function switchVersion(v) {
  const cur = S.summary?.version || '1.7';
  if (!S.ready || v === cur) { $('selVersion').value = cur; return false; }
  if (v !== S.summary.gameShort) {
    const st = await api.brain('refStatus', { version: v });
    if (!st.known) { $('selVersion').value = cur; return false; }
    if (!st.have) {
      if (!confirm(t('ui.getRef', { v, package: st.package }))) { $('selVersion').value = cur; return false; }
      try { await api.brain('getRef', { version: v }); }
      catch (e) { alert(t('ui.refFailed', { v, error: e.message })); $('selVersion').value = cur; return false; }
    }
  }
  S.settings = await api.setSettings({ version: v === S.summary.gameShort ? '' : v });
  S.ready = false; S.summary = null;
  $('stLibrary').textContent = t('ui.switching', { v });
  await startBrain(v === cur ? null : v);
  return true;
}

function loadScript(src) {
  return new Promise(res => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = res; document.head.appendChild(s); });
}

async function loadMonaco() {
  // Monaco's own texts (menus, find box) in Spanish: a plain script that must come first.
  if (S.lang === 'es') await loadScript('../vendor/monaco/vs/nls/lang/es.js');
  return new Promise(resolve => {
    require.config({ paths: { vs: '../vendor/monaco/vs' } });
    require(['vs/editor/editor.main'], () => {
      try { createEditor(); } catch (e) { console.log('EDITOR FAILED: ' + (e && e.stack || e)); }
      resolve();
    }, (err) => { console.log('MONACO LOAD FAILED: ' + err); resolve(); });
  });
}

function createEditor() {
  S.monaco = window.monaco;
  S.editor = monaco.editor.create($('editor'), {
    theme: 'vs-dark', automaticLayout: true, fontSize: 14, minimap: { enabled: true },
    tabSize: 2, insertSpaces: false, wordWrap: 'off', renderWhitespace: 'selection',
    quickSuggestions: { other: true, comments: false, strings: true }, suggestOnTriggerCharacters: true,
    wordBasedSuggestions: 'off', snippetSuggestions: 'inline', fixedOverflowWidgets: true,
    suggest: { showStatusBar: true, preview: true },
  });
  S.editor.setModel(null);
  registerProviders();
  S.editor.onDidChangeCursorPosition(() => { updateCursor(); updatePipNow(); if (typeof FormView !== 'undefined') FormView.schedule(300); });
  S.editor.addAction({ id: 'rms.goto', label: 'Go to definition', keybindings: [monaco.KeyCode.F12], run: () => goToDefinition() });
  S.editor.addAction({ id: 'rms.merged', label: t('ui.mergedView'), contextMenuGroupId: 'navigation', contextMenuOrder: 2,
    keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyM], run: () => showMerged() });
  S.editor.onMouseDown(e => { if ((e.event.ctrlKey || e.event.metaKey) && e.target.position) { S.editor.setPosition(e.target.position); goToDefinition(); } });
}

// "Merged view": the def under the cursor with everything it inherits from its parents,
// put together the way the game does it, in a read-only tab.
async function showMerged() {
  const tab = S.active;
  if (!S.ready || !tab || !tab.model) return null;
  const r = await api.brain('mergedDef', { text: tab.model.getValue(), offset: tab.model.getOffsetAt(S.editor.getPosition()) });
  if (!r) { $('stLibrary').textContent = t('ui.mergedNone'); return null; }
  const name = r.chain[0].replace(/ \(.*\)$/, '');
  const text = `<!-- ${t('ui.mergedHeader', { chain: r.chain.join('  ←  ') })} -->\n` +
    (r.missing ? `<!-- ${t('ui.mergedMissing', { name: r.missing })} -->\n` : '') + r.xml;
  const path = 'def:merged:' + name;
  const old = S.tabs.find(x => x.path === path);
  if (old) { old.model.setValue(text); await activate(old); return old; }
  return openFile(path, { content: text, readOnly: true, title: name + ' ⧉' });
}

function pollReady() {
  const tick = async () => {
    try { const s = await api.brain('status'); if (s.state === 'ready') return onReady(s.summary); } catch (e) { }
    setTimeout(tick, 700);
  };
  tick();
}

function onBrainEvent(m) {
  if (typeof WELCOME !== 'undefined') WELCOME.brain(m);
  if (m.event === 'progress' && m.stage === 'compat') { if (typeof COMPAT !== 'undefined') COMPAT.say?.(m.done, m.total); return; }
  if (m.event === 'progress' && m.stage === 'update') { if (typeof UPD !== 'undefined') UPD.say?.(m.done, m.total); return; }
  // loading bar while the game is read (ends when the library is ready, failed or the brain stopped)
  if (m.event === 'progress' && !S.ready && m.stage !== 'stats') {
    if (!S.gameJob) S.gameJob = Busy.start(t('busy.game'));
    Busy.step(S.gameJob, t('busy.game') + (m.stage && m.stage !== 'download' ? ': ' + m.stage : ''), m.done, m.total);
  } else if (m.event !== 'progress' && S.gameJob) { Busy.end(S.gameJob); S.gameJob = null; }
  if (m.event === 'progress') {
    if (m.stage === 'stats') $('stLibrary').textContent = t('status.stats', m);
    else if (m.stage === 'download') $('stLibrary').textContent = t('status.download', { v: $('selVersion').value, done: Math.round(m.done / 1024), total: Math.round(m.total / 1024) });
    else if (m.stage === 'stats done') $('stLibrary').textContent = t('status.ready', S.summary || {});
    else if (!S.ready) $('stLibrary').textContent = t('status.progress', m);
  } else if (m.event === 'ready') onReady(m.summary);
  else if (m.event === 'failed') {
    // The reference package of the remembered version is gone: go back to the installed game's version.
    if (String(m.error || '').startsWith('needRef:')) { api.setSettings({ version: '' }).then(s => { S.settings = s; startBrain(null); }); return; }
    $('stLibrary').textContent = t('status.failed', m);
  }
  else if (m.event === 'exit') { $('stLibrary').textContent = t(m.again ? 'status.exitAgain' : 'status.exit', m); }
  else if (m.event === 'restarted') { S.ready = false; startBrain(S.settings.version || null); }   // a new brain: it reads the game again
}

async function onReady(summary) {
  if (S.ready) return;
  S.ready = true; S.summary = summary;
  api.helperClean(summary.game).catch(() => { });     // a test helper mod left behind by a closed Studio
  $('stLibrary').textContent = t('status.ready', summary);
  $('selVersion').value = summary.version;
  try { S.libTypes = await api.brain('defTypes'); } catch (e) { S.libTypes = []; }
  fillLibTypes();
  // The start screen shows the recent projects; a project opened before the brain was ready is told to it now.
  if (S.project) await openProject(S.project, true);
  for (const tab of S.tabs) scheduleCheck(tab, 0);
  updatePip();
  if (typeof FormView !== 'undefined') FormView.schedule(0);
  if (typeof PatchTestUI !== 'undefined') PatchTestUI.update();
  window.dispatchEvent(new Event('studio-ready'));
}

// ---- UI wiring --------------------------------------------------------------
function wireUi() {
  $('btnOpen').onclick = () => pickProject();
  $('btnSave').onclick = () => saveTab(S.active);
  $('btnCheck').onclick = () => checkMod();
  $('btnDoctor').onclick = () => DOC.open();
  $('btnEn').onclick = () => setLang('en');
  $('btnEs').onclick = () => setLang('es');
  $('selVersion').onchange = () => switchVersion($('selVersion').value);
  document.querySelectorAll('.ltab').forEach(b => b.onclick = () => {
    document.querySelectorAll('.ltab').forEach(x => x.classList.toggle('active', x === b));
    $('pane-files').classList.toggle('hidden', b.dataset.pane !== 'files');
    $('pane-library').classList.toggle('hidden', b.dataset.pane !== 'library');
    $('pane-search').classList.toggle('hidden', b.dataset.pane !== 'search');
  });
  let libTimer = null;
  $('libSearch').oninput = () => { clearTimeout(libTimer); libTimer = setTimeout(searchLibrary, 250); };
  $('libType').onchange = searchLibrary;
  $('qaSearch').oninput = searchQa;
  $('chkSpelling').onchange = () => { S.showSpelling = $('chkSpelling').checked; if (S.active) applyDiags(S.active); };
}

async function setLang(lang) {
  if (lang === S.lang) return;
  // the window is read again: what is not saved is asked about first (the same question as when closing)
  if (!(await Safety.askUnsaved('lang'))) return;
  await api.setSettings({ lang });
  api.rebuildMenu();
  api.reload();   // Monaco's own texts change only after a reload
}

function onMenu(cmd) {
  if (cmd === 'openFolder') pickProject();
  else if (cmd === 'save') saveTab(S.active);
  else if (cmd === 'saveAll') S.tabs.forEach(saveTab);
  else if (cmd === 'checkMod') checkMod();
  else if (cmd === 'findAll') FindAll.show();
  else if (cmd === 'backups') Safety.backups();
  else if (cmd === 'manual') WELCOME.manual();
  else if (cmd === 'welcome') WELCOME.open(0);
  else if (cmd === 'about') WELCOME.about();
  else if (cmd.startsWith('lang:')) setLang(cmd.slice(5));
}

function updateCursor() {
  const p = S.editor?.getPosition();
  $('stCursor').textContent = p && S.active ? t('ui.cursor', { l: p.lineNumber, c: p.column }) : '';
}

// ---- project and files -----------------------------------------------------
async function pickProject() {
  const f = await api.openFolder();
  if (f) await openProject(f);
}

async function openProject(folder, quiet) {
  // the loading bar in the status line: 3 steps (the overview then shows its own bar for its cards and pictures)
  const job = Busy.start(t('busy.openBrain'), 3);
  try {
    S.project = folder; if (typeof WS !== 'undefined') WS.lock(); document.getElementById('gdWin')?.remove(); document.getElementById('shutSay')?.remove();
    await api.setSettings({ lastProject: folder });
    document.title = folder.split(/[\\/]/).pop() + ' - RW-mod studio';   // narrow windows hide the name in the top bar
    await Safety.opened(folder, quiet);
    if (S.ready) {
      try { const info = await api.brain('openProject', { folder }); S.projectInfo = info; $('projectName').textContent = info?.name || folder; }
      catch (e) { $('projectName').textContent = folder; }
    }
    Busy.step(job, t('busy.openFiles'), 1);
    await refreshTree();
    Busy.step(job, t('busy.ov'), 2);
    if (typeof WS !== "undefined" && !quiet) await WS.projectOpened(folder);
  } finally { Busy.end(job); }
}

async function refreshTree() {
  const tree = $('tree');
  tree.innerHTML = '';
  $('noProject').classList.toggle('hidden', !!S.project);
  if (!S.project) return;
  const nodes = await api.tree(S.project);
  const bad = new Map();
  if (S.modDiags) for (const f of S.modDiags.files) { const e = f.diags.filter(d => d.sev === 'error').length; if (e) bad.set(f.path.toLowerCase(), e); }
  tree.appendChild(renderNodes(nodes, 0, bad));
}

function renderNodes(nodes, depth, bad) {
  const box = document.createElement('div');
  for (const n of nodes) {
    const row = document.createElement('div');
    row.className = 'node';
    row.dataset.path = n.path;
    const errs = bad.get(n.path.toLowerCase());
    row.innerHTML = `<span class="ico">${n.dir ? '▸' : fileIcon(n.name)}</span>${esc(n.name)}${errs ? `<span class="bad">● ${errs}</span>` : ''}`;
    box.appendChild(row);
    if (n.dir) {
      const kids = renderNodes(n.children || [], depth + 1, bad);
      kids.className = 'kids';
      const open = depth < 1 || ['Defs', 'About', 'Patches'].includes(n.name);
      kids.style.display = open ? '' : 'none';
      row.querySelector('.ico').textContent = open ? '▾' : '▸';
      row.onclick = () => { const o = kids.style.display === 'none'; kids.style.display = o ? '' : 'none'; row.querySelector('.ico').textContent = o ? '▾' : '▸'; };
      box.appendChild(kids);
    } else row.onclick = () => openFile(n.path);
  }
  return box;
}
function fileIcon(name) { return /\.xml$/i.test(name) ? '‹›' : /\.(png|jpe?g)$/i.test(name) ? '▣' : '·'; }

function isImage(p) { return /\.(png|jpe?g|gif|bmp)$/i.test(p); }

async function openFile(path, opts) {
  opts = opts || {};
  // C# has its own tab; "stay" = only make the tab, whoever asked shows it
  if (!opts.stay && opts.content === undefined && /\.cs$/i.test(path) && typeof CODE !== 'undefined') return CODE.openOwn(path, opts.line);
  if (!opts.stay && typeof WS !== "undefined" && WS.current !== "script") WS.show("script");
  let tab = S.tabs.find(x => x.path === path);
  if (!tab) {
    tab = { path, title: opts.title || path.split(/[\\/]/).pop(), readOnly: !!opts.readOnly, dirty: false, image: isImage(path), mod: opts.mod };
    if (!tab.image) {
      const text = opts.content !== undefined ? opts.content : await api.read(path);
      const uri = monaco.Uri.from({ scheme: opts.content !== undefined ? 'rmsdef' : 'file', path: '/' + path.replace(/\\/g, '/') });
      tab.model = monaco.editor.getModel(uri) || monaco.editor.createModel(text, langOf(path), uri);
      tab.model.onDidChangeContent((e) => {
        if (!tab.readOnly && !tab.dirty) { tab.dirty = true; renderTabs(); }
        if (!tab.readOnly && langOf(tab.path) === 'xml') autoCloseTag(tab, e);
        scheduleCheck(tab);
        if (typeof FormView !== 'undefined' && S.active === tab) FormView.schedule();
      });
    }
    S.tabs.push(tab);
  }
  await activate(tab);
  if (opts.line && S.editor) { S.editor.revealLineInCenter(opts.line); S.editor.setPosition({ lineNumber: opts.line, column: 1 }); S.editor.focus(); }
  return tab;
}
function langOf(p) { return /\.xml$/i.test(p) || p.startsWith('def:') ? 'xml' : /\.(cs)$/i.test(p) ? 'csharp' : /\.json$/i.test(p) ? 'json' : 'plaintext'; }

async function activate(tab) {
  if (S.active && S.active.model && S.editor) S.active.view = S.editor.saveViewState();
  S.active = tab;
  $('welcome').classList.toggle('hidden', !!tab);
  $('imageView').classList.toggle('hidden', !tab || !tab.image);
  if (tab && tab.image) {
    const b64 = await api.readBase64(tab.path);
    const img = $('imageImg');
    img.onload = () => { $('imageInfo').textContent = t('ui.image', { w: img.naturalWidth, h: img.naturalHeight }); };
    img.src = 'data:image/png;base64,' + b64;
  } else if (tab && S.editor) {
    S.editor.setModel(tab.model);
    S.editor.updateOptions({ readOnly: tab.readOnly });
    if (tab.view) S.editor.restoreViewState(tab.view);
    if (!S.diags.has(tab.path)) scheduleCheck(tab, 0); else applyDiags(tab);
  } else if (S.editor) S.editor.setModel(null);
  renderTabs();
  if (typeof FormView !== 'undefined') FormView.schedule(0);
  if (typeof PatchTestUI !== 'undefined') PatchTestUI.update();
  document.querySelectorAll('.tree .node').forEach(n => n.classList.toggle('active', tab && n.dataset.path === tab.path));
  updateCursor();
  updatePip();
}

function renderTabs() {
  const bar = $('tabbar');
  bar.innerHTML = '';
  for (const tab of S.tabs) {
    const el = document.createElement('div');
    el.className = 'etab' + (tab === S.active ? ' active' : '') + (tab.dirty ? ' dirty' : '') + (tab.readOnly ? ' ro' : '');
    el.title = tab.readOnly ? t('ui.readOnly', { mod: tab.mod || '' }) : tab.path;
    el.innerHTML = `<span class="name">${esc(tab.title)}</span><span class="x">×</span>`;
    el.onclick = (e) => { if (e.target.classList.contains('x')) closeTab(tab); else activate(tab); };
    bar.appendChild(el);
  }
}

function closeTab(tab) {
  if (tab.dirty && !confirm(t('ui.unsaved', { name: tab.title }))) return;
  const i = S.tabs.indexOf(tab);
  S.tabs.splice(i, 1);
  if (tab.model) tab.model.dispose();
  S.diags.delete(tab.path);
  if (S.active === tab) activate(S.tabs[Math.max(0, i - 1)] || null); else renderTabs();
}

async function saveTab(tab) {
  if (!tab || tab.readOnly || !tab.model || !tab.dirty) return;
  const text = tab.model.getValue();
  await api.write(tab.path, text);
  tab.dirty = tab.model.getValue() !== text;   // typed more while it was being saved
  renderTabs();
  $('stLibrary').textContent = t('ui.saved', { name: tab.title });
  if (typeof CODE !== 'undefined') CODE.saved(tab);
}

// Typing ">" after <tag ...> adds </tag> after the cursor.
function autoCloseTag(tab, e) {
  if (!S.editor || S.editor.getModel() !== tab.model || e.isUndoing || e.isRedoing) return;
  const ch = e.changes[0];
  if (!ch || ch.text !== '>' || e.changes.length !== 1) return;
  const pos = tab.model.getPositionAt(ch.rangeOffset + 1);
  const before = tab.model.getValueInRange({ startLineNumber: Math.max(1, pos.lineNumber - 3), startColumn: 1, endLineNumber: pos.lineNumber, endColumn: pos.column });
  const m = before.match(/<([A-Za-z_][\w.:-]*)(\s[^<>]*)?>$/);
  if (!m || before.endsWith('/>')) return;
  const after = tab.model.getValueInRange({ startLineNumber: pos.lineNumber, startColumn: pos.column, endLineNumber: pos.lineNumber, endColumn: pos.column + m[1].length + 3 });
  if (after.startsWith('</' + m[1])) return;
  setTimeout(() => {
    S.editor.executeEdits('autoclose', [{ range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: '</' + m[1] + '>' }]);
    S.editor.setPosition(pos);
  }, 0);
}

// ---- checking -------------------------------------------------------------
function scheduleCheck(tab, delay) {
  if (!tab || !tab.model) return;
  clearTimeout(tab.timer);
  tab.timer = setTimeout(() => runCheck(tab), delay === undefined ? 350 : delay);
}

async function runCheck(tab) {
  if (S.ready && tab.model && !tab.readOnly && langOf(tab.path) === 'csharp' && typeof CODE !== 'undefined') return CODE.check(tab);
  if (!S.ready || !tab.model || langOf(tab.path) !== 'xml') { if (tab === S.active) updatePip(); return; }
  const version = tab.model.getVersionId();
  const text = tab.model.getValue();
  try {
    const [diags, tips] = await Promise.all([
      api.brain('check', { path: tab.readOnly ? null : tab.path, text }),
      api.brain('tips', { path: tab.path, text }),
    ]);
    if (tab.model.isDisposed() || tab.model.getVersionId() !== version) return;
    S.diags.set(tab.path, diags);
    tab.tips = tips;
    applyDiags(tab);
  } catch (e) { console.warn(e); }
}

function applyDiags(tab) {
  if (!tab.model || tab.model.isDisposed()) return;
  const diags = (S.diags.get(tab.path) || []).filter(d => S.showSpelling || d.code !== 'I_SPELLING');
  const sev = { error: monaco.MarkerSeverity.Error, warning: monaco.MarkerSeverity.Warning, info: monaco.MarkerSeverity.Info };
  monaco.editor.setModelMarkers(tab.model, 'rms', diags.map(d => ({
    severity: sev[d.sev] || monaco.MarkerSeverity.Hint, message: diagText(d), code: d.code,
    startLineNumber: d.line, startColumn: d.col, endLineNumber: d.endLine, endColumn: Math.max(d.endCol, d.col + 1),
  })));
  if (tab === S.active) { renderProblems(); updatePip(); }
}

function renderProblems() {
  const box = $('problems');
  box.innerHTML = '';
  let rows = [];
  if (S.active && S.diags.has(S.active.path)) rows = S.diags.get(S.active.path).map(d => ({ d, path: S.active.path }));
  if (S.modDiags) for (const f of S.modDiags.files) if (!S.active || f.path.toLowerCase() !== S.active.path.toLowerCase()) rows.push(...f.diags.map(d => ({ d, path: f.path })));
  rows = rows.filter(r => S.showSpelling || r.d.code !== 'I_SPELLING');
  const order = { error: 0, warning: 1, info: 2 };
  rows.sort((a, b) => (a.path === S.active?.path ? 0 : 1) - (b.path === S.active?.path ? 0 : 1) || order[a.d.sev] - order[b.d.sev] || a.d.line - b.d.line);
  const e = rows.filter(r => r.d.sev === 'error').length, w = rows.filter(r => r.d.sev === 'warning').length, i = rows.length - e - w;
  $('probCount').textContent = t('ui.problemsCount', { e, w, i });
  for (const r of rows.slice(0, 800)) {
    const row = document.createElement('div');
    row.className = 'row';
    const icon = r.d.sev === 'error' ? '✖' : r.d.sev === 'warning' ? '▲' : 'i';
    row.innerHTML = `<span class="sev ${r.d.sev}">${icon}</span><span>${esc(diagText(r.d))}</span><span class="spacer"></span><span class="where">${esc(r.path.split(/[\\/]/).pop())}:${r.d.line}</span>`;
    row.onclick = () => openFile(r.path, { line: r.d.line });
    box.appendChild(row);
  }
}

async function checkMod() {
  if (!S.ready || !S.project) return;
  for (const tab of S.tabs) if (tab.dirty) await saveTab(tab);
  const r = await Busy.around(t('busy.check'), () => api.brain('checkProject'));
  if (!r) return;
  S.modDiags = r;
  $('stLibrary').textContent = t('ui.modChecked', { e: r.errors, w: r.warnings, f: r.files.length });
  renderProblems();
  refreshTree();
}

// ---- editor helpers (autocomplete, hover, fixes, go to definition) ----------
function registerProviders() {
  const kinds = monaco.languages.CompletionItemKind;
  const kindOf = { tag: kinds.Struct, field: kinds.Field, class: kinds.Class, def: kinds.Reference, value: kinds.Value, enum: kinds.EnumMember, file: kinds.File, property: kinds.Property, module: kinds.Module };
  monaco.languages.registerCompletionItemProvider('xml', {
    triggerCharacters: ['<', '"', ' ', '/', '>'],
    provideCompletionItems: async (model, position) => {
      if (!S.ready) return { suggestions: [] };
      const offset = model.getOffsetAt(position);
      let items = [];
      try { items = await api.brain('complete', { text: model.getValue(), offset, lang: S.lang }); } catch (e) { return { suggestions: [] }; }
      const suggestions = items.map(it => {
        const s = model.getPositionAt(it.s >= 0 ? it.s : offset), e = model.getPositionAt(it.e >= 0 ? it.e : offset);
        return {
          label: { label: it.label, description: it.detail },
          kind: kindOf[it.kind] ?? kinds.Text,
          insertText: it.insert || it.label,
          insertTextRules: it.snippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
          range: new monaco.Range(s.lineNumber, s.column, e.lineNumber, e.column),
          sortText: it.sort || it.label, filterText: it.label,
          documentation: it.doc ? { value: it.doc } : undefined,
        };
      });
      return { suggestions, incomplete: false };
    },
  });
  monaco.languages.registerHoverProvider('xml', {
    provideHover: async (model, position) => {
      if (!S.ready) return null;
      try {
        const r = await api.brain('hover', { text: model.getValue(), offset: model.getOffsetAt(position), lang: S.lang });
        if (!r || !r.md) return null;
        const a = model.getPositionAt(r.s), b = model.getPositionAt(r.e);
        return { range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), contents: [{ value: r.md }] };
      } catch (e) { return null; }
    },
  });
  monaco.languages.registerCodeActionProvider('xml', {
    provideCodeActions: (model, range, context) => {
      const tab = S.tabs.find(x => x.model === model);
      if (!tab || tab.readOnly) return { actions: [], dispose() { } };
      const actions = [];
      for (const d of S.diags.get(tab.path) || []) {
        if (!d.fixes || !d.fixes.length) continue;
        const a = model.getPositionAt(d.s), b = model.getPositionAt(d.e);
        if (!new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column).intersectRanges(range)) continue;
        for (const f of d.fixes) {
          if (f.label.startsWith('+dict:')) {
            actions.push({ title: (S.lang === 'es' ? 'Añadir al diccionario: ' : 'Add to dictionary: ') + f.label.slice(6), kind: 'quickfix', command: { id: 'rms.addWord', title: 'add', arguments: [f.label.slice(6)] } });
            continue;
          }
          const edits = [edit(model, f.s, f.e, f.text)];
          if (f.s2 >= 0) edits.push(edit(model, f.s2, f.e2, f.text));
          actions.push({ title: '→ ' + f.label, kind: 'quickfix', diagnostics: [], edit: { edits }, isPreferred: actions.length === 0 });
        }
      }
      return { actions, dispose() { } };
    },
  });
  if (typeof CODE !== 'undefined') CODE.register();
  monaco.editor.registerCommand('rms.addWord', async (accessor, word) => {
    const words = Array.from(new Set([...(S.settings.userWords || []), word]));
    S.settings = await api.setSettings({ userWords: words });
    await api.brain('addWord', { word });
    if (S.active) scheduleCheck(S.active, 0);
  });
}
function edit(model, s, e, text) {
  const a = model.getPositionAt(s), b = model.getPositionAt(e);
  return { resource: model.uri, textEdit: { range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), text }, versionId: model.getVersionId() };
}

async function goToDefinition() {
  const tab = S.active;
  if (!tab || !tab.model || !S.ready) return;
  const r = await api.brain('definition', { text: tab.model.getValue(), offset: tab.model.getOffsetAt(S.editor.getPosition()) });
  if (!r) return;
  if (!r.readOnly) return openFile(r.file, { line: r.line });
  const content = await api.read(r.file);
  return openFile(r.file, { line: r.line, readOnly: true, mod: r.mod, title: r.file.split(/[\\/]/).pop() + ' · ' + r.mod, content });
}

// ---- Library pane ----------------------------------------------------------
function fillLibTypes() {
  const sel = $('libType');
  sel.innerHTML = `<option value="">${esc(t('ui.allTypes'))}</option>` + S.libTypes.map(x => `<option value="${esc(x.name)}">${esc(x.name)} (${x.count})</option>`).join('');
}

async function searchLibrary() {
  if (!S.ready) return;
  const box = $('libResults');
  const res = await api.brain('searchDefs', { query: $('libSearch').value, type: $('libType').value, limit: 300 });
  box.innerHTML = res.length ? '' : `<div class="hint">${esc(t('ui.noResults'))}</div>`;
  for (const r of res) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<div><b>${esc(r.defName)}</b> <span class="sub">${esc(r.type)}</span></div><div class="sub">${esc(r.label || '')} · ${esc(r.mod)}</div>`;
    row.onclick = () => openDefSource(r);
    box.appendChild(row);
  }
}

async function openDefSource(r) {
  const src = await api.brain('defSource', { file: r.file, line: r.line });
  if (src == null) return;
  const key = 'def:' + r.type + ':' + r.defName + ':' + r.mod;
  const tab = await openFile(key, { content: src, readOnly: true, mod: r.mod, title: r.defName + ' · ' + r.mod });
  tab.defSource = src;
  updatePip();
}

// Insert a def from the Library into the file that was open before.
async function insertDefInto(src) {
  const target = [...S.tabs].reverse().find(x => !x.readOnly && x.model && langOf(x.path) === 'xml');
  if (!target) return;
  await activate(target);
  const model = target.model;
  const text = model.getValue();
  let at = text.lastIndexOf('</Defs>');
  if (at < 0) at = text.length;
  const pos = model.getPositionAt(at);
  S.editor.executeEdits('insertDef', [{ range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column), text: '\n  ' + src.replace(/\n/g, '\n') + '\n\n' }]);
  S.editor.revealPositionInCenter(pos);
}

// ---- Pip ----------------------------------------------------------------
function updatePip() {
  const light = $('pipLight'), text = $('pipLightText');
  const tab = S.active;
  let cls = 'gray', msg = t('pip.waiting');
  if (!S.ready) msg = t('pip.building');
  else if (tab && tab.model && langOf(tab.path) !== 'xml') msg = t('pip.notXml');
  else if (tab && S.diags.has(tab.path)) {
    const d = S.diags.get(tab.path);
    const e = d.filter(x => x.sev === 'error').length, w = d.filter(x => x.sev === 'warning').length;
    if (e) { cls = 'red'; msg = t('pip.red', { e }); } else if (w) { cls = 'yellow'; msg = t('pip.yellow', { w }); } else { cls = 'green'; msg = t('pip.green'); }
  }
  light.className = 'light ' + cls;
  text.textContent = msg;
  // the def from the Library gets an insert button
  const tipsBox = $('pipTips');
  tipsBox.innerHTML = '';
  if (tab && tab.defSource) {
    tipsBox.innerHTML = `<button id="btnInsertDef">${esc(t('ui.insertDef'))}</button> <button id="btnCopyDef">${esc(t('ui.copyDef'))}</button>`;
    $('btnInsertDef').onclick = () => insertDefInto(tab.defSource);
    $('btnCopyDef').onclick = () => navigator.clipboard.writeText(tab.defSource);
  } else if (tab && tab.tips && tab.tips.length) {
    tipsBox.innerHTML = `<h4>${esc(t('pip.tips'))}</h4><ul>` + tab.tips.slice(0, 12).map(x => `<li data-line="${x.line}">${esc(t(x.code, x.args))}</li>`).join('') + '</ul>';
    tipsBox.querySelectorAll('li').forEach(li => li.onclick = () => openFile(tab.path, { line: +li.dataset.line }));
  }
  updatePipNow();
}

function updatePipNow() {
  const box = $('pipNow');
  box.innerHTML = '';
  const tab = S.active;
  if (!tab || !tab.model || !S.editor || S.editor.getModel() !== tab.model) return;
  const offset = tab.model.getOffsetAt(S.editor.getPosition());
  const here = (S.diags.get(tab.path) || []).filter(d => offset >= d.s && offset <= d.e && (S.showSpelling || d.code !== 'I_SPELLING'));
  if (!here.length) return;
  const d = here.sort((a, b) => (a.sev === 'error' ? 0 : 1) - (b.sev === 'error' ? 0 : 1))[0];
  let html = `<h4>${esc(t('pip.atCursor'))}</h4><div>${esc(diagText(d))}</div>`;
  const helpKey = 'help.' + d.code;
  if (window.I18N_EN[helpKey]) html += `<h4 style="margin-top:8px">${esc(t('pip.howFix'))}</h4><div>${esc(t(helpKey))}</div>`;
  const fixes = (d.fixes || []).filter(f => !f.label.startsWith('+dict:'));
  if (fixes.length) html += `<div class="small" style="margin-top:6px">${esc(t('pip.fixes'))}${fixes.map(f => '<code>' + esc(f.label) + '</code>').join(' ')}</div>`;
  box.innerHTML = html;
}

function searchQa() {
  const q = $('qaSearch').value.toLowerCase().trim();
  const box = $('qaResults');
  box.innerHTML = '';
  if (q.length < 2) return;
  const words = q.split(/[^a-záéíóúñü0-9]+/).filter(w => w.length > 1);
  const scored = window.QA.map(item => {
    const L = item[S.lang] || item.en;
    const hay = (L.q + ' ' + item.kw + ' ' + (item.en.q) + ' ' + L.a).toLowerCase();
    let score = 0;
    for (const w of words) { if ((item.kw + ' ' + L.q.toLowerCase()).includes(w)) score += 3; else if (hay.includes(w)) score += 1; }
    return { item, L, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 6);
  // guides of the library that fit the question (Guides tab)
  const guides = typeof Guides !== 'undefined' ? Guides.find(q).slice(0, 4) : [];
  if (!scored.length && !guides.length) { box.innerHTML = `<div class="hint">${esc(t('pip.noAnswer'))}</div>`; return; }
  if (guides.length) {
    box.appendChild(el('div', 'small dim', t('gd.pipFound')));
    for (const g of guides) { const row = el('div', 'row gdpip'); row.innerHTML = `<b>${esc((g.icon || '📖') + ' ' + Guides.tx(g.t))}</b>`; row.onclick = () => Guides.open(g.id); box.appendChild(row); }
  }
  for (const s of scored) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<b>${esc(s.L.q)}</b>`;
    row.onclick = () => {
      const open = row.querySelector('.qa');
      if (open) { open.remove(); return; }
      const div = document.createElement('div');
      div.className = 'qa';
      div.innerHTML = s.L.a + `<div class="small" style="margin-top:4px">${esc(t('pip.guide', { id: s.item.guide }))}</div>`;   // answers are our own trusted text
      row.appendChild(div);
    };
    box.appendChild(row);
  }
}

// ---- a small door for tests (used only by tests/ui scripts) -----------------
window.studio = {
  S, t, langOf, openProject, openFile, activate, checkMod, switchVersion, showMerged, searchLibrary, openDefSource, insertDefInto, searchQa,
  complete: (offset) => api.brain('complete', { text: S.active.model.getValue(), offset, lang: S.lang }),
  setText: (text) => S.active.model.setValue(text),
  type: (text) => { const p = S.editor.getPosition(); S.editor.executeEdits('test', [{ range: new monaco.Range(p.lineNumber, p.column, p.lineNumber, p.column), text, forceMoveMarkers: true }]); },
  cursor: (line, col) => { S.editor.setPosition({ lineNumber: line, column: col }); S.editor.focus(); },
  markers: () => monaco.editor.getModelMarkers({ resource: S.active.model.uri }),
  waitChecked: () => new Promise(r => setTimeout(r, 900)),
  trigger: (id) => S.editor.trigger('test', id, {}),
};

init();
