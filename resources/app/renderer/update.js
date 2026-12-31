// UPDATE A MOD (plan 3, M2 / P9): takes a mod made for an older RimWorld to the version that is loaded. The brain (VersionUpdate.cs)
// says what this game no longer knows and what the authors of other mods wrote instead; here the person sees it, chooses, and it is
// written: with a backup, one single Undo, and (if they want) without breaking the older version.
'use strict';

const UPD = {
  look: null, choices: {}, busy: false, from: null, keep: true,
  tx: (en, es) => Builder.tx([en, es]),
  base: (f) => f.split(/[\\/]/).pop(),
  close() { document.querySelector('.bmodal .updbox')?.closest('.bmodal')?.remove(); },

  // ---------------------------------------------------------------- words for what is done
  path: (p) => p.replace(/^\//, '').split('/').map(s => s.replace(/^li\[(\w+)\]$/, '$1')).join(' > '),
  act(a) {
    const tx = UPD.tx, c = (s) => `<code>${esc(s)}</code>`;
    if (a.kind === 'rename' || a.kind === 'replace' || a.kind === 'text') return tx(`write ${c(a.to)} instead`, `escribir ${c(a.to)} en su lugar`);
    if (a.kind === 'code') return tx(`write ${c(a.id.slice(5))} instead`, `escribir ${c(a.id.slice(5))} en su lugar`);
    if (a.kind === 'tell') return tx(`it is now ${c(a.to)} (change it by hand)`, `ahora es ${c(a.to)} (cámbialo a mano)`);
    if (a.kind === 'move') return tx(`move its value to ${c(UPD.path(a.to))}`, `llevar su valor a ${c(UPD.path(a.to))}`);
    if (a.kind === 'with') { const i = a.to.indexOf(' = '), s = c(UPD.path(a.to.slice(0, i)) + a.to.slice(i)); return tx(`take it out and write ${s}`, `quitarlo y escribir ${s}`); }
    if (a.kind === 'drop') return tx('take it out of the mod (to the folder Art of the project)', 'sacarla del mod (a la carpeta Art del proyecto)');
    return tx('take it out: the game does it another way now', 'quitarlo: el juego ahora lo hace de otra manera');
  },
  KINDS: { field: ['the field', 'el campo'], class: ['the class', 'la clase'], parent: ['the parent', 'el padre'], def: ['the thing', 'la cosa'], xpath: ['a patch looks for', 'un parche busca'], code: ['your C#:', 'tu C#:'], dll: ['the DLL', 'la DLL'], library: ['the library', 'la librería'], other: ['', ''] },

  // ---------------------------------------------------------------- the window
  async open(from) {
    if (UPD.busy || !S.ready) return null;
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    UPD.close(); UPD.choices = {}; UPD.from = from || null;
    const box = el('div', 'docbox updbox'); UPD.top = el('div', 'updtop'); UPD.body = el('div', 'docbody'); UPD.foot = el('div', 'updfoot'); box.append(UPD.top, UPD.body, UPD.foot);
    const p = Builder.modal('⏫ ' + UPD.tx('Update this mod for a newer game', 'Actualizar este mod para un juego más nuevo'), box, [[UPD.tx('Close', 'Cerrar'), null]]);
    await UPD.scan(); return { closed: p };      // in an object: whoever waits for open() does not wait for the window to be closed
  },
  async scan() {
    UPD.busy = true; UPD.foot.innerHTML = ''; UPD.body.innerHTML = ''; UPD.top.textContent = UPD.tx('Reading the mod with the eyes of this game…', 'Leyendo el mod con los ojos de este juego…');
    try { await saveAllTabs(); UPD.look = await api.brain('updateScan', { from: UPD.from }); } catch (e) { UPD.top.textContent = e.message; return null; } finally { UPD.busy = false; }
    UPD.from = UPD.look.from; UPD.draw(); return UPD.look;
  },
  groups() {
    const l = UPD.look.items, mine = l.filter(x => x.old), can = (x) => x.acts.some(a => a.kind !== 'tell') ? 1 : 0;
    const g = [
      ['sure', '🟢', ['Known: many mods had to change this', 'Conocido: muchos mods tuvieron que cambiar esto'], mine.filter(x => x.how === 'sure')],
      ['maybe', '🟡', ['Choose: look at it before you accept', 'Elige: míralo antes de aceptar'], mine.filter(x => x.how === 'maybe')],
      ['you', '🔴', ['By hand: nobody can do this for you', 'A mano: esto no lo puede hacer nadie por ti'], mine.filter(x => x.how === 'you')],
      ['other', '⚪', ['Other problems: nothing says that they come from the version (the Doctor explains them)', 'Otros problemas: nada dice que vengan de la versión (el Doctor los explica)'], l.filter(x => !x.old)],
    ];
    for (const x of g) x[3].sort((a, b) => can(b) - can(a) || b.count - a.count);
    return g;
  },
  // what is chosen for one item: the person's choice, or what is proposed when it is known
  chosen: (it) => UPD.choices[it.key] ?? (it.how === 'sure' && it.pick >= 0 ? it.acts[it.pick].id : ''),
  sum: (l) => l.reduce((s, x) => s + x.count, 0),

  draw() {
    const L = UPD.look, tx = UPD.tx, G = UPD.groups(); UPD.top.innerHTML = ''; UPD.body.innerHTML = ''; UPD.foot.innerHTML = '';
    const sel = el('select'); sel.dataset.key = 'upd#from';
    for (const v of new Set([...['1.3', '1.4', '1.5', '1.6'].filter(v => v < L.to), L.from])) sel.append(opt(v, 'RimWorld ' + v));
    sel.value = L.from; sel.onchange = () => { UPD.from = sel.value; UPD.choices = {}; UPD.scan(); };
    const line = el('div', 'updline'); line.append(el('span', '', tx('It was made for', 'Se hizo para')), sel, el('span', '', '→'), el('b', '', 'RimWorld ' + L.to), el('span', 'small dim', tx('(another version? Choose it in "Game version", at the top of the window)', '(¿otra versión? Elígela en "Versión del juego", arriba en la ventana)'))); UPD.top.append(line);
    const bits = [tx(`${L.files} files read`, `${L.files} archivos leídos`)]; if (L.dlls) bits.push(tx(`${L.dllsOk} of ${L.dlls} DLLs ask only for things this game has`, `${L.dllsOk} de ${L.dlls} DLL piden solo cosas que este juego tiene`));
    UPD.top.append(el('div', 'small', bits.join(' · ')));
    if (L.needRef) {
      const b = el('button', 'mini', tx(`Get what C# had in ${L.from} (a small download, once)`, `Traer lo que tenía el C# en ${L.from} (una descarga pequeña, una vez)`)); b.dataset.key = 'upd#ref';
      b.onclick = async () => { b.disabled = true; try { await api.brain('getRef', { version: L.from }); await UPD.scan(); } catch (e) { b.textContent = e.message; } }; UPD.top.append(b);
    }
    if (!G.slice(0, 3).some(g => g[3].length)) UPD.body.append(el('p', 'ok', '✔ ' + tx('This game knows everything the mod asks for. Add the version, and try it in the game.', 'Este juego conoce todo lo que pide el mod. Añade la versión, y pruébalo en el juego.')));
    for (const [id, icon, title, list] of G) {
      if (!list.length) continue; const box = el(id === 'other' ? 'details' : 'div', id === 'other' ? 'updother' : ''); box.dataset.upd = id;
      box.append(el(id === 'other' ? 'summary' : 'h4', '', `${icon} ${Builder.tx(title)} (${UPD.sum(list)})`)); for (const it of list) box.append(UPD.row(it, id)); UPD.body.append(box);
    }
    UPD.footer();
  },
  html(tag, cls, html) { const x = el(tag, cls); x.innerHTML = html; return x; },
  row(it, group) {
    const tx = UPD.tx, d = el('div', 'docitem upditem'), head = el('div', 'updhead'); d.dataset.item = it.key;
    const name = `<code>${esc(it.name)}</code>` + (it.kind === 'field' && it.type ? ` ${esc(tx('of', 'de'))} <code>${esc(it.type)}</code>` : '');
    head.append(UPD.html('span', 'updname', `${esc(Builder.tx(UPD.KINDS[it.kind] || ['', '']))} ${name}`)); if (it.count > 1) head.append(el('span', 'small dim', tx(`in ${it.count} places`, `en ${it.count} sitios`))); d.append(head);
    const acts = it.acts.filter(a => a.kind !== 'tell');
    if (acts.length && group !== 'other') {
      const how = el('div', 'updacts'), now = UPD.chosen(it);
      for (const a of [...acts, { id: '', kind: 'leave' }]) {
        const r = el('label', 'updact'), i = el('input'); i.type = 'radio'; i.name = 'upd#' + it.key; i.value = a.id; i.dataset.key = `upd#${it.key}#${a.id}`; i.checked = a.id === now; i.onchange = () => { UPD.choices[it.key] = a.id; UPD.footer(); };
        const n = a.mods > 1 && a.mods < 99 ? tx(` · ${a.mods} authors did this`, ` · ${a.mods} autores hicieron esto`) : '';
        r.append(i, UPD.html('span', '', a.kind === 'leave' ? esc(tx('leave it as it is', 'dejarlo como está')) : UPD.act(a) + `<span class="small dim">${esc(n)}</span>`)); how.append(r);
      }
      d.append(how);
    }
    for (const a of it.acts.filter(a => a.kind === 'tell')) d.append(UPD.html('div', 'small', '→ ' + UPD.act(a)));
    const note = UPD.note(it); if (note) d.append(el('div', 'small dim', note));
    if (it.missing?.length) {
      const x = el('details', 'small'); x.append(el('summary', '', tx(`What it asks for and this game does not have (${it.missing.length})`, `Lo que pide y este juego no tiene (${it.missing.length})`)));
      const extra = { patch: tx('(a Harmony patch on it)', '(un parche de Harmony sobre eso)'), changed: tx('(it takes other things now)', '(ahora recibe otras cosas)') };
      for (const m of it.missing.slice(0, 80)) x.append(UPD.html('div', 'docline', `<code>${esc(m.type + (m.member ? '.' + m.member : ''))}</code> ${esc(extra[m.kind] || '')}${m.now ? ' → <code>' + esc(m.now.replace(/::/g, '.')) + '</code>' : ''}`));
      d.append(x);
    }
    const files = it.places.filter(p => p.line > 0);
    if (files.length) {
      const x = el('details', 'small'); x.append(el('summary', '', files.length === 1 ? `${UPD.base(files[0].file)}:${files[0].line}` : tx('Where', 'Dónde')));
      for (const p of files.slice(0, 60)) { const r = el('div', 'docline go', `${p.file.slice(S.project.length + 1)}:${p.line}`); r.onclick = async () => { UPD.close(); if (/\.cs$/i.test(p.file)) return CODE.openOwn(p.file, p.line); WS.show('script'); await openFile(p.file, { line: p.line }); }; x.append(r); }
      d.append(x);
    }
    return d;
  },
  note(it) {
    const tx = UPD.tx;
    if (it.kind === 'library') return tx('Harmony, Unity and the game never travel inside a mod: two copies fight. A mod that uses Harmony asks for the Harmony mod instead (it is written in About.xml for you).', 'Harmony, Unity y el juego no viajan nunca dentro de un mod: dos copias se pelean. Un mod que usa Harmony pide el mod de Harmony (se escribe en About.xml por ti).');
    if (it.kind === 'dll') return UPD.look.source ? tx('Its source is in the project: repair the C# lines of this list, and the Studio builds it again.', 'Su código está en el proyecto: arregla las líneas de C# de esta lista, y el Studio la vuelve a compilar.') : tx('A DLL cannot be repaired from here: it needs its source code (many authors have it on GitHub). What uses it can fail.', 'Una DLL no se puede arreglar desde aquí: hace falta su código (muchos autores lo tienen en GitHub). Lo que la use puede fallar.');
    if (it.note === 'shape') return tx(`The new one (${it.acts[0]?.to}) is made in another way: its fields are not the same. It has to be written again.`, `La nueva (${it.acts[0]?.to}) está hecha de otra manera: sus campos no son los mismos. Hay que escribirlo de nuevo.`);
    if (it.kind === 'xpath' && !it.acts.length) return tx('It finds nothing in this game: that thing or that line is gone or has another name.', 'No encuentra nada en este juego: esa cosa o esa línea ya no está o se llama de otra manera.');
    if (it.how === 'you' && it.old && it.kind !== 'code' && !it.acts.some(a => a.mods)) return tx('The older game had it and this one does not. No other mod shows what to do.', 'El juego anterior lo tenía y este no. Ningún otro mod enseña qué hacer.');
    return it.kind === 'code' || it.kind === 'other' ? it.note || '' : '';
  },
  footer() {
    const tx = UPD.tx, L = UPD.look, f = UPD.foot, n = UPD.sum(L.items.filter(x => x.old && UPD.chosen(x) !== '')), has = (S.projectInfo?.versions || []).includes(L.to); f.innerHTML = '';
    const R = (val, en, es) => { const l = el('label', 'updact'), i = el('input'); i.type = 'radio'; i.name = 'updkeep'; i.dataset.key = 'upd#keep#' + val; i.checked = UPD.keep === (val === 'yes'); i.onchange = () => { UPD.keep = val === 'yes'; }; l.append(i, el('span', '', tx(en, es))); return l; };
    if (L.from !== L.to) f.append(R('yes', `Keep it working in ${L.from} too (what changes is written apart, in the folder ${L.to})`, `Que siga funcionando también en ${L.from} (lo que cambia se escribe aparte, en la carpeta ${L.to})`), R('no', `Only for ${L.to} from now on`, `Solo para ${L.to} desde ahora`));
    const b = el('button', 'primary', n ? tx(`Update (${n} changes)`, `Actualizar (${n} cambios)`) : has ? tx('Nothing to write', 'Nada que escribir') : tx(`Add RimWorld ${L.to} to the mod`, `Añadir RimWorld ${L.to} al mod`));
    b.dataset.key = 'upd#go'; b.disabled = !n && has; b.onclick = () => UPD.apply(); f.append(b);
  },

  // ---------------------------------------------------------------- writing
  async apply() {
    if (UPD.busy) return null; UPD.busy = true;
    const L = UPD.look, tx = UPD.tx, to = L.to, keep = UPD.keep && L.from !== to, P = S.project, wrote = [], choices = {}; for (const it of L.items) choices[it.key] = it.old ? UPD.chosen(it) : '';
    UPD.foot.innerHTML = ''; UPD.top.textContent = tx('A copy first…', 'Primero una copia…');
    try {
      await saveAllTabs(); await Safety.backup('version'); let done = 0;
      await Safety.step(tx(`Update for RimWorld ${to}`, `Actualizar para RimWorld ${to}`), async () => {
        UPD.top.textContent = tx('Writing…', 'Escribiendo…'); const setup = await ToolsUI.addVersion(to, { only: !keep }); wrote.push(...setup.files);
        await api.brain('openProject', { folder: P });      // the folder of the new version is there now
        const files = await api.brain('updateWrite', { from: L.from, choices, keep }); let apart = false;
        for (const f of files) {
          let dest = f.file; if (keep && f.shared && !/\.cs$/i.test(f.file)) { dest = `${P}\\${to}\\${f.rel}`; apart = true; }
          await api.write(dest, f.text); wrote.push(dest); done += f.done;
        }
        if (apart) wrote.push(...await UPD.folderOn(to));
        for (const it of L.items) if (it.kind === 'library' && UPD.chosen(it) === 'drop:') {
          for (const p of it.places) { await api.writeBase64(`${P}\\Art\\Not used\\${p.file.slice(P.length + 1)}`, await api.readBase64(p.file)); await api.deleteFile(p.file); wrote.push(p.file); done++; }
          if (/^0Harmony/i.test(it.name) && !(await MOUNTS.harmonyOn())) await MOUNTS.setHarmony(true);
        }
      });
      await Safety.refresh(wrote.length ? wrote : [P + '\\About\\About.xml']); UPD.busy = false; UPD.choices = {}; UPD.done = { done, files: new Set(wrote).size };
      if (UPD.top.isConnected) { await UPD.scan(); UPD.result(); }
      return UPD.done;
    } catch (e) { UPD.top.textContent = e.message; console.log('update ' + e.stack); return null; } finally { UPD.busy = false; }
  },
  // the folder of the version must be in LoadFolders.xml when the mod has that file
  async folderOn(v) {
    const lf = S.project + '\\LoadFolders.xml'; if (!(await api.exists(lf))) return [];
    const q = v.replace('.', '\\.'), x = await api.read(lf), re = new RegExp(`(<v${q}>)([\\s\\S]*?)(\\s*</v${q}>)`), m = re.exec(x);
    if (!m || new RegExp(`<li>\\s*/?${q}/?\\s*</li>`).test(m[2])) return [];
    await api.write(lf, x.replace(re, `$1$2\n    <li>${v}</li>$3`)); return [lf];
  },
  result() {
    const r = UPD.done, tx = UPD.tx, left = UPD.sum(UPD.look.items.filter(x => x.old)), d = el('div', 'updresult');
    d.append(el('b', '', '✔ ' + tx(`${r.done} changes written; ${r.files} files touched.`, `${r.done} cambios escritos; ${r.files} archivos tocados.`)), el('span', '', ' ' + (left ? tx(`Still to look at: ${left} (below).`, `Falta mirar: ${left} (abajo).`) : tx('Nothing is left to change. Now try it in the game: that a name exists does not mean it does the same.', 'No queda nada por cambiar. Ahora pruébalo en el juego: que un nombre exista no quiere decir que haga lo mismo.'))));
    const go = el('button', 'mini', tx('Try it in the game', 'Probarlo en el juego')); go.dataset.key = 'upd#test'; go.onclick = () => { UPD.close(); WS.show('test'); }; d.append(go); UPD.top.prepend(d);
  },

  // ---------------------------------------------------------------- which of the installed mods are behind
  list: null,
  STATES: [['🟢', 'Nothing to change: this game knows all it asks for', 'Nada que cambiar: este juego conoce todo lo que pide'], ['🟡', 'Changes that the Studio can write', 'Cambios que el Studio puede escribir'], ['🟠', 'Something by hand too', 'También algo a mano'], ['🔴', 'Its DLL asks for things that are gone: it needs its source code', 'Su DLL pide cosas que ya no están: hace falta su código']],
  state: (m) => m.dllsOk < m.dlls ? 3 : m.you ? 2 : m.sure + m.maybe ? 1 : 0,
  async mods() {
    if (UPD.busy || !S.ready) return null; UPD.close();
    const tx = UPD.tx, box = el('div', 'docbox updbox'), top = el('div', 'updtop'), q = el('input'), body = el('div', 'docbody'); q.type = 'text'; q.placeholder = tx('Look for a mod…', 'Buscar un mod…'); q.dataset.key = 'upd#search'; q.hidden = true; box.append(top, q, body);
    const p = { closed: Builder.modal('⏫ ' + tx('Mods that were left behind', 'Mods que se quedaron atrás'), box, [[tx('Close', 'Cerrar'), null]]) }; top.textContent = tx('Reading your installed mods…', 'Leyendo tus mods instalados…');
    UPD.busy = true; UPD.say = (d, n) => { top.textContent = tx(`Reading your installed mods… ${d} of ${n}`, `Leyendo tus mods instalados… ${d} de ${n}`); };
    try { const v = $('selVersion').value; if (UPD.list?.v !== v) UPD.list = { v, mods: await api.brain('updateList', {}) }; } catch (e) { top.textContent = e.message; return p; } finally { UPD.busy = false; UPD.say = null; }
    const all = UPD.list.mods.map(m => ({ ...m, st: UPD.state(m) })), v = UPD.list.v; q.hidden = false; top.innerHTML = '';
    top.append(el('div', '', tx(`${all.length} of your mods do not say that they work in RimWorld ${v}:`, `${all.length} de tus mods no dicen que funcionen en RimWorld ${v}:`)), ...UPD.STATES.map((s, k) => el('div', 'small', `${s[0]} ${all.filter(m => m.st === k).length} · ${tx(s[1], s[2])}`)), el('div', 'small dim', tx('The original is not touched: you get a copy with its own name. To give it to other people you need the permission of its author.', 'El original no se toca: tienes una copia con su propio nombre. Para dársela a otros necesitas el permiso de su autor.')));
    const draw = () => {
      body.innerHTML = ''; const s = q.value.trim().toLowerCase();
      for (const m of all.filter(m => !s || (m.name + ' ' + m.id).toLowerCase().includes(s)).sort((a, b) => a.st - b.st || a.name.localeCompare(b.name)).slice(0, 400)) {
        const r = el('div', 'docitem updmod'), b = el('button', 'mini', tx('Make my copy and update it', 'Hacer mi copia y actualizarla')); r.dataset.mod = m.id; b.dataset.key = 'upd#mod#' + m.id; b.onclick = () => UPD.take(m);
        const info = [`${m.from} → ${v}`, m.sure + m.maybe ? tx(`${m.sure + m.maybe} changes`, `${m.sure + m.maybe} cambios`) : '', m.you ? tx(`${m.you} by hand`, `${m.you} a mano`) : '', m.dlls ? `${m.dllsOk}/${m.dlls} DLL` : '', m.source ? tx('with its C#', 'con su C#') : ''].filter(Boolean).join(' · ');
        r.append(el('span', '', UPD.STATES[m.st][0]), UPD.html('span', 'updname', `<b>${esc(m.name)}</b> <span class="small dim">${esc(info)}</span>`), b); body.append(r);
      }
    };
    q.oninput = draw; draw(); return p;
  },
  async take(m) {
    UPD.close(); const x = (await api.brain('installedMods')).find(y => y.packageId === m.id); if (!x) return null;
    WS.show('home'); const made = await Home.branch(x); if (made) await UPD.open(); return made;
  },
};
