// ROUND V in the builder (runtime: Pools.cs, Rolled.cs, StandBond.cs, Turrets.cs, VehiclesMore.cs, MountGear.cs, Armory.cs).
//  - 🎲 POOLS: a pool (StudioPoolDef, or written inside another card) is a list of entries with a weight: a def of any kind,
//    "every … in the game" (guns, animals, metals… with filters), a number, a name, a colour, a palette, a hit effect or
//    another pool. "🎲 Roll" shows a few rolls right here.
//  - 🎲 "Different every time it is made" (weapons, apparel, items): borrowed look, palette, size, name, points by quality
//    shared out between stats under conditions, bullet effects - with a preview of rolls by quality.
//  - ⭐ Stand bond (hediffs), turrets further, vehicles further (lights, horn, towing), garages, saddles, requests, riders.
//  - New hit effects (turn into, repair, delayed, field, chain, split, pool) and flight (homing, splitting).
'use strict';

window.BUILD_CATS.push({ id: 'random', icon: '🎲', t: ['Random, pools and stands', 'Azar, bolsas y stands'] });

const PX = {
  tx: (en, es) => Builder.tx([en, es]),
  el: () => BodyNodes.defElement(),
  kids: (e) => WhenUI.kids(e), val: (e, n) => WhenUI.val(e, n), child: (e, n) => WhenUI.child(e, n),
  set: (p, v) => Builder.edit([v === '' || v == null || v === false ? { op: 'remove', path: p } : { op: 'set', path: p, value: String(v) }]),
  txt(val, ph, key, onCh, w) { const x = el('input'); x.type = 'text'; x.value = val ?? ''; x.placeholder = ph ?? ''; x.style.width = w || '90px'; x.dataset.key = key; x.onchange = () => onCh(x.value.trim()); return x; },
  num: (...a) => AR.num(...a), check: (...a) => AR.check(...a), sel: (...a) => AR.sel(...a), row: (...a) => AR.row(...a), line: (...a) => AR.line(...a),
  extIdx: (e, cls) => WhenUI.extIndex(e, cls),
  ext(e, cls) { const k = PX.extIdx(e, cls); return k >= 0 ? { k, x: PX.kids(PX.child(e, 'modExtensions'))[k], P: `modExtensions/li[${k}]/` } : null; },
  comp(e, cls) { const k = AR.compIndex(e, cls); return k >= 0 ? { k, x: PX.kids(PX.child(e, 'comps'))[k], P: `comps/li[${k}]/` } : null; },
  async addExt(cls, more) { const ns = await StudioEventsUI.namespace(); const r = await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: ns + '.' + cls }, ...(more || []).map(([f, v]) => ({ op: 'set', path: 'modExtensions/li[last]/' + f, value: String(v) }))]); await StudioEventsUI.build(); return r; },
  async addComp(cls, more) { const ns = await StudioEventsUI.namespace(); const r = await Builder.edit([{ op: 'addItem', path: 'comps', cls: ns + '.' + cls }, ...(more || []).map(([f, v]) => ({ op: 'set', path: 'comps/li[last]/' + f, value: String(v) }))]); await StudioEventsUI.build(); return r; },
  sub(card, text) { card.appendChild(el('div', 'stsub', text)); },
  help(card, text) { card.appendChild(el('div', 'small dim', text)); },
};

// =========================================================== 🎲 pools ===========================================================
const POOLUI = {
  SOURCES: ['Guns', 'MeleeWeapons', 'Weapons', 'Apparel', 'Items', 'Materials', 'Metals', 'Woods', 'Stones', 'Fabrics', 'Animals', 'Creatures', 'Mechs', 'Insects', 'PeopleKinds', 'Hediffs', 'Genes', 'Traits', 'Abilities', 'Plants', 'Buildings', 'Drugs', 'Foods', 'Thoughts', 'MentalStates'],
  SRC_T: { Guns: ['every gun', 'toda arma de fuego'], MeleeWeapons: ['every melee weapon', 'toda arma cuerpo a cuerpo'], Weapons: ['every weapon', 'toda arma'], Apparel: ['every apparel', 'toda ropa'], Items: ['every item', 'todo objeto'], Materials: ['every material', 'todo material'], Metals: ['every metal', 'todo metal'], Woods: ['every wood', 'toda madera'], Stones: ['every stone', 'toda piedra'], Fabrics: ['every fabric / leather', 'toda tela / cuero'], Animals: ['every animal', 'todo animal'], Creatures: ['every creature (not people)', 'toda criatura (no gente)'], Mechs: ['every mechanoid', 'todo mecanoide'], Insects: ['every insect', 'todo insecto'], PeopleKinds: ['every kind of person', 'todo tipo de persona'], Hediffs: ['every hediff (not wounds)', 'todo hediff (no heridas)'], Genes: ['every gene', 'todo gen'], Traits: ['every trait', 'todo rasgo'], Abilities: ['every ability', 'toda habilidad'], Plants: ['every plant', 'toda planta'], Buildings: ['every building', 'todo edificio'], Drugs: ['every drug', 'toda droga'], Foods: ['every food', 'toda comida'], Thoughts: ['every memory (mood)', 'todo recuerdo (ánimo)'], MentalStates: ['every mental state', 'todo estado mental'] },
  TYPES: ['', 'ThingDef', 'PawnKindDef', 'HediffDef', 'GeneDef', 'TraitDef', 'AbilityDef', 'ThoughtDef', 'MentalStateDef', 'InspirationDef', 'IncidentDef', 'GameConditionDef', 'DamageDef', 'SkillDef'],
  HITS: ['Damage', 'Hediff', 'Mood', 'Gene', 'Fire', 'Explosion', 'Spawn', 'SpawnCreature', 'Gas', 'Filth', 'Stun', 'Push', 'Pull', 'Teleport', 'MentalState', 'Heal', 'Need', 'RemoveHediff', 'Skill', 'Trait', 'Age', 'JoinShooter', 'Kill', 'Heat', 'Flash', 'TurnInto', 'Repair', 'Delayed', 'Field', 'Chain', 'Split', 'Pool'],
  WORDS: ['pierce', 'homing', 'instant', 'fullRange', 'throughWalls', 'split:3', 'fast', 'slow'],
  kindOf(li) {
    if (PX.child(li, 'effect')) return 'effect';
    if (PX.val(li, 'source') && PX.val(li, 'source') !== 'None') return 'source';
    if (PX.val(li, 'pool')) return 'pool';
    if (PX.child(li, 'colors')) return 'palette';
    if (PX.val(li, 'color')) return 'color';
    if (PX.val(li, 'number')) return 'number';
    if (PX.val(li, 'text')) return 'text';
    return 'def';
  },
  pools() { return (Overview.nodes || []).filter(n => /StudioPoolDef$/.test(n.kind || '')).map(n => n.defName); },
  // the ＋ buttons: [id, label, ops on li[last]]
  ADDS: [
    ['def', ['＋ a thing / any def', '＋ una cosa / cualquier def'], [['def', 'Steel']]],
    ['source', ['＋ every … in the game', '＋ todo … del juego'], [['source', 'Guns']]],
    ['number', ['＋ number', '＋ número'], [['number', '1~5']]],
    ['text', ['＋ name / word', '＋ nombre / palabra'], [['text', 'Whisper']]],
    ['color', ['＋ colour', '＋ color'], [['color', '#e05050']]],
    ['palette', ['＋ palette', '＋ paleta'], [['colors/li[0]', '#e05050'], ['colors/li[1]', '#ffe0a0']]],
    ['effect', ['＋ hit effect', '＋ efecto de golpe'], [['effect/kind', 'Fire'], ['effect/amount', '4']]],
    ['pool', ['＋ another pool', '＋ otra bolsa'], [['pool', '']]],
  ],
  /** An editor for the pool at `base` (its element `x`, may be null). `only`: the entry kinds offered. */
  editor(card, x, base, key, only) {
    const lis = PX.kids(PX.child(x, 'entries'));
    lis.forEach((li, i) => card.appendChild(POOLUI.entryRow(li, `${base}entries/li[${i}]/`, `${key}#${i}`)));
    if (!lis.length) PX.help(card, PX.tx('Empty: add what it can give.', 'Vacía: añade lo que puede dar.'));
    const adds = el('div', 'whrow');
    for (const [id, lab, fields] of POOLUI.ADDS) {
      if (only && !only.includes(id)) continue;
      const b = el('button', 'mini', Builder.tx(lab)); b.dataset.key = `${key}#add#${id}`;
      b.onclick = () => Builder.edit([{ op: 'addItem', path: base + 'entries', value: '' }, ...fields.map(([f, v]) => ({ op: 'set', path: `${base}entries/li[last]/${f}`, value: v }))]);
      adds.appendChild(b);
    }
    card.appendChild(adds);
    const pr = el('div', 'whrow');
    pr.append(el('span', 'small', PX.tx('picks each time', 'elecciones cada vez')), PX.txt(PX.val(x, 'picks'), '1', `${key}#picks`, (v) => PX.set(base + 'picks', v), '60px'));
    const u = el('label', 'small'); u.append(PX.check(PX.val(x, 'unique') !== 'false', `${key}#unique`, (on) => PX.set(base + 'unique', on ? '' : 'false')), ' ' + PX.tx('never the same twice in one roll', 'nunca lo mismo dos veces en una tirada'));
    pr.appendChild(u);
    const roll = el('button', 'mini', '🎲 ' + PX.tx('Roll', 'Tirar')); roll.dataset.key = `${key}#roll`;
    const out = el('div', 'small'); out.dataset.key = `${key}#rolled`;
    roll.onclick = () => { out.innerHTML = ''; for (let n = 0; n < 5; n++) out.appendChild(POOLUI.preview(x)); };
    pr.appendChild(roll);
    card.append(pr, out);
  },
  entryRow(li, P, key) {
    const kind = POOLUI.kindOf(li);
    const r = el('div', 'whrow prrow');
    r.append(el('span', 'small dim', PX.tx('weight', 'peso')), PX.num(PX.val(li, 'weight'), '1', `${key}#weight`, (v) => PX.set(P + 'weight', v === '1' ? '' : v), '50px'));
    if (kind === 'def') {
      const ty = PX.val(li, 'type') || '';
      r.appendChild(PX.sel(POOLUI.TYPES.map(t0 => [t0, t0 || PX.tx('any kind', 'cualquier tipo')]), ty, `${key}#type`, (v) => PX.set(P + 'type', v)));
      const w = StudioEventsUI.defInput(ty || 'ThingDef', PX.val(li, 'def'), (v) => PX.set(P + 'def', v)); w.dataset.key = `${key}#def`; r.appendChild(w);
      r.append(el('span', 'small dim', PX.tx('amount', 'cantidad')), PX.txt(PX.val(li, 'amount'), '1', `${key}#amount`, (v) => PX.set(P + 'amount', v), '55px'));
    } else if (kind === 'source') {
      r.appendChild(PX.sel(POOLUI.SOURCES.map(s => [s, Builder.tx(POOLUI.SRC_T[s])]), PX.val(li, 'source'), `${key}#source`, (v) => PX.set(P + 'source', v)));
      for (const [f, ph, lab] of [['minValue', '', ['value ≥', 'valor ≥']], ['maxValue', '', ['≤', '≤']], ['minSize', '', ['size ≥', 'tamaño ≥']], ['maxSize', '', ['≤', '≤']], ['maxWildness', '', ['wildness ≤', 'salvajismo ≤']]])
        r.append(el('span', 'small dim', Builder.tx(lab)), PX.num(PX.val(li, f), ph, `${key}#${f}`, (v) => PX.set(P + f, v), '52px'));
      r.append(el('span', 'small dim', PX.tx('mod', 'mod')), PX.txt(PX.val(li, 'mod'), PX.tx('any', 'cualquiera'), `${key}#mod`, (v) => PX.set(P + 'mod', v), '80px'),
        el('span', 'small dim', PX.tx('tag', 'etiqueta')), PX.txt(PX.val(li, 'tag'), '', `${key}#tag`, (v) => PX.set(P + 'tag', v), '80px'));
    } else if (kind === 'number') r.appendChild(PX.txt(PX.val(li, 'number'), '5~10', `${key}#number`, (v) => PX.set(P + 'number', v)));
    else if (kind === 'text') {
      r.appendChild(PX.txt(PX.val(li, 'text'), 'Whisper', `${key}#text`, (v) => PX.set(P + 'text', v), '140px'));
      const dl = el('select'); dl.dataset.key = `${key}#word`; dl.appendChild(opt('', PX.tx('bullet words…', 'palabras de bala…'))); for (const w of POOLUI.WORDS) dl.appendChild(opt(w, w));
      dl.onchange = () => dl.value && PX.set(P + 'text', dl.value); r.appendChild(dl);
    } else if (kind === 'color') { const c = el('input'); c.type = 'color'; c.value = PX.val(li, 'color') || '#ffffff'; c.dataset.key = `${key}#color`; c.onchange = () => PX.set(P + 'color', c.value); r.appendChild(c); }
    else if (kind === 'palette') {
      const cols = PX.kids(PX.child(li, 'colors'));
      cols.forEach((ce, j) => { const c = el('input'); c.type = 'color'; c.value = ce.textContent.trim() || '#ffffff'; c.dataset.key = `${key}#pal#${j}`; c.onchange = () => PX.set(`${P}colors/li[${j}]`, c.value); r.appendChild(c); });
      if (cols.length < 4) { const b = el('button', 'mini', '＋'); b.dataset.key = `${key}#pal#add`; b.onclick = () => Builder.edit([{ op: 'addItem', path: P + 'colors', value: '#808080' }]); r.appendChild(b); }
    } else if (kind === 'effect') {
      r.appendChild(POOLUI.effectFields(PX.child(li, 'effect'), P + 'effect/', key));
    } else if (kind === 'pool') {
      const s = PX.sel([['', '—'], ...POOLUI.pools().map(p => [p, p])], PX.val(li, 'pool') || '', `${key}#pool`, (v) => PX.set(P + 'pool', v)); r.appendChild(s);
    }
    const del = el('button', 'mini fdel', '×'); del.dataset.key = `${key}#del`; del.onclick = () => Builder.edit([{ op: 'remove', path: P.replace(/\/$/, '') }]);
    r.appendChild(del);
    return r;
  },
  // one hit effect in a line: its kind and the fields that kind uses
  effectFields(e, P, key) {
    const box = el('span');
    const kind = PX.val(e, 'kind') || 'Damage';
    box.appendChild(PX.sel(POOLUI.HITS.map(k => [k, t('pr.k.' + k)]), kind, `${key}#ekind`, (v) => PX.set(P + 'kind', v)));
    for (const [f, type] of (PROJ.FIELDS[kind] || [])) {
      if (type === 'n') { box.append(el('span', 'small dim', PROJ.fl(kind, f)), PX.num(PX.val(e, f), '', `${key}#e${f}`, (v) => PX.set(P + f, v), '55px')); continue; }
      if (type === 'b') { const l = el('label', 'small'); l.append(PX.check(PX.val(e, f) === 'true', `${key}#e${f}`, (on) => PX.set(P + f, on ? 'true' : '')), PROJ.fl(kind, f)); box.appendChild(l); continue; }
      if (type === 'gas' || type === 'look') { const opts = type === 'gas' ? PROJ.GAS : ['Fire', 'Smoke', 'Sparks', 'Glow', 'Ice', 'Gas']; box.appendChild(PX.sel(opts.map(g => [g, type === 'gas' ? t('pr.gas.' + g) : g]), PX.val(e, 'gas') || opts[0], `${key}#egas`, (v) => PX.set(P + 'gas', v))); continue; }
      if (type === 'pool') { box.appendChild(PX.sel([['', '—'], ...POOLUI.pools().map(p => [p, p])], PX.val(e, f) || '', `${key}#epool`, (v) => PX.set(P + f, v))); continue; }
      const w = StudioEventsUI.defInput(type, PX.val(e, f) || '', (v) => PX.set(P + f, v)); w.dataset.key = `${key}#e${f}`; box.appendChild(w);
    }
    box.append(el('span', 'small dim', t('pr.chance')), PX.num(PX.val(e, 'chance'), '1', `${key}#echance`, (v) => PX.set(P + 'chance', v === '1' ? '' : v), '50px'));
    return box;
  },
  // a roll in the Studio (the game rolls the same way; "every …" shows the group with its filters)
  preview(x) {
    const lis = PX.kids(PX.child(x, 'entries')).filter(li => +(PX.val(li, 'weight') || 1) > 0);
    const line = el('div', 'whrow');
    if (!lis.length) return line;
    const out = POOLMORE.rollOnce(x);   // weights, "goes with" and "never with", as in the game (fielddice.js)
    for (const li of out) {
      const kind = POOLUI.kindOf(li);
      if (kind === 'palette' || kind === 'color') {
        const cols = kind === 'color' ? [PX.val(li, 'color')] : PX.kids(PX.child(li, 'colors')).map(c => c.textContent.trim());
        for (const c of cols) { const s = el('span', 'bchip'); s.style.background = c; s.style.width = '18px'; s.textContent = ' '; line.appendChild(s); }
        continue;
      }
      let s;
      if (kind === 'number') { const [lo, hi] = (PX.val(li, 'number') || '0').split('~').map(Number); s = String(isNaN(hi) ? lo : Math.round((lo + Math.random() * (hi - lo)) * 100) / 100); }
      else if (kind === 'source') s = Builder.tx(POOLUI.SRC_T[PX.val(li, 'source')] || ['?', '?']) + ' (' + PX.tx('random', 'al azar') + ')';
      else if (kind === 'effect') s = t('pr.k.' + (PX.val(PX.child(li, 'effect'), 'kind') || 'Damage'));
      else if (kind === 'pool') s = '🎲 ' + PX.val(li, 'pool');
      else s = PX.val(li, 'text') || PX.val(li, 'def') || '?';
      line.appendChild(el('span', 'bchip on', s));
    }
    return line;
  },
  card(card) {
    PX.help(card, PX.tx('A pool gives one (or more) of its entries at random, by weight. Anything that "picks from a pool" names it: a rule, a stand, the magic random gun, a summon, a bullet.', 'Una bolsa da una (o más) de sus entradas al azar, por peso. Lo que "elige de una bolsa" la nombra: una regla, un stand, el arma mágica aleatoria, una invocación, una bala.'));
    POOLUI.editor(card, PX.el(), '', 'pl');
  },
  /** An inline pool (a field of a comp or extension) at `P` + `field`. */
  inline(card, parent, P, field, key, title, only) {
    const x = PX.child(parent, field);
    const box = el('div', 'bsub');
    box.appendChild(el('div', 'small', title));
    const use = PX.val(x, 'use');
    box.appendChild(PX.line(el('span'), el('span', 'small dim', PX.tx('use a named pool', 'usar una bolsa con nombre')), PX.sel([['', '—'], ...POOLUI.pools().map(p => [p, p])], use || '', `${key}#use`, (v) => PX.set(`${P}${field}/use`, v))));
    if (!use) POOLUI.editor(box, x, `${P}${field}/`, key, only);
    card.appendChild(box);
  },
};
window.BUILD_SPECIALS.poolCard = { has: () => true, render: (card) => POOLUI.card(card) };
window.BUILD_CAPS.push({ id: 'poolSetup', g: 'basic', special: 'poolCard', core: ['pool'], t: ['🎲 The pool: what it can give and how likely', '🎲 La bolsa: lo que puede dar y con qué probabilidad'], kinds: ['pool'] });

// ======================================== 🎲 different every time it is made (rolled items) ========================================
const ROLLUI = {
  Q: ['Awful', 'Poor', 'Normal', 'Good', 'Excellent', 'Masterwork', 'Legendary'],
  QDEF: { Awful: '5', Poor: '8', Normal: '11', Good: '15', Excellent: '22', Masterwork: '30~34', Legendary: '40~48' },
  STATS: ['Damage', 'Range', 'Cooldown', 'Warmup', 'Burst', 'BurstSpeed', 'Accuracy', 'BulletSpeed', 'ArmorPen', 'MeleeDamage', 'MeleeSpeed', 'Value', 'Stat', 'WielderStat', 'BulletEffect'],
  ST_T: { Damage: ['damage', 'daño'], Range: ['range', 'alcance'], Cooldown: ['rest between shots', 'descanso entre disparos'], Warmup: ['aiming time', 'tiempo de apuntar'], Burst: ['bullets per shot', 'balas por disparo'], BurstSpeed: ['time between bullets', 'tiempo entre balas'], Accuracy: ['accuracy', 'precisión'], BulletSpeed: ['bullet speed', 'velocidad de bala'], ArmorPen: ['armour piercing', 'perforación'], MeleeDamage: ['melee damage', 'daño cuerpo a cuerpo'], MeleeSpeed: ['melee speed', 'velocidad cuerpo a cuerpo'], Value: ['value', 'valor'], Stat: ['a stat of the item', 'un stat del objeto'], WielderStat: ['a stat of who holds / wears it', 'un stat de quien lo lleva'], BulletEffect: ['one more bullet effect', 'un efecto de bala más'] },
  NEEDS: ['Always', 'Ranged', 'Melee', 'BurstGun', 'SingleShot', 'LongRange', 'ShortRange', 'Apparel'],
  NEEDS_T: { Always: ['always', 'siempre'], Ranged: ['only guns', 'solo armas de fuego'], Melee: ['only melee', 'solo cuerpo a cuerpo'], BurstGun: ['only burst guns', 'solo armas de ráfaga'], SingleShot: ['only single-shot', 'solo de un tiro'], LongRange: ['only long range', 'solo largo alcance'], ShortRange: ['only short range', 'solo corto alcance'], Apparel: ['only apparel', 'solo ropa'] },
  of: (e) => PX.comp(e, 'CompProperties_StudioRoll'),
  // the item's class (its look) and the gun's verb (range, bullets) follow; adds the comp when missing
  async ensure() {
    const e = PX.el(); const ns = await StudioEventsUI.namespace();
    const ops = [];
    const isApparel = !!PX.child(e, 'apparel');
    const cls = PX.val(e, 'thingClass') || '';
    if (!/StudioRolled$/.test(cls)) ops.push({ op: 'set', path: 'thingClass', value: ns + (isApparel ? '.Apparel_StudioRolled' : '.ThingWithComps_StudioRolled') });
    const v = PX.kids(PX.child(e, 'verbs'))[0];
    if (v && /^Verb_Shoot$/.test(PX.val(v, 'verbClass') || '')) ops.push({ op: 'set', path: 'verbs/li[0]/verbClass', value: ns + '.Verb_StudioShoot' });
    if (!ROLLUI.of(e)) {
      ops.push({ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioRoll' });
      ROLLUI.Q.forEach((q, i) => ops.push({ op: 'set', path: `comps/li[last]/pointsByQuality/li[${i}]/quality`, value: q }, { op: 'set', path: `comps/li[last]/pointsByQuality/li[${i}]/points`, value: ROLLUI.QDEF[q] }));
      const st = v ? [['Damage', '0.06', '3'], ['Range', '0.04', '2'], ['Cooldown', '0.04', '2'], ['Accuracy', '0.02', '2'], ['Burst', '0.5', '1', '2']] : [['Value', '0.03', '1']];
      st.forEach(([w, pp, wt, cost], i) => { ops.push({ op: 'set', path: `comps/li[last]/stats/li[${i}]/what`, value: w }, { op: 'set', path: `comps/li[last]/stats/li[${i}]/perPoint`, value: pp }, { op: 'set', path: `comps/li[last]/stats/li[${i}]/weight`, value: wt }); if (cost) ops.push({ op: 'set', path: `comps/li[last]/stats/li[${i}]/cost`, value: cost }); });
      if (v) ops.push({ op: 'set', path: 'comps/li[last]/look/entries/li[0]/source', value: 'Guns' });
    }
    if (!ops.length) return;
    await Builder.edit(ops);
    await StudioEventsUI.build();
  },
  card(card) {
    const e = PX.el(); const c = ROLLUI.of(e);
    if (!c) { const b = el('button', 'mini', PX.tx('make it different every time', 'hacerlo distinto cada vez')); b.dataset.key = 'ro#make'; b.onclick = () => ROLLUI.ensure(); card.appendChild(b); return; }
    const { x, P } = c;
    const cls = PX.val(e, 'thingClass') || '';
    if (!/StudioRolled$/.test(cls)) { const fix = el('button', 'mini', PX.tx('fix its class (needed for the look)', 'arreglar su clase (necesaria para el aspecto)')); fix.dataset.key = 'ro#fix'; fix.onclick = () => ROLLUI.ensure(); PX.line(card, el('span', 'small bad', PX.tx('Its look needs the rolled class.', 'Su aspecto necesita la clase "rolled".')), fix); }
    PX.sub(card, PX.tx('Look', 'Aspecto'));
    POOLUI.inline(card, x, P, 'look', 'ro#look', PX.tx('borrows the picture of one of these (empty: its own)', 'toma prestado el dibujo de uno de estos (vacío: el suyo)'), ['def', 'source', 'pool']);
    PX.row(card, PX.tx('keeps its own look', 'mantiene su aspecto'), PX.num(PX.val(x, 'keepOwnLook'), '0', 'ro#keepOwn', (v) => PX.set(P + 'keepOwnLook', v), '60px'), PX.tx('chance (0-1)', 'probabilidad (0-1)'));
    POOLUI.inline(card, x, P, 'palette', 'ro#pal', PX.tx('colours / palettes (the first colour tints it)', 'colores / paletas (el primer color lo tiñe)'), ['color', 'palette', 'pool']);
    PX.row(card, PX.tx('tint strength', 'fuerza del tinte'), PX.num(PX.val(x, 'tintStrength'), '0.65', 'ro#tint', (v) => PX.set(P + 'tintStrength', v), '60px'),
      PX.tx('size', 'tamaño'), PX.txt(PX.val(x, 'size'), '1~1', 'ro#size', (v) => PX.set(P + 'size', v), '70px'),
      el('label', 'small', ''), PX.check(PX.val(x, 'tintBullet') !== 'false', 'ro#tintBullet', (on) => PX.set(P + 'tintBullet', on ? '' : 'false')), PX.tx('the bullet takes its colour', 'la bala toma su color'));
    PX.sub(card, PX.tx('Name (words joined)', 'Nombre (palabras unidas)'));
    const parts = PX.kids(PX.child(x, 'nameParts'));
    parts.forEach((np, i) => { const sub = el('div', 'bsub'); POOLUI.editor(sub, np, `${P}nameParts/li[${i}]/`, `ro#name#${i}`, ['text', 'pool']); const rm = el('button', 'mini fdel', PX.tx('remove this word', 'quitar esta palabra')); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${P}nameParts/li[${i}]` }]); sub.appendChild(rm); card.appendChild(sub); });
    const addW = el('button', 'mini', PX.tx('＋ a word from a pool', '＋ una palabra de una bolsa')); addW.dataset.key = 'ro#addWord';
    addW.onclick = () => Builder.edit([{ op: 'set', path: `${P}nameParts/li[${parts.length}]/entries/li[0]/text`, value: parts.length ? 'Whisper' : 'Vorpal' }]);
    PX.line(card, addW, el('label', 'small', ''), PX.check(PX.val(x, 'nameOnly') === 'true', 'ro#nameOnly', (on) => PX.set(P + 'nameOnly', on ? 'true' : '')), PX.tx('the name replaces its label', 'el nombre sustituye su etiqueta'));
    // points by quality
    PX.sub(card, PX.tx('Stat points by quality', 'Puntos de stats por calidad'));
    const q = PX.kids(PX.child(x, 'pointsByQuality'));
    const qr = el('div', 'whrow');
    ROLLUI.Q.forEach((qq) => {
      const i = q.findIndex(li => PX.val(li, 'quality') === qq);
      const path = i >= 0 ? `${P}pointsByQuality/li[${i}]/points` : null;
      qr.append(el('span', 'small dim', t('se.q.' + qq)), PX.txt(i >= 0 ? PX.val(q[i], 'points') : '', ROLLUI.QDEF[qq], 'ro#q#' + qq, (v) => path ? PX.set(path, v) : Builder.edit([{ op: 'set', path: `${P}pointsByQuality/li[${q.length}]/quality`, value: qq }, { op: 'set', path: `${P}pointsByQuality/li[${q.length}]/points`, value: v }]), '55px'));
    });
    card.appendChild(qr);
    PX.row(card, PX.tx('without quality', 'sin calidad'), PX.txt(PX.val(x, 'points'), '10', 'ro#points', (v) => PX.set(P + 'points', v), '60px'), PX.tx('value per point', 'valor por punto'), PX.num(PX.val(x, 'valuePerPoint'), '0.02', 'ro#vpp', (v) => PX.set(P + 'valuePerPoint', v), '60px'));
    // the stats
    PX.sub(card, PX.tx('Where the points go (shared out at random, by weight, under each line\'s conditions)', 'A dónde van los puntos (repartidos al azar, por peso, con las condiciones de cada línea)'));
    const st = PX.kids(PX.child(x, 'stats'));
    st.forEach((li, i) => {
      const S = `${P}stats/li[${i}]/`; const w = PX.val(li, 'what') || 'Damage';
      const r = el('div', 'whrow prrow');
      r.appendChild(PX.sel(ROLLUI.STATS.map(s => [s, Builder.tx(ROLLUI.ST_T[s])]), w, `ro#st#${i}#what`, (v) => PX.set(S + 'what', v)));
      if (w === 'Stat' || w === 'WielderStat') { const sd = StudioEventsUI.defInput('StatDef', PX.val(li, 'stat'), (v) => PX.set(S + 'stat', v)); sd.dataset.key = `ro#st#${i}#stat`; r.appendChild(sd); }
      for (const [f, ph, lab] of [['perPoint', '0.05', ['per step', 'por paso']], ['weight', '1', ['weight', 'peso']], ['cost', '1', ['cost', 'coste']], ['min', '0', ['min', 'mín']], ['max', '99', ['max', 'máx']]])
        r.append(el('span', 'small dim', Builder.tx(lab)), PX.num(PX.val(li, f), ph, `ro#st#${i}#${f}`, (v) => PX.set(S + f, v), '52px'));
      r.appendChild(PX.sel(ROLLUI.NEEDS.map(n => [n, Builder.tx(ROLLUI.NEEDS_T[n])]), PX.val(li, 'needs') || 'Always', `ro#st#${i}#needs`, (v) => PX.set(S + 'needs', v === 'Always' ? '' : v)));
      if (/Range$/.test(PX.val(li, 'needs') || '')) r.appendChild(PX.num(PX.val(li, 'needsValue'), '25', `ro#st#${i}#needsValue`, (v) => PX.set(S + 'needsValue', v), '50px'));
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: S.replace(/\/$/, '') }]); r.appendChild(del);
      card.appendChild(r);
    });
    const addS = el('button', 'mini', PX.tx('＋ a stat line', '＋ una línea de stat')); addS.dataset.key = 'ro#addStat';
    addS.onclick = () => Builder.edit([{ op: 'set', path: `${P}stats/li[${st.length}]/what`, value: 'Damage' }]);
    card.appendChild(addS);
    PX.help(card, PX.tx('Each point goes to one line picked by its weight, if that line can take it (its conditions, its max, its cost). "Per step" is what one step gives: 0.05 = +5 %; bullets: 0.5 = half a bullet (2 steps = 1 more bullet); a stat line adds the number.', 'Cada punto va a una línea elegida por su peso, si esa línea puede tomarlo (sus condiciones, su máximo, su coste). "Por paso" es lo que da un paso: 0,05 = +5 %; balas: 0,5 = media bala (2 pasos = 1 bala más); una línea de stat suma el número.'));
    // the bullet
    if (PX.kids(PX.child(e, 'verbs')).length) {
      PX.sub(card, PX.tx('Its bullet', 'Su bala'));
      POOLUI.inline(card, x, P, 'bullet', 'ro#bullet', PX.tx('hit effects and flight words (pierce, homing, split:3…) it can roll', 'efectos de golpe y palabras de vuelo (pierce, homing, split:3…) que puede sacar'), ['effect', 'text']);
      PX.row(card, PX.tx('effects per gun', 'efectos por arma'), PX.txt(PX.val(x, 'bulletEffects'), '1~1', 'ro#bulletN', (v) => PX.set(P + 'bulletEffects', v), '60px'));
      const pj = PX.val(PX.kids(PX.child(e, 'verbs'))[0], 'defaultProjectile');
      PX.help(card, PX.tx('Bullet effects and speed need a Studio projectile (' + (pj || '?') + ': its 💥 card); range and bullets per shot need the Studio shot class (set by "fix its class").', 'Los efectos y la velocidad de la bala necesitan un proyectil del Studio (' + (pj || '?') + ': su tarjeta 💥); el alcance y las balas por disparo necesitan la clase de disparo del Studio (la pone "arreglar su clase").'));
    }
    // a preview: points by quality, shared out like the game does
    const prev = el('button', 'mini', '🎲 ' + PX.tx('Preview rolls by quality', 'Ver tiradas por calidad')); prev.dataset.key = 'ro#preview';
    const out = el('div', 'small'); out.dataset.key = 'ro#previewOut';
    prev.onclick = () => { out.innerHTML = ''; for (const qq of ['Awful', 'Good', 'Masterwork', 'Legendary']) out.appendChild(el('div', '', t('se.q.' + qq) + ': ' + ROLLUI.simulate(x, qq))); };
    card.append(prev, out);
  },
  simulate(x, quality) {
    const q = PX.kids(PX.child(x, 'pointsByQuality')).find(li => PX.val(li, 'quality') === quality);
    const ps = (q ? PX.val(q, 'points') : PX.val(x, 'points')) || ROLLUI.QDEF[quality] || '10';
    const [a, b] = ps.split('~').map(Number); let left = isNaN(b) ? a : a + Math.floor(Math.random() * (b - a + 1));
    const total = left;
    const st = PX.kids(PX.child(x, 'stats')).map(li => ({ what: PX.val(li, 'what') || 'Damage', w: +(PX.val(li, 'weight') || 1), cost: Math.max(1, +(PX.val(li, 'cost') || 1)), max: +(PX.val(li, 'max') || 99), min: +(PX.val(li, 'min') || 0), pp: +(PX.val(li, 'perPoint') || 0.05), steps: 0 }));
    for (const s of st) { s.steps = s.min; left -= s.min * s.cost; }
    for (let g = 0; g < 1000 && left > 0; g++) {
      const open = st.filter(s => s.w > 0 && s.steps < s.max && s.cost <= left); if (!open.length) break;
      let r = Math.random() * open.reduce((t0, s) => t0 + s.w, 0), pick = open[0];
      for (const s of open) { r -= s.w; if (r <= 0) { pick = s; break; } }
      pick.steps++; left -= pick.cost;
    }
    return total + ' pt → ' + st.filter(s => s.steps > 0).map(s => Builder.tx(ROLLUI.ST_T[s.what]) + ' ' + (s.what === 'Burst' ? '+' + Math.floor(s.steps * s.pp + 0.001) : s.what === 'BulletEffect' ? '+' + Math.floor(s.steps * s.pp + 0.001) : (['Cooldown', 'Warmup', 'BurstSpeed', 'MeleeSpeed'].includes(s.what) ? '-' : '+') + Math.round(s.steps * s.pp * 100) + '%')).join(', ');
  },
};
window.BUILD_SPECIALS.rolled = { has: () => !!ROLLUI.of(PX.el()), add: () => ROLLUI.ensure(), render: (card) => ROLLUI.card(card) };
window.BUILD_CAPS.push({ id: 'rolled', g: 'held', special: 'rolled', t: ['🎲 Different every time it is made (look, colours, name, stat points by quality, bullet)', '🎲 Distinto cada vez que se hace (aspecto, colores, nombre, puntos por calidad, bala)'], kinds: ['rangedWeapon', 'meleeWeapon', 'apparel', 'item'] });

// =========================================================== ⭐ stands ===========================================================
const STANDUI = {
  of: (e) => PX.comp(e, 'HediffCompProperties_StudioStand'),
  CONTROL: { Independent: ['by itself (fights near its user, can\'t be ordered)', 'por sí mismo (lucha cerca de su usuario, no se le puede ordenar)'], Commanded: ['selected and commanded (its own buttons)', 'seleccionado y mandado (sus propios botones)'], ThroughUser: ['only through its user (buttons on the user)', 'solo a través de su usuario (botones en el usuario)'] },
  card(card) {
    const e = PX.el(); const c = STANDUI.of(e);
    if (!c) { const b = el('button', 'mini', PX.tx('give it a bound being (a stand)', 'darle un ser ligado (un stand)')); b.dataset.key = 'st#make'; b.onclick = () => PX.addComp('HediffCompProperties_StudioStand', [['range', '6'], ['shareDamage', '0.5']]); card.appendChild(b); return; }
    const { x, P } = c;
    const k = StudioEventsUI.defInput('PawnKindDef', PX.val(x, 'kind'), (v) => PX.set(P + 'kind', v)); k.dataset.key = 'st#kind';
    PX.row(card, PX.tx('the being (a kind)', 'el ser (un tipo)'), k, PX.tx('or a random one from the pool below (rolled once per person, kept)', 'o uno al azar de la bolsa de abajo (se tira una vez por persona y se guarda)'));
    POOLUI.inline(card, x, P, 'pool', 'st#pool', PX.tx('random form', 'forma al azar'), ['def', 'source', 'pool']);
    POOLUI.inline(card, x, P, 'names', 'st#names', PX.tx('its name (words)', 'su nombre (palabras)'), ['text', 'pool']);
    PX.row(card, PX.tx('range', 'alcance'), PX.num(PX.val(x, 'range'), '6', 'st#range', (v) => PX.set(P + 'range', v)), PX.tx('cells; beyond it', 'casillas; más allá'),
      PX.sel([['', PX.tx('comes back', 'vuelve')], ['true', PX.tx('vanishes', 'desaparece')]], PX.val(x, 'vanishBeyond') || '', 'st#beyond', (v) => PX.set(P + 'vanishBeyond', v)));
    PX.row(card, PX.tx('damage shared with the user', 'daño compartido con el usuario'), PX.num(PX.val(x, 'shareDamage'), '0.5', 'st#share', (v) => PX.set(P + 'shareDamage', v)), PX.tx('(0.5 = half of what it takes)', '(0,5 = la mitad de lo que recibe)'));
    PX.row(card, PX.tx('control', 'control'), PX.sel(Object.keys(STANDUI.CONTROL).map(k0 => [k0, Builder.tx(STANDUI.CONTROL[k0])]), PX.val(x, 'control') || 'ThroughUser', 'st#control', (v) => PX.set(P + 'control', v === 'ThroughUser' ? '' : v)));
    const chk = (f, def, en, es) => PX.row(card, PX.tx(en, es), PX.check(def ? PX.val(x, f) !== 'false' : PX.val(x, f) === 'true', 'st#' + f, (on) => PX.set(P + f, def ? (on ? '' : 'false') : (on ? 'true' : ''))));
    chk('guardByDefault', true, 'guards its user by itself', 'protege a su usuario por sí mismo');
    chk('goneWhenDowned', true, 'goes away when the user is downed', 'se va cuando el usuario cae');
    chk('summonWhenDrafted', false, 'comes out when the user is drafted', 'sale cuando el usuario es reclutado');
    chk('onlyGiftedSee', true, 'only those with the gift see it (with "Use Harmony")', 'solo quienes tienen el don lo ven (con "Usar Harmony")');
    PX.row(card, PX.tx('cooldown', 'espera'), PX.num(PX.val(x, 'cooldownTicks') ? (+PX.val(x, 'cooldownTicks') / 60) : '', '10', 'st#cooldown', (v) => PX.set(P + 'cooldownTicks', v === '' ? '' : Math.round(+v * 60))), PX.tx('seconds; heals', 'segundos; se cura'), PX.num(PX.val(x, 'healPerHour'), '10', 'st#heal', (v) => PX.set(P + 'healPerHour', v)), PX.tx('per hour away', 'por hora fuera'));
    PX.row(card, PX.tx('button labels', 'textos de botones'), PX.txt(PX.val(x, 'summonLabel'), 'Summon {0}', 'st#summonLabel', (v) => PX.set(P + 'summonLabel', v), '120px'), PX.txt(PX.val(x, 'dismissLabel'), 'Dismiss {0}', 'st#dismissLabel', (v) => PX.set(P + 'dismissLabel', v), '120px'));
    PX.help(card, PX.tx('Give this hediff with a gene, an item ("when used"), a rule ("when badly hurt", "kills someone"…) or a quest reward. Rules on this hediff can roll its powers from a pool ("pick from a pool") and react when its user kills someone.', 'Da este hediff con un gen, un objeto ("al usarlo"), una regla ("muy herido", "mata a alguien"…) o una recompensa. Las reglas de este hediff pueden tirar sus poderes de una bolsa ("elegir de una bolsa") y reaccionar cuando su usuario mata a alguien.'));
  },
};
window.BUILD_SPECIALS.standBond = { has: () => !!STANDUI.of(PX.el()), add: () => PX.addComp('HediffCompProperties_StudioStand', [['range', '6'], ['shareDamage', '0.5']]), render: (card) => STANDUI.card(card) };
window.BUILD_CAPS.push({ id: 'standBond', g: 'has', special: 'standBond', t: ['⭐ A bound being (stand): summon, range, shared damage, control', '⭐ Un ser ligado (stand): invocar, alcance, daño compartido, control'], kinds: ['hediff'] });

// ======================================================= 🎯 turrets further =======================================================
const TURX = {
  MODES: ['Enemies', 'EnemiesNotAnimals', 'OnlyPeople', 'OnlyMechs', 'OnlyAnimals', 'OnlyInsects', 'HuntWild', 'HoldFire'],
  MODE_T: { Enemies: ['enemies', 'enemigos'], EnemiesNotAnimals: ['enemies, not animals', 'enemigos, no animales'], OnlyPeople: ['only people', 'solo gente'], OnlyMechs: ['only mechanoids', 'solo mecanoides'], OnlyAnimals: ['only animals', 'solo animales'], OnlyInsects: ['only insects', 'solo insectos'], HuntWild: ['enemies + wild animals at home (hunting)', 'enemigos + animales salvajes en casa (caza)'], HoldFire: ['hold fire', 'no disparar'] },
  isTurret: (e) => !!PX.child(PX.child(e, 'building'), 'turretGunDef'),
  async ensure() {
    const e = PX.el(); const ns = await StudioEventsUI.namespace(); const ops = [];
    if (!/Building_StudioTurret$/.test(PX.val(e, 'thingClass') || '')) ops.push({ op: 'set', path: 'thingClass', value: ns + '.Building_StudioTurret' });
    if (!PX.ext(e, 'ModExtension_StudioTurret')) ops.push({ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioTurret' });
    if (ops.length) { await Builder.edit(ops); await StudioEventsUI.build(); }
  },
  card(card) {
    const e = PX.el(); const c = PX.ext(e, 'ModExtension_StudioTurret');
    if (!c || !/Building_StudioTurret$/.test(PX.val(e, 'thingClass') || '')) { const b = el('button', 'mini', PX.tx('turn on: target choice, heat, bars, sight', 'activar: elegir objetivo, calor, barras, visión')); b.dataset.key = 'tx#make'; b.onclick = () => TURX.ensure(); card.appendChild(b); return; }
    const { x, P } = c;
    PX.row(card, PX.tx('shoots at first', 'dispara al principio a'), PX.sel(TURX.MODES.map(m => [m, Builder.tx(TURX.MODE_T[m])]), PX.val(x, 'mode') || 'Enemies', 'tx#mode', (v) => PX.set(P + 'mode', v === 'Enemies' ? '' : v)));
    const allowed = PX.kids(PX.child(x, 'modes')).map(m => m.textContent.trim());
    const box = el('div', 'bchips');
    for (const m of TURX.MODES) {
      const l = el('label', 'bchip' + (allowed.includes(m) ? ' on' : ''));
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = allowed.includes(m); cb.dataset.key = 'tx#allow#' + m;
      cb.onchange = () => { const now = cb.checked ? [...allowed, m] : allowed.filter(a => a !== m); const ops = [{ op: 'remove', path: P + 'modes' }]; now.forEach(a => ops.push({ op: 'addItem', path: P + 'modes', value: a })); Builder.edit(ops); };
      l.append(cb, ' ' + Builder.tx(TURX.MODE_T[m])); box.appendChild(l);
    }
    PX.row(card, PX.tx('the player can pick (none ticked: all)', 'el jugador puede elegir (ninguno: todos)'), box);
    PX.row(card, PX.tx('heat per burst', 'calor por ráfaga'), PX.num(PX.val(x, 'heatPerBurst'), '0', 'tx#heat', (v) => PX.set(P + 'heatPerBurst', v)), PX.tx('max', 'máx'), PX.num(PX.val(x, 'maxHeat'), '100', 'tx#maxHeat', (v) => PX.set(P + 'maxHeat', v)),
      PX.tx('cools per second', 'enfría por segundo'), PX.num(PX.val(x, 'coolPerSecond'), '5', 'tx#cool', (v) => PX.set(P + 'coolPerSecond', v)), PX.tx('warms the room', 'calienta la sala'), PX.num(PX.val(x, 'heatToRoom'), '0', 'tx#room', (v) => PX.set(P + 'heatToRoom', v)));
    PX.row(card, PX.tx('bars on it (fuel / ammo, heat)', 'barras en ella (combustible / munición, calor)'), PX.check(PX.val(x, 'showBars') !== 'false', 'tx#bars', (on) => PX.set(P + 'showBars', on ? '' : 'false')),
      PX.tx('outline where it can hit when selected', 'marcar dónde puede dar al seleccionarla'), PX.check(PX.val(x, 'showSight') !== 'false', 'tx#sight', (on) => PX.set(P + 'showSight', on ? '' : 'false')));
    PX.help(card, PX.tx('Overheated, it stops until it cools to 40 %. Shells over walls (the 🎯 card\'s "arc") mark the cells not under thick roof; straight shots mark the cells it can see.', 'Sobrecalentada, se para hasta enfriarse al 40 %. Los proyectiles en arco marcan las casillas sin techo grueso; los disparos rectos marcan las casillas que ve.'));
  },
  upgradeCard(card) {
    const e = PX.el(); const c = PX.comp(e, 'CompProperties_StudioUpgrade');
    if (!c) { const b = el('button', 'mini', PX.tx('add an upgrade button', 'añadir un botón de mejora')); b.dataset.key = 'up#make'; b.onclick = () => PX.addComp('CompProperties_StudioUpgrade'); card.appendChild(b); return; }
    const { x, P } = c;
    const into = StudioEventsUI.defInput('ThingDef', PX.val(x, 'into'), (v) => TURX.setInto(P, v)); into.dataset.key = 'up#into';
    PX.row(card, PX.tx('becomes', 'se convierte en'), into, PX.txt(PX.val(x, 'label'), 'Upgrade to {0}', 'up#label', (v) => PX.set(P + 'label', v), '140px'));
    const tags = PX.kids(PX.child(e, 'replaceTags')).map(t0 => t0.textContent.trim());
    PX.help(card, PX.tx('Both buildings need the same replace tag so the better one is built in place' + (tags.length ? ' (this one: ' + tags.join(', ') + ')' : ' - picking "becomes" adds one to both') + '. Put an upgrade kit in the better one\'s cost.', 'Los dos edificios necesitan la misma etiqueta de reemplazo para construir el mejor en su sitio' + (tags.length ? ' (este: ' + tags.join(', ') + ')' : ' - al elegir "se convierte en" se añade a los dos') + '. Pon un kit de mejora en el coste del mejor.'));
  },
  async setInto(P, v) {
    const e = PX.el(); const me = Builder.node.defName; const tag = me + '_Upgrade';
    const ops = [{ op: 'set', path: P + 'into', value: v }];
    if (!PX.kids(PX.child(e, 'replaceTags')).some(t0 => t0.textContent.trim() === tag)) ops.push({ op: 'addItem', path: 'replaceTags', value: tag });
    await Builder.edit(ops);
    if (v && (Overview.nodes || []).some(n => n.defName === v)) { const o = await AR.other(v); if (o && !PX.kids(PX.child(o.el, 'replaceTags')).some(t0 => t0.textContent.trim() === tag)) await AR.editOther(v, [{ op: 'addItem', path: 'replaceTags', value: tag }]); }
  },
};
window.BUILD_SPECIALS.turretMore = { has: () => !!PX.ext(PX.el(), 'ModExtension_StudioTurret'), add: () => TURX.ensure(), render: (card) => TURX.card(card) };
window.BUILD_SPECIALS.upgrade = { has: () => !!PX.comp(PX.el(), 'CompProperties_StudioUpgrade'), add: () => PX.addComp('CompProperties_StudioUpgrade'), render: (card) => TURX.upgradeCard(card) };
window.BUILD_CAPS.push(
  { id: 'turretMore', g: 'building', special: 'turretMore', t: ['🎯 Turret, further: who it shoots at, overheating, bars, where it can hit', '🎯 Torreta, más: a quién dispara, sobrecalentamiento, barras, dónde puede dar'], kinds: ['building'] },
  { id: 'upgrade', g: 'building', special: 'upgrade', t: ['⬆ Upgrade button (becomes a better building, built in place)', '⬆ Botón de mejora (se convierte en un edificio mejor, construido en su sitio)'], kinds: ['building'] },
);

// ==================================================== 🚗 vehicles further, garages ====================================================
const VEHX = {
  card(card) {
    const e = PX.el(); const c = PX.ext(e, 'ModExtension_StudioVehicle'); if (!c) return;
    const { x, P } = c;
    const col = el('input'); col.type = 'color'; col.dataset.key = 'vx#lightColor'; col.value = '#fff2cc';
    col.onchange = () => { const h = col.value; const rgb = [1, 3, 5].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(2)); PX.set(P + 'lightColor', `(${rgb.join(', ')})`); };
    PX.row(card, PX.tx('lights at night', 'luces de noche'), PX.num(PX.val(x, 'lightRadius'), '0', 'vx#light', (v) => PX.set(P + 'lightRadius', v)), PX.tx('cells (0 = none)', 'casillas (0 = ninguna)'), col,
      PX.check(PX.val(x, 'lightAlways') === 'true', 'vx#lightAlways', (on) => PX.set(P + 'lightAlways', on ? 'true' : '')), PX.tx('by day too', 'también de día'));
    const snd = StudioEventsUI.defInput('SoundDef', PX.val(x, 'hornSound'), (v) => PX.set(P + 'hornSound', v)); snd.dataset.key = 'vx#hornSound';
    PX.row(card, PX.tx('horn (scares animals)', 'bocina (asusta animales)'), PX.num(PX.val(x, 'hornRadius'), '0', 'vx#horn', (v) => PX.set(P + 'hornRadius', v)), PX.tx('cells', 'casillas'), snd,
      PX.check(PX.val(x, 'hornScaresTame') === 'true', 'vx#hornTame', (on) => PX.set(P + 'hornScaresTame', on ? 'true' : '')), PX.tx('tame ones too', 'también los domesticados'));
    PX.row(card, PX.tx('can tow a trailer', 'puede remolcar'), PX.check(PX.val(x, 'canTow') === 'true', 'vx#tow', (on) => PX.set(P + 'canTow', on ? 'true' : '')),
      PX.tx('or any parked vehicle', 'o cualquier vehículo aparcado'), PX.check(PX.val(x, 'towAny') === 'true', 'vx#towAny', (on) => PX.set(P + 'towAny', on ? 'true' : '')),
      PX.tx('speed while towing x', 'velocidad remolcando x'), PX.num(PX.val(x, 'towSpeedFactor'), '0.85', 'vx#towSpeed', (v) => PX.set(P + 'towSpeedFactor', v)));
    PX.row(card, PX.tx('it is a trailer (only towed)', 'es un remolque (solo remolcado)'), PX.check(PX.val(x, 'trailer') === 'true', 'vx#trailer', (on) => PX.set(P + 'trailer', on ? 'true' : '')),
      PX.tx('sold by traders', 'lo venden los comerciantes'), PX.check(PX.kids(PX.child(e, 'tradeTags')).some(t0 => t0.textContent.trim() === 'StudioVehicle'), 'vx#traders', (on) => VEHX.traders(on)));
    PX.help(card, PX.tx('A trailer adds its "carries kg" to the vehicle that tows it (caravans). Lights follow the driver at night. Traders: orbital exotic traders, outlander bulk caravans and outlander towns stock it.', 'Un remolque suma sus "kg que carga" al vehículo que lo remolca (caravanas). Las luces siguen al conductor de noche. Comerciantes: los orbitales exóticos, las caravanas de granel y los pueblos forasteros lo venden.'));
  },
  async traders(on) {
    const e = PX.el(); const tags = PX.kids(PX.child(e, 'tradeTags')).map(t0 => t0.textContent.trim());
    if (on && !tags.includes('StudioVehicle')) await Builder.edit([{ op: 'addItem', path: 'tradeTags', value: 'StudioVehicle' }, { op: 'set', path: 'tradeability', value: 'All' }]);
    if (!on) { const i = tags.indexOf('StudioVehicle'); if (i >= 0) await Builder.edit([{ op: 'remove', path: `tradeTags/li[${i}]` }]); }
    if (on) await VEHX.traderPatch();
  },
  async traderPatch() {
    const f = `${S.project}\\Patches\\StudioShared_VehicleTraders.xml`;
    if (await api.exists?.(f)) return;
    const add = (tk) => `  <Operation Class="PatchOperationAdd">\n    <xpath>Defs/TraderKindDef[defName="${tk}"]/stockGenerators</xpath>\n    <value>\n      <li Class="StockGenerator_Tag">\n        <tradeTag>StudioVehicle</tradeTag>\n        <thingDefCountRange>1~2</thingDefCountRange>\n        <countRange>1~1</countRange>\n      </li>\n    </value>\n  </Operation>`;
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by RW-mod studio: traders sell vehicles (a trade tag "StudioVehicle" on each). -->\n<Patch>\n${['Orbital_Exotic', 'Caravan_Outlander_BulkGoods', 'Base_Outlander_Standard'].map(add).join('\n')}\n</Patch>\n`);
  },
  garageCard(card) {
    const e = PX.el(); const c = PX.ext(e, 'ModExtension_StudioGarage');
    if (!c) { const b = el('button', 'mini', PX.tx('make it a garage', 'convertirlo en garaje')); b.dataset.key = 'gr#make'; b.onclick = () => PX.addExt('ModExtension_StudioGarage'); card.appendChild(b); return; }
    const { x, P } = c;
    PX.row(card, PX.tx('reaches', 'alcanza'), PX.num(PX.val(x, 'radius'), '0', 'gr#radius', (v) => PX.set(P + 'radius', v)), PX.tx('cells (0 = on it and next to it)', 'casillas (0 = encima y al lado)'));
    for (const [f, ph, en, es] of [['repairPerHour', '20', 'repairs hit points per hour', 'repara puntos de vida por hora'], ['refuelPerHour', '10', 'refuels per hour (from its own tank when it has one)', 'reposta por hora (de su depósito si tiene)'], ['partsPerDay', '4', 'parts put back per day (vehicle creatures)', 'piezas repuestas por día (criaturas vehículo)'], ['healPerHour', '3', 'heals wounds per hour (vehicle creatures)', 'cura heridas por hora (criaturas vehículo)']])
      PX.row(card, PX.tx(en, es), PX.num(PX.val(x, f), ph, 'gr#' + f, (v) => PX.set(P + f, v)));
    PX.row(card, PX.tx('needs power', 'necesita electricidad'), PX.check(PX.val(x, 'needsPower') !== 'false', 'gr#power', (on) => PX.set(P + 'needsPower', on ? '' : 'false')));
  },
};
window.BUILD_SPECIALS.vehMore = { has: () => !!PX.ext(PX.el(), 'ModExtension_StudioVehicle'), render: (card) => VEHX.card(card) };
window.BUILD_SPECIALS.garage = { has: () => !!PX.ext(PX.el(), 'ModExtension_StudioGarage'), add: () => PX.addExt('ModExtension_StudioGarage'), render: (card) => VEHX.garageCard(card) };
window.BUILD_CAPS.push(
  { id: 'vehMore', g: 'worn', special: 'vehMore', t: ['💡 Lights, horn, towing, trailers, traders', '💡 Luces, bocina, remolque, remolques, comerciantes'], kinds: ['apparel', 'item'] },
  { id: 'garage', g: 'building', special: 'garage', t: ['🔧 Garage: repairs and refuels parked vehicles by itself', '🔧 Garaje: repara y reposta vehículos aparcados por sí mismo'], kinds: ['building'] },
);

// ==================================================== 🐎 saddles, riders, requests ====================================================
const MOUNTX = {
  saddleCard(card) {
    const e = PX.el(); const c = PX.ext(e, 'ModExtension_StudioSaddle');
    if (!c) { const b = el('button', 'mini', PX.tx('make it a saddle / barding', 'convertirlo en silla / barda')); b.dataset.key = 'sd#make'; b.onclick = () => PX.addExt('ModExtension_StudioSaddle', [['slot', 'saddle']]); card.appendChild(b); return; }
    const { x, P } = c;
    PX.row(card, PX.tx('slot (one item each)', 'ranura (un objeto cada una)'), PX.sel([['saddle', PX.tx('saddle', 'silla')], ['barding', PX.tx('barding (armour)', 'barda (armadura)')], ['bags', PX.tx('bags', 'alforjas')], ['other', PX.tx('other', 'otro')]], PX.val(x, 'slot') || 'saddle', 'sd#slot', (v) => PX.set(P + 'slot', v)));
    PX.row(card, PX.tx('riding speed x', 'velocidad montando x'), PX.num(PX.val(x, 'speedFactor'), '1', 'sd#speed', (v) => PX.set(P + 'speedFactor', v)), PX.tx('fits body size', 'cabe tamaño'), PX.num(PX.val(x, 'minSize'), '0', 'sd#min', (v) => PX.set(P + 'minSize', v), '50px'), '–', PX.num(PX.val(x, 'maxSize'), '99', 'sd#max', (v) => PX.set(P + 'maxSize', v), '50px'));
    for (const [list, en, es] of [['statOffsets', 'the mount\'s stats + (armour, carrying…)', 'stats de la montura + (armadura, carga…)'], ['riderStatOffsets', 'the rider\'s stats while riding +', 'stats del jinete al montar +']]) {
      const box = el('div', 'bchips');
      for (const s of PX.kids(PX.child(x, list))) {
        const ch = el('span', 'bchip on', s.tagName + ' ');
        const n = el('input'); n.type = 'number'; n.step = 'any'; n.value = s.textContent.trim(); n.style.width = '58px'; n.onchange = () => PX.set(`${P}${list}/${s.tagName}`, n.value);
        const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${P}${list}/${s.tagName}` }]);
        ch.append(n, rm); box.appendChild(ch);
      }
      const add = StudioEventsUI.defInput('StatDef', '', (v) => v && PX.set(`${P}${list}/${v}`, '0.1')); add.dataset.key = 'sd#add#' + list; box.appendChild(add);
      PX.row(card, PX.tx(en, es), box);
    }
    PX.row(card, PX.tx('picture on the mount (Graphic_Multi)', 'dibujo en la montura (Graphic_Multi)'), PX.txt(PX.val(x, 'texPath'), 'Things/…/Saddle', 'sd#tex', (v) => PX.set(P + 'texPath', v), '200px'), PX.tx('scale', 'escala'), PX.num(PX.val(x, 'drawScale'), '1', 'sd#scale', (v) => PX.set(P + 'drawScale', v), '50px'));
    PX.help(card, PX.tx('Right-click a mount with a colonist: "Put … on …". The mount has a button to take it off. The picture needs _north, _east and _south like the animal\'s own.', 'Clic derecho en una montura con un colono: "Poner … en …". La montura tiene un botón para quitarla. El dibujo necesita _north, _east y _south como el del animal.'));
  },
  riderCard(card) {
    const e = PX.el(); const c = PX.comp(e, 'CompProperties_StudioMount'); if (!c) return;
    const { x, P } = c;
    PX.row(card, PX.tx('rider\'s shooting accuracy x', 'precisión de disparo del jinete x'), PX.num(PX.val(x, 'riderShooting'), '1', 'rx#shoot', (v) => PX.set(P + 'riderShooting', v)), PX.tx('melee hit chance x', 'acierto cuerpo a cuerpo x'), PX.num(PX.val(x, 'riderMelee'), '1', 'rx#melee', (v) => PX.set(P + 'riderMelee', v)));
    const has = (Overview.nodes || []).some(n => n.defName === Builder.node.defName + '_Foals');
    const b = el('button', 'mini', has ? PX.tx('foals inherit speed ✓ (edit it)', 'las crías heredan velocidad ✓ (editar)') : PX.tx('foals inherit their parents\' speed', 'las crías heredan la velocidad de sus padres')); b.dataset.key = 'rx#foals';
    b.onclick = () => has ? Builder.select(Builder.node.defName + '_Foals') : MOUNTX.foals();
    PX.line(card, b);
  },
  async foals() {
    const ns = await StudioEventsUI.namespace(); const me = Builder.node.defName;
    await Builder.addDefs('MountValues', [`  <${ns}.StudioValuesDef>\n    <defName>${me}_Foals</defName>\n    <label>bloodline</label>\n    <things>\n      <li>${me}</li>\n    </things>\n    <values>\n      <li>\n        <key>speed</key>\n        <label>speed</label>\n        <stat>MoveSpeed</stat>\n        <min>0.85</min>\n        <max>1.15</max>\n        <mutation>0.03</mutation>\n      </li>\n    </values>\n  </${ns}.StudioValuesDef>`]);
    await Builder.afterChange(me);
    await StudioEventsUI.build();
  },
  requestCard(card) {
    const e = PX.el(); const c = PX.ext(e, 'ModExtension_StudioRequest'); if (!c) return;
    const { x, P } = c;
    const box = el('div', 'bchips');
    PX.kids(PX.child(x, 'things')).forEach((th, i) => { const ch = el('span', 'bchip on', th.textContent.trim() + ' '); const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${P}things/li[${i}]` }]); ch.appendChild(rm); box.appendChild(ch); });
    const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'things', value: v }])); add.dataset.key = 'rq#add'; box.appendChild(add);
    PX.row(card, PX.tx('they ask for one of', 'piden uno de'), box);
    POOLUI.inline(card, x, P, 'pool', 'rq#pool', PX.tx('or from a pool', 'o de una bolsa'), ['def', 'source', 'pool']);
    PX.row(card, PX.tx('how many', 'cuántos'), PX.txt(PX.val(x, 'count'), '1', 'rq#count', (v) => PX.set(P + 'count', v), '60px'), PX.tx('pay x its value', 'pagan x su valor'), PX.num(PX.val(x, 'rewardFactor'), '1.6', 'rq#reward', (v) => PX.set(P + 'rewardFactor', v)),
      PX.tx('goodwill', 'buena voluntad'), PX.num(PX.val(x, 'goodwill'), '12', 'rq#goodwill', (v) => PX.set(P + 'goodwill', v)), PX.tx('days', 'días'), PX.txt(PX.val(x, 'days'), '15~30', 'rq#days', (v) => PX.set(P + 'days', v), '60px'));
  },
};
window.BUILD_SPECIALS.saddle = { has: () => !!PX.ext(PX.el(), 'ModExtension_StudioSaddle'), add: () => PX.addExt('ModExtension_StudioSaddle', [['slot', 'saddle']]), render: (card) => MOUNTX.saddleCard(card) };
window.BUILD_SPECIALS.riderMore = { has: () => !!PX.comp(PX.el(), 'CompProperties_StudioMount'), render: (card) => MOUNTX.riderCard(card) };
window.BUILD_SPECIALS.requestCard = { has: () => !!PX.ext(PX.el(), 'ModExtension_StudioRequest'), render: (card) => MOUNTX.requestCard(card) };
window.BUILD_CAPS.push(
  { id: 'saddle', g: 'held', special: 'saddle', t: ['🐎 Saddle / barding for mounts (stats, rider stats, picture)', '🐎 Silla / barda para monturas (stats, stats del jinete, dibujo)'], kinds: ['item', 'apparel'] },
  { id: 'riderMore', g: 'has', special: 'riderMore', t: ['🏹 Riders: mounted archery, foals inherit speed', '🏹 Jinetes: tiro a caballo, las crías heredan velocidad'], kinds: ['animal', 'race'] },
  { id: 'requestCard', g: 'basic', special: 'requestCard', t: ['📦 What they ask for and what they pay', '📦 Lo que piden y lo que pagan'], kinds: ['auto', 'incident'] },
);

// ============================================== 💥 new hit effects, ✈ homing and splitting ==============================================
PROJ.MENU.push(['pr.g.stand', [
  ['TurnInto', 'TurnInto', { thing: 'Gold', count: '5', amount: '10' }], ['Repair', 'Repair', { amount: '0', radius: '3' }],
  ['Delayed', 'Delayed', { amount: '3', radius: '1.9', count: '2' }], ['Field', 'Field', { amount: '6', radius: '2.5', gas: 'Fire', damage: 'Burn', count: '2' }],
  ['Chain', 'Chain', { count: '3', radius: '7', amount: '8' }], ['Split', 'Split', { count: '4', radius: '3' }], ['Pool', 'Pool', {}]]]);
Object.assign(PROJ.FIELDS, {
  TurnInto: [['thing', 'ThingDef'], ['stuff', 'ThingDef'], ['count', 'n'], ['amount', 'n']], Repair: [['amount', 'n'], ['radius', 'n']],
  Delayed: [['amount', 'n'], ['radius', 'n'], ['damage', 'DamageDef'], ['count', 'n']], Field: [['amount', 'n'], ['radius', 'n'], ['gas', 'look'], ['damage', 'DamageDef'], ['hediff', 'HediffDef'], ['count', 'n']],
  Chain: [['count', 'n'], ['radius', 'n'], ['damage', 'DamageDef'], ['amount', 'n']], Split: [['thing', 'ThingDef'], ['count', 'n'], ['radius', 'n']], Pool: [['pool', 'pool']],
});
// the 💥 card's rows use 'gas' for every kind: a field's look gets its own list
{
  const oldDoes = PROJ.doesCard;
  PROJ.doesCard = function (card) {
    oldDoes.call(PROJ, card);
    // pools in effect rows: the generic row shows a def box; swap it for the project's pools
    card.querySelectorAll('[data-key^="pr#pool#"]').forEach(w => { const i = w.dataset.key.split('#')[2]; const k = PROJ.extIdx(AR.el()); const li = AR.kids(AR.child(AR.kids(AR.child(AR.el(), 'modExtensions'))[k], 'effects'))[+i]; const s = PX.sel([['', '—'], ...POOLUI.pools().map(p => [p, p])], AR.val(li, 'pool') || '', 'pr#poolSel#' + i, (v) => AR.set(`modExtensions/li[${k}]/effects/li[${i}]/pool`, v)); (w.closest('.sedef') || w).replaceWith(s); });
  };
  const oldFlight = PROJ.flightCard;
  PROJ.flightCard = function (card) {
    oldFlight.call(PROJ, card);
    const e = AR.el(); const k = PROJ.extIdx(e);
    const x = k >= 0 ? AR.kids(AR.child(e, 'modExtensions'))[k] : null;
    const P = `modExtensions/li[${k}]/`;
    const setX = (f, v) => k >= 0 && PROJ.isOurs(e) ? AR.set(P + f, v) : PROJ.ensure((b) => [v === '' || v == null ? { op: 'remove', path: b + f } : { op: 'set', path: b + f, value: String(v) }]);
    AR.row(card, PX.tx('homing (follows its target)', 'teledirigido (sigue a su objetivo)'), AR.check(AR.val(x, 'homing') === 'true', 'pr#homing', (on) => setX('homing', on ? 'true' : '')));
    const into = StudioEventsUI.defInput('ThingDef', AR.val(x, 'splitInto') || '', (v) => setX('splitInto', v)); into.dataset.key = 'pr#splitInto';
    AR.row(card, PX.tx('splits in the air into', 'se divide en el aire en'), AR.num(AR.val(x, 'splitCount'), '0', 'pr#splitCount', (v) => setX('splitCount', v), '50px'), PX.tx('at', 'a'), AR.num(AR.val(x, 'splitAt'), '0.5', 'pr#splitAt', (v) => setX('splitAt', v), '50px'),
      PX.tx('of the way, spread', 'del camino, abiertos'), AR.num(AR.val(x, 'splitSpread'), '30', 'pr#splitSpread', (v) => setX('splitSpread', v), '50px'), '°', into);
    AR.row(card, PX.tx('speed x', 'velocidad x'), AR.num(AR.val(x, 'speedFactor'), '1', 'pr#speedFactor', (v) => setX('speedFactor', v), '50px'), PX.tx('(rolled guns change it per gun)', '(las armas aleatorias lo cambian por arma)'));
  };
}

// ====================================================== the templates ======================================================
const RV_T = {
  pool: (o) => `  <{NS}.StudioPoolDef>\n    <defName>{P}_{N}</defName>\n    <label>{L}</label>\n    <picks>${o.picks || '1~1'}</picks>\n    <entries>\n${o.entries.map(en => `      <li>\n${Object.entries(en).map(([k, v]) => Array.isArray(v) ? `        <${k}>\n${v.map(c => `          <li>${c}</li>`).join('\n')}\n        </${k}>` : typeof v === 'object' ? `        <${k}>\n${Object.entries(v).map(([k2, v2]) => `          <${k2}>${v2}</${k2}>`).join('\n')}\n        </${k}>` : `        <${k}>${v}</${k}>`).join('\n')}\n      </li>`).join('\n')}\n    </entries>\n  </{NS}.StudioPoolDef>`,
  entries: (list, ind) => list.map(en => `${ind}<li>\n${Object.entries(en).map(([k, v]) => Array.isArray(v) ? `${ind}  <${k}>\n${v.map(c => `${ind}    <li>${c}</li>`).join('\n')}\n${ind}  </${k}>` : typeof v === 'object' ? `${ind}  <${k}>\n${Object.entries(v).map(([k2, v2]) => `${ind}    <${k2}>${v2}</${k2}>`).join('\n')}\n${ind}  </${k}>` : `${ind}  <${k}>${v}</${k}>`).join('\n')}\n${ind}</li>`).join('\n'),
  PALETTES: [['#ff4a4a', '#ffd0d0'], ['#4a8aff', '#d0e0ff'], ['#4adf7a', '#d0ffe0'], ['#c84aff', '#f0d0ff'], ['#ffc83a', '#fff0c0'], ['#20e0e0', '#c0ffff'], ['#303030', '#ff3030'], ['#f0f0f0', '#a0c0ff']],
  PREFIX: ['Vorpal', 'Howling', 'Gilded', 'Ashen', 'Moonlit', 'Feral', 'Hollow', 'Crimson', 'Silent', 'Storm'],
  NOUN: ['Whisper', 'Fang', 'Verdict', 'Comet', 'Widow', 'Ember', 'Hymn', 'Thorn', 'Oracle', 'Lantern'],
};
window.BUILD_TEMPLATES.push(
  { id: 'poolEmpty', cat: 'random', icon: '🎲', t: ['Pool (pick at random from a list of anything)', 'Bolsa (elegir al azar de una lista de lo que sea)'],
    d: ['A named pool: things, creatures, hediffs, genes, numbers, names, colours, hit effects, other pools or "every … in the game". Rules, stands, summons, bullets and rolled items pick from it.', 'Una bolsa con nombre: cosas, criaturas, hediffs, genes, números, nombres, colores, efectos de golpe, otras bolsas o "todo … del juego". Las reglas, stands, invocaciones, balas y objetos aleatorios eligen de ella.'],
    label: ['amber pool', 'bolsa ámbar'], file: 'Pools', xml: [RV_T.pool({ entries: [{ def: 'Steel', amount: '10~20', weight: '3' }, { def: 'Gold', amount: '1~3' }, { source: 'Metals' }] })] },
  { id: 'poolGuns', cat: 'random', icon: '🔫', t: ['Pool: every gun in the game (mods too)', 'Bolsa: toda arma de fuego del juego (mods también)'],
    d: ['Every ranged weapon the game and your mods have, with filters (value, tech level, a mod, a tag).', 'Toda arma a distancia del juego y tus mods, con filtros (valor, nivel tecnológico, un mod, una etiqueta).'],
    label: ['any gun', 'cualquier arma'], file: 'Pools', xml: [RV_T.pool({ entries: [{ source: 'Guns' }] })] },
  { id: 'poolPalettes', cat: 'random', icon: '🎨', t: ['Pool: colour palettes', 'Bolsa: paletas de colores'], d: ['Eight palettes of two colours each (main + second).', 'Ocho paletas de dos colores (principal + segundo).'],
    label: ['bright palettes', 'paletas vivas'], file: 'Pools', xml: [RV_T.pool({ entries: RV_T.PALETTES.map(p => ({ colors: p })) })] },
  { id: 'poolNames', cat: 'random', icon: '🔤', t: ['Pool: names (words)', 'Bolsa: nombres (palabras)'], d: ['Ten words to join into names.', 'Diez palabras para unir en nombres.'],
    label: ['name words', 'palabras de nombre'], file: 'Pools', xml: [RV_T.pool({ entries: RV_T.NOUN.map(w => ({ text: w })) })] },
  { id: 'poolBullets', cat: 'random', icon: '💥', t: ['Pool: bullet effects', 'Bolsa: efectos de bala'], d: ['Hit effects a bullet can roll: fire, stun, a push, a small explosion, chain lightning, a burning field, a delayed bomb, gold.', 'Efectos que una bala puede sacar: fuego, aturdir, empujar, una pequeña explosión, rayo en cadena, un campo ardiente, una bomba retardada, oro.'],
    label: ['bullet effects', 'efectos de bala'], file: 'Pools', xml: [RV_T.pool({ entries: [{ effect: { kind: 'Fire', amount: '4', chance: '0.2' } }, { effect: { kind: 'Stun', amount: '1.5', chance: '0.25' } }, { effect: { kind: 'Push', amount: '2', chance: '0.3' } }, { effect: { kind: 'Explosion', radius: '1.5', amount: '12', chance: '0.15' } }, { effect: { kind: 'Chain', count: '2', radius: '6', amount: '6', chance: '0.25' } }, { effect: { kind: 'Field', radius: '1.5', amount: '4', gas: 'Fire', damage: 'Burn', count: '2', chance: '0.2' } }, { effect: { kind: 'Delayed', amount: '3', radius: '1.9', count: '2', chance: '0.15' } }, { effect: { kind: 'TurnInto', thing: 'Gold', count: '5', amount: '10', chance: '0.02' }, weight: '0.3' }] })] },
  { id: 'magicGun', cat: 'random', icon: '✨', t: ['Magic random gun (every one made is different)', 'Arma mágica aleatoria (cada una que se hace es distinta)'],
    d: ['Each one made borrows the picture of a random gun (the game\'s or any mod\'s), takes colours from a palette, a size and a name of two words; its quality gives stat points (awful 5, good 15, masterwork 30-34, legendary 40-48) shared out between damage, range, rest, aiming, bullets per shot, accuracy, bullet speed and armour piercing; its bullet rolls 1-2 effects (fire, chain lightning, a delayed bomb, homing, splitting…). Everything can be changed.', 'Cada una que se hace toma el dibujo de un arma al azar (del juego o de cualquier mod), colores de una paleta, un tamaño y un nombre de dos palabras; su calidad da puntos (horrible 5, buena 15, obra maestra 30-34, legendaria 40-48) repartidos entre daño, alcance, descanso, apuntar, balas por disparo, precisión, velocidad de bala y perforación; su bala saca 1-2 efectos (fuego, rayo en cadena, bomba retardada, teledirigida, que se divide…). Todo se puede cambiar.'],
    label: ['wild relic', 'reliquia salvaje'], file: 'Weapons', xml: [`  <ThingDef ParentName="BaseHumanMakeableGun">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>{NS}.ThingWithComps_StudioRolled</thingClass>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponRanged/ChargeRifle</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <soundInteract>Interact_ChargeRifle</soundInteract>
    <techLevel>Spacer</techLevel>
    <statBases>
      <WorkToMake>32000</WorkToMake>
      <Mass>3.5</Mass>
      <AccuracyTouch>0.6</AccuracyTouch>
      <AccuracyShort>0.65</AccuracyShort>
      <AccuracyMedium>0.6</AccuracyMedium>
      <AccuracyLong>0.5</AccuracyLong>
      <RangedWeapon_Cooldown>1.6</RangedWeapon_Cooldown>
    </statBases>
    <costList>
      <Steel>60</Steel>
      <Gold>10</Gold>
      <ComponentIndustrial>4</ComponentIndustrial>
    </costList>
    <recipeMaker>
      <researchPrerequisite>Gunsmithing</researchPrerequisite>
      <skillRequirements>
        <Crafting>6</Crafting>
      </skillRequirements>
    </recipeMaker>
    <weaponTags>
      <li>SpacerGun</li>
    </weaponTags>
    <verbs>
      <li>
        <verbClass>{NS}.Verb_StudioShoot</verbClass>
        <hasStandardCommand>true</hasStandardCommand>
        <defaultProjectile>{P}_{N}_Shot</defaultProjectile>
        <warmupTime>1.1</warmupTime>
        <range>26.9</range>
        <burstShotCount>1</burstShotCount>
        <ticksBetweenBurstShots>8</ticksBetweenBurstShots>
        <soundCast>Shot_ChargeRifle</soundCast>
        <muzzleFlashScale>9</muzzleFlashScale>
      </li>
    </verbs>
    <tools>
      <li>
        <label>stock</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2</cooldownTime>
      </li>
    </tools>
    <comps>
      <li Class="{NS}.CompProperties_StudioRoll">
        <look>
          <entries>
            <li>
              <source>Guns</source>
            </li>
          </entries>
        </look>
        <keepOwnLook>0.1</keepOwnLook>
        <palette>
          <entries>
${RV_T.entries(RV_T.PALETTES.map(p => ({ colors: p })), '            ')}
          </entries>
        </palette>
        <tintStrength>0.6</tintStrength>
        <size>0.85~1.25</size>
        <nameParts>
          <li>
            <entries>
${RV_T.entries(RV_T.PREFIX.map(w => ({ text: w })), '              ')}
            </entries>
          </li>
          <li>
            <entries>
${RV_T.entries(RV_T.NOUN.map(w => ({ text: w })), '              ')}
            </entries>
          </li>
        </nameParts>
        <pointsByQuality>
${ROLLUI.Q.map(q => `          <li>\n            <quality>${q}</quality>\n            <points>${ROLLUI.QDEF[q]}</points>\n          </li>`).join('\n')}
        </pointsByQuality>
        <stats>
${[['Damage', '0.06', '3'], ['Range', '0.04', '2', '', '10'], ['Cooldown', '0.04', '2', '', '10'], ['Warmup', '0.05', '1', '', '10'], ['Burst', '0.5', '1', '2', '8'], ['BurstSpeed', '0.05', '1', '', '8', 'BurstGun'], ['Accuracy', '0.02', '2', '', '12'], ['BulletSpeed', '0.08', '1', '', '10'], ['ArmorPen', '0.05', '1', '', '10'], ['BulletEffect', '0.34', '0.6', '3', '6']].map(([w, pp, wt, cost, max, needs]) => `          <li>\n            <what>${w}</what>\n            <perPoint>${pp}</perPoint>\n            <weight>${wt}</weight>${cost ? `\n            <cost>${cost}</cost>` : ''}${max ? `\n            <max>${max}</max>` : ''}${needs ? `\n            <needs>${needs}</needs>` : ''}\n          </li>`).join('\n')}
        </stats>
        <bullet>
          <entries>
${RV_T.entries([{ effect: { kind: 'Fire', amount: '4', chance: '0.2' } }, { effect: { kind: 'Stun', amount: '1.5', chance: '0.25' } }, { effect: { kind: 'Push', amount: '2', chance: '0.3' } }, { effect: { kind: 'Explosion', radius: '1.5', amount: '12', chance: '0.15' } }, { effect: { kind: 'Chain', count: '2', radius: '6', amount: '6', chance: '0.25' } }, { effect: { kind: 'Field', radius: '1.5', amount: '4', gas: 'Fire', damage: 'Burn', count: '2', chance: '0.2' } }, { effect: { kind: 'Delayed', amount: '3', radius: '1.9', count: '2', chance: '0.15' } }, { effect: { kind: 'TurnInto', thing: 'Gold', count: '5', amount: '10', chance: '0.02' }, weight: '0.3' }, { text: 'pierce' }, { text: 'homing' }, { text: 'split:3', weight: '0.5' }, { text: 'fast' }], '            ')}
          </entries>
        </bullet>
        <bulletEffects>1~2</bulletEffects>
      </li>
    </comps>
  </ThingDef>`, ARMORY_T.proj({ name: '{P}_{N}_Shot', label: '{L} shot', tex: 'Things/{P}/Projectiles/{N}_Shot', glow: true, pj: { damageDef: 'Bullet', damageAmountBase: '12', armorPenetrationBase: '0.2', speed: '75' } })],
    after: async (main, P, N) => { await VehicleArt.makeColored('laserBolt', `Things/${P}/Projectiles/${N}_Shot`, '#ffffff'); } },
  { id: 'magicArmor', cat: 'random', icon: '🛡', t: ['Random armour vest (colour, name, points by quality)', 'Chaleco aleatorio (color, nombre, puntos por calidad)'],
    d: ['A vest whose colour comes from a palette and whose quality gives points shared between armour, move speed of the wearer and value.', 'Un chaleco cuyo color sale de una paleta y cuya calidad da puntos repartidos entre armadura, velocidad de quien lo lleva y valor.'],
    label: ['wanderer vest', 'chaleco errante'], file: 'Apparel', xml: [`  <ThingDef ParentName="ApparelMakeableBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>{NS}.Apparel_StudioRolled</thingClass>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/FlakVest/FlakVest</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <costStuffCount>50</costStuffCount>
    <stuffCategories>
      <li>Fabric</li>
      <li>Leathery</li>
    </stuffCategories>
    <statBases>
      <WorkToMake>6000</WorkToMake>
      <Mass>3</Mass>
      <StuffEffectMultiplierArmor>0.6</StuffEffectMultiplierArmor>
    </statBases>
    <thingCategories>
      <li>Apparel</li>
    </thingCategories>
    <recipeMaker>
      <recipeUsers>
        <li>ElectricTailoringBench</li>
        <li>HandTailoringBench</li>
      </recipeUsers>
    </recipeMaker>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
      </bodyPartGroups>
      <wornGraphicPath>Things/Pawn/Humanlike/Apparel/FlakVest/FlakVest</wornGraphicPath>
      <layers>
        <li>Middle</li>
      </layers>
      <tags>
        <li>IndustrialMilitaryBasic</li>
      </tags>
    </apparel>
    <comps>
      <li Class="{NS}.CompProperties_StudioRoll">
        <palette>
          <entries>
${RV_T.entries(RV_T.PALETTES.map(p => ({ colors: p })), '            ')}
          </entries>
        </palette>
        <tintStrength>0.8</tintStrength>
        <nameParts>
          <li>
            <entries>
${RV_T.entries(RV_T.PREFIX.map(w => ({ text: w })), '              ')}
            </entries>
          </li>
        </nameParts>
        <pointsByQuality>
${ROLLUI.Q.map(q => `          <li>\n            <quality>${q}</quality>\n            <points>${ROLLUI.QDEF[q]}</points>\n          </li>`).join('\n')}
        </pointsByQuality>
        <stats>
          <li>\n            <what>Stat</what>\n            <stat>ArmorRating_Sharp</stat>\n            <perPoint>0.02</perPoint>\n            <weight>3</weight>\n          </li>
          <li>\n            <what>Stat</what>\n            <stat>ArmorRating_Blunt</stat>\n            <perPoint>0.02</perPoint>\n            <weight>2</weight>\n          </li>
          <li>\n            <what>WielderStat</what>\n            <stat>MoveSpeed</stat>\n            <perPoint>0.05</perPoint>\n            <weight>1</weight>\n            <max>8</max>\n          </li>
          <li>\n            <what>Value</what>\n            <perPoint>0.03</perPoint>\n            <weight>1</weight>\n          </li>
        </stats>
      </li>
    </comps>
  </ThingDef>`] },
);

// ---- horse races: three more activity steps ----
ActivitiesUI.STEPS.push('Mount', 'Race', 'GetOff');

// ---- first pictures (vehicleart.js shapes, drawn facing north on 128 x 128) ----
Object.assign(VehicleArt.shapes, {
  trailer(x, c) { VehicleArt.wheels(x, [[30, 60], [86, 60]], 12, 22); VehicleArt.rrect(x, 34, 24, 60, 84, 6, c, '#1a1a1a'); VehicleArt.rrect(x, 40, 30, 48, 72, 4, VehicleArt.shade(c, 0.8), null); x.fillStyle = '#333'; x.fillRect(60, 4, 8, 22); },
  garage(x, c) { x.fillStyle = '#3a3a3a'; x.fillRect(4, 4, 120, 120); x.fillStyle = c; for (let i = 0; i < 6; i++) x.fillRect(8 + i * 20, 8, 10, 112); x.fillStyle = '#ffd23a'; x.fillRect(4, 4, 120, 8); x.fillRect(4, 116, 120, 8); x.fillStyle = '#222'; x.fillRect(44, 40, 40, 48); x.fillStyle = '#8a8a8a'; x.fillRect(50, 46, 28, 36); },
  saddle(x, c) { VehicleArt.rrect(x, 40, 34, 48, 60, 18, c, '#2a1a0a'); VehicleArt.rrect(x, 48, 44, 32, 22, 10, VehicleArt.shade(c, 0.75), null); x.fillStyle = '#c8a040'; x.fillRect(36, 70, 8, 16); x.fillRect(84, 70, 8, 16); },
  barding(x, c) { VehicleArt.rrect(x, 30, 18, 68, 92, 16, c, '#1a1a1a'); x.fillStyle = VehicleArt.shade(c, 0.7); for (let y = 26; y < 104; y += 14) x.fillRect(34, y, 60, 4); x.fillStyle = '#d0d0d0'; x.fillRect(60, 18, 8, 92); },
  arrow(x, c) { x.fillStyle = '#6a4a2a'; x.fillRect(61, 30, 6, 90); x.fillStyle = c; x.beginPath(); x.moveTo(64, 2); x.lineTo(80, 34); x.lineTo(64, 28); x.lineTo(48, 34); x.closePath(); x.fill(); x.fillStyle = '#e0c060'; x.beginPath(); x.arc(64, 40, 7, 0, 7); x.fill(); },
  kit(x, c) { VehicleArt.rrect(x, 20, 36, 88, 64, 8, c, '#1a1a1a'); x.fillStyle = '#ffd23a'; x.fillRect(20, 60, 88, 10); x.fillStyle = '#1a1a1a'; x.fillRect(56, 26, 16, 14); },
});

{
  const V = VehiclesUI.vehicle;
  const ac = (o) => { const xs = ActivitiesUI.xml(o); xs[0] = xs[0].replace('    <romanceChance>', '    <winnerMemory>{P}_{N}Won</winnerMemory>\n    <romanceChance>'); xs.push(`  <ThoughtDef>\n    <defName>{P}_{N}Won</defName>\n    <durationDays>3</durationDays>\n    <stackLimit>3</stackLimit>\n    <stages>\n      <li>\n        <label>won a race</label>\n        <description>I won the race!</description>\n        <baseMoodEffect>6</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`); return xs; };
  window.BUILD_TEMPLATES.push(
    // ⭐ a stand: the gift (hediff with the bond, its first power rolled from a pool, "kills someone" rules), the being, the arrow
    { id: 'standGift', cat: 'random', icon: '⭐', t: ['Stand (the gift + its being + an arrow that wakes it)', 'Stand (el don + su ser + una flecha que lo despierta)'],
      d: ['A gift (hediff) that lets its person summon a spirit bound to them: it stays within 6 cells, shares half its damage with its user, fights enemies near them, goes away when the user is downed; buttons on the user (attack, go, come back, guard). When the gift wakes, a power is rolled from a pool; killing another gifted person heals and tells it. Comes with the arrow: used, it wakes the gift (or hurts badly, 20 %).', 'Un don (hediff) con el que su persona invoca un espíritu ligado a ella: se queda a 6 casillas, comparte la mitad de su daño con su usuario, lucha contra enemigos cercanos, se va cuando el usuario cae; botones en el usuario (atacar, ir, volver, proteger). Cuando el don despierta, se tira un poder de una bolsa; matar a otra persona con el don la cura y lo cuenta. Viene con la flecha: al usarla despierta el don (o hiere mucho, 20 %).'],
      label: ['amber gift', 'don ámbar'], file: 'Stands',
      after: async (main, P, N) => { await VehicleArt.makeColored('arrow', `Things/${P}/Items/${N}Arrow`, '#d0b040'); },
      xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <everCurableByItem>false</everCurableByItem>
    <defaultLabelColor>(0.6, 0.8, 1)</defaultLabelColor>
    <comps>
      <li Class="{NS}.HediffCompProperties_StudioStand">
        <kind>{P}_{N}Spirit</kind>
        <range>6</range>
        <shareDamage>0.5</shareDamage>
        <control>ThroughUser</control>
        <cooldownTicks>600</cooldownTicks>
        <names>
          <entries>
${RV_T.entries(['Amber Hymn', 'Silver Widow', 'Iron Lantern', 'Pale Comet', 'Quiet Thorn'].map(w => ({ text: w })), '            ')}
          </entries>
        </names>
      </li>
      <li Class="{NS}.HediffCompProperties_Events">
        <rules>
          <li>
            <on>Added</on>
            <maxTimes>1</maxTimes>
            <actions>
              <li Class="{NS}.Action_Pool">
                <pool>
                  <entries>
                    <li>
                      <type>TraitDef</type>
                      <def>Tough</def>
                    </li>
                    <li>
                      <type>TraitDef</type>
                      <def>Nimble</def>
                    </li>
                    <li>
                      <type>TraitDef</type>
                      <def>Brawler</def>
                    </li>
                    <li>
                      <type>TraitDef</type>
                      <def>FastLearner</def>
                    </li>
                  </entries>
                </pool>
                <message>{PAWN}'s gift wakes: {PICK}.</message>
              </li>
            </actions>
          </li>
          <li>
            <on>Killed</on>
            <otherNeedsHediff>{P}_{N}</otherNeedsHediff>
            <actions>
              <li Class="{NS}.Action_Heal" />
              <li Class="{NS}.Action_Message">
                <text>{PAWN} defeated another gifted one, {OTHER}, and feels stronger.</text>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </comps>
  </HediffDef>`, `  <ThingDef ParentName="AnimalThingBase">
    <defName>{P}_{N}Spirit</defName>
    <label>{L} spirit</label>
    <description>A being bound to its user: only those with the gift can see it.</description>
    <statBases>
      <MoveSpeed>5.5</MoveSpeed>
      <MarketValue>0</MarketValue>
      <ComfyTemperatureMin>-100</ComfyTemperatureMin>
      <ComfyTemperatureMax>200</ComfyTemperatureMax>
      <ArmorRating_Sharp>0.3</ArmorRating_Sharp>
      <ArmorRating_Blunt>0.3</ArmorRating_Blunt>
      <ToxicResistance>1</ToxicResistance>
      <Wildness>0</Wildness>
    </statBases>
    <race>
      <body>QuadrupedAnimalWithPaws</body>
      <needsRest>false</needsRest>
      <foodType>None</foodType>
      <hasGenders>false</hasGenders>
      <intelligence>Animal</intelligence>
      <trainability>None</trainability>
      <baseBodySize>1</baseBodySize>
      <baseHealthScale>1.5</baseHealthScale>
      <lifeExpectancy>1000</lifeExpectancy>
      <bloodDef IsNull="True" />
      <lifeStageAges>
        <li>
          <def>AnimalAdult</def>
          <minAge>0</minAge>
        </li>
      </lifeStageAges>
      <soundMeleeHitPawn>Pawn_Melee_BigBash_HitPawn</soundMeleeHitPawn>
      <soundMeleeHitBuilding>Pawn_Melee_BigBash_HitBuilding</soundMeleeHitBuilding>
      <soundMeleeMiss>Pawn_Melee_BigBash_Miss</soundMeleeMiss>
    </race>
    <tools>
      <li>
        <label>fist</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>16</power>
        <cooldownTime>1.4</cooldownTime>
        <linkedBodyPartsGroup>FrontLeftPaw</linkedBodyPartsGroup>
      </li>
      <li>
        <label>fist</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>16</power>
        <cooldownTime>1.4</cooldownTime>
        <linkedBodyPartsGroup>FrontRightPaw</linkedBodyPartsGroup>
      </li>
    </tools>
  </ThingDef>`, `  <PawnKindDef ParentName="AnimalKindBase">
    <defName>{P}_{N}Spirit</defName>
    <label>{L} spirit</label>
    <race>{P}_{N}Spirit</race>
    <combatPower>90</combatPower>
    <lifeStages>
      <li>
        <bodyGraphicData>
          <texPath>Things/Pawn/Animal/Warg/Warg</texPath>
          <drawSize>1.9</drawSize>
          <color>(120, 180, 255)</color>
        </bodyGraphicData>
        <dessicatedBodyGraphicData>
          <texPath>Things/Pawn/Animal/Warg/Dessicated_Warg</texPath>
          <drawSize>1.9</drawSize>
        </dessicatedBodyGraphicData>
      </li>
    </lifeStages>
  </PawnKindDef>`, `  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}Arrow</defName>
    <label>{L} arrow</label>
    <description>An old arrowhead. Whoever it pierces either wakes a gift or is badly hurt.</description>
    <graphicData>
      <texPath>Things/{P}/Items/{N}Arrow</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>900</MarketValue>
      <Mass>0.4</Mass>
    </statBases>
    <thingCategories>
      <li>Items</li>
    </thingCategories>
    <comps>
      <li Class="CompProperties_Usable">
        <useJob>UseItem</useJob>
        <useLabel>Pierce yourself with {0_label}</useLabel>
        <useDuration>120</useDuration>
      </li>
      <li Class="{NS}.CompProperties_UseEvents">
        <rules>
          <li>
            <on>Used</on>
            <chance>0.8</chance>
            <actions>
              <li Class="{NS}.Action_GiveHediff">
                <target>Other</target>
                <hediff>{P}_{N}</hediff>
              </li>
            </actions>
          </li>
          <li>
            <on>Used</on>
            <chance>0.2</chance>
            <actions>
              <li Class="{NS}.Action_Damage">
                <target>Other</target>
                <damage>Stab</damage>
                <amount>35</amount>
              </li>
            </actions>
          </li>
        </rules>
      </li>
      <li Class="CompProperties_UseEffectDestroySelf" />
    </comps>
  </ThingDef>`] },
    // 🚚 a trailer
    { id: 'vehicleTrailer', cat: 'machines', icon: '🚚', t: ['Trailer (towed by a vehicle, more cargo)', 'Remolque (lo arrastra un vehículo, más carga)'],
      d: ['A trailer can\'t be driven: a vehicle that can tow ("Hitch…" next to it) pulls it behind; it adds 250 kg of room to caravans and slows the vehicle a little. The car template can tow it.', 'Un remolque no se conduce: un vehículo que puede remolcar ("Enganchar…" a su lado) tira de él; añade 250 kg de espacio a las caravanas y frena un poco al vehículo. La plantilla de coche puede remolcarlo.'],
      label: ['amber trailer', 'remolque ámbar'], file: 'Vehicles', xml: [].concat(V({ size: 2.2, hp: 250, value: 500, mass: 40, work: 9000, cost: { Steel: 80 }, fuel: false, ext: { speed: 1, seats: 0, rider: 'Hidden', trailer: true, carryMass: 250, protect: 0, armor: 0, autoUse: false } })),
      after: VehiclesUI.afterVehicle('trailer', '#7a7a6a') },
    // 🔧 a garage
    { id: 'garage', cat: 'machines', icon: '🔧', t: ['Garage pad (repairs and refuels parked vehicles)', 'Plataforma de garaje (repara y reposta vehículos aparcados)'],
      d: ['A 3×3 pad: vehicles parked on it or next to it are repaired (25 hp an hour) and refuelled from its own chemfuel tank (8 an hour); vehicle creatures get parts back and heal. Needs power.', 'Una plataforma de 3×3: los vehículos aparcados encima o al lado se reparan (25 pv por hora) y se repostan de su propio depósito de quimiocombustible (8 por hora); las criaturas vehículo recuperan piezas y se curan. Necesita electricidad.'],
      label: ['amber garage', 'garaje ámbar'], file: 'Buildings', after: async (main, P, N) => { await VehicleArt.makeColored('garage', `Things/${P}/Buildings/${N}`, '#4a4a4a'); }, xml: [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/{P}/Buildings/{N}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(3, 3)</drawSize>
    </graphicData>
    <size>(3, 3)</size>
    <altitudeLayer>FloorEmplacement</altitudeLayer>
    <passability>Standable</passability>
    <pathCost>0</pathCost>
    <building>
      <isEdifice>false</isEdifice>
    </building>
    <statBases>
      <MaxHitPoints>300</MaxHitPoints>
      <WorkToBuild>6000</WorkToBuild>
      <Flammability>0.2</Flammability>
    </statBases>
    <costList>
      <Steel>150</Steel>
      <ComponentIndustrial>3</ComponentIndustrial>
    </costList>
    <tickerType>Normal</tickerType>
    <comps>
      <li Class="CompProperties_Power">
        <compClass>CompPowerTrader</compClass>
        <basePowerConsumption>150</basePowerConsumption>
      </li>
      <li Class="CompProperties_Flickable" />
      <li Class="CompProperties_Refuelable">
        <fuelCapacity>100</fuelCapacity>
        <fuelFilter>
          <thingDefs>
            <li>Chemfuel</li>
          </thingDefs>
        </fuelFilter>
        <initialFuelPercent>0</initialFuelPercent>
        <autoRefuelPercent>0.5</autoRefuelPercent>
        <showFuelGizmo>true</showFuelGizmo>
        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>
      </li>
    </comps>
    <designationCategory>Misc</designationCategory>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioGarage">
        <radius>0</radius>
        <repairPerHour>25</repairPerHour>
        <refuelPerHour>8</refuelPerHour>
        <partsPerDay>6</partsPerDay>
        <healPerHour>4</healPerHour>
      </li>
    </modExtensions>
  </ThingDef>`] },
    // 📦 a request
    { id: 'requestIncident', cat: 'story', icon: '📦', t: ['Request: a faction asks for an item and pays (a vehicle, anything)', 'Petición: una facción pide un objeto y paga (un vehículo, lo que sea)'],
      d: ['An event: a nearby friendly town asks for an item (from a list or a pool - put your vehicle in it) within 15-30 days and pays its value x 1.6 in silver plus goodwill. A caravan takes it there; a driven vehicle is parked into the caravan\'s goods at the town so it can be handed over.', 'Un evento: un pueblo amigo cercano pide un objeto (de una lista o una bolsa - pon tu vehículo) en 15-30 días y paga su valor x 1,6 en plata y buena voluntad. Una caravana lo lleva; un vehículo conducido se aparca entre los bienes de la caravana en el pueblo para poder entregarlo.'],
      label: ['amber request', 'petición ámbar'], file: 'Incidents', xml: [`  <IncidentDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>{NS}.IncidentWorker_StudioRequest</workerClass>
    <baseChance>0.6</baseChance>
    <letterDef>PositiveEvent</letterDef>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioRequest">
        <pool>
          <entries>
            <li>
              <source>Weapons</source>
              <minValue>200</minValue>
              <mod>Core</mod>
            </li>
          </entries>
        </pool>
        <count>1</count>
        <rewardFactor>1.6</rewardFactor>
        <goodwill>12</goodwill>
        <days>15~30</days>
      </li>
    </modExtensions>
  </IncidentDef>`] },
    // 🐎 a saddle and barding
    { id: 'saddle', cat: 'machines', icon: '🐎', t: ['Saddle (riding faster, the rider shoots better)', 'Silla de montar (se monta más rápido, el jinete dispara mejor)'],
      d: ['Put on a mount (right-click it with a colonist): riding 15 % faster, the rider\'s shooting +10 %, drawn on the animal. Fits mounts of body size 0.8-3.', 'Se pone en una montura (clic derecho con un colono): montar un 15 % más rápido, el disparo del jinete +10 %, se dibuja en el animal. Para monturas de tamaño 0,8-3.'],
      label: ['amber saddle', 'silla ámbar'], file: 'MountGear', after: async (main, P, N) => { await VehicleArt.makeColored('saddle', `Things/${P}/MountGear/${N}`, '#8a5a2a'); await VehicleArt.make('saddle', `Things/${P}/MountGear/${N}_worn`, '#8a5a2a', true); },
      xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/{P}/MountGear/{N}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>180</MarketValue>
      <Mass>6</Mass>
      <WorkToMake>4000</WorkToMake>
    </statBases>
    <costList>
      <Leather_Plain>60</Leather_Plain>
      <Steel>10</Steel>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>HandTailoringBench</li>
        <li>ElectricTailoringBench</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
    </recipeMaker>
    <thingCategories>
      <li>Items</li>
    </thingCategories>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioSaddle">
        <slot>saddle</slot>
        <speedFactor>1.15</speedFactor>
        <riderStatOffsets>
          <ShootingAccuracyPawn>0.1</ShootingAccuracyPawn>
        </riderStatOffsets>
        <minSize>0.8</minSize>
        <maxSize>3</maxSize>
        <texPath>Things/{P}/MountGear/{N}_worn</texPath>
        <drawScale>0.55</drawScale>
      </li>
    </modExtensions>
  </ThingDef>`] },
    { id: 'barding', cat: 'machines', icon: '🛡', t: ['Barding (armour for a mount)', 'Barda (armadura para una montura)'],
      d: ['Steel armour for a mount: sharp armour +40 %, blunt +25 %, riding 10 % slower.', 'Armadura de acero para una montura: armadura cortante +40 %, contundente +25 %, montar un 10 % más lento.'],
      label: ['amber barding', 'barda ámbar'], file: 'MountGear', after: async (main, P, N) => { await VehicleArt.makeColored('barding', `Things/${P}/MountGear/${N}`, '#8a8f96'); await VehicleArt.make('barding', `Things/${P}/MountGear/${N}_worn`, '#8a8f96', true); },
      xml: [`  <ThingDef ParentName="ResourceBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/{P}/MountGear/{N}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <stackLimit>1</stackLimit>
    <statBases>
      <MarketValue>400</MarketValue>
      <Mass>18</Mass>
      <WorkToMake>9000</WorkToMake>
    </statBases>
    <costList>
      <Steel>90</Steel>
    </costList>
    <recipeMaker>
      <recipeUsers>
        <li>FueledSmithy</li>
        <li>ElectricSmithy</li>
      </recipeUsers>
      <workSkill>Crafting</workSkill>
    </recipeMaker>
    <thingCategories>
      <li>Items</li>
    </thingCategories>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioSaddle">
        <slot>barding</slot>
        <speedFactor>0.9</speedFactor>
        <statOffsets>
          <ArmorRating_Sharp>0.4</ArmorRating_Sharp>
          <ArmorRating_Blunt>0.25</ArmorRating_Blunt>
        </statOffsets>
        <minSize>0.8</minSize>
        <texPath>Things/{P}/MountGear/{N}_worn</texPath>
        <drawScale>0.8</drawScale>
      </li>
    </modExtensions>
  </ThingDef>`] },
    // 🏇 a horse race
    { id: 'activityRace', cat: 'people', icon: '🏇', t: ['Activity together: a horse race (on any mounts)', 'Actividad juntos: una carrera a caballo (en cualquier montura)'],
      d: ['Two friends each get on a free mount, race to a far point; the winner is proud of it, both enjoy it. Needs creatures that can be ridden (the 🐎 card, or "make a game animal rideable").', 'Dos amigos suben cada uno a una montura libre y corren hasta un punto lejano; el ganador se enorgullece, los dos lo disfrutan. Necesita criaturas que se puedan montar (la tarjeta 🐎, o "hacer montable un animal del juego").'],
      label: ['horse race', 'carrera a caballo'], file: 'Activities', xml: ac({ who: 'Friends', steps: [['Mount', 0], ['Race', 0], ['GetOff', 0], ['Talk', 10]], cond: [['Raining', true]], report: 'racing {0}.', memory: 'raced together', memoryText: 'We raced our mounts. What a ride!', mtb: 6 }) },
    // ⬆ a turret upgrade kit
    { id: 'turretUpgrade', cat: 'defense', icon: '⬆', t: ['Turret + its upgrade (an upgrade kit makes it better, built in place)', 'Torreta + su mejora (un kit de mejora la mejora, construida en su sitio)'],
      d: ['A small turret with an "Upgrade" button: it places the heavy version over it, built in place with an upgrade kit (made at the machining table). The heavy one chooses targets, overheats when it fires too long and shows its heat.', 'Una torreta pequeña con un botón "Mejorar": coloca la versión pesada encima, construida en su sitio con un kit de mejora (hecho en la mesa de maquinaria). La pesada elige objetivos, se sobrecalienta si dispara mucho rato y muestra su calor.'],
      label: ['amber sentry', 'centinela ámbar'], file: 'Turrets',
      after: async (main, P, N) => { await VehiclesUI.ensureShared(P); for (const [n, c] of [[N, '#7a7f86'], [N + 'Heavy', '#4a5a6a']]) { await VehicleArt.makeColored('turretBase', `Things/${P}/Turrets/${n}_Base`, c); await VehicleArt.makeColored('turretGun', `Things/${P}/Turrets/${n}_Top`, c); } await VehicleArt.makeColored('bullet', `Things/${P}/Projectiles/${N}_Shot`, '#ffd060'); await VehicleArt.makeColored('kit', `Things/${P}/Items/${N}Kit`, '#5a6a7a'); },
      xml: (() => {
        const small = ARMORY_T.turret({ power: 60, cooldown: 4, range: 24.9, burst: 2, cost: { Steel: 80, ComponentIndustrial: 2 }, color: '#7a7f86' });
        const heavy = ARMORY_T.turret({ power: 120, cooldown: 2.5, range: 30.9, burst: 4, cost: { Steel: 120, ComponentIndustrial: 3 }, color: '#4a5a6a', combat: 80, hp: 300 }).map(s => s.replace(/\{N\}/g, '{N}Heavy').replace(/\{L\}/g, 'heavy {L}'));
        heavy[0] = heavy[0].replace('<thingClass>Building_TurretGun</thingClass>', '<thingClass>{NS}.Building_StudioTurret</thingClass>').replace('<costList>', '<costList>\n      <{P}_{N}Kit>1</{P}_{N}Kit>').replace('    <modExtensions>', '    <modExtensions>\n      <li Class="{NS}.ModExtension_StudioTurret">\n        <heatPerBurst>12</heatPerBurst>\n        <maxHeat>100</maxHeat>\n        <coolPerSecond>4</coolPerSecond>\n      </li>');
        if (!/<modExtensions>/.test(heavy[0])) heavy[0] = heavy[0].replace('  </ThingDef>', '    <modExtensions>\n      <li Class="{NS}.ModExtension_StudioTurret">\n        <heatPerBurst>12</heatPerBurst>\n        <maxHeat>100</maxHeat>\n        <coolPerSecond>4</coolPerSecond>\n      </li>\n    </modExtensions>\n  </ThingDef>');
        heavy[0] = heavy[0].replace('    <costList>', '    <replaceTags>\n      <li>{P}_{N}_Upgrade</li>\n    </replaceTags>\n    <costList>');
        heavy[1] = heavy[1].replace(/<defaultProjectile>[^<]*<\/defaultProjectile>/, '<defaultProjectile>{P}_{N}_Shot</defaultProjectile>');
        small[0] = small[0].replace('    <costList>', '    <replaceTags>\n      <li>{P}_{N}_Upgrade</li>\n    </replaceTags>\n    <costList>').replace('<li Class="CompProperties_Forbiddable"/>', '<li Class="CompProperties_Forbiddable"/>\n      <li Class="{NS}.CompProperties_StudioUpgrade">\n        <into>{P}_{N}Heavy</into>\n      </li>');
        const kit = `  <ThingDef ParentName="ResourceBase">\n    <defName>{P}_{N}Kit</defName>\n    <label>{L} upgrade kit</label>\n    <description>Parts that turn a {L} into a heavy {L}, built in place.</description>\n    <graphicData>\n      <texPath>Things/{P}/Items/{N}Kit</texPath>\n      <graphicClass>Graphic_Single</graphicClass>\n    </graphicData>\n    <stackLimit>5</stackLimit>\n    <statBases>\n      <MarketValue>200</MarketValue>\n      <Mass>4</Mass>\n      <WorkToMake>5000</WorkToMake>\n    </statBases>\n    <costList>\n      <Steel>60</Steel>\n      <ComponentIndustrial>2</ComponentIndustrial>\n    </costList>\n    <recipeMaker>\n      <recipeUsers>\n        <li>TableMachining</li>\n      </recipeUsers>\n      <workSkill>Crafting</workSkill>\n    </recipeMaker>\n    <thingCategories>\n      <li>Manufactured</li>\n    </thingCategories>\n  </ThingDef>`;
        return [...small, ...heavy, ARMORY_T.proj({ name: '{P}_{N}_Shot', label: '{L} shot', tex: 'Things/{P}/Projectiles/{N}_Shot', pj: { damageDef: 'Bullet', damageAmountBase: '10', speed: '70' } }), kit];
      })() },
  );
}
