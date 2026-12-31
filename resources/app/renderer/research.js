// RESEARCH workspace: the research tree laid out like the game's research screen (each project
// 140×50, placed at researchViewX × 190, researchViewY × 100). Your projects can be dragged to a
// new place and linked to the projects they need; the changes go into your XML.
'use strict';

const ResearchWS = {
  data: null, tab: 'Main', sel: null, picking: false, overrides: new Map(), wired: false,
  W: 190, H: 100, BW: 140, BH: 50, PAD: 30,
  TECH_COL: { Animal: '#8d7a5b', Neolithic: '#a0784a', Medieval: '#b59a62', Industrial: '#6f8fb0', Spacer: '#4fb6c9', Ultra: '#a77fd6', Archotech: '#e0b84f', Undefined: '#777' },

  onShow() {
    if (!ResearchWS.wired) ResearchWS.wire();
    return ResearchWS.load();
  },
  wire() {
    ResearchWS.wired = true;
    $('resTab').onchange = () => { ResearchWS.tab = $('resTab').value; ResearchWS.draw(); };
    $('resSearch').oninput = () => ResearchWS.search();
    $('resReload').onclick = () => ResearchWS.load();
  },
  async load() {
    const box = $('resNodes');
    if (!S.ready) { box.innerHTML = `<div class="hint">${esc(t('pip.building'))}</div>`; return null; }
    try { ResearchWS.data = await api.brain('researchTree'); } catch (e) { box.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return null; }
    for (const p of ResearchWS.data.projects) { const o = ResearchWS.overrides.get(p.defName); if (o) Object.assign(p, o); }
    // the tab with your projects first, else Main
    const mine = ResearchWS.data.projects.find(p => p.project);
    if (mine && !ResearchWS.picked) ResearchWS.tab = mine.tab;
    ResearchWS.fillTabs();
    ResearchWS.draw();
    return ResearchWS.data;
  },
  fillTabs() {
    const sel = $('resTab');
    const counts = new Map();
    for (const p of ResearchWS.data.projects) counts.set(p.tab, (counts.get(p.tab) || 0) + 1);
    const tabs = ResearchWS.data.tabs.filter(x => counts.has(x.defName));
    for (const k of counts.keys()) if (!tabs.some(x => x.defName === k)) tabs.push({ defName: k, label: k });
    sel.innerHTML = '';
    for (const x of tabs) sel.appendChild(opt(x.defName, `${x.label} (${counts.get(x.defName)})`));
    if (!counts.has(ResearchWS.tab)) ResearchWS.tab = tabs[0]?.defName || 'Main';
    sel.value = ResearchWS.tab;
  },
  byName() { return new Map(ResearchWS.data.projects.map(p => [p.defName, p])); },
  pos(p) { return { left: ResearchWS.PAD + p.x * ResearchWS.W, top: ResearchWS.PAD + p.y * ResearchWS.H }; },

  draw() {
    const box = $('resNodes'), svg = $('resSvg');
    box.innerHTML = ''; svg.innerHTML = '';
    if (!ResearchWS.data) return;
    const list = ResearchWS.data.projects.filter(p => p.tab === ResearchWS.tab);
    const names = ResearchWS.byName();
    let maxX = 0, maxY = 0;
    // overlapping boxes (same place) are marked: the game would draw them on top of each other
    const overlaps = new Set();
    for (const a of list) for (const b of list) if (a !== b && Math.abs(a.x - b.x) < ResearchWS.BW / ResearchWS.W && Math.abs(a.y - b.y) < ResearchWS.BH / ResearchWS.H && (a.project || b.project)) { overlaps.add(a.defName); }
    for (const p of list) {
      const { left, top } = ResearchWS.pos(p);
      maxX = Math.max(maxX, left + ResearchWS.BW); maxY = Math.max(maxY, top + ResearchWS.BH);
      const n = el('div', 'rnode' + (p.project ? ' mine' : '') + (p.official ? '' : ' mod') + (ResearchWS.sel === p.defName ? ' sel' : '') + (overlaps.has(p.defName) ? ' overlap' : ''));
      n.style.left = left + 'px'; n.style.top = top + 'px';
      n.style.borderColor = ResearchWS.TECH_COL[p.techLevel] || '#777';
      n.dataset.def = p.defName;
      n.innerHTML = `<div class="rl">${esc(p.label)}</div><div class="rc small">${esc(p.techLevel === 'Undefined' ? '' : p.techLevel)} · ${Math.round(p.baseCost || p.knowledgeCost)}</div>`;
      n.title = `${p.defName} · ${p.mod}` + (overlaps.has(p.defName) ? '\n' + t('res.overlap') : '');
      n.onmousedown = (e) => ResearchWS.down(e, p, n);
      box.appendChild(n);
    }
    box.style.width = (maxX + ResearchWS.PAD) + 'px'; box.style.height = (maxY + ResearchWS.PAD) + 'px';
    svg.setAttribute('width', maxX + ResearchWS.PAD); svg.setAttribute('height', maxY + ResearchWS.PAD);
    // prerequisite lines: from the right side of what is needed to the left side of the project
    let paths = '';
    for (const p of list) {
      for (const [kind, arr] of [['', p.prerequisites], ['hid', p.hidden]]) for (const q of arr || []) {
        const pre = names.get(q);
        if (!pre || pre.tab !== p.tab) continue;
        const a = ResearchWS.pos(pre), b = ResearchWS.pos(p);
        const x1 = a.left + ResearchWS.BW, y1 = a.top + ResearchWS.BH / 2, x2 = b.left, y2 = b.top + ResearchWS.BH / 2, mx = (x1 + x2) / 2;
        const hl = ResearchWS.sel && (ResearchWS.sel === p.defName || ResearchWS.sel === q);
        paths += `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" class="${kind}${hl ? ' hl' : ''}"/>`;
      }
    }
    svg.innerHTML = paths;
    ResearchWS.side();
  },

  // Drag your own projects; a click selects (or links, while picking a prerequisite).
  down(e, p, node) {
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY }, orig = ResearchWS.pos(p);
    let moved = false;
    const move = (ev) => {
      if (!p.project) return;
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      node.style.left = (orig.left + dx) + 'px'; node.style.top = (orig.top + dy) + 'px';
    };
    const up = async (ev) => {
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up);
      if (moved && p.project) {
        // snap like the game's numbers: 0.05 steps (Shift: 0.01)
        const step = ev.shiftKey ? 0.01 : 0.05;
        const nx = Math.max(0, Math.round(((orig.left + ev.clientX - start.x) - ResearchWS.PAD) / ResearchWS.W / step) * step);
        const ny = Math.max(0, Math.round(((orig.top + ev.clientY - start.y) - ResearchWS.PAD) / ResearchWS.H / step) * step);
        await ResearchWS.moveTo(p, +nx.toFixed(2), +ny.toFixed(2));
        return;
      }
      ResearchWS.click(p);
    };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  },
  async moveTo(p, x, y) {
    p.x = x; p.y = y;
    await ResearchWS.write(p, [{ op: 'set', path: 'researchViewX', value: String(x) }, { op: 'set', path: 'researchViewY', value: String(y) }], { x, y });
    ResearchWS.draw();
  },
  async click(p) {
    const sel = ResearchWS.sel && ResearchWS.byName().get(ResearchWS.sel);
    if (ResearchWS.picking && sel && sel.project && p.defName !== sel.defName) {
      ResearchWS.picking = false;
      if (!(sel.prerequisites || []).includes(p.defName)) {
        sel.prerequisites = [...(sel.prerequisites || []), p.defName];
        await ResearchWS.write(sel, [{ op: 'addItem', path: 'prerequisites', value: p.defName }], { prerequisites: sel.prerequisites });
      }
      ResearchWS.draw();
      return;
    }
    ResearchWS.picking = false;
    ResearchWS.sel = p.defName;
    ResearchWS.draw();
  },
  // Writes into the project's XML: into the open tab when there is one, else straight into the file.
  async write(p, ops, local) {
    const r = await FormView.applyToFile(p.file, p.defName, ops);
    if (r && r.unsaved) ResearchWS.overrides.set(p.defName, Object.assign(ResearchWS.overrides.get(p.defName) || {}, local));
    else ResearchWS.overrides.delete(p.defName);
    $('resNote').textContent = r && r.unsaved ? t('res.unsaved') : t('res.saved', { name: p.label });
    return r;
  },

  side() {
    const box = $('resSide');
    const p = ResearchWS.sel && ResearchWS.byName().get(ResearchWS.sel);
    if (!p) { box.innerHTML = `<div class="hint">${esc(t(ResearchWS.data.projects.some(x => x.project) ? 'res.pick' : 'res.noneYours'))}</div>`; return; }
    const names = ResearchWS.byName();
    const neededBy = ResearchWS.data.projects.filter(x => (x.prerequisites || []).includes(p.defName));
    box.innerHTML = `<h3>${esc(p.label)}</h3><div class="small">${esc(p.defName)} · ${esc(p.mod)}</div>
      <p>${esc(t('res.cost', { cost: Math.round(p.baseCost), tribe: Math.round(Calc.research(p.baseCost, p.techLevel, 'Neolithic')), tech: p.techLevel }))}</p>
      <div class="small">${esc(t('res.place', { x: p.x, y: p.y }))}</div>`;
    const pre = el('div', 'rlist');
    pre.appendChild(el('h4', '', t('res.needs')));
    for (const q of p.prerequisites || []) {
      const row = el('div', 'rrow');
      const other = names.get(q);
      row.appendChild(el('span', other ? '' : 'bad', (other?.label || q) + (other && other.tab !== p.tab ? ' (' + other.tab + ')' : '') + (other ? '' : ' ?')));
      if (p.project) {
        const x = el('button', 'mini fdel', '×');
        x.onclick = async () => {
          // found by its value (the parents' items come first in the merged list)
          p.prerequisites = p.prerequisites.filter(v => v !== q);
          await ResearchWS.write(p, [{ op: 'removeItem', path: 'prerequisites', value: q }], { prerequisites: p.prerequisites });
          ResearchWS.draw();
        };
        row.appendChild(x);
      }
      pre.appendChild(row);
    }
    if (!(p.prerequisites || []).length) pre.appendChild(el('div', 'small', t('res.nothing')));
    box.appendChild(pre);
    if (p.project) {
      const b = el('button', ResearchWS.picking ? 'primary' : '', ResearchWS.picking ? t('res.picking') : t('res.addNeed'));
      b.onclick = () => { ResearchWS.picking = !ResearchWS.picking; ResearchWS.side(); };
      box.appendChild(b);
    }
    const nb = el('div', 'rlist');
    nb.appendChild(el('h4', '', t('res.neededBy')));
    for (const x of neededBy) nb.appendChild(el('div', 'rrow', x.label + (x.project ? ' ★' : '')));
    if (!neededBy.length) nb.appendChild(el('div', 'small', t('res.nothing')));
    box.appendChild(nb);
    const open = el('button', '', t('res.open'));
    open.onclick = async () => {
      WS.show('script');
      if (p.project) return openFile(p.file, { line: p.line });
      const content = await api.read(p.file);
      return openFile(p.file, { line: p.line, readOnly: true, mod: p.mod, title: p.file.split(/[\\/]/).pop() + ' · ' + p.mod, content });
    };
    box.appendChild(open);
  },
  search() {
    const q = $('resSearch').value.trim().toLowerCase();
    let first = null;
    document.querySelectorAll('#resNodes .rnode').forEach(n => {
      const p = ResearchWS.byName().get(n.dataset.def);
      const hit = q.length > 1 && (p.label.toLowerCase().includes(q) || p.defName.toLowerCase().includes(q));
      n.classList.toggle('found', hit);
      if (hit && !first) first = n;
    });
    if (first) first.scrollIntoView({ block: 'center', inline: 'center' });
  },
};
