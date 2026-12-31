// THE MAKER: one machine that invents things for you, and small recipes for it (a race, a weapon set, a power...).
// A recipe is a list of LINES rolled in order; every line sees what came out before it. You can lock a line, dice one line,
// change it by hand, roll everything that is not locked, look at 12 at once, or mix two. A THEME makes some picks more
// likely, STRANGENESS opens the odd ones, BALANCE adds up what is good and bad, and the SEED gives the same result again.
//
// A recipe (MAKER.add):
//   { id, icon, t: [en, es], d: [en, es], prepare(): what must be read first, options: [...],
//     lines: [{ id, t, roll(c) -> value, show(value, c) -> element | text, edit(value, c, set) -> element, follow }],
//     points(res) -> { good, bad, text }, card(res) -> element (small, for "show me 12"), title(res) -> text,
//     mix(line, a, b, c) -> value, parents() -> [{ id, name, res }] (the game's own ones, to mix with), make(res, st) -> writes it }
//   c = { rnd, res, theme, strange (0..1), opt, pick(list, weight), int(a, b), chance(p), sample(list, n, weight) }
'use strict';

const MAKER = {
  recipes: [], st: {}, cur: null,
  add(r) { MAKER.recipes.push(r); },
  hash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; },
  newSeed() { return Math.floor(Math.random() * 1e6); },
  blank(r) { return { recipe: r.id, seed: MAKER.newSeed(), theme: '', strange: 0.25, lock: {}, turn: {}, res: {}, opt: Object.fromEntries((r.options || []).map(o => [o.id, o.def])), shelf: [], past: [] }; },
  // what a line gets to roll with: its own dice, that always fall the same way for the same seed and turn
  ctx(st, line) {
    const rnd = NameGen.rng(MAKER.hash(`${st.seed}|${line}|${st.turn[line] || 0}`));
    for (let i = 0; i < 6; i++) rnd();
    const c = {
      rnd, st, res: st.res, theme: TAGS.theme(st.theme), strange: st.strange, opt: st.opt,
      pick: (list, w) => NameGen.pickW(list.map(x => ({ x, w: Math.max(0, w ? w(x) : 1) })), rnd)?.x,
      int: (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance: (p) => rnd() < p, num: (a, b) => a + rnd() * (b - a),
    };
    c.sample = (list, n, w) => { const left = list.slice(), out = []; while (out.length < n && left.length) { const x = c.pick(left, w); if (x === undefined) break; out.push(x); left.splice(left.indexOf(x), 1); } return out; };
    return c;
  },
  // the lines of a result: a sprite may have more pieces than its recipe (clones, added ones)
  linesOf: (r, st) => r.linesFor ? r.linesFor(st) : r.lines,
  /** Rolls the lines: all that are not locked, or only one (`only`) - and those that follow the others (the description). */
  roll(r, st, only) {
    for (const l of MAKER.linesOf(r, st)) {
      if (l.keep && l.id !== only) continue;      // what was added by hand stays
      if (st.lock[l.id] && st.res[l.id] !== undefined && l.id !== only) continue;
      if (only && l.id !== only && !(l.follow && !st.lock[l.id])) continue;
      const v = l.roll(MAKER.ctx(st, l.id));
      st.res[l.id] = v === undefined ? null : v;
    }
    if (r.after) r.after(st);
    return st.res;
  },
  copy: (x) => JSON.parse(JSON.stringify(x)),
  // another result with the same locks, theme and options, from another seed
  sibling(r, st, seed) { const s = Object.assign({}, st, { seed, turn: {}, res: MAKER.copy(st.res), shelf: [], past: [] }); MAKER.roll(r, s); return s; },
  /** The child of two results: each line comes from one of them (or is mixed by the recipe); locked lines stay. */
  mix(r, st, a, b) {
    const child = Object.assign({}, st, { seed: MAKER.newSeed(), turn: {}, res: MAKER.copy(st.res) });
    for (const l of r.lines) {
      if (st.lock[l.id]) continue;
      const c = MAKER.ctx(child, l.id), va = a[l.id], vb = b[l.id];
      if (l.follow || (va === undefined && vb === undefined)) child.res[l.id] = l.roll(c) ?? null;
      else if (va === undefined || vb === undefined) child.res[l.id] = MAKER.copy((va === undefined ? vb : va) ?? null);
      else { const m = r.mix ? r.mix(l.id, MAKER.copy(va), MAKER.copy(vb), c) : undefined; child.res[l.id] = m !== undefined ? m : MAKER.copy((c.chance(0.5) ? va : vb) ?? null); }
    }
    if (r.mixMore) r.mixMore(child, a, b, MAKER.ctx(child, 'more'));
    if (r.after) r.after(child);
    return child;
  },
  // a code to write down or send: the whole result (it does not depend on which mods the other person has on)
  code(st) { return 'RMK1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ r: st.recipe, s: st.seed, t: st.theme, x: st.strange, o: st.opt, v: st.res })))); },
  fromCode(code) {
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^RMK1\./, '')))));
      const r = MAKER.recipes.find(x => x.id === o.r); if (!r || !o.v) return null;
      return Object.assign(MAKER.blank(r), { seed: o.s, theme: o.t || '', strange: +o.x || 0, opt: Object.assign(MAKER.blank(r).opt, o.o), res: o.v });
    } catch (e) { return null; }
  },

  // ================================================================ the window
  // o = { state: start from this result, target: what it is for (the card of a sprite) }
  async open(id, o = {}) {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    const r = MAKER.recipes.find(x => x.id === id) || MAKER.recipes[0];
    document.getElementById('makerWin')?.remove();
    const back = el('div', 'mkback'); back.id = 'makerWin';
    const box = el('div', 'mkwin'); back.appendChild(box); document.body.appendChild(back);
    back.tabIndex = -1; back.focus();
    back.onkeydown = (e) => { if (e.key === 'Escape' && !document.querySelector('.bmodal')) MAKER.close(); };
    MAKER.cur = r; MAKER.view = 'lines';
    box.appendChild(el('div', 'small', PX.tx('Reading what there is to pick from…', 'Leyendo de qué se puede elegir…')));
    await SENT.load();
    try { if (r.prepare) await Busy.around(PX.tx('Reading what there is to pick from', 'Leyendo de qué se puede elegir'), () => r.prepare()); }
    catch (e) { box.innerHTML = ''; box.append(el('div', 'bad', e.message)); return back; }
    if (!back.isConnected) return null;
    const key = S.project + '|' + r.id;
    if (o.state) MAKER.st[key] = o.state;
    if (!MAKER.st[key]) { MAKER.st[key] = MAKER.blank(r); if (r.init) r.init(MAKER.st[key]); MAKER.roll(r, MAKER.st[key]); }
    MAKER.s = MAKER.st[key]; MAKER.s.target = o.target || null; MAKER.taker = o.take || null; MAKER.msg = ''; MAKER.batch = MAKER.kids = null; MAKER.editing = null;
    if (r.group === 'sprite') await SPR.loadAll(MAKER.s.res);
    MAKER.draw();
    return back;
  },
  close() { document.getElementById('makerWin')?.remove(); },
  // look = also the colours and outlines of each piece (a piece that is deleted takes them with it)
  remember(look) { const s = MAKER.s; s.past.push(MAKER.copy({ seed: s.seed, turn: s.turn, res: s.res, ...(look ? { look: { tone: s.opt.tone, ink: s.opt.ink } } : {}) })); if (s.past.length > 60) s.past.shift(); },
  draw() {
    const box = document.querySelector('#makerWin .mkwin'); if (!box) return;
    const r = MAKER.cur, s = MAKER.s, top0 = box.querySelector('.mkbody')?.scrollTop || 0, top1 = box.querySelector('.mkshow')?.scrollTop || 0;
    box.innerHTML = '';
    const btn = (label, key, fn, cls, tip) => { const b = el('button', cls || '', label); b.dataset.key = 'mk#' + key; b.onclick = fn; if (tip) b.title = tip; return b; };
    // the head: which maker, theme, strangeness
    const h = el('div', 'mkhead');
    if (MAKER.recipes.length > 1 && !MAKER.taker) h.appendChild(PX.sel(MAKER.recipes.map(x => [x.id, `${x.icon} ${Builder.tx(x.t)}`]), r.id, 'mk#recipe', (v) => MAKER.open(v, { target: s.target })));
    else h.appendChild(el('b', '', `${r.icon} ${Builder.tx(r.t)}`));
    h.append(el('span', 'spacer'), btn('✕', 'close', () => MAKER.close(), 'mini'));
    const th = el('div', 'mktop');
    const themeIn = PX.txt(s.theme, PX.tx('swamp, fungus… (or nothing)', 'pantano, hongos… (o nada)'), 'mk#theme', (v) => { s.theme = v; MAKER.draw(); }, '210px');
    th.append(el('span', 'small', PX.tx('Theme', 'Tema')), themeIn);
    const dt = btn('🎲', 'themeDice', () => { const ks = Object.keys(TAGS.T); const a = ks[Math.floor(Math.random() * ks.length)], near = Object.keys(TAGS.NEAR[a] || {}); const b = Math.random() < 0.6 && near.length ? near[Math.floor(Math.random() * near.length)] : ks[Math.floor(Math.random() * ks.length)]; s.theme = [...new Set([a, b])].map(TAGS.name).join(', '); MAKER.draw(); }, 'mini', PX.tx('a theme for you', 'un tema para ti'));
    th.appendChild(dt);
    const theme = TAGS.theme(s.theme);
    const chips = el('span', 'mkchips'); [...theme].filter(([, w]) => w >= 0.5).slice(0, 6).forEach(([k]) => chips.appendChild(el('span', 'bchip', TAGS.icon(k) + ' ' + TAGS.name(k))));
    if (theme.unknown.length) chips.appendChild(el('span', 'small dim', PX.tx('not a word I know: ', 'no conozco: ') + theme.unknown.join(', ')));
    th.appendChild(chips);
    const sl = el('input'); sl.type = 'range'; sl.min = '0'; sl.max = '1'; sl.step = '0.05'; sl.value = s.strange; sl.dataset.key = 'mk#strange'; sl.style.width = '150px';
    const word = el('span', 'small dim', MAKER.strangeWord(s.strange)); sl.oninput = () => { word.textContent = MAKER.strangeWord(+sl.value); }; sl.onchange = () => { s.strange = +sl.value; MAKER.draw(); };
    th.append(el('span', 'spacer'), el('span', 'small', PX.tx('Strangeness', 'Rareza')), sl, word);
    // what it looks like stands on the right, always in sight; everything that can be changed is on the left and scrolls by itself
    const show = MAKER.view === 'lines' && r.head ? r.head(s.res, s) : null, two = !!show && !show.classList.contains('small');
    const left = two ? el('div', 'mkleft') : box; box.append(h); left.append(th);
    if (two) { const mid = el('div', 'mkmid'), right = el('div', 'mkshow'); right.appendChild(show); mid.append(left, right); box.appendChild(mid); }
    // what the recipe asks (kind of result, other mods' things...)
    if (r.options?.length) {
      const op = el('div', 'mktop mkopts');
      for (const o of r.options) {
        if (o.when && !o.when(s)) continue;
        if (o.view) { const v = o.view(s); if (v) op.append(v); continue; }
        if (o.values) op.append(el('span', 'small', Builder.tx(o.t)), PX.sel(o.values.map(v => [v[0], Builder.tx(v[1])]), String(s.opt[o.id]), 'mk#opt#' + o.id, (v) => { s.opt[o.id] = v; if (o.changed) o.changed(s); MAKER.draw(); }));
        else { const l = el('label', 'small'); l.append(PX.check(!!s.opt[o.id], 'mk#opt#' + o.id, (on) => { s.opt[o.id] = on; if (o.changed) o.changed(s); MAKER.draw(); }), ' ' + Builder.tx(o.t)); op.appendChild(l); }
      }
      left.appendChild(op);
    }
    const body = el('div', 'mkbody'); left.appendChild(body); if (show && !two) body.appendChild(show);
    if (MAKER.view === 'twelve') MAKER.twelve(body); else if (MAKER.view === 'mix') MAKER.mixView(body); else if (MAKER.view === 'more' && r.more) r.more(body, s, MAKER); else MAKER.lines(body);
    // points and the big buttons
    const pt = r.points ? r.points(s.res, s) : null;
    const foot = el('div', 'mkfoot');
    if (pt) { const p = el('span', 'mkpoints ' + (pt.cls || '')); p.dataset.key = 'mk#points'; p.append(el('b', '', PX.tx('Balance', 'Equilibrio') + ': '), `${PX.tx('good', 'bueno')} ${pt.good} / ${PX.tx('bad', 'malo')} ${pt.bad}  `, el('span', 'small dim', pt.text || '')); foot.appendChild(p); }
    foot.appendChild(el('span', 'spacer'));
    foot.append(el('span', 'small dim', PX.tx('seed', 'semilla')), PX.txt(String(s.seed), '', 'mk#seed', (v) => { MAKER.remember(); s.seed = isNaN(+v) ? MAKER.hash(v) % 1e6 : +v; s.turn = {}; MAKER.roll(r, s); MAKER.draw(); }, '70px'));
    foot.append(btn('⧉', 'code', async () => { const c = MAKER.code(s); try { await navigator.clipboard.writeText(c); } catch (e) { } MAKER.note(PX.tx('Copied: a code of this result. Paste it with 📋 here or on another PC.', 'Copiado: un código de este resultado. Pégalo con 📋 aquí o en otro PC.')); }, 'mini', PX.tx('copy a code of this result', 'copiar un código de este resultado')),
      btn('📋', 'paste', async () => { const i = el('input'); i.type = 'text'; i.style.width = '360px'; i.placeholder = 'RMK1.…'; const c = await Builder.modal(PX.tx('Paste a maker code', 'Pega un código del creador'), i, [[t('bld.create'), () => i.value, 'primary'], [t('bld.cancel'), null]]); if (c) MAKER.usePasted(c); }, 'mini', PX.tx('use a code', 'usar un código')));
    box.appendChild(foot);
    const bar = el('div', 'mkbar');
    bar.append(btn('🎲 ' + PX.tx('Roll what is not locked', 'Tirar lo que no está bloqueado'), 'roll', () => MAKER.rollAll(), 'primary'),
      btn('↶', 'undo', () => { const p = s.past.pop(); if (p) { const { look, ...q } = p; Object.assign(s, q); if (look) for (const f of ['tone', 'ink']) if (look[f]) s.opt[f] = look[f]; else delete s.opt[f]; MAKER.draw(); } }, '', PX.tx('the result before this one', 'el resultado anterior')),
      btn(MAKER.view === 'twelve' ? PX.tx('Back to the lines', 'Volver a las líneas') : '▦ ' + PX.tx('Show me 12', 'Enséñame 12'), 'twelve', () => { MAKER.view = MAKER.view === 'twelve' ? 'lines' : 'twelve'; MAKER.batch = null; MAKER.draw(); }),
      btn('⭐ ' + PX.tx('Keep', 'Guardar'), 'keep', () => { s.shelf.push({ name: r.title(s.res), res: MAKER.copy(s.res) }); MAKER.note(PX.tx('Kept: you can mix it with another one.', 'Guardado: puedes mezclarlo con otro.')); }, '', PX.tx('keep this one for later or for mixing', 'guardar este para luego o para mezclar')),
      btn(MAKER.view === 'mix' ? PX.tx('Back to the lines', 'Volver a las líneas') : '⚭ ' + PX.tx('Mix two', 'Mezclar dos'), 'mix', () => { MAKER.view = MAKER.view === 'mix' ? 'lines' : 'mix'; MAKER.draw(); }));
    if (r.more && !MAKER.taker) bar.appendChild(btn(MAKER.view === 'more' ? PX.tx('Back to the lines', 'Volver a las líneas') : Builder.tx(r.moreT), 'more', () => { MAKER.view = MAKER.view === 'more' ? 'lines' : 'more'; MAKER.draw(); }));
    bar.append(el('span', 'spacer'), btn('✔ ' + (MAKER.taker ? PX.tx('USE THIS ONE', 'USAR ESTE') : PX.tx('MAKE IT', 'HACERLO')), 'make', () => MAKER.make(), 'primary mkmake'));
    box.append(bar, Object.assign(el('div', 'small mknote', MAKER.msg || ''), { id: 'mkNote' }));
    body.scrollTop = top0; const rt = box.querySelector('.mkshow'); if (rt) rt.scrollTop = top1;
  },
  /** The room for pictures in the column on the right: [width, height]. */
  room: () => [Math.max(260, Math.round((window.innerWidth - 40) * 0.44) - 44), Math.max(240, window.innerHeight - 330)],
  strangeWord(x) { return x < 0.15 ? PX.tx('could be in the game', 'podría ser del juego') : x < 0.4 ? PX.tx('a bit special', 'algo especial') : x < 0.65 ? PX.tx('odd', 'raro') : x < 0.9 ? PX.tx('very odd', 'muy raro') : PX.tx('what is this thing', '¿qué es esto?'); },
  note(msg) { MAKER.msg = msg; const n = document.getElementById('mkNote'); if (n) n.textContent = msg; },
  rollAll() { const r = MAKER.cur, s = MAKER.s; MAKER.msg = ''; if (MAKER.view === 'twelve') { MAKER.batch = null; MAKER.draw(); return; } MAKER.view = 'lines'; MAKER.remember(); s.seed = MAKER.newSeed(); s.turn = {}; MAKER.roll(r, s); MAKER.draw(); },
  usePasted(code) {
    const n = MAKER.fromCode(code); if (!n) { MAKER.note(PX.tx('That is not a maker code.', 'Eso no es un código del creador.')); return false; }
    const go = () => { MAKER.remember(); Object.assign(MAKER.s, { seed: n.seed, theme: n.theme, strange: n.strange, opt: n.opt, res: n.res, turn: {} }); MAKER.view = 'lines'; MAKER.draw(); };
    if (n.recipe !== MAKER.cur.id) MAKER.open(n.recipe).then(go); else go();
    return true;
  },
  // ---- the lines
  lines(body) {
    const r = MAKER.cur, s = MAKER.s;
    for (const l of MAKER.linesOf(r, s)) {
      if (l.hidden || (l.when && !l.when(s))) continue;
      const gone = !!l.gone?.(s), row = el('div', 'mkline' + (s.lock[l.id] && !gone ? ' locked' : '') + (gone ? ' gone' : '') + (l.keep ? ' extra' : '')); row.dataset.line = l.id;
      row.appendChild(el('span', 'mklab', Builder.tx(l.t)));
      const v = el('div', 'mkval'), c = MAKER.ctx(s, l.id);
      const shown = l.show ? l.show(s.res[l.id], c) : String(s.res[l.id] ?? '—');
      if (shown instanceof Node) v.appendChild(shown); else v.textContent = shown || '—';
      row.appendChild(v);
      const b = el('span', 'mkbtns');
      const mk = (txt, key, fn, tip, on) => { const x = el('button', 'mini' + (on ? ' active' : ''), txt); x.dataset.key = `mk#${key}#${l.id}`; x.title = tip; x.onclick = fn; b.appendChild(x); };
      if (l.tools) l.tools(s, mk); if (gone) { row.appendChild(b); body.appendChild(row); continue; }
      if (l.edit) mk('✎', 'edit', () => { MAKER.editing = MAKER.editing === l.id ? null : l.id; MAKER.draw(); }, PX.tx('change it by hand', 'cambiarlo a mano'), MAKER.editing === l.id);
      if (!l.keep) mk(s.lock[l.id] ? '🔒' : '🔓', 'lock', () => { s.lock[l.id] = !s.lock[l.id]; MAKER.draw(); }, PX.tx('lock: keep it when rolling', 'bloquear: se queda al tirar'), s.lock[l.id]);
      mk('🎲', 'dice', () => { MAKER.remember(); s.turn[l.id] = (s.turn[l.id] || 0) + 1; MAKER.roll(r, s, l.id); MAKER.draw(); }, PX.tx('roll only this line', 'tirar solo esta línea'));
      row.appendChild(b); body.appendChild(row);
      if (l.edit && MAKER.editing === l.id) {
        const ed = el('div', 'mkedit');
        // a value changed by hand is kept (locked) when the rest is rolled
        const set = (val) => { MAKER.remember(); s.res[l.id] = val; s.lock[l.id] = true; if (r.after) r.after(s); for (const f of r.lines) if (f.follow && !s.lock[f.id]) s.res[f.id] = f.roll(MAKER.ctx(s, f.id)) ?? null; MAKER.draw(); };
        ed.appendChild(l.edit(s.res[l.id], c, set)); body.appendChild(ed);
      }
    }
    if (r.adder) { const a = r.adder(s); if (a) body.appendChild(a); }
  },
  // ---- twelve at once
  twelve(body) {
    const r = MAKER.cur, s = MAKER.s;
    if (!MAKER.batch) MAKER.batch = Array.from({ length: 12 }, () => MAKER.sibling(r, s, MAKER.newSeed()));
    body.appendChild(el('div', 'small dim', PX.tx('Click the one you like: it becomes the one you work on. The locked lines are the same in all of them.', 'Haz clic en el que te guste: pasa a ser el que trabajas. Las líneas bloqueadas son iguales en todos.')));
    const g = el('div', 'mkgrid');
    MAKER.batch.forEach((x, i) => { const c = el('div', 'mkcard'); c.dataset.key = 'mk#card#' + i; c.appendChild(r.card(x.res, x)); c.onclick = () => { MAKER.remember(); s.seed = x.seed; s.turn = {}; s.res = x.res; MAKER.view = 'lines'; MAKER.batch = null; MAKER.draw(); }; g.appendChild(c); });
    body.appendChild(g);
  },
  // ---- mix two: two parents (this one, the kept ones, the game's own) and their children
  mixView(body) {
    const r = MAKER.cur, s = MAKER.s;
    const all = [{ id: '@now', name: PX.tx('this one', 'este') + ': ' + r.title(s.res), res: s.res }, ...s.shelf.map((x, i) => ({ id: '@' + i, name: '⭐ ' + x.name, res: x.res })), ...(r.parents ? r.parents(s) : [])];
    MAKER.mixA = all.some(x => x.id === MAKER.mixA) ? MAKER.mixA : '@now'; MAKER.mixB = all.some(x => x.id === MAKER.mixB) ? MAKER.mixB : (all[1] || all[0]).id;
    const row = el('div', 'whrow');
    const sel = (k) => PX.sel(all.map(x => [x.id, x.name]), MAKER[k], 'mk#' + k, (v) => { MAKER[k] = v; MAKER.kids = null; MAKER.draw(); });
    row.append(sel('mixA'), el('b', '', ' ⚭ '), sel('mixB'));
    const go = el('button', 'primary', PX.tx('Six children', 'Seis hijos')); go.dataset.key = 'mk#mixGo'; go.onclick = () => { MAKER.kids = null; MAKER.draw(); }; row.appendChild(go);
    body.append(el('div', 'small dim', PX.tx('Every child takes some lines from one parent and some from the other. Click one to work on it.', 'Cada hijo toma unas líneas de un padre y otras del otro. Haz clic en uno para trabajar en él.')), row);
    const A = all.find(x => x.id === MAKER.mixA), B = all.find(x => x.id === MAKER.mixB);
    if (!MAKER.kids) MAKER.kids = Array.from({ length: 6 }, () => MAKER.mix(r, s, A.res, B.res));
    const g = el('div', 'mkgrid');
    MAKER.kids.forEach((x, i) => { const c = el('div', 'mkcard'); c.dataset.key = 'mk#kid#' + i; c.appendChild(r.card(x.res, x)); c.onclick = () => { MAKER.remember(); s.seed = x.seed; s.turn = {}; s.res = x.res; MAKER.view = 'lines'; MAKER.kids = null; MAKER.draw(); }; g.appendChild(c); });
    body.appendChild(g);
  },
  // ---- the list of makers (the 🎲 Makers button)
  menu(anchor) {
    Builder.closeMenus();
    const m = el('div', 'bmenu mkmenu'); m.id = 'mkMenu'; const list = el('div', 'bmitems'); m.appendChild(list);
    const item = (icon, name, text, key, fn) => { const b = el('div', 'bmitem'); b.dataset.maker = key; b.innerHTML = `<span class="bmi">${icon}</span><span><b>${esc(name)}</b><br><span class="small">${esc(text)}</span></span>`; b.onclick = () => { Builder.closeMenus(); fn(); }; list.appendChild(b); };
    item('✨', PX.tx('Invent a mod with me', 'Inventa un mod conmigo'), PX.tx('One theme through all the makers: a people, their land, animal, weapons, illness, ruin and story, tied together. You choose from cards.', 'Un tema por todos los creadores: un pueblo, su tierra, su animal, sus armas, una enfermedad, una ruina y una historia, unidos entre sí. Tú eliges entre cartas.'), 'invent', () => INV.open());
    for (const r of MAKER.recipes.filter(x => !x.group)) item(r.icon, Builder.tx(r.t), Builder.tx(r.d || ['', '']), r.id, () => MAKER.open(r.id));
    item('🧩', PX.tx('Sprite maker', 'Creador de sprites'), PX.tx('Guns, blades, animals, plants, materials… built with shapes, like the pictures of the game.', 'Armas, animales, plantas, materiales… hechos con formas, como las imágenes del juego.'), 'sprites', () => SPR.choose());
    item('📚', PX.tx('Sprite library', 'Biblioteca de sprites'), PX.tx('Ready-made guns, animals, heads, clothes, furniture… to start from. Everything in them can be changed.', 'Armas, animales, cabezas, ropa, muebles… ya hechos para empezar. Todo se puede cambiar.'), 'library', () => SLIB.open());
    item('🖌', PX.tx('Picture mixer (your own drawings)', 'Mezclador de dibujos (los tuyos)'), PX.tx('You draw some heads, bodies, horns…; it puts them together, with the colours you want, seen from three sides.', 'Tú dibujas unas cabezas, cuerpos, cuernos…; él las junta, con los colores que quieras, vistas desde tres lados.'), 'mixer', () => MAKER.open('spr_mixcreature'));
    item('✍', PX.tx('Sentence maker', 'Creador de frases'), PX.tx('Descriptions, backstories, letters, book titles, speech - in English and Spanish at once.', 'Descripciones, trasfondos, cartas, títulos de libros, diálogos - en inglés y español a la vez.'), 'sentences', () => SENT.open());
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
    setTimeout(() => document.addEventListener('mousedown', Builder.outside), 0);
    return m;
  },
  // ---- make it: normal things in the mod, one step for Undo
  async make() {
    const r = MAKER.cur, s = MAKER.s;
    if (MAKER.working) return null;
    // opened from "Invent a mod with me": it writes the result, together with what ties it to the rest
    if (MAKER.taker) { const f = MAKER.taker, res = MAKER.copy(s.res); MAKER.taker = null; MAKER.close(); MAKER.msg = ''; return f(res, s); }
    MAKER.working = true;
    const b = document.querySelector('[data-key="mk#make"]'); if (b) b.disabled = true;
    try {
      const made = await Busy.around(PX.tx('Writing it into your mod', 'Escribiéndolo en tu mod'), () => Safety.step(t('sf.make', { name: r.title(s.res) }), () => r.make(MAKER.copy(s.res), s)));
      if (made && r.finish) { MAKER.close(); MAKER.msg = ''; await r.finish(made, s); return made; }
      if (made) { MAKER.close(); MAKER.msg = ''; WS.show('overview'); await Builder.select(made); $('stLibrary').textContent = PX.tx(`Made: ${r.title(s.res)}. Change it here like anything else; one Undo removes it all.`, `Hecho: ${r.title(s.res)}. Cámbialo aquí como todo lo demás; un solo Deshacer lo quita entero.`); }
      return made;
    } catch (e) { MAKER.note(e.message); throw e; } finally { MAKER.working = false; const bb = document.querySelector('[data-key="mk#make"]'); if (bb) bb.disabled = false; }
  },
};

// a window of another size: the pictures on the right are drawn again to fit
window.addEventListener('resize', () => { clearTimeout(MAKER.sizing); MAKER.sizing = setTimeout(() => { if (document.querySelector('#makerWin .mkshow') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) MAKER.draw(); }, 250); });

document.getElementById('ovMaker').onclick = (e) => MAKER.menu(e.currentTarget);
