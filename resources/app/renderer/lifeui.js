// THINGS THAT CHANGE WITH TIME in the builder (runtime: Life.cs and Evolve.cs).
//  - ⚔ "A life of its own" on weapons: after some kills it gets a name, then gifts from a list, and it keeps its story.
//  - 🧬 "Animals that evolve": a definition that says which animals, how often a baby is born different and with which changes.
//    A change is a hediff: a colour, a size, some numbers, or a part drawn with the shape machine and put in its place on the animal.
//  - 🧬 the card of a change: size, inheritance, and where its part goes, seen on the animal.
'use strict';

const LIFE = {
  // ======================================================= ⚔ weapons with a life
  GIFTS: {
    gun: [['keen', 'afilada vista', 'Accuracy', '0.08', '2'], ['quick', 'rápida', 'Cooldown', '0.12', '2'], ['hungry', 'hambrienta', 'Damage', '0.12', '2'], ['ready', 'siempre lista', 'Warmup', '0.15', '2'], ['piercing', 'perforante', 'ArmorPen', '0.25', '1'],
      ['calming', 'tranquilizadora', 'WielderStat', '-0.05', '1', 'MentalBreakThreshold'], ['light-footed', 'de pies ligeros', 'WielderStat', '0.25', '1', 'MoveSpeed'], ['legendary', 'legendaria', 'Value', '1.0', '1']],
    melee: [['heavy', 'pesada', 'MeleeDamage', '0.12', '2'], ['quick', 'rápida', 'MeleeSpeed', '0.12', '2'], ['sure', 'certera', 'WielderStat', '2', '2', 'MeleeHitChance'], ['guarding', 'protectora', 'WielderStat', '2', '1', 'MeleeDodgeChance'],
      ['calming', 'tranquilizadora', 'WielderStat', '-0.05', '1', 'MentalBreakThreshold'], ['light-footed', 'de pies ligeros', 'WielderStat', '0.25', '1', 'MoveSpeed'], ['legendary', 'legendaria', 'Value', '1.0', '1']],
  },
  WHAT: ['Damage', 'Cooldown', 'Warmup', 'Accuracy', 'ArmorPen', 'MeleeDamage', 'MeleeSpeed', 'Value', 'Stat', 'WielderStat'],
  es: () => (typeof S !== 'undefined' && S.lang === 'es'),
  esc: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  isGun: (e) => PX.kids(PX.child(e, 'verbs')).length > 0,
  gifts: (gun) => LIFE.GIFTS[gun ? 'gun' : 'melee'].map(([en, es, what, value, weight, stat]) => ({ label: LIFE.es() ? es : en, what, value, weight, stat })),
  giftsXml: (gun, pad) => LIFE.gifts(gun).map(g => `${pad}<li>\n${pad}  <label>${LIFE.esc(g.label)}</label>\n${pad}  <what>${g.what}</what>${g.stat ? `\n${pad}  <stat>${g.stat}</stat>` : ''}\n${pad}  <value>${g.value}</value>\n${pad}  <weight>${g.weight}</weight>\n${pad}</li>`).join('\n'),
  giftOps: (base, gun, from = 0) => LIFE.gifts(gun).flatMap((g, i) => Object.entries(g).filter(([, v]) => v != null).map(([k, v]) => ({ op: 'set', path: `${base}gifts/li[${from + i}]/${k}`, value: v }))),
  async addLife() {
    const ns = await StudioEventsUI.namespace(), r = await Builder.edit([{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioLife' }, { op: 'set', path: 'comps/li[last]/nameAt', value: '10' }, ...LIFE.giftOps('comps/li[last]/', LIFE.isGun(PX.el()))]);
    await StudioEventsUI.build(); return r;
  },
  lifeCard(card) {
    const e = PX.el(), c = PX.comp(e, 'CompProperties_StudioLife'); if (!c) return; const { x, P } = c, tx = PX.tx, gun = LIFE.isGun(e);
    PX.help(card, tx('An ordinary weapon that becomes special because of what is done with it: it counts who it kills, gets a name of its own, changes, and remembers. Everything is told in its info and in a message.', 'Un arma normal que se vuelve especial por lo que se hace con ella: cuenta a quién mata, recibe un nombre propio, cambia y recuerda. Todo se cuenta en su información y en un mensaje.'));
    PX.sub(card, tx('Its name', 'Su nombre'));
    const namer = StudioEventsUI.defInput('RulePackDef', PX.val(x, 'namer') || '', (v) => PX.set(P + 'namer', v)); namer.dataset.key = 'lf#namer';
    const words = el('button', 'mini', tx('＋ my own list of names', '＋ mi propia lista de nombres')); words.dataset.key = 'lf#names'; words.onclick = () => LIFE.ownNames(P);
    PX.row(card, tx('it gets it after', 'lo recibe tras'), PX.num(PX.val(x, 'nameAt'), '10', 'lf#nameAt', (v) => PX.set(P + 'nameAt', v), '60px'), tx('kills (0 = never)', 'muertes (0 = nunca)'));
    PX.row(card, tx('names from', 'nombres de'), namer, words);
    PX.line(card, PX.check(PX.val(x, 'nameOnly') === 'true', 'lf#nameOnly', (on) => PX.set(P + 'nameOnly', on ? 'true' : '')), el('span', 'small', tx('the name replaces its label (else "Name, label")', 'el nombre sustituye su etiqueta (si no, "Nombre, etiqueta")')));
    PX.sub(card, tx('Its gifts', 'Sus dones'));
    const at = PX.kids(PX.child(x, 'giftAt')).map(n => n.textContent.trim());
    PX.row(card, tx('one more after', 'uno más tras'), PX.txt(at.join(', '), '25, 60, 120', 'lf#giftAt', (v) => { const l = v.split(/[^0-9]+/).filter(Boolean); Builder.edit([{ op: 'remove', path: P + 'giftAt' }, ...l.map((n, i) => ({ op: 'set', path: `${P}giftAt/li[${i}]`, value: n }))].slice(at.length ? 0 : 1)); }, '130px'), tx('kills', 'muertes'));
    const gifts = PX.kids(PX.child(x, 'gifts'));
    gifts.forEach((li, i) => {
      const G = `${P}gifts/li[${i}]/`, w = PX.val(li, 'what') || 'Damage', r = el('div', 'whrow prrow');
      r.append(PX.txt(PX.val(li, 'label'), tx('its word', 'su palabra'), `lf#g#${i}#label`, (v) => PX.set(G + 'label', v), '110px'), PX.sel(LIFE.WHAT.map(s => [s, Builder.tx(ROLLUI.ST_T[s])]), w, `lf#g#${i}#what`, (v) => PX.set(G + 'what', v)));
      if (w === 'Stat' || w === 'WielderStat') { const sd = StudioEventsUI.defInput('StatDef', PX.val(li, 'stat'), (v) => PX.set(G + 'stat', v)); sd.dataset.key = `lf#g#${i}#stat`; r.appendChild(sd); }
      r.append(PX.num(PX.val(li, 'value'), '0.1', `lf#g#${i}#value`, (v) => PX.set(G + 'value', v), '62px'), el('span', 'small dim', tx('weight', 'peso')), PX.num(PX.val(li, 'weight'), '1', `lf#g#${i}#weight`, (v) => PX.set(G + 'weight', v), '52px'));
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: `${P}gifts/li[${i}]` }]); r.appendChild(del); card.appendChild(r);
    });
    const add = el('button', 'mini', tx('＋ a gift', '＋ un don')); add.dataset.key = 'lf#addGift'; add.onclick = () => Builder.edit([{ op: 'set', path: `${P}gifts/li[${gifts.length}]/label`, value: tx('strange', 'extraña') }, { op: 'set', path: `${P}gifts/li[${gifts.length}]/what`, value: gun ? 'Damage' : 'MeleeDamage' }]);
    const line = [add]; if (!gifts.length) { const all = el('button', 'mini', tx('＋ the usual ones', '＋ los de siempre')); all.dataset.key = 'lf#usual'; all.onclick = () => Builder.edit(LIFE.giftOps(P, gun)); line.push(all); }
    PX.line(card, ...line);
    PX.help(card, tx('Each gift comes once, picked by its weight; 0.12 = 12 %. "Of the item" and "of who holds it" add the number to a stat (0.25 of moving speed = a bit faster).', 'Cada don llega una vez, elegido por su peso; 0.12 = 12 %. "Del objeto" y "de quien lo lleva" suman el número a un stat (0.25 de velocidad = un poco más rápido).'));
    PX.sub(card, tx('Its story', 'Su historia'));
    PX.line(card, PX.check(PX.val(x, 'story') !== 'false', 'lf#story', (on) => PX.set(P + 'story', on ? '' : 'false')), el('span', 'small', tx('it keeps the lines worth telling (first blood, leaders, beasts, who died holding it), at most', 'guarda lo que vale la pena contar (primera sangre, líderes, bestias, quién murió con ella), como mucho')), PX.num(PX.val(x, 'storyMax'), '8', 'lf#storyMax', (v) => PX.set(P + 'storyMax', v), '50px'));
    PX.line(card, PX.check(PX.val(x, 'animals') !== 'false', 'lf#animals', (on) => PX.set(P + 'animals', on ? '' : 'false')), el('span', 'small', tx('animals count too', 'los animales también cuentan')));
  },
  // a name list of this weapon, that the names page can edit
  async ownNames(P) {
    const me = Builder.node.defName, dn = me + '_LifeNames', e = LIFE.es();
    if (!(Overview.nodes || []).some(n => n.defName === dn)) {
      const L = e ? { a: ['Viuda', 'Promesa', 'Deuda', 'Sombra', 'Voz', 'Hija', 'Última Palabra', 'Paciencia', 'Risa', 'Memoria'], b: ['de Ceniza', 'del Norte', 'sin Dueño', 'de los Mudos', 'del Invierno', 'Roja', 'de Nadie', 'del Pozo', 'Torcida', 'de la Cosecha'], p: ['[first] [second]', 'La [first] [second]', '[first]'] }
        : { a: ['Widow', 'Promise', 'Debt', 'Shadow', 'Voice', 'Daughter', 'Last Word', 'Patience', 'Laughter', 'Memory'], b: ['Ash', 'Winter', 'Nobody', 'the North', 'the Mute', 'the Well', 'Red Harvest', 'Dust', 'the Long Road', 'Iron'], p: ['[first] of [second]', 'The [first] of [second]', '[first]'] };
      await Builder.addDefs('Names', [`  <RulePackDef>\n    <defName>${dn}</defName>\n    <rulePack>\n      <rulesStrings>\n${[...L.p.map(p => 'r_name->' + p), ...L.a.map(w => 'first->' + w), ...L.b.map(w => 'second->' + w)].map(l => `        <li>${l.replace('->', '-&gt;')}</li>`).join('\n')}\n      </rulesStrings>\n    </rulePack>\n  </RulePackDef>`]);
      await Builder.afterChange(me);
    }
    await PX.set(P + 'namer', dn);
  },

  // ======================================================= 🧬 animals that evolve
  // the changes the template comes with: [id, en, es, group, what it does]
  CHANGES: [
    ['Russet', 'russet coat', 'pelaje rojizo', 'colour', { tint: '(0.85, 0.42, 0.22)', k: 0.6, w: 3 }],
    ['Golden', 'golden coat', 'pelaje dorado', 'colour', { tint: '(1, 0.8, 0.25)', k: 0.6, w: 2, f: { MarketValue: 1.3 } }],
    ['Dark', 'dark coat', 'pelaje oscuro', 'colour', { tint: '(0.3, 0.28, 0.32)', k: 0.75, w: 3 }],
    ['Bluish', 'bluish coat', 'pelaje azulado', 'colour', { tint: '(0.45, 0.65, 1)', k: 0.6, w: 1, o: { ComfyTemperatureMin: -12 } }],
    ['Mossy', 'mossy coat', 'pelaje musgoso', 'colour', { tint: '(0.5, 0.8, 0.35)', k: 0.6, w: 1, f: { InjuryHealingFactor: 1.2 } }],
    ['Giant', 'giant', 'gigante', 'size', { size: 1.3, w: 2, f: { MeleeDamageFactor: 1.25, MeatAmount: 1.4, LeatherAmount: 1.3, IncomingDamageFactor: 0.85, MoveSpeed: 0.93 }, h: 1.25 }],
    ['Dwarf', 'dwarf', 'enano', 'size', { size: 0.75, w: 2, f: { MeatAmount: 0.7, LeatherAmount: 0.7, MeleeDamageFactor: 0.85, MoveSpeed: 1.05 }, h: 0.7 }],
    ['Swift', 'swift', 'veloz', '', { w: 2, f: { MoveSpeed: 1.15 } }],
    ['ThickHide', 'thick hide', 'piel gruesa', '', { w: 2, f: { IncomingDamageFactor: 0.85, LeatherAmount: 1.25 } }],
    ['Fierce', 'fierce', 'fiero', '', { w: 1, f: { MeleeDamageFactor: 1.3 } }],
    ['Woolly', 'thick wool', 'lana espesa', '', { w: 2, o: { ComfyTemperatureMin: -20, ComfyTemperatureMax: -4 } }],
  ],
  /** The XML of one change (a hediff). o: { tint, k, size, f: factors, o: offsets, h: hunger, node: xml of its part, races, inherit } */
  changeXml(dn, label, desc, group, o, ns) {
    const st = [], li = (t2, m) => m && Object.keys(m).length ? `        <${t2}>\n${Object.entries(m).map(([k, v]) => `          <${k}>${v}</${k}>`).join('\n')}\n        </${t2}>` : null;
    if (o.h) st.push(`        <hungerRateFactor>${o.h}</hungerRateFactor>`); for (const q of [li('statOffsets', o.o), li('statFactors', o.f)]) if (q) st.push(q);
    return `  <HediffDef>\n    <defName>${dn}</defName>\n    <label>${LIFE.esc(label)}</label>\n    <description>${LIFE.esc(desc)}</description>\n    <hediffClass>HediffWithComps</hediffClass>\n    <isBad>false</isBad>\n    <everCurableByItem>false</everCurableByItem>\n    <defaultLabelColor>(0.75, 0.95, 0.7)</defaultLabelColor>\n    <initialSeverity>1</initialSeverity>\n    <maxSeverity>1</maxSeverity>${o.tint ? `\n    <skinColorTint>${o.tint}</skinColorTint>\n    <skinColorTintStrength>${o.k ?? 0.6}</skinColorTintStrength>` : ''}${st.length ? `\n    <stages>\n      <li>\n${st.join('\n')}\n      </li>\n    </stages>` : ''}${o.node ? '\n' + o.node : ''}\n    <modExtensions>\n      <li Class="${ns}.ModExtension_StudioMutation">\n        <inherit>${o.inherit ?? 0.5}</inherit>${o.size ? `\n        <size>${o.size}</size>` : ''}${group ? `\n        <group>${group}</group>` : ''}${o.races ? `\n        <races>\n${o.races.map(r => `          <li>${r}</li>`).join('\n')}\n        </races>` : ''}\n      </li>\n    </modExtensions>\n  </HediffDef>`;
  },
  templateXml() {
    const e = LIFE.es();
    return [`  <{NS}.StudioEvolveDef>\n    <defName>{P}_{N}</defName>\n    <label>{L}</label>\n    <description>{D}</description>\n    <allAnimals>true</allAnimals>\n    <chance>0.08</chance>\n    <wild>0.02</wild>\n    <mutations>\n${LIFE.CHANGES.map(c => `      <li>\n        <hediff>{P}_{N}_${c[0]}</hediff>\n        <weight>${c[4].w}</weight>\n      </li>`).join('\n')}\n    </mutations>\n  </{NS}.StudioEvolveDef>`,
      ...LIFE.CHANGES.map(([id, en, es, group, o]) => LIFE.changeXml(`{P}_{N}_${id}`, e ? es : en, e ? `Nació así: ${es}. Sus crías pueden heredarlo.` : `Born this way: ${en}. Its young may inherit it.`, group, o, '{NS}'))];
  },
  isEvolve: (n) => /StudioEvolveDef$/.test(n.kind || ''),
  /** The evolve definition open in the card, as numbers (for the card and for the "years later" table). */
  read(e) {
    const f = (n, d) => { const v = parseFloat(PX.val(e, n)); return isFinite(v) ? v : d; };
    return { chance: f('chance', 0.08), wild: f('wild', 0.02), max: f('max', 4), list: PX.kids(PX.child(e, 'mutations')).map(li => ({ def: PX.val(li, 'hediff') || '', weight: parseFloat(PX.val(li, 'weight') || '1') || 0 })) };
  },
  async infoOf(defs) {
    const out = {}; for (const d of defs) { const o = d ? await AR.other(d).catch(() => null) : null, x = o ? LIFE.ext(o.el) : null; out[d] = { label: o ? PX.val(o.el, 'label') || d : d, group: x ? PX.val(x, 'group') || '' : '', inherit: x ? +(PX.val(x, 'inherit') || 0.5) : 0.5, tint: o ? PX.val(o.el, 'skinColorTint') : '' }; } return out;
  },
  ext(e) { const k = WhenUI.extIndex(e, 'ModExtension_StudioMutation'); return k < 0 ? null : WhenUI.kids(WhenUI.child(e, 'modExtensions'))[k]; },
  /** A herd of 12 through the generations, with the same rules as the game: how many animals of each generation have each change. */
  herd(m, info, gens = 12, size = 12, rnd = Math.random) {
    const can = (have, d) => have.length < m.max && !have.includes(d) && !(info[d]?.group && have.some(o => info[o]?.group === info[d].group));
    const fresh = (have, from) => { const l = m.list.filter(q => q.def && q.weight > 0 && !from.includes(q.def) && can(have, q.def)), sum = l.reduce((a, q) => a + q.weight, 0); let r = rnd() * sum; for (const q of l) { r -= q.weight; if (r <= 0) { have.push(q.def); return; } } };
    let now = Array.from({ length: size }, () => { const h = []; if (rnd() < m.wild) fresh(h, []); return h; }); const all = [now];
    for (let g = 1; g < gens; g++) { now = Array.from({ length: size }, () => { const a = now[Math.floor(rnd() * size)], b = now[Math.floor(rnd() * size)], from = [...a, ...b], h = []; for (const d of from.slice().sort(() => rnd() - 0.5)) if (can(h, d) && rnd() < (info[d]?.inherit ?? 0.5)) h.push(d); if (rnd() < m.chance) fresh(h, from); return h; }); all.push(now); }
    return all;
  },
  evolveCard(card) {
    const e = PX.el(), tx = PX.tx, m = LIFE.read(e), races = PX.kids(PX.child(e, 'races')).map(n => n.textContent.trim()), all = PX.val(e, 'allAnimals') === 'true';
    PX.help(card, tx('Now and then a baby is born with a change: a colour, a size, horns… Its own babies may keep it. In some years the herd is not the one you started with, and every animal shows its family.', 'De vez en cuando nace una cría con un cambio: un color, un tamaño, cuernos… Sus crías pueden conservarlo. En unos años el rebaño ya no es el del principio, y cada animal muestra su familia.'));
    PX.sub(card, tx('Which animals', 'Qué animales'));
    PX.line(card, PX.check(all, 'ev#all', (on) => PX.set('allAnimals', on ? 'true' : '')), el('span', 'small', tx('all of them (the game\'s and the ones of other mods)', 'todos (los del juego y los de otros mods)')));
    const box = el('div', 'bchips'); races.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '), b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `races/li[${i}]` }]); ch.appendChild(b); box.appendChild(ch); });
    const more = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'races', value: v }])); more.dataset.key = 'ev#race'; box.appendChild(more); PX.row(card, all ? tx('and these people or machines', 'y estas personas o máquinas') : tx('only these', 'solo estos'), box);
    MARKS.everyOne(card);
    PX.sub(card, tx('How often', 'Cada cuánto'));
    const n = (k, d, v) => PX.num(PX.val(e, k), d, 'ev#' + k, (x) => PX.set(k, x), '60px');
    PX.row(card, tx('a baby is born with something new', 'una cría nace con algo nuevo'), n('chance', '0.08'), tx('one that comes from outside already has something', 'uno que llega de fuera ya tiene algo'), n('wild', '0.02'));
    PX.row(card, tx('most changes in one animal', 'máximo de cambios en un animal'), n('max', '4'), tx('generations its family shows', 'generaciones que muestra su familia'), n('generations', '3'));
    PX.line(card, PX.check(PX.val(e, 'tell') !== 'false', 'ev#tell', (on) => PX.set('tell', on ? '' : 'false')), el('span', 'small', tx('a message when one of yours is born different', 'un mensaje cuando uno de los tuyos nace diferente')));
    PX.sub(card, tx('The changes', 'Los cambios')); const rows = el('div'); card.appendChild(rows); const spans = {};
    m.list.forEach((q, i) => {
      const r = el('div', 'whrow'), a = el('a', '', q.def || '—'); a.href = '#'; a.dataset.key = 'ev#open#' + i; a.onclick = (ev) => { ev.preventDefault(); Builder.select(q.def); }; spans[q.def] = [a, el('span', 'sprsw')]; spans[q.def][1].style.background = 'transparent';
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: `mutations/li[${i}]` }]); r.append(spans[q.def][1], a, el('span', 'small dim', tx('weight', 'peso')), PX.num(String(q.weight), '1', `ev#w#${i}`, (v) => PX.set(`mutations/li[${i}]/weight`, v), '52px'), del); rows.appendChild(r);
    });
    const later = el('div', 'small'); later.dataset.key = 'ev#later';
    LIFE.infoOf(m.list.map(q => q.def)).then(info => { for (const d in info) if (spans[d]) { spans[d][0].textContent = info[d].label; const c = /\(([^)]+)\)/.exec(info[d].tint || ''); if (c) spans[d][1].style.background = `rgb(${c[1].split(',').map(v => Math.round(parseFloat(v) * 255)).join(',')})`; } LIFE.info = info; });
    const old = StudioEventsUI.defInput('HediffDef', '', (v) => v && LIFE.join(v)); old.dataset.key = 'ev#addOld';
    const btn = (key, label, fn) => { const b = el('button', 'mini', label); b.dataset.key = key; b.onclick = fn; return b; };
    PX.line(card, btn('ev#newColour', tx('＋ a colour', '＋ un color'), () => LIFE.newChange('colour')), btn('ev#newSize', tx('＋ a size', '＋ un tamaño'), () => LIFE.newChange('size')), btn('ev#newStat', tx('＋ something it does better', '＋ algo que hace mejor'), () => LIFE.newChange('stat')), btn('ev#newPart', tx('＋ horns, spikes, wings…', '＋ cuernos, púas, alas…'), () => LIFE.newPart()));
    PX.row(card, tx('or one you have', 'o uno que tengas'), old);
    const see = btn('ev#see', '⏩ ' + tx('A herd, years later', 'Un rebaño, años después'), async () => { const info = await LIFE.infoOf(m.list.map(q => q.def)); LIFE.table(later, m, info); }); card.append(see, later);
  },
  table(box, m, info) {
    const all = LIFE.herd(m, info), tx = PX.tx; box.innerHTML = ''; const tb = el('table', 'evtable'), head = el('tr'); head.append(el('th', '', tx('generation', 'generación')), el('th', '', tx('with some change', 'con algún cambio')), el('th', '', tx('the most common', 'los más comunes'))); tb.appendChild(head);
    for (const g of [0, 1, 3, 5, 8, 11]) { const h = all[g], n = {}; h.flat().forEach(d => { n[d] = (n[d] || 0) + 1; }); const r = el('tr'); r.append(el('td', '', String(g + 1)), el('td', '', h.filter(a => a.length).length + ' / ' + h.length), el('td', '', Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([d, k]) => `${info[d]?.label || d} ×${k}`).join(', ') || '—')); tb.appendChild(r); }
    box.append(tb, el('div', 'small dim', tx('One roll of the dice with your numbers: a herd of 12 that keeps breeding at random. Press again for another.', 'Una tirada con tus números: un rebaño de 12 que se sigue criando al azar. Pulsa otra vez para otra.')));
  },
  join: (def) => Builder.edit([{ op: 'addItem', path: 'mutations', value: '' }, { op: 'set', path: 'mutations/li[last]/hediff', value: def }, { op: 'set', path: 'mutations/li[last]/weight', value: '1' }]),
  freeName(base) { const has = new Set((Overview.nodes || []).map(n => n.defName)); let n = base; for (let i = 2; has.has(n); i++) n = base + Builder.nth(i); return n; },
  async addChange(name, label, group, o) {
    const me = Builder.node.defName, ns = await StudioEventsUI.namespace(), dn = LIFE.freeName(me + '_' + name), e = LIFE.es();
    await Builder.addDefs('AnimalChanges', [LIFE.changeXml(dn, label, e ? `Nació así: ${label}. Sus crías pueden heredarlo.` : `Born this way: ${label}. Its young may inherit it.`, group, o, ns)]);
    await Builder.afterChange(me); await LIFE.join(dn); return dn;
  },
  async newChange(kind) {
    const tx = PX.tx, q = (a) => a[Math.floor(Math.random() * a.length)];
    const dn = kind === 'colour' ? await LIFE.addChange('Colour', tx('strange coat', 'pelaje extraño'), 'colour', { tint: `(${[0, 0, 0].map(() => (0.2 + Math.random() * 0.8).toFixed(2)).join(', ')})`, k: 0.6 })
      : kind === 'size' ? await LIFE.addChange('Size', tx('big', 'grande'), 'size', { size: 1.15, f: { MeleeDamageFactor: 1.1, MeatAmount: 1.2 }, h: 1.1 }) : await LIFE.addChange('Gift', tx('gifted', 'dotado'), '', { f: { [q(['MoveSpeed', 'InjuryHealingFactor', 'MeleeDamageFactor'])]: 1.15 } });
    await Builder.select(dn); return dn;
  },

  // ------------------------------------------------------------ a part on an animal
  pics: new Map(),
  /** A picture of the project or of the game as a canvas, or null. */
  async pic(path) {
    if (LIFE.pics.has(path)) return LIFE.pics.get(path);
    let b64 = null, mine = false; const f = `${S.project}\\Textures\\${path.replace(/\//g, '\\')}.png`; try { if (await api.exists(f)) { b64 = await api.readBase64(f); mine = true; } } catch (e) { }
    if (!b64) { const r = await api.brain('gameTexture', { path, max: 256, exact: true }).catch(() => null); b64 = r?.png; }
    let c = null; if (b64) { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); }
    if (!mine) LIFE.pics.set(path, c); return c;
  },
  // ---- the load of a pack animal: the game puts <picture>Pack_south/_east/_north over it when it carries something, and without them it is an error
  packOn(body, side) {
    const w = body.width, h = body.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = body.getContext('2d').getImageData(0, 0, w, h).data, rows = [], cols = new Array(w).fill(0); let sum = 0, sx = 0, sy = 0;
    for (let y = 0; y < h; y++) { let a = -1, b = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { if (a < 0) a = x; b = x; sum++; sx += x; sy += y; cols[x]++; } rows.push([a, b]); } if (!sum) return c;
    const cx = sx / sum, cy = sy / sum, thick = Math.max(...cols), line = Math.max(1.2, w / 70);
    const bag = (x, y, bw, bh) => { g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, bw * 0.22); g.fillStyle = '#8a6238'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + bw * 0.18, y - bh, bw, bh * 2); g.fillStyle = '#a87c4a'; g.fillRect(x - bw, y - bh / 2, bw * 2, bh * 0.34); g.fillStyle = '#d8c08a'; g.fillRect(x - bw * 0.09, y - bh * 0.24, bw * 0.18, bh * 0.2); g.restore(); g.lineWidth = line * 1.7; g.strokeStyle = '#1a1410'; g.stroke(); };
    if (side === 'east') {
      const x = Math.round(cx - w * 0.02); let top = -1, low = -1; for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 100) { if (top < 0) top = y; low = y; } const hh = Math.min(low - top, thick), bw = Math.max(w * 0.1, hh * 0.46);
      g.lineWidth = bw * 0.34 + line * 2; g.strokeStyle = '#1a1410'; g.beginPath(); g.moveTo(x, top + 1); g.lineTo(x, top + hh * 0.5); g.stroke(); g.lineWidth = bw * 0.34; g.strokeStyle = '#6d4826'; g.stroke(); bag(x, top + hh * 0.48, bw, hh * 0.52);
    } else {
      const y = Math.round(cy), r = rows[y][0] < 0 ? rows.find(q => q[0] >= 0) : rows[y], bw = Math.max(w * 0.07, (r[1] - r[0]) * 0.28), bh = bw * 1.5; if (side === 'north') { g.lineWidth = bw * 0.5; g.strokeStyle = '#6d4826'; g.beginPath(); g.moveTo(r[0], y - bh * 0.3); g.quadraticCurveTo((r[0] + r[1]) / 2, y - bh * 0.75, r[1], y - bh * 0.3); g.stroke(); } bag(r[0] + bw * 0.12, y, bw, bh); bag(r[1] - bw * 0.12, y, bw, bh);
    }
    return c;
  },
  /** Draws the load for a picture of the project that has none yet. Returns how many files it wrote. */
  async packPics(tex) {
    const base = `${S.project}\\Textures\\${tex.replace(/\//g, '\\')}`; if (await api.exists(base + 'Pack_east.png') || !(await api.exists(base + '_east.png') || await api.exists(base + '_south.png') || await api.exists(base + '.png'))) return 0; for (const k of [...LIFE.pics.keys()]) if (k.startsWith(tex)) LIFE.pics.delete(k);
    const all = await LIFE.sides(tex); let n = 0; for (const s of ['south', 'east', 'north']) if (all[s]) { await api.writeBase64(`${base}Pack_${s}.png`, LIFE.packOn(all[s], s).toDataURL('image/png').split(',')[1]); n++; } return n;
  },
  /** An animal of the project that carries loads: every picture of its kinds gets its load. */
  async ensurePack(race) { let n = 0; for (const k of Overview.nodes.filter(x => x.kind === 'PawnKindDef' && x.refs.includes(race))) { const s = await api.read(k.file), i = s.indexOf(`<defName>${k.defName}</defName>`), xml = s.slice(i, s.indexOf('</PawnKindDef>', i)); for (const t of new Set([...xml.matchAll(/<(bodyGraphicData|femaleGraphicData)>([\s\S]*?)<\/\1>/g)].map(m => (/<texPath>([^<]+)</.exec(m[2]) || [])[1]?.trim()).filter(Boolean))) n += await LIFE.packPics(t); } return n; },
  async sides(path) { const out = {}, plain = await LIFE.pic(path); for (const s of ['south', 'east', 'north']) out[s] = (await LIFE.pic(path + '_' + s)) || plain; return out; },
  /** Where the picture is not empty: { x0, x1, y0, y1 } in parts of the picture (centre 0, up +), and top(a, b) = its highest point between two x. */
  shape(c) {
    if (!c) return null; const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, tops = new Array(w).fill(-1); let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 100) { if (tops[x] < 0) tops[x] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; const X = (x) => (x + 0.5) / w - 0.5, Y = (y) => 0.5 - y / h;
    return { x0: X(x0), x1: X(x1), y0: Y(y1 + 1), y1: Y(y0), top(a, b) { let best = null; for (let x = Math.round(x0 + (x1 - x0) * a); x <= Math.round(x0 + (x1 - x0) * b); x++) if (tops[x] >= 0 && (!best || tops[x] < best[1])) best = [x, tops[x]]; return best ? [X(best[0]), Y(best[1])] : [0, Y(y0)]; } };
  },
  /** The place of a part on an animal, worked out from the two pictures. where = 'head' or 'back'. Returns the size and the offset of each side, in cells. */
  place(body, part, draw, where) {
    const size = Math.round(draw * (where === 'head' ? 0.42 : 0.62) * 100) / 100, out = { size, at: {} };
    for (const s of ['south', 'east', 'north']) {
      const b = LIFE.shape(body[s]), p = LIFE.shape(part[s]); if (!b || !p) { out.at[s] = [0, 0]; continue; }
      const [x, y] = s === 'east' ? (where === 'head' ? b.top(0.74, 0.95) : b.top(0.3, 0.66)) : b.top(0.38, 0.62), mid = s === 'east' ? x : (b.x0 + b.x1) / 2, low = where === 'head' ? 0.22 : 0.3;
      out.at[s] = [Math.round((mid * draw - (p.x0 + p.x1) / 2 * size) * 1000) / 1000, Math.round((y * draw - (p.y0 + (p.y1 - p.y0) * low) * size) * 1000) / 1000];
    }
    return out;
  },
  nodeXml(tex, pl, where) {
    const v = (s) => `(${pl.at[s][0]}, 0, ${pl.at[s][1]})`, side = (n, s, layer) => `          <data${n}>\n            <offset>${v(s)}</offset>${layer != null ? `\n            <layer>${layer}</layer>` : ''}\n          </data${n}>`;
    return `    <renderNodeProperties>\n      <li>\n        <debugLabel>Change</debugLabel>\n        <workerClass>{NS}.PawnRenderNodeWorker_StudioPart</workerClass>\n        <pawnType>Any</pawnType>\n        <parentTagDef>Body</parentTagDef>\n        <texPath>${tex}</texPath>\n        <overrideMeshSize>(1, 1)</overrideMeshSize>\n        <drawSize>${pl.size}</drawSize>\n        <drawData>\n          <defaultData>\n            <layer>2</layer>\n          </defaultData>\n${side('South', 'south', where === 'back' ? -1 : null)}\n${side('East', 'east')}\n${side('North', 'north', where === 'head' ? -1 : null)}\n        </drawData>\n      </li>\n    </renderNodeProperties>`;
  },
  look: (race) => api.brain('animalLook', { defName: race }).catch(() => null),
  /** Draws horns, spikes... for one animal and makes the change. o: { race, kind, seed } (the tests give them; else it asks). */
  async newPart(o = {}) {
    const tx = PX.tx, kit = KIT.get('animalpart'), pl = kit.places[0]; let race = o.race, kind = o.kind;
    if (!race) { const l = await api.brain('animalLook', {}).catch(() => []); const it = await Builder.pick(tx('Which animal is it for?', '¿Para qué animal es?'), (l || []).map(a => ({ defName: a.race, label: a.label, from: { source: a.project ? 'project' : 'game', mod: a.mod } }))); race = it?.defName; if (!race) return null; }
    const lk = await LIFE.look(race); if (!lk?.texPath) { $('stLibrary').textContent = tx(`No picture found for ${race}`, `No encuentro la imagen de ${race}`); return null; }
    if (!kind) { const it = await Builder.pick(tx('What grows on it?', '¿Qué le crece?'), pl.kinds.map(k => ({ defName: k.id, label: Builder.tx(k.t), from: { source: 'project' } }))); kind = it?.defName; if (!kind) return null; }
    const k = pl.kinds.find(x => x.id === kind), where = k.where, name = Builder.camel(lk.label || race) + Builder.camel(k.id), P = await Builder.prefix(), base = `Things/${P}/Changes/${name}`;
    const pic = await SPR.quick('animalpart', { base, theme: '', seed: o.seed, strange: 0.2, tweak: (res) => { if (res.part.k !== kind) res.part = { k: kind, p: KIT.params(k, MAKER.ctx({ seed: o.seed || MAKER.newSeed(), theme: '', strange: 0.2, opt: {}, turn: {}, res }, 'part')) }; } });
    const at = LIFE.place(await LIFE.sides(lk.texPath), await LIFE.sides(pic.tex), lk.draw, where), ns = await StudioEventsUI.namespace();
    const dn = await LIFE.addChange(name, `${Builder.tx(k.short || k.t)}`, where, { node: LIFE.nodeXml(pic.tex, at, where).replace('{NS}', ns), races: [race], f: where === 'head' ? { MeleeDamageFactor: 1.15 } : { IncomingDamageFactor: 0.92 } });
    if (!o.stay) await Builder.select(dn); return dn;
  },

  // ======================================================= the card of a change
  mutationCard(card) {
    const e = PX.el(), x = PX.ext(e, 'ModExtension_StudioMutation'), tx = PX.tx; if (!x) return; const { P } = x, m = x.x;
    PX.row(card, tx('drawn', 'se dibuja'), PX.num(PX.val(m, 'size'), '1', 'mu#size', (v) => PX.set(P + 'size', v), '60px'), tx('times as big', 'veces más grande'));
    PX.row(card, tx('a baby gets it from one parent', 'una cría lo recibe de un padre'), PX.num(PX.val(m, 'inherit'), '0.5', 'mu#inherit', (v) => PX.set(P + 'inherit', v), '60px'), tx('chance (0-1); each parent that has it gives its own', 'probabilidad (0-1); cada padre que lo tiene da la suya'));
    PX.row(card, tx('of one kind', 'de un tipo'), PX.txt(PX.val(m, 'group'), 'colour', 'mu#group', (v) => PX.set(P + 'group', v), '90px'), tx('an animal has only one of each kind (colour, size, head…)', 'un animal solo tiene uno de cada tipo (colour, size, head…)'));
    const races = PX.kids(PX.child(m, 'races')).map(n => n.textContent.trim()), box = el('div', 'bchips'); races.forEach((it, i) => { const ch = el('span', 'bchip on', it + ' '), b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'remove', path: `${P}races/li[${i}]` }]); ch.appendChild(b); box.appendChild(ch); });
    const more = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'races', value: v }])); more.dataset.key = 'mu#race'; box.appendChild(more); PX.row(card, tx('only for these animals (empty: all)', 'solo para estos animales (vacío: todos)'), box);
    // its colour and its part, on the animal
    const node = PX.kids(PX.child(e, 'renderNodeProperties'))[0], tint = PX.val(e, 'skinColorTint'), nums = (s, n) => ((/\(([^)]*)\)/.exec(s || '') || [])[1] || s || '').split(',').map(parseFloat).filter(isFinite).slice(0, n);
    if (tint || PX.val(e, 'skinColorTintStrength')) {
      const c = nums(tint, 3), i = el('input'); i.type = 'color'; i.value = SH.hex(c.map(v => v * 255)); i.dataset.key = 'mu#tint'; i.onchange = () => PX.set('skinColorTint', `(${SH.rgb(i.value).map(v => (v / 255).toFixed(3)).join(', ')})`);
      PX.row(card, tx('its colour', 'su color'), i, tx('how strong', 'cuánta fuerza'), PX.num(PX.val(e, 'skinColorTintStrength'), '0.5', 'mu#strength', (v) => PX.set('skinColorTintStrength', v), '60px'));
    }
    PX.sub(card, tx('On the animal', 'En el animal'));
    const see = LIFE.seen || races[0] || 'Muffalo', race = races.length && !races.includes(see) ? races[0] : see, who = StudioEventsUI.defInput('ThingDef', race, (v) => { LIFE.seen = v; Builder.render(); }); who.dataset.key = 'mu#seen'; PX.row(card, tx('see it on', 'verlo en'), who);
    const stage = el('div', 'evstage'); card.appendChild(stage); const D = node ? PX.child(node, 'drawData') : null, tag = { south: 'dataSouth', east: 'dataEast', north: 'dataNorth' }, T = { south: ['front', 'frente'], east: ['side', 'lado'], north: ['back', 'espalda'] };
    const at = {}, num = (n, k, d) => { const v = parseFloat(PX.val(n, k)); return isFinite(v) ? v : d; }; for (const s in tag) { const q = D ? PX.child(D, tag[s]) : null, o = q ? nums(PX.val(q, 'offset'), 3) : []; at[s] = { x: o[0] || 0, z: o[2] || 0, layer: q ? num(q, 'layer', 2) : 2 }; }
    let size = node ? nums(PX.val(node, 'drawSize'), 1)[0] || 1 : 1; const cs = {}; let body = null, part = null, lk = null;
    const draw = () => { for (const s in cs) LIFE.paint(cs[s], body?.[s], part?.[s], lk?.draw || 1, at[s], size, tint ? nums(tint, 3) : null, parseFloat(PX.val(e, 'skinColorTintStrength') || '0.5'), parseFloat(PX.val(m, 'size') || '1') || 1); };
    const slider = (label, lo, hi, val, key, live, done) => SPR.slider(label, lo, hi, val, 0.01, live, done, key);
    for (const s in tag) {
      const w = el('div', 'evside'), c = SPR.canvas(300, 150); c.dataset.key = 'mu#pic#' + s; c.style.background = SPR.ground; cs[s] = c; w.append(c, el('div', 'small', Builder.tx(T[s])));
      if (node) { const put = () => PX.set(`renderNodeProperties/li[0]/drawData/${tag[s]}/offset`, `(${at[s].x}, 0, ${at[s].z})`); w.append(slider(tx('left / right', 'izq. / der.'), -2, 2, at[s].x, `mu#${s}#x`, (v) => { at[s].x = v; draw(); }, put), slider(tx('up / down', 'arriba / abajo'), -2, 2, at[s].z, `mu#${s}#z`, (v) => { at[s].z = v; draw(); }, put)); }
      stage.appendChild(w);
    }
    if (node) {
      const tex = PX.val(node, 'texPath'), bs = el('div', 'bbtns'); card.append(slider(tx('size of the part', 'tamaño de la parte'), 0.1, 4, size, 'mu#partSize', (v) => { size = v; draw(); }, (v) => PX.set('renderNodeProperties/li[0]/drawSize', v)), bs);
      const b = (key, label, fn) => { const q = el('button', 'mini', label); q.dataset.key = key; q.onclick = fn; bs.appendChild(q); };
      b('mu#shapes', '🧩 ' + tx('Change its shapes…', 'Cambiar sus formas…'), async () => { let sv = null; try { sv = JSON.parse(await api.read(SPR.shapeFile(tex))); } catch (er) { } const n = Builder.node.defName; return MAKER.open('spr_animalpart', { state: sv ? SPR.stateOf(sv) : undefined, target: { def: n, kind: 'node', label: PX.val(e, 'label') || n, base: tex } }); });
      b('mu#auto', '🎯 ' + tx('Put it in its place again', 'Ponerla en su sitio otra vez'), async () => { const pl = LIFE.place(body, part, lk.draw, PX.val(m, 'group') === 'back' ? 'back' : 'head'); await Builder.edit([{ op: 'set', path: 'renderNodeProperties/li[0]/drawSize', value: String(pl.size) }, ...Object.keys(tag).map(s => ({ op: 'set', path: `renderNodeProperties/li[0]/drawData/${tag[s]}/offset`, value: `(${pl.at[s][0]}, 0, ${pl.at[s][1]})` }))]); });
    }
    (async () => { lk = await LIFE.look(race); if (!lk?.texPath) return; body = await LIFE.sides(lk.texPath); part = node ? await LIFE.sides(PX.val(node, 'texPath')) : null; draw(); stage.dataset.ready = '1'; })();
  },
  /** One side of the animal with its part, 2.4 times the animal around it. */
  paint(c, body, part, draw, at, size, tint, k, big) {
    const x = c.getContext('2d'), W = c.width, cell = W / (Math.max(1, draw) * 1.9); x.clearRect(0, 0, W, W); if (!body) return;
    let b = body; if (tint?.length === 3) { b = SPR.canvas(body.width); b.height = body.height; const g = b.getContext('2d'); g.drawImage(body, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${tint.map(v => Math.round((1 - k + v * k) * 255)).join(',')})`; g.fillRect(0, 0, b.width, b.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(body, 0, 0); }
    const put = (im, px, pz, s) => { const w = s * cell * big; x.drawImage(im, W / 2 + px * cell * big - w / 2, W / 2 - pz * cell * big - w / 2, w, w); };
    if (part && at.layer < 0) put(part, at.x, at.z, size); put(b, 0, 0, draw); if (part && at.layer >= 0) put(part, at.x, at.z, size);
  },
  // from the card of an animal of yours
  async evolveThis() {
    const me = Builder.node.defName, label = Builder.desc?.label || me, tp = window.BUILD_TEMPLATES.find(x => x.id === 'evolvingAnimals'), dn = await Builder.create(tp, PX.tx(label + ' evolution', 'evolución de ' + label), Builder.tx(tp.d));
    await Builder.select(dn); return Builder.edit([{ op: 'remove', path: 'allAnimals' }, { op: 'addItem', path: 'races', value: me }]);
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
Object.assign(window.BUILD_SPECIALS, {
  weaponLife: { has: () => !!PX.comp(PX.el(), 'CompProperties_StudioLife'), add: () => LIFE.addLife(), render: (card) => LIFE.lifeCard(card) },
  evolveCard: { has: () => true, add: () => null, render: (card) => LIFE.evolveCard(card) },
  mutationCard: { has: () => WhenUI.extIndex(PX.el(), 'ModExtension_StudioMutation') >= 0, add: async () => PX.addExt('ModExtension_StudioMutation', [['inherit', '0.5']]), render: (card) => LIFE.mutationCard(card) },
  evolveThis: { has: () => false, add: () => LIFE.evolveThis(), render: () => { } },
});
window.BUILD_CAPS.push(
  { id: 'weaponLife', g: 'studio', special: 'weaponLife', t: ['⚔ A life of its own (kills give it a name, gifts and a story)', '⚔ Vida propia (las muertes le dan nombre, dones e historia)'], kinds: ['meleeWeapon', 'rangedWeapon'] },
  { id: 'evolveSetup', g: 'basic', special: 'evolveCard', core: ['evolving'], t: ['🧬 Animals that evolve: which, how often, the changes', '🧬 Animales que evolucionan: cuáles, cada cuánto, los cambios'], kinds: ['evolving'] },
  { id: 'mutation', g: 'look', special: 'mutationCard', t: ['🧬 A change animals are born with (size, inheritance, its place)', '🧬 Un cambio con el que nacen animales (tamaño, herencia, su sitio)'], kinds: ['hediff'] },
  { id: 'evolveThis', g: 'body', special: 'evolveThis', t: ['🧬 Make it evolve (colours, sizes, horns that pass to its young)', '🧬 Hacer que evolucione (colores, tamaños, cuernos que pasan a sus crías)'], kinds: ['animal'] },
);
window.BUILD_TEMPLATES.push(
  { id: 'evolvingAnimals', cat: 'creatures', icon: '🧬', t: ['Animals that evolve (born different, and it runs in the family)', 'Animales que evolucionan (nacen diferentes y se hereda)'],
    d: ['Now and then an animal is born with a change (colour, size, speed, a thick hide…) and its young may keep it. Works on the game\'s animals; you can add horns, spikes or wings drawn for one animal.', 'De vez en cuando un animal nace con un cambio (color, tamaño, velocidad, piel gruesa…) y sus crías pueden conservarlo. Funciona con los animales del juego; puedes añadir cuernos, púas o alas dibujados para un animal.'],
    label: ['living herds', 'rebaños vivos'], file: 'Evolution', get xml() { return LIFE.templateXml(); } },
  { id: 'livingWeapon', cat: 'weapons', icon: '⚔', t: ['Weapon with a life (its kills give it a name and gifts)', 'Arma con vida propia (sus muertes le dan nombre y dones)'],
    d: ['A plain sword until it is used: after 10 kills it gets a name of its own, after 25, 60 and 120 a gift from a list, and its info keeps the story of what it did.', 'Una espada corriente hasta que se usa: tras 10 muertes recibe un nombre propio, tras 25, 60 y 120 un don de una lista, y su información guarda la historia de lo que hizo.'],
    label: ['plain blade', 'hoja corriente'], file: 'Weapons', get xml() {
      return [`  <ThingDef ParentName="BaseMeleeWeapon_Sharp_Quality">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponMelee/LongSword</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <equippedAngleOffset>-65</equippedAngleOffset>
    <techLevel>Medieval</techLevel>
    <statBases>
      <WorkToMake>16000</WorkToMake>
      <Mass>1.8</Mass>
    </statBases>
    <costStuffCount>90</costStuffCount>
    <stuffCategories>
      <li>Metallic</li>
    </stuffCategories>
    <recipeMaker>
      <researchPrerequisite>LongBlades</researchPrerequisite>
      <skillRequirements>
        <Crafting>4</Crafting>
      </skillRequirements>
      <recipeUsers>
        <li>ElectricSmithy</li>
        <li>FueledSmithy</li>
      </recipeUsers>
    </recipeMaker>
    <weaponTags>
      <li>MedievalMeleeDecent</li>
    </weaponTags>
    <tools>
      <li>
        <label>point</label>
        <capacities>
          <li>Stab</li>
        </capacities>
        <power>21</power>
        <cooldownTime>2.5</cooldownTime>
      </li>
      <li>
        <label>edge</label>
        <capacities>
          <li>Cut</li>
        </capacities>
        <power>21</power>
        <cooldownTime>2.5</cooldownTime>
      </li>
    </tools>
    <comps>
      <li Class="{NS}.CompProperties_StudioLife">
        <nameAt>10</nameAt>
        <giftAt>
          <li>25</li>
          <li>60</li>
          <li>120</li>
        </giftAt>
        <gifts>
${LIFE.giftsXml(false, '          ')}
        </gifts>
      </li>
    </comps>
  </ThingDef>`]; } },
);
