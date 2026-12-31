// Forms (the Godot "Inspector" part): the def under the cursor shown as a form.
// XML | Form | Both: the form and the text stay in step both ways - every change in the form is
// written into the XML as one small edit (Ctrl+Z undoes it), every change in the text redraws the form.
// The brain describes the def (Forms.cs); this file only draws it and sends the changes back.
'use strict';

const FormView = {
  mode: 'xml', desc: null, tab: null, seq: 0, timer: null, classCache: new Map(), pinned: new Set(), lastDefKey: '',
  open: new Set(),            // object/list boxes the person opened (by path)

  init() {
    document.querySelectorAll('#viewSwitch button').forEach(b => b.onclick = () => this.setMode(b.dataset.mode));
    this.setMode(S.settings.formMode || 'xml', true);
  },
  async setMode(m, quiet) {
    this.mode = m;
    $('editorWrap').classList.remove('mode-xml', 'mode-form', 'mode-both');
    $('editorWrap').classList.add('mode-' + m);
    document.querySelectorAll('#viewSwitch button').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
    if (!quiet) S.settings = await api.setSettings({ formMode: m });
    if (S.editor) setTimeout(() => S.editor.layout(), 0);
    if (m !== 'xml') return this.refresh();
  },
  // Called when the text or the cursor changes.
  schedule(delay) {
    if (this.mode === 'xml') return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), delay === undefined ? 350 : delay);
  },
  T(key, args) { return t(key, args); },
  // the text of the file being shown (the inspector has its own)
  currentText() { return this.tab && this.tab.model && !this.tab.model.isDisposed() ? this.tab.model.getValue() : null; },
  lang() { return S.lang === 'es' ? 1 : 0; },

  // Each refresh gets a number; when a newer one starts, the older one hands back the newer one's result.
  refresh() {
    const p = this._refresh(++this.seq);
    this.current = p;
    return p;
  },
  async _refresh(seq) {
    const box = $('formView');
    if (this.mode === 'xml') return null;
    const tab = S.active;
    if (!tab || !tab.model || typeof langOf !== 'function' || langOf(tab.path) !== 'xml') { box.innerHTML = `<div class="hint">${esc(t('form.noXml'))}</div>`; this.desc = null; return null; }
    if (!S.ready) { box.innerHTML = `<div class="hint">${esc(t('pip.building'))}</div>`; return null; }
    const text = tab.model.getValue(), version = tab.model.getVersionId();
    let offset = S.editor && S.editor.getModel() === tab.model ? tab.model.getOffsetAt(S.editor.getPosition()) : -1;
    let d;
    try { d = await api.brain('formOf', { text, offset, want: window.FRIENDLY_WANT }); } catch (e) { if (seq === this.seq) box.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return null; }
    // the cursor is between defs: keep showing the def shown before (or the first one)
    if (d && d.defs && d.defs.length && d.root === undefined) {
      const keep = this.desc && this.tab === tab ? d.defs.find(x => x.name === this.desc.defName) : null;
      try { d = await api.brain('formOf', { text, offset: keep ? keep.start : -1, want: window.FRIENDLY_WANT }); } catch (e) { return null; }
    }
    if (seq !== this.seq) return this.current;
    if (tab.model.isDisposed() || tab.model.getVersionId() !== version) return this.refresh();
    const key = tab.path + '|' + (d && d.tag) + '|' + (d && (d.defName || d.index));
    if (key !== this.lastDefKey) { this.pinned.clear(); this.lastDefKey = key; }
    this.desc = d; this.tab = tab;
    this.render();
    return d;
  },

  // ---- drawing ------------------------------------------------------------------
  render() {
    const box = $('formView'), d = this.desc, ro = !!this.tab?.readOnly;
    const focusKey = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const scroll = box.scrollTop;
    box.innerHTML = '';
    if (!d || d.error) { box.innerHTML = `<div class="hint">${esc(t(d && d.error === 'notDefs' ? 'form.notDefs' : 'form.empty'))}</div>`; return; }
    // header: which def (all defs of the file), its kind and parents
    const head = el('div', 'fhead');
    const sel = el('select', 'fdefs');
    d.defs.forEach((x, i) => { const o = el('option'); o.value = i; o.textContent = `${x.name} · ${x.type}${x.isAbstract ? ' · ' + t('ov.abstract') : ''}`; sel.appendChild(o); });
    sel.value = d.index;
    sel.onchange = () => this.gotoDef(d.defs[+sel.value]);
    head.appendChild(sel);
    if (!d.root) { box.appendChild(head); box.appendChild(el('div', 'hint', t('form.pickDef'))); return; }
    const kindName = t('form.kind.' + d.kind);
    head.appendChild(el('span', 'fkind', kindName.startsWith('form.kind.') ? d.tag : kindName));
    box.appendChild(head);
    if (d.chain && d.chain.length > 1) box.appendChild(el('div', 'fchain small', t('form.inherits', { chain: d.chain.slice(1).join(' ← ') }) + (d.missing ? '  ·  ' + t('ui.mergedMissing', { name: d.missing }) : '')));
    if (ro) box.appendChild(el('div', 'fnote small', t('form.readOnly')));
    box.appendChild(this.attrRow(d));
    const shown = new Set();
    // friendly sections
    const layout = window.FRIENDLY[d.kind];
    if (layout) for (const sec of layout) box.appendChild(this.section(sec, d, shown));
    // every other field set here, then "add a field" and the values from the parents
    const all = el('details', 'fsec fall');
    all.open = !layout || this.open.has('#all');
    all.ontoggle = () => { if (all.open) this.open.add('#all'); else this.open.delete('#all'); };
    all.appendChild(el('summary', '', t(layout ? 'form.otherFields' : 'form.fields')));
    const root = d.root;
    if (root.kind === 'raw') all.appendChild(this.raw(root));
    else {
      for (const c of root.children || []) if (!shown.has(c.path)) all.appendChild(this.row(c));
      for (const p of this.pinned) { const n = this.find(root, p); if (n && !n.present && !shown.has(p)) all.appendChild(this.row(n)); }
      all.appendChild(this.addField(root));
      const inh = (root.more || []).filter(x => (x.inherited != null || x.inheritedObj) && !shown.has(x.path));
      if (inh.length) {
        const det = el('details', 'finh');
        det.open = this.open.has('#inh');
        det.ontoggle = () => { if (det.open) this.open.add('#inh'); else this.open.delete('#inh'); };
        det.appendChild(el('summary', '', t('form.fromParents', { n: inh.length })));
        for (const n of inh) det.appendChild(this.row(n));
        all.appendChild(det);
      }
    }
    box.appendChild(all);
    if (ro) box.querySelectorAll('input,select,textarea,button.fx').forEach(x => { if (!x.classList.contains('fdefs')) x.disabled = true; });
    box.scrollTop = scroll;
    if (focusKey) { const f = box.querySelector(`[data-key="${CSS.escape(focusKey)}"]`); if (f) { f.focus(); if (f.setSelectionRange && f.type === 'text') try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { } } }
  },

  gotoDef(x) {
    const tab = this.tab;
    if (!tab || !x) return;
    const pos = tab.model.getPositionAt(x.start + 1);
    if (S.editor && S.editor.getModel() === tab.model) { S.editor.setPosition(pos); S.editor.revealLineInCenter(pos.lineNumber); }
    this.refresh();
  },

  // ParentName / Abstract / Name / Class of the def itself
  attrRow(d) {
    const box = el('div', 'fattrs');
    const add = (name, label, kind) => {
      const lab = el('label', 'fattr');
      lab.appendChild(el('span', '', label));
      let inp;
      if (kind === 'bool') {
        inp = el('input'); inp.type = 'checkbox'; inp.checked = /^true$/i.test(d.attrs[name] || '');
        inp.onchange = () => this.edit([{ op: 'attr', path: '', name, value: inp.checked ? 'True' : null }]);
      } else {
        inp = el('input'); inp.type = 'text'; inp.value = d.attrs[name] || ''; inp.placeholder = '—';
        inp.onchange = () => this.edit([{ op: 'attr', path: '', name, value: inp.value.trim() || null }]);
      }
      inp.dataset.key = '@' + name;
      lab.appendChild(inp);
      box.appendChild(lab);
    };
    add('ParentName', t('form.parent'));
    add('Name', t('form.nameAttr'));
    add('Abstract', t('form.abstract'), 'bool');
    return box;
  },

  section(sec, d, shown) {
    const L = this.lang();
    const box = el('div', 'fsec');
    box.appendChild(el('h4', '', sec.t[L]));
    if (sec.list) {
      const n = this.find(d.root, sec.list);
      shown.add(sec.list);
      if (n) box.appendChild(this.list(n, sec.item));
    } else if (sec.comp) {
      // a part inside <comps> found by its Class
      const comps = this.find(d.root, 'comps');
      const item = (comps?.children || []).find(c => (c.cls || '').endsWith(sec.comp));
      if (item) { for (const f of sec.f) { const n = this.find(item, f, true); if (n) box.appendChild(this.row(n, f)); } }
      else if (comps && (comps.fromParent || []).some(c => (c.cls || '').endsWith(sec.comp))) box.appendChild(el('div', 'small', t('form.compFromParent', { comp: sec.comp })));
      else {
        box.appendChild(el('div', 'small', t('form.noComp', { comp: sec.comp })));
        const b = el('button', 'fx', t('form.addComp', { comp: sec.comp }));
        b.onclick = () => this.edit([{ op: 'addItem', path: 'comps', cls: sec.comp }]);
        box.appendChild(b);
      }
    } else {
      for (const p of sec.f) {
        const n = this.find(d.root, p);
        if (!n) continue;
        shown.add(p);
        box.appendChild(this.row(n, p));
      }
    }
    if (sec.calc && window.Calc) { const c = window.Calc.formPanel(sec.calc, d, this); if (c) box.appendChild(c); }
    return box;
  },

  // The node at a path ("graphicData/texPath", "statBases/MarketValue"), even when it is not set.
  find(root, path, relative) {
    let cur = root;
    for (const part of path.split('/')) {
      if (!cur) return null;
      const want = cur.path && !(relative && cur === root && false) ? cur.path + '/' + part : part;
      const pool = [...(cur.children || []), ...(cur.more || [])];
      let nx = pool.find(c => c.path === want) || pool.find(c => c.name === part);
      if (!nx && cur.kind === 'entries') {
        const fp = (cur.fromParent || []).find(c => c.name === part);
        nx = { name: part, path: want, kind: 'entry', present: false, inherited: fp ? fp.value : null, defType: cur.entryDef, stat: cur.name === 'statBases' || cur.entryDef === 'StatDef' };
      }
      cur = nx;
    }
    return cur;
  },

  // Plain-words label and help for a field.
  text(path, node) {
    const L = this.lang();
    const name = node.name;
    const ft = window.FIELD_TEXT;
    const parentEntries = node.kind === 'entry' && /(^|\/)(statBases|equippedStatOffsets|statOffsets|statFactors)\//.test(node.path);
    const tx = (path && ft[path]) || (parentEntries && ft['stat:' + name]) || ft[node.path] || ft[name] || (node.kind === 'entry' && ft['stat:' + name]);
    if (!tx) return { label: name, help: '' };
    return { label: tx[L * 2], help: tx[L * 2 + 1] || '' };
  },

  // One field: label, the right input, and where its value comes from.
  row(node, path) {
    const r = el('div', 'frow' + (node.present ? ' set' : '') + (node.notField ? ' bad' : ''));
    const { label, help } = this.text(path, node);
    const lab = el('div', 'flab');
    lab.appendChild(el('span', 'fname', label));
    if (label !== node.name) lab.appendChild(el('code', 'ftag', node.name));
    if (help) { const q = el('span', 'fhelp', '?'); q.title = help; lab.appendChild(q); }
    // the explanation and example are always shown under the name ("0 = never burns, 1 = burns like wood"), not
    // only on hover; a field without written help shows the values the game and mods use most, or its default
    const ex = help || this.example(node);
    if (ex) lab.appendChild(el('div', 'fex', ex));
    else if (node.kind === 'entry' && (node.stat || /(^|\/)(statBases|statOffsets|statFactors|equippedStatOffsets)\//.test(node.path || ''))) {
      // a stat with no help of ours: the game's own description of it and its default
      const fx = el('div', 'fex');
      lab.appendChild(fx);
      FormView.statExample(node.name).then(s => { if (s) fx.textContent = s; });
    }
    r.appendChild(lab);
    const w = el('div', 'fwid');
    w.appendChild(this.widget(node));
    // where the value comes from
    let note = '';
    if (node.notField) note = t('form.notField');
    else if (!node.present && node.inherited != null && node.kind !== 'object') note = t('form.inherited', { v: short(node.inherited) });
    else if (!node.present && node.inheritedObj) note = t('form.inheritedObj');
    else if (!node.present && node.def != null && node.kind === 'leaf') note = t('form.default', { v: node.def });
    if (note) w.appendChild(el('div', 'fsrc small', note));
    r.appendChild(w);
    if (node.present && node.path) {
      const x = el('button', 'fx fdel', '×');
      x.title = t('form.remove');
      x.onclick = () => this.edit([{ op: 'remove', path: node.path }]);
      r.appendChild(x);
    }
    return r;
  },

  // The game's description of a stat + its default (asked once per stat, a few stats at a time).
  _statInfo: new Map(), _statWait: null,
  statExample(name) {
    const fmt = (i) => i ? (i.description ? i.description + ' ' : '') + t('form.exampleDefault', { v: i.percent ? Math.round(i.def * 100) + '%' : i.def }) : '';
    if (FormView._statInfo.has(name)) return Promise.resolve(fmt(FormView._statInfo.get(name)));
    if (!FormView._statWait) {
      FormView._statWait = { names: new Set(), p: null };
      FormView._statWait.p = new Promise(res => setTimeout(async () => {
        const names = [...FormView._statWait.names]; FormView._statWait = null;
        try { const r = await api.brain('statInfo', { names }); for (const n of names) FormView._statInfo.set(n, r[n] || null); } catch (e) { for (const n of names) FormView._statInfo.set(n, null); }
        res();
      }, 30));
    }
    FormView._statWait.names.add(name);
    return FormView._statWait.p.then(() => fmt(FormView._statInfo.get(name)));
  },
  // An example for a field with no written help: the values used most in the player's game, else the default.
  example(node) {
    if (!node || node.kind === 'object' || node.kind === 'list' || node.kind === 'entries') return '';
    const common = (node.common || []).filter(v => v !== '' && v != null).slice(0, 4);
    if (common.length) return t('form.exampleCommon', { list: common.join(' · ') });
    if (node.options && node.options.length) return t('form.exampleOptions', { list: node.options.slice(0, 5).join(' · ') + (node.options.length > 5 ? ' …' : '') });
    if (node.def != null && node.def !== '') return t('form.exampleDefault', { v: node.def });
    if (node.vk === 'bool') return t('form.exampleBool');
    return '';
  },

  widget(node) {
    switch (node.kind) {
      case 'leaf': return this.leaf(node);
      case 'entry': return this.entryValue(node);
      case 'object': return this.object(node);
      case 'list': return this.list(node);
      case 'entries': return this.entries(node);
      default: return this.raw(node);
    }
  },

  // A value of a leaf: one input that writes "set" (or removes the field when emptied).
  commit(node, value) {
    value = value == null ? '' : String(value).trim();
    if (value === '') return node.present ? this.edit([{ op: 'remove', path: node.path }]) : null;
    if (node.present && value === node.value) return null;
    return this.edit([{ op: 'set', path: node.path, value }]);
  },

  leaf(node) {
    const ph = node.inherited ?? node.def ?? '';
    const key = node.path;
    switch (node.vk) {
      case 'bool': {
        const s = el('select');
        s.dataset.key = key;
        const eff = node.present ? node.value : ph;
        s.appendChild(opt('', '— ' + (eff ? (/^true$/i.test(eff) ? t('form.yes') : t('form.no')) : '')));
        s.appendChild(opt('true', t('form.yes'))); s.appendChild(opt('false', t('form.no')));
        s.value = node.present ? (/^true$/i.test(node.value) ? 'true' : 'false') : '';
        s.onchange = () => this.commit(node, s.value);
        return s;
      }
      case 'enum': {
        const s = el('select');
        s.dataset.key = key;
        s.appendChild(opt('', '— ' + ph));
        for (const o of node.options || []) s.appendChild(opt(o, o));
        if (node.present && !(node.options || []).includes(node.value)) s.appendChild(opt(node.value, node.value + ' ?'));
        s.value = node.present ? node.value : '';
        s.onchange = () => this.commit(node, s.value);
        return s;
      }
      case 'int': case 'float': return this.number(node, ph);
      case 'struct': return this.struct(node, ph);
      case 'longtext': {
        const a = el('textarea');
        a.dataset.key = key; a.rows = 3; a.value = node.present ? node.value : ''; a.placeholder = ph;
        a.onchange = () => this.commit(node, a.value);
        return a;
      }
      default: {
        const wrap = el('div', 'fline');
        const i = el('input'); i.type = 'text'; i.dataset.key = key;
        i.value = node.present ? (node.value ?? '') : ''; i.placeholder = ph;
        i.onchange = () => this.commit(node, i.value);
        wrap.appendChild(i);
        if (node.vk === 'def') this.defList(i, node.defType, node.common);
        else if (node.vk === 'type') this.classDatalist(i, node.classBase, node.common);
        else if (node.vk === 'flags') this.datalist(i, node.options);
        else if (node.common && node.common.length) this.datalist(i, node.common);
        if (node.vk === 'texture') wrap.appendChild(this.thumb(node.present ? node.value : ph));
        return wrap;
      }
    }
  },

  number(node, ph) {
    const i = el('input'); i.type = 'text'; i.className = 'fnum'; i.dataset.key = node.path;
    i.value = node.present ? node.value : ''; i.placeholder = ph;
    const ok = (v) => v === '' || (node.vk === 'int' ? /^-?\d+$/ : /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i).test(v.trim());
    i.oninput = () => i.classList.toggle('badval', !ok(i.value));
    i.onchange = () => { if (ok(i.value)) this.commit(node, i.value); };
    if (node.common && node.common.length) this.datalist(i, node.common);
    return i;
  },

  // Colours, ranges and vectors: their parts in separate boxes, written the way the game reads them.
  struct(node, ph) {
    const v = node.present ? node.value : '';
    const wrap = el('div', 'fline');
    const s = node.struct;
    const nums = (txt) => (String(txt || '').match(/-?[\d.]+(e-?\d+)?/gi) || []).map(Number);
    const mk = (val, plh, k) => { const i = el('input'); i.type = 'text'; i.className = 'fnum small3'; i.value = val; i.placeholder = plh; i.dataset.key = node.path + '#' + k; return i; };
    if (s === 'IntRange' || s === 'FloatRange') {
      const a = v.split('~'), p = String(ph).split('~');
      const i1 = mk(a[0] ?? '', p[0] ?? '', 0), i2 = mk(a.length > 1 ? a[1] : (a[0] ?? ''), p[1] ?? p[0] ?? '', 1);
      const send = () => this.commit(node, i1.value.trim() === '' && i2.value.trim() === '' ? '' : `${i1.value.trim() || i2.value.trim()}~${i2.value.trim() || i1.value.trim()}`);
      i1.onchange = send; i2.onchange = send;
      wrap.append(i1, el('span', 'small', ' ~ '), i2);
      return wrap;
    }
    const parts = { IntVec2: 2, Vector2: 2, IntVec3: 3, Vector3: 3, CurvePoint: 2 }[s];
    if (parts) {
      const a = nums(v), p = nums(ph);
      const ins = [];
      for (let k = 0; k < parts; k++) ins.push(mk(a[k] ?? '', p[k] ?? '', k));
      const send = () => this.commit(node, ins.every(x => x.value.trim() === '') ? '' : '(' + ins.map((x, k) => x.value.trim() || (p[k] ?? 0)).join(', ') + ')');
      ins.forEach((x, k) => { x.onchange = send; if (k) wrap.appendChild(el('span', 'small', ', ')); wrap.appendChild(x); });
      return wrap;
    }
    if (s === 'Color') {
      const c = el('input'); c.type = 'color'; c.dataset.key = node.path + '#c';
      const a = nums(v || ph);
      const big = a.slice(0, 3).some(x => x > 1);
      const hex = (x) => Math.round(Math.max(0, Math.min(255, big ? x : x * 255))).toString(16).padStart(2, '0');
      if (a.length >= 3) c.value = '#' + hex(a[0]) + hex(a[1]) + hex(a[2]);
      const txt = el('input'); txt.type = 'text'; txt.value = v; txt.placeholder = ph; txt.dataset.key = node.path;
      c.onchange = () => {
        const h = c.value, r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
        const f = (x) => (Math.round(x * 1000) / 1000).toString();
        this.commit(node, `(${f(r)}, ${f(g)}, ${f(b)}${a.length > 3 && a[3] !== 1 ? ', ' + a[3] : ''})`);
      };
      txt.onchange = () => this.commit(node, txt.value);
      wrap.append(c, txt);
      return wrap;
    }
    const i = el('input'); i.type = 'text'; i.value = v; i.placeholder = ph; i.dataset.key = node.path;
    i.onchange = () => this.commit(node, i.value);
    wrap.appendChild(i);
    return wrap;
  },

  // A value inside statBases/costList: a number box (writes <MarketValue>12</MarketValue>).
  entryValue(node) {
    const i = el('input'); i.type = 'text'; i.className = 'fnum'; i.dataset.key = node.path;
    i.value = node.present ? node.value : ''; i.placeholder = node.inherited ?? '';
    i.onchange = () => {
      const v = i.value.trim();
      if (v === '') { if (node.present) this.edit([{ op: 'remove', path: node.path }]); return; }
      this.edit([{ op: 'set', path: node.path, value: v }]);
    };
    return i;
  },

  object(node) {
    const box = el('div', 'fobj');
    const head = el('div', 'fobjhead');
    if (node.classBase) {
      // Class="" picks a more specific kind (a comp, a graphic class...)
      const s = el('select', 'fcls'); s.dataset.key = node.path + '@Class';
      s.appendChild(opt('', '— ' + (node.inheritedCls || node.type)));
      if (node.cls) s.appendChild(opt(node.cls, node.cls));
      s.value = node.cls || '';
      this.classes(node.classBase).then(list => { for (const c of list) if (c.name !== node.cls) s.appendChild(opt(c.name, c.name)); s.value = node.cls || ''; });
      s.onchange = () => this.edit([{ op: 'attr', path: node.path, name: 'Class', value: s.value || null }]);
      head.appendChild(el('span', 'small', 'Class '));
      head.appendChild(s);
    }
    if (head.childNodes.length) box.appendChild(head);
    const expanded = node.children || node.more;
    if (!expanded) {
      if (node.inherited) box.appendChild(el('div', 'small fsum', node.inherited));
      const b = el('button', 'fx', node.inheritedObj ? t('form.changeHere') : t('form.addObj'));
      b.onclick = () => this.edit([{ op: node.inheritedObj ? 'copyInherited' : 'add', path: node.path }]);
      box.appendChild(b);
      return box;
    }
    for (const c of node.children || []) box.appendChild(this.row(c));
    if (!node.present && node.inheritedObj) {
      // nothing written here: show what the parents give, typing a value writes this object here
      for (const c of (node.more || []).filter(x => x.inherited != null || x.inheritedObj)) box.appendChild(this.row(c));
    }
    for (const p of this.pinned) if (p.startsWith(node.path + '/') && p.split('/').length === node.path.split('/').length + 1) {
      const c = (node.more || []).find(x => x.path === p);
      if (c) box.appendChild(this.row(c));
    }
    box.appendChild(this.addField(node));
    return box;
  },

  // A list: its items (with up/down/remove), the parents' items, and "add an item".
  list(node, itemFields) {
    const box = el('div', 'flist');
    const items = node.children || [];
    if (node.inheritOff) {
      const n = el('div', 'small fnote', t('form.inheritOff'));
      const b = el('button', 'fx mini', t('form.inheritOn'));
      b.onclick = () => this.edit([{ op: 'attr', path: node.path, name: 'Inherit', value: null }]);
      n.appendChild(b); box.appendChild(n);
    }
    if (node.fromParent && node.fromParent.length) {
      const fp = el('div', 'fparent');
      fp.appendChild(el('div', 'small', t('form.parentItems', { n: node.fromParent.length })));
      for (const c of node.fromParent) fp.appendChild(el('div', 'fpitem small', (c.cls ? c.cls + ' · ' : '') + short(c.value || '', 90)));
      const b = el('button', 'fx mini', t('form.copyItems'));
      b.title = t('form.copyItemsHelp');
      b.onclick = () => this.edit([{ op: 'copyInherited', path: node.path }]);
      fp.appendChild(b);
      box.appendChild(fp);
    }
    items.forEach((it, i) => {
      const row = el('div', 'fitem');
      const tools = el('div', 'fitools');
      const up = el('button', 'fx mini', '↑'); up.disabled = i === 0; up.onclick = () => this.edit([{ op: 'move', path: it.path, dir: -1 }]);
      const dn = el('button', 'fx mini', '↓'); dn.disabled = i === items.length - 1; dn.onclick = () => this.edit([{ op: 'move', path: it.path, dir: 1 }]);
      const x = el('button', 'fx mini fdel', '×'); x.title = t('form.remove'); x.onclick = () => this.edit([{ op: 'remove', path: it.path }]);
      tools.append(up, dn, x);
      if (it.kind === 'object') {
        const det = el('details', 'fitemobj');
        det.open = this.open.has(it.path) || items.length === 1 || !!itemFields;
        det.ontoggle = () => { if (det.open) this.open.add(it.path); else this.open.delete(it.path); };
        const label = (it.children || []).find(c => c.name === 'label')?.value || it.cls || ((it.children || []).find(c => c.kind === 'leaf')?.value) || '';
        det.appendChild(el('summary', '', `${i + 1}. ${short(label, 60)}`));
        if (itemFields) {
          // the fields a friendly form wants first, set or not
          const done = new Set();
          for (const f of itemFields) { const n = this.find(it, f); if (n) { det.appendChild(this.row(n)); done.add(n.path); } }
          for (const c of it.children || []) if (!done.has(c.path)) det.appendChild(this.row(c));
          det.appendChild(this.addField(it));
        } else det.appendChild(this.object(it));
        row.append(det, tools);
      } else {
        const w = el('div', 'fitemval');
        w.appendChild(it.kind === 'leaf' ? this.leaf(it) : this.raw(it));
        row.append(w, tools);
      }
      box.appendChild(row);
    });
    box.appendChild(this.addItem(node));
    return box;
  },

  addItem(node) {
    const row = el('div', 'fadd');
    const item = node.item || { kind: 'raw' };
    if (item.kind === 'object') {
      if (item.classBase) {
        const s = el('select');
        s.appendChild(opt('', t('form.pickClass')));
        this.classes(item.classBase).then(list => list.forEach(c => s.appendChild(opt(c.name, c.name))));
        const b = el('button', 'fx', t('form.addItem'));
        b.onclick = () => this.edit([{ op: 'addItem', path: node.path, cls: s.value || undefined }]);
        row.append(s, b);
      } else {
        const b = el('button', 'fx', t('form.addItem'));
        b.onclick = () => this.edit([{ op: 'addItem', path: node.path }]);
        row.appendChild(b);
      }
      return row;
    }
    const i = el('input'); i.type = 'text'; i.placeholder = t('form.newItem'); i.dataset.key = node.path + '#new';
    if (item.vk === 'def') this.defList(i, item.defType, item.common);
    else if (item.vk === 'enum' || item.vk === 'flags') this.datalist(i, item.options);
    else if (item.vk === 'type') this.classDatalist(i, item.classBase, item.common);
    else if (item.common && item.common.length) this.datalist(i, item.common);
    const b = el('button', 'fx', t('form.addItem'));
    const go = () => { if (i.value.trim()) this.edit([{ op: 'addItem', path: node.path, value: i.value.trim() }]); };
    b.onclick = go;
    i.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    row.append(i, b);
    return row;
  },

  // statBases, costList, skillRequirements...: a def name and a number on each line.
  entries(node) {
    const box = el('div', 'fentries');
    const tbl = el('div', 'fetable');
    const line = (name, valEl, extra, cls) => {
      const r = el('div', 'ferow' + (cls ? ' ' + cls : ''));
      const tx = this.text(null, { name, kind: 'entry', path: node.path + '/' + name });
      const nm = el('span', 'fename', tx.label);
      nm.title = name + (tx.help ? ' — ' + tx.help : '');
      r.append(nm, valEl);
      if (extra) r.appendChild(extra);
      tbl.appendChild(r);
    };
    for (const c of node.children || []) {
      if (c.kind === 'raw') { line(c.name, this.raw(c)); continue; }
      const x = el('button', 'fx mini fdel', '×'); x.onclick = () => this.edit([{ op: 'remove', path: c.path }]);
      line(c.name, this.entryValue(c), x);
    }
    for (const c of node.fromParent || []) {
      const n = { name: c.name, path: node.path + '/' + c.name, kind: 'entry', present: false, inherited: c.value };
      line(c.name, this.entryValue(n), el('span', 'small dim', t('form.fromParent')), 'inh');
    }
    box.appendChild(tbl);
    // add one: pick the def, then the value
    const add = el('div', 'fadd');
    const nameIn = el('input'); nameIn.type = 'text'; nameIn.placeholder = node.entryDef || ''; nameIn.dataset.key = node.path + '#newname';
    this.defList(nameIn, node.entryDef);
    const valIn = el('input'); valIn.type = 'text'; valIn.className = 'fnum'; valIn.placeholder = '1'; valIn.dataset.key = node.path + '#newval';
    const b = el('button', 'fx', t('form.addItem'));
    const go = () => { const n = nameIn.value.trim(); if (n) this.edit([{ op: 'set', path: node.path + '/' + n, value: valIn.value.trim() || '1' }]); };
    b.onclick = go;
    valIn.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    add.append(nameIn, valIn, b);
    box.appendChild(add);
    return box;
  },

  // Anything without its own editor: the XML inside it.
  raw(node) {
    const a = el('textarea', 'fraw');
    a.dataset.key = node.path + '#raw';
    a.rows = Math.min(8, Math.max(1, String(node.value || node.inherited || '').split('\n').length));
    a.value = node.present ? (node.value || '') : '';
    a.placeholder = node.inherited || '';
    a.onchange = () => {
      if (!node.present && a.value.trim() === '') return;
      this.edit([{ op: 'raw', path: node.path, value: a.value }]);
    };
    return a;
  },

  // "Add a field": the fields this object could have, most used first.
  addField(node) {
    const row = el('div', 'fadd faddfield');
    const more = (node.more || []).filter(x => !this.pinned.has(x.path));
    if (!more.length) return row;
    const i = el('input'); i.type = 'text'; i.placeholder = t('form.addField', { n: more.length }); i.dataset.key = (node.path || '') + '#addfield';
    const id = 'dl' + Math.random().toString(36).slice(2);
    const dl = el('datalist'); dl.id = id;
    for (const m of more) { const o = el('option'); o.value = m.name; o.label = `${m.type}${m.used ? ' · ' + t('form.used', { n: m.used }) : ''}${m.inherited != null || m.inheritedObj ? ' · ' + t('form.fromParent') : ''}`; dl.appendChild(o); }
    i.setAttribute('list', id);
    const go = () => {
      const m = more.find(x => x.name === i.value.trim());
      if (!m) return;
      // objects and lists are written at once (empty); a value waits until it is typed in
      if (m.kind === 'object' || m.kind === 'list' || m.kind === 'entries' || m.kind === 'raw') this.edit([{ op: 'add', path: m.path }]);
      else { this.pinned.add(m.path); this.render(); const f = $('formView').querySelector(`[data-key="${CSS.escape(m.path)}"]`); if (f) f.focus(); }
    };
    i.onchange = go;
    i.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    row.append(i, dl);
    return row;
  },

  // ---- pickers -------------------------------------------------------------------------
  datalist(input, values) {
    const id = 'dl' + Math.random().toString(36).slice(2);
    const dl = el('datalist'); dl.id = id;
    for (const v of values || []) dl.appendChild(opt(v, v));
    input.setAttribute('list', id);
    input.after ? setTimeout(() => input.parentNode && input.parentNode.appendChild(dl), 0) : null;
    return dl;
  },
  // defs of one kind: asked from the brain as the person types (there can be thousands)
  defList(input, type, common) {
    const id = 'dl' + Math.random().toString(36).slice(2);
    const dl = el('datalist'); dl.id = id;
    input.setAttribute('list', id);
    setTimeout(() => input.parentNode && input.parentNode.appendChild(dl), 0);
    let timer = null, last = null;
    const fill = async () => {
      const q = input.value.trim();
      if (q === last) return;
      last = q;
      let res = [];
      try { res = await api.brain('defOptions', { type, query: q, limit: 150 }); } catch (e) { return; }
      dl.innerHTML = '';
      for (const r of res) { const o = el('option'); o.value = r.defName; o.label = (r.label || '') + (r.mod ? ' · ' + r.mod : ''); dl.appendChild(o); }
    };
    input.addEventListener('focus', fill);
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(fill, 200); });
  },
  async classes(base) {
    if (!base) return [];
    if (!this.classCache.has(base)) this.classCache.set(base, api.brain('classList', { base }).catch(() => []));
    return this.classCache.get(base);
  },
  classDatalist(input, base, common) {
    const dl = this.datalist(input, common || []);
    if (base) this.classes(base).then(list => { for (const c of list) if (!(common || []).includes(c.name)) dl.appendChild(opt(c.name, c.name)); });
  },
  thumb(path) {
    const box = el('div', 'fthumb');
    if (!path) return box;
    this.picture(path).then(src => { if (src) { const img = el('img'); img.src = src; box.appendChild(img); } else box.textContent = t('form.noPicture'); });
    return box;
  },
  // a picture of the project (its Textures folder) or of the game and the mods
  async picture(path) {
    const rel = path.replace(/\\/g, '/');
    if (S.project) for (const sfx of await SPR.sides(rel)) {
      const p = S.project + '\\Textures\\' + rel.replace(/\//g, '\\') + sfx + '.png';
      if (await api.exists(p)) return 'data:image/png;base64,' + await api.readBase64(p);
    }
    // a folder of the mod (Graphic_Random, Graphic_StackCount): its first picture
    if (S.project) try { const f = ((await api.list(S.project + '\\Textures\\' + rel.replace(/\//g, '\\'), '.png')) || []).filter(x => !/_m\.png$/i.test(x)).sort()[0]; if (f) return 'data:image/png;base64,' + await api.readBase64(f); } catch (e) { }
    try { const r = await api.brain('gameTexture', { path: rel, max: 96 }); if (r) return 'data:image/png;base64,' + r.png; } catch (e) { }
    // a folder (Graphic_StackCount, Graphic_Random): its first picture
    try {
      const list = await api.brain('pictures', { folder: rel, limit: 1 });
      const f = (list || []).find(x => !x.dir);
      if (f) { const r = await api.brain('gameTexture', { path: f.path, max: 96 }); if (r) return 'data:image/png;base64,' + r.png; }
    } catch (e) { }
    return null;
  },

  // ---- writing changes into the XML --------------------------------------------------------
  // For other workspaces (Research): changes one def of a project file. An open tab gets the change
  // (and is saved when it had nothing else unsaved); a closed file is changed on disk.
  async applyToFile(file, defName, ops) {
    const tab = S.tabs.find(x => x.model && !x.readOnly && x.path.toLowerCase() === String(file).toLowerCase());
    const text = tab ? tab.model.getValue() : await api.read(file);
    const at = text.indexOf('<defName>' + defName + '</defName>');
    if (at < 0) throw new Error('def not found: ' + defName);
    const r = await api.brain('formEdit', { text, offset: at, ops });
    if (r.s === r.e && !r.text) return { unsaved: false };
    if (tab) {
      const wasDirty = tab.dirty;
      const a = tab.model.getPositionAt(r.s), b = tab.model.getPositionAt(r.e);
      tab.model.pushStackElement();
      tab.model.pushEditOperations([], [{ range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), text: r.text }], () => null);
      tab.model.pushStackElement();
      if (!wasDirty) { await saveTab(tab); return { unsaved: false }; }
      return { unsaved: true };
    }
    await api.write(file, text.slice(0, r.s) + r.text + text.slice(r.e));
    return { unsaved: false };
  },

  async edit(ops) {
    const tab = this.tab, d = this.desc;
    if (!tab || tab.readOnly || !d || tab.model.isDisposed()) return null;
    const text = tab.model.getValue();
    let r;
    try { r = await api.brain('formEdit', { text, offset: d.start, ops }); }
    catch (e) { $('stLibrary').textContent = t('form.editFailed', { error: e.message }); return null; }
    if (r.s === r.e && !r.text) { this.refresh(); return r; }
    const a = tab.model.getPositionAt(r.s), b = tab.model.getPositionAt(r.e);
    tab.model.pushStackElement();
    tab.model.pushEditOperations([], [{ range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column), text: r.text }], () => null);
    tab.model.pushStackElement();
    for (const o of ops) if (o.op === 'set') this.pinned.delete(o.path);
    await this.refresh();
    return r;
  },
};

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function opt(v, label) { const o = document.createElement('option'); o.value = v; o.textContent = label; return o; }
function short(s, n) { s = String(s ?? ''); n = n || 50; return s.length > n ? s.slice(0, n - 1) + '…' : s; }
