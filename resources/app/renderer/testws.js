// TEST workspace: check the whole mod, export it, start RimWorld in a test save folder
// and read the game's log back, each problem pointing at the file and line of the project.
'use strict';
const TestWS = {
  filter: 'errors',     // which log entries to show: mine | errors | all
  run: null,            // the running test: { started, gameCopy, timer }
  lastRun: null,        // the last test (for reading its log after the game closed)
  saveDir: null,
  wired: false,

  // Called each time the tab is shown.
  async onShow() {
    if (!TestWS.wired) TestWS.wire();
    if (!TestWS.saveDir) TestWS.saveDir = S.settings.testSaveDir || await api.testSaveDir();
    $('tSaveDir').textContent = TestWS.saveDir;
    TestWS.showMods();
    if (!TestWS.run) TestWS.readLog();
  },

  wire() {
    TestWS.wired = true;
    $('tCheck').onclick = () => TestWS.check();
    $('tExportFolder').onclick = () => TestWS.exportTo('folder');
    $('tExportZip').onclick = () => TestWS.exportTo('zip');
    $('tStart').onclick = () => TestWS.start();
    $('tStop').onclick = () => api.gameStop();
    LIVE.init();
    $('tReadLog').onclick = () => TestWS.readLog();
    $('tModsMine').onchange = $('tModsFull').onchange = () => TestWS.showMods();
    $('tSaveChange').onclick = async () => {
      const d = await api.openFolder();
      if (!d) return;
      TestWS.saveDir = d; $('tSaveDir').textContent = d;
      S.settings = await api.setSettings({ testSaveDir: d });
    };
    $('tSaveOpen').onclick = () => api.openPath(TestWS.saveDir);
    document.querySelectorAll('.tf').forEach(b => b.onclick = () => {
      TestWS.filter = b.dataset.f;
      document.querySelectorAll('.tf').forEach(x => x.classList.toggle('active', x === b));
      TestWS.readLog();
    });
    api.onGameEvent(m => TestWS.onGameEvent(m));
  },

  needProject(out) {
    if (S.project && S.ready) return true;
    $(out).innerHTML = `<span class="bad">${esc(S.project ? t('pip.building') : t('test.noProject'))}</span>`;
    return false;
  },
  async saveAll() { for (const tab of S.tabs) if (tab.dirty) await saveTab(tab); },

  // ---- 1. check the whole mod: the checker's problems + Pip's tips -------------
  async check() {
    if (!TestWS.needProject('tCheckOut')) return null;
    await TestWS.saveAll();
    const r = await api.brain('checkProject');
    S.modDiags = r; renderProblems();
    const items = [];
    for (const f of r.files) for (const d of f.diags) if (d.sev !== 'info') items.push({ file: f.path, line: d.line, sev: d.sev, text: diagText(d) });
    // Pip's tips of every Defs file
    let tips = 0;
    for (const f of r.files) {
      if (!/[\\/]Defs[\\/]/i.test(f.path)) continue;
      let list = [];
      try { list = await api.brain('tips', { text: await api.read(f.path) }); } catch (e) { }
      for (const tp of list) { tips++; items.push({ file: f.path, line: tp.line, sev: 'tip', text: t(tp.code, tp.args) }); }
    }
    const head = r.errors + r.warnings + tips === 0
      ? `<span class="good">${esc(t('test.checkClean'))}</span>`
      : `<span class="${r.errors ? 'bad' : ''}">${esc(t('test.checkResult', { errors: r.errors, warnings: r.warnings, tips }))}</span>`;
    const order = { error: 0, warning: 1, tip: 2 };
    items.sort((a, b) => order[a.sev] - order[b.sev]);
    $('tCheckOut').innerHTML = head + items.slice(0, 40).map((it, i) =>
      `\n<a data-i="${i}">${esc(TestWS.rel(it.file))}:${it.line}</a> <span class="${it.sev === 'error' ? 'bad' : ''}">${esc(it.text)}</span>`).join('');
    $('tCheckOut').querySelectorAll('a').forEach(a => a.onclick = () => { const it = items[+a.dataset.i]; openFile(it.file, { line: it.line }); });
    return { errors: r.errors, warnings: r.warnings, tips, items };
  },
  rel(p) { return S.project && p.toLowerCase().startsWith(S.project.toLowerCase()) ? p.slice(S.project.length + 1) : p; },

  // ---- 2. export ---------------------------------------------------------------------
  async exportTo(kind, dest) {
    if (!TestWS.needProject('tExportOut')) return null;
    await TestWS.saveAll();
    const name = S.project.split(/[\\/]/).pop();
    if (!dest) {
      dest = kind === 'zip'
        ? await api.saveFileDialog({ defaultPath: name + '.zip', filters: [{ name: 'Zip', extensions: ['zip'] }] })
        : await api.openFolder();
    }
    if (!dest) return null;
    let r;
    await StudioEventsUI.build();     // the mod's Studio Events DLLs, when its XML uses them
    try { r = await api.brain('export', kind === 'zip' ? { project: S.project, zip: dest } : { project: S.project, folder: dest }); }
    catch (e) {
      const m = String(e.message || e);
      const txt = m.includes('otherMod') ? t('test.exportOther', { dest: m.split('otherMod:').pop() }) : m.includes('insideProject') ? t('test.exportInside') : m.includes('noAbout') ? t('ui.copyNoAbout') : m;
      $('tExportOut').innerHTML = `<span class="bad">${esc(txt)}</span>`;
      return { error: m };
    }
    const where = r.zip || r.folder;
    let html = `<span class="good">${esc(t('test.exported', { files: r.files, size: TestWS.size(r.bytes) }))}</span>\n${esc(t('test.exportedWhere', { where }))} <a id="tShowExport">${esc(t('test.open'))}</a>`;
    if (r.leftCount) html += '\n' + esc(t('test.leftOut', { n: r.leftCount, list: r.left.slice(0, 8).join(', ') + (r.leftCount > 8 ? '…' : '') }));
    $('tExportOut').innerHTML = html;
    $('tShowExport').onclick = () => api.showItem(where);
    return r;
  },
  size(b) { return b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(1) + ' MB'; },

  // ---- 3. test run ------------------------------------------------------------------
  async showMods() {
    if (!S.project || !S.ready) { $('tModList').textContent = ''; return; }
    let r = null;
    try { r = await api.brain('testMods', { full: $('tModsFull').checked }); } catch (e) { }
    if (!r) return;
    const list = r.mods.length > 14 ? r.mods.slice(0, 6).map(m => m.name).join(', ') + ` … ${r.mods.slice(-3).map(m => m.name).join(', ')}` : r.mods.map(m => m.name).join(', ');
    $('tModList').innerHTML = esc(t('test.modCount', { n: r.mods.length })) + ' ' + esc(list) +
      (r.missing.length ? `<div class="miss">${esc(t('test.missing', { list: r.missing.join(', ') }))}</div>` : '');
  },

  // opts.request: the test helper's request (gametest.js): a quick map with the thing in front of the camera
  async start(opts) {
    const out = $('tRunOut'), request = opts && typeof opts.request === 'string' ? opts.request : null;
    if (!TestWS.needProject('tRunOut')) return null;
    if (TestWS.run) return null;
    if (await api.gameRunning()) { out.innerHTML = `<span class="bad">${esc(t('test.alreadyOpen'))}</span>`; return { error: 'running' }; }
    await TestWS.saveAll();
    out.textContent = t('test.copying');
    // the loading bar: 3 steps until the game is open, then a sliding bar while it runs (ends when the game closes)
    const job = Busy.start(t('busy.testEvents'), 3);
    let ok = false;
    try {
    await StudioEventsUI.build();
    Busy.step(job, t('busy.testCopy'), 1);
    const copy = await api.copyToGame(S.project, S.summary.game);
    if (copy.error) { out.innerHTML = `<span class="bad">${esc(copy.error === 'otherMod' ? t('ui.copyOther', { dest: copy.dest }) : t('ui.copyNoAbout'))}</span>`; return copy; }
    out.textContent = t('test.preparing');
    Busy.step(job, t('busy.testPrepare'), 2);
    const prep = await api.brain('prepareTest', { saveFolder: TestWS.saveDir, full: $('tModsFull').checked, quick: !!request || $('tQuick').checked, dev: !!request || $('tDev').checked, helper: true, also: opts?.also, without: !!opts?.without });
    {
      // the helper: photographs and trials when there is a request, and the changes sent while the game is open
      const h = await api.helperPut(prep.helperDir, S.summary.game);
      if (h.error) { out.innerHTML = `<span class="bad">${esc(t('ui.copyOther', { dest: h.dest }))}</span>`; return h; }
      if (request) await api.write(`${TestWS.saveDir}\\StudioTest\\request.txt`, request);
    }
    const g = await api.gameStart(prep.exe, prep.args, prep.cwd);
    if (g.error) { out.innerHTML = `<span class="bad">${esc(g.error === 'noExe' ? t('test.noExe', { exe: g.exe }) : t('test.alreadyOpen'))}</span>`; return g; }
    TestWS.run = TestWS.lastRun = { started: g.started, gameCopy: copy.dest, log: prep.log, pid: g.pid };
    ok = true;
    Busy.end(job);
    TestWS.run.busy = Busy.start(t('busy.testRunning'));
    out.innerHTML = esc(t('test.started', { time: new Date(g.started).toLocaleTimeString() })) +
      (prep.missing.length ? `\n<span class="bad">${esc(t('test.missing', { list: prep.missing.join(', ') }))}</span>` : '') +
      // checking as 1.6 with the 1.7 game installed: the run itself is a 1.7 run
      (S.summary.refInfo ? `\n${esc(t('test.runVersion', { v: S.summary.gameShort, as: S.summary.version }))}` : '');
    $('tStart').disabled = true; $('tStop').disabled = false; LIVE.on(true);
    $('tLogSum').textContent = t('test.waiting'); $('tLog').innerHTML = '';
    // While the game runs the log is read again every few seconds.
    TestWS.run.timer = setInterval(() => TestWS.readLog(), 3000);
    return { prep, game: g, copy };
    } finally { if (!ok) Busy.end(job); }
  },

  async onGameEvent(m) {
    if (m.event !== 'exit' && m.event !== 'error') return;
    if (TestWS.run) { clearInterval(TestWS.run.timer); Busy.end(TestWS.run.busy); }
    TestWS.run = null;
    $('tStart').disabled = false; $('tStop').disabled = true; LIVE.on(false);
    const r = await TestWS.readLog();
    const sum = r && r.exists ? t('test.logMine', r) : '';
    GameTest.onExit();
    $('tRunOut').innerHTML = m.event === 'error' ? `<span class="bad">${esc(m.message)}</span>` : esc(t('test.closed', { sum }));
  },

  // ---- the log -----------------------------------------------------------------------
  async readLog() {
    if (!S.ready) return null;
    const run = TestWS.run || TestWS.lastRun;
    let r;
    try { r = await api.brain('readLog', { since: run ? run.started : 0, gameCopy: run ? run.gameCopy : null, filter: TestWS.filter, log: run ? run.log : null }); }
    catch (e) { $('tLogSum').textContent = String(e.message || e); return null; }
    TestWS.lastLog = r;
    if (!r.exists) { $('tLogSum').textContent = TestWS.run ? t('test.waiting') : t('test.noLog'); $('tLog').innerHTML = ''; return r; }
    const mine = r.mineErrors + r.mineWarnings === 0 ? `<span class="good">${esc(t('test.logMineClean'))}</span>` : `<span class="bad">${esc(t('test.logMine', r))}</span>`;
    $('tLogSum').innerHTML = esc(t('test.logSum', r)) + ' ' + (S.project ? mine : '');
    TestWS.renderLog(r.entries);
    return r;
  },

  renderLog(entries) {
    const box = $('tLog');
    if (!entries.length) { box.innerHTML = `<div class="tentry dim">${esc(t('test.noEntries'))}</div>`; return; }
    box.innerHTML = entries.map((e, i) => {
      const where = e.file ? ` <a data-i="${i}" class="go">${esc(t('test.openAt', { file: TestWS.rel(e.file), line: e.line || '' }))}</a>` : '';
      return `<div class="tentry" data-i="${i}"><span class="lv ${e.level}">${e.level}</span><span class="tm">${esc((e.time || '').slice(11, 19))}</span>` +
        (e.mine ? `<span class="mine">● ${esc(t('test.yourMod'))}</span>` : '') + (e.count > 1 ? `<span class="cnt">×${e.count}</span>` : '') + where +
        `<div class="msg short">${esc(e.msg)}</div></div>`;
    }).join('');
    // Click: open the file at the line; click elsewhere on the entry: show all of it and the stack.
    box.querySelectorAll('a.go').forEach(a => a.onclick = (ev) => { ev.stopPropagation(); const e = entries[+a.dataset.i]; openFile(e.file, { line: e.line || 1 }); });
    box.querySelectorAll('.tentry[data-i]').forEach(div => div.onclick = () => {
      const e = entries[+div.dataset.i], msg = div.querySelector('.msg');
      msg.classList.toggle('short');
      if (!msg.classList.contains('short') && e.stack && !div.querySelector('pre')) div.insertAdjacentHTML('beforeend', `<pre>${esc(e.stack)}</pre>`);
      else if (msg.classList.contains('short')) div.querySelector('pre')?.remove();
    });
  },
};
