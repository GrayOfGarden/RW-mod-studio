// DO THESE TWO MODS WORK TOGETHER? The brain (Compat.cs) builds the game's XML with each mod alone and with both, in the two load orders, and says
// what breaks or gets lost. Here the person sees it, chooses, and a compatibility addon is made: a new project that needs both mods, with the patches.
// Then everything is checked again with the addon in it.
'use strict';

const COMPAT = {
  a: null, b: null, rep: null, picks: {}, busy: false,
  tx: (en, es) => Builder.tx([en, es]),
  name: (s) => COMPAT.rep[s].name,
  close() { document.querySelector('.cmpbox')?.closest('.bmodal')?.remove(); },
  btn(label, key, fn, cls) { const b = el('button', cls || 'mini', label); b.dataset.key = 'cmp#' + key; b.onclick = fn; return b; },
  html(tag, cls, html) { const x = el(tag, cls); x.innerHTML = html; return x; },

  // ---------------------------------------------------------------- the window
  async open(a, b) {
    if (COMPAT.busy || !S.ready) return null; COMPAT.close(); Object.assign(COMPAT, { a: a || null, b: b || null, rep: null, picks: {}, also: false });
    const box = el('div', 'docbox cmpbox'); COMPAT.top = el('div', 'updtop'); COMPAT.body = el('div', 'docbody'); COMPAT.foot = el('div', 'updfoot'); box.append(COMPAT.top, COMPAT.body, COMPAT.foot);
    const p = Builder.modal('⚖ ' + COMPAT.tx('Do these two mods work together?', '¿Funcionan juntos estos dos mods?'), box, [[COMPAT.tx('Close', 'Cerrar'), null]]); COMPAT.draw();
    if (a && b) await COMPAT.check(); return { closed: p };
  },
  slots() {
    const { tx, btn } = COMPAT, line = el('div', 'updline');
    for (const s of ['a', 'b']) line.append(btn(COMPAT[s] ? COMPAT[s].name : s === 'a' ? tx('Choose the first mod…', 'Elegir el primer mod…') : tx('Choose the second mod…', 'Elegir el segundo mod…'), 'pick#' + s, () => COMPAT.pick(s), 'cmpslot' + (COMPAT[s] ? ' on' : '')), ...(s === 'a' ? [el('b', '', '+')] : []));
    return line;
  },
  async pick(s) {
    const other = COMPAT[s === 'a' ? 'b' : 'a'], m = await Home.pickMod(s === 'a' ? COMPAT.tx('The first mod', 'El primer mod') : COMPAT.tx('The second mod', 'El segundo mod'), { not: other?.packageId }); if (!m) return;
    COMPAT[s] = m; COMPAT.rep = null; COMPAT.draw(); if (COMPAT.a && COMPAT.b) await COMPAT.check();
  },
  async check() {
    if (COMPAT.busy) return null; const { tx } = COMPAT; COMPAT.busy = true; COMPAT.rep = null; COMPAT.draw();
    const wait = el('div', 'hint', tx('Reading both mods as the game does: each one alone, then both together…', 'Leyendo los dos mods como lo hace el juego: cada uno solo, y luego los dos juntos…')); COMPAT.body.append(wait);
    COMPAT.say = (d, n) => { wait.textContent = [tx('Getting ready…', 'Preparando…'), tx('The first one alone…', 'El primero solo…'), tx('The second one alone…', 'El segundo solo…'), tx('Both together…', 'Los dos juntos…'), tx('Both, in the other order…', 'Los dos, en el otro orden…')][d - 1] || ''; };
    try {
      const two = { a: COMPAT.a.packageId, b: COMPAT.b.packageId }, rep = await Busy.around(tx('Checking two mods', 'Comprobando dos mods'), () => api.brain('compat', two));
      const same = await api.brain('sameThings', { mods: [two.a, two.b] }).catch(() => ({ things: [] })); rep.same = SAME.find(same.things.filter(x => x.from !== 'mine')).filter(g => g.sure).map(g => g.label);
      COMPAT.rep = rep; COMPAT.picks = {}; for (const i of rep.items) if (i.fix && i.pick) COMPAT.picks[i.key] = i.pick;
    } catch (e) { wait.textContent = e.message; wait.className = 'bad'; return null; } finally { COMPAT.busy = false; COMPAT.say = null; }
    COMPAT.draw(); return COMPAT.rep;
  },

  // ---------------------------------------------------------------- the answer
  verdict() {
    const { tx, rep: r } = COMPAT, red = r.items.filter(i => i.sev === 2), soft = r.items.filter(i => i.sev === 1), miss = [...r.a.missing, ...r.b.missing];
    const v = r.declared ? ['🔴', tx('Their author says NO: one of them is marked as incompatible with the other. The game warns about it, and an addon cannot remove that mark. What I found:', 'Su autor dice que NO: uno está marcado como incompatible con el otro. El juego avisa de ello, y un addon no puede quitar esa marca. Lo que he encontrado:')]
      : red.length ? ['🔴', tx(`They fight: ${red.length} ${red.length === 1 ? 'thing breaks' : 'things break'} when they are together.`, `Se pelean: ${red.length === 1 ? 'una cosa se rompe' : red.length + ' cosas se rompen'} cuando están juntos.`)]
        : soft.length ? ['🟡', tx(`They work together, but in ${soft.length} ${soft.length === 1 ? 'thing' : 'things'} one wins and the other loses.`, `Funcionan juntos, pero en ${soft.length === 1 ? 'una cosa' : soft.length + ' cosas'} uno gana y el otro pierde.`)]
          : ['🟢', tx('I found nothing in which they fight.', 'No he encontrado nada en lo que se peleen.')];
    const d = el('div', 'cmpverdict'); d.dataset.verdict = v[0]; d.append(el('b', '', v.join(' '))); const say = (t, cls) => d.append(el('div', 'small' + (cls ? ' ' + cls : ''), t));
    if (red.length && !r.declared && soft.length) say(tx(`In ${soft.length} more, one wins and the other loses.`, `En ${soft.length} más, uno gana y el otro pierde.`));
    for (const m of miss) say(tx(`Missing: one of them needs "${m}", which is not installed.`, `Falta: uno de ellos necesita "${m}", que no está instalado.`), 'bad');
    for (const s of ['a', 'b']) if (!r[s].ready) say(tx(`"${r[s].name}" does not say that it works in this version of the game: look at it first with "Update an old mod".`, `"${r[s].name}" no dice que funcione en esta versión del juego: míralo antes con "Actualizar un mod viejo".`), 'bad');
    const f = r[r.first].name, l = r[r.first === 'a' ? 'b' : 'a'].name; say(tx(`Load order: ${f}, then ${l}`, `Orden de carga: ${f}, luego ${l}`) + ' ' + ({ asked: tx('(they ask for it)', '(lo piden ellos)'), list: tx('(as in your list)', '(como en tu lista)'), any: tx('(neither of them asks for one)', '(ninguno pide uno)'), fight: tx('(each one asks to go after the other!)', '(¡cada uno pide ir después del otro!)') })[r.why]);
    if (r.orderWrong) say(tx('In your list of mods they are the other way round: change that first.', 'En tu lista de mods están al revés: cambia eso primero.'), 'bad');
    if (r.why !== 'asked' && r.otherRed < red.length) say(tx(`The other way round (${l} first) ${r.otherRed ? `only ${r.otherRed} break` : 'nothing breaks'}: try that before an addon.`, `Al revés (${l} primero) ${r.otherRed ? `solo se rompen ${r.otherRed}` : 'no se rompe nada'}: prueba eso antes que un addon.`));
    for (const [s, o] of [['a', 'b'], ['b', 'a']]) if (r[s].helps.length) { const x = el('details', 'small'); x.append(el('summary', '', '🤝 ' + tx(`"${r[s].name}" already brings things for "${r[o].name}"`, `"${r[s].name}" ya trae cosas para "${r[o].name}"`))); for (const h of r[s].helps) x.append(el('div', 'docline', h)); d.append(x); }
    if (r.aside) say(tx(`In ${r.aside} changes one of them steps aside on purpose when the other is there: that is fine.`, `En ${r.aside} cambios uno se aparta a propósito cuando está el otro: eso está bien.`));
    if (r.sameEqual) say(tx(`${r.sameEqual} things are in both and are identical: no harm done.`, `${r.sameEqual} cosas están en los dos y son idénticas: no pasa nada.`));
    if (r.a.notRun + r.b.notRun) say(tx(`${r.a.notRun + r.b.notRun} of their patches use tools of other mods, and I could not try those.`, `${r.a.notRun + r.b.notRun} de sus parches usan herramientas de otros mods, y esos no los he podido probar.`));
    return d;
  },
  set(i, v) { if (v) COMPAT.picks[i.key] = v; else delete COMPAT.picks[i.key]; COMPAT.draw(); },
  chosen() { return COMPAT.rep ? COMPAT.rep.items.filter(i => i.fix && COMPAT.picks[i.key]) : []; },
  // "statBases/MaxHitPoints" and "comps/li[@Class="X"]/glowRadius" in a shape that can be read
  way: (p) => p.replace(/li\[@Class="([^"]*)"\]/g, '$1').replace(/li\[normalize-space\([^)]*\)+=["']([^"']*)["']\]/g, '$1').replace(/\//g, ' > '),
  what(i) {
    const { tx } = COMPAT, who = i.who && COMPAT.name(i.who), other = i.who && COMPAT.name(i.who === 'a' ? 'b' : 'a');
    if (i.kind === 'def') return tx('Both make this thing, and they are different. The game keeps only the one that loads later.', 'Los dos hacen esta cosa, y son distintas. El juego se queda solo con la que carga después.') + (i.users?.length ? ' ' + tx('Different: ', 'Distinto: ') + i.users.join(', ') : '');
    if (i.kind === 'twice') return tx(`Both add "${COMPAT.way(i.path)}". The game keeps only the last one: what the first one added is lost, and no message says so.`, `Los dos añaden "${COMPAT.way(i.path)}". El juego se queda solo con lo último: lo que añadió el primero se pierde, y ningún mensaje lo dice.`);
    if (i.kind === 'both') return tx('Both change ', 'Los dos cambian ') + COMPAT.way(i.path);
    if (i.kind === 'lost') return tx(`"${other}" undoes what "${who}" does in `, `"${other}" deshace lo que hace "${who}" en `) + COMPAT.way(i.path);
    if (i.kind === 'gone') return tx(`"${other}" takes it out of the game, and "${who}" needs it for: `, `"${other}" la quita del juego, y "${who}" la necesita para: `) + i.users.join(', ');
    return tx(`A patch of "${who}" works when it is alone, and with "${other}" it does not: a red error.`, `Un parche de "${who}" funciona cuando está solo, y con "${other}" no: un error rojo.`) + (COMPAT.rep.items.some(x => x.fix && x.def === i.def && x !== i && i.def) ? ' ' + tx('What it wanted to change can be chosen here too; the red line stays in the log, and does no harm.', 'Lo que quería cambiar también se puede elegir aquí; la línea roja se queda en el registro, y no hace daño.') : '');
  },
  row(i) {
    const { tx } = COMPAT, r = el('div', 'cmprow'); r.dataset.item = i.key; r.append(el('div', '', COMPAT.what(i))); if (i.kind === 'broken') r.append(COMPAT.html('div', 'small dim', `${esc(i.file)} · <code>${esc(i.xpath)}</code>`));
    if (!i.fix) { if (i.kind !== 'broken') r.append(el('div', 'small', tx('This one has to be done by hand.', 'Esto hay que hacerlo a mano.'))); return r; }
    const now = COMPAT.picks[i.key] || '', chips = el('div', 'samechips'), val = (s) => i[s] === '' || i[s] == null ? tx('(nothing)', '(nada)') : i[s];
    const chip = (v, label, info) => { const c = el('label', 'samechip' + (now === v ? ' keep' : '')), o = el('input'); o.type = 'radio'; o.name = 'cmp#' + i.key; o.checked = now === v; o.dataset.key = `cmp#${i.key}#${v}`; o.onchange = () => COMPAT.set(i, v); c.append(o, el('span', '', label)); if (info) c.append(el('span', 'small dim', ' ' + info)); chips.append(c); };
    if (i.kind === 'gone') chip('back', tx('put it back', 'devolverla'));
    else if (i.kind === 'twice' && !i.own) chip('join', tx('put both together', 'juntar los dos'), [i.a, i.b].join('  +  '));
    else {
      for (const s of ['a', 'b']) if (i.kind !== 'lost' || s === i.who) chip(s, i.kind === 'def' ? val(s) : val(s), COMPAT.name(s));
      if (i.own) {
        const own = now.startsWith('='), c = el('label', 'samechip' + (own ? ' keep' : '')), t = el('input', 'cmpown'); t.type = 'text'; t.value = own ? now.slice(1) : ''; t.placeholder = tx('another value', 'otro valor'); t.dataset.key = `cmp#${i.key}#own`; t.onchange = () => { if (t.value.trim()) COMPAT.set(i, '=' + t.value.trim()); else if (own) COMPAT.set(i, ''); }; c.append(t); chips.append(c);
      }
    }
    const as = i.kind === 'def' ? COMPAT.name(i.now) : i.kind === 'gone' || i.kind === 'twice' && !i.own ? '' : i.now === '' || i.now == null ? tx('(nothing)', '(nada)') : i.now;
    chip('', tx('leave it as it is', 'dejarlo como está'), as && tx(`now: ${as}`, `ahora: ${as}`)); r.append(chips); return r;
  },
  outside() {
    const { tx, rep: r } = COMPAT, out = [], more = (key, title, lines) => { const d = el('details', 'updother'); d.dataset.key = 'cmp#more#' + key; d.append(el('summary', '', title)); lines.forEach(l => d.append(typeof l === 'string' ? el('div', 'docline', l) : l)); out.push(d); };
    if (r.same.length) { const l = el('label', 'cmpsame'), c = el('input'); c.type = 'checkbox'; c.checked = !!COMPAT.also; c.dataset.key = 'cmp#same'; c.onchange = () => { COMPAT.also = c.checked; COMPAT.footer(); }; l.append(c, ' 🔗 ' + tx(`${r.same.length} materials are in both (${r.same.slice(0, 6).join(', ')}${r.same.length > 6 ? '…' : ''}): make them one too`, `${r.same.length} materiales están en los dos (${r.same.slice(0, 6).join(', ')}${r.same.length > 6 ? '…' : ''}): hacer que sean uno también`)); out.push(l); }
    if (r.code.length) more('code', '⚪ ' + tx(`Their C# touches the same ${r.code.length} methods of the game: usually fine, only playing tells`, `Su C# toca los mismos ${r.code.length} métodos del juego: suele ir bien, solo se sabe jugando`), r.code.slice(0, 80).map(c => COMPAT.html('div', 'docline', `<code>${esc(c.type.split('.').pop() + '.' + c.method)}</code> <span class="small dim">${esc(r.a.name)}: ${esc(c.a || '?')} · ${esc(r.b.name)}: ${esc(c.b || '?')}</span>`)));
    if (r.dlls.length) more('dlls', '⚪ ' + tx(`Both bring a DLL with the same name, and they are not the same file (${r.dlls.length}): the game may use only one`, `Los dos traen una DLL con el mismo nombre, y no son el mismo archivo (${r.dlls.length}): el juego puede usar solo una`), r.dlls);
    if (r.pictureCount) more('pics', '⚪ ' + tx(`${r.pictureCount} pictures have the same name in both: the one that loads later is seen`, `${r.pictureCount} imágenes se llaman igual en los dos: se ve la del que carga después`), r.pictures);
    return out;
  },
  draw() {
    const { tx, btn, top, body, rep: r } = COMPAT; if (!top) return; const at = body.scrollTop; top.innerHTML = ''; body.innerHTML = ''; COMPAT.foot.innerHTML = ''; top.append(COMPAT.slots());
    if (!r) { if (!COMPAT.busy) body.append(el('p', 'small', tx('Choose two mods of yours; they do not need to be active. Nothing of them is changed. I read them as the game does, each one alone and both together, and I tell you what breaks. If they do not get along, I make an addon that fixes it.', 'Elige dos mods tuyos; no hace falta que estén activos. No se cambia nada de ellos. Los leo como lo hace el juego, cada uno solo y los dos juntos, y te digo qué se rompe. Si no se llevan bien, hago un addon que lo arregla.'))); return; }
    body.append(COMPAT.verdict()); const groups = new Map(); for (const i of r.items) { const k = i.def || i.key; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
    const free = r.items.filter(i => i.kind === 'both' || i.kind === 'def' || i.kind === 'twice' && i.own);
    if (free.length > 3) { const l = el('div', 'samebar small'); l.append(tx('Where both want something different, all of them:', 'Donde los dos quieren algo distinto, todas:')); for (const s of ['a', 'b', '']) l.append(btn(s ? COMPAT.name(s) : tx('as it is', 'como está'), 'all#' + s, () => { for (const i of free) if (s) COMPAT.picks[i.key] = s; else delete COMPAT.picks[i.key]; COMPAT.draw(); })); body.append(l); }
    let n = 0; const rest = el('details', 'updother'); rest.dataset.key = 'cmp#rest';
    for (const [k, list] of groups) {
      const d = el('div', 'docitem cmpitem'), f = list[0], red = list.some(i => i.sev === 2), lab = list.find(i => i.label)?.label; d.dataset.def = f.def; d.append(COMPAT.html('div', 'updhead', `<span class="updname">${red ? '🔴' : '🟡'} <b>${esc(lab || f.def.replace(/^@/, '') || tx('a patch', 'un parche'))}</b> ${f.def ? `<code>${esc(f.def.replace(/^@/, ''))}</code>` : ''}</span>`)); list.forEach(i => d.append(COMPAT.row(i))); (++n > 60 ? rest : body).append(d);
    }
    if (n > 60) { rest.prepend(el('summary', '', tx(`${n - 60} more things`, `${n - 60} cosas más`))); body.append(rest); }
    body.append(...COMPAT.outside()); COMPAT.footer(); body.scrollTop = at;
  },
  footer() {
    const { tx, btn, foot } = COMPAT, n = COMPAT.chosen().length, also = COMPAT.also; foot.innerHTML = '';
    foot.append(btn(n ? tx(`Make the compatibility addon (${n} ${n === 1 ? 'fix' : 'fixes'})`, `Hacer el addon de compatibilidad (${n} ${n === 1 ? 'arreglo' : 'arreglos'})`) : also ? tx('Make the addon', 'Hacer el addon') : tx('Make an empty addon of both, to try them in the game', 'Hacer un addon vacío de los dos, para probarlos en el juego'), 'make', () => COMPAT.make(), n || also ? 'primary' : ''));
  },

  // ---------------------------------------------------------------- the addon
  async make() {
    if (COMPAT.busy || !COMPAT.rep) return null; COMPAT.busy = true; const { tx, rep: r, a, b } = COMPAT, picks = {}; for (const i of COMPAT.chosen()) picks[i.key] = COMPAT.picks[i.key];
    COMPAT.foot.innerHTML = ''; COMPAT.top.innerHTML = ''; COMPAT.body.innerHTML = ''; COMPAT.top.textContent = tx('Making the addon…', 'Haciendo el addon…'); const two = { a: r.a.packageId, b: r.b.packageId };
    try {
      const folder = await Home.auto(`${a.name.slice(0, 40)} + ${b.name.slice(0, 40)}`, tx(`Makes "${a.name}" and "${b.name}" work together. It needs both.`, `Hace que "${a.name}" y "${b.name}" funcionen juntos. Necesita los dos.`)); if (!folder) { COMPAT.top.textContent = $('hMsg').textContent; return null; }
      for (const m of [a, b]) await AddonUI.addMod(m, false);
      let done = [], proof = null, cannot = [];
      if (Object.keys(picks).length) {
        const w = await api.brain('compatWrite', { ...two, picks, lang: S.lang }); done = w.done; cannot = w.cannot;
        if (w.text) {
          const ns = w.text.includes('{NS}') ? await StudioEventsUI.namespace() : ''; await api.write(folder + '\\Patches\\Compatibility.xml', w.text.split('{NS}').join(ns));
          let built = null; if (ns) built = await StudioEventsUI.build(); await Overview.refresh();
          COMPAT.top.textContent = tx('Checking everything again, with the addon…', 'Comprobándolo todo otra vez, con el addon…'); proof = await api.brain('compatProve', { ...two, folder, picks }); if (built?.errors?.length) proof.dead.push(...built.errors);
        }
      }
      COMPAT.last = { folder, done, cannot, proof }; COMPAT.result(); return COMPAT.last;
    } catch (e) { COMPAT.top.textContent = e.message; console.log('compat ' + e.stack); return null; } finally { COMPAT.busy = false; }
  },
  result() {
    const { tx, btn, top, body, foot, last: l, rep: r } = COMPAT, p = l.proof, bad = new Set([...(p?.bad || []), ...l.cannot]), good = l.done.filter(k => !bad.has(k)).length; top.innerHTML = ''; body.innerHTML = ''; foot.innerHTML = '';
    top.append(el('div', 'updresult', '✔ ' + tx(`The addon is made: "${S.projectInfo?.name || ''}". It needs both mods and loads after them.`, `El addon está hecho: "${S.projectInfo?.name || ''}". Necesita los dos mods y carga después de ellos.`)));
    if (l.done.length) body.append(el('p', bad.size || p?.dead.length ? '' : 'ok', (bad.size || p?.dead.length ? '' : '✔ ') + tx(`Checked again with the addon, in both load orders: ${good} of ${l.done.length + l.cannot.length} are as you asked.`, `Comprobado otra vez con el addon, en los dos órdenes de carga: ${good} de ${l.done.length + l.cannot.length} están como pediste.`)));
    for (const i of r.items) if (bad.has(i.key)) body.append(el('div', 'docitem', '✖ ' + `${i.label || i.def}: ` + COMPAT.what(i) + ' ' + tx('It has to be done by hand.', 'Hay que hacerlo a mano.')));
    for (const d of p?.dead || []) body.append(COMPAT.html('div', 'docitem', '✖ ' + esc(tx('This patch of the addon finds nothing: ', 'Este parche del addon no encuentra nada: ')) + `<code>${esc(d)}</code>`));
    body.append(el('p', 'small', tx('What was checked is the XML. How their C# gets along is only seen by playing: try it in the game before you share it.', 'Lo que se ha comprobado es el XML. Cómo se llevan sus C# solo se ve jugando: pruébalo en el juego antes de compartirlo.')));
    if (l.done.length) body.append(el('div', 'small dim', tx('The patches are in Patches\\Compatibility.xml: each one says what it is for.', 'Los parches están en Patches\\Compatibility.xml: cada uno dice para qué es.')));
    foot.append(btn(tx('Try it in the game', 'Probarlo en el juego'), 'test', () => { COMPAT.close(); WS.show('test'); }, 'primary'));
    if (r.same.length) foot.append(btn(tx('🔗 Make the repeated materials one…', '🔗 Hacer uno los materiales repetidos…'), 'one', () => { COMPAT.close(); WS.show('overview'); return SAME.open(); }, COMPAT.also ? 'primary' : ''));
  },
};
