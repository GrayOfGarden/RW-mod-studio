// BRING A THING FROM ANOTHER OF YOUR PROJECTS (plan 3, M9). It takes the things you tick and what they need: their bullets, recipes, parents,
// pictures, sounds, translations and the patches that speak only of them. Everything gets the name of this mod (Old_Sword -> New_Sword),
// because two mods with the same inside name erase each other in the game. The other project is only read.
'use strict';

const BRING = {
  tx: (en, es) => PX.tx(en, es), esc: (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),

  /** The defs of a file as raw text: every child of <Defs>, with the comment just above it. */
  split(text) {
    const open = /<Defs\b[^>]*>/.exec(text.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length))), out = []; if (!open) return out;
    const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/([\w.\-]+)\s*>|<([\w.\-]+)(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*?)?(\/?)>/g; re.lastIndex = open.index + open[0].length;
    let m, depth = 0, start = -1, kind = '', note = -1, noteEnd = 0;
    while ((m = re.exec(text))) {
      if (m[0].startsWith('<!')) { if (!depth && m[0][2] === '-') { if (note < 0 || /\S/.test(text.slice(noteEnd, m.index))) note = m.index; noteEnd = re.lastIndex; } continue; }
      if (m[1]) { if (!depth) break; depth--; if (!depth) { out.push({ kind, xml: text.slice(start, re.lastIndex), note: note >= 0 ? text.slice(note, noteEnd) : '' }); note = -1; } continue; }
      if (!depth) { start = m.index; kind = m[2]; if (m[3]) { out.push({ kind, xml: m[0], note: '' }); note = -1; continue; } }
      if (!m[3]) depth++;
    }
    return out;
  },

  /** What another project has: { folder, name, defs: Map(name -> def), ns: its Studio namespaces, classes: its own C# }. Nothing is changed there. */
  async open(folder) {
    const src = { folder, defs: new Map(), classes: [], files: await api.list(folder, '.xml').catch(() => []) }, rel = (f) => f.slice(folder.length + 1), about = await api.read(folder + '\\About\\About.xml').catch(() => '');
    src.name = (/<name>([^<]*)</.exec(about) || [])[1] || folder.split('\\').pop(); src.needs = [...(/<modDependencies>([\s\S]*?)<\/modDependencies>/.exec(about) || ['', ''])[1].matchAll(/<packageId>\s*([^<\s]+)/g)].map(m => m[1]);
    // a def that is in the folders of two versions counts once, the newest wins
    for (const f of src.files.filter(f => /(^|\\)Defs\\/i.test(rel(f))).sort((a, b) => /^\d/.test(rel(a)) - /^\d/.test(rel(b)) || rel(a).localeCompare(rel(b), undefined, { numeric: true }))) for (const d of BRING.split(await api.read(f))) {
      const defName = (/<defName>\s*([^<\s]+)/.exec(d.xml) || [])[1], own = (/^<[^>]*?\sName\s*=\s*"([^"]+)"/.exec(d.xml) || [])[1], name = defName || own; if (!name) continue;
      src.defs.set(name, { ...d, name, own, abstract: /^<[^>]*?\sAbstract\s*=\s*"true"/i.test(d.xml), label: (/<label>([^<]*)</.exec(d.xml) || [])[1] || '', file: rel(f).replace(/^.*?(?=Defs\\)/i, '') });
    }
    const byOwn = new Map(); for (const d of src.defs.values()) if (d.own) byOwn.set(d.own, d.name);
    for (const d of src.defs.values()) { d.refs = new Set(); for (const m of d.xml.matchAll(/[A-Za-z_][\w.\-]*/g)) { const to = src.defs.has(m[0]) ? m[0] : byOwn.get(m[0]); if (to && to !== d.name) d.refs.add(to); } }
    for (const f of await api.list(folder + '\\Source', '.cs').catch(() => [])) for (const m of (await api.read(f)).matchAll(/\bclass\s+([A-Za-z_]\w*)/g)) src.classes.push(m[1]);
    return src;
  },
  /** The ones ticked and everything they need, one inside another. */
  closure(src, names) { const all = new Set(), go = [...names]; while (go.length) { const n = go.pop(); if (all.has(n) || !src.defs.has(n)) continue; all.add(n); go.push(...src.defs.get(n).refs); } return all; },
  prefixOf(src) { const c = new Map(); for (const n of src.defs.keys()) { const m = /^([A-Za-z0-9]+)_/.exec(n); if (m) c.set(m[1], (c.get(m[1]) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; },

  /** Pictures (Textures) or sounds behind the paths of a text: copied, and the text with their new places. */
  async media(src, xml, from, to, done) {
    for (const m of xml.matchAll(/>\s*([\w\- ]+(?:\/[\w\- .()]+)+)\s*</g)) {
      const path = m[1].trim(); if (done.has(path)) continue; done.set(path, path);
      for (const root of ['Textures', 'Sounds']) {
        const files = (src.media[root] ||= (await api.list(`${src.folder}\\${root}`).catch(() => []))), base = `${src.folder}\\${root}\\`, low = path.replace(/\//g, '\\').toLowerCase();
        const mine = files.filter(f => { const r = f.slice(base.length).toLowerCase(); return r.startsWith(low + '\\') || r.startsWith(low) && /^(_(north|south|east|west|[a-z]+_(north|south|east|west)|[a-z]))?m?\.\w+$/.test(r.slice(low.length)); });
        if (!mine.length) continue;
        let next = path.split('/').map(p => p === from ? to : p).join('/'); const put = (p) => mine.map(f => [f, `${S.project}\\${root}\\${p.replace(/\//g, '\\')}${f.slice(base.length + path.length)}`]);
        const other = async (l) => { for (const [a, b] of l) if (await api.exists(b) && await api.readBase64(a) !== await api.readBase64(b)) return true; return false; };
        if (await other(put(next))) { next += '_' + (from || 'other'); for (let k = 2, x = next; await other(put(next)); k++) next = x + k; }   // this mod already has another picture there
        // inside a folder of pictures the files carry the name of the folder or their own: they stay as they are
        for (const [a, b] of put(next)) if (!(await api.exists(b))) { await api.writeBase64(b, await api.readBase64(a)); BRING.count.files++; }
        if (root === 'Textures') { const sh = `${src.folder}\\${SPR.shapeFile(path).slice(S.project.length + 1)}`; if (await api.exists(sh)) try { const j = JSON.parse(await api.read(sh)); j.base = next; await api.write(SPR.shapeFile(next), JSON.stringify(j)); } catch (e) { } }
        done.set(path, next); break;
      }
    }
    return xml.replace(/>(\s*)([\w\- ]+(?:\/[\w\- .()]+)+)(\s*)</g, (m, a, p, b) => done.has(p.trim()) ? `>${a}${done.get(p.trim())}${b}<` : m);
  },

  /** Brings the names (and what they need). -> { main, map, same, warn } */
  async bring(src, names) {
    const all = BRING.closure(src, names), from = BRING.prefixOf(src), to = await Builder.prefix(), taken = new Map(Overview.nodes.map(n => [n.defName, n])), map = new Map(), out = { same: [], warn: [] };
    if (from && from === to) out.warn.push(BRING.tx(`Both projects start their names with ${from}_: do not play with the two at once, or one hides the things of the other.`, `Los dos proyectos empiezan sus nombres por ${from}_: no juegues con los dos a la vez, o uno tapa las cosas del otro.`));
    src.media = {}; BRING.count = { files: 0 };
    const oldNs = new Set(); for (const n of all) for (const m of src.defs.get(n).xml.matchAll(/\b(RMS_\w+)\./g)) oldNs.add(m[1]); const ns = oldNs.size ? await StudioEventsUI.namespace() : '';
    const wish = (n) => from && n.startsWith(from + '_') ? to + n.slice(from.length) : n, all2 = new Set([...all].flatMap(n => [n, src.defs.get(n).own].filter(Boolean)));
    const swap = (s) => { let x = DUPE.swap(s, map); for (const o of oldNs) x = x.split(o + '.').join(ns + '.'); return x; };
    for (const n of all2) map.set(n, wish(n));
    // pictures first: the text of each def has to be final to know whether this mod already has the same one
    const done = new Map(), text = new Map(); for (const n of all) text.set(n, await BRING.media(src, src.defs.get(n).xml, from, to, done));
    const flat = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/> </g, '><').trim(), used = new Set(taken.keys());
    for (const n of all) {
      const d = src.defs.get(n), have = taken.get(map.get(n)); if (!have) { used.add(map.get(n)); continue; }
      const sp = await Builder.span(have); if (sp && flat(sp.text.slice(sp.start, sp.end)) === flat(swap(text.get(n)))) { out.same.push(n); continue; }
      let to2 = map.get(n); for (let k = 2, b = to2; used.has(to2); k++) to2 = b + Builder.nth(k); used.add(to2); map.set(n, to2); if (d.own === n) map.set(d.own, to2);
    }
    // files: each def goes to the file with the same name
    const byFile = new Map(); for (const n of all) { if (out.same.includes(n)) continue; const d = src.defs.get(n); if (!byFile.has(d.file)) byFile.set(d.file, []); byFile.get(d.file).push('  ' + (d.note ? d.note + '\n  ' : '') + swap(text.get(n))); }
    for (const [f, defs] of byFile) await Builder.addDefs(f.replace(/^Defs\\/i, '').replace(/\.xml$/i, ''), defs);
    out.map = map; out.main = map.get(names[0]); out.made = all.size - out.same.length; await BRING.extras(src, all, all2, map, swap, out); out.ns = ns;
    return out;
  },
  /** Translations, patches, name lists; and what a person has to know. */
  async extras(src, all, all2, map, swap, out) {
    const rel = (f) => f.slice(src.folder.length + 1), word = (n) => new RegExp('(?<![\\w])' + BRING.esc(n) + '(?![\\w])'), others = [...src.defs.keys()].filter(n => !all2.has(n));
    for (const f of src.files.filter(f => /(^|\\)Languages\\.*\\DefInjected\\/i.test(rel(f)))) {
      const add = [...(await api.read(f)).matchAll(/^[ \t]*<([\w\-]+)(\.[^\s<>/]+)>([\s\S]*?)<\/\1\2>/gm)].filter(m => all.has(m[1]) && !out.same.includes(m[1])).map(m => `  <${map.get(m[1])}${m[2]}>${m[3]}</${map.get(m[1])}${m[2]}>`); if (!add.length) continue;
      const to = `${S.project}\\${swap(rel(f).replace(/^.*?(?=Languages\\)/i, ''))}`, old = await api.exists(to) ? await api.read(to) : '<?xml version="1.0" encoding="utf-8"?>\n<LanguageData>\n</LanguageData>\n', at = old.lastIndexOf('</LanguageData>'), fresh = add.filter(l => !old.includes(l.trim().split('>')[0] + '>'));
      if (fresh.length && at >= 0) await Builder.writeText(old.slice(0, at).replace(/\s*$/, '\n') + fresh.join('\n') + '\n' + old.slice(at), to);
    }
    for (const f of src.files.filter(f => /(^|\\)Patches\\/i.test(rel(f)))) {
      const text = await api.read(f); if (![...all2].some(n => word(n).test(text))) continue;
      const alien = others.filter(n => word(n).test(text)); if (alien.length) { out.warn.push(BRING.tx(`The patch ${rel(f)} speaks of these and of other things (${alien.slice(0, 3).join(', ')}): it was not brought.`, `El parche ${rel(f)} habla de estas y de otras cosas (${alien.slice(0, 3).join(', ')}): no se trajo.`)); continue; }
      const to = `${S.project}\\${[...map].sort((a, b) => b[0].length - a[0].length).reduce((s, [a, b]) => s.split(a).join(b), rel(f))}`, xml = swap(text);
      if (!(await api.exists(to))) await api.write(to, xml); else if (await api.read(to) !== xml) out.warn.push(BRING.tx(`This mod already has another patch called ${to.slice(S.project.length + 1)}: that one stays.`, `Este mod ya tiene otro parche llamado ${to.slice(S.project.length + 1)}: se queda ese.`));
    }
    for (const n of all) { const f = `${src.folder}\\Art\\names\\${n}.json`, to = `${S.project}\\Art\\names\\${map.get(n)}.json`; if (await api.exists(f) && !(await api.exists(to))) await api.write(to, swap(await api.read(f))); }
    const cs = src.classes.filter(c => [...all].some(n => new RegExp('[>".]' + BRING.esc(c) + '\\s*[<"]').test(src.defs.get(n).xml)));
    if (cs.length) out.warn.push(BRING.tx(`They use C# written in that project (${cs.join(', ')}). Classes are not brought: copy the file yourself, or take that part out.`, `Usan C# escrito en ese proyecto (${cs.join(', ')}). Las clases no se traen: copia tú el archivo, o quita esa parte.`));
    const about = (await api.read(S.project + '\\About\\About.xml').catch(() => '')).toLowerCase(), miss = src.needs.filter(p => !about.includes(p.toLowerCase()));
    if (miss.length) out.warn.push(BRING.tx(`That project needs ${miss.join(', ')} and this one does not. If what you brought uses it, add it in About.`, `Ese proyecto necesita ${miss.join(', ')} y este no. Si lo que trajiste lo usa, añádelo en Acerca de.`));
  },

  /** Your other projects: the recent ones, and the ones in the folder of projects. */
  async projects() {
    const l = [], add = async (p, name) => { if (!p || p.toLowerCase() === S.project.toLowerCase() || l.some(x => x.path.toLowerCase() === p.toLowerCase()) || !(await api.exists(p + '\\About\\About.xml'))) return; l.push({ path: p, name: name || p.split('\\').pop() }); };
    for (const r of S.settings.recent || []) await add(r.path, r.name);
    const dir = await api.projectsDir(); for (const f of await api.list(dir, '.xml').catch(() => [])) { const m = /^(.*)\\About\\About\.xml$/i.exec(f); if (m) await add(m[1]); }
    return l;
  },
  async ask() {
    if (!S.project) return null;
    const list = await BRING.projects(), box = el('div', 'bringbox'), sel = el('select'), find = el('input'), rows = el('div', 'bringrows'), msg = el('div', 'small'), ticked = new Set(); let src = null;
    sel.dataset.key = 'br#from'; find.dataset.key = 'br#find'; find.type = 'text'; find.placeholder = BRING.tx('search…', 'buscar…');
    if (!list.length) box.appendChild(el('div', 'small', BRING.tx('You have no other project yet.', 'Todavía no tienes otro proyecto.')));
    sel.append(new Option(BRING.tx('from which project?', '¿de qué proyecto?'), ''), ...list.map((p, i) => new Option(p.name, i)));
    const count = () => { const n = src ? BRING.closure(src, ticked).size - ticked.size : 0; msg.textContent = !ticked.size ? '' : BRING.tx(`${ticked.size} thing(s)${n ? `, and ${n} that they need (bullets, recipes, parents…)` : ''}.`, `${ticked.size} cosa(s)${n ? `, y ${n} que necesitan (balas, recetas, padres…)` : ''}.`); };
    const draw = () => {
      rows.innerHTML = ''; if (!src) return; const q = find.value.trim().toLowerCase(), all = [...src.defs.values()].filter(d => !d.abstract && (d.label || ticked.has(d.name) || q) && (d.name + ' ' + d.label).toLowerCase().includes(q));
      for (const d of all.slice(0, 300)) { const l = el('label', 'small'), c = PX.check(ticked.has(d.name), 'br#d#' + d.name, () => { c.checked ? ticked.add(d.name) : ticked.delete(d.name); count(); }); l.style.display = 'block'; l.append(c, ` ${d.label || d.name} `, el('span', 'dim', `${KindNames.tx(d.kind)} · ${d.name}`)); rows.appendChild(l); }
      if (!all.length) rows.appendChild(el('div', 'small dim', BRING.tx('nothing with that name', 'nada con ese nombre')));
    };
    find.oninput = draw; sel.onchange = async () => { ticked.clear(); src = null; count(); rows.textContent = '…'; if (sel.value !== '') src = await BRING.open(list[+sel.value].path); draw(); };
    if (list.length) box.append(sel, find, rows, msg); box.appendChild(el('div', 'small dim', BRING.tx('They are copied with the name of this mod. The other project is not touched.', 'Se copian con el nombre de este mod. El otro proyecto no se toca.')));
    const ok = await Builder.modal(BRING.tx('Bring things from another project', 'Traer cosas de otro proyecto'), box, [...(list.length ? [[BRING.tx('Bring them', 'Traerlas'), () => ({ names: [...ticked] }), 'primary']] : []), [t('bld.cancel'), null]]);
    return ok && src && ok.names.length ? BRING.run(src, ok.names) : null;
  },
  async run(src, names) {
    const r = await Busy.around(BRING.tx('Bringing things', 'Trayendo cosas'), () => Safety.step(BRING.tx(`Bring from ${src.name}`, `Traer de ${src.name}`), () => BRING.bring(src, names)));
    Overview.thumbs.clear(); await Builder.afterChange(r.main); if (r.ns) await StudioEventsUI.build();
    $('stLibrary').textContent = BRING.tx(`Brought from ${src.name}: ${r.made} thing(s), ${BRING.count.files} picture(s) and sounds${r.same.length ? `; ${r.same.length} were already here` : ''}.`, `Traído de ${src.name}: ${r.made} cosa(s), ${BRING.count.files} imagen(es) y sonidos${r.same.length ? `; ${r.same.length} ya estaban` : ''}.`);
    if (r.warn.length) { const b = el('div'); for (const w of r.warn) b.appendChild(el('p', 'small', w)); await Builder.modal(BRING.tx('Have a look at this', 'Mira esto'), b, [['OK', () => true, 'primary']]); }
    return r;
  },
};
document.getElementById('ovBring').onclick = () => BRING.ask();
