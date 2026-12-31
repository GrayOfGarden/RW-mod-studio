// The list "FUNCTIONS" of the C# tab: what the functions of the game do, with examples, in English and Spanish.
// Data: app/helpdata/functions.js (made by tools/functions/build.py). Left: the search and the groups. Right: the card of one function (or the
// page of a group), with buttons to put the example in the open class, to copy it, and to read the real function in the game's code.
'use strict';

const FN = {
  q: '', sel: null, open: new Set(['start']), past: [],
  es: () => S.lang === 'es', tx: (a) => !a ? '' : FN.es() ? a[1] || a[0] : a[0],
  // "map.listerThings.ThingsOfDef(def)" -> its whole name and its last word
  name: (sig) => (sig.match(/^(?:this\.|new |static |class )?["\w[\]<>.?]+(?=\s*\(|$)/)?.[0] || sig).trim(),
  key: (it) => it.go?.[1] || FN.name(it.sig).split('.').pop().replace(/<.*$/, ''),
  // every function with its group
  list() { if (!FN.all) FN.all = window.CODE_FUNCS.flatMap(g => g.items.map(it => { it.group = g; it.id = g.id + '|' + it.sig; return it; })); return FN.all; },
  get: (id) => FN.list().find(x => x.id === id), group: (id) => window.CODE_FUNCS.find(g => g.id === id),
  // the card of a method of the game, if there is one
  of(type, member) { const s = (n) => String(n || '').replace(/`\d+/g, '').replace(/\+/g, '.'); return FN.list().find(x => x.go && s(x.go[0]) === s(type) && (x.go[1] || null) === (member || null)); },
  norm: (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  SMALL: new Set('a the of to in on do i how what my an and for with it is un una el la los las de del que como en y con para por se lo mi hago quiero want'.split(' ')),
  // by its name, or by what one wants to do ("dar una enfermedad", "drop items")
  find(q) {
    const W = FN.norm(q).split(/[^a-z0-9ñ_]+/).filter(Boolean), big = W.filter(w => !FN.SMALL.has(w)), use = big.length ? big : W; if (!use.length) return null;
    return FN.list().map(it => {
      const n = FN.norm(FN.name(it.sig)), k = FN.norm(FN.key(it)), what = FN.norm(FN.tx(it.what) + ' ' + (it.find || []).join(' ')), code = FN.norm(it.code[0]); let score = 0, hit = 0;
      const more = FN.norm([...(it.more || []), ...(it.care || [])].map(FN.tx).join(' ') + ' ' + FN.tx(it.sec) + ' ' + FN.tx(it.group.t));
      for (const w of use) {
        const s = k === w ? 40 : k.startsWith(w) ? 24 : n.includes(w) ? 14 : new RegExp('(^|[^a-z0-9ñ])' + w).test(what) ? 9 : w.length > 3 && what.includes(w.slice(0, -1)) ? 6 : more.includes(w) ? 3 : w.length > 3 && code.includes(w) ? 1 : 0;
        if (s) hit++; score += s;
      }
      return { it, score: hit >= Math.ceil(use.length / 2) ? score + hit * 5 : 0 };
    }).filter(x => x.score).sort((a, b) => b.score - a.score).map(x => x.it).slice(0, 40);
  },

  // ================================================================ the left side
  drawLeft(box) {
    const q = el('input'); q.type = 'text'; q.placeholder = t('cd.fnSearch'); q.value = FN.q; q.dataset.key = 'cd#fnq'; q.oninput = () => { FN.q = q.value; FN.drawList(); };
    box.append(q, Object.assign(el('div', 'list'), { id: 'cdFns' })); FN.drawList();
  },
  row(it) {
    const r = el('div', 'row cdfn' + (FN.sel === it ? ' active' : '')), w = el('div', 'sub'); r.dataset.fn = it.id; w.innerHTML = FN.rich(FN.tx(it.what)).replace(/<\/?a[^>]*>/g, '');
    r.append(el('b', '', FN.name(it.sig)), w); r.onclick = () => FN.show(it); return r;
  },
  drawList() {
    const b = document.getElementById('cdFns'); if (!b) return; b.innerHTML = ''; const hits = FN.q.trim() ? FN.find(FN.q) : null;
    if (hits) {
      if (!hits.length) b.append(el('div', 'hint', CODE.tx('Not in this list. "The game\'s code" (above) has every function there is.', 'No está en esta lista. "El código del juego" (arriba) tiene todas las funciones que hay.')));
      for (const it of hits) b.append(FN.row(it)); return;
    }
    const n = FN.list().length; b.append(el('div', 'small', CODE.tx(`${n} functions, explained with examples. Search by name, or write what you want to do.`, `${n} funciones, explicadas con ejemplos. Busca por su nombre, o escribe lo que quieres hacer.`)));
    for (const g of window.CODE_FUNCS) {
      const on = FN.open.has(g.id), h = el('div', 'cdfile cdgrp' + (FN.sel === g ? ' active' : '')); h.dataset.group = g.id; h.title = FN.tx(g.lead);
      h.append(el('span', 'cdarrow', on ? '▾' : '▸'), `${g.icon} ${FN.tx(g.t).split(':')[0]}`, el('span', 'spacer'), el('span', 'sub', String(g.items.length)));
      h.onclick = () => { if (on && FN.sel === g) FN.open.delete(g.id); else FN.open.add(g.id); FN.show(g); }; b.append(h); if (on) for (const it of g.items) b.append(FN.row(it));
    }
  },
  show(x, back) {
    if (x === FN.sel && !back && CODE.side === 'funcs') return FN.drawList(); FN.said = null; if (!back && FN.sel && FN.sel !== x) { FN.past.push(FN.sel); if (FN.past.length > 40) FN.past.shift(); } FN.sel = x;
    if (CODE.side !== 'funcs') { CODE.side = 'funcs'; if (x.group) FN.open.add(x.group.id); CODE.drawLeft(); } else FN.drawList();
    CODE.drawRight(); const r = document.getElementById('cdRight'); if (r) r.scrollTop = 0; document.querySelector('#cdFns .active')?.scrollIntoView({ block: 'nearest' });
  },
  close() { FN.sel = null; FN.past = []; FN.drawList(); CODE.drawRight(); },
  // a link of the texts: "things" or "events/FleckMaker.ThrowSmoke"
  target(ref) { const [g, n] = ref.split('/'), G = FN.group(g); FN.list(); return !G ? null : n ? G.items.find(i => FN.name(i.sig) === n || FN.key(i) === n) || G.items.find(i => i.sig.includes(n)) || null : G; },
  go(ref) { const x = FN.target(ref); if (!x) return; FN.q = ''; const f = document.querySelector('[data-key="cd#fnq"]'); if (f) f.value = ''; FN.open.add((x.group || x).id); FN.show(x); },

  // ================================================================ the right side
  rich(s) {
    const keep = []; s = esc(s).replace(/`(.+?)`/g, (m, c) => { keep.push(c); return `\u0001${keep.length - 1}\u0002`; });
    s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(#fn-rw-([^)]+)\)/g, '<a class="cdlink" data-go="$2">$1</a>').replace(/\[([^\]]{4,})\]/g, '<span class="gdbtn">$1</span>');
    return s.replace(/\u0001(\d+)\u0002/g, (m, i) => `<code>${keep[i]}</code>`);
  },
  // the small texts of a group: headings, tables, lists and a piece of code
  text(s) {
    const L = s.split('\n'), o = [], item = /^(- |\d+\. )/;
    for (let i = 0; i < L.length; i++) {
      const l = L[i]; if (!l.trim()) continue;
      if (l.startsWith('~~~')) { const c = []; while (!L[++i].startsWith('~~~')) c.push(L[i]); o.push(`<div class="cdsig">${esc(c.join('\n'))}</div>`); }
      else if (l.startsWith('## ')) o.push(`<h4>${FN.rich(l.slice(3))}</h4>`);
      else if (l.startsWith('|')) {
        const T = []; while (L[i]?.startsWith('|')) T.push(L[i++]); i--; const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map(x => FN.rich(x.trim()));
        o.push('<table class="cdtab">' + T.filter((r, k) => k !== 1).map((r, k) => '<tr>' + cells(r).map(x => k ? `<td>${x}</td>` : `<th>${x}</th>`).join('') + '</tr>').join('') + '</table>');
      }
      else if (item.test(l)) { const c = []; while (item.test(L[i] || '')) c.push(`<li>${FN.rich(L[i++].replace(item, ''))}</li>`); i--; o.push('<ul class="cdsteps">' + c.join('') + '</ul>'); }
      else o.push(`<p>${FN.rich(l)}</p>`);
    }
    return o.join('');
  },
  html(tag, cls, h) { const e = el(tag, cls); e.innerHTML = h; for (const a of e.querySelectorAll('[data-go]')) a.onclick = () => FN.go(a.dataset.go); return e; },
  // (narrow panel: notes close to their line, and lines that may break at the spaces)
  code(text) { const s = text.replace(/\t/g, '  ').replace(/(\S) {2,}\/\/ ?/g, '$1  // '), p = el('pre', 'cdfncode', s); if (window.monaco?.editor) monaco.editor.colorize(s, 'csharp', {}).then(h => { p.innerHTML = h.replace(/&nbsp;|\u00a0/g, ' '); }).catch(() => { }); return p; },
  isClass: (code) => /^(public |internal |static |\[|using |namespace )/m.test(code),
  buttons(it, code, name) {
    const r = el('div', 'cdbtns'), w = el('div'), msg = el('div', 'small cdfnmsg', FN.said?.of === FN.sel ? FN.said.m : ''); FN.msg = msg;
    r.append(FN.isClass(code)
      ? CODE.btn(CODE.tx('＋ As a new file of mine', '＋ Como archivo nuevo mío'), 'fnfile', () => FN.asFile(code, name), 'primary', CODE.tx('Writes it in your mod, in your namespace, and opens it', 'Lo escribe en tu mod, en tu namespace, y lo abre'))
      : CODE.btn(CODE.tx('＋ Put it in my class', '＋ Ponerlo en mi clase'), 'fnput', () => FN.put(it), 'primary', CODE.tx('Writes the example where the cursor is. Ctrl+Z takes it out again.', 'Escribe el ejemplo donde está el cursor. Ctrl+Z lo quita otra vez.')));
    const c = CODE.btn(CODE.tx('Copy', 'Copiar'), 'fncopy', () => { navigator.clipboard.writeText(FN.mine(code)); c.textContent = CODE.tx('Copied', 'Copiado'); }); r.append(c);
    if (it?.go) r.append(CODE.btn(CODE.tx("Read it in the game's code", 'Leerla en el código del juego'), 'fnread', () => FN.read(it))); w.append(r, msg); return w;
  },
  say(m) { FN.said = { of: FN.sel, m }; if (FN.msg) FN.msg.textContent = m; CODE.say(m); },
  head(b, title, sub) {
    const h = el('div', 'cdfnhead'), k = CODE.btn('◀', 'fnback', () => { const p = FN.past.pop(); if (p) FN.show(p, true); }, 'mini', CODE.tx('Back', 'Atrás')), x = CODE.btn('✕', 'fnclose', () => FN.close(), 'mini', CODE.tx('Close it', 'Cerrar'));
    k.disabled = !FN.past.length; h.append(k, el('span', 'small', sub), el('span', 'spacer'), x); b.append(h, el('h3', 'cdfnname', title));
  },
  draw(b) {
    const x = FN.sel, H = (en, es) => b.append(el('h4', '', CODE.tx(en, es))), P = (cls, s) => b.append(FN.html('p', cls, FN.rich(s))), li = (l) => { const u = el('ul', 'cdsteps'); for (const s of l) u.append(FN.html('li', '', FN.rich(FN.tx(s)))); b.append(u); }; FN.list();
    if (!x.group) {
      FN.head(b, `${x.icon} ${FN.tx(x.t)}`, CODE.tx('Functions', 'Funciones')); P('', FN.tx(x.lead)); if (FN.tx(x.intro)) b.append(FN.html('div', 'cdfntext', FN.text(FN.tx(x.intro))));
      H('The functions', 'Las funciones'); const l = el('div', 'list cdfnsmall'); let sec = ''; for (const it of x.items) { const n = FN.tx(it.sec); if (n !== sec) { l.append(el('div', 'cdfnsec', n)); sec = n; } l.append(FN.row(it)); } b.append(l);
      if (x.wrong.length) { H('Things that go wrong', 'Lo que suele salir mal'); li(x.wrong); }
      if (x.prog) { const p = x.prog, code = FN.tx(p.code); b.append(el('h4', '', CODE.tx('All together: ', 'Todo junto: ') + FN.tx(p.t).replace(/^./, c => c.toLowerCase())), FN.code(code), FN.buttons(null, code, p.name)); if (p.note) P('', FN.tx(p.note)); FN.names(b, p.code[0]); }
      if (FN.tx(x.tryit)) { H('To try', 'Para probar'); li([x.tryit]); } return;
    }
    FN.head(b, x.sig, FN.tx(x.sec)); P('cdfnwhat', FN.tx(x.what)); if (x.secd) P('small', FN.tx(x.secd)); H('Examples', 'Ejemplos'); const code = FN.tx(x.code); b.append(FN.code(code), FN.buttons(x, code)); FN.names(b, x.code[0]);
    if (x.more) { H('Also good for', 'También sirve para'); li(x.more); } if (x.care) { H('Careful', 'Cuidado'); li(x.care); }
    const p = el('p', 'small', CODE.tx('Part of: ', 'Es parte de: ')), g = el('a', 'cdlink', FN.tx(x.group.t).split(':')[0]); g.onclick = () => FN.show(x.group); p.append(g); b.append(p);
  },
  names(b, code) { if (/\bMyMod_/.test(code)) b.append(FN.html('div', 'small', FN.rich(CODE.tx('`MyMod_…` are names of your own: texts of your Languages folder, or the defName of one of your Defs. Change them for yours.', '`MyMod_…` son nombres tuyos: textos de tu carpeta Languages, o el defName de uno de tus Defs. Cámbialos por los tuyos.')))); },
  async read(it) { const p = await CODE.openType(it.go[0], { member: it.go[1] || undefined }); if (p) CODE.say(CODE.tx('The card is still in "Functions".', 'La ficha sigue en "Funciones".')); },

  // ================================================================ the example in the person's class
  mine(code) { const ns = CODE.info?.ns; return ns ? code.replace(/\bnamespace MyMod\b/g, 'namespace ' + ns).replace(/\bMyMod\.(?=[A-Z])/g, ns + '.').replace(/\[MyMod\]/g, `[${ns}]`) : code; },
  // what is around a place of the text: the open { }, each with the words before it
  around(text, at) {
    const st = []; let i = 0, from = 0;
    while (i < at) {
      const c = text[i], d = text[i + 1];
      if (c === '/' && d === '/') { while (i < text.length && text[i] !== '\n') i++; if (!text.slice(from, i).replace(/\/\/.*$/s, '').trim()) from = i; continue; }
      if (c === '/' && d === '*') { i = text.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
      if (c === '"' || c === "'") { const raw = c === '"' && (text[i - 1] === '@' || text.slice(i - 2, i) === '@$'); i++; while (i < text.length && text[i] !== c) { if (text[i] === '\\' && !raw) i++; i++; } i++; continue; }
      if (c === '{') { st.push({ at: i, head: text.slice(from, i).replace(/\/\/.*$/gm, '').trim() }); from = i + 1; } else if (c === '}') { st.pop(); from = i + 1; } else if (c === ';') from = i + 1; i++;
    }
    const k = st.findLastIndex(b => /\b(class|struct|interface|enum)\s+\w+/.test(b.head)), inn = k < 0 ? [] : st.slice(k + 1);
    return { method: inn.length > 0 && !/=\s*(new\b[^;]*)?$/.test(inn[0].head), block: st[st.length - 1], depth: st.length };
  },
  // where a new line can stand: after the line of the cursor, or after the end of what is being written there
  place(text, at) {
    const a = FN.around(text, at); if (!a.method) return null; const lines = text.split('\n'), first = text.slice(0, at).split('\n').length - 1; let off = lines.slice(0, first).reduce((n, l) => n + l.length + 1, 0);
    for (let n = first; n < lines.length; n++) {
      const raw = lines[n].replace(/\r$/, ''), end = off + raw.length, s = raw.replace(/\/\/.*$/, '').trim(), z = FN.around(text, end);
      if (z.depth < a.depth) {      // the block ends in this line: before its }
        if (n > first && raw.trim()[0] === '}') return { at: off, before: true, block: a.block };
        for (let i = Math.max(at, off); i < end; i++) if (text[i] === '}' && FN.around(text, i).depth === a.depth && FN.around(text, i + 1).depth < a.depth) return { at: i, inline: true, block: a.block }; return null;
      }
      if ((!s || /[;{}]$/.test(s)) && z.method) return { at: end, block: z.block }; off += lines[n].length + 1;
    } return null;
  },
  // the words the examples use without saying where they come from: the first way that compiles in this class
  WORDS: {
    pawn: ['Pawn', ['this.Pawn', 'parent.pawn', 'parent as Pawn', 'Find.Selector.SingleSelectedThing as Pawn'], ['who? now: ', '¿quién? ahora: ']],
    thing: ['Thing', ['TargetThingA', 'this', 'parent', 'Find.Selector.SingleSelectedThing'], ['which thing? now: ', '¿qué cosa? ahora: ']],
    map: ['Map', ['parent.Map', 'this.Map', 'pawn.Map', 'Pawn.Map', '(Map)parms.target', 'Find.CurrentMap'], ['which map? now: ', '¿qué mapa? ahora: ']],
    cell: ['IntVec3', ['parent.Position', 'this.Position', 'TargetLocA', 'pawn.Position', 'Pawn.Position', 'map.Center', 'Find.CurrentMap.Center'], ['which cell? now: ', '¿qué casilla? ahora: ']],
    other: ['Pawn', ['map.mapPawns.AllPawnsSpawned.RandomElementWithFallback()', 'Find.CurrentMap.mapPawns.AllPawnsSpawned.RandomElementWithFallback()'], ['the other one? now: ', '¿el otro? ahora: ']],
  },
  WHO: {
    'this.Pawn': ['the one who has this', 'quien tiene esto'], 'parent.pawn': ['the one who has this', 'quien tiene esto'], 'parent as Pawn': ['the owner of this comp, if it is a pawn (if not: null)', 'quien tiene este comp, si es una persona o un animal (si no: null)'], 'Find.Selector.SingleSelectedThing as Pawn': ['the one selected in the game', 'quien está seleccionado en el juego'],
    TargetThingA: ['the first target of the job', 'el primer objetivo del trabajo'], this: ['this same one', 'esta misma'], parent: ['the owner of this comp', 'la que tiene este comp'], 'Find.Selector.SingleSelectedThing': ['the one selected in the game', 'la que está seleccionada en el juego'],
    'parent.Map': ['where the owner of this is', 'donde está quien tiene esto'], 'this.Map': ['the one it is on', 'en el que está'], 'pawn.Map': ['the one they are on', 'en el que está'], 'Pawn.Map': ['the one they are on', 'en el que está'], '(Map)parms.target': ['the one of the event', 'el del evento'], 'Find.CurrentMap': ['the one on the screen', 'el que se ve en la pantalla'],
    'parent.Position': ['where the owner of this is', 'donde está quien tiene esto'], 'this.Position': ['where it is', 'donde está'], TargetLocA: ['the first target of the job', 'el primer objetivo del trabajo'], 'pawn.Position': ['where they are', 'donde está'], 'Pawn.Position': ['where they are', 'donde está'], 'map.Center': ['the middle of the map', 'el centro del mapa'], 'Find.CurrentMap.Center': ['the middle of the map', 'el centro del mapa'],
    'map.mapPawns.AllPawnsSpawned.RandomElementWithFallback()': ['anybody of the map', 'cualquiera del mapa'], 'Find.CurrentMap.mapPawns.AllPawnsSpawned.RandomElementWithFallback()': ['anybody of the map', 'cualquiera del mapa'],
  },
  // the example, made to fit at this place of the text: { at, ins, usings, left: what still does not compile, text: the whole result }
  async fit(path, text, at, code) {
    const p = FN.place(text, at); if (!p) return null;
    const nl = text.includes('\r\n') ? '\r\n' : '\n', tab = /\n\t/.test(text), base = /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', p.block.at) + 1))[0], ind = base + (tab ? '\t' : '    '), chk = async (s) => (await api.brain('csCheck', { path, text: s, version: CODE.version(path) })).filter(d => d.sev === 'error'), id = (d) => d.code + d.msg;
    let body = FN.mine(code).split('\n').map(l => tab ? l : l.replace(/\t/g, '    ')), decl = [], usings = [], left = []; const old = new Set((await chk(text)).map(id));
    const ins = () => { const s = [...decl, ...body].map(l => l ? ind + l : l).join(nl); return p.before ? s + nl : p.inline ? nl + s + nl + base : nl + s; }, all = () => usings.reduce((s, u) => CODE.applyEdits(s, [u]), text.slice(0, p.at) + ins() + text.slice(p.at)), said = (n) => decl.some(l => new RegExp('\\b' + n + ' =').test(l));
    for (let round = 0; round < 24; round++) {
      left = (await chk(all())).filter(d => !old.has(id(d))); if (!left.length) break;
      const use = left.map(d => d.fixes?.find(q => q.kind === 'using')).find(f => f && !usings.some(u => u.text === f.edits[0].text)); if (use) { usings.push(...use.edits); continue; }
      const miss = Object.keys(FN.WORDS).find(n => !said(n) && left.some(d => d.code === 'CS0103' && d.args?.[0] === n));
      if (miss) {
        const [type, ways, note] = FN.WORDS[miss], had = decl;
        for (const w of ways) { const start = `${type} ${miss} = ${w};`; decl = [...had, start.padEnd(46) + ' // ' + FN.tx(note) + FN.tx(FN.WHO[w])]; const s = all(), line = s.split('\n').findIndex(l => l.trim().startsWith(start)) + 1; if (w === ways[ways.length - 1] || !(await chk(s)).some(d => d.line === line)) break; } continue;
      }
      // a name that this method has already: name2
      const twice = left.find(d => /^CS(0128|0136)$/.test(d.code) && d.args?.[0]); if (!twice) break; const v = twice.args[0], m = /^(.*?)(\d*)$/.exec(v), z = m[1] + ((+m[2] || 1) + 1), rx = new RegExp('(?<![.\\w"])' + v + '\\b', 'g'), was = body.join('\n'); body = body.map(l => l.replace(rx, z)); decl = decl.map(l => l.replace(rx, z)); if (body.join('\n') === was) break;
    }
    // the "using" lines as one change of the beginning: { s, e, text }
    const res = all(), was = text.slice(0, p.at), now = res.slice(0, res.length - ins().length - (text.length - p.at)); let s = 0, k = 0; while (s < was.length && was[s] === now[s]) s++; while (k < was.length - s && was[was.length - 1 - k] === now[now.length - 1 - k]) k++;
    return { at: p.at, ins: ins(), usings: was === now ? [] : [{ s, e: was.length - k, text: now.slice(s, now.length - k) }], left, text: res };
  },
  async put(it) {
    const c = CODE.cur; if (!c?.tab || c.page) return FN.say(CODE.info?.files?.length ? CODE.tx('Open one of your classes first ("My code"), and click where it should go.', 'Abre primero una de tus clases ("Mi código"), y haz clic donde deba ir.') : CODE.tx('You have no class yet: make one with "New class" in "My code". Then come back.', 'Todavía no tienes ninguna clase: haz una con "Clase nueva" en "Mi código". Luego vuelve.'));
    const model = c.tab.model, v = model.getVersionId(), at = model.getOffsetAt(CODE.ed.getPosition()), job = Busy.start(CODE.tx('Fitting it in…', 'Encajándolo…'), 500); let r;
    try { r = await FN.fit(c.tab.path, model.getValue(), at, FN.tx(it.code)); } catch (e) { return FN.say(e.message); } finally { Busy.end(job); }
    if (!r) return FN.say(CODE.tx('Click first inside a method: between its { }. Outside of them, code has no place.', 'Haz clic antes dentro de un método: entre sus { }. Fuera de ellas, el código no tiene sitio.'));
    if (model.isDisposed() || model.getVersionId() !== v || CODE.cur !== c) return FN.say(CODE.tx('The text has changed meanwhile: press it again.', 'El texto ha cambiado mientras tanto: púlsalo otra vez.'));
    const R = (s, e) => monaco.Range.fromPositions(model.getPositionAt(s), model.getPositionAt(e)); CODE.ed.pushUndoStop(); CODE.ed.executeEdits('functions', [...r.usings.map(u => ({ range: R(u.s, u.e), text: u.text })), { range: R(r.at, r.at), text: r.ins }]); CODE.ed.pushUndoStop();
    const more = r.usings.reduce((n, u) => n + u.text.length - (u.e - u.s), 0), z = R(r.at + more, r.at + more + r.ins.length); CODE.ed.setSelection(z); CODE.ed.revealRangeInCenter(z); CODE.ed.focus();
    FN.say(r.left.length ? CODE.tx('Written, but something does not fit in this class: look at the red lines.', 'Escrito, pero algo no encaja en esta clase: mira las líneas en rojo.') : CODE.tx('Written, and it fits. It is an example: change it to what you need. Ctrl+Z takes it out.', 'Escrito, y encaja. Es un ejemplo: cámbialo por lo que necesites. Ctrl+Z lo quita.')); return r;
  },
  // whole classes: a file of their own, in the namespace of the mod
  async asFile(code, name) {
    const cfg = await CODE.ensure(); if (!cfg) return null; const have = new Set((CODE.info.classes || []).map(c => c.name)), own = [...code.matchAll(/\bclass (\w+)/g)].map(m => m[1]), tidy = (s) => s.replace(/\t/g, '    ').replace(/\r?\n/g, '\n'); code = FN.mine(code); let N = name ? name.replace(/\.cs$/, '') : own[0];
    for (const c of own) { let z = c, k = 2; while (have.has(z)) z = c + k++; if (z !== c) { code = code.replace(new RegExp('(?<![\\w"])' + c + '\\b', 'g'), z); if (N === c) N = z; } }
    const files = new Set((CODE.info.files || []).map(f => f.split(/[\\/]/).pop().toLowerCase())), b = N; for (let k = 2; files.has(N.toLowerCase() + '.cs'); k++) N = b + k;
    if (!/^namespace /m.test(code)) code = ['System.Collections.Generic', 'System.Linq', 'RimWorld', 'UnityEngine', 'Verse', 'Verse.AI', 'Verse.Sound'].map(u => `using ${u};\n`).join('') + `\nnamespace ${cfg.ns}\n{\n` + tidy(code).split('\n').map(l => l ? '    ' + l : l).join('\n') + '\n}\n';
    const file = `${S.project}\\Source\\${N}.cs`;
    return Safety.step(t('sf.make', { name: N }), async () => {
      await api.write(file, await CODE.tidyUsings(file, tidy(code).trimEnd() + '\n')); const r = await CODE.build(true); await CODE.openOwn(file); if (typeof refreshTree === 'function') refreshTree();
      CODE.say(r?.errors ? CODE.tx('Written, but there is something to fix: look on the right.', 'Escrito, pero hay algo que arreglar: mira a la derecha.') : CODE.tx('Written: it is yours now.', 'Escrito: ahora es tuyo.')); return file;
    });
  },

  // ================================================================ the mouse on a word
  register() {
    if (FN.registered || !window.monaco?.languages) return; FN.registered = true; const keys = new Set(FN.list().filter(x => x.go).map(x => x.go[1] || x.go[0].split('.').pop()));
    monaco.languages.registerHoverProvider('csharp', { provideHover: async (model, pos) => {
      const w = model.getWordAtPosition(pos), path = w && keys.has(w.word) && S.ready ? CODE.pathOf(model) : null; if (!path) return null; let h;
      try { h = await api.brain('csHover', { path, text: model.getValue(), offset: model.getOffsetAt(pos), version: CODE.version(path) }); } catch (e) { return null; } const it = h && FN.of(h.type, h.member); if (!it) return null;
      const plain = (s) => FN.tx(s).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'), n = FN.name(it.sig).replace(/[<>*_[\]]/g, '\\$&');
      return { range: new monaco.Range(pos.lineNumber, w.startColumn, pos.lineNumber, w.endColumn), contents: [{ value: '📖 ' + plain(it.what) + (it.care ? '\n\n⚠ ' + plain(it.care[0]) : '') + '\n\n*' + CODE.tx('Examples: "Functions" › ', 'Ejemplos: "Funciones" › ') + n + '*' }] };
    } });
  },
};
