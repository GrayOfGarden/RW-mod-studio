// WHEN in the builder (runtime: brain/data/studioevents/When.cs):
//  - WhenUI.editor: a list of conditions (night, in sunlight, mood below…, each can be turned around with "not"), used by
//    special hediffs and by behaviors ("when = these conditions").
//  - "＋ Add" -> Health and mind -> Special hediff (when…): a hediff the pawn gets while its conditions are true.
//    Its card "🕒 When the pawn gets it": who can get it, the conditions, messages.
//  - "🎭 Its look while it lasts" on any hediff: a picture drawn on the pawn (render node) and parts of the pawn hidden
//    (head, hair, beard, eyes, body) - a werewolf form, a glowing aura, a mask…
//  - "🧬 Race gene pool" on a xenotype: babies of that xenotype may get other genes of the pool (each with a chance).
'use strict';

const WhenUI = {
  // kind -> what it needs: n = a number (with its hint), hours, def type, season
  KINDS: {
    Night: {}, Day: {}, Hours: { hours: true }, Outdoors: {}, Indoors: {}, InSunlight: { n: '0.5' }, InDarkness: {},
    ColderThan: { n: '0' }, HotterThan: { n: '30' }, MoodBelow: { n: '0.3' }, MoodAbove: { n: '0.7' }, HealthBelow: { n: '0.5' }, PainAbove: { n: '0.3' },
    NeedBelow: { n: '0.3', def: 'NeedDef', f: 'need' }, NeedAbove: { n: '0.7', def: 'NeedDef', f: 'need' }, HasHediff: { n: '0', def: 'HediffDef', f: 'hediff' },
    HasGene: { def: 'GeneDef', f: 'gene' }, HasTrait: { def: 'TraitDef', f: 'trait' }, Drafted: {}, InCombat: {}, EnemiesNear: { n: '15' }, AlliesNear: { n: '1' },
    Alone: { n: '12' }, Raining: {}, Season: { season: true }, AgeAbove: { n: '50' }, AgeBelow: { n: '18' }, Male: {}, Female: {}, Downed: {}, Bleeding: {},
    Sleeping: {}, Moving: {}, InWater: {}, Wears: { def: 'ThingDef', f: 'thing' }, Carries: { def: 'ThingDef', f: 'thing' }, Biome: { def: 'BiomeDef', f: 'biome' }, Chance: { n: '0.1' }, WorldEvent: { def: 'GameConditionDef', f: 'condition' }, LikesTaste: { taste: true }, RoundsBelow: { n: '1' }, LoadedWith: { def: 'ThingDef', f: 'thing' }, KnowsLesson: { lesson: true }, InRoutine: { routine: true, n: '' }, SunCovered: { n: '1' }, Flying: {}, InWarClothes: {},
  },
  SEASONS: ['Spring', 'Summer', 'Fall', 'Winter', 'PermanentSummer', 'PermanentWinter'],
  kids(e) { return e ? [...e.children] : []; },
  /** "yes" or "not" before a condition. */
  not(on, key, fn) { const s = el('select', 'whnot' + (on ? ' on' : '')); for (const [v, w] of [['', t('wh.yes')], ['true', t('wh.not')]]) { const o = el('option', '', w); o.value = v; s.appendChild(o); } s.value = on ? 'true' : ''; s.dataset.key = key; s.onchange = () => fn(s.value); return s; },
  val(e, n) { return e ? [...e.children].find(c => c.tagName === n)?.textContent.trim() : null; },
  child(e, n) { return e ? [...e.children].find(c => c.tagName === n) : null; },
  set(path, v) { return Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]); },

  // the conditions list at `base` (a path like modExtensions/li[0]/conditions); condsEl = that element in the def (or null)
  editor(card, condsEl, base, keyPrefix, cls) {
    const kp = keyPrefix || 'wh';
    const box = el('div', 'whbox'); card.appendChild(box);
    const items = WhenUI.kids(condsEl).filter(c => c.tagName === 'li');
    if (!items.length && !cls) box.appendChild(el('div', 'small dim', t('wh.noConditions')));
    items.forEach((li, i) => {
      const P = `${base}/li[${i}]/`;
      const kind = WhenUI.val(li, 'kind') || 'Always';
      const spec = WhenUI.KINDS[kind] || {};
      const r = el('div', 'whrow');
      const not = WhenUI.not(WhenUI.val(li, 'not') === 'true', `${kp}#not#${i}`, (v) => WhenUI.set(P + 'not', v));
      const s = el('select'); s.dataset.key = `${kp}#kind#${i}`;
      for (const k of Object.keys(WhenUI.KINDS)) s.appendChild(opt(k, t('wh.k.' + k)));
      s.value = kind;
      // a new kind: its own fields go, its default number comes
      s.onchange = () => {
        const ops = [{ op: 'set', path: P + 'kind', value: s.value }];
        for (const f of ['value', 'hours', 'hediff', 'gene', 'trait', 'need', 'thing', 'biome', 'season', 'condition', 'taste', 'lesson', 'routine']) if (WhenUI.child(li, f)) ops.push({ op: 'remove', path: P + f });
        return Builder.edit(ops);
      };
      r.append(not, s);
      if (spec.def) { const w = StudioEventsUI.defInput(spec.def, WhenUI.val(li, spec.f) || '', (v) => WhenUI.set(P + spec.f, v)); w.dataset.key = `${kp}#def#${i}`; r.appendChild(w); }
      if (spec.n != null) {
        const n = el('input'); n.type = 'number'; n.step = '0.05'; n.style.width = '70px'; n.value = WhenUI.val(li, 'value') ?? ''; n.placeholder = spec.n; n.dataset.key = `${kp}#value#${i}`;
        n.title = t('wh.n.' + kind); n.onchange = () => WhenUI.set(P + 'value', n.value);
        r.append(n, el('span', 'small dim', t('wh.n.' + kind)));
      }
      if (spec.taste) r.appendChild(KITCH.tasteSel(WhenUI.val(li, 'taste') || '', `${kp}#taste#${i}`, (v) => WhenUI.set(P + 'taste', v)));
      if (spec.routine) r.appendChild(RTN.sel(WhenUI.val(li, 'routine') || '', `${kp}#routine#${i}`, (v) => WhenUI.set(P + 'routine', v)));
      if (spec.lesson) r.appendChild(SCH.sel(WhenUI.val(li, 'lesson') || '', `${kp}#lesson#${i}`, (v) => WhenUI.set(P + 'lesson', v)));
      if (spec.hours) { const h = el('input'); h.type = 'text'; h.style.width = '70px'; h.value = WhenUI.val(li, 'hours') || ''; h.placeholder = '20~24'; h.dataset.key = `${kp}#hours#${i}`; h.onchange = () => WhenUI.set(P + 'hours', h.value.trim()); r.appendChild(h); }
      if (spec.season) { const ss = el('select'); ss.dataset.key = `${kp}#season#${i}`; for (const x of WhenUI.SEASONS) ss.appendChild(opt(x, t('wh.s.' + x))); ss.value = WhenUI.val(li, 'season') || 'Winter'; ss.onchange = () => WhenUI.set(P + 'season', ss.value); r.appendChild(ss); }
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `${kp}#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `${base}/li[${i}]` }]);
      r.appendChild(del);
      box.appendChild(r);
    });
    const add = el('select'); add.dataset.key = `${kp}#add`;
    add.appendChild(opt('', '＋ ' + t('wh.add')));
    for (const k of Object.keys(WhenUI.KINDS)) add.appendChild(opt(k, t('wh.k.' + k)));
    add.onchange = () => add.value && Builder.edit([cls ? { op: 'addItem', path: base, cls } : { op: 'addItem', path: base, value: '' }, { op: 'set', path: `${base}/li[last]/kind`, value: add.value }]);
    box.appendChild(add);
    return box;
  },

  // the index of a Studio extension in modExtensions (-1 = none)
  extIndex(e, cls) { const me = WhenUI.child(e, 'modExtensions'); return WhenUI.kids(me).findIndex(c => new RegExp(cls + '$').test(c.getAttribute('Class') || '')); },
  ext(e, cls) { const i = WhenUI.extIndex(e, cls); return i < 0 ? null : WhenUI.kids(WhenUI.child(e, 'modExtensions'))[i]; },

  // ---- 🕒 the special hediff card ----
  whenCard(card, d) {
    const e = BodyNodes.defElement();
    const k = WhenUI.extIndex(e, 'ModExtension_StudioWhen');
    if (k < 0) { card.appendChild(el('div', 'small dim', t('wh.none'))); return; }
    const x = WhenUI.kids(WhenUI.child(e, 'modExtensions'))[k];
    const P = `modExtensions/li[${k}]/`;
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const who = WhenUI.child(x, 'who');
    // who can get it
    const flags = el('span');
    for (const [f, def] of [['people', true], ['animals', false], ['mechs', false], ['onlyPlayer', false]]) {
      const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.dataset.key = 'wh#who#' + f;
      const v = WhenUI.val(who, f); c.checked = v == null ? def : v === 'true';
      c.onchange = () => WhenUI.set(P + 'who/' + f, c.checked === def ? '' : String(c.checked));
      l.append(c, t('wh.who.' + f)); flags.append(l, ' ');
    }
    row(t('wh.who'), flags);
    for (const [f, type] of [['races', 'ThingDef'], ['xenotypes', 'XenotypeDef'], ['genes', 'GeneDef'], ['traits', 'TraitDef']]) {
      const items = WhenUI.kids(WhenUI.child(who, f)).map(c => c.textContent.trim());
      const box = el('span', 'bchips');
      for (const it of items) { const ch = el('span', 'bchip on', it + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'removeItem', path: P + 'who/' + f, value: it }]); ch.appendChild(b); box.appendChild(ch); }
      const add = StudioEventsUI.defInput(type, '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'who/' + f, value: v }])); add.dataset.key = 'wh#who#' + f + '#add'; box.appendChild(add);
      row(t('wh.who.' + f), box);
    }
    const wh = StudioEventsUI.defInput('HediffDef', WhenUI.val(who, 'hediff') || '', (v) => WhenUI.set(P + 'who/hediff', v)); wh.dataset.key = 'wh#who#hediff'; row(t('wh.who.hediff'), wh);
    // the conditions
    card.appendChild(el('div', 'stsub', t('wh.conditions')));
    const any = el('select'); any.dataset.key = 'wh#any'; any.append(opt('false', t('wh.all')), opt('true', t('wh.any'))); any.value = WhenUI.val(x, 'any') === 'true' ? 'true' : 'false';
    any.onchange = () => WhenUI.set(P + 'any', any.value === 'true' ? 'true' : '');
    row(t('wh.allAny'), any);
    WhenUI.editor(card, WhenUI.child(x, 'conditions'), P + 'conditions', 'wh');
    // what happens
    card.appendChild(el('div', 'stsub', t('wh.then')));
    const num = (f, ph, key) => { const i = el('input'); i.type = 'number'; i.step = '0.05'; i.style.width = '80px'; i.value = WhenUI.val(x, f) ?? ''; i.placeholder = ph; i.dataset.key = key; i.onchange = () => WhenUI.set(P + f, i.value); return i; };
    row(t('wh.severity'), num('severity', '0.5', 'wh#severity'));
    const rm = el('input'); rm.type = 'checkbox'; rm.checked = WhenUI.val(x, 'remove') !== 'false'; rm.dataset.key = 'wh#remove'; rm.onchange = () => WhenUI.set(P + 'remove', rm.checked ? '' : 'false');
    row(t('wh.remove'), rm);
    const lg = el('input'); lg.type = 'number'; lg.step = '0.5'; lg.style.width = '80px'; lg.dataset.key = 'wh#linger';
    lg.value = WhenUI.val(x, 'lingerTicks') ? (parseInt(WhenUI.val(x, 'lingerTicks')) / 2500) : ''; lg.placeholder = '0';
    lg.onchange = () => WhenUI.set(P + 'lingerTicks', lg.value ? String(Math.round(parseFloat(lg.value) * 2500)) : '');
    row(t('wh.linger'), lg);
    const msg = (f, key) => { const i = el('input'); i.type = 'text'; i.value = WhenUI.val(x, f) || ''; i.placeholder = t('wh.msgPh'); i.dataset.key = key; i.onchange = () => WhenUI.set(P + f, i.value.trim()); return i; };
    row(t('wh.msgOn'), msg('messageOn', 'wh#msgOn'));
    row(t('wh.msgOff'), msg('messageOff', 'wh#msgOff'));
    card.appendChild(el('div', 'small dim', t('wh.help')));
  },

  // ---- 🎭 the look card (any hediff): a picture of its own + hidden parts ----
  lookFile(defName) { return `${S.project}\\Defs\\Looks\\Look_${defName}.xml`; },
  async lookCard(card, d) {
    const e = BodyNodes.defElement(), n = Builder.node;
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    // the picture itself is drawn by the "Draws on the body" card (render nodes); this card hides the pawn's own parts
    card.appendChild(el('div', 'small dim', t(WhenUI.child(e, 'renderNodeProperties') ? 'lk.hasPicture' : 'lk.noPicture')));
    // hidden parts: the marker file says which
    let hide = [];
    try { const x = await api.read(WhenUI.lookFile(n.defName)); hide = ((/<!-- RMS:hide ([^ ]*) -->/.exec(x) || [])[1] || '').split(',').filter(Boolean); } catch (e0) { }
    const flags = el('span');
    for (const f of ['Head', 'Hair', 'Beard', 'Eyes', 'Body']) {
      const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.checked = hide.includes(f); c.dataset.key = 'lk#hide#' + f;
      c.onchange = () => WhenUI.setHide(hide.filter(h => h !== f).concat(c.checked ? [f] : []));
      l.append(c, t('lk.part.' + f)); flags.append(l, ' ');
    }
    row(t('lk.hide'), flags);
    card.appendChild(el('div', 'small dim', t('lk.help')));
  },
  async setPicture(path) {
    const e = BodyNodes.defElement();
    const ops = [];
    if (!path) return Builder.edit([{ op: 'remove', path: 'renderNodeProperties' }]);
    if (!WhenUI.child(e, 'renderNodeProperties')) ops.push({ op: 'addItem', path: 'renderNodeProperties', value: '' }, { op: 'set', path: 'renderNodeProperties/li[0]/parentTagDef', value: 'Body' }, { op: 'set', path: 'renderNodeProperties/li[0]/baseLayer', value: '80' }, { op: 'set', path: 'renderNodeProperties/li[0]/rotDrawMode', value: 'Fresh, Rotting' });
    ops.push({ op: 'set', path: 'renderNodeProperties/li[0]/texPath', value: path });
    return Builder.edit(ops);
  },
  // the marker (an invisible apparel on its own layer with renderSkipFlags) in Defs\Looks\Look_<hediff>.xml + the hediff's comp
  async setHide(list) {
    const n = Builder.node, e = BodyNodes.defElement(), ns = await StudioEventsUI.namespace();
    const me = n.defName, file = WhenUI.lookFile(me);
    const comps = WhenUI.kids(WhenUI.child(e, 'comps'));
    const ci = comps.findIndex(c => /HediffCompProperties_StudioHide$/.test(c.getAttribute('Class') || ''));
    if (!list.length) {
      try { await api.deleteFile(file); } catch (e0) { }
      return ci >= 0 ? Builder.edit([{ op: 'remove', path: `comps/li[${ci}]` }]) : null;
    }
    await api.write(file, `<?xml version="1.0" encoding="utf-8"?>
<!-- RMS:hide ${list.join(',')} -->
<!-- What ${me} hides while it lasts: an invisible marker the pawn wears (locked, on its own layer). Written by the 🎭 look card. -->
<Defs>
  <ApparelLayerDef>
    <defName>${me}_HideLayer</defName>
    <label>hidden</label>
    <drawOrder>5</drawOrder>
  </ApparelLayerDef>
  <ThingDef ParentName="ApparelBase">
    <defName>${me}_HideMarker</defName>
    <label>hidden look marker</label>
    <description>Not real clothing: it hides parts of the pawn while ${me} lasts.</description>
    <graphicData>
      <texPath>Things/Pawn/Humanlike/Apparel/ShirtBasic/ShirtBasic</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <tradeability>None</tradeability>
    <smeltable>false</smeltable>
    <useHitPoints>false</useHitPoints>
    <statBases>
      <MarketValue>0</MarketValue>
      <Mass>0</Mass>
      <DeteriorationRate>0</DeteriorationRate>
      <Flammability>0</Flammability>
    </statBases>
    <apparel>
      <bodyPartGroups>
        <li>Torso</li>
      </bodyPartGroups>
      <layers>
        <li>${me}_HideLayer</li>
      </layers>
      <renderSkipFlags>
${list.map(f => `        <li>${f}</li>`).join('\n')}
      </renderSkipFlags>
      <careIfWornByCorpse>false</careIfWornByCorpse>
      <developmentalStageFilter>Baby, Child, Adult</developmentalStageFilter>
      <careIfDamaged>false</careIfDamaged>
      <countsAsClothingForNudity>false</countsAsClothingForNudity>
      <canBeGeneratedToSatisfyWarmth>false</canBeGeneratedToSatisfyWarmth>
    </apparel>
  </ThingDef>
</Defs>
`);
    const ops = [];
    const hc = WhenUI.val(e, 'hediffClass');
    if (!hc || hc === 'Hediff') ops.push({ op: 'set', path: 'hediffClass', value: 'HediffWithComps' });
    if (ci < 0) ops.push({ op: 'addItem', path: 'comps', cls: ns + '.HediffCompProperties_StudioHide' }, { op: 'set', path: 'comps/li[last]/marker', value: me + '_HideMarker' });
    await StudioEventsUI.build();
    return ops.length ? Builder.edit(ops) : Builder.reload();
  },

  // ---- 🧬 race gene pool (xenotype) ----
  poolCard(card, d) {
    const e = BodyNodes.defElement();
    const k = WhenUI.extIndex(e, 'ModExtension_StudioGenePool');
    if (k < 0) { card.appendChild(el('div', 'small dim', t('gp.none'))); return; }
    const x = WhenUI.kids(WhenUI.child(e, 'modExtensions'))[k];
    const P = `modExtensions/li[${k}]/`;
    const row = (label, w) => { const r = el('div', 'sefield'); r.append(el('span', 'small selab', label), w); card.appendChild(r); return r; };
    const items = WhenUI.kids(WhenUI.child(x, 'genes'));
    items.forEach((li, i) => {
      const r = el('div', 'whrow');
      const g = StudioEventsUI.defInput('GeneDef', WhenUI.val(li, 'gene') || '', (v) => WhenUI.set(`${P}genes/li[${i}]/gene`, v)); g.dataset.key = 'gp#gene#' + i;
      const c = el('input'); c.type = 'number'; c.step = '0.05'; c.min = '0'; c.max = '1'; c.style.width = '70px'; c.value = WhenUI.val(li, 'chance') || ''; c.placeholder = '0.25'; c.dataset.key = 'gp#chance#' + i;
      c.onchange = () => WhenUI.set(`${P}genes/li[${i}]/chance`, c.value);
      const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: `${P}genes/li[${i}]` }]);
      r.append(g, el('span', 'small dim', t('gp.chance')), c, del);
      card.appendChild(r);
    });
    const add = StudioEventsUI.defInput('GeneDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'genes', value: '' }, { op: 'set', path: P + 'genes/li[last]/gene', value: v }, { op: 'set', path: P + 'genes/li[last]/chance', value: '0.25' }]));
    add.dataset.key = 'gp#add'; row(t('gp.add'), add);
    const mx = el('input'); mx.type = 'number'; mx.min = '0'; mx.style.width = '70px'; mx.value = WhenUI.val(x, 'maxExtra') || ''; mx.placeholder = '2'; mx.dataset.key = 'gp#max'; mx.onchange = () => WhenUI.set(P + 'maxExtra', mx.value);
    row(t('gp.max'), mx);
    const xg = el('input'); xg.type = 'checkbox'; xg.checked = WhenUI.val(x, 'asXenogenes') === 'true'; xg.dataset.key = 'gp#xeno'; xg.onchange = () => WhenUI.set(P + 'asXenogenes', xg.checked ? 'true' : '');
    row(t('gp.xeno'), xg);
    card.appendChild(el('div', 'small dim', t('gp.help')));
  },
};

// the cards (window.BUILD_SPECIALS: has / add / render, read by builder.js)
window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
Object.assign(window.BUILD_SPECIALS, {
  whenCard: {
    has: () => WhenUI.extIndex(BodyNodes.defElement(), 'ModExtension_StudioWhen') >= 0,
    add: async () => { const ns = await StudioEventsUI.namespace(); const r = await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioWhen' }, { op: 'addItem', path: 'modExtensions/li[last]/conditions', value: '' }, { op: 'set', path: 'modExtensions/li[last]/conditions/li[last]/kind', value: 'Night' }]); await StudioEventsUI.build(); return r; },
    render: (card, d) => WhenUI.whenCard(card, d),
  },
  lookCard: {
    has: () => { const e = BodyNodes.defElement(); return !!WhenUI.child(e, 'renderNodeProperties') || WhenUI.kids(WhenUI.child(e, 'comps')).some(c => /HediffCompProperties_StudioHide$/.test(c.getAttribute('Class') || '')) || Builder.showLookFor === Builder.node?.defName; },
    add: () => { Builder.showLookFor = Builder.node.defName; return Builder.render(); },
    render: (card, d) => { WhenUI.lookCard(card, d); },
  },
  genePool: {
    has: () => WhenUI.extIndex(BodyNodes.defElement(), 'ModExtension_StudioGenePool') >= 0,
    add: async () => { const ns = await StudioEventsUI.namespace(); const r = await Builder.edit([{ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioGenePool' }, { op: 'set', path: 'modExtensions/li[last]/maxExtra', value: '2' }]); await StudioEventsUI.build(); return r; },
    render: (card, d) => WhenUI.poolCard(card, d),
  },
});

window.BUILD_CAPS.push(
  { id: 'specialWhen', g: 'has', special: 'whenCard', t: ['🕒 When the pawn gets it (night, sunlight, hurt, a gene… any conditions)', '🕒 Cuándo lo recibe el personaje (noche, sol, herido, un gen… cualquier condición)'], kinds: ['hediff'] },
  { id: 'hediffLook', g: 'look', special: 'lookCard', t: ['🎭 Hides parts of the pawn while it lasts (head, hair, body… for a new look)', '🎭 Oculta partes del personaje mientras dura (cabeza, pelo, cuerpo… para un aspecto nuevo)'], kinds: ['hediff'] },
  { id: 'genePool', g: 'gene', special: 'genePool', t: ['🧬 Race gene pool (babies may get other genes of the race)', '🧬 Reserva genética de la raza (los bebés pueden recibir otros genes de la raza)'], kinds: ['xenotype'] },
);

window.BUILD_TEMPLATES.push(
  { id: 'specialHediff', cat: 'health', icon: '🕒', t: ['Special hediff (the pawn gets it while… night, sunlight, hurt, a gene…)', 'Hediff especial (el personaje lo tiene mientras… noche, sol, herido, un gen…)'],
    d: ['A hediff that comes by itself while its conditions are true and goes after (a night form, a battle rage, a glow in the dark…). Choose who can get it, the conditions, what it changes and its look.', 'Un hediff que llega solo mientras se cumplen sus condiciones y se va después (una forma nocturna, una furia de batalla, un brillo en la oscuridad…). Elige quién puede tenerlo, las condiciones, lo que cambia y su aspecto.'],
    label: ['night hunter', 'cazador nocturno'], file: 'Special', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <isBad>false</isBad>
    <defaultLabelColor>(0.75, 0.6, 1)</defaultLabelColor>
    <stages>
      <li>
        <statOffsets>
          <MoveSpeed>0.8</MoveSpeed>
        </statOffsets>
        <statFactors>
          <MeleeDamageFactor>1.4</MeleeDamageFactor>
        </statFactors>
      </li>
    </stages>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioWhen">
        <conditions>
          <li>
            <kind>Night</kind>
          </li>
          <li>
            <kind>Outdoors</kind>
          </li>
        </conditions>
        <lingerTicks>1250</lingerTicks>
        <messageOn>{0} feels the night calling.</messageOn>
        <messageOff>{0} is calm again.</messageOff>
      </li>
    </modExtensions>
  </HediffDef>`] },
);
