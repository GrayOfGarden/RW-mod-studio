// BELIEFS AND RITUALS (Ideology), plan 3 step 8, M11.
//  - a belief = a question (IssueDef) + the stances people can take (PreceptDefs) + what they feel when a deed is done (ThoughtDefs)
//  - a meme = the big ideas an ideoligion is made of: which stances it asks for, the words it gives to names
//  - a style = other looks for things, for people who believe in it
//  - a ritual = when, where, what everybody does, what makes it better, how it can end. Four defs of the game, one card here.
'use strict';

const BELIEF = {
  tx: (en, es) => MORE.tx(en, es),
  // deeds of the game people think of first (every HistoryEventDef can be typed too)
  DEEDS: [
    ['CutTree', ['cut a tree', 'talar un árbol']], ['Mined', ['mined', 'excavar roca']], ['SlaughteredAnimal', ['slaughtered an animal', 'sacrificar un animal']], ['KilledInnocentAnimal', ['killed a harmless animal', 'matar un animal inofensivo']],
    ['AteMeat', ['ate meat', 'comer carne']], ['AteNonMeat', ['ate no meat', 'comer sin carne']], ['AteHumanMeat', ['ate human meat', 'comer carne humana']], ['ButcheredHuman', ['butchered a person', 'descuartizar a una persona']],
    ['IngestedDrug', ['took a drug', 'tomar una droga']], ['IngestedRecreationalDrug', ['took a drug for fun', 'tomar una droga por diversión']], ['IngestedHardDrug', ['took a hard drug', 'tomar una droga dura']],
    ['ExecutedPrisoner', ['executed a prisoner', 'ejecutar a un prisionero']], ['EnslavedPrisoner', ['enslaved a prisoner', 'esclavizar a un prisionero']], ['SoldSlave', ['sold a slave', 'vender un esclavo']], ['HarvestedOrgan', ['took somebody\'s organ', 'quitar un órgano a alguien']], ['SoldOrgan', ['sold an organ', 'vender un órgano']],
    ['InstalledProsthetic', ['put in a prosthetic', 'poner una prótesis']], ['Raided', ['raided somebody', 'atacar a alguien']],
  ],
  deedName(d) { const x = BELIEF.DEEDS.find(q => q[0] === d); return x ? Builder.tx(x[1]) : d; },
  /** Choose a deed: the usual ones in a list, any other typed. */
  deedInput(val, key, onCh) {
    const w = el('span'), known = BELIEF.DEEDS.some(x => x[0] === val);
    const s = MORE.sel(known || !val ? val || '' : '*', key, [...(val ? [] : [['', '…']]), ...BELIEF.DEEDS.map(([k, l]) => [k, Builder.tx(l)]), ['*', BELIEF.tx('another deed…', 'otro hecho…')]], (v) => { if (v === '*') { inp.style.display = ''; inp.querySelector('input').focus(); } else if (v) onCh(v); });
    const inp = StudioEventsUI.defInput('HistoryEventDef', known ? '' : val, (v) => v && onCh(v)); inp.dataset.key = key + '#other'; if (known || !val) inp.style.display = 'none';
    w.append(s, inp); return w;
  },

  // ---------------------------------------------------------------------------------------------- stances
  // how strong a stance is: [id, name, impact, mood of whoever does it, opinion of the others, refuses]
  STANCES: [
    ['Loved', ['loved', 'nos encanta'], 'High', 5, 10, false], ['Approved', ['approved', 'está bien visto'], 'Medium', 3, 5, false], ['Disapproved', ['disapproved', 'está mal visto'], 'Medium', -4, -5, false],
    ['Horrible', ['horrible', 'es horrible'], 'High', -8, -15, false], ['Forbidden', ['forbidden', 'está prohibido'], 'High', -12, -25, true],
  ],
  E: (s) => Builder.xmlEsc(s),
  thought(name, label, desc, o) {
    return `  <ThoughtDef>
    <defName>${name}</defName>${o.cls ? `\n    <thoughtClass>${o.cls}</thoughtClass>` : ''}
    <durationDays>${o.days || 2}</durationDays>
    <stackLimit>${o.stack || 3}</stackLimit>${o.same ? `\n    <stackLimitForSameOtherPawn>${o.same}</stackLimitForSameOtherPawn>` : ''}
    <stages>
      <li>
        <label>${BELIEF.E(label)}</label>${desc ? `\n        <description>${BELIEF.E(desc)}</description>` : ''}
        <${o.opinion !== undefined ? 'baseOpinionOffset' : 'baseMoodEffect'}>${o.opinion !== undefined ? o.opinion : o.mood}</${o.opinion !== undefined ? 'baseOpinionOffset' : 'baseMoodEffect'}>
      </li>
    </stages>
  </ThoughtDef>`;
  },
  /** The XML of one stance with its feelings: [PreceptDef, ThoughtDef, ThoughtDef]. */
  stanceXml(issue, id, label, deed, order) {
    const s = BELIEF.STANCES.find(x => x[0] === id), n = `${issue}_${id}`, es = S.lang === 'es', what = BELIEF.deedName(deed), O = ' MayRequire="Ludeon.RimWorld.Ideology"';
    return [`  <PreceptDef${O}>
    <defName>${n}</defName>
    <issue>${issue}</issue>
    <label>${BELIEF.E(Builder.tx(s[1]))}</label>
    <description>${BELIEF.E(label[0].toUpperCase() + label.slice(1))}: ${BELIEF.E(Builder.tx(s[1]))}.</description>
    <impact>${s[2]}</impact>
    <displayOrderInIssue>${order * 10}</displayOrderInIssue>
    <displayOrderInImpact>${s[2] === 'High' ? 1000 : 100}</displayOrderInImpact>
    <comps>
      <li Class="PreceptComp_SelfTookMemoryThought">
        <eventDef>${deed}</eventDef>
        <thought>${n}_Did</thought>
      </li>
      <li Class="PreceptComp_KnowsMemoryThought">
        <eventDef>${deed}</eventDef>
        <thought>${n}_Know</thought>
      </li>${s[5] ? `
      <li Class="PreceptComp_UnwillingToDo">
        <eventDef>${deed}</eventDef>
      </li>` : ''}
    </comps>
  </PreceptDef>`,
    BELIEF.thought(`${n}_Did`, what, s[3] > 0 ? (es ? 'Hice lo que manda mi creencia.' : 'I did what my belief asks for.') : (es ? 'He ido contra lo que creo.' : 'I went against what I believe.'), { mood: s[3], days: 2 }),
    BELIEF.thought(`${n}_Know`, what, '', { opinion: s[4], days: 5, stack: 100, same: 3, cls: 'Thought_MemorySocial' })];
  },
  deedOf: (e) => MORE.lis(e, 'comps').map(li => MORE.val(li, 'eventDef')).find(Boolean) || '',
  stances: async (issue) => (await MORE.els(['PreceptDef'])).filter(x => MORE.val(x.e, 'issue') === issue),

  async issueCard(card) {
    const me = Builder.node.defName, list = await BELIEF.stances(me), ths = await MORE.els(['ThoughtDef']), deed = list.map(x => BELIEF.deedOf(x.e)).find(Boolean) || 'CutTree';
    MORE.row(card, BELIEF.tx('It is about whoever…', 'Trata de quien…'), BELIEF.deedInput(deed, 'is#deed', (v) => BELIEF.setDeed(list, v)));
    for (const x of list) {
      const r = el('div', 'gvrow'), did = MORE.lis(x.e, 'comps').find(li => (li.getAttribute('Class') || '').endsWith('SelfTookMemoryThought')), th = did && ths.find(q => q.n.defName === MORE.val(did, 'thought'));
      r.dataset.key = 'is#s#' + x.n.defName; r.appendChild(MORE.link(x.n.defName, x.n.label));
      if (th) r.append(el('span', 'small', BELIEF.tx('mood of whoever does it', 'ánimo de quien lo hace')), MORE.num(MORE.val(MORE.lis(th.e, 'stages')[0], 'baseMoodEffect'), `is#m#${x.n.defName}`, (v) => MORE.change(th.n.defName, [{ op: 'set', path: 'stages/li[0]/baseMoodEffect', value: String(+v || 0) }])));
      if (MORE.lis(x.e, 'comps').some(li => (li.getAttribute('Class') || '').endsWith('UnwillingToDo'))) r.appendChild(el('span', 'small', '⛔ ' + BELIEF.tx('refuses to do it', 'se niega a hacerlo')));
      card.appendChild(r);
    }
    if (!list.length) MORE.small(card, 'Nobody can choose anything about it yet: add stances.', 'Todavía no se puede elegir nada sobre esto: añade posturas.', 'small bad');
    const left = BELIEF.STANCES.filter(s => !list.some(x => x.n.defName === `${me}_${s[0]}`));
    if (left.length) card.appendChild(MORE.sel('', 'is#add', [['', '＋ ' + BELIEF.tx('A stance…', 'Una postura…')], ...left.map(s => [s[0], Builder.tx(s[1])])], (v) => v && BELIEF.addStance(me, v, deed, list.length)));
    MORE.small(card, 'In the game each ideoligion takes one stance about each question, or none. Open a stance to change what people feel.', 'En el juego cada ideología toma una postura sobre cada tema, o ninguna. Abre una postura para cambiar lo que siente la gente.');
  },
  addStance: (issue, id, deed, order) => Safety.step(t('sf.make', { name: Builder.tx(BELIEF.STANCES.find(x => x[0] === id)[1]) }), async () => { await Builder.addDefs('Ideology', BELIEF.stanceXml(issue, id, Builder.node.label || issue, deed, order)); await Builder.afterChange(issue); }),
  async setDeed(list, v) {
    await Safety.step(t('sf.change', { name: Builder.node.label }), async () => {
      for (const x of list) { const ops = MORE.lis(x.e, 'comps').flatMap((li, i) => MORE.val(li, 'eventDef') ? [{ op: 'set', path: `comps/li[${i}]/eventDef`, value: v }] : []); await MORE.change(x.n.defName, ops, true); }
    });
    await Builder.reload();
  },

  // ---- one stance ----
  COMPS: [['SelfTookMemoryThought', ['whoever does it feels…', 'quien lo hace siente…']], ['KnowsMemoryThought', ['the others, when they know, think of them…', 'los demás, al saberlo, piensan de esa persona…']], ['UnwillingToDo', ['nobody who believes this will do it', 'nadie que crea esto lo hará']]],
  async preceptCard(card) {
    const me = Builder.node.defName, e = BodyNodes.defElement(), ths = await MORE.els(['ThoughtDef']);
    MORE.lis(e, 'comps').forEach((li, i) => {
      const k = (li.getAttribute('Class') || '').replace(/^.*PreceptComp_/, ''), c = BELIEF.COMPS.find(x => x[0] === k); if (!c) return;
      const r = el('div', 'gvrow'), path = `comps/li[${i}]`; r.dataset.key = 'pr#c#' + k;
      r.append(BELIEF.deedInput(MORE.val(li, 'eventDef'), `pr#${i}#deed`, (v) => Builder.edit([{ op: 'set', path: path + '/eventDef', value: v }])), el('span', 'small', ' → ' + Builder.tx(c[1])));
      const tn = MORE.val(li, 'thought'), th = ths.find(x => x.n.defName === tn);
      if (th) {
        const st = MORE.lis(th.e, 'stages')[0], f = MORE.kid(st, 'baseOpinionOffset') ? 'baseOpinionOffset' : 'baseMoodEffect';
        r.append(MORE.num(MORE.val(st, f), `pr#${i}#v`, (v) => MORE.change(tn, [{ op: 'set', path: 'stages/li[0]/' + f, value: String(+v || 0) }])), el('span', 'small', f === 'baseMoodEffect' ? BELIEF.tx('mood, days:', 'de ánimo, días:') : BELIEF.tx('opinion, days:', 'de opinión, días:')),
          MORE.num(MORE.val(th.e, 'durationDays'), `pr#${i}#d`, (v) => MORE.change(tn, [{ op: 'set', path: 'durationDays', value: String(Math.max(0.1, +v || 1)) }]), '52px'), MORE.link(tn, BELIEF.tx('words', 'palabras')));
      } else if (tn) r.appendChild(el('span', 'small', tn));
      r.appendChild(MORE.btn('×', `pr#x#${i}`, () => Builder.edit([{ op: 'remove', path }]), 'mini fdel')); card.appendChild(r);
    });
    if (MORE.val(e, 'preceptClass') === 'Precept_Ritual') { MORE.small(card, 'This one is a ritual: its card is the one of the ritual.', 'Este es un ritual: su tarjeta es la del ritual.'); const p = MORE.val(e, 'ritualPatternBase'); if (p) card.appendChild(MORE.link(p)); return; }
    card.appendChild(MORE.sel('', 'pr#add', [['', '＋ ' + BELIEF.tx('What this stance does…', 'Lo que hace esta postura…')], ...BELIEF.COMPS.map(([k, l]) => [k, Builder.tx(l)])], (v) => v && BELIEF.addComp(me, v, BELIEF.deedOf(e) || 'CutTree', MORE.lis(e, 'comps').length)));
    MORE.small(card, 'For anything else (whoever does it is healed, lightning falls…) add a rule below: "when somebody who believes this does something".', 'Para cualquier otra cosa (quien lo hace se cura, cae un rayo…) añade una regla abajo: "cuando alguien que cree esto hace algo".');
  },
  async addComp(me, k, deed, n) {
    const names = new Set(Overview.nodes.map(x => x.defName)); let tn = `${me}_${k === 'KnowsMemoryThought' ? 'Know' : 'Did'}`, q = 2; while (names.has(tn)) tn = `${me}_${k === 'KnowsMemoryThought' ? 'Know' : 'Did'}${q++}`;
    await Safety.step(t('sf.change', { name: Builder.node.label }), async () => {
      if (k !== 'UnwillingToDo') await Builder.addDefs('Ideology', [k === 'KnowsMemoryThought' ? BELIEF.thought(tn, BELIEF.deedName(deed), '', { opinion: -5, days: 5, stack: 100, same: 3, cls: 'Thought_MemorySocial' }) : BELIEF.thought(tn, BELIEF.deedName(deed), S.lang === 'es' ? 'Lo hice.' : 'I did it.', { mood: -3 })]);
      await Builder.edit([{ op: 'addItem', path: 'comps', cls: 'PreceptComp_' + k }, { op: 'set', path: `comps/li[${n}]/eventDef`, value: deed }, ...(k === 'UnwillingToDo' ? [] : [{ op: 'set', path: `comps/li[${n}]/thought`, value: tn }])]);
      await Builder.afterChange(me);
    });
  },
  /** What a precept needs besides the rule itself: our comp in its list, and which deed. */
  async ruleOps(ns, base) {
    const e = BodyNodes.defElement(), l = MORE.lis(e, 'comps'), ops = [];
    if (!l.some(li => (li.getAttribute('Class') || '').endsWith('PreceptComp_StudioRules'))) ops.push({ op: 'addItem', path: 'comps', cls: `${ns}.PreceptComp_StudioRules` });
    ops.push({ op: 'set', path: `${base}/rules/li[last]/deed`, value: BELIEF.deedOf(e) || 'CutTree' }); return ops;
  },

  // ---------------------------------------------------------------------------------------------- memes
  WORDS: [['memeAdjective', ['an adjective (green, eternal)', 'un adjetivo (verde, eterno)']], ['memeConcept', ['an idea (roots, silence)', 'una idea (raíces, silencio)']], ['memeCreed', ['a kind of group (circle, order)', 'un tipo de grupo (círculo, orden)']], ['memeHyphenPrefix', ['a beginning (tree-, dawn-)', 'un comienzo (árbol-, alba-)']], ['memeLeaderNoun', ['the leader (elder, gardener)', 'quien lidera (jardinero, guía)']], ['memeLeaderAdjective', ['the leader is… (old, wise)', 'quien lidera es… (viejo, sabio)']], ['memeMoralist', ['the moral guide (keeper)', 'el guía moral (guardián)']]],
  async memeCard(card) {
    const e = BodyNodes.defElement(), req = MORE.lis(e, 'requireOne'), own = await MORE.els(['PreceptDef']);
    // the game's own beliefs: "cutting trees: disapproved", not TreeCutting_Disapproved
    const game = {}, info = (d, type) => api.brain('previewInfo', { defName: d, type }).catch(() => null);
    await Promise.all(req.flatMap(g => [...g.children].map(x => x.textContent.trim())).filter(d => !own.some(q => q.n.defName === d)).map(async d => { const p = await info(d, 'PreceptDef'); if (p) game[d] = ((p.issue && (await info(p.issue, 'IssueDef'))?.label) || p.issue || '') + ': ' + p.label; }));
    const nameOf = (d) => { const x = own.find(q => q.n.defName === d); if (!x) return game[d] || d; const is = Overview.nodes.find(q => q.defName === MORE.val(x.e, 'issue')); return `${is?.label || MORE.val(x.e, 'issue')}: ${x.n.label}`; };
    MORE.row(card, BELIEF.tx('How much it changes people', 'Cuánto cambia a la gente'), MORE.sel(MORE.val(e, 'impact'), 'mm#impact', [['1', BELIEF.tx('a little', 'poco')], ['2', BELIEF.tx('quite a lot', 'bastante')], ['3', BELIEF.tx('very much', 'mucho')]], (v) => Builder.edit([{ op: 'set', path: 'impact', value: v }])));
    MORE.small(card, 'Whoever takes this meme has to believe:', 'Quien toma este meme tiene que creer:', 'stsub');
    req.forEach((g, i) => {
      const r = el('div', 'gvrow'), l = [...g.children].map(x => x.textContent.trim()); r.dataset.key = `mm#g#${i}`;
      l.forEach((d, k) => { if (k) r.appendChild(el('span', 'small dim', BELIEF.tx(' or ', ' o '))); const c = el('span', 'bchip on'); c.append(MORE.link(d, nameOf(d) + ' ')); c.appendChild(MORE.btn('×', `mm#x#${i}#${k}`, () => Builder.edit([l.length > 1 ? { op: 'remove', path: `requireOne/li[${i}]/li[${k}]` } : { op: 'remove', path: `requireOne/li[${i}]` }]), 'mini fdel')); r.appendChild(c); });
      const o = BELIEF.preceptInput(own, nameOf, `mm#or#${i}`, BELIEF.tx('or…', 'o…'), (v) => Builder.edit([{ op: 'addItem', path: `requireOne/li[${i}]`, value: v }])); r.appendChild(o); card.appendChild(r);
    });
    card.appendChild(BELIEF.preceptInput(own, nameOf, 'mm#add', '＋ ' + BELIEF.tx('one more belief…', 'una creencia más…'), (v) => Builder.edit([{ op: 'addItem', path: 'requireOne' }, { op: 'addItem', path: `requireOne/li[${req.length}]`, value: v }])));
    MORE.small(card, 'Words it gives to the names (of the religion, its feasts, its leader). Write several, with commas:', 'Palabras que da a los nombres (de la religión, sus fiestas, quien lidera). Escribe varias, con comas:', 'stsub');
    const rules = MORE.lis(e, 'generalRules/rulesStrings').map(x => x.textContent.trim());
    for (const [k, l] of BELIEF.WORDS) {
      const mine = rules.map((r, i) => [r, i]).filter(([r]) => new RegExp('^' + k + '\\s*->').test(r)), cur = mine.map(([r]) => r.replace(/^.*?->/, '').trim()).join(', ');
      MORE.row(card, Builder.tx(l), MORE.text(cur, 'mm#w#' + k, (v) => { const w = v.split(',').map(x => x.trim()).filter(Boolean), keep = rules.filter(r => !new RegExp('^' + k + '\\s*->').test(r)); return Builder.edit([{ op: 'remove', path: 'generalRules/rulesStrings' }, ...[...keep, ...w.map(x => `${k}->${x}`)].map(x => ({ op: 'addItem', path: 'generalRules/rulesStrings', value: x }))]); }, '260px'));
    }
    const sty = (await MORE.els(['StyleCategoryDef'])), have = MORE.lis(e, 'thingStyleCategories').map(li => MORE.val(li, 'category'));
    const styles = [...sty.map(x => [x.n.defName, x.n.label]), ...['Animalist', 'Morbid', 'Rustic', 'Spikecore', 'Techist', 'Totemic'].map(x => [x, x])], box = el('div', 'bchips');
    MORE.small(card, 'Its things look like:', 'Sus cosas se ven como:', 'stsub');
    for (const [d, l] of styles) { const at = have.indexOf(d), c = el('span', 'bchip' + (at >= 0 ? ' on' : ''), l); c.dataset.key = 'mm#st#' + d; c.onclick = () => Builder.edit(at >= 0 ? [{ op: 'remove', path: `thingStyleCategories/li[${at}]` }] : [{ op: 'addItem', path: 'thingStyleCategories' }, { op: 'set', path: `thingStyleCategories/li[${have.length}]/category`, value: d }, { op: 'set', path: `thingStyleCategories/li[${have.length}]/priority`, value: '3' }]); box.appendChild(c); }
    card.appendChild(box);
  },
  /** Choose a precept: the project's in a list, the game's typed. */
  preceptInput(own, nameOf, key, ph, onCh) {
    const w = el('span'), mine = own.filter(x => MORE.val(x.e, 'preceptClass') !== 'Precept_Ritual');
    if (mine.length) w.appendChild(MORE.sel('', key, [['', ph], ...mine.map(x => [x.n.defName, nameOf(x.n.defName)])], (v) => v && onCh(v)));
    const d = StudioEventsUI.defInput('PreceptDef', '', (v) => v && onCh(v)); d.dataset.key = key + '#game'; d.querySelector('input').placeholder = BELIEF.tx('one of the game…', 'una del juego…'); w.appendChild(d); return w;
  },

  // ---------------------------------------------------------------------------------------------- styles
  async styleCard(card) {
    const me = Builder.node.defName, e = BodyNodes.defElement(), rows = MORE.lis(e, 'thingDefStyles'), sts = await MORE.els(['ThingStyleDef']);
    for (let i = 0; i < rows.length; i++) {
      const th = MORE.val(rows[i], 'thingDef'), sd = MORE.val(rows[i], 'styleDef'), r = el('div', 'gvrow'), pic = el('img'); r.dataset.key = 'st#r#' + th; pic.style.cssText = 'width:40px;height:40px;object-fit:contain;image-rendering:auto';
      const own = sts.find(x => x.n.defName === sd), tex = own && MORE.val(own.e, 'graphicData/texPath'); if (tex) FormView.picture(tex).then(src => { if (src) pic.src = src; });
      const info = await api.brain('previewInfo', { defName: th, type: 'ThingDef' }).catch(() => null);
      r.append(pic, el('b', '', info?.label || th), el('span', 'small', ' → '), own ? MORE.link(sd, BELIEF.tx('change its look', 'cambiar su aspecto')) : el('span', 'small', sd));
      if (info && info.styleable === false) {
        r.appendChild(el('span', 'small bad', BELIEF.tx('it cannot take styles', 'no puede tomar estilos')));
        if (info.project) r.appendChild(MORE.btn('🔧 ' + BELIEF.tx('let it', 'permitirlo'), 'st#fix#' + th, () => MORE.change(th, [{ op: 'addItem', path: 'comps', cls: 'CompProperties_Styleable' }])));
      }
      r.appendChild(MORE.btn('×', `st#x#${i}`, () => Builder.edit([{ op: 'remove', path: `thingDefStyles/li[${i}]` }]), 'mini fdel')); card.appendChild(r);
    }
    if (!rows.length) MORE.small(card, 'No thing has this style yet.', 'Ninguna cosa tiene aún este estilo.', 'small bad');
    const r = el('div'), add = StudioEventsUI.defInput('ThingDef', '', (v) => v && BELIEF.addStyle(me, v, rows.length)); add.dataset.key = 'st#add';
    r.append(el('span', 'small', '＋ ' + BELIEF.tx('a thing (of yours or of the game):', 'una cosa (tuya o del juego):') + ' '), add); card.appendChild(r);
    MORE.small(card, 'It starts with the picture the thing already has: open its look and draw over it, or choose another. A meme decides who has this style.', 'Empieza con la imagen que la cosa ya tiene: abre su aspecto y dibuja encima, o elige otra. Un meme decide quién tiene este estilo.');
  },
  async addStyle(me, th, n) {
    const i = await api.brain('previewInfo', { defName: th, type: 'ThingDef' }).catch(() => null); if (!i) { $('stLibrary').textContent = BELIEF.tx(`There is no thing called ${th}.`, `No hay ninguna cosa llamada ${th}.`); return; }
    const names = new Set(Overview.nodes.map(x => x.defName)), base = `${me}_${th.replace(/^[A-Za-z0-9]+_/, '')}`; let sd = base, q = 2; while (names.has(sd)) sd = base + q++;
    const g = [['texPath', i.texPath], ['graphicClass', i.graphicClass || 'Graphic_Single'], ['drawSize', i.drawSize], ['shaderType', i.shaderType && i.shaderType !== 'Cutout' ? i.shaderType : null], ['color', i.color]].filter(x => x[1]);
    await Safety.step(t('sf.change', { name: Builder.node.label }), async () => {
      await Builder.addDefs('Ideology', [`  <ThingStyleDef MayRequire="Ludeon.RimWorld.Ideology">\n    <defName>${sd}</defName>\n    <graphicData>\n${g.map(([k, v]) => `      <${k}>${BELIEF.E(v)}</${k}>`).join('\n')}\n    </graphicData>\n  </ThingStyleDef>`]);
      await Builder.edit([{ op: 'addItem', path: 'thingDefStyles' }, { op: 'set', path: `thingDefStyles/li[${n}]/thingDef`, value: th }, { op: 'set', path: `thingDefStyles/li[${n}]/styleDef`, value: sd }]);
      if (i.project && i.styleable === false) await MORE.change(th, [{ op: 'addItem', path: 'comps', cls: 'CompProperties_Styleable' }], true);
      await Builder.afterChange(me);
    });
  },

  // ---------------------------------------------------------------------------------------------- rituals
  PLACES: [['GatheringSpotOrAltar', ['a gathering spot or an altar', 'un punto de reunión o un altar']], ['GatheringSpot', ['a gathering spot', 'un punto de reunión']], ['RitualSpotOrAltar', ['a ritual spot or an altar', 'un punto ritual o un altar']], ['AnyRitualSpot', ['a ritual spot', 'un punto ritual']], ['RitualSpotOrCampfireParty', ['a campfire', 'una hoguera']], ['LightBall', ['a light ball', 'una bola de luz']]],
  DUTIES: [['Spectate', ['watch', 'miran']], ['SpectateCircle', ['stand around in a circle', 'se ponen en círculo']], ['Party', ['party: eat, talk, walk', 'fiesta: comen, hablan, pasean']], ['PartyDance', ['dance', 'bailan']], ['SpectateSocial', ['watch and chat', 'miran y charlan']]],
  QUALITY: [
    ['BuildingOfDefUsed', ['a lectern', 'un atril'], [['def', 'Lectern'], ['qualityOffset', '0.15'], ['maxHorDistFromTarget', '5']]],
    ['RitualSeatPresent', ['seats of the religion', 'asientos de la religión'], [['qualityOffset', '0.15']]],
    ['RolePresentNotSubstituted', ['the leader in person', 'quien lidera, en persona'], [['roleId', 'leader'], ['label', '*'], ['qualityOffset', '0.25']]],
    ['ParticipantCount', ['many people', 'mucha gente'], [['label', '*'], ['curve/points/li[0]', '(1, 0)'], ['curve/points/li[1]', '(5, 0.15)'], ['curve/points/li[2]', '(10, 0.25)']]],
    ['RitualTargetDefs', ['an altar', 'un altar'], [['allowAltars', 'true'], ['label', '*'], ['qualityOffset', '0.2'], ['expectedThingLabelTip', '*']]],
  ],
  SPEAK: ['<roleId>leader</roleId>', '<dutyDef>SpeakOnCellFacingSpectators</dutyDef>', '<speakerInteraction>Speech_DateRitual</speakerInteraction>'],
  speaks: (st) => MORE.lis(st, 'roleBehaviors').length > 0,
  /** Change the steps: the whole list is written again (their order and share of the time change together). */
  stageOps(list) {
    const ops = [{ op: 'remove', path: 'stages' }];
    list.forEach((s, i) => {
      const p = `stages/li[${i}]`;
      ops.push({ op: 'addItem', path: 'stages' }, { op: 'set', path: p + '/defaultDuty', value: s.duty }, { op: 'set', path: p + '/essential', value: i === 0 ? 'true' : 'false' }, { op: 'addItem', path: p + '/endTriggers', cls: 'StageEndTrigger_DurationPercentage' }, { op: 'set', path: p + '/endTriggers/li[0]/percentage', value: String(s.part) });
      if (s.speech) {
        ops.push({ op: 'addItem', path: p + '/roleBehaviors' });
        for (const x of BELIEF.SPEAK) { const m = /<(\w+)>(.*?)</.exec(x); ops.push({ op: 'set', path: `${p}/roleBehaviors/li[0]/${m[1]}`, value: m[2] }); }
        ops.push({ op: 'addItem', path: p + '/roleBehaviors/li[0]/customPositions', cls: 'RitualPosition_Lectern' }, { op: 'set', path: p + '/roleBehaviors/li[0]/customPositions/li[0]/maxDistanceToFocus', value: '5' }, { op: 'addItem', path: p + '/roleBehaviors/li[0]/customPositions', cls: 'RitualPosition_BesideThing' });
      }
    });
    return ops;
  },
  async ritualCard(card) {
    const e = BodyNodes.defElement(), bn = MORE.val(e, 'ritualBehavior'), on = MORE.val(e, 'ritualOutcomeEffect'), b = await MORE.el('RitualBehaviorDef', bn), o = await MORE.el('RitualOutcomeEffectDef', on);
    const trg = MORE.lis(e, 'ritualObligationTriggers'), kind = MORE.val(e, 'alwaysStartAnytime') === 'true' ? 'any' : /MemberDied/.test(trg[0]?.getAttribute('Class') || '') ? 'died' : 'year';
    MORE.row(card, BELIEF.tx('When', 'Cuándo'), MORE.sel(kind, 'ri#when', [['year', BELIEF.tx('once a year, on its day', 'una vez al año, en su día')], ['any', BELIEF.tx('whenever you want', 'cuando quieras')], ['died', BELIEF.tx('when somebody of the religion dies', 'cuando muere alguien de la religión')]], (v) => Builder.edit([
      { op: 'remove', path: 'ritualObligationTriggers' }, v === 'any' ? { op: 'set', path: 'alwaysStartAnytime', value: 'true' } : { op: 'remove', path: 'alwaysStartAnytime' }, { op: 'set', path: 'canStartAnytime', value: v === 'died' ? 'false' : 'true' },
      ...(v === 'any' ? [] : [{ op: 'addItem', path: 'ritualObligationTriggers', cls: v === 'died' ? 'RitualObligationTrigger_MemberDiedProperties' : 'RitualObligationTrigger_DateProperties' }, { op: 'set', path: 'ritualObligationTriggers/li[0]/mustBePlayerIdeo', value: 'true' }])])));
    const nm = MORE.val(e, 'nameMaker');
    MORE.row(card, BELIEF.tx('Its name', 'Su nombre'), MORE.sel(nm, 'ri#name', [['', BELIEF.tx('the one you wrote', 'el que has escrito')], ['NamerRitualFestival', BELIEF.tx('each religion invents one (Feast of the Roots…)', 'cada religión inventa uno (Fiesta de las Raíces…)')]], (v) => Builder.edit([v ? { op: 'set', path: 'nameMaker', value: v } : { op: 'remove', path: 'nameMaker' }])));
    MORE.row(card, BELIEF.tx('Where', 'Dónde'), MORE.sel(MORE.val(e, 'ritualObligationTargetFilter'), 'ri#where', BELIEF.PLACES.map(([k, l]) => [k, Builder.tx(l)]), (v) => Builder.edit([{ op: 'set', path: 'ritualObligationTargetFilter', value: v }])));
    if (!b) MORE.small(card, `Its steps are the game's (${bn}).`, `Sus pasos son los del juego (${bn}).`);
    else {
      const st = MORE.lis(b, 'stages').map(s => ({ duty: MORE.val(s, 'defaultDuty'), part: +(MORE.lis(s, 'endTriggers').map(x => MORE.val(x, 'percentage')).find(Boolean) || 0.5), speech: BELIEF.speaks(s), odd: !MORE.lis(s, 'endTriggers').some(x => MORE.val(x, 'percentage')) })), odd = st.some(s => s.odd), save = (l) => MORE.change(bn, BELIEF.stageOps(l));
      MORE.row(card, BELIEF.tx('How long', 'Cuánto dura'), MORE.num(+(+MORE.val(b, 'durationTicks').split('~')[0] / 2500).toFixed(2), 'ri#hours', (v) => MORE.change(bn, [{ op: 'set', path: 'durationTicks', value: String(Math.round(Math.max(0.2, +v || 2) * 2500)) }])), el('span', 'small', BELIEF.tx('hours of the game', 'horas del juego')));
      MORE.small(card, 'The steps, one after another:', 'Los pasos, uno tras otro:', 'stsub');
      if (odd) MORE.small(card, 'This ritual has steps the card cannot show: change them in the XML.', 'Este ritual tiene pasos que la tarjeta no sabe enseñar: cámbialos en el XML.');
      else st.forEach((s, i) => {
        const r = el('div', 'gvrow'), up = (x) => save(st.map((y, k) => k === i ? { ...y, ...x } : y)), l = el('label', 'small'), ck = el('input'); r.dataset.key = 'ri#step';
        ck.type = 'checkbox'; ck.checked = s.speech; ck.dataset.key = `ri#s#${i}#talk`; ck.onchange = () => up({ speech: ck.checked }); l.append(ck, ' ' + BELIEF.tx('the leader speaks', 'habla quien lidera'));
        r.append(el('b', '', `${i + 1}. `), el('span', 'small', BELIEF.tx('the people ', 'la gente ')), MORE.sel(s.duty, `ri#s#${i}#duty`, BELIEF.DUTIES.map(([k, q]) => [k, Builder.tx(q)]), (v) => up({ duty: v })), MORE.num(Math.round(s.part * 100), `ri#s#${i}#part`, (v) => up({ part: Math.min(1, Math.max(0.05, +v / 100 || 0.5)) }), '52px'), el('span', 'small', BELIEF.tx('% of the time', '% del tiempo')), l);
        if (st.length > 1) r.appendChild(MORE.btn('×', `ri#s#${i}#x`, () => save(st.filter((_, k) => k !== i)), 'mini fdel')); card.appendChild(r);
      });
      if (!odd) { const sum = Math.round(st.reduce((a, s) => a + s.part, 0) * 100); if (sum !== 100) MORE.small(card, `The steps add up to ${sum}% of the time: the best is 100.`, `Los pasos suman el ${sum}% del tiempo: lo mejor es 100.`, 'small bad'); card.appendChild(MORE.btn('＋ ' + BELIEF.tx('Step', 'Paso'), 'ri#s#add', () => { const k = st.length; return save([...st.map(s => ({ ...s, part: +(s.part * k / (k + 1)).toFixed(2) })), { duty: 'PartyDance', part: +(1 / (k + 1)).toFixed(2), speech: false }]); })); }
    }
    if (!o) { MORE.small(card, `Its endings are the game's (${on}).`, `Sus finales son los del juego (${on}).`); return; }
    MORE.small(card, 'It goes better with:', 'Sale mejor con:', 'stsub');
    const comps = MORE.lis(o, 'comps'), box = el('div', 'bchips');
    for (const [k, l, f] of BELIEF.QUALITY) {
      const at = comps.findIndex(li => (li.getAttribute('Class') || '').endsWith('RitualOutcomeComp_' + k)), c = el('span', 'bchip' + (at >= 0 ? ' on' : ''), Builder.tx(l)); c.dataset.key = 'ri#q#' + k;
      c.onclick = () => MORE.change(on, at >= 0 ? [{ op: 'remove', path: `comps/li[${at}]` }] : [{ op: 'addItem', path: 'comps', cls: 'RitualOutcomeComp_' + k }, ...f.map(([p, v]) => ({ op: 'set', path: `comps/li[${comps.length}]/${p}`, value: v === '*' ? Builder.tx(l) : v }))]); box.appendChild(c);
    }
    card.appendChild(box); await BELIEF.endings(card, on, o);
  },
  async endings(card, on, o) {
    const ths = await MORE.els(['ThoughtDef']), l = MORE.lis(o, 'outcomeChances'), total = l.reduce((a, x) => a + (+MORE.val(x, 'chance') || 0), 0);
    MORE.small(card, 'How it can end (a ritual done well moves the luck to the good ones):', 'Cómo puede acabar (un ritual bien hecho mueve la suerte hacia los buenos):', 'stsub');
    l.forEach((x, i) => {
      const r = el('div', 'gvrow'), p = `outcomeChances/li[${i}]`, pos = +MORE.val(x, 'positivityIndex'), th = ths.find(q => q.n.defName === MORE.val(x, 'memory')); r.dataset.key = 'ri#end';
      r.append(el('span', '', pos > 1 ? '🌟' : pos > 0 ? '🙂' : pos < -1 ? '😖' : '😕'), MORE.text(MORE.val(x, 'label'), `ri#e#${i}#label`, (v) => v && MORE.change(on, [{ op: 'set', path: p + '/label', value: v }]), '120px'), MORE.num(Math.round(+MORE.val(x, 'chance') * 100), `ri#e#${i}#chance`, (v) => MORE.change(on, [{ op: 'set', path: p + '/chance', value: String(Math.max(0, +v || 0) / 100) }]), '52px'), el('span', 'small', '%'));
      if (th) r.append(MORE.num(MORE.val(MORE.lis(th.e, 'stages')[0], 'baseMoodEffect'), `ri#e#${i}#mood`, (v) => MORE.change(th.n.defName, [{ op: 'set', path: 'stages/li[0]/baseMoodEffect', value: String(+v || 0) }]), '52px'), el('span', 'small', BELIEF.tx('mood', 'de ánimo')));
      r.append(MORE.text(MORE.val(x, 'description'), `ri#e#${i}#text`, (v) => MORE.change(on, [{ op: 'set', path: p + '/description', value: v }]), '46%')); card.appendChild(r);
    });
    if (Math.abs(total - 1) > 0.011) MORE.small(card, `The chances add up to ${Math.round(total * 100)}%: the game wants 100.`, `Las probabilidades suman ${Math.round(total * 100)}%: el juego quiere 100.`, 'small bad');
    if (Builder.node.defName !== on) card.appendChild(MORE.btn('⚡ ' + BELIEF.tx('More things when it ends (rules)', 'Más cosas al acabar (reglas)'), 'ri#rules', () => Builder.select(on)));
  },
  partOf: (field) => async (card) => { const me = Builder.node.defName, l = (await MORE.els(['RitualPatternDef'])).filter(x => MORE.val(x.e, field) === me); for (const x of l) { const r = el('div'); r.append(el('span', 'small', BELIEF.tx('A part of the ritual ', 'Una parte del ritual ')), MORE.link(x.n.defName, x.n.label)); card.appendChild(r); } if (!l.length) MORE.small(card, 'No ritual of this project uses it.', 'Ningún ritual de este proyecto lo usa.'); },
};

{
  const L = MORE.later;
  Object.assign(window.BUILD_SPECIALS, {
    issueCard: { has: () => true, render: L((c) => BELIEF.issueCard(c)) }, preceptCard: { has: () => true, render: L((c) => BELIEF.preceptCard(c)) }, memeCard: { has: () => true, render: L((c) => BELIEF.memeCard(c)) }, styleCard: { has: () => true, render: L((c) => BELIEF.styleCard(c)) },
    ritualCard: { has: () => true, render: L((c) => BELIEF.ritualCard(c)) }, ritualStepsOf: { has: () => true, render: L(BELIEF.partOf('ritualBehavior')) },
    ritualEnds: { has: () => true, render: L(async (c) => { await BELIEF.partOf('ritualOutcomeEffect')(c); await BELIEF.endings(c, Builder.node.defName, BodyNodes.defElement()); }) },
  });
  const C = (id, kind, en, es) => ({ id, g: 'basic', special: id, core: [kind], t: [en, es], kinds: [kind] });
  window.BUILD_CAPS.push(C('issueCard', 'issue', '⚖ What people can think about it', '⚖ Lo que se puede pensar de esto'), C('preceptCard', 'precept', '⚖ What this stance does', '⚖ Lo que hace esta postura'), C('memeCard', 'meme', '☯ The meme', '☯ El meme'), C('styleCard', 'style', '🎨 Things with this style', '🎨 Cosas con este estilo'),
    C('ritualCard', 'ritual', '🕯 The ritual', '🕯 El ritual'), C('ritualStepsOf', 'ritualSteps', '🕯 The steps', '🕯 Los pasos'), C('ritualEnds', 'ritualOutcome', '🕯 The endings', '🕯 Los finales'),
    { id: 'preceptMore', g: 'basic', core: ['precept'], t: ['Who takes it', 'Quién la toma'], kinds: ['precept'], f: ['impact', 'associatedMemes', 'conflictingMemes', 'exclusionTags', 'defaultSelectionWeight', 'enabledForNPCFactions'] },
    { id: 'memeMore', g: 'basic', core: ['meme'], t: ['Who likes it, what it brings', 'A quién le gusta, qué trae'], kinds: ['meme'], f: ['agreeableTraits', 'disagreeableTraits', 'exclusionTags', 'startingResearchProjects', 'addDesignators', 'groupDef'] },
    { id: 'styleMore', g: 'basic', core: ['style'], t: ['More of the style', 'Más del estilo'], kinds: ['style'], f: ['soundOngoingRitual', 'ritualVisualEffectDef', 'addDesignators', 'addDesignatorGroups'] },
    { id: 'thingStyleLook', g: 'basic', core: ['thingStyle'], t: ['The look', 'El aspecto'], kinds: ['thingStyle'], f: ['graphicData/texPath', 'graphicData/drawSize', 'color', 'overrideLabel', 'uiIconPath', 'wornGraphicPath'] });

  const O = ' MayRequire="Ludeon.RimWorld.Ideology"';
  const end = (label, chance, k, text, pos) => `      <li>\n        <label>${label}</label>\n        <chance>${chance}</chance>\n        <memory>{P}_{N}_${k}</memory>\n        <description>${text}</description>\n        <positivityIndex>${pos}</positivityIndex>\n      </li>`;
  const th = (k, label, text, mood) => `  <ThoughtDef${O}>\n    <defName>{P}_{N}_${k}</defName>\n    <thoughtClass>Thought_AttendedRitual</thoughtClass>\n    <durationDays>6</durationDays>\n    <stackLimit>3</stackLimit>\n    <stages>\n      <li>\n        <label>${label}</label>\n        <description>${text}</description>\n        <baseMoodEffect>${mood}</baseMoodEffect>\n      </li>\n    </stages>\n  </ThoughtDef>`;
  window.BUILD_TEMPLATES.push(
    { id: 'belief', cat: 'people', icon: '⚖', t: ['A belief: a question and its stances (Ideology)', 'Una creencia: un tema y sus posturas (Ideology)'], d: ['Something people can love, dislike or forbid: cutting trees, eating meat, taking drugs… You choose the deed, and what they feel.', 'Algo que la gente puede amar, ver mal o prohibir: talar árboles, comer carne, tomar drogas… Tú eliges el hecho y lo que sienten.'],
      label: ['touching the trees', 'tocar los árboles'], file: 'Ideology', xml: [`  <IssueDef${O}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <iconPath>UI/Issues/Trees</iconPath>
  </IssueDef>`], after: async (main, P, N, x) => { await Builder.addDefs('Ideology', ['Approved', 'Disapproved', 'Forbidden'].flatMap((s, i) => BELIEF.stanceXml(main, s, x, 'CutTree', i))); } },
    { id: 'meme', cat: 'people', icon: '☯', t: ['A meme from scratch (Ideology)', 'Un meme desde cero (Ideology)'], d: ['A big idea people choose when they make their ideoligion: which beliefs it asks for, how its things look, and words for its names.', 'Una gran idea que se elige al crear la ideología: qué creencias pide, cómo se ven sus cosas y palabras para sus nombres.'],
      label: ['amber path', 'senda ámbar'], file: 'Ideology', xml: [`  <MemeDef${O}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <iconPath>UI/Memes/TreeConnection</iconPath>
    <groupDef>Misc</groupDef>
    <impact>1</impact>
    <generalRules>
      <rulesStrings>
        <li>memeAdjective->amber</li>
        <li>memeAdjective->golden</li>
        <li>memeConcept->amber</li>
        <li>memeConcept->memory</li>
        <li>memeCreed->circle</li>
        <li>memeHyphenPrefix->amber</li>
        <li>memeLeaderNoun->keeper</li>
        <li>memeLeaderAdjective->golden</li>
        <li>memeMoralist->guide</li>
      </rulesStrings>
    </generalRules>
    <symbolPacks>
      <li>
        <ideoName>Amberism</ideoName>
        <theme>amber</theme>
        <adjective>amberist</adjective>
        <member>amberist</member>
      </li>
    </symbolPacks>
  </MemeDef>`] },
    { id: 'style', cat: 'people', icon: '🎨', t: ['Style of an ideoligion (Ideology)', 'Estilo de una ideología (Ideology)'], d: ['Other looks for things (yours or the game\'s) in the colonies of the people who believe in it.', 'Otros aspectos para cosas (tuyas o del juego) en las colonias de quienes creen en ella.'],
      label: ['amber style', 'estilo ámbar'], file: 'Ideology', xml: [`  <StyleCategoryDef${O}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <iconPath>UI/StyleCategories/Rustic</iconPath>
  </StyleCategoryDef>`] },
    { id: 'ritual', cat: 'people', icon: '🕯', t: ['A ritual from scratch (Ideology)', 'Un ritual desde cero (Ideology)'], d: ['A feast or ceremony: when, where, what people do in each step, what makes it better and how it can end.', 'Una fiesta o ceremonia: cuándo, dónde, qué hace la gente en cada paso, qué la mejora y cómo puede acabar.'],
      label: ['night of amber', 'noche de ámbar'], file: 'Ideology', xml: [`  <RitualPatternDef${O}>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <ritualExpectedDesc>Every year on {DATE}, {MEMBERS} can have a special celebration.</ritualExpectedDesc>
    <iconPathOverride>UI/Icons/Rituals/RitualFestival</iconPathOverride>
    <canStartAnytime>true</canStartAnytime>
    <ritualObligationTriggers>
      <li Class="RitualObligationTrigger_DateProperties">
        <mustBePlayerIdeo>true</mustBePlayerIdeo>
      </li>
    </ritualObligationTriggers>
    <ritualObligationTargetFilter>GatheringSpotOrAltar</ritualObligationTargetFilter>
    <ritualBehavior>{P}_{N}_Steps</ritualBehavior>
    <ritualOutcomeEffect>{P}_{N}_End</ritualOutcomeEffect>
    <tags>
      <li>{P}_{N}</li>
    </tags>
  </RitualPatternDef>`, `  <PreceptDef ParentName="FestivalBase"${O}>
    <defName>{P}_{N}_Precept</defName>
    <label>{L}</label>
    <description>{D}</description>
    <ritualPatternBase>{P}_{N}</ritualPatternBase>
  </PreceptDef>`, `  <RitualBehaviorDef${O}>
    <defName>{P}_{N}_Steps</defName>
    <durationTicks>6250</durationTicks>
    <roles>
      <li Class="RitualRoleTag">
        <label>speaker</label>
        <tag>Leader</tag>
        <id>leader</id>
        <precept>IdeoRole_Leader</precept>
        <required>True</required>
        <substitutable>True</substitutable>
        <maxCount>1</maxCount>
        <countsAsParticipant>False</countsAsParticipant>
        <allowChild>false</allowChild>
        <mustBeAbleToReachTarget>True</mustBeAbleToReachTarget>
      </li>
    </roles>
    <spectatorsLabel>Participants</spectatorsLabel>
    <spectatorGerund>participate</spectatorGerund>
    <stages>
      <li>
        <defaultDuty>Spectate</defaultDuty>
        <essential>true</essential>
        <endTriggers>
          <li Class="StageEndTrigger_DurationPercentage">
            <percentage>0.3</percentage>
          </li>
        </endTriggers>
        <roleBehaviors>
          <li>
            <roleId>leader</roleId>
            <dutyDef>SpeakOnCellFacingSpectators</dutyDef>
            <speakerInteraction>Speech_DateRitual</speakerInteraction>
            <customPositions>
              <li Class="RitualPosition_Lectern">
                <maxDistanceToFocus>5</maxDistanceToFocus>
              </li>
              <li Class="RitualPosition_BesideThing" />
            </customPositions>
          </li>
        </roleBehaviors>
      </li>
      <li>
        <defaultDuty>PartyDance</defaultDuty>
        <essential>false</essential>
        <endTriggers>
          <li Class="StageEndTrigger_DurationPercentage">
            <percentage>0.7</percentage>
          </li>
        </endTriggers>
      </li>
    </stages>
  </RitualBehaviorDef>`, `  <RitualOutcomeEffectDef${O}>
    <defName>{P}_{N}_End</defName>
    <label>{L}</label>
    <description>Depending on ritual quality, participants will get between {MINMOOD} and {MAXMOOD} mood for {MOODDAYS} days.</description>
    <workerClass>RitualOutcomeEffectWorker_FromQuality</workerClass>
    <comps>
      <li Class="RitualOutcomeComp_RolePresentNotSubstituted">
        <roleId>leader</roleId>
        <label>leader present</label>
        <qualityOffset>0.25</qualityOffset>
      </li>
      <li Class="RitualOutcomeComp_ParticipantCount">
        <label>participant count</label>
        <curve>
          <points>
            <li>(1, 0)</li>
            <li>(5, 0.25)</li>
            <li>(10, 0.45)</li>
          </points>
        </curve>
      </li>
    </comps>
    <outcomeChances>
${end('terrible', 0.05, 'Terrible', 'The {0} was terrible. Everybody wanted to go home.', -2)}
${end('boring', 0.15, 'Boring', 'The {0} was boring. People looked at the floor.', -1)}
${end('beautiful', 0.6, 'Good', 'The {0} was beautiful. Everybody went to sleep in peace.', 1)}
${end('unforgettable', 0.2, 'Best', 'The {0} was unforgettable! People will talk about it for years.', 2)}
    </outcomeChances>
  </RitualOutcomeEffectDef>`, th('Terrible', 'terrible {L}', 'That was horrible. I still think about it.', -4), th('Boring', 'boring {L}', 'I wish I had stayed at home.', -1), th('Good', 'beautiful {L}', 'We were all together, and it was good.', 5), th('Best', 'unforgettable {L}', 'I will never forget that night.', 9)] },
  );
  Object.assign(window.FIELD_TEXT, {
    associatedMemes: ['Goes with these memes', 'an ideoligion with one of them takes it more easily', 'Va con estos memes', 'una ideología con uno de ellos lo toma más fácilmente'],
    conflictingMemes: ['Not with these memes', '', 'No con estos memes', ''],
    defaultSelectionWeight: ['Taken when nothing else is chosen', '0 = never by itself; 1 = the normal stance of this question', 'Se toma si no se elige otra', '0 = nunca sola; 1 = la postura normal de este tema'],
    enabledForNPCFactions: ['Other factions feel it too', 'true / false', 'También lo sienten otras facciones', 'true / false'],
    agreeableTraits: ['People with these traits like it', '', 'Gusta a gente con estos rasgos', ''], disagreeableTraits: ['People with these traits dislike it', '', 'Disgusta a gente con estos rasgos', ''],
    iconPathOverride: ['Picture', 'white on transparent, 64x64 or bigger', 'Imagen', 'blanca sobre transparente, 64x64 o más'],
    overrideLabel: ['Its name with this style', 'empty = its normal name', 'Su nombre con este estilo', 'vacío = su nombre normal'],
  });
  Object.assign(SIMPLE.MAP, { issue: { cards: ['issueCard'] }, precept: { cards: ['preceptCard', 'studioEvents'] }, meme: { cards: ['memeCard'] }, style: { cards: ['styleCard'] }, ritual: { cards: ['ritualCard'] }, ritualSteps: { cards: ['ritualStepsOf'] }, ritualOutcome: { cards: ['ritualEnds', 'studioEvents'] }, thingStyle: { cards: ['thingStyleLook'], f: { thingStyleLook: ['graphicData/texPath', 'overrideLabel'] } } });
}
