// DUPLICATE ("make another like this one") and RENAME EVERYWHERE (plan 3, M7 + M8).
// Duplicate copies the thing with what belongs to it (its bullet, its recipe, its helper parts), its pictures (so the copy can be
// repainted without touching the first one), its translations and the patches the Studio wrote for it.
// Rename changes the inside name (defName) in every def, patch, translation, story and work file of the project at once.
'use strict';

const DUPE = {
  re: (name) => new RegExp('(?<![\\w])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])', 'g'),
  /** The defs that belong to this one and that nothing else uses (the same ones "Delete" offers to take along). */
  async partsOf(n) {
    const mine = [...Overview.helperOwners(new Set())].filter(([, o]) => o && o.defName === n.defName).map(([h]) => h);
    for (const x of Overview.nodes) {
      if (x === n || mine.includes(x)) continue;
      if (x.kind === 'RecipeDef' && x.refs.includes(n.defName)) { const sp = await Builder.span(x); if (sp && new RegExp('<products>\\s*<' + n.defName + '>').test(sp.text.slice(sp.start, sp.end))) mine.push(x); }
      else if (n.refs.includes(x.defName) && Overview.group(x) === 'Projectiles') mine.push(x);
      // an animal and its kind (how it appears in the game) go together
      else if (x.kind === 'PawnKindDef' && n.kind === 'ThingDef' && x.refs.includes(n.defName)) { const sp = await Builder.span(x); if (sp && new RegExp('<race>\\s*' + n.defName + '\\s*</race>').test(sp.text.slice(sp.start, sp.end))) mine.push(x); }
      // the beam of its bullet, the state its bullet leaves: parts of its parts
      else if (x.defName.startsWith(n.defName) && x.defName !== n.defName && Overview.nodes.some(y => (y === n || mine.includes(y)) && y.refs.includes(x.defName))) mine.push(x);
    }
    const names = new Set([n.defName, ...mine.map(h => h.defName)]);
    return mine.filter(h => !Overview.nodes.some(x => !names.has(x.defName) && x.refs.includes(h.defName)));
  },
  /** old name -> new name, for the thing and its parts: "X_IronGun" -> "X_OakGun" makes "X_Bullet_IronGun" -> "X_Bullet_OakGun". */
  async names(n, parts, main) {
    const P = await Builder.prefix(), taken = new Set(Overview.nodes.map(x => x.defName)), core = (s) => s.startsWith(P + '_') ? s.slice(P.length + 1) : s, a = core(n.defName), b = core(main), map = new Map([[n.defName, main]]);
    taken.add(main);
    for (const x of parts) {
      let to = x.defName.includes(n.defName) ? x.defName.split(n.defName).join(main) : a.length > 2 && core(x.defName).includes(a) ? P + '_' + core(x.defName).split(a).join(b) : x.defName + '_' + b;
      for (let k = 2, base = to; taken.has(to); k++) to = base + Builder.nth(k);
      taken.add(to); map.set(x.defName, to);
    }
    return map;
  },
  // all names at once, so a new name is never changed twice
  swap(text, map) { const l = [...map.keys()].sort((x, y) => y.length - x.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return text.replace(new RegExp('(?<![\\w])(?:' + l.join('|') + ')(?![\\w])', 'g'), m => map.get(m)); },

  // ------------------------------------------------------------------------------------------------ pictures
  /** The picture files behind a path of the project: { files: [[from, to]], } or null when it is the game's. */
  async pictureFiles(path, to) {
    const T = S.project + '\\Textures\\', w = (p) => p.replace(/\//g, '\\'), dir = w(path).split('\\').slice(0, -1).join('\\'), name = path.split('/').pop(), out = [];
    // a folder of pictures (three amounts, several looks)
    for (const f of await api.list(T + w(path)).catch(() => [])) if (/\.(png|jpg|dds)$/i.test(f)) out.push([f, T + w(to) + f.slice((T + w(path)).length).replace(new RegExp('(\\\\)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[_.])'), '$1' + to.split('/').pop())]);
    const all = await api.list(T + dir).catch(() => []), start = (T + w(path)).toLowerCase();
    for (const f of all) { const low = f.toLowerCase(), rest = low.startsWith(start) ? f.slice(start.length) : null; if (rest !== null && /^(_(north|south|east|west|[a-z]+_(north|south|east|west)|[a-z]))?m?\.(png|jpg|dds)$/i.test(rest)) out.push([f, T + w(to) + rest]); }
    return out;
  },
  async copyPictures(xml, map, n, main) {
    const P = await Builder.prefix(), done = new Map(), core = (s) => s.startsWith(P + '_') ? s.slice(P.length + 1) : s, a = core(n.defName), b = core(main);
    for (const m of xml.matchAll(/>([\w\- ]+(?:\/[\w\- .]+)+)</g)) {
      const path = m[1]; if (done.has(path)) continue;
      const parts = path.split('/'), last = parts.pop();
      let nl = map.has(last) ? map.get(last) : last.includes(a) ? last.split(a).join(b) : `${last}_${b}`; const dir = parts.map(p => p === a ? b : p).join('/');
      const to = `${dir}/${nl}`, files = await DUPE.pictureFiles(path, to);
      done.set(path, files.length ? to : path);
      for (const [from, dest] of files) if (!(await api.exists(dest))) await api.writeBase64(dest, await api.readBase64(from));
      // the shapes it was made of: "Open its shapes" works for the copy too
      const sh = SPR.shapeFile(path); if (files.length && await api.exists(sh)) { try { const j = JSON.parse(await api.read(sh)); j.base = to; await api.write(SPR.shapeFile(to), JSON.stringify(j)); } catch (e) { } }
    }
    let out = xml; for (const [from, to] of done) if (to !== from) out = out.split('>' + from + '<').join('>' + to + '<');
    return out;
  },

  // ------------------------------------------------------------------------------------------------ duplicate
  /** o = { label, es, parts: [nodes], pictures } -> the new defName */
  async copy(n, o) {
    const P = await Builder.prefix(); let main = `${P}_${Builder.camel(o.label)}`; for (let k = 2, x = main; Overview.nodes.some(q => q.defName === main); k++) main = x + Builder.nth(k);
    const parts = o.parts || [], map = await DUPE.names(n, parts, main), old = n.label || '', byFile = new Map();
    for (const x of [n, ...parts]) {
      const sp = await Builder.span(x); if (!sp) continue;
      let xml = sp.text.slice(sp.start, sp.end);
      if (o.pictures !== false) xml = await DUPE.copyPictures(xml, map, n, main);
      xml = DUPE.swap(xml, map);
      // "iron gun" -> "oak gun" in its label, and in the labels of its parts ("iron gun bullet")
      if (old) xml = xml.replace(/<(label|labelShort|jobString|reportString)>([^<]*)<\//g, (m, tag, v) => `<${tag}>${v.split(Builder.xmlEsc(old)).join(Builder.xmlEsc(o.label))}</`);
      if (x === n) xml = xml.replace(/<label>[^<]*<\/label>/, `<label>${Builder.xmlEsc(o.label).replace(/\$/g, '$$$$')}</label>`);
      if (!byFile.has(x.file)) byFile.set(x.file, []); byFile.get(x.file).push('  ' + xml.trim());
    }
    for (const [file, defs] of byFile) { const tab = S.tabs.find(q => q.model && !q.readOnly && q.path.toLowerCase() === file.toLowerCase()), text = tab ? tab.model.getValue() : await api.read(file), at = text.lastIndexOf('</Defs>'); await Builder.writeText(text.slice(0, at).replace(/\s*$/, '\n\n') + defs.join('\n\n') + '\n\n' + text.slice(at), file); }
    // the patches and work files the Studio wrote only for it
    for (const [a, b] of map) for (const f of [`Patches\\MapGen_${a}.xml`, `Patches\\Biomes_${a}.xml`, `Patches\\Xenotypes_${a}.xml`, `Patches\\Look_${a}.xml`, `Art\\names\\${a}.json`]) { const from = `${S.project}\\${f}`; if (await api.exists(from)) await api.write(`${S.project}\\${f.replace(a, b)}`, DUPE.swap(await api.read(from), map)); }
    await DUPE.translations(map, n, old, o);
    for (const f of OvFolders.data.folders) if (f.defs.includes(n.defName)) { f.defs.push(...map.values()); await OvFolders.save(); }
    return main;
  },
  // the lines <X.label>…</X.label> of the first one, again for the copy
  async translations(map, n, old, o) {
    const files = new Set(); for (const a of map.keys()) for (const h of (await api.search(S.project + '\\Languages', '<' + a + '.', { cs: true })).hits || []) files.add(h.file);
    for (const f of files) {
      const text = await api.read(f), add = [], was = (text.match(new RegExp(`<${n.defName.replace(/\./g, '\\.')}\\.label>([^<]*)<`)) || [])[1], es = /Spanish/i.test(f) && o.es;
      for (const [a, b] of map) for (const m of text.matchAll(new RegExp(`^[ \\t]*<(${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(\\.[^\\s<>/]+)>([^<]*)</\\1\\2>`, 'gm'))) {
        let v = m[3]; if (es && was) v = v.split(was).join(Builder.xmlEsc(o.es)); if (es && a === n.defName && m[2] === '.label') v = Builder.xmlEsc(o.es);
        if (!text.includes(`<${b}${m[2]}>`)) add.push(`  <${b}${m[2]}>${v}</${b}${m[2]}>`);
      }
      const at = text.lastIndexOf('</LanguageData>'); if (add.length && at >= 0) await Builder.writeText(text.slice(0, at).replace(/\s*$/, '\n') + add.join('\n') + '\n' + text.slice(at), f);
    }
  },
  async spanishOf(def) { const h = ((await api.search(S.project + '\\Languages', `<${def}.label>`, { cs: true })).hits || []).find(x => /Spanish/i.test(x.file)); return h ? (h.text.match(/>([^<]*)</) || [])[1] || '' : ''; },
  // a free name made from the old one: "oak gun" -> "oak gun 2" -> "oak gun 3"
  nextLabel(s) { const m = /^(.*?)(?: (\d+))?$/.exec(s), have = new Set(Overview.nodes.map(x => (x.label || '').toLowerCase())); let k = +(m[2] || 1) + 1; while (have.has(`${m[1]} ${k}`.toLowerCase())) k++; return `${m[1]} ${k}`; },
  async ask(n) {
    const parts = await DUPE.partsOf(n), box = el('div'), lab = el('input'), es = el('input'), was = await DUPE.spanishOf(n.defName), ticks = [];
    lab.type = es.type = 'text'; lab.style.width = es.style.width = '100%'; lab.dataset.key = 'dup#label'; es.dataset.key = 'dup#es'; lab.value = DUPE.nextLabel(n.label || n.defName); es.value = was ? was + ' 2' : '';
    box.append(el('div', 'small', PX.tx('Name of the new one', 'Nombre del nuevo')), lab); if (was) box.append(el('div', 'small', PX.tx('Its Spanish name', 'Su nombre en español')), es);
    const tick = (text, key, on) => { const l = el('label', 'small'), c = PX.check(on, key, () => { }); l.style.display = 'block'; l.append(c, ' ' + text); box.appendChild(l); return c; };
    if (parts.length) { box.appendChild(el('div', 'small', PX.tx('Also a copy of its own:', 'También una copia propia de:'))); for (const p of parts) ticks.push([p, tick(`${p.label || p.defName} (${KindNames.tx(Overview.group(p))})`, 'dup#part#' + p.defName, true)]); }
    const pics = tick(PX.tx('its own copy of the pictures (to repaint them)', 'su propia copia de las imágenes (para repintarlas)'), 'dup#pics', true);
    const ok = await Builder.modal(PX.tx(`Another one like "${n.label || n.defName}"`, `Otro como "${n.label || n.defName}"`), box, [[PX.tx('Duplicate', 'Duplicar'), () => ({ label: lab.value.trim(), es: es.value.trim(), parts: ticks.filter(([, c]) => c.checked).map(([p]) => p), pictures: pics.checked }), 'primary'], [t('bld.cancel'), null]]);
    if (!ok || !ok.label) return null;
    return DUPE.run(n, ok);
  },
  async run(n, o) {
    const made = await Busy.around(PX.tx('Making the copy', 'Haciendo la copia'), () => Safety.step(PX.tx(`Duplicate ${n.label || n.defName}`, `Duplicar ${n.label || n.defName}`), () => DUPE.copy(n, o)));
    Overview.thumbs.clear(); await Builder.afterChange(made);
    $('stLibrary').textContent = PX.tx(`Made: ${o.label}. It shares nothing with the first one.`, `Hecho: ${o.label}. No comparte nada con el primero.`);
    return made;
  },

  // ------------------------------------------------------------------------------------------------ rename everywhere
  bad(name, n) { return !/^[A-Za-z][A-Za-z0-9_]*$/.test(name) ? PX.tx('Only letters (without accents), numbers and _, and a letter first.', 'Solo letras (sin tildes), números y _, y primero una letra.') : name !== n.defName && Overview.nodes.some(x => x.defName.toLowerCase() === name.toLowerCase()) ? PX.tx('Your mod already has one with that name.', 'Tu mod ya tiene uno con ese nombre.') : ''; },
  async places(names) { const out = new Map(); for (const a of names) for (const h of (await api.search(S.project, a, { cs: true, word: true, max: 5000 })).hits || []) out.set(h.file, (out.get(h.file) || 0) + 1); return out; },
  async rename(n, to, parts = []) {
    const map = await DUPE.names(n, parts, to), files = await DUPE.places(map.keys()); let count = 0;
    for (const [f, k] of files) {
      const tab = S.tabs.find(q => q.model && !q.readOnly && q.path.toLowerCase() === f.toLowerCase()), text = tab ? tab.model.getValue() : await api.read(f), next = DUPE.swap(text, map); if (next === text) continue;
      count += k; let file = f;
      // files named after it (Patches\Biomes_X.xml, Art\names\X.json) follow
      const base = f.split('\\').pop(), nb = base.replace(/^((?:MapGen|Biomes|Look|CreatureAI)_)?(\w+)(\.(?:xml|json))$/, (m, a, b, c) => map.has(b) ? (a || '') + map.get(b) + c : m);
      if (nb !== base) { file = f.slice(0, -base.length) + nb; await api.write(file, next); if (/\.xml$/i.test(f)) { if (tab && typeof closeTab === 'function') await closeTab(tab); await api.deleteFile(f); } } else await Builder.writeText(next, f);
    }
    for (const [a, b] of map) { const f = NameMaker.file(a); if (await api.exists(f) && !(await api.exists(NameMaker.file(b)))) await api.write(NameMaker.file(b), await api.read(f)); }
    for (const f of OvFolders.data.folders) f.defs = f.defs.map(d => map.get(d) || d); if (OvFolders.data.folders.length) await OvFolders.save();
    return { map, files: files.size, count };
  },
  async askRename(n) {
    const parts = await DUPE.partsOf(n), box = el('div'), i = el('input'), msg = el('div', 'small bad'), where = await DUPE.places([n.defName]); i.type = 'text'; i.value = n.defName; i.style.width = '100%'; i.dataset.key = 'ren#name'; msg.dataset.key = 'ren#msg'; i.oninput = () => { msg.textContent = DUPE.bad(i.value.trim(), n); };
    box.append(el('div', 'small', PX.tx('The inside name is the one the game uses. Players never see it; they see the name at the top of the panel.', 'El nombre interno es el que usa el juego. Los jugadores no lo ven; ven el nombre de arriba del panel.')), i, msg, el('div', 'small', PX.tx(`It will change in ${where.size} files: ${[...where.keys()].slice(0, 5).map(f => f.slice(S.project.length + 1)).join(', ')}${where.size > 5 ? '…' : ''}`, `Cambiará en ${where.size} archivos: ${[...where.keys()].slice(0, 5).map(f => f.slice(S.project.length + 1)).join(', ')}${where.size > 5 ? '…' : ''}`)));
    let c = null; if (parts.length) { const l = el('label', 'small'); l.style.display = 'block'; c = PX.check(true, 'ren#parts', () => { }); l.append(c, ' ' + PX.tx(`rename its parts to match (${parts.length})`, `renombrar también sus partes (${parts.length})`)); box.appendChild(l); }
    box.appendChild(el('div', 'small dim', PX.tx('In a saved game that already has it, the old one disappears: the game looks for the old name.', 'En una partida guardada que ya lo tenga, el viejo desaparece: el juego busca el nombre antiguo.')));
    const ok = await Builder.modal(PX.tx('Rename everywhere', 'Renombrar en todas partes'), box, [[PX.tx('Rename', 'Renombrar'), () => ({ to: i.value.trim(), parts: c?.checked }), 'primary'], [t('bld.cancel'), null]]);
    if (!ok || ok.to === n.defName) return null;
    if (DUPE.bad(ok.to, n)) { $('stLibrary').textContent = DUPE.bad(ok.to, n); return null; }
    return DUPE.runRename(n, ok.to, ok.parts ? parts : []);
  },
  async runRename(n, to, parts) {
    const r = await Busy.around(PX.tx('Renaming', 'Renombrando'), () => Safety.step(PX.tx(`Rename ${n.defName}`, `Renombrar ${n.defName}`), () => DUPE.rename(n, to, parts)));
    Builder.sel = null; await Builder.afterChange(to);
    $('stLibrary').textContent = PX.tx(`Renamed in ${r.files} files.`, `Renombrado en ${r.files} archivos.`);
    return to;
  },
  /** The two buttons of the panel's head. */
  buttons(acts, n) {
    const b = (text, key, tip, fn) => { const x = el('button', 'mini', text); x.dataset.key = key; x.title = tip; x.onclick = fn; acts.appendChild(x); };
    b('⧉ ' + PX.tx('Duplicate', 'Duplicar'), 'dup#open', PX.tx('make another one like this, with its bullet, recipe and pictures', 'hacer otro como este, con su bala, su receta y sus imágenes'), () => DUPE.ask(n));
    b(PX.tx('Rename', 'Renombrar'), 'ren#open', PX.tx('change its inside name in every file', 'cambiar su nombre interno en todos los archivos'), () => DUPE.askRename(n));
    if (n.defName && !n.isAbstract && TUNE.things().includes(n)) b('🎚 ' + PX.tx('Let players change it', 'Que se pueda ajustar'), 'tune#open', PX.tx('put its numbers in the options page of your mod (Options → Mod settings)', 'poner sus números en la página de opciones de tu mod (Opciones → Ajustes de mods)'), () => TUNE.from(n.defName));
  },
};
