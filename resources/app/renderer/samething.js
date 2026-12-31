// ONE COPPER FOR ALL THE MODS: choose several mods, see what is repeated in them (copper ore, copper ingots, tin…), say which one stays
// (one of theirs or your own). It writes a StudioSameThingDef; the game part is brain/data/studioevents/SameThings.cs, the reader brain/SameThings.cs.
'use strict';

const SAME = {
  tx: (en, es) => PX.tx(en, es),
  ORE: new Set('ore ores raw mineral minerals vein veins compacted deposit deposits nugget nuggets unrefined crude'.split(' ')), BAR: new Set('ingot ingots bar bars refined smelted lingot lingots'.split(' ')), SMALL: new Set('of the a an'.split(' ')),
  LIKE: { aluminum: 'aluminium', sulphur: 'sulfur', woods: 'wood', logs: 'log', blocks: 'block' },
  KIND: { ground: ['in the ground', 'en el suelo'], ore: ['ore', 'mena'], metal: ['item / material', 'objeto / material'], chunk: ['chunk', 'trozo'], plant: ['plant', 'planta'], building: ['building', 'edificio'], apparel: ['clothing', 'ropa'], weapon: ['weapon', 'arma'] },

  words: (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => SAME.LIKE[w] || w),
  /** "compacted copper", "copper ore", "raw copper" -> copper */
  base(label) { const w = SAME.words(label), l = w.filter(x => !SAME.ORE.has(x) && !SAME.BAR.has(x) && !SAME.SMALL.has(x)); return (l.length ? l : w).join(' '); },
  rough(x) { if (x.what !== 'item') return x.what; const w = SAME.words(x.label); return x.chunk || w.includes('chunk') ? 'chunk' : w.some(q => SAME.BAR.has(q)) ? 'metal' : w.some(q => SAME.ORE.has(q)) ? 'ore' : 'plain'; },

  /** What is repeated: [{ key, kind, base, label, main, things }] with things of two mods or more. */
  find(things) {
    const by = new Map(), per = new Map();
    for (const x of things) { x.base = SAME.base(x.label); x.kind = SAME.rough(x); const k = x.packageId + '|' + x.base; if (!per.has(k)) per.set(k, new Set()); per.get(k).add(x.kind); }
    // "copper" is the metal, unless that mod also has copper ingots and nothing called ore: then it is what they are made from
    for (const x of things) if (x.kind === 'plain') { const s = per.get(x.packageId + '|' + x.base); x.kind = s.has('metal') && !s.has('ore') ? 'ore' : 'metal'; }
    const dug = new Set(things.filter(x => x.kind === 'ground' || x.kind === 'ore').map(x => x.base)), mined = new Set(things.filter(x => x.kind === 'ground' || x.kind === 'ore' || x.stuff).map(x => x.base));
    for (const x of things) { const k = x.kind + '|' + x.base; if (!by.has(k)) by.set(k, []); if (!by.get(k).some(q => q.defName === x.defName)) by.get(k).push(x); }
    return [...by].filter(([, l]) => new Set(l.map(x => x.packageId)).size > 1 && l.some(x => x.from === 'mod')).map(([key, l]) => { const s = SAME.split(l), kind = l[0].kind, main = mined.has(l[0].base) && ['ground', 'ore', 'metal', 'chunk'].includes(kind); return { key, kind, base: l[0].base, label: s.things[0].label.toLowerCase(), main, sure: main && new Set(s.things.map(x => x.packageId)).size > 1 && (kind !== 'metal' || dug.has(l[0].base) || s.things.every(x => x.stuff)), ...s }; })
      .sort((a, b) => b.main - a.main || a.base.localeCompare(b.base) || ['ground', 'ore', 'chunk', 'metal'].indexOf(a.kind) - ['ground', 'ore', 'chunk', 'metal'].indexOf(b.kind));
  },
  /** Same name, but not the same: a rock with code of its own (an insect hidden in what looks like steel ore), or a second thing of the same mod. They are offered, not taken. */
  odd: (x, l) => { const c = (q) => (q.cls || '').replace(/^Verse\.|^RimWorld\./, '') + (q.what === 'ground' && q.code?.length ? '.' + q.code.join() : ''), n = new Map(); for (const q of l) n.set(c(q), (n.get(c(q)) || 0) + 1); const most = [...n].sort((a, b) => b[1] - a[1] || a[0].includes('.') - b[0].includes('.'))[0][0]; return c(x) !== most; },
  split(l) { const things = [], others = []; for (const x of [...l].sort((a, b) => !!b.stuff - !!a.stuff || a.defName.length - b.defName.length)) (SAME.odd(x, l) || things.some(q => q.packageId === x.packageId) ? others : things).push(x); return { things: l.filter(x => things.includes(x)), others }; },
  /** Which one stays if nobody says: mine, the game's, then the mod chosen as favourite, then the first. */
  best: (l, fav) => (l.find(x => x.packageId === fav) || l.find(x => x.from === 'mine') || l.find(x => x.from === 'game') || l[0])?.defName,

  /** Recipes that do the same once the things are one: [{ stays, repeated: [recipe] }] */
  recipes(all, groups) {
    const to = new Map(), home = new Map(); for (const g of groups) for (const x of g.things) { to.set(x.defName, g.keep); if (x.defName === g.keep) home.set(g.keep, x.packageId); }
    const m = (n) => to.get(n) || n, sig = new Map();
    for (const r of all) { if (!r.makes.some(n => to.has(n))) continue; const k = [...new Set(r.makes.map(m))].sort().join('+') + ' < ' + r.needs.map(n => [...new Set(n.split('/').map(m))].sort().join('/')).sort().join(' + '); if (!sig.has(k)) sig.set(k, []); sig.get(k).push(r); }
    const out = []; for (const l of sig.values()) { if (l.length < 2) continue; const h = home.get(m(l[0].makes.find(n => to.has(n)))), stay = l.find(r => r.packageId === h) || l[0], rep = l.filter(r => r.packageId !== stay.packageId); if (rep.length) out.push({ stays: stay, repeated: rep }); } return out;
  },

  node: () => (Overview.nodes || []).find(n => /StudioSameThingDef$/.test(n.kind || '')),
  async saved(n) {
    if (!n) return null; const e = await MORE.el(n.kind, n.defName); if (!e) return null;
    return { groups: MORE.lis(e, 'groups').map(g => ({ label: MORE.val(g, 'label'), keep: MORE.val(g, 'keep'), same: MORE.lis(g, 'same').map(x => x.textContent.trim()) })), hide: MORE.lis(e, 'hideRecipes').map(x => x.textContent.trim()) };
  },
  /** Writes it. groups: [{ label, keep, same: [] }] */
  async write(groups, hide, mods) {
    let n = SAME.node(), had = !!n; if (!n) { await Builder.create({ id: 'sameThing', cat: 'ui', icon: '🔗', label: ['one for all', 'uno para todos'], file: 'SameThings', xml: ['  <{NS}.StudioSameThingDef>\n    <defName>{P}_{N}</defName>\n    <label>{L}</label>\n  </{NS}.StudioSameThingDef>'] }, SAME.tx('one for all', 'uno para todos'), ''); n = SAME.node(); }
    const old = had ? await SAME.saved(n) : null, ops = [];
    if (old?.groups.length) ops.push({ op: 'remove', path: 'groups' }); if (old?.hide.length) ops.push({ op: 'remove', path: 'hideRecipes' });
    for (const g of groups) { ops.push({ op: 'addItem', path: 'groups' }, { op: 'set', path: 'groups/li[last]/label', value: g.label }, { op: 'set', path: 'groups/li[last]/keep', value: g.keep }); for (const s of g.same) ops.push({ op: 'addItem', path: 'groups/li[last]/same', value: s }); }
    for (const h of hide) ops.push({ op: 'addItem', path: 'hideRecipes', value: h });
    await Safety.step(SAME.tx('One for all the mods', 'Uno para todos los mods'), async () => {
      await MORE.change(n.defName, ops);
      // loaded after them, but not needed: with one of them missing the rest still works
      const all = await api.brain('installedMods').catch(() => []); for (const p of mods) { const m = all.find(x => x.packageId === p); if (m && !m.dependency && !m.optional) await AddonUI.setNeeded(m, false); }
    });
    await Overview.refresh(); return n.defName;
  },

  /** A copper of your own, with the colour and the value of one of theirs. */
  async own(g, mines) {
    const x = g.things.find(q => q.defName === g.keep) || g.things[0], metal = window.BUILD_TEMPLATES.find(q => q.id === 'metal'), num = (s) => /^[\d., ()]+$/.test(s || '') ? s : '', col = num(x.color);
    let xml = g.kind === 'ground' ? metal.xml[1].replace('{P}_Mineable{N}', '{P}_Ground{N}').replace('<label>{L} ore<', '<label>{L}<').replace(/(<mineableScatterCommonality>)[^<]*/, '$10').replace(/<mineableThing>[^<]*</, `<mineableThing>${mines || x.mines}<`) : x.stuff ? metal.xml[0].replace(/(<stuffProps>\s*<categories>)[\s\S]*?(<\/categories>)/, (m, a, b) => x.kinds.length ? a + x.kinds.map(k => `\n        <li>${k}</li>`).join('') + '\n      ' + b : m) : window.BUILD_TEMPLATES.find(q => q.id === 'resource').xml[0];
    if (col) { xml = xml.replace(/<color>\(176,141,87\)</g, `<color>${col}<`).replace(/<colorTwo>[^<]*</, `<colorTwo>${col}<`); } if (+x.value > 0) xml = xml.replace(/<MarketValue>[^<]*</, `<MarketValue>${x.value}<`);
    // (0 veins of its own: in the game it gets the veins of all the ones it takes the place of)
    const name = await Builder.create({ ...metal, id: 'metal', xml: [xml], main: 0 }, g.label, SAME.tx(`The ${g.label} of all the mods.`, `${g.label}: el de todos los mods.`));
    return name;
  },

  async makeOwn(g, st, load) {
    const made = [], mineOf = (q) => q.things.find(x => x.defName === q.keep && x.from === 'mine'); let mines = null;
    if (g.kind === 'ground') {
      // a rock of mine gives something of mine: without the other mods it would give nothing
      const x = g.things.find(q => q.defName === g.keep) || g.things[0], o = st.groups.find(q => q !== g && q.things.some(y => y.defName === x.mines)); mines = x.mines;
      if (o) { const have = mineOf(o); mines = have ? have.defName : await SAME.own(o); if (!have) made.push([o, mines]); }
    }
    made.push([g, await SAME.own(g, mines)]); const at = made.map(([q, n]) => [q.things[0].defName, q.kind, n]); await load();
    for (const [first, kind, n] of at) { const f = st.data.things.find(x => x.defName === n), to = st.groups.find(q => q.things.some(x => x.defName === first)); if (!f || !to) continue; f.kind = kind; for (const o of st.groups) if (o !== to) o.things = o.things.filter(q => q.defName !== n); to.others = to.others.filter(q => q.defName !== n); if (!to.things.some(q => q.defName === n)) to.things.push(f); to.keep = n; to.on = true; }
  },

  async pickMods(have) {
    const all = (await api.brain('installedMods').catch(() => [])).filter(m => !m.official), box = el('div', 'samebox'), q = el('input'), rows = el('div', 'samelist'), on = new Set(have);
    q.type = 'text'; q.placeholder = t('ad.search'); q.dataset.key = 'sm#modfind';
    const draw = () => { rows.innerHTML = ''; const s = q.value.trim().toLowerCase(); for (const m of all.filter(m => !s || (m.name + ' ' + m.packageId).toLowerCase().includes(s)).sort((a, b) => on.has(b.packageId) - on.has(a.packageId) || b.active - a.active)) { const l = el('label', 'samerow'), c = el('input'); c.type = 'checkbox'; c.checked = on.has(m.packageId); c.dataset.key = 'sm#m#' + m.packageId; c.onchange = () => { c.checked ? on.add(m.packageId) : on.delete(m.packageId); }; l.append(c, el('b', '', ' ' + m.name), el('span', 'small dim', ' · ' + m.packageId + (m.active ? '' : ' · ' + t('ad.inactive')))); rows.appendChild(l); } };
    q.oninput = draw; draw(); box.append(q, rows); setTimeout(() => q.focus(), 50);
    return await Builder.modal(SAME.tx('Which mods have things that are repeated?', '¿Qué mods tienen cosas repetidas?'), box, [[t('bld.cancel'), null], [SAME.tx('Use these', 'Usar estos'), 'ok', 'primary']]) ? [...on] : null;
  },

  async open() {
    if (!S.project) return null; if (!S.ready) { $('stLibrary').textContent = t('pip.building'); return null; }
    const old = await SAME.saved(SAME.node()), first = (await AddonUI.addonMods()).map(m => m.packageId);
    let mods = first; if (mods.length < 2) { mods = await SAME.pickMods(mods); if (!mods) return null; }
    const st = { mods, fav: '', groups: [], data: null, hide: new Map(), more: false }; SAME.st = st;
    const load = async () => {
      st.data = await Busy.around(SAME.tx('Reading the mods', 'Leyendo los mods'), () => api.brain('sameThings', { mods: st.mods })); const at = new Map(st.data.things.map(x => [x.defName, x])), was = st.groups;
      const keepOld = was.length ? was : (old?.groups || []).map(g => ({ label: g.label, keep: g.keep, on: true, names: [g.keep, ...g.same] }));
      const used = new Set(), out = [], found = SAME.find(st.data.things);
      for (const g of keepOld) { const names = g.names || g.things.map(x => x.defName), l = names.map(n => at.get(n) || { defName: n, label: n, mod: SAME.tx('not here now', 'ahora no está'), gone: true, packageId: '?' }), f = found.find(q => [...q.things, ...q.others].some(x => names.includes(x.defName))); if (f) f.taken = true; names.forEach(n => used.add(n)); out.push({ label: g.label, keep: g.keep, on: g.on, kind: f?.kind || l.find(x => x.kind)?.kind || 'metal', main: true, things: l, others: [...(g.others || []), ...(f?.things || []), ...(f?.others || [])].filter((x, i, a) => !names.includes(x.defName) && a.findIndex(q => q.defName === x.defName) === i) }); }
      for (const f of found) if (!f.taken) { const free = (q) => q.filter(x => !used.has(x.defName)), l = free(f.things), o = free(f.others); if (l.length && new Set([...l, ...o].map(x => x.packageId)).size > 1) out.push({ label: f.label, keep: SAME.best(l, st.fav), on: f.sure && !old, kind: f.kind, main: f.main, things: l, others: o }); }
      st.groups = out;
    };
    const box = el('div', 'samebox'), draw = () => SAME.draw(box, st, load); await load(); draw();
    const ok = await Builder.modal(SAME.tx('🔗 One for all the mods', '🔗 Uno para todos los mods'), box, [[t('bld.cancel'), null], [SAME.tx('Make them one', 'Hacer que sean uno'), 'ok', 'primary']]); if (!ok) return null;
    const go = SAME.chosen(st); if (!go.length) { $('stLibrary').textContent = SAME.tx('Nothing was ticked: nothing changed.', 'No marcaste nada: no cambió nada.'); return null; }
    const hide = SAME.recipes(st.data.recipes, go).flatMap(r => r.repeated).map(r => r.defName).filter(n => st.hide.get(n) ?? (old ? old.hide.includes(n) || !old.groups.length : true));
    const name = await Busy.around(SAME.tx('Writing it', 'Escribiéndolo'), () => SAME.write(go.map(g => ({ label: g.label, keep: g.keep, same: g.things.map(x => x.defName).filter(n => n !== g.keep) })), [...new Set(hide)], st.mods));
    await Builder.select(name); $('stLibrary').textContent = SAME.tx(`${go.length} things are one in all the mods now.`, `${go.length} cosas son ahora una en todos los mods.`); return name;
  },
  chosen: (st) => st.groups.filter(g => g.on && g.things.length > 1 && g.things.some(x => x.defName === g.keep)),

  draw(box, st, load) {
    const top = box.scrollTop; box.innerHTML = ''; const again = () => SAME.draw(box, st, load), names = new Map(st.data.things.map(x => [x.packageId, x.mod]));
    const bar = el('div', 'samebar'); bar.append(el('span', 'small', SAME.tx('Mods: ', 'Mods: ')));
    for (const m of st.mods) bar.appendChild(el('span', 'bchip on', names.get(m) || m)); bar.appendChild(MORE.btn(SAME.tx('Change the mods…', 'Cambiar los mods…'), 'sm#mods', async () => { const r = await SAME.pickMods(st.mods); if (r) { st.mods = r; await load(); again(); } }));
    bar.append(el('span', 'small', SAME.tx('  Of each thing, stays the one of ', '  De cada cosa, se queda la de ')), MORE.sel(st.fav, 'sm#fav', [['', SAME.tx('(as below)', '(como abajo)')], ['project', SAME.tx('my mod', 'mi mod')], ['ludeon.rimworld', SAME.tx('the game', 'el juego')], ...st.mods.map(m => [m, names.get(m) || m])], (v) => { st.fav = v; const mine = (x) => v === 'project' ? x.from === 'mine' : v === 'ludeon.rimworld' ? x.from === 'game' : x.packageId === v; if (v) for (const g of st.groups) { const x = g.things.find(mine); if (x) g.keep = x.defName; } again(); }));
    box.appendChild(bar);
    if (st.data.missing.length) box.appendChild(el('div', 'small bad', SAME.tx('Not installed: ', 'No instalados: ') + st.data.missing.join(', ')));
    const main = st.groups.filter(g => g.main), rest = st.groups.filter(g => !g.main);
    if (!main.length) box.appendChild(el('div', 'hint', SAME.tx('No ore or material is repeated in these mods. You can still make a group by hand.', 'Ninguna mena ni material se repite en estos mods. Aun así puedes hacer un grupo a mano.')));
    const list = el('div', 'samegroups'); main.forEach(g => list.appendChild(SAME.row(g, st, again, load))); box.appendChild(list);
    box.appendChild(MORE.btn(SAME.tx('＋ A group by hand', '＋ Un grupo a mano'), 'sm#new', async () => { const x = await SAME.pickThing(st, new Set(st.groups.filter(g => g.on).flatMap(g => g.things.map(q => q.defName)))); if (!x) return; st.groups.push({ label: x.label.toLowerCase(), keep: x.defName, on: true, kind: x.kind, main: true, things: [x], others: [] }); again(); }));
    if (rest.length) { const d = el('details'), s = el('summary', 'small', SAME.tx(`Other things with the same name (${rest.length}): plants, buildings, weapons…`, `Otras cosas con el mismo nombre (${rest.length}): plantas, edificios, armas…`)); d.open = st.more; d.ontoggle = () => { st.more = d.open; }; d.appendChild(s); rest.forEach(g => d.appendChild(SAME.row(g, st, again, load))); box.appendChild(d); }
    // recipes that do the same now
    const rep = SAME.recipes(st.data.recipes, SAME.chosen(st)); if (rep.length) {
      const d = el('div', 'samerec'); d.appendChild(el('b', '', SAME.tx('Recipes that would be repeated (ticked = hidden)', 'Recetas que quedarían repetidas (marcada = oculta)')));
      for (const r of rep) for (const x of r.repeated) { const l = el('label', 'samerow small'), c = el('input'); c.type = 'checkbox'; c.dataset.key = 'sm#r#' + x.defName; c.checked = st.hide.get(x.defName) ?? true; c.onchange = () => st.hide.set(x.defName, c.checked); l.append(c, ` ${x.label} · ${x.mod}`, el('span', 'dim', SAME.tx(` (stays: ${r.stays.label} · ${r.stays.mod})`, ` (se queda: ${r.stays.label} · ${r.stays.mod})`))); d.appendChild(l); } box.appendChild(d);
    }
    box.appendChild(el('div', 'small dim', SAME.tx('In the game, every recipe, cost, trader and rock of every mod uses the one that stays. The others do not appear; if one shows up anyway, or is in an old save, it turns into the good one. Nothing of the other mods is changed or copied.', 'En el juego, todas las recetas, costes, comerciantes y rocas de todos los mods usan la que se queda. Las otras no aparecen; si alguna sale igualmente, o está en una partida vieja, se convierte en la buena. No se cambia ni se copia nada de los otros mods.')));
    box.scrollTop = top;
  },
  row(g, st, again, load) {
    const r = el('div', 'samegroup' + (g.on ? '' : ' off')), key = 'sm#g#' + g.kind + '#' + SAME.base(g.label), head = el('label', 'samehead'), c = el('input'); c.type = 'checkbox'; c.checked = g.on; c.dataset.key = key; c.onchange = () => { g.on = c.checked; again(); };
    head.append(c, el('b', '', ' ' + g.label), el('span', 'small dim', ' · ' + (SAME.KIND[g.kind] ? SAME.tx(...SAME.KIND[g.kind]) : g.kind))); r.appendChild(head); const chips = el('div', 'samechips');
    for (const x of g.things) {
      const ch = el('label', 'samechip' + (g.keep === x.defName ? ' keep' : '')), o = el('input'), pic = el('span', 'samepic'); o.type = 'radio'; o.name = key; o.checked = g.keep === x.defName; o.dataset.key = `${key}#keep#${x.defName}`; o.onchange = () => { g.keep = x.defName; again(); };
      if (x.tex) SAME.pic(x, pic); ch.title = x.defName + (x.code?.length ? '\n' + SAME.tx('It has parts made with C# of its mod, which only that one has: ', 'Tiene partes hechas con C# de su mod, que solo tiene esa: ') + x.code.join(', ') : '');
      ch.append(o, pic, el('span', '', x.label), el('span', 'small dim', ' ' + (x.from === 'mine' ? SAME.tx('my mod', 'mi mod') : x.from === 'game' ? SAME.tx('the game', 'el juego') : x.mod) + (x.code?.length && g.keep !== x.defName ? ' ⚠' : ''))); if (g.keep === x.defName) ch.appendChild(el('span', 'small samestay', SAME.tx('stays', 'se queda')));
      ch.appendChild(MORE.btn('×', `${key}#out#${x.defName}`, (e) => { e.preventDefault(); g.things = g.things.filter(q => q !== x); g.others.push(x); if (g.keep === x.defName) g.keep = SAME.best(g.things, st.fav); again(); }, 'mini fdel')); chips.appendChild(ch);
    }
    for (const x of g.others) { const odd = SAME.odd(x, [...g.things, x]), b = MORE.btn(`＋ ${x.label} · ${x.mod}${odd ? ' ⚠' : ''}`, `${key}#in#${x.defName}`, () => { g.others = g.others.filter(q => q !== x); g.things.push(x); again(); }); b.title = x.defName + (odd ? '\n' + SAME.tx('Same name, but it works in another way (', 'El mismo nombre, pero funciona de otra manera (') + (x.code?.length ? x.code.join(', ') : x.cls) + ').' : ''); chips.appendChild(b); }
    chips.appendChild(MORE.btn(SAME.tx('＋ another thing', '＋ otra cosa'), key + '#add', async () => { const x = await SAME.pickThing(st, new Set(g.things.map(q => q.defName))); if (!x) return; for (const o of st.groups) if (o !== g) { o.things = o.things.filter(q => q.defName !== x.defName); if (o.keep === x.defName) o.keep = SAME.best(o.things, st.fav); } g.others = g.others.filter(q => q.defName !== x.defName); g.things.push(x); g.on = true; again(); }));
    if (g.kind === 'ground' && g.things.length > 1) head.appendChild(el('span', 'small dim', ' · ' + SAME.tx('as many veins as all of them together', 'tantas vetas como todas juntas')));
    if (['ground', 'ore', 'metal', 'chunk'].includes(g.kind) && !g.things.some(x => x.from === 'mine')) chips.appendChild(MORE.btn(SAME.tx('＋ make my own', '＋ hacer la mía'), key + '#own', async () => { await SAME.makeOwn(g, st, load); again(); }));
    r.appendChild(chips); return r;
  },
  async pic(x, box) { const dye = () => { if (x.color) box.style.background = Builder.cssColor(x.color); else box.remove(); };
    if (x.what === 'ground') return dye();        // the picture of a rock is a sheet with all its joints: its colour says more
    let p = await api.brain('gameTexture', { path: x.tex, max: 48 }).catch(() => null);
    if (!p) { const l = (await api.brain('pictures', { folder: x.tex, limit: 40 }).catch(() => [])).filter(q => !q.dir && !/_m$/i.test(q.path)); if (l.length) p = await api.brain('gameTexture', { path: l[l.length - 1].path, max: 48 }).catch(() => null); }     // a folder with small and big piles
    if (!p) return dye(); const i = el('img'); i.src = 'data:image/png;base64,' + p.png; box.appendChild(i); if (x.color && x.what === 'item') box.style.background = Builder.cssColor(x.color); },
  async pickThing(st, not) {
    const r = await Builder.pick(SAME.tx('Which thing is the same?', '¿Qué cosa es la misma?'), st.data.things.filter(x => !not.has(x.defName)).map(x => ({ defName: x.defName, label: x.label, color: x.color, from: { source: x.from === 'mine' ? 'project' : x.from === 'game' ? 'game' : 'mod', mod: x.mod } })));
    return r?.defName ? st.data.things.find(x => x.defName === r.defName) : null;
  },

  /** The panel of the def in the Overview. */
  async card(card, d) {
    const s = await SAME.saved(SAME.node()); card.append(MORE.btn(SAME.tx('🔗 Change it…', '🔗 Cambiarlo…'), 'sm#open', () => SAME.open(), 'mini primary')); if (!s) return;
    for (const g of s.groups) { const r = el('div', 'samerow'); r.append(el('b', '', g.label + ': '), el('code', 'small', g.keep), el('span', 'small dim', '  ← ' + g.same.join(', '))); card.appendChild(r); }
    if (s.hide.length) card.appendChild(el('div', 'small dim', SAME.tx('Repeated recipes hidden: ', 'Recetas repetidas ocultas: ') + s.hide.join(', ')));
  },
};
document.getElementById('ovSame').onclick = () => SAME.open();
