// "Test this patch" (P4): for a file of Patches/, a button over the editor runs the patch on the game's XML
// (the brain's PatchTest: every def of the game, the DLCs, your active mods and your mod; optionally the other
// mods' patches first, like the game) and shows each operation with its hits (0 hits = the silent failure the
// game only reports at start-up) and every touched def before / after, side by side.
// Inside <xpath>…</xpath> the editor suggests what can come next, read from the real XML.
'use strict';

const PatchTestUI = {
  inited: false,
  isPatch(tab) {
    if (!tab || !tab.model || tab.image) return false;
    if (/[\\/]Patches[\\/].*\.xml$/i.test(tab.path || '')) return true;
    return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<Patch[\s>]/.test(tab.model.getValue().slice(0, 600));
  },
  init() {
    if (PatchTestUI.inited) return;
    PatchTestUI.inited = true;
    const b = el('button', 'mini primary ptbtn', t('pt.test')); b.id = 'ptBtn'; b.title = t('pt.testTip');
    b.onclick = () => PatchTestUI.open();
    $('tabrow').insertBefore(b, $('viewSwitch'));
  },
  // XPath suggestions inside <xpath>...</xpath> (registered once Monaco is there)
  provide() {
    if (PatchTestUI.provided || !window.monaco) return;
    PatchTestUI.provided = true;
    monaco.languages.registerCompletionItemProvider('xml', {
      triggerCharacters: ['/', '"', '['],
      provideCompletionItems: async (model, pos) => {
        const line = model.getLineContent(pos.lineNumber).slice(0, pos.column - 1);
        const m = /<xpath>([^<]*)$/.exec(line);
        if (!m) return { suggestions: [] };
        let r;
        try { r = await api.brain('xpathComplete', { xpath: m[1].trim() }); } catch (e) { return { suggestions: [] }; }
        const word = model.getWordUntilPosition(pos);
        const range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: word.startColumn, endColumn: pos.column };
        const isDef = r.kind === 'defName';
        return { suggestions: (r.items || []).map((x, i) => ({ label: x, kind: isDef ? monaco.languages.CompletionItemKind.Value : monaco.languages.CompletionItemKind.Field, insertText: isDef ? x + '"]' : x, range, sortText: String(i).padStart(4, '0'), detail: isDef ? 'defName' : t('pt.childOf', { n: r.matched ?? '' }) })) };
      },
    });
  },
  update() {
    PatchTestUI.init();
    PatchTestUI.provide();
    $('ptBtn').classList.toggle('hidden', !PatchTestUI.isPatch(S.active));
  },

  async open(text) {
    const tab = S.active;
    text = text ?? tab?.model?.getValue();
    let box = $('ptPanel');
    if (!box) {
      box = el('div', 'ptpanel'); box.id = 'ptPanel';
      document.body.appendChild(box);
    }
    box.innerHTML = '';
    const head = el('div', 'pthead');
    head.appendChild(el('b', '', t('pt.title')));
    const full = el('label', 'small'); const fc = el('input'); fc.type = 'checkbox'; fc.id = 'ptFull'; fc.checked = !!PatchTestUI.full;
    full.append(fc, ' ' + t('pt.full'));
    const run = el('button', 'mini primary', t('pt.run')); run.id = 'ptRun';
    const close = el('button', 'mini', '×'); close.onclick = () => box.remove();
    head.append(full, run, close);
    box.appendChild(head);
    const body = el('div', 'ptbody'); body.id = 'ptBody';
    box.appendChild(body);
    run.onclick = () => { PatchTestUI.full = fc.checked; return PatchTestUI.run(text, fc.checked); };
    return PatchTestUI.run(text, fc.checked);
  },
  async run(text, full) {
    const body = $('ptBody');
    body.innerHTML = `<div class="hint">${esc(t(full ? 'pt.workingFull' : 'pt.working'))}</div>`;
    let r;
    try { r = await api.brain('patchTest', { text, full }); } catch (e) { body.innerHTML = `<div class="bad">${esc(e.message)}</div>`; return null; }
    PatchTestUI.last = r;
    body.innerHTML = '';
    if (r.error) { body.appendChild(el('div', 'bad', r.error === 'notPatch' ? t('pt.notPatch') : r.error)); return r; }
    body.appendChild(el('div', 'small dim', t('pt.summary', { defs: r.defCount, ms: r.ms })));
    const ops = el('div', 'ptops');
    const draw = (list, depth) => {
      for (const o of list || []) {
        const row = el('div', 'ptop ' + (o.ok ? 'ok' : 'fail'));
        row.style.paddingLeft = (6 + depth * 16) + 'px';
        row.dataset.ok = o.ok ? '1' : '0';
        row.appendChild(el('span', 'ptmark', o.ok ? '✓' : '✗'));
        row.appendChild(el('b', '', (o.cls || '').replace(/^PatchOperation/, '') + ' '));
        if (o.xpath) row.appendChild(el('code', '', o.xpath));
        if (o.hits >= 0) row.appendChild(el('span', 'pthits' + (o.hits === 0 ? ' bad' : ''), ' · ' + t(o.hits === 1 ? 'pt.hit' : 'pt.hits', { n: o.hits })));
        if (o.note) row.appendChild(el('span', 'small dim', ' · ' + o.note));
        if (!o.ok && o.hits === 0) row.appendChild(el('div', 'small bad', t('pt.zeroHelp')));
        ops.appendChild(row);
        draw(o.children, depth + 1);
      }
    };
    draw(r.ops, 0);
    body.appendChild(ops);
    if (!(r.defs || []).length) body.appendChild(el('div', 'small dim', t('pt.noDefs')));
    for (const d of r.defs || []) {
      const sec = el('div', 'ptdef');
      sec.appendChild(el('div', 'ptdefname', `${d.type} · ${d.name}`));
      const cols = el('div', 'ptcols');
      const before = new Set(d.before.split('\n').map(s => s.trim())), after = new Set(d.after.split('\n').map(s => s.trim()));
      const col = (title, txt, other, cls) => {
        const c = el('div', 'ptcol');
        c.appendChild(el('div', 'small dim', title));
        const pre = el('pre', 'ptpre');
        for (const ln of txt.split('\n')) { const s = el('div', other.has(ln.trim()) ? '' : cls); s.textContent = ln || ' '; pre.appendChild(s); }
        c.appendChild(pre);
        return c;
      };
      cols.append(col(t('pt.before'), d.before, after, 'ptdel'), col(t('pt.after'), d.after, before, 'ptadd'));
      sec.appendChild(cols);
      body.appendChild(sec);
    }
    return r;
  },
};
