// PIP'S LESSONS (plan 3, Q5): a box in the corner that leads through a first mod by theme. It says what to do and why, points at
// the button to press (the pointer follows whatever is open), looks whether it was really done, and goes on. "Do it for me" does
// the step. Pip also looks over the mod ("What does my mod need?") and offers a lesson the first time a kind of thing is opened.
// A lesson: { id, icon, t, d, minutes, steps }. A step: { t (what), why, tab, at: [selectors, deepest first], did: selector to click,
//   ok(c) -> done?, do(c) (does it), skip(c) -> leave it out, start(c), pick: [[id, text]] (a choice kept in c.pick), read: true }.
'use strict';

const PIP = {
  cur: null, i: 0, c: null, open: false, view: 'home', away: false, timer: null, seen: new Set(), busy: false,
  tx: (p) => Builder.tx(p), say: (en, es) => Builder.tx([en, es]),
  list: () => window.LESSONS || [],
  lesson: (id) => PIP.list().find(l => l.id === id),
  progress() { return S.settings?.lessons || {}; },
  async save(patch) { S.settings = Object.assign({}, S.settings, { lessons: Object.assign({}, PIP.progress(), patch) }); S.settings = await api.setSettings({ lessons: S.settings.lessons }); },

  // ------------------------------------------------------------------------------------------------ going through a lesson
  async start(id, from) {
    const l = PIP.lesson(id); if (!l) return;
    PIP.cur = l; PIP.view = 'step'; PIP.open = true;
    // what the checks can look at: c.fresh(fn) = things of the mod that were not there when the lesson began
    const c = PIP.c = { lesson: l, had: new Set(Overview.nodes.map(n => n.defName)), project0: S.project, picks: {}, marks: {}, clicked: new Set() };
    c.fresh = (fn) => Overview.nodes.filter(n => !c.had.has(n.defName) && (!fn || fn(n)));
    c.last = (fn) => c.fresh(fn).slice(-1)[0];
    c.sel = () => Overview.nodes.find(n => n.defName === Builder.sel);
    c.xml = () => Builder.node ? new XMLSerializer().serializeToString(BodyNodes.defElement()) : '';
    await PIP.go(from || 0);
    if (!PIP.timer) PIP.timer = setInterval(() => PIP.tick(), 300);
  },
  async go(i) {
    const st = PIP.cur.steps; PIP.i = i;
    while (PIP.i < st.length && st[PIP.i].skip && st[PIP.i].skip(PIP.c)) PIP.i++;
    PIP.c.ready = false; PIP.c.clicked.clear(); PIP.c.done = false; PIP.c.since = Date.now(); PIP.c.why = false;
    if (PIP.i >= st.length) return PIP.finish();
    const at = PIP.i;
    try { if (st[PIP.i].start) await st[PIP.i].start(PIP.c); } catch (e) { console.log('lesson start ' + e.message); }
    if (!PIP.cur || PIP.i !== at) return;
    PIP.c.ready = true;                                        // the checks begin when the step has looked at how things were
    await PIP.save({ [PIP.cur.id]: { at: PIP.i, done: PIP.progress()[PIP.cur.id]?.done } });
    PIP.draw();
  },
  step() { return PIP.cur?.steps[PIP.i]; },
  async finish() { await PIP.save({ [PIP.cur.id]: { at: 0, done: true } }); PIP.view = 'end'; PIP.draw(); },
  stop() { PIP.cur = null; PIP.view = 'home'; clearInterval(PIP.timer); PIP.timer = null; PIP.point(null); PIP.draw(); },
  async tick() {
    if (!PIP.cur || PIP.view !== 'step' || PIP.busy || !PIP.c.ready) return;
    const st = PIP.step(); if (!st) return;
    PIP.busy = true;
    try {
      PIP.point(PIP.open ? PIP.target(st) : null);
      let ok = false;
      try { ok = st.read || st.pick ? false : st.did ? PIP.c.clicked.has(st.did) && (!st.ok || !!(await st.ok(PIP.c))) : !!(await st.ok(PIP.c)); } catch (e) { ok = false; }
      if (ok && !PIP.c.done) { PIP.c.done = true; PIP.draw(); const at = PIP.i; setTimeout(() => { if (PIP.cur && PIP.i === at && PIP.c.done) PIP.go(at + 1); }, PIP.fast ? 0 : 900); }
    } finally { PIP.busy = false; }
  },
  /** The deepest thing of the step that is on the screen: the menu item if the menu is open, else the button that opens it, else the tab. */
  target(st) {
    const see = (e) => e && e.offsetParent !== null && e.getClientRects().length ? e : null, inside = document.querySelector('.bmodal, .mkback');
    for (const s of [].concat(st.at || [], st.did || [])) { const e = typeof s === 'function' ? s(PIP.c) : [...document.querySelectorAll(s)].find(see); if (see(e) && (!inside || inside.contains(e) || e.closest('.bmodal, .bmenu, .mkback'))) return e; }
    if (st.tab && WS.current !== st.tab && !inside) return see(document.querySelector(`.wstab[data-ws="${st.tab}"]`));
    return null;
  },
  point(e) {
    let p = $('pipPoint'); if (!e) { if (p) p.style.display = 'none'; return; }
    if (!p) { p = el('div'); p.id = 'pipPoint'; p.appendChild(el('span', 'piparrow', '➤')); document.body.appendChild(p); }
    // out of sight inside a scrolling list: bring it in once
    let r = e.getBoundingClientRect(); if ((r.bottom < 0 || r.top > innerHeight - 30 || r.width === 0) && PIP.shown !== e) { PIP.shown = e; e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
    p.style.display = 'block'; p.style.left = r.left - 4 + 'px'; p.style.top = r.top - 4 + 'px'; p.style.width = r.width + 8 + 'px'; p.style.height = r.height + 8 + 'px';
    p.classList.toggle('flip', r.left < 40);
    // never on top of what it points at
    const b = $('pipBox'); if (b && !b.classList.contains('hidden')) { const q = b.getBoundingClientRect(), hit = !(r.right < q.left - 6 || r.left > q.right + 6 || r.bottom < q.top - 6 || r.top > q.bottom + 6); if (hit && Date.now() - (PIP.moved || 0) > 1200) { PIP.moved = Date.now(); PIP.away = !PIP.away; b.classList.toggle('right', PIP.away); } }
  },
  async doIt() {
    const st = PIP.step(); if (!st) return;
    if (st.do) await st.do(PIP.c); else { const e = PIP.target(st); if (e) e.click(); }
    if (st.did) PIP.c.clicked.add(st.did);
  },

  // ------------------------------------------------------------------------------------------------ what does my mod need?
  // About.xml has a description somebody wrote (not the one a new project starts with)
  described(about) { const d = (about.match(/<description>([\s\S]*?)<\/description>/) || ['', ''])[1].trim(); return d.length >= 40 && !/^(A RimWorld mod made with|Un mod de RimWorld hecho con) (?:RW-mod studio|RimWorld Mod Studio)\.?$/.test(d); },
  async needs() {
    const out = [], add = (en, es, at, lesson, go) => out.push({ t: [en, es], at, lesson, go });
    if (!S.project) return out;
    const r = await api.brain('checkProject'); let first = null; for (const f of r?.files || []) for (const d of f.diags) if (d.sev === 'error' && !first) first = { f: f.path, l: d.line };
    if (r?.errors) add(`${r.errors} error${r.errors > 1 ? 's' : ''}: the game will complain`, `${r.errors} error${r.errors > 1 ? 'es' : ''}: el juego se quejará`, null, 'errors', async () => { WS.show('script'); if (first) await openFile(first.f, { line: first.l }); });
    const see = (n) => () => { WS.show('overview'); return Builder.select(n.defName); }, name = (n) => n.label || n.defName;
    const nopic = Overview.nodes.filter(n => document.querySelector(`.ovcard[data-def="${CSS.escape(n.defName)}"]`)?.dataset.nopic); if (nopic.length) add(`${name(nopic[0])}${nopic.length > 1 ? ' and ' + (nopic.length - 1) + ' more' : ''}: no picture`, `${name(nopic[0])}${nopic.length > 1 ? ' y ' + (nopic.length - 1) + ' más' : ''}: sin imagen`, null, 'picture', see(nopic[0]));
    const seen = /^(ThingDef|HediffDef|PawnKindDef|FactionDef|ResearchProjectDef|AbilityDef|GeneDef|XenotypeDef|TraitDef)$/, bare = [], blunt = [];
    for (const n of Overview.nodes.filter(x => seen.test(x.kind) && !x.isAbstract && Overview.group(x) !== 'Projectiles')) { const sp = await Builder.span(n); if (!sp) continue; const x = sp.text.slice(sp.start, sp.end); if (!/<description>\s*[^<\s]/.test(x) && n.kind !== 'PawnKindDef' && n.kind !== 'TraitDef' && n.kind !== 'HediffDef') bare.push(n); if (Overview.group(n) === 'Weapons' && !/<recipeMaker|<costList|<costStuffCount/.test(x)) blunt.push(n); }
    if (bare.length) add(`${name(bare[0])}${bare.length > 1 ? ' and ' + (bare.length - 1) + ' more' : ''}: no description`, `${name(bare[0])}${bare.length > 1 ? ' y ' + (bare.length - 1) + ' más' : ''}: sin descripción`, null, null, see(bare[0]));
    if (blunt.length) add(`${name(blunt[0])}: nobody can make it (it has no recipe)`, `${name(blunt[0])}: nadie puede fabricarla (no tiene receta)`, null, null, see(blunt[0]));
    const orphan = Overview.nodes.filter(n => n.kind === 'ResearchProjectDef' && !Overview.nodes.some(x => x !== n && x.refs.includes(n.defName))); if (orphan.length) add(`Research "${name(orphan[0])}" unlocks nothing`, `La investigación "${name(orphan[0])}" no desbloquea nada`, null, null, see(orphan[0]));
    const about = await api.read(S.project + '\\About\\About.xml').catch(() => ''); if (!PIP.described(about)) add('The mod has no real description (About.xml)', 'El mod no tiene una descripción de verdad (About.xml)', null, 'share', async () => { WS.show('script'); await openFile(S.project + '\\About\\About.xml', { line: 1 }); });
    if (!(await api.exists(S.project + '\\About\\Preview.png'))) add('No cover picture for the Workshop (About\\Preview.png)', 'Sin imagen de portada para la Workshop (About\\Preview.png)', null, 'share', () => PIP.start('share'));
    if (Overview.nodes.some(n => n.label) && !(await api.list(S.project + '\\Languages', '.xml').catch(() => [])).some(f => /Spanish/i.test(f))) add('It is only in one language', 'Está en un solo idioma', null, 'share', () => WS.show('translate'));
    return out;
  },

  // ------------------------------------------------------------------------------------------------ the first time with a kind of thing
  FOR: { rangedWeapon: 'guns', projectile: 'guns', meleeWeapon: 'sword', apparel: 'clothes', animal: 'animal', building: 'building', plant: 'food', food: 'food', race: 'race', xenotype: 'race', gene: 'race', faction: 'people', pawnKind: 'people', trait: 'people', backstory: 'people' },
  met(kind) {
    const id = PIP.FOR[kind], p = PIP.progress(); if (PIP.cur || !id || p[id] || p['*no#' + id] || !PIP.lesson(id)) { if (PIP.offer) { PIP.offer = null; PIP.face(); } return; }
    if (PIP.offer !== id) { PIP.offer = id; PIP.face(); }
  },

  // ------------------------------------------------------------------------------------------------ drawing
  face() { const b = $('pipFace'); if (!b) return; b.classList.toggle('offer', !!PIP.offer && !PIP.open); b.title = PIP.offer ? PIP.say('Pip has a lesson about this', 'Pip tiene una lección sobre esto') : PIP.say('Pip: lessons and help', 'Pip: lecciones y ayuda'); b.querySelector('b').textContent = PIP.offer && !PIP.open ? '◕o◕ Pip!' : '◕‿◕ Pip'; },
  toggle(v) { PIP.open = v ?? !PIP.open; if (!PIP.open) PIP.point(null); PIP.draw(); },
  rich: (s) => Guides.rich(s),
  draw() {
    let b = $('pipBox'); if (!b) { b = el('div'); b.id = 'pipBox'; document.body.appendChild(b); }
    b.classList.toggle('hidden', !PIP.open); b.classList.toggle('right', PIP.away); b.innerHTML = ''; PIP.face(); if (!PIP.open) return;
    const btn = (into, text, key, fn, cls, tip) => { const x = el('button', cls || '', text); x.dataset.key = 'pip#' + key; x.onclick = fn; if (tip) x.title = tip; into.appendChild(x); return x; };
    const head = el('div', 'pipboxhead'), face = PIP.view === 'end' || PIP.c?.done ? '◕▿◕' : '◕‿◕'; head.append(el('span', 'pipface', face), el('b', '', ' ' + (PIP.cur ? PIP.tx(PIP.cur.t) : 'Pip')), el('span', 'spacer'));
    if (PIP.cur) btn(head, '☰', 'menu', () => { PIP.view = PIP.view === 'home' ? 'step' : 'home'; if (PIP.view === 'home') PIP.point(null); PIP.draw(); }, 'mini', PIP.say('all the lessons', 'todas las lecciones'));
    btn(head, '⇄', 'side', () => { PIP.away = !PIP.away; PIP.moved = Date.now() + 1e7; PIP.draw(); }, 'mini', PIP.say('the other corner', 'la otra esquina')); btn(head, '–', 'min', () => PIP.toggle(false), 'mini', PIP.say('make it small (the lesson waits)', 'hacerla pequeña (la lección espera)')); b.appendChild(head);
    PIP[PIP.view === 'step' && PIP.cur ? 'drawStep' : PIP.view === 'end' ? 'drawEnd' : PIP.view === 'needs' ? 'drawNeeds' : 'drawHome'](b, btn);
  },
  drawStep(b, btn) {
    const st = PIP.step(), n = PIP.cur.steps.length; if (!st) return;
    const bar = el('div', 'pipbar'), fill = el('div'); fill.style.width = Math.round((PIP.i + (PIP.c.done ? 1 : 0)) / n * 100) + '%'; bar.appendChild(fill); b.append(bar, el('div', 'small dim', PIP.say(`Step ${PIP.i + 1} of ${n}`, `Paso ${PIP.i + 1} de ${n}`)));
    const say = el('div', 'pipsay' + (PIP.c.done ? ' ok' : '')), text = typeof st.t === 'function' ? st.t(PIP.c) : st.t; say.innerHTML = (PIP.c.done ? '✔ ' : '') + PIP.rich(PIP.tx(text)); b.appendChild(say);
    if (st.why) { if (PIP.c.why || st.read) { const w = el('div', 'pipwhy small'); w.innerHTML = PIP.rich(PIP.tx(st.why)); b.appendChild(w); } else btn(b, PIP.say('Why?', '¿Por qué?'), 'why', () => { PIP.c.why = true; PIP.draw(); }, 'mini'); }
    if (st.pick) { const g = el('div', 'pippick'); for (const [id, p] of st.pick) btn(g, PIP.tx(p), 'pick#' + id, async () => { PIP.c.picks[st.id] = id; await PIP.go(PIP.i + 1); }); b.appendChild(g); }
    const row = el('div', 'piprow');
    if (PIP.i > 0) btn(row, '◀', 'back', () => { let i = PIP.i - 1; const s = PIP.cur.steps; while (i > 0 && s[i].skip && s[i].skip(PIP.c)) i--; PIP.c.done = false; PIP.go(i); }, 'mini', PIP.say('the step before', 'el paso anterior'));
    if (st.read) btn(row, PIP.say('Go on', 'Seguir'), 'next', () => PIP.go(PIP.i + 1), 'primary');
    else if (!st.pick) { btn(row, PIP.say('Do it for me', 'Hazlo por mí'), 'do', () => PIP.doIt(), 'mini'); btn(row, PIP.say('Skip', 'Saltar'), 'skip', () => PIP.go(PIP.i + 1), 'mini'); }
    row.appendChild(el('span', 'spacer')); btn(row, PIP.say('End the lesson', 'Terminar la lección'), 'stop', () => PIP.stop(), 'mini dim'); b.appendChild(row);
  },
  drawEnd(b, btn) {
    const l = PIP.cur, say = el('div', 'pipsay ok'); say.innerHTML = PIP.rich(PIP.tx(l.end || ['You did it! Everything you made is a normal part of your mod: change it whenever you want.', '¡Lo hiciste! Todo lo que hiciste es una parte normal de tu mod: cámbialo cuando quieras.'])); b.appendChild(say);
    const next = (l.next || []).map(PIP.lesson).filter(Boolean); if (next.length) b.appendChild(el('div', 'small', PIP.say('What goes well after this:', 'Lo que viene bien después:')));
    for (const x of next) btn(b, `${x.icon} ${PIP.tx(x.t)}`, 'start#' + x.id, () => { PIP.stop(); PIP.start(x.id); }, 'pipitem');
    const row = el('div', 'piprow'); btn(row, PIP.say('What does my mod need?', '¿Qué le falta a mi mod?'), 'needs', () => { PIP.stop(); PIP.open = true; PIP.showNeeds(); }, 'primary'); btn(row, PIP.say('All the lessons', 'Todas las lecciones'), 'home', () => { PIP.stop(); PIP.toggle(true); }, 'mini'); b.appendChild(row);
  },
  drawHome(b, btn) {
    const p = PIP.progress();
    if (PIP.offer) { const o = PIP.lesson(PIP.offer), say = el('div', 'pipsay'); say.textContent = PIP.say(`First time with this? I can go through it with you: "${PIP.tx(o.t)}".`, `¿Primera vez con esto? Puedo hacerlo contigo: "${PIP.tx(o.t)}".`); b.appendChild(say); const r = el('div', 'piprow'); btn(r, PIP.say('Yes, show me', 'Sí, enséñame'), 'offer', () => { const id = PIP.offer; PIP.offer = null; PIP.start(id); }, 'primary'); btn(r, PIP.say('No, thanks', 'No, gracias'), 'offerNo', async () => { const id = PIP.offer; PIP.offer = null; await PIP.save({ ['*no#' + id]: 1 }); PIP.draw(); }, 'mini'); b.appendChild(r); }
    else b.appendChild(el('div', 'pipsay', PIP.say('Hi! What shall we make? I show you where to press and I check that it worked.', '¡Hola! ¿Qué hacemos? Te enseño dónde pulsar y compruebo que salió bien.')));
    btn(b, '✨ ' + PIP.say('Invent a mod with me: I roll, you choose', 'Inventa un mod conmigo: yo tiro, tú eliges'), 'invent', () => { PIP.toggle(false); INV.open(); }, 'primary');
    const g = el('div', 'piplist'); for (const l of PIP.list()) { const q = p[l.id] || {}, x = btn(g, '', 'start#' + l.id, () => PIP.start(l.id, q.at && !q.done && S.project ? q.at : 0), 'pipitem' + (q.done ? ' done' : '')); x.innerHTML = `<span>${l.icon}</span> <b>${esc(PIP.tx(l.t))}</b> <span class="small dim">${q.done ? '✔' : q.at ? PIP.say(`step ${q.at + 1}`, `paso ${q.at + 1}`) : `${l.minutes} min`}</span><div class="small dim">${esc(PIP.tx(l.d))}</div>`; } b.appendChild(g);
    const row = el('div', 'piprow'); btn(row, PIP.say('What does my mod need?', '¿Qué le falta a mi mod?'), 'needs', () => PIP.showNeeds()); btn(row, PIP.say('Guides', 'Guías'), 'guides', () => WS.show('guides'), 'mini'); b.appendChild(row);
    const q = el('input'); q.type = 'text'; q.placeholder = PIP.say('Ask Pip… (make a hat, traps, red errors)', 'Pregunta a Pip… (hacer un sombrero, trampas, errores rojos)'); q.dataset.key = 'pip#ask'; const found = el('div'); q.oninput = () => { found.innerHTML = ''; if (q.value.trim().length < 3) return; for (const x of Guides.find(q.value).slice(0, 5)) btn(found, `${x.icon || '📄'} ${Guides.tx(x.t)}`, 'guide#' + x.id, () => Guides.open(x.id), 'pipitem'); if (!found.children.length) found.appendChild(el('div', 'small dim', t('gd.none'))); }; b.append(q, found);
  },
  async showNeeds() { PIP.view = 'needs'; PIP.found = null; PIP.draw(); PIP.found = await PIP.needs(); if (PIP.view === 'needs') PIP.draw(); },
  drawNeeds(b, btn) {
    const f = PIP.found; if (!S.project) b.appendChild(el('div', 'pipsay', t('ov.noProject'))); else if (!f) b.appendChild(el('div', 'pipsay', PIP.say('Let me look…', 'Déjame ver…')));
    else if (!f.length) b.appendChild(el('div', 'pipsay ok', PIP.say('Nothing is missing. Try it in the game!', 'No le falta nada. ¡Pruébalo en el juego!')));
    else for (const x of f) { const r = el('div', 'pipneed'); r.appendChild(el('span', '', PIP.tx(x.t))); if (x.go) btn(r, PIP.say('Show me', 'Muéstrame'), 'needgo', () => x.go(), 'mini'); if (x.lesson && PIP.lesson(x.lesson)) btn(r, PIP.say('Teach me', 'Enséñame'), 'needles#' + x.lesson, () => PIP.start(x.lesson), 'mini'); b.appendChild(r); }
    const row = el('div', 'piprow'); if (S.project) btn(row, '🩺 ' + PIP.say('Everything, one by one', 'Todo, punto por punto'), 'doctor', () => { PIP.toggle(false); DOC.open(); }, 'mini'); btn(row, '◀ ' + PIP.say('Back', 'Volver'), 'home', () => { PIP.view = 'home'; PIP.draw(); }, 'mini'); b.appendChild(row);
  },
  init() {
    const b = el('button', 'mini'); b.id = 'pipFace'; b.dataset.key = 'pip#face'; b.appendChild(el('b', '', '◕‿◕ Pip')); b.onclick = () => PIP.toggle(); $('status').prepend(b);
    // remembers what was clicked since the step began
    document.addEventListener('click', (e) => { if (!PIP.cur) return; const d = PIP.step()?.did; if (d && e.target.closest?.(d)) PIP.c.clicked.add(d); }, true);
  },
};
PIP.init();
