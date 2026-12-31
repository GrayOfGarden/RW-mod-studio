// A DICE NEXT TO EVERY FIELD of the normal panel: a value that makes sense for that kind of thing. The brain reads what the
// game's own defs of the same kind say in that field (mods only when the game has too few) and the dice picks between the
// weak and the strong ones. Click = a usual one; right click = weak / usual / strong / anything, with the numbers.
// And the ✍ button of the sentence maker next to every description.
'use strict';

const FieldDice = {
  cache: new Map(),
  // only fields where a random value means something
  can(node) {
    if (!node || !['leaf', 'entry'].includes(node.kind) || !node.path || /(^|\/)(defName|label|description|texPath|graphicClass|thingClass|x|y|altitudeLayer|uiOrder|order|index|key)$/i.test(node.path) || /Path$|Class$|color/i.test(node.name || '')) return false;
    return ['int', 'float'].includes(node.vk) || node.kind === 'entry' || (node.vk === 'enum' && (node.options || []).length > 1);
  },
  // verbs/li[0]/range -> the same; comps/li[2]/x -> comps/li[@Class]/x, so other defs are asked for the same component
  path(node) {
    const parts = node.path.split('/'); let cur = '';
    return parts.map(p => { cur = cur ? cur + '/' + p : p; if (!/^li\[\d+\]$/.test(p)) return p; const e = BodyNodes.at ? BodyNodes.at(cur) : null; const c = e?.getAttribute?.('Class'); return c ? `li[@${c}]` : p; }).join('/');
  },
  async values(node) {
    const type = Builder.node?.kind || 'ThingDef', path = FieldDice.path(node), key = type + '|' + path + '|' + Builder.node?.defName;
    if (!FieldDice.cache.has(key)) FieldDice.cache.set(key, api.brain('valuesOf', { type, path, defName: Builder.node?.defName }).catch(() => null));
    return FieldDice.cache.get(key);
  },
  nice(v, whole) { if (whole) return String(Math.round(v)); const a = Math.abs(v); const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3; return String(+v.toFixed(d)); },
  /** A value: how = weak | usual | strong | any. Numbers are picked between real ones, so they keep the shape of the game's. */
  roll(v, node, how = 'usual', rnd = Math.random) {
    if (!v) return null;
    const span = { weak: [0.02, 0.25], usual: [0.2, 0.8], strong: [0.75, 0.97], any: [0, 1] }[how], q = span[0] + rnd() * (span[1] - span[0]);
    const words = (v.words || []).filter(w => node.vk !== 'enum' || (node.options || []).includes(w.t));
    if (v.count >= 3 && node.vk !== 'enum') {
      const n = v.nums, i = q * (n.length - 1), a = n[Math.floor(i)], b = n[Math.min(n.length - 1, Math.floor(i) + 1)];
      return FieldDice.nice(a + (b - a) * rnd(), v.whole || node.vk === 'int');
    }
    if (words.length) return NameGen.pickW(words.map(w => ({ t: w.t, w: how === 'any' ? 1 : w.n })), rnd).t;
    if (node.vk === 'enum') return node.options[Math.floor(rnd() * node.options.length)];
    // nothing to compare with: around the value it has
    const cur = parseFloat(node.value ?? node.inherited ?? node.def); if (!isFinite(cur) || cur === 0) return null;
    return FieldDice.nice(cur * ({ weak: 0.6, usual: 0.85, strong: 1.3, any: 0.5 }[how] + rnd() * 0.3 * (how === 'any' ? 4 : 1)), node.vk === 'int');
  },
  button(view, node) {
    const b = el('button', 'fx mini fdice', '🎲'); b.dataset.dice = node.path;
    b.title = PX.tx('A value that makes sense for this kind of thing (right click: weak, strong…)', 'Un valor con sentido para este tipo de cosa (clic derecho: flojo, fuerte…)');
    const put = async (how) => { const v = await FieldDice.values(node), x = FieldDice.roll(v, node, how); if (x === null) { $('stLibrary').textContent = PX.tx('Nothing in the game to compare this with.', 'No hay nada en el juego con lo que comparar esto.'); return; } $('stLibrary').textContent = `${node.name}: ${x}` + (v?.count >= 3 ? `  (${PX.tx('the game', 'el juego')}: ${v.low} … ${v.mid} … ${v.high})` : ''); return view.commit(node, x); };
    b.onclick = () => put('usual');
    b.onmouseenter = async () => { const v = await FieldDice.values(node); if (v?.count >= 3) b.title = `${PX.tx('In the game', 'En el juego')}: ${v.low} … ${v.mid} … ${v.high}  (${v.count})\n${PX.tx('Click: a usual one. Right click: weak, strong…', 'Clic: uno normal. Clic derecho: flojo, fuerte…')}`; };
    b.oncontextmenu = async (e) => {
      e.preventDefault(); const v = await FieldDice.values(node); Builder.closeMenus();
      const m = el('div', 'bmenu'), l = el('div', 'bmitems'); m.appendChild(l);
      for (const [how, name] of [['weak', PX.tx('a weak one', 'uno flojo')], ['usual', PX.tx('a usual one', 'uno normal')], ['strong', PX.tx('a strong one', 'uno fuerte')], ['any', PX.tx('anything', 'cualquiera')]]) { const i = el('div', 'bmitem', '🎲 ' + name + (v?.count >= 3 ? `  (${{ weak: v.min + ' … ' + v.low, usual: v.low + ' … ' + v.high, strong: v.high + ' … ' + v.max, any: v.min + ' … ' + v.max }[how]})` : '')); i.dataset.how = how; i.onclick = () => { Builder.closeMenus(); put(how); }; l.appendChild(i); }
      document.body.appendChild(m); const r = b.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 280) + 'px'; m.style.top = Math.min(r.bottom + 2, innerHeight - 170) + 'px';
      setTimeout(() => document.addEventListener('mousedown', Builder.outside), 0);
    };
    return b;
  },
  // the ✍ button of a description: a text from the sentence maker, English in the def and Spanish in the translation
  sentence(defName) {
    const b = el('button', 'mini loclang lldesc', '✍'); b.dataset.key = 'sentence'; b.title = PX.tx('Sentence maker: a description for this', 'Creador de frases: una descripción para esto');
    b.onclick = () => {
      const label = Builder.desc?.root ? (FormView.find(Builder.desc.root, 'label')?.value || defName) : defName, [en, es] = RACE.plural(label);
      return SENT.open({ kind: SENT.kindOf(Builder.node?.kind, Builder.kind), vars: { L: label, Ls: [en, es] }, onPick: (s) => FieldDice.writeText(defName, 'description', s) });
    };
    return b;
  },
  async writeText(defName, field, s) { await Safety.step(PX.tx('Description', 'Descripción'), async () => { await Builder.edit([{ op: 'set', path: field, value: s.en }]); await SENT.setSpanish({ [`${defName}.${field}`]: s.es }); }); return true; },
};
{
  const row0 = FormView.row;
  FormView.row = function (node, path) {
    const r = row0.call(this, node, path);
    if (this.edit && FieldDice.can(node) && Builder.node && r.isConnected !== undefined) r.insertBefore(FieldDice.button(this, node), r.querySelector(':scope > .fdel'));
    return r;
  };
}

// ================================================================ pools: tags, goes with, never with, the odds, learning
const POOLMORE = {
  open: new Set(),
  list: (li, f) => PX.kids(PX.child(li, f)).map(x => x.textContent.trim()).filter(Boolean),
  // everything another entry can call this one
  names(li) { return [PX.val(li, 'def'), PX.val(li, 'text'), PX.val(li, 'pool'), ...POOLMORE.list(li, 'tags')].filter(Boolean).map(s => s.toLowerCase()); },
  setList(P, f, values) { return Builder.edit(values.length ? [{ op: 'raw', path: P + f, value: values.map(v => `<li>${Builder.xmlEsc(v)}</li>`).join('') }] : [{ op: 'remove', path: P + f }]); },
  // how an entry fits with what came out (the same rule as Pools.cs)
  fit(li, had) {
    let f = 1; const me = POOLMORE.names(li), low = (e, k) => POOLMORE.list(e, k).map(s => s.toLowerCase()), hit = (l, n) => l.some(x => n.includes(x));
    for (const h of had) {
      const other = POOLMORE.names(h);
      if (hit(low(li, 'neverWith'), other) || hit(low(h, 'neverWith'), me)) return 0;
      if (hit(low(li, 'goesWith'), other)) f *= +(PX.val(li, 'goesFactor') || 3); else if (hit(low(h, 'goesWith'), me)) f *= +(PX.val(h, 'goesFactor') || 3);
    }
    return f;
  },
  /** One roll of the pool in the Studio: the entries that came out. */
  rollOnce(x, rnd = Math.random) {
    const lis = PX.kids(PX.child(x, 'entries')).filter(li => +(PX.val(li, 'weight') || 1) > 0);
    const [a, b] = (PX.val(x, 'picks') || '1').split('~').map(Number), n = isNaN(b) ? (a || 1) : a + Math.floor(rnd() * (b - a + 1)), unique = PX.val(x, 'unique') !== 'false', out = [];
    let open = lis.slice();
    for (let k = 0; k < n && open.length; k++) {
      const w = open.map(li => ({ li, w: +(PX.val(li, 'weight') || 1) * POOLMORE.fit(li, out) })).filter(q => q.w > 0); if (!w.length) break;
      const p = NameGen.pickW(w, rnd).li; out.push(p);
      // "every ..." and pools inside can come again (another member), like in the game
      if (unique && !['source', 'pool'].includes(POOLUI.kindOf(p))) open = open.filter(li => li !== p);
    }
    return out;
  },
  label(li) {
    const k = POOLUI.kindOf(li);
    return k === 'source' ? Builder.tx(POOLUI.SRC_T[PX.val(li, 'source')] || ['?', '?']) : k === 'number' ? PX.val(li, 'number') : k === 'color' ? PX.val(li, 'color') : k === 'palette' ? PX.kids(PX.child(li, 'colors')).map(c => c.textContent.trim()).join(' ') : k === 'effect' ? t('pr.k.' + (PX.val(PX.child(li, 'effect'), 'kind') || 'Damage')) : k === 'pool' ? '🎲 ' + PX.val(li, 'pool') : PX.val(li, 'text') || PX.val(li, 'def') || '?';
  },
  // B3: roll it 1,000 times and count
  odds(x, times = 1000) {
    const lis = PX.kids(PX.child(x, 'entries')), n = new Map(lis.map(li => [li, 0])); let empty = 0, less = 0;
    const want = +(PX.val(x, 'picks') || '1').split('~')[0] || 1;
    for (let i = 0; i < times; i++) { const o = POOLMORE.rollOnce(x); if (!o.length) empty++; else if (o.length < want) less++; for (const li of new Set(o)) n.set(li, n.get(li) + 1); }
    return { rows: lis.map(li => ({ li, label: POOLMORE.label(li), n: n.get(li), share: n.get(li) / times })), empty, less, times };
  },
  oddsTable(x) {
    const o = POOLMORE.odds(x), tb = el('table', 'odds'), max = Math.max(0.001, ...o.rows.map(r => r.share));
    for (const r of o.rows.slice().sort((a, b) => b.n - a.n)) { const tr = el('tr', r.n ? '' : 'never'), b = el('div', 'bar'); b.style.width = Math.round(180 * r.share / max) + 'px'; const c = el('td'); c.appendChild(b); tr.append(el('td', '', r.label), el('td', '', r.n ? (r.share * 100).toFixed(r.share < 0.1 ? 1 : 0) + ' %' : PX.tx('never', 'nunca')), c); tb.appendChild(tr); }
    const box = el('div'); box.appendChild(tb);
    const never = o.rows.filter(r => !r.n).length;
    box.appendChild(el('div', 'small dim', PX.tx(`Rolled ${o.times} times.`, `Tirado ${o.times} veces.`) + (never ? ' ' + PX.tx(`${never} never came out: too light, or something always keeps it away.`, `${never} no han salido nunca: pesan muy poco, o algo los aparta siempre.`) : '') + (o.less ? ' ' + PX.tx(`${o.less} rolls gave fewer picks than asked (the "never with" left nothing).`, `${o.less} tiradas dieron menos de lo pedido (los "nunca con" no dejaron nada).`) : '')));
    return box;
  },
  // the tags of an entry, read from its name, its description and what it is
  async readTags(li) {
    const def = PX.val(li, 'def'), text = PX.val(li, 'text'), src = PX.val(li, 'source'), eff = PX.child(li, 'effect');
    let more = '';
    if (def) { try { const r = await api.brain('searchDefs', { query: def, type: PX.val(li, 'type') || undefined, limit: 20 }); const hit = r.find(q => q.defName === def); if (hit) { const xml = await api.brain('defSource', { file: hit.file, line: hit.line }).catch(() => ''); more = (hit.label || '') + ' ' + ((/<description>([^<]*)/.exec(xml || '') || [])[1] || '').split(/(?<=[.!?])\s/)[0]; } } catch (e) { } }
    return TAGS.of((def || '').replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'), text, src && src !== 'None' ? src : '', eff ? PX.val(eff, 'kind') : '', more).slice(0, 6);
  },
  links(li, P, key) {
    const r = el('div', 'pllinks'), tags = POOLMORE.list(li, 'tags'), join = (l) => l.join(', '), cut = (s) => [...new Set(s.split(/[,;]+/).map(q => q.trim()).filter(Boolean))];
    r.append(el('span', 'small dim', '🏷 ' + PX.tx('tags', 'etiquetas')), PX.txt(join(tags), PX.tx('fire, scary', 'fuego, terror'), `${key}#tags`, (v) => POOLMORE.setList(P, 'tags', cut(v)), '130px'));
    const rd = el('button', 'mini', PX.tx('read', 'leer')); rd.dataset.key = `${key}#readTags`; rd.title = PX.tx('fill them by reading its name and description', 'rellenarlas leyendo su nombre y descripción'); rd.onclick = async () => { const l = await POOLMORE.readTags(li); if (l.length) return POOLMORE.setList(P, 'tags', [...new Set([...tags, ...l])]); $('stLibrary').textContent = PX.tx('Nothing I recognise: write them yourself.', 'Nada que reconozca: escríbelas tú.'); };
    r.append(rd, el('span', 'small dim', '💞 ' + PX.tx('goes with', 'va bien con')), PX.txt(join(POOLMORE.list(li, 'goesWith')), PX.tx('a tag or a name', 'etiqueta o nombre'), `${key}#goes`, (v) => POOLMORE.setList(P, 'goesWith', cut(v)), '130px'),
      el('span', 'small dim', '×'), PX.num(PX.val(li, 'goesFactor'), '3', `${key}#goesF`, (v) => PX.set(P + 'goesFactor', v), '45px'), el('span', 'small dim', '🚫 ' + PX.tx('never with', 'nunca con')), PX.txt(join(POOLMORE.list(li, 'neverWith')), '', `${key}#never`, (v) => POOLMORE.setList(P, 'neverWith', cut(v)), '130px'));
    return r;
  },
  // B4: sets you like, one per line -> weights and who goes with whom
  learnSets(lines) {
    const sets = lines.map(l => [...new Set(l.split(/[,;\t]+/).map(s => s.trim()).filter(Boolean))]).filter(s => s.length), n = new Map(), pair = new Map(), N = sets.length;
    for (const s of sets) for (const a of s) { n.set(a, (n.get(a) || 0) + 1); for (const b of s) if (a !== b) pair.set(a + '\u0001' + b, (pair.get(a + '\u0001' + b) || 0) + 1); }
    const items = [...n].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, c]) => {
      const goes = [], never = [];
      for (const [o, c2] of n) { if (o === k) continue; const p = pair.get(k + '\u0001' + o) || 0, exp = c * c2 / N; if (p >= 2 && p > exp * 1.35) goes.push([o, p / exp]); else if (!p && exp >= 1.5) never.push([o, exp]); }
      return { k, w: c, goes: goes.sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q[0]), never: never.sort((a, b) => b[1] - a[1]).slice(0, 4).map(q => q[0]) };
    });
    const sizes = sets.map(s => s.length).sort((a, b) => a - b);
    return { items, picks: sizes.length ? [sizes[Math.floor(sizes.length * 0.15)], sizes[Math.floor((sizes.length - 1) * 0.85)]] : [1, 1], sets: N };
  },
  async learnWindow(base) {
    const body = el('div', 'bform'), a = el('textarea'); a.dataset.key = 'pl#learnText'; a.style.width = '560px'; a.style.height = '190px'; a.spellcheck = false;
    a.placeholder = PX.tx('One example per line, its things separated by commas:\nTough, Brawler, Masochist\nKind, Pretty, Optimist', 'Un ejemplo por línea, sus cosas separadas por comas:\nTough, Brawler, Masochist\nKind, Pretty, Optimist');
    body.append(el('div', 'small', PX.tx('Write sets you like. It learns how often each thing appears, which ones you put together, and which never.', 'Escribe conjuntos que te gusten. Aprende cada cuánto aparece cada cosa, cuáles pones juntas y cuáles nunca.')), a);
    const ty = PX.sel([...POOLUI.TYPES.filter(Boolean).map(q => [q, q]), ['', PX.tx('only words', 'solo palabras')]], 'GeneDef', 'pl#learnType', () => { });
    const x = el('button', 'mini', PX.tx('take the game\'s xenotypes', 'coger los xenotipos del juego')); x.dataset.key = 'pl#learnXeno'; x.onclick = async () => { const b = await api.brain('geneBook'); a.value = b.xenotypes.filter(q => q.from?.source === 'game' && q.genes.length > 2).map(q => q.genes.join(', ')).join('\n'); };
    const r = el('div', 'whrow'); r.append(el('span', 'small', PX.tx('they are', 'son')), ty, x); body.appendChild(r);
    const ok = await Builder.modal('📚 ' + PX.tx('Learn from examples', 'Aprender de ejemplos'), body, [[PX.tx('Learn', 'Aprender'), () => ({ lines: a.value.split('\n'), type: ty.value }), 'primary'], [t('bld.cancel'), null]]);
    return ok ? POOLMORE.applyLearned(base, ok.lines, ok.type) : null;
  },
  async applyLearned(base, lines, type) {
    const L = POOLMORE.learnSets(lines); if (!L.items.length) return null;
    const q = Builder.xmlEsc, ul = (f, l) => l.length ? `<${f}>${l.map(k => `<li>${q(k)}</li>`).join('')}</${f}>` : '';
    await Builder.edit([{ op: 'raw', path: base + 'entries', value: L.items.map(i => `<li><weight>${i.w}</weight>${type ? `<type>${type}</type><def>${q(i.k)}</def>` : `<text>${q(i.k)}</text>`}${ul('goesWith', i.goes)}${ul('neverWith', i.never)}</li>`).join('') }, { op: 'set', path: base + 'picks', value: L.picks[0] === L.picks[1] ? String(L.picks[0]) : L.picks.join('~') }]);
    $('stLibrary').textContent = PX.tx(`Learned from ${L.sets} examples: ${L.items.length} things.`, `Aprendido de ${L.sets} ejemplos: ${L.items.length} cosas.`);
    return L;
  },
};
{
  const entry0 = POOLUI.entryRow, editor0 = POOLUI.editor;
  POOLUI.entryRow = function (li, P, key) {
    const r = entry0.call(POOLUI, li, P, key), has = ['tags', 'goesWith', 'neverWith'].some(f => PX.child(li, f)), box = el('div');
    const b = el('button', 'mini', '🏷'); b.dataset.key = `${key}#links`; b.title = PX.tx('tags, goes with, never with', 'etiquetas, va bien con, nunca con');
    r.insertBefore(b, r.lastChild); box.appendChild(r);
    let ln = null; const draw = () => { ln?.remove(); ln = null; if (has || POOLMORE.open.has(P + key)) { ln = POOLMORE.links(li, P, key); box.appendChild(ln); } };
    b.onclick = () => { if (POOLMORE.open.has(P + key)) POOLMORE.open.delete(P + key); else POOLMORE.open.add(P + key); draw(); }; draw();
    return box;
  };
  POOLUI.editor = function (card, x, base, key, only) {
    editor0.call(POOLUI, card, x, base, key, only);
    const r = el('div', 'whrow'), out = el('div');
    const o = el('button', 'mini', '📊 ' + PX.tx('The odds (roll 1,000 times)', 'Las probabilidades (tirar 1.000 veces)')); o.dataset.key = `${key}#odds`; o.onclick = () => { out.innerHTML = ''; out.appendChild(POOLMORE.oddsTable(x)); };
    const l = el('button', 'mini', '📚 ' + PX.tx('Learn from examples', 'Aprender de ejemplos')); l.dataset.key = `${key}#learn`; l.onclick = () => POOLMORE.learnWindow(base);
    const all = el('button', 'mini', '🏷 ' + PX.tx('Read all the tags', 'Leer todas las etiquetas')); all.dataset.key = `${key}#allTags`;
    all.onclick = async () => { const lis = PX.kids(PX.child(x, 'entries')), ops = []; for (let i = 0; i < lis.length; i++) { const l2 = await POOLMORE.readTags(lis[i]); if (l2.length) ops.push({ op: 'raw', path: `${base}entries/li[${i}]/tags`, value: [...new Set([...POOLMORE.list(lis[i], 'tags'), ...l2])].map(k => `<li>${Builder.xmlEsc(k)}</li>`).join('') }); } if (ops.length) await Builder.edit(ops); };
    r.append(o, l, all); card.append(r, out);
  };
}
