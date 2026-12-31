// MORE CONTENT (plan 3, step 8), chosen by what the installed mods really use:
//  - thing parts: can take ideoligion styles, somebody can own it, a meditation focus, used ON somebody, can be studied
//  - menus: several floors / walls under one button of the build menu; sections of the gene list; xenotype icons;
//    abilities that share one rest; loading-screen tips
//  - the start: a scenario part of your own (rules, runtime: Extras.cs)
//  - Odyssey: gravship parts, what can go wrong when landing, fish and where they are caught
// Cards that show "who belongs to this" (MORE.members) write the field in the OTHER def, so nobody has to go one by one.
'use strict';

const MORE = {
  tx: (en, es) => Builder.tx([en, es]),
  esc: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  kid: (e, path) => String(path).split('/').reduce((x, k) => x && [...x.children].find(c => c.tagName === k), e) || null,
  val: (e, path) => MORE.kid(e, path)?.textContent.trim() || '',
  lis: (e, path) => [...(MORE.kid(e, path)?.children || [])].filter(c => c.tagName === 'li'),

  /** Every def of the project of these types: [{ n: its card in the overview, e: its XML }]. */
  async els(types) {
    const nodes = (Overview.nodes || []).filter(n => n.defName && n.file && !n.isAbstract && types.includes(n.kind)), files = new Map(), out = [];
    for (const n of nodes) { if (!files.has(n.file)) files.set(n.file, []); files.get(n.file).push(n); }
    for (const [f, list] of files) {
      const tab = S.tabs.find(x => x.model && !x.readOnly && x.path.toLowerCase() === f.toLowerCase());
      let doc; try { doc = new DOMParser().parseFromString(tab ? tab.model.getValue() : await api.read(f), 'text/xml'); } catch (e) { continue; }
      const by = new Map([...doc.documentElement.children].map(e => [MORE.val(e, 'defName'), e]));
      for (const n of list) if (by.has(n.defName)) out.push({ n, e: by.get(n.defName) });
    }
    return out;
  },
  el: async (type, defName) => (await MORE.els([type])).find(x => x.n.defName === defName)?.e || null,
  /** Changes another def of the project (one undo step) and draws the panel again. */
  async change(defName, ops, noReload) {
    const n = (Overview.nodes || []).find(x => x.defName === defName); if (!n || !ops.length) return false;
    try { await Safety.step(t('sf.change', { name: n.label || defName }), () => FormView.applyToFile(n.file, defName, ops)); }
    catch (e) { $('stLibrary').textContent = t('form.editFailed', { error: e.message }); return false; }
    if (!noReload) await Builder.reload();
    return true;
  },
  // ---- small pieces ----
  btn(txt, key, fn, cls) { const b = el('button', cls || 'mini', txt); b.dataset.key = key; b.onclick = fn; return b; },
  num(v, key, onCh, w, step) { const x = el('input'); x.type = 'number'; x.step = step || 'any'; x.value = v ?? ''; x.dataset.key = key; x.style.width = w || '64px'; x.onchange = () => onCh(x.value.trim()); return x; },
  text(v, key, onCh, w, ph) { const x = el('input'); x.type = 'text'; x.value = v ?? ''; x.dataset.key = key; x.style.width = w || '200px'; x.placeholder = ph || ''; x.onchange = () => onCh(x.value.trim()); return x; },
  sel(v, key, opts, onCh) { const s = el('select'); s.dataset.key = key; for (const [id, l] of opts) s.appendChild(opt(id, l)); if (v && !opts.some(o => o[0] === v)) s.appendChild(opt(v, v)); s.value = v || ''; s.onchange = () => onCh(s.value); return s; },
  row(card, label, ...w) { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), ...w); card.appendChild(r); return r; },
  link(defName, label) { const a = el('a', '', label || defName); a.href = '#'; a.title = defName; a.onclick = (e) => { e.preventDefault(); Builder.select(defName); }; return a; },
  small(card, en, es, cls) { const d = el('div', cls || 'small dim', MORE.tx(en, es)); card.appendChild(d); return d; },

  /**
   * "Who belongs to this": chips of the project's defs whose field names this one, each with its ×, and a list to add more.
   * o = { types, field, list (the field is a list), want(e, n) = who can be added, none / add: [en, es], extra(m) = more ops when adding }
   */
  async members(card, o) {
    const me = Builder.node.defName, all = await MORE.els(o.types), K = o.key || 'mb';
    const has = (x) => o.list ? MORE.lis(x.e, o.field).some(li => li.textContent.trim() === me) : MORE.val(x.e, o.field) === me;
    const inside = all.filter(has), out = all.filter(x => !has(x) && (!o.want || o.want(x.e, x.n)));
    const box = el('div', 'bchips');
    for (const x of inside) {
      const ch = el('span', 'bchip on'); ch.dataset.key = `${K}#in#${x.n.defName}`; ch.appendChild(MORE.link(x.n.defName, (x.n.label || x.n.defName) + ' '));
      ch.appendChild(MORE.btn('×', `${K}#out#${x.n.defName}`, () => MORE.change(x.n.defName, [o.list ? { op: 'removeItem', path: o.field, value: me } : { op: 'remove', path: o.field }]), 'mini fdel'));
      box.appendChild(ch);
    }
    card.appendChild(box);
    if (!inside.length) MORE.small(card, ...o.none, 'small bad');
    if (out.length) {
      const s = MORE.sel('', `${K}#add`, [['', '＋ ' + MORE.tx(...o.add)], ...out.map(x => [x.n.defName, (x.n.label || x.n.defName) + ' · ' + x.n.defName])], async (v) => {
        if (!v) return; const x = out.find(q => q.n.defName === v);
        await MORE.change(v, [o.list ? { op: 'addItem', path: o.field, value: me } : { op: 'set', path: o.field, value: me }, ...(o.extra ? o.extra(x, inside) : [])]);
      });
      const r = el('div'); r.appendChild(s);
      if (o.all && out.length > 1) r.appendChild(MORE.btn(MORE.tx(...o.all), `${K}#all`, async () => { for (const x of out) await MORE.change(x.n.defName, [o.list ? { op: 'addItem', path: o.field, value: me } : { op: 'set', path: o.field, value: me }, ...(o.extra ? o.extra(x, inside) : [])], true); await Builder.reload(); }));
      card.appendChild(r);
    } else if (!inside.length) MORE.small(card, ...o.make);
    return inside;
  },

  // ---------------------------------------------------------------------------------------------- thing parts
  // The part of the selected thing whose Class (or compClass) ends like this: { i, li, path }
  part(cls, byComp) {
    const e = BodyNodes.defElement(), l = MORE.lis(e, 'comps');
    const i = l.findIndex(li => byComp ? MORE.val(li, 'compClass').endsWith(cls) : (li.getAttribute('Class') || '').endsWith(cls));
    return i < 0 ? null : { i, li: l[i], path: `comps/li[${i}]` };
  },
  FOCUS: [['Natural', ['nature (tribal people)', 'la naturaleza (gente tribal)']], ['Artistic', ['art (artistic people)', 'el arte (gente artística)']], ['Dignified', ['dignity (nobles)', 'la dignidad (nobles)']], ['Morbid', ['death (morbid people)', 'la muerte (gente morbosa)']], ['Minimal', ['nothing around (ascetics)', 'el vacío (ascetas)']], ['Flame', ['fire (pyromaniacs)', 'el fuego (gente pirómana)']], ['Void', ['the void (Anomaly)', 'el vacío oscuro (Anomaly)']]],
  // what makes a focus stronger: class -> the fields it starts with
  FOCUSMORE: [
    ['Quality', ['with better quality', 'cuanta más calidad'], [['curve/points/li[0]', '(0, 0)'], ['curve/points/li[1]', '(2, 0.06)'], ['curve/points/li[2]', '(6, 0.22)']]],
    ['Lit', ['while it is lit', 'mientras está encendido'], [['offset', '0.1']]],
    ['RoomImpressiveness', ['in an impressive room', 'en una habitación impresionante'], [['curve/points/li[0]', '(50, 0)'], ['curve/points/li[1]', '(170, 0.2)']]],
    ['BuildingDefs', ['with other buildings near', 'con otros edificios cerca'], [['defs/li[0]', 'SculptureSmall'], ['radius', '9.9'], ['maxBuildings', '4'], ['offsetPerBuilding', '0.02'], ['explanationKey', 'MeditationFocusPerSmallNaturalShrineAbstract'], ['explanationKeyAbstract', 'MeditationFocusPerSmallNaturalShrineAbstract']]],
    ['GraveFull', ['when somebody is buried in it (graves)', 'cuando hay alguien enterrado (tumbas)'], [['offset', '0.1']]],
  ],
  focusCard(card) {
    const p = MORE.part('CompProperties_MeditationFocus'); if (!p) return; const e = BodyNodes.defElement(), on = MORE.lis(p.li, 'focusTypes').map(x => x.textContent.trim());
    const base = MORE.val(e, 'statBases/MeditationFocusStrength');
    MORE.row(card, MORE.tx('How strong', 'Cuánto ayuda'), MORE.num(base === '' ? '' : Math.round(+base * 100), 'mf#base', (v) => Builder.edit([v === '' ? { op: 'remove', path: 'statBases/MeditationFocusStrength' } : { op: 'set', path: 'statBases/MeditationFocusStrength', value: String(+v / 100) }])), el('span', 'small', MORE.tx('% more psyfocus a day (a throne 20, an anima tree 28)', '% más de psicoenfoque al día (un trono 20, un árbol ánima 28)')));
    MORE.small(card, 'Who can meditate at it:', 'Quién puede meditar en ello:', 'stsub');
    const box = el('div', 'bchips');
    for (const [id, l] of MORE.FOCUS) { const c = el('span', 'bchip' + (on.includes(id) ? ' on' : ''), Builder.tx(l)); c.dataset.key = 'mf#t#' + id; c.onclick = () => Builder.edit([{ op: on.includes(id) ? 'removeItem' : 'addItem', path: p.path + '/focusTypes', value: id }]); box.appendChild(c); }
    card.appendChild(box);
    if (!on.length) MORE.small(card, 'Choose at least one, or nobody can use it.', 'Elige al menos uno, o nadie podrá usarlo.', 'small bad');
    MORE.small(card, 'Stronger:', 'Más fuerte:', 'stsub');
    MORE.lis(p.li, 'offsets').forEach((o, i) => {
      const k = (o.getAttribute('Class') || '').replace(/^.*FocusStrengthOffset_/, ''), op = `${p.path}/offsets/li[${i}]`, r = el('div', 'gvrow'); r.dataset.key = 'mf#o#' + k;
      r.appendChild(el('span', '', Builder.tx(MORE.FOCUSMORE.find(x => x[0] === k)?.[1]) || k));
      const f = MORE.kid(o, 'offset') ? 'offset' : MORE.kid(o, 'offsetPerBuilding') ? 'offsetPerBuilding' : null;
      if (f) r.append(MORE.num(Math.round(+MORE.val(o, f) * 1000) / 10, `mf#o#${i}#v`, (v) => Builder.edit([{ op: 'set', path: `${op}/${f}`, value: String(+v / 100) }])), el('span', 'small', f === 'offset' ? '%' : MORE.tx('% each', '% cada uno')));
      if (k === 'BuildingDefs') { const d = StudioEventsUI.defInput('ThingDef', MORE.lis(o, 'defs')[0]?.textContent.trim(), (v) => v && Builder.edit([{ op: 'set', path: `${op}/defs/li[0]`, value: v }])); d.dataset.key = `mf#o#${i}#d`; r.appendChild(d); }
      r.appendChild(MORE.btn('×', `mf#o#${i}#x`, () => Builder.edit([{ op: 'remove', path: op }]), 'mini fdel')); card.appendChild(r);
    });
    const have = MORE.lis(p.li, 'offsets').map(o => (o.getAttribute('Class') || '').replace(/^.*FocusStrengthOffset_/, '')), n = have.length;
    card.appendChild(MORE.sel('', 'mf#add', [['', '＋ ' + MORE.tx('stronger…', 'más fuerte…')], ...MORE.FOCUSMORE.filter(x => !have.includes(x[0])).map(x => [x[0], Builder.tx(x[1])])], (v) => { const m = MORE.FOCUSMORE.find(x => x[0] === v); if (m) Builder.edit([{ op: 'addItem', path: p.path + '/offsets', cls: 'FocusStrengthOffset_' + v }, ...m[2].map(([f, x]) => ({ op: 'set', path: `${p.path}/offsets/li[${n}]/${f}`, value: x }))]); }));
    card.appendChild(MORE.btn(MORE.tx('Take this away', 'Quitar esto'), 'mf#remove', () => Builder.edit([{ op: 'remove', path: p.path }, { op: 'remove', path: 'statBases/MeditationFocusStrength' }]), 'mini fdel'));
    MORE.small(card, 'Meditating gives psyfocus to people with a psylink (Royalty). Without Royalty it does nothing.', 'Meditar da psicoenfoque a quien tiene un psicovínculo (Royalty). Sin Royalty no hace nada.');
  },

  // ---- used ON somebody ----
  WHO: [['SinglePawn', ['one person or animal you point at', 'una persona o animal que señalas']], ['SingleAnimal', ['one animal you point at', 'un animal que señalas']], ['SingleCorpse', ['a dead body you point at', 'un cadáver que señalas']], ['AllPawnsOnTheMap', ['everybody on the map', 'todo el mundo en el mapa']], ['AllAnimalsOnTheMap', ['every animal on the map', 'todos los animales del mapa']]],
  ONLY: [['nonDownedPawnOnly', ['not if they are lying down', 'no si está en el suelo']], ['psychicSensitiveTargetsOnly', ['only whoever feels psychic things', 'solo quien siente lo psíquico']], ['ignorePlayerFactionPawns', ['never your own people', 'nunca tu propia gente']], ['ignoreQuestLodgerPawns', ['never your guests of a quest', 'nunca invitados de una misión']], ['fleshCorpsesOnly', ['only bodies of flesh', 'solo cuerpos de carne']], ['nonDessicatedCorpsesOnly', ['not if only bones are left', 'no si solo quedan huesos']]],
  // the game's own effects: [class or compClass, label, is a compClass, only bodies / only living]
  EFFECTS: [['CompTargetEffect_Berserk', ['goes berserk', 'se vuelve loco de furia'], 1], ['CompTargetEffect_Manhunter', ['hunts people (animals)', 'caza personas (animales)'], 1], ['CompTargetEffect_PsychicShock', ['falls unconscious', 'cae sin conocimiento'], 1], ['CompTargetEffect_MoodBoost', ['feels wonderful for days', 'se siente de maravilla varios días'], 1], ['CompProperties_TargetEffectResurrect', ['comes back to life', 'vuelve a la vida'], 0]],
  usedOnAdd() {
    const has = (c, b) => MORE.part(c, b), ops = []; let n = MORE.lis(BodyNodes.defElement(), 'comps').length;
    const add = (cls, fields) => { ops.push({ op: 'addItem', path: 'comps', ...(cls ? { cls } : {}) }, ...fields.map(([f, v]) => ({ op: 'set', path: `comps/li[${n}]/${f}`, value: v }))); n++; };
    if (!has('CompProperties_Usable')) add('CompProperties_Usable', [['useJob', 'UseItem'], ['useLabel', S.lang === 'es' ? 'Usar {0_label}' : 'Use {0_label}'], ['useDuration', '120'], ['showUseGizmo', 'true']]);
    add('CompProperties_Targetable', [['compClass', 'CompTargetable_SinglePawn'], ['nonDownedPawnOnly', 'false']]);
    if (!has('CompProperties_UseEffectDestroySelf')) add('CompProperties_UseEffectDestroySelf', []);
    return ops;
  },
  async usedOnRules(d) {
    // the rules live with the item's other rules; the game's targeting tells them who it was used on
    const ns = await StudioEventsUI.namespace(), n = MORE.lis(BodyNodes.defElement(), 'comps').length;
    if (!MORE.part('CompTargetEffect_Rules', true)) await Builder.edit([{ op: 'addItem', path: 'comps' }, { op: 'set', path: `comps/li[${n}]/compClass`, value: `${ns}.CompTargetEffect_Rules` }]);
    Builder.showEventsFor = Builder.node.defName;
    await StudioEventsUI.addRule(Builder.kind, Builder.desc, 'UsedOn');
  },
  usedOnCard(card, d) {
    const p = MORE.part('CompProperties_Targetable'); if (!p) return; const e = BodyNodes.defElement(), who = MORE.val(p.li, 'compClass').replace('CompTargetable_', '');
    MORE.row(card, MORE.tx('On whom', 'Sobre quién'), MORE.sel(who, 'uo#who', MORE.WHO.map(([k, l]) => [k, Builder.tx(l)]), (v) => Builder.edit([{ op: 'set', path: p.path + '/compClass', value: 'CompTargetable_' + v }])));
    const box = el('div', 'bchips'), corpse = who === 'SingleCorpse';
    for (const [f, l] of MORE.ONLY.filter(x => /Corpse/.test(x[0]) === corpse)) { const on = MORE.val(p.li, f) === 'true', c = el('span', 'bchip' + (on ? ' on' : ''), Builder.tx(l)); c.dataset.key = 'uo#o#' + f; c.onclick = () => Builder.edit([{ op: 'set', path: `${p.path}/${f}`, value: on ? 'false' : 'true' }]); box.appendChild(c); }
    card.appendChild(box);
    MORE.small(card, 'What happens to them:', 'Qué le pasa:', 'stsub');
    let any = false; const fx = el('div', 'bchips');
    for (const [c, l, byComp] of MORE.EFFECTS.filter(x => /Resurrect/.test(x[0]) === corpse)) {
      const has = MORE.part(c, byComp), b = el('span', 'bchip' + (has ? ' on' : ''), Builder.tx(l)); any = any || !!has; b.dataset.key = 'uo#e#' + c;
      b.onclick = () => { if (has) return Builder.edit([{ op: 'remove', path: has.path }]); const n = MORE.lis(e, 'comps').length; return Builder.edit(byComp ? [{ op: 'addItem', path: 'comps' }, { op: 'set', path: `comps/li[${n}]/compClass`, value: c }] : [{ op: 'addItem', path: 'comps', cls: c }]); };
      fx.appendChild(b);
    }
    card.appendChild(fx);
    const rules = StudioEventsUI.rulesOf(StudioEventsUI.hostOf(Builder.kind)?.el).filter(r => r.on === 'UsedOn').length;
    const r = el('div'); r.append(MORE.btn('＋ ' + MORE.tx('Anything else (a rule: "used on somebody")', 'Cualquier otra cosa (una regla: "usado sobre alguien")'), 'uo#rule', () => MORE.usedOnRules(d))); if (rules) r.appendChild(el('span', 'small', ' ' + MORE.tx(`${rules} rule(s) below, in Studio Events`, `${rules} regla(s) abajo, en Studio Events`))); card.appendChild(r);
    if (!any && !rules) MORE.small(card, 'Nothing happens yet: choose something.', 'Todavía no pasa nada: elige algo.', 'small bad');
    const gone = MORE.part('CompProperties_UseEffectDestroySelf'), l = el('label', 'small'), ck = el('input'); ck.type = 'checkbox'; ck.checked = !!gone; ck.dataset.key = 'uo#gone';
    ck.onchange = () => Builder.edit(gone ? [{ op: 'remove', path: gone.path }] : [{ op: 'addItem', path: 'comps', cls: 'CompProperties_UseEffectDestroySelf' }]); l.append(ck, ' ' + MORE.tx('it is used up', 'se gasta al usarlo')); card.appendChild(l);
    card.appendChild(MORE.btn(MORE.tx('Take this away', 'Quitar esto'), 'uo#remove', () => {
      // from the last to the first, so the places of the others do not move
      const l2 = MORE.lis(e, 'comps').map((li, i) => [li, i]).filter(([li]) => /CompProperties_Targetable$|CompProperties_TargetEffectResurrect$/.test(li.getAttribute('Class') || '') || /CompTargetEffect_/.test(MORE.val(li, 'compClass'))).map(x => x[1]);
      return Builder.edit(l2.reverse().map(i => ({ op: 'remove', path: `comps/li[${i}]` })));
    }, 'mini fdel'));
  },

  // ---------------------------------------------------------------------------------------------- the start of a game
  /** The scenario parts of this project: [{ def, label, cls }] (the scenario card offers them with the game's). */
  scenParts: async () => (await MORE.els(['ScenPartDef'])).map(x => ({ def: x.n.defName, label: x.n.label || x.n.defName, cls: MORE.val(x.e, 'scenPartClass') })),
  async scenCard(card) {
    const me = Builder.node.defName, cls = MORE.val(BodyNodes.defElement(), 'scenPartClass'), list = await MORE.els(['ScenarioDef']), box = el('div', 'bchips');
    for (const s of list) {
      const at = MORE.lis(s.e, 'scenario/parts').findIndex(li => MORE.val(li, 'def') === me), c = el('span', 'bchip' + (at >= 0 ? ' on' : ''), s.n.label || s.n.defName); c.dataset.key = 'sp#s#' + s.n.defName;
      const n = MORE.lis(s.e, 'scenario/parts').length;
      c.onclick = () => MORE.change(s.n.defName, at >= 0 ? [{ op: 'remove', path: `scenario/parts/li[${at}]` }] : [{ op: 'addItem', path: 'scenario/parts', cls }, { op: 'set', path: `scenario/parts/li[${n}]/def`, value: me }]);
      box.appendChild(c);
    }
    MORE.small(card, 'In which of your scenarios:', 'En cuáles de tus escenarios:', 'stsub'); card.appendChild(box);
    if (!list.length) MORE.small(card, 'This project has no scenario. The part can also be added by the player, in the game\'s scenario editor.', 'Este proyecto no tiene escenarios. Quien juega también puede añadir la parte en el editor de escenarios del juego.');
    MORE.small(card, 'The name is what the scenario editor shows; the description is the line in the summary of the scenario. What it does are its rules, below.', 'El nombre es lo que enseña el editor de escenarios; la descripción es la frase del resumen del escenario. Lo que hace son sus reglas, abajo.');
  },

  // ---------------------------------------------------------------------------------------------- tips
  tipsCard(card) {
    const l = MORE.lis(BodyNodes.defElement(), 'tips');
    l.forEach((x, i) => { const r = el('div', 'gvrow'); r.append(MORE.text(x.textContent.trim(), `tp#${i}`, (v) => v && Builder.edit([{ op: 'set', path: `tips/li[${i}]`, value: v }]), '82%'), MORE.btn('×', `tp#x#${i}`, () => Builder.edit([{ op: 'remove', path: `tips/li[${i}]` }]), 'mini fdel')); card.appendChild(r); });
    card.appendChild(MORE.btn('＋ ' + MORE.tx('Tip', 'Consejo'), 'tp#add', () => Builder.edit([{ op: 'addItem', path: 'tips', value: S.lang === 'es' ? 'Un consejo nuevo.' : 'A new tip.' }])));
    MORE.small(card, 'The game shows them on the loading screen, mixed with its own. One or two short sentences, about something people would not find out alone.', 'El juego los enseña en la pantalla de carga, mezclados con los suyos. Una o dos frases cortas, sobre algo que nadie descubriría por su cuenta.');
  },

  // ---------------------------------------------------------------------------------------------- fish
  WATER: [['freshwater', ['rivers and lakes', 'ríos y lagos']], ['saltwater', ['the sea', 'el mar']]],
  OFTEN: [['Common', ['often', 'a menudo']], ['Uncommon', ['seldom', 'pocas veces']]],
  fishFile: (def) => `${S.project}\\Patches\\${def}_Fishing.xml`,
  async fishOf(def) { const f = MORE.fishFile(def); if (!await api.exists(f)) return []; return [...(await api.read(f)).matchAll(/<!-- fish (\S+) (\S+) (\S+) ([\d.]+) -->/g)].map(m => ({ b: m[1], w: m[2], o: m[3], c: +m[4] })); },
  async setFish(def, list) {
    const f = MORE.fishFile(def), O = ' MayRequire="Ludeon.RimWorld.Odyssey"';
    await Safety.step(t('sf.change', { name: def }), async () => {
      if (!list.length) { if (await api.exists(f)) await api.deleteFile(f); return; }
      const biomes = [...new Set(list.map(x => x.b))], X = (b) => `Defs/BiomeDef[defName="${b}"]`;
      const ops = biomes.map(b => `  <!-- a biome with no fish at all gets its list first -->
  <Operation Class="PatchOperationConditional"${O}>
    <xpath>${X(b)}/fishTypes</xpath>
    <success>Always</success>
    <nomatch Class="PatchOperationAdd">
      <xpath>${X(b)}</xpath>
      <success>Always</success>
      <value><fishTypes /></value>
    </nomatch>
  </Operation>`).concat(list.map(x => { const k = `${x.w}_${x.o}`, v = `<${def}>${x.c}</${def}>`; return `  <!-- fish ${x.b} ${x.w} ${x.o} ${x.c} -->
  <Operation Class="PatchOperationConditional"${O}>
    <xpath>${X(x.b)}/fishTypes/${k}</xpath>
    <success>Always</success>
    <match Class="PatchOperationAdd">
      <xpath>${X(x.b)}/fishTypes/${k}</xpath>
      <value>${v}</value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>${X(x.b)}/fishTypes</xpath>
      <success>Always</success>
      <value><${k}>${v}</${k}></value>
    </nomatch>
  </Operation>`; }));
      await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<Patch>\n  <!-- Written by RW-mod studio: where ${def} is caught (Odyssey). Change it in its card. -->\n${ops.join('\n')}\n</Patch>\n`);
    });
  },
  isFish: () => /Fish/.test(BodyNodes.defElement()?.getAttribute('ParentName') || '') || MORE.lis(BodyNodes.defElement(), 'thingCategories').some(x => x.textContent.trim() === 'Fish'),
  // one click: where fish of the game with that kind of water live
  FISHSETS: [['cold', ['cold lands', 'tierras frías'], ['BorealForest', 'Tundra', 'ColdBog', 'IceSheet']], ['mild', ['mild lands', 'tierras templadas'], ['TemperateForest', 'TemperateSwamp', 'AridShrubland']], ['warm', ['warm lands', 'tierras cálidas'], ['TropicalRainforest', 'TropicalSwamp', 'Desert']]],
  async fishCard(card) {
    const def = Builder.node.defName, list = await MORE.fishOf(def), save = async (l) => { await MORE.setFish(def, l); await Builder.reload(); };
    list.forEach((x, i) => {
      const r = el('div', 'gvrow'); r.dataset.key = `fi#${x.b}`; const up = (o) => save(list.map((y, k) => k === i ? { ...y, ...o } : y));
      r.append(el('b', '', Planet.labelOf(x.b)), MORE.sel(x.w, `fi#${i}#w`, MORE.WATER.map(([k, l]) => [k, Builder.tx(l)]), (v) => up({ w: v })), MORE.sel(x.o, `fi#${i}#o`, MORE.OFTEN.map(([k, l]) => [k, Builder.tx(l)]), (v) => up({ o: v })),
        el('span', 'small', MORE.tx('weight', 'peso')), MORE.num(x.c, `fi#${i}#c`, (v) => up({ c: Math.max(0.01, +v || 1) }), '56px', '0.1'), MORE.btn('×', `fi#x#${i}`, () => save(list.filter((_, k) => k !== i)), 'mini fdel'));
      card.appendChild(r);
    });
    if (!list.length) MORE.small(card, 'It lives nowhere yet, so nobody can catch it. Choose a land:', 'Todavía no vive en ningún sitio, así que nadie puede pescarlo. Elige una tierra:', 'small bad');
    const r = el('div'), add = StudioEventsUI.defInput('BiomeDef', '', (v) => v && save([...list, { b: v, w: 'freshwater', o: 'Common', c: 1 }])); add.dataset.key = 'fi#add';
    for (const [id, l, bs] of MORE.FISHSETS) r.appendChild(MORE.btn('＋ ' + Builder.tx(l), 'fi#set#' + id, () => save([...list, ...bs.filter(b => !list.some(x => x.b === b)).map(b => ({ b, w: 'freshwater', o: 'Common', c: 1 }))])));
    r.append(el('span', 'small', ' ' + MORE.tx('or a biome:', 'o un bioma:') + ' '), add); card.appendChild(r);
    MORE.small(card, 'The weight is against the other fish of the same water (the game\'s have 1). Fishing needs Odyssey.', 'El peso es frente a los demás peces de la misma agua (los del juego tienen 1). Para pescar hace falta Odyssey.');
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
{
  const later = (fn) => (card, d) => { const box = el('div'); card.appendChild(box); Promise.resolve(fn(box, d)).catch(e => box.appendChild(el('div', 'small bad', e.message))); };
  MORE.later = later;
  Object.assign(window.BUILD_SPECIALS, {
    medFocus: { has: () => !!MORE.part('CompProperties_MeditationFocus'), render: (c) => MORE.focusCard(c),
      add: () => { const n = MORE.lis(BodyNodes.defElement(), 'comps').length; return Builder.edit([{ op: 'addItem', path: 'comps', cls: 'CompProperties_MeditationFocus' }, { op: 'set', path: `comps/li[${n}]/statDef`, value: 'MeditationFocusStrength' }, { op: 'addItem', path: `comps/li[${n}]/focusTypes`, value: 'Natural' }, { op: 'set', path: 'statBases/MeditationFocusStrength', value: '0.1' }]); } },
    usedOn: { has: () => !!MORE.part('CompProperties_Targetable'), render: (c, d) => MORE.usedOnCard(c, d), add: () => Builder.edit(MORE.usedOnAdd()) },
    menuGroup: { has: () => true, render: later((c) => MORE.members(c, { types: ['ThingDef', 'TerrainDef'], field: 'designatorDropdown', want: (e) => !!MORE.val(e, 'designationCategory') || e.tagName === 'TerrainDef',
      add: ['Put in one of mine…', 'Meter una de las mías…'], all: ['＋ all of them', '＋ todas'], none: ['It is empty: without things in it, no button appears.', 'Está vacío: sin cosas dentro no sale ningún botón.'], make: ['Make some buildings or floors first ([＋ Add]).', 'Crea antes algunos edificios o suelos ([＋ Añadir]).'],
      extra: (x, inside) => { const cat = inside.map(q => MORE.val(q.e, 'designationCategory')).find(Boolean); return cat && MORE.val(x.e, 'designationCategory') !== cat ? [{ op: 'set', path: 'designationCategory', value: cat }] : []; } })) },
    geneSection: { has: () => true, render: later((c) => MORE.members(c, { types: ['GeneDef'], field: 'displayCategory', add: ['Put in one of my genes…', 'Meter uno de mis genes…'], all: ['＋ all my genes', '＋ todos mis genes'], none: ['No gene is in it yet, so the section does not show.', 'Aún no tiene ningún gen, así que la sección no se ve.'], make: ['Make a gene first ([＋ Add] → Genes).', 'Crea antes un gen ([＋ Añadir] → Genes).'] })) },
    abilityGroup: { has: () => true, render: later((c) => MORE.members(c, { types: ['AbilityDef'], field: 'groupDef', add: ['Put in one of my abilities…', 'Meter una de mis habilidades…'], all: ['＋ all my abilities', '＋ todas mis habilidades'], none: ['No ability is in it yet.', 'Todavía no tiene ninguna habilidad.'], make: ['Make an ability first ([＋ Add]).', 'Crea antes una habilidad ([＋ Añadir]).'] })) },
    scenPartCard: { has: () => true, render: later((c) => MORE.scenCard(c)) },
    tipsCard: { has: () => true, render: (c) => MORE.tipsCard(c) },
    fishWhere: { has: () => MORE.isFish(), render: later((c) => MORE.fishCard(c)) },
  });
}

window.BUILD_CAPS.push(
  // ---- thing parts ----
  { id: 'usedOn', g: 'used', special: 'usedOn', hides: /CompProperties_Targetable$|CompTargetEffect_|CompProperties_TargetEffectResurrect$/, t: ['🎯 Used ON somebody (a syringe, a scroll, a collar): on whom, what happens', '🎯 Se usa SOBRE alguien (una jeringa, un pergamino, un collar): sobre quién, qué pasa'], kinds: ['item', 'drug', 'medicine'] },
  { id: 'medFocus', g: 'comps', special: 'medFocus', hides: /CompProperties_MeditationFocus$/, t: ['🧘 People meditate at it (Royalty)', '🧘 La gente medita en ello (Royalty)'], kinds: ['building', 'plant'] },
  { id: 'cStyleable', g: 'comps', comp: 'CompProperties_Styleable', t: ['Can take the style of an ideoligion', 'Puede tomar el estilo de una ideología'], kinds: ['building', 'item', 'meleeWeapon', 'rangedWeapon', 'apparel'], f: [], add: [['comp']], noteT: ['The looks themselves are made with [＋ Add] → Style of an ideoligion.', 'Los aspectos se hacen con [＋ Añadir] → Estilo de una ideología.'] },
  { id: 'cOwner', g: 'comps', comp: 'CompProperties_AssignableToPawn', t: ['Can belong to somebody (like a bed or a throne)', 'Puede ser de alguien (como una cama o un trono)'], kinds: ['building'], f: ['maxAssignedPawnsCount', 'drawAssignmentOverlay', 'noAssignablePawnsDesc', 'compClass'], add: [['comp'], ['setc', 'maxAssignedPawnsCount', '1']] },
  { id: 'cStudy', g: 'comps', comp: 'CompProperties_Studiable', t: ['Can be studied (Anomaly)', 'Se puede estudiar (Anomaly)'], kinds: ['building', 'animal'], f: ['knowledgeCategory', 'anomalyKnowledge', 'frequencyTicks', 'studyAmountToComplete', 'minMonolithLevelForStudy', 'showToggleGizmo', 'studyEnabledByDefault', 'completedLetterTitle', 'completedLetterText'], add: [['comp'], ['setc', 'frequencyTicks', '120000'], ['setc', 'knowledgeCategory', 'Basic'], ['setc', 'anomalyKnowledge', '1'], ['setc', 'showToggleGizmo', 'true']] },
  // ---- gravship ----
  { id: 'cGravPart', g: 'comps', comp: 'CompProperties_GravshipFacility', t: ['A part of the gravship (Odyssey)', 'Una parte de la gravinave (Odyssey)'], kinds: ['building'], f: ['componentTypeDef', 'statOffsets', 'maxSimultaneous', 'maxDistance', 'requiresLOS'], add: [['comp'], ['setc', 'statOffsets/GravshipRange', '2'], ['setc', 'maxSimultaneous', '4'], ['setc', 'maxDistance', '200'], ['setc', 'requiresLOS', 'false']] },
  { id: 'cThruster', g: 'comps', comp: 'CompProperties_GravshipThruster', t: ['A thruster of the gravship (Odyssey)', 'Un propulsor de la gravinave (Odyssey)'], kinds: ['building'], f: ['componentTypeDef', 'statOffsets', 'maxSimultaneous', 'directionInfluence', 'exclusionAreaSize', 'exclusionAreaOffset', 'flameSize'], add: [['comp'], ['setc', 'componentTypeDef', 'Thruster'], ['setc', 'statOffsets/GravshipRange', '10'], ['setc', 'maxSimultaneous', '4'], ['setc', 'maxDistance', '500'], ['setc', 'requiresLOS', 'false'], ['setc', 'directionInfluence', '20'], ['setc', 'exclusionAreaSize', '(1, 0, 5)'], ['setc', 'exclusionAreaOffset', '(0, 0, -5)'], ['setc', 'flameSize', '4'], ['setc', 'flameShaderParameters/_MainTex', '/Things/Mote/SmallThruster_Burn']] },
  { id: 'fishWhere', g: 'source', special: 'fishWhere', t: ['🎣 Where it is caught (Odyssey)', '🎣 Dónde se pesca (Odyssey)'], kinds: ['item', 'food', 'auto'] },
  // ---- menus ----
  { id: 'inMenuGroup', g: 'building', t: ['Under one button with others (the build menu)', 'Bajo un botón con otras (menú de construir)'], kinds: ['building', 'terrain'], f: ['designatorDropdown'], add: [['set', 'designatorDropdown', '']], create: { what: 'menuGroup', path: 'designatorDropdown' } },
  { id: 'menuGroupCard', g: 'ui', special: 'menuGroup', core: ['menuGroup'], t: ['What is under this button', 'Lo que hay bajo este botón'], kinds: ['menuGroup'] },
  { id: 'menuGroupLook', g: 'ui', core: ['menuGroup'], t: ['How it looks', 'Cómo se ve'], kinds: ['menuGroup'], f: ['iconSource', 'useGridMenu', 'includeEyeDropperTool'] },
  { id: 'geneSectionCard', g: 'gene', special: 'geneSection', core: ['geneSection'], t: ['The genes in this section', 'Los genes de esta sección'], kinds: ['geneSection'] },
  { id: 'geneSectionPlace', g: 'gene', core: ['geneSection'], t: ['Its place in the list', 'Su sitio en la lista'], kinds: ['geneSection'], f: ['displayPriorityInXenotype', 'displayPriorityInGenepack'] },
  { id: 'xenoIconCard', g: 'gene', core: ['xenoIcon'], t: ['The icon', 'El icono'], kinds: ['xenoIcon'], f: ['texPath'] },
  { id: 'abilityGroupCard', g: 'knowledge', special: 'abilityGroup', core: ['abilityGroup'], t: ['The abilities that share the rest', 'Las habilidades que comparten el descanso'], kinds: ['abilityGroup'] },
  { id: 'abilityGroupRest', g: 'knowledge', core: ['abilityGroup'], t: ['The rest', 'El descanso'], kinds: ['abilityGroup'], f: ['cooldownTicks', 'sendMessageOnCooldownComplete'] },
  { id: 'tipsList', g: 'basic', special: 'tipsCard', core: ['tips'], t: ['💡 The tips', '💡 Los consejos'], kinds: ['tips'] },
  // ---- the start, landing ----
  { id: 'scenPartIn', g: 'basic', special: 'scenPartCard', core: ['scenPart'], t: ['🚀 Where this part is', '🚀 Dónde está esta parte'], kinds: ['scenPart'] },
  { id: 'scenPartMore', g: 'basic', core: ['scenPart'], t: ['In the game\'s scenario editor', 'En el editor de escenarios del juego'], kinds: ['scenPart'], f: ['maxUses', 'canBeRandomlyAdded', 'selectionWeight'] },
  { id: 'landingCore', g: 'basic', core: ['landing'], t: ['🛬 The bad landing', '🛬 El mal aterrizaje'], kinds: ['landing'], f: ['weight', 'letterLabel', 'letterText', 'letterDef'] },
  { id: 'badCatchCore', g: 'basic', core: ['badCatch'], t: ['🎣 What goes wrong', '🎣 Lo que sale mal'], kinds: ['badCatch'], f: ['letterLabel', 'letterText', 'letterDef', 'damageDef', 'damageAmountRange', 'addsHediff', 'hediffSeverity'] },
);
{
  // the new kinds can have rules too (Extras.cs keeps them in the def's ModExtension_Events)
  const se = window.BUILD_CAPS.find(c => c.id === 'studioEvents'); se.kinds.push('scenPart', 'landing', 'ritualOutcome', 'precept');
  const P = (id, cat, icon, type, def, en, es, label, file) => ({ id, cat, icon, copyOf: type, copyDef: def, t: [en, es], d: [`Starts as a copy of the game's ${def}; change what you like.`, `Empieza como copia de ${def} del juego; cambia lo que quieras.`], label, file, xml: [''] });
  const D = { ody: ' MayRequire="Ludeon.RimWorld.Odyssey"', bio: ' MayRequire="Ludeon.RimWorld.Biotech"' };
  window.BUILD_TEMPLATES.push(
    { id: 'menuGroup', cat: 'ui', icon: '🗂', t: ['One button for several (build menu)', 'Un botón para varias (menú de construir)'], d: ['Several floors, walls or buildings under one button of the build menu, like the game\'s carpets: people click it and choose.', 'Varios suelos, muros o edificios bajo un solo botón del menú de construir, como las alfombras del juego: se pulsa y se elige.'],
      label: ['amber floors', 'suelos ámbar'], file: 'Architect', xml: [`  <DesignatorDropdownGroupDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <iconSource>Placed</iconSource>
    <useGridMenu>true</useGridMenu>
  </DesignatorDropdownGroupDef>`] },
    { id: 'geneSection', cat: 'people', icon: '🧬', t: ['Section of the gene list (Biotech)', 'Sección de la lista de genes (Biotech)'], d: ['A title of your own in the gene lists, with your genes under it.', 'Un título propio en las listas de genes, con tus genes debajo.'],
      label: ['amber genes', 'genes ámbar'], file: 'Genes', xml: [`  <GeneCategoryDef${D.bio}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <displayPriorityInXenotype>90</displayPriorityInXenotype>
  </GeneCategoryDef>`] },
    { id: 'xenoIcon', cat: 'people', icon: '🔰', t: ['Icon for xenotypes (Biotech)', 'Icono para xenotipos (Biotech)'], d: ['One more icon to choose when somebody makes their own xenotype in the game. White or grey on transparent.', 'Un icono más para elegir cuando alguien crea su propio xenotipo en el juego. Blanco o gris sobre transparente.'],
      label: ['amber drop', 'gota ámbar'], file: 'Genes', xml: [`  <XenotypeIconDef${D.bio}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <texPath>UI/Icons/Xenotypes/Custom/CustomXenotypeIcon1</texPath>
  </XenotypeIconDef>`] },
    { id: 'abilityGroup', cat: 'health', icon: '⏳', t: ['Abilities that share one rest', 'Habilidades que comparten un descanso'], d: ['When somebody uses one ability of the group, all of them rest: they have to choose.', 'Cuando alguien usa una habilidad del grupo, descansan todas: hay que elegir.'],
      label: ['amber arts', 'artes ámbar'], file: 'Abilities', xml: [`  <AbilityGroupDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <cooldownTicks>60000</cooldownTicks>
  </AbilityGroupDef>`] },
    { id: 'tips', cat: 'story', icon: '💡', t: ['Tips of the loading screen', 'Consejos de la pantalla de carga'], d: ['Short sentences the game shows while it loads: a good place to explain your mod.', 'Frases cortas que el juego enseña mientras carga: buen sitio para explicar tu mod.'],
      label: ['my tips', 'mis consejos'], file: 'Tips', xml: [`  <TipSetDef>
    <defName>{P}_{N}</defName>
    <tips>
      <li>{L}.</li>
    </tips>
  </TipSetDef>`] },
    { id: 'scenPart', cat: 'story', icon: '🎬', t: ['A scenario part of my own (rules when the game starts)', 'Una parte de escenario propia (reglas al empezar la partida)'], d: ['One more "part" for scenarios, with whatever you want: something for each person who starts, things around, an event, or something that goes on happening.', 'Una "parte" más para los escenarios, con lo que quieras: algo para cada persona que empieza, cosas alrededor, un evento, o algo que siga pasando.'],
      label: ['a gift from the sky', 'un regalo del cielo'], file: 'Scenarios', xml: [`  <ScenPartDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <category>Rule</category>
    <scenPartClass>{NS}.ScenPart_StudioRules</scenPartClass>
    <selectionWeight>0.3</selectionWeight>
    <maxUses>1</maxUses>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
        <rules>
          <li>
            <on>GameStart</on>
            <actions>
              <li Class="{NS}.Action_SpawnThing">
                <thing>Silver</thing>
                <count>100~200</count>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </modExtensions>
  </ScenPartDef>`] },
    STUDIO_COPY('dutyCopy', 'people', '🎯', 'DutyDef', 'Duty (what a group\'s members do: guard, party, besiege…)', 'Deber (lo que hacen los miembros de un grupo: vigilar, fiesta, asedio…)', ['amber guard', 'guardia ámbar'], 'Duties'),
    // ---- Odyssey ----
    { id: 'fish', cat: 'food', icon: '🐟', t: ['Fish to catch (Odyssey)', 'Pez para pescar (Odyssey)'], d: ['A fish people catch in rivers, lakes or the sea, and eat or cook.', 'Un pez que la gente pesca en ríos, lagos o el mar, y come o cocina.'],
      label: ['amberfin', 'aleta ámbar'], file: 'Fish', xml: [`  <ThingDef ParentName="FishBase"${D.ody}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Fish/Bass</texPath>
    </graphicData>
  </ThingDef>`], after: (main) => MORE.setFish(main, MORE.FISHSETS[1][2].map(b => ({ b, w: 'freshwater', o: 'Common', c: 1 }))) },
    STUDIO_COPY('badCatchCopy', 'food', '🦀', 'NegativeFishingOutcomeDef', 'What can go wrong when fishing (Odyssey)', 'Lo que puede salir mal al pescar (Odyssey)', ['amber bite', 'mordisco ámbar'], 'Fish'),
    P('gravThruster', 'buildings', '🚀', 'ThingDef', 'SmallThruster', 'Gravship thruster (Odyssey)', 'Propulsor de gravinave (Odyssey)', ['amber thruster', 'propulsor ámbar'], 'Gravship'),
    P('gravTank', 'buildings', '⛽', 'ThingDef', 'ChemfuelTank', 'Gravship fuel tank (Odyssey)', 'Depósito de gravinave (Odyssey)', ['amber tank', 'depósito ámbar'], 'Gravship'),
    P('gravExtender', 'buildings', '🧲', 'ThingDef', 'GravFieldExtender', 'Gravship field extender: a bigger ship (Odyssey)', 'Extensor de campo: una nave más grande (Odyssey)', ['amber extender', 'extensor ámbar'], 'Gravship'),
    P('gravOptimizer', 'buildings', '🍃', 'ThingDef', 'FuelOptimizer', 'Gravship fuel optimizer (Odyssey)', 'Optimizador de combustible (Odyssey)', ['amber optimizer', 'optimizador ámbar'], 'Gravship'),
    { id: 'landing', cat: 'events', icon: '🛬', t: ['A bad landing of the gravship (Odyssey)', 'Un mal aterrizaje de la gravinave (Odyssey)'], d: ['One more thing that can go wrong when a gravship lands badly: a letter, and whatever your rules do around the engine.', 'Una cosa más que puede salir mal cuando una gravinave aterriza mal: una carta, y lo que hagan tus reglas alrededor del motor.'],
      label: ['smoke on board', 'humo a bordo'], file: 'Gravship', xml: [`  <LandingOutcomeDef${D.ody}>
    <defName>{P}_{N}</defName>
    <letterLabel>{L}</letterLabel>
    <letterText>{PILOT_nameDef} landed {GRAVSHIP} badly. {D}.</letterText>
    <letterDef>NegativeEvent</letterDef>
    <workerClass>{NS}.LandingOutcomeWorker_Rules</workerClass>
    <weight>1</weight>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
        <rules>
          <li>
            <on>Landed</on>
            <actions>
              <li Class="{NS}.Action_Gas">
                <gas>BlindSmoke</gas>
                <amount>200</amount>
                <radius>6</radius>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </modExtensions>
  </LandingOutcomeDef>`] },
  );
  // plain names and helps of the new fields (English label, help, Spanish label, help)
  Object.assign(window.FIELD_TEXT, {
    designatorDropdown: ['Button it is under', 'a group made with [＋ Add] → One button for several, or one of the game\'s (Floor_Carpet, Floor_Tile…)', 'Botón bajo el que está', 'un grupo hecho con [＋ Añadir] → Un botón para varias, o uno del juego (Floor_Carpet, Floor_Tile…)'],
    iconSource: ['Little pictures in the list', 'Placed = the thing itself, Cost = what it is made of', 'Dibujos de la lista', 'Placed = la cosa en sí, Cost = de lo que está hecha'],
    useGridMenu: ['Show as a grid of pictures', 'true = a grid (good for many floors), false = a list with names', 'Ver como cuadrícula de dibujos', 'true = cuadrícula (bueno para muchos suelos), false = lista con nombres'],
    includeEyeDropperTool: ['With the colour picker', 'only for floors with colours (carpets)', 'Con el cuentagotas', 'solo para suelos con colores (alfombras)'],
    displayPriorityInXenotype: ['Place in the xenotype screen', 'bigger = higher up; the game: Archite 1000, special abilities 520, health 500, cosmetic under 0', 'Sitio en la pantalla de xenotipos', 'más grande = más arriba; el juego: Archite 1000, habilidades 520, salud 500, cosméticos bajo 0'],
    displayPriorityInGenepack: ['Place in gene packs', 'bigger = higher up', 'Sitio en los paquetes de genes', 'más grande = más arriba'],
    maxAssignedPawnsCount: ['How many owners', '1 for a bed, 2 for a double bed', 'Cuántos dueños', '1 en una cama, 2 en una doble'],
    drawAssignmentOverlay: ['Write the owner\'s name over it', 'true / false', 'Escribir encima el nombre del dueño', 'true / false'],
    noAssignablePawnsDesc: ['Text when nobody can own it', 'shown in the empty list', 'Texto cuando nadie puede tenerla', 'se ve en la lista vacía'],
    frequencyTicks: ['It can be studied again after', '60000 = a day; -1 = always', 'Se puede volver a estudiar tras', '60000 = un día; -1 = siempre'],
    studyAmountToComplete: ['Study needed to finish it', '-1 = it never ends', 'Estudio para terminarlo', '-1 = no se acaba nunca'],
    anomalyKnowledge: ['Knowledge each time', '1 or 2 in the game', 'Conocimiento cada vez', '1 o 2 en el juego'],
    knowledgeCategory: ['Kind of knowledge', 'Basic or Advanced', 'Tipo de conocimiento', 'Basic o Advanced'],
    minMonolithLevelForStudy: ['Monolith level needed', '0 = any time, 1 = after waking it', 'Nivel del monolito necesario', '0 = siempre, 1 = tras despertarlo'],
    componentTypeDef: ['Kind of gravship part', 'Thruster, FuelStorage, Controls… (the ship asks for at least one of some)', 'Tipo de parte de la gravinave', 'Thruster, FuelStorage, Controls… (la nave pide al menos una de algunas)'],
    maxSimultaneous: ['How many count at once', '', 'Cuántas cuentan a la vez', ''],
    directionInfluence: ['Push', '20 for the small thruster of the game', 'Empuje', '20 en el propulsor pequeño del juego'],
    exclusionAreaSize: ['Space that has to be free behind it', '(wide, 0, long)', 'Espacio libre detrás', '(ancho, 0, largo)'],
    maxUses: ['How many times in a scenario', '1 = only once', 'Cuántas veces en un escenario', '1 = solo una'],
    canBeRandomlyAdded: ['Random scenarios can have it', 'true / false', 'Los escenarios al azar pueden tenerla', 'true / false'],
  });
  window.BUILD_WANT.push('designatorDropdown');
  Object.assign(SIMPLE.MAP, {
    menuGroup: { cards: ['menuGroupCard', 'menuGroupLook'], f: { menuGroupLook: ['iconSource', 'useGridMenu'] } }, geneSection: { cards: ['geneSectionCard', 'geneSectionPlace'], f: { geneSectionPlace: ['displayPriorityInXenotype'] } },
    xenoIcon: { cards: ['xenoIconCard'] }, abilityGroup: { cards: ['abilityGroupCard', 'abilityGroupRest'], f: { abilityGroupRest: ['cooldownTicks'] } }, tips: { cards: ['tipsList'] }, scenPart: { cards: ['scenPartIn', 'studioEvents'] },
    landing: { cards: ['landingCore', 'studioEvents'], f: { landingCore: ['weight', 'letterLabel', 'letterText'] } }, badCatch: { cards: ['badCatchCore'] },
  });
  SIMPLE.MAP.item.adds.push('usedOn'); SIMPLE.MAP.building.adds.push('inMenuGroup', 'cOwner'); SIMPLE.MAP.terrain.adds = [...(SIMPLE.MAP.terrain.adds || []), 'inMenuGroup'];
}
