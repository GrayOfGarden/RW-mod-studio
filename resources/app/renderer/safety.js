// SAFETY: Undo / Redo for every change of the project (panel, pictures, patches, folders, translations...), backups with
// "go back to this one", and the question about unsaved work before closing. The journal and the copies live in the main
// process (app/history.js); this file is their buttons and what has to be drawn again afterwards.
'use strict';
const Safety = {
  st: { undo: null, redo: null },
  busy: false,

  // ---- one step for everything `fn` writes ("Make: iron sword") -------------------------------------
  async step(label, fn) {
    api.historyBegin(label);
    try { return await fn(); } finally { api.historyEnd(); }
  },

  // a project was opened (quiet = the same project told to the brain again)
  async opened(folder, quiet) {
    Safety.st = await api.historyOpen(folder); Safety.draw();
    if (quiet) return;
    // the copy is made in the background: opening a project does not wait for it
    const job = Busy.start(t('sf.making'), 0, true);
    Safety.lastBackup = api.backupMake(folder, 'open')
      .catch(e => { $('stLibrary').textContent = t('sf.backupFailed', { error: e.message }); return { error: e.message }; })
      .finally(() => Busy.end(job));
  },
  // before a big change (another game version, replace in many files...)
  async backup(reason) { return Busy.around(t('sf.making'), () => api.backupMake(S.project, reason)); },

  draw() {
    const u = $('ovUndo'), r = $('ovRedo');
    if (!u) return;
    u.disabled = !Safety.st.undo; r.disabled = !Safety.st.redo;
    u.title = Safety.st.undo ? t('sf.undo', { what: Safety.st.undo }) : t('sf.undoNone');
    r.title = Safety.st.redo ? t('sf.redo', { what: Safety.st.redo }) : t('sf.redoNone');
  },

  async undo() { return Safety.go('undo'); },
  async redo() { return Safety.go('redo'); },
  async go(dir) {
    if (!S.project || Safety.busy) return null;
    Safety.busy = true;
    try {
      let r = await api.historyStep(dir);
      if (r.conflicts) {
        // changed since by another program (a text editor...): going back would take that away too
        const names = r.conflicts.map(f => f.split(/[\\/]/).pop()).join(', ');
        const a = await Builder.modal(t('sf.changedTitle'), el('div', 'small', t('sf.changedText', { names, what: r.label })), [[t('sf.changedGo'), 'go'], [t('bld.cancel'), null, 'primary']]);
        if (a !== 'go') return null;
        r = await api.historyStep(dir, true);
      }
      if (r.none) return null;
      await Safety.refresh(r.files);
      $('stLibrary').textContent = t(dir === 'undo' ? 'sf.undone' : 'sf.redone', { what: r.label });
      return r;
    } catch (e) { $('stLibrary').textContent = t('sf.failed', { error: e.message }); return null; } finally { Safety.busy = false; }
  },

  // Files changed under the window (undo, a backup, replace in all files): open tabs, pictures and the current tab follow.
  async refresh(files) {
    const set = new Set(files.map(f => f.toLowerCase()));
    for (const tab of [...S.tabs]) {
      if (tab.readOnly || !set.has(tab.path.toLowerCase())) continue;
      if (!(await api.exists(tab.path))) { tab.dirty = false; closeTab(tab); continue; }
      if (tab.model) {
        const text = await api.read(tab.path);
        if (tab.model.getValue() !== text) { tab.model.pushStackElement(); tab.model.pushEditOperations([], [{ range: tab.model.getFullModelRange(), text }], () => null); tab.model.pushStackElement(); }
        tab.dirty = false;
      }
    }
    renderTabs();
    if (files.some(f => /\.(png|jpe?g)$/i.test(f))) Overview.thumbs.clear();
    if (typeof NameMaker !== 'undefined') NameMaker.models = {};
    if (files.some(f => /\.xml$/i.test(f)) && typeof StudioEventsUI !== 'undefined') await StudioEventsUI.build().catch(() => { });
    if (typeof StoryEd !== 'undefined' && StoryEd.file && set.has(StoryEd.file.toLowerCase())) {
      if (await api.exists(StoryEd.file)) { if (WS.current === 'stories') await StoryEd.open(StoryEd.file); } else { StoryEd.file = null; StoryEd.story = null; }
    }
    if (S.ready) {
      if (WS.current === 'overview') await Builder.afterChange(Builder.sel);
      else { try { S.projectInfo = await api.brain('openProject', { folder: S.project }); } catch (e) { } Builder.cats.clear(); await refreshTree(); const id = WS.current; WS.current = null; WS.show(id); }
    }
    for (const tab of S.tabs) scheduleCheck(tab, 0);
  },

  // Ctrl+Z / Ctrl+Y outside the tabs that have their own undo. In a box you are typing in, it first undoes the typing.
  OWN: new Set(['script', 'art', 'animation', 'textures', 'stories', 'home']),
  onKey(e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || Safety.OWN.has(WS.current) || document.querySelector('.bmodal')) return;
    const k = e.key.toLowerCase();
    if (k !== 'z' && k !== 'y') return;
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio|range|color|button)$/.test(a.type) && a.value !== Safety.typedFrom) return;
    e.preventDefault();
    if (k === 'y' || e.shiftKey) Safety.redo(); else Safety.undo();
  },

  // ---- backups ----------------------------------------------------------------------------------------
  reason(r) { const k = 'sf.r.' + r, s = t(k); return s === k ? r : s; },
  size(b) { return b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'; },
  async backups() {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    if (Safety.lastBackup) await Safety.lastBackup;
    const box = el('div'); box.id = 'sfBackups';
    box.appendChild(el('div', 'small', t('sf.backupsHelp')));
    const list = el('div', 'sflist'); box.appendChild(list);
    let chosen = null;
    const draw = async () => {
      list.innerHTML = '';
      const all = await api.backupList(S.project);
      if (!all.length) list.appendChild(el('div', 'hint', t('sf.noBackups')));
      for (const b of all) {
        const row = el('div', 'sfrow'); row.dataset.id = b.id;
        const when = new Date(b.date).toLocaleString(S.lang === 'es' ? 'es' : 'en', { dateStyle: 'medium', timeStyle: 'short' });
        row.append(el('b', '', when), el('span', 'small', `${Safety.reason(b.reason)} · ${t('sf.files', { n: b.files })} · ${Safety.size(b.bytes)}`), el('span', 'spacer'));
        const go = el('button', 'mini', t('sf.goBack')); go.onclick = () => { chosen = b; box.closest('.bmbox').querySelector('[data-val=restore]').click(); };
        const see = el('button', 'mini', t('sf.see')); see.onclick = () => api.openPath(b.folder + '\\files');
        row.append(go, see); list.appendChild(row);
      }
    };
    await draw();
    const p = Builder.modal(t('sf.backupsTitle'), box, [[t('sf.now'), 'now'], [t('sf.goBack'), 'restore'], [t('sf.close'), null, 'primary']]);
    const mb = box.closest('.bmbox'); mb.classList.add('bmwide');
    const btns = mb.querySelectorAll('.bmbtns button');
    btns[1].dataset.val = 'restore'; btns[1].style.display = 'none';   // pressed by the "go back" of a row
    const r = await p;
    if (r === 'now') { await saveAllTabs(); await Safety.backup('hand'); return Safety.backups(); }
    if (r === 'restore' && chosen) return Safety.restore(chosen);
    return null;
  },
  async restore(b) {
    if (!(await Safety.askUnsaved('back'))) return null;
    const when = new Date(b.date).toLocaleString(S.lang === 'es' ? 'es' : 'en', { dateStyle: 'medium', timeStyle: 'short' });
    const r = await Busy.around(t('sf.restoring'), () => api.backupRestore(S.project, b.id, t('sf.restoreStep', { when }), 'before'));
    await Safety.refresh(r.files);
    $('stLibrary').textContent = t('sf.restored', { when, n: r.files.length });
    return r;
  },

  // ---- unsaved work -----------------------------------------------------------------------------------
  unsaved() {
    const out = S.tabs.filter(x => x.dirty).map(x => x.title);
    if (typeof Art !== 'undefined' && Art.dirty) out.push(t('sf.drawing', { name: Art.state.doc.name }));
    return out;
  },
  /** true = go on (saved, or the person said not to save); false = stay. */
  async askUnsaved(why) {
    const list = Safety.unsaved();
    if (!list.length) return true;
    if (document.getElementById('sfUnsaved')) return false;       // already asking
    const box = el('div'); box.id = 'sfUnsaved';
    box.appendChild(el('div', '', t('sf.unsavedText')));
    const ul = el('ul'); for (const n of list) ul.appendChild(el('li', '', n)); box.appendChild(ul);
    const r = await Builder.modal(t('sf.unsavedTitle'), box, [[t('sf.saveAll.' + why), 'save', 'primary'], [t('sf.dontSave.' + why), 'no'], [t('bld.cancel'), null]]);
    if (r === 'no') return true;
    if (r !== 'save') return false;
    await saveAllTabs();
    if (typeof Art !== 'undefined' && Art.dirty) await Art.save();
    return !Safety.unsaved().length;                              // a save dialog that was cancelled: stay
  },
  async onClose() {
    await api.closeHeard();
    let go = true;
    try { go = await Safety.askUnsaved('close'); } catch (e) { $('stLibrary').textContent = t('sf.failed', { error: e.message }); go = false; }
    if (go) await api.closeGo();
  },

  init() {
    api.onHistory(st => { Safety.st = st; Safety.draw(); });
    api.onCloseRequest(() => Safety.onClose());
    $('ovUndo').onclick = () => Safety.undo();
    $('ovRedo').onclick = () => Safety.redo();
    $('ovBackups').onclick = () => Safety.backups();
    document.addEventListener('focusin', (e) => { Safety.typedFrom = e.target.value; });
    document.addEventListener('change', (e) => { Safety.typedFrom = e.target.value; });
    window.addEventListener('keydown', Safety.onKey);
  },
};
async function saveAllTabs() { for (const tab of S.tabs) if (tab.dirty) await saveTab(tab); }
Safety.init();
