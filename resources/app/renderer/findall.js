// SEARCH IN ALL FILES (Script tab, left side; Ctrl+Shift+F): finds a text in every text file of the mod, opens the line,
// and replaces it everywhere. A replace saves the open files first, makes a backup and is one step for Undo.
'use strict';
const FindAll = {
  timer: null, seq: 0, hits: [],

  opts() { return { cs: $('faCase').checked, word: $('faWord').checked, regex: $('faRegex').checked }; },
  // the pane, with the text marked in the editor as the first search
  show(q) {
    if (WS.current !== 'script') WS.show('script');
    document.querySelector('.ltab[data-pane=search]').click();
    const sel = q || (S.editor && S.editor.getModel() ? S.editor.getModel().getValueInRange(S.editor.getSelection()) : '');
    if (sel && !sel.includes('\n')) $('faQuery').value = sel;
    $('faQuery').focus(); $('faQuery').select();
    return FindAll.run();
  },
  soon() { clearTimeout(FindAll.timer); FindAll.timer = setTimeout(FindAll.run, 250); },
  async run() {
    clearTimeout(FindAll.timer);
    const q = $('faQuery').value, seq = ++FindAll.seq, info = $('faInfo'), box = $('faResults');
    if (!S.project || !q) { FindAll.hits = []; box.innerHTML = ''; info.textContent = S.project ? t('fa.help') : t('ov.noProject'); return; }
    // what is typed and not saved is on the screen, not on the disk: save it, or the lines would not match
    if (S.tabs.some(x => x.dirty)) { info.textContent = t('fa.saving'); await saveAllTabs(); }
    const r = await api.search(S.project, q, FindAll.opts());
    if (seq !== FindAll.seq) return;
    if (r.error) { FindAll.hits = []; box.innerHTML = ''; info.textContent = t('fa.bad', { error: r.error }); return; }
    FindAll.hits = r.hits; FindAll.more = !!r.more;
    FindAll.draw();
  },
  draw() {
    const box = $('faResults'), files = new Map();
    for (const h of FindAll.hits) { if (!files.has(h.file)) files.set(h.file, []); files.get(h.file).push(h); }
    $('faInfo').textContent = FindAll.hits.length ? t(FindAll.more ? 'fa.foundMore' : 'fa.found', { n: FindAll.hits.length, f: files.size }) : t('fa.none');
    box.innerHTML = '';
    for (const [file, hits] of files) {
      const head = el('div', 'fafile');
      head.append(el('b', '', file.slice(S.project.length + 1)), el('span', 'small', ' ' + hits.length));
      box.appendChild(head);
      for (const h of hits) {
        const row = el('div', 'row fahit');
        const cut = Math.max(0, h.col - 1 - 24), a = h.text.slice(cut, h.col - 1).replace(/^\s+/, ''), m = h.text.slice(h.col - 1, h.col - 1 + h.len);
        row.append(el('span', 'sub', h.line + ' '), document.createTextNode((cut ? '…' : '') + a), el('mark', '', m), document.createTextNode(h.text.slice(h.col - 1 + h.len, h.col + h.len + 60)));
        row.title = h.text.trim();
        row.onclick = () => FindAll.open(h);
        box.appendChild(row);
      }
    }
  },
  async open(h) {
    await openFile(h.file, { line: h.line });
    if (S.editor && S.editor.getModel()) S.editor.setSelection(new monaco.Range(h.line, h.col, h.line, h.col + h.len));
  },
  async replace() {
    const q = $('faQuery').value, to = $('faTo').value;
    await FindAll.run();
    if (!FindAll.hits.length) return null;
    // the list stops at 2,000 finds: replacing only part of them would leave the mod half changed
    if (FindAll.more) { $('faInfo').textContent = t('fa.tooMany'); return null; }
    const files = [...new Set(FindAll.hits.map(h => h.file))], n = FindAll.hits.length;
    const pick = await FindAll.confirm(q, to, n, files);
    if (!pick) return null;
    await Safety.backup('replace');
    const r = await api.replace(S.project, q, to, FindAll.opts(), pick, t('fa.step', { a: q, b: to }));
    await Safety.refresh(r.files);
    await FindAll.run();
    $('faInfo').textContent = t('fa.replaced', { n: r.count, f: r.files.length });
    return r;
  },
  async confirm(q, to, n, files) {
    const box = el('div');
    box.appendChild(el('div', '', t('fa.sure', { a: q, b: to || '∅', n, f: files.length })));
    const rows = files.map(f => { const l = el('label', 'small faline'), c = el('input'); c.type = 'checkbox'; c.checked = true; l.append(c, ' ' + f.slice(S.project.length + 1)); box.appendChild(l); return [f, c]; });
    box.appendChild(el('div', 'small dim', t('fa.sureHelp')));
    const r = await Builder.modal(t('fa.replace'), box, [[t('fa.replace'), 'ok', 'primary'], [t('bld.cancel'), null]]);
    const pick = rows.filter(([, c]) => c.checked).map(([f]) => f);
    return r === 'ok' && pick.length ? pick : null;
  },
  init() {
    $('faQuery').oninput = FindAll.soon;
    for (const id of ['faCase', 'faWord', 'faRegex']) $(id).onchange = () => FindAll.run();
    $('faQuery').onkeydown = (e) => { if (e.key === 'Enter') FindAll.run(); };
    $('faReplace').onclick = () => FindAll.replace();
  },
};
FindAll.init();
