// GRID PAINTER: a place painted letter by letter (LayoutDef, runtime brain/data/studioevents/Layouts.cs).
// Each letter of the legend is a floor, a building or item (material, turn, how many), creatures (enemies or not, asleep)
// and a roof. Paint with a brush, a filled rectangle, a box outline or a fill bucket; "_" (empty) leaves the map as it is.
// "＋ Add" -> Events -> "Place on a grid" makes the LayoutDef + its world site (SitePartDef) + the map step (GenStepDef)
// that builds it when the site's map is made: a story "Place" node or a quest uses that site part. Studio Events rules
// can also build it anywhere with "Build a painted place here".
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'layout', cat: 'events', icon: '🧱', t: ['Place on a grid (paint its map)', 'Lugar en cuadrícula (pinta su mapa)'],
    d: ['A place you paint cell by cell (walls, floors, furniture, loot, monsters). It becomes a place on the world map for stories and quests, and rules can build it anywhere.', 'Un lugar que pintas celda a celda (muros, suelos, muebles, botín, monstruos). Es un lugar del mapa del mundo para historias y misiones, y las reglas pueden construirlo en cualquier sitio.'],
    label: ['old shrine', 'santuario antiguo'], file: 'Places', xml: [`  <{NS}.LayoutDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <rows>
      <li>#######</li>
      <li>#.....#</li>
      <li>#..$..#</li>
      <li>#..M..#</li>
      <li>###+###</li>
    </rows>
    <legend>
      <li>
        <key>#</key>
        <thing>Wall</thing>
        <stuff>BlocksGranite</stuff>
      </li>
      <li>
        <key>.</key>
        <terrain>TileGranite</terrain>
        <roof>true</roof>
      </li>
      <li>
        <key>$</key>
        <terrain>TileGranite</terrain>
        <thing>Silver</thing>
        <count>150</count>
        <roof>true</roof>
      </li>
      <li>
        <key>M</key>
        <terrain>TileGranite</terrain>
        <pawn>Megaspider</pawn>
        <asleep>true</asleep>
        <roof>true</roof>
      </li>
      <li>
        <key>+</key>
        <terrain>TileGranite</terrain>
        <thing>Door</thing>
        <stuff>BlocksGranite</stuff>
      </li>
    </legend>
  </{NS}.LayoutDef>`, `  <SitePartDef>
    <defName>{P}_{N}Site</defName>
    <label>{L}</label>
    <description>{D}</description>
    <workerClass>SitePartWorker</workerClass>
    <siteTexture>World/WorldObjects/Sites/GenericSite</siteTexture>
    <expandingIconTexture>World/WorldObjects/Expanding/Sites/ItemStash</expandingIconTexture>
  </SitePartDef>`, `  <GenStepDef>
    <defName>{P}_{N}Gen</defName>
    <linkWithSite>{P}_{N}Site</linkWithSite>
    <order>460</order>
    <genStep Class="{NS}.GenStep_Layout">
      <layout>{P}_{N}</layout>
    </genStep>
  </GenStepDef>`] },
);

const LayoutUI = {
  brush: '#', tool: 'paint', cell: 18,
  KEYS: '#.$M+*=%&@ABCDEFGHIJKLNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!?^~:;,'.replace(/&/g, ''),
  TOOLS: ['paint', 'rect', 'box', 'fill'],

  // the def's rows and legend from its XML
  read() {
    const e = BodyNodes.defElement();
    const kid = (x, n) => x && [...x.children].find(c => c.tagName === n);
    const rows = [...(kid(e, 'rows')?.children || [])].map(li => li.textContent.replace(/\r?\n/g, ''));
    const legend = [...(kid(e, 'legend')?.children || [])].map(li => {
      const g = (n) => kid(li, n)?.textContent.trim() ?? '';
      return { key: g('key') || '?', terrain: g('terrain'), thing: g('thing'), stuff: g('stuff'), count: g('count'), rotation: g('rotation'), pawn: g('pawn'), pawnCount: g('pawnCount'), hostile: g('hostile'), asleep: g('asleep'), roof: g('roof') };
    });
    return { rows, legend, w: rows.reduce((m, r) => Math.max(m, r.length), 0), h: rows.length };
  },
  // a colour that says what a letter is: creatures red, walls grey, doors brown, other things blue, floors by name
  color(k) {
    if (!k) return 'transparent';
    if (k.pawn) return '#a33a3a';
    if (/wall/i.test(k.thing)) return '#7a7d84';
    if (/door/i.test(k.thing)) return '#8a5a2b';
    if (k.thing) return '#3e6b9c';
    if (k.terrain) { let h = 0; for (const ch of k.terrain) h = (h * 31 + ch.charCodeAt(0)) % 360; return `hsl(${h},25%,38%)`; }
    return '#555';
  },
  isEmpty(ch) { return ch === ' ' || ch === '_' || ch === undefined; },

  render(card, d) {
    const L = LayoutUI.read();
    LayoutUI.grid = L.rows.map(r => [...r.padEnd(L.w, '_')]);
    const byKey = new Map(L.legend.map(k => [k.key, k]));
    if (!byKey.has(LayoutUI.brush) && LayoutUI.brush !== '_') LayoutUI.brush = L.legend[0]?.key || '_';
    // size
    const top = el('div', 'lytop');
    const num = (v, key, onCh) => { const i = el('input'); i.type = 'number'; i.min = '1'; i.max = '120'; i.value = v; i.style.width = '56px'; i.dataset.key = key; i.onchange = () => onCh(Math.max(1, Math.min(120, +i.value || 1))); return i; };
    top.append(el('span', 'small', t('ly.size')), num(L.w, 'ly#w', (w) => LayoutUI.resize(w, L.h)), el('span', 'small', '×'), num(L.h, 'ly#h', (h) => LayoutUI.resize(L.w, h)));
    // tools
    for (const tl of LayoutUI.TOOLS) {
      const b = el('button', 'mini' + (LayoutUI.tool === tl ? ' on' : ''), t('ly.tool.' + tl)); b.dataset.key = 'ly#tool#' + tl;
      b.onclick = () => { LayoutUI.tool = tl; Builder.render(); };
      top.appendChild(b);
    }
    card.appendChild(top);
    // palette (the legend) + empty
    const pal = el('div', 'lypal');
    const chip = (k) => {
      const c = el('button', 'lychip' + (LayoutUI.brush === (k ? k.key : '_') ? ' sel' : ''));
      c.dataset.key = 'ly#brush#' + (k ? k.key : '_');
      const sw = el('span', 'lysw', k ? k.key : ''); sw.style.background = LayoutUI.color(k);
      c.append(sw, el('span', 'small', k ? LayoutUI.describe(k) : t('ly.empty')));
      c.onclick = () => { LayoutUI.brush = k ? k.key : '_'; Builder.render(); };
      return c;
    };
    pal.appendChild(chip(null));
    for (const k of L.legend) pal.appendChild(chip(k));
    const add = el('button', 'mini', t('ly.newKey')); add.dataset.key = 'ly#newKey'; add.onclick = () => LayoutUI.newKey(L);
    pal.appendChild(add);
    card.appendChild(pal);
    // the grid
    const wrap = el('div', 'lywrap');
    const cv = document.createElement('canvas');
    const cs = LayoutUI.cell;
    cv.width = Math.max(1, L.w) * cs; cv.height = Math.max(1, L.h) * cs;
    cv.className = 'lycanvas';
    LayoutUI.canvas = cv;
    LayoutUI.draw(byKey);
    LayoutUI.mouse(cv, byKey);
    wrap.appendChild(cv);
    card.appendChild(wrap);
    // the selected letter's settings
    const k = byKey.get(LayoutUI.brush);
    if (k) card.appendChild(LayoutUI.keyEditor(k, L.legend.indexOf(k)));
    const ex = el('div', 'bbtns');
    const bp = el('button', 'mini', t('ly.toPrefab')); bp.dataset.key = 'ly#toPrefab'; bp.onclick = () => LayoutUI.exportAs('prefab');
    const bk = el('button', 'mini', t('ly.toKcsg')); bk.dataset.key = 'ly#toKcsg'; bk.onclick = () => LayoutUI.exportAs('kcsg');
    ex.append(bp, bk); card.appendChild(ex);
    card.appendChild(el('div', 'small dim', t('ly.help')));
  },
  describe(k) {
    const parts = [];
    if (k.thing) parts.push(k.thing + (k.stuff ? ' (' + k.stuff + ')' : '') + (+k.count > 1 ? ' ×' + k.count : ''));
    if (k.pawn) parts.push('🐾 ' + k.pawn + (+k.pawnCount > 1 ? ' ×' + k.pawnCount : ''));
    if (k.terrain) parts.push('▦ ' + k.terrain);
    if (k.roof === 'true') parts.push('⌂');
    return parts.join(' · ') || t('ly.nothing');
  },
  draw(byKey) {
    const cv = LayoutUI.canvas, g = cv.getContext('2d'), cs = LayoutUI.cell, grid = LayoutUI.grid;
    g.clearRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) {
      const ch = grid[r][c], x = c * cs, y = r * cs;
      if (LayoutUI.isEmpty(ch)) { g.fillStyle = (r + c) % 2 ? '#1d1f23' : '#23262b'; g.fillRect(x, y, cs, cs); continue; }
      const k = byKey.get(ch);
      g.fillStyle = k ? LayoutUI.color(k) : '#d33'; g.fillRect(x, y, cs, cs);
      if (k?.roof === 'true') { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, cs, cs / 3); }
      g.fillStyle = '#eee'; g.font = `${cs - 6}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, x + cs / 2, y + cs / 2 + 1);
    }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
    for (let c = 0; c <= (grid[0]?.length || 0); c++) { g.beginPath(); g.moveTo(c * cs + .5, 0); g.lineTo(c * cs + .5, cv.height); g.stroke(); }
    for (let r = 0; r <= grid.length; r++) { g.beginPath(); g.moveTo(0, r * cs + .5); g.lineTo(cv.width, r * cs + .5); g.stroke(); }
    if (LayoutUI.preview) { const p = LayoutUI.preview; g.strokeStyle = '#e8c37b'; g.lineWidth = 2; g.strokeRect(p.c0 * cs + 1, p.r0 * cs + 1, (p.c1 - p.c0 + 1) * cs - 2, (p.r1 - p.r0 + 1) * cs - 2); }
  },
  at(cv, e) { const b = cv.getBoundingClientRect(), cs = LayoutUI.cell * (b.width / cv.width); return { r: Math.floor((e.clientY - b.top) / cs), c: Math.floor((e.clientX - b.left) / cs) }; },
  inside(p) { return p.r >= 0 && p.c >= 0 && p.r < LayoutUI.grid.length && p.c < (LayoutUI.grid[0]?.length || 0); },
  // paint a line between two cells (so a fast drag leaves no gaps)
  line(a, b, ch) {
    const n = Math.max(Math.abs(b.r - a.r), Math.abs(b.c - a.c), 1);
    for (let i = 0; i <= n; i++) { const p = { r: Math.round(a.r + (b.r - a.r) * i / n), c: Math.round(a.c + (b.c - a.c) * i / n) }; if (LayoutUI.inside(p)) LayoutUI.grid[p.r][p.c] = ch; }
  },
  mouse(cv, byKey) {
    let start = null, last = null;
    cv.onmousedown = (e) => {
      const p = LayoutUI.at(cv, e); if (!LayoutUI.inside(p)) return;
      const ch = e.button === 2 ? '_' : LayoutUI.brush;
      start = last = p; LayoutUI.painting = ch;
      if (LayoutUI.tool === 'fill') { LayoutUI.fill(p, ch); start = null; LayoutUI.draw(byKey); return LayoutUI.save(); }
      if (LayoutUI.tool === 'paint') { LayoutUI.line(p, p, ch); LayoutUI.draw(byKey); }
    };
    cv.onmousemove = (e) => {
      if (!start) return;
      const p = LayoutUI.at(cv, e);
      if (LayoutUI.tool === 'paint') { LayoutUI.line(last, p, LayoutUI.painting); last = p; }
      else LayoutUI.preview = { r0: Math.max(0, Math.min(start.r, p.r)), r1: Math.min(LayoutUI.grid.length - 1, Math.max(start.r, p.r)), c0: Math.max(0, Math.min(start.c, p.c)), c1: Math.min(LayoutUI.grid[0].length - 1, Math.max(start.c, p.c)) };
      LayoutUI.draw(byKey);
    };
    const up = (e) => {
      if (!start) return;
      const p = e ? LayoutUI.at(cv, e) : last;
      if (LayoutUI.tool === 'rect' || LayoutUI.tool === 'box') LayoutUI.rect(start, p, LayoutUI.painting, LayoutUI.tool === 'box');
      start = null; LayoutUI.preview = null;
      LayoutUI.draw(byKey);
      LayoutUI.save();
    };
    cv.onmouseup = up;
    cv.onmouseleave = (e) => { if (start && LayoutUI.tool === 'paint') up(null); };
    cv.oncontextmenu = (e) => e.preventDefault();
  },
  rect(a, b, ch, outline) {
    const r0 = Math.min(a.r, b.r), r1 = Math.max(a.r, b.r), c0 = Math.min(a.c, b.c), c1 = Math.max(a.c, b.c);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      if (!LayoutUI.inside({ r, c })) continue;
      if (!outline || r === r0 || r === r1 || c === c0 || c === c1) LayoutUI.grid[r][c] = ch;
    }
  },
  fill(p, ch) {
    const g = LayoutUI.grid, from = g[p.r][p.c];
    if (from === ch) return;
    const stack = [p];
    while (stack.length) {
      const q = stack.pop();
      if (!LayoutUI.inside(q) || g[q.r][q.c] !== from) continue;
      g[q.r][q.c] = ch;
      stack.push({ r: q.r + 1, c: q.c }, { r: q.r - 1, c: q.c }, { r: q.r, c: q.c + 1 }, { r: q.r, c: q.c - 1 });
    }
  },
  rowsXml(grid) { return grid.map(r => `<li>${r.join('').replace(/ /g, '_')}</li>`).join(''); },
  async save() { return Builder.edit([{ op: 'raw', path: 'rows', value: LayoutUI.rowsXml(LayoutUI.grid) }]); },
  async resize(w, h) {
    const g = [];
    for (let r = 0; r < h; r++) { const row = LayoutUI.grid[r] || []; g.push(Array.from({ length: w }, (_, c) => row[c] ?? '_')); }
    LayoutUI.grid = g;
    return LayoutUI.save();
  },
  async newKey(L) {
    const used = new Set(L.legend.map(k => k.key));
    const key = [...LayoutUI.KEYS].find(ch => !used.has(ch));
    if (!key) return null;
    await Builder.edit([{ op: 'addItem', path: 'legend', value: '' }, { op: 'set', path: 'legend/li[last]/key', value: key }, { op: 'set', path: 'legend/li[last]/terrain', value: 'Soil' }]);
    LayoutUI.brush = key;
    return Builder.render();
  },
  keyEditor(k, i) {
    const box = el('div', 'lykey');
    const P = `legend/li[${i}]/`;
    const set = (f, v) => Builder.edit([v === '' || v == null || v === false ? { op: 'remove', path: P + f } : { op: 'set', path: P + f, value: String(v) }]);
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); box.appendChild(r); return r; };
    box.appendChild(el('h4', '', t('ly.letter', { k: k.key })));
    const key = el('input'); key.type = 'text'; key.maxLength = 1; key.value = k.key; key.style.width = '36px'; key.dataset.key = 'ly#key';
    key.onchange = async () => {
      const nk = key.value;
      if (!nk || nk === k.key || /[_ <>&"']/.test(nk) || LayoutUI.read().legend.some(x => x.key === nk)) { key.value = k.key; return; }
      LayoutUI.grid = LayoutUI.grid.map(r => r.map(ch => ch === k.key ? nk : ch));
      await Builder.edit([{ op: 'set', path: P + 'key', value: nk }, { op: 'raw', path: 'rows', value: LayoutUI.rowsXml(LayoutUI.grid) }]);
      LayoutUI.brush = nk;
    };
    row(t('ly.key'), key);
    const def = (type, f, label) => { const w = StudioEventsUI.defInput(type, k[f], (v) => set(f, v)); w.dataset.key = 'ly#' + f; row(label, w); };
    def('TerrainDef', 'terrain', t('ly.terrain'));
    def('ThingDef', 'thing', t('ly.thing'));
    def('ThingDef', 'stuff', t('ly.stuff'));
    const n = (f, label, ph) => { const x = el('input'); x.type = 'number'; x.min = '1'; x.value = k[f]; x.placeholder = ph; x.style.width = '70px'; x.dataset.key = 'ly#' + f; x.onchange = () => set(f, x.value === '1' ? '' : x.value); row(label, x); };
    n('count', t('ly.count'), '1');
    const rot = el('select'); rot.dataset.key = 'ly#rotation';
    for (const o of ['North', 'East', 'South', 'West']) rot.appendChild(opt(o, t('ly.rot.' + o)));
    rot.value = k.rotation || 'North'; rot.onchange = () => set('rotation', rot.value === 'North' ? '' : rot.value);
    row(t('ly.rotation'), rot);
    def('PawnKindDef', 'pawn', t('ly.pawn'));
    n('pawnCount', t('ly.pawnCount'), '1');
    const cb = (f, label, dflt) => { const x = el('input'); x.type = 'checkbox'; x.checked = (k[f] || dflt) === 'true'; x.dataset.key = 'ly#' + f; x.onchange = () => set(f, x.checked === (dflt === 'true') ? '' : String(x.checked)); row(label, x); };
    cb('hostile', t('ly.hostile'), 'true');
    cb('asleep', t('ly.asleep'), 'false');
    cb('roof', t('ly.roof'), 'false');
    const rm = el('button', 'mini fdel', t('ly.removeKey')); rm.dataset.key = 'ly#removeKey';
    rm.onclick = async () => {
      LayoutUI.grid = LayoutUI.grid.map(r => r.map(ch => ch === k.key ? '_' : ch));
      await Builder.edit([{ op: 'raw', path: 'rows', value: LayoutUI.rowsXml(LayoutUI.grid) }, { op: 'remove', path: `legend/li[${i}]` }]);
    };
    box.appendChild(rm);
    return box;
  },
};

// ---- export the painted place for other systems ----
// PrefabDef (the game's own prefabs, no extra mod): things by kind with positions (x, 0, z; z up from the bottom row),
// material and turn; floors as rectangles (one per run of cells in a row). Creatures can't be in a prefab.
LayoutUI.ROT = { North: 'None', East: 'Clockwise', South: 'Opposite', West: 'Counterclockwise' };
LayoutUI.toPrefab = (L, defName) => {
  const byKey = new Map(L.legend.map(k => [k.key, k]));
  const things = new Map(), floors = new Map();
  for (let r = 0; r < L.h; r++) {
    const z = L.h - 1 - r;
    let run = null;
    const flush = () => { if (run) { if (!floors.has(run.t)) floors.set(run.t, []); floors.get(run.t).push(`(${run.x0},${z},${run.x1},${z})`); run = null; } };
    for (let c = 0; c < L.w; c++) {
      const k = byKey.get(L.rows[r][c]);
      if (k?.thing) {
        const id = [k.thing, k.stuff || '', k.rotation || '', k.count || ''].join('|');
        if (!things.has(id)) things.set(id, { k, pos: [] });
        things.get(id).pos.push(`(${c}, 0, ${z})`);
      }
      const ter = k?.terrain || '';
      if (ter && run && run.t === ter && run.x1 === c - 1) run.x1 = c;
      else { flush(); if (ter) run = { t: ter, x0: c, x1: c }; }
    }
    flush();
  }
  const tx = [...things.values()].map(({ k, pos }) => `      <${k.thing}>\n        <positions>\n${pos.map(p => `          <li>${p}</li>`).join('\n')}\n        </positions>` +
    (k.stuff ? `\n        <stuff>${k.stuff}</stuff>` : '') + (k.rotation && k.rotation !== 'North' ? `\n        <relativeRotation>${LayoutUI.ROT[k.rotation]}</relativeRotation>` : '') +
    (+k.count > 1 ? `\n        <stackCountRange>${k.count}~${k.count}</stackCountRange>` : '') + `\n      </${k.thing}>`).join('\n');
  const tr = [...floors.entries()].map(([t, rects]) => `      <${t}>\n        <rects>\n${rects.map(x => `          <li>${x}</li>`).join('\n')}\n        </rects>\n      </${t}>`).join('\n');
  return `  <PrefabDef>\n    <defName>${defName}</defName>\n    <size>(${L.w},${L.h})</size>\n` + (tx ? `    <things>\n${tx}\n    </things>\n` : '') + (tr ? `    <terrain>\n${tr}\n    </terrain>\n` : '') + `  </PrefabDef>`;
};
// KCSG (Vanilla Expanded Framework): a grid of symbols per row (north row first); ThingDef_Stuff for made-of things, "." empty
LayoutUI.toKcsg = (L, defName) => {
  const byKey = new Map(L.legend.map(k => [k.key, k]));
  // KCSG symbols: Thing, Thing_Stuff, and a turn as _East / _South / _West (like the layouts of Vanilla Expanded mods)
  const sym = (k) => !k?.thing ? '.' : [k.thing, k.stuff, k.rotation && k.rotation !== 'North' ? k.rotation : ''].filter(Boolean).join('_');
  const rows = L.rows.map(r => [...r.padEnd(L.w, '_')].map(ch => sym(byKey.get(ch))).join(','));
  const ter = L.rows.map(r => [...r.padEnd(L.w, '_')].map(ch => byKey.get(ch)?.terrain || '.').join(','));
  const roof = L.rows.map(r => [...r.padEnd(L.w, '_')].map(ch => byKey.get(ch)?.roof === 'true' ? '1' : '.').join(','));   // 1 = a built roof
  return `  <KCSG.StructureLayoutDef MayRequire="OskarPotocki.VanillaFactionsExpanded.Core">\n    <defName>${defName}</defName>\n    <layouts>\n      <li>\n${rows.map(x => `        <li>${x}</li>`).join('\n')}\n      </li>\n    </layouts>\n    <terrainGrid>\n${ter.map(x => `      <li>${x}</li>`).join('\n')}\n    </terrainGrid>\n    <roofGrid>\n${roof.map(x => `      <li>${x}</li>`).join('\n')}\n    </roofGrid>\n  </KCSG.StructureLayoutDef>`;
};
LayoutUI.exportAs = async (kind) => {
  const L = LayoutUI.read(), me = Builder.node.defName;
  const name = me + (kind === 'kcsg' ? 'Kcsg' : 'Prefab');
  if ((Overview.nodes || []).some(n => n.defName === name)) { $('stLibrary').textContent = t('ly.exportExists', { d: name }); return null; }
  await Builder.addDefs('Prefabs', [kind === 'kcsg' ? LayoutUI.toKcsg(L, name) : LayoutUI.toPrefab(L, name)]);
  await Builder.afterChange(me);
  $('stLibrary').textContent = t(kind === 'kcsg' ? 'ly.exportedKcsg' : 'ly.exportedPrefab', { d: name });
  return name;
};
