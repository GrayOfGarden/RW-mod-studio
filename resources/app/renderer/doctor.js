// THE DOCTOR (plan 3, M3): everything that can be wrong with a mod in one list, the worst first: errors, C#, patches that hit nothing,
// other mods with the same names, pictures and sounds nobody uses, texts without translation, things nobody can make, the page of
// the mod (About) and what a public mod needs. Every line can be opened, and many can be repaired from here.
'use strict';

const DOC = {
  found: null, busy: false,
  tx: (en, es) => Builder.tx([en, es]),
  GROUPS: [['bad', '🔴', ['To repair: the game will complain', 'Para arreglar: el juego se quejará']], ['warn', '🟠', ['To look at: something may not work as you think', 'Para mirar: algo quizá no funcione como crees']], ['tip', '🔵', ['To finish: nothing breaks, but it is not ready to share', 'Para terminar: no rompe nada, pero no está listo para compartir']]],
  EULA: 'Portions of the materials used to create this content/mod are trademarks and/or copyrighted works of Ludeon Studios Inc. All rights reserved by Ludeon. This content/mod is not official and is not endorsed by Ludeon.',

  // ---------------------------------------------------------------- the texts of the mod: which pictures, sounds and words it names
  async texts() {
    const out = { words: new Set(), code: '', xml: '', keys: new Set() }, add = (s) => { s = s.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, ''); if (s && s.length < 300) out.words.add(s.toLowerCase()); };
    for (const f of await api.list(S.project, '.xml')) { if (/[\\/](Languages|About|Art)[\\/]/i.test(f.slice(S.project.length))) continue; const x = await api.read(f); out.xml += x; for (const m of x.replace(/<!--[\s\S]*?-->/g, '').matchAll(/>([^<>]+)</g)) add(m[1]); for (const m of x.matchAll(/="([^"]+)"/g)) add(m[1]); }
    for (const f of await api.list(S.project, '.cs')) { const x = await api.read(f); out.code += x; for (const m of x.matchAll(/"((?:[^"\\]|\\.)*)"/g)) add(m[1]); for (const m of x.matchAll(/"([\w.]+)"\s*\.\s*Translate\s*\(/g)) out.keys.add(m[1]); }
    return out;
  },
  // Things/Sword_north, Things/Hat_Thin_south, Things/Pile/a (a folder of variants), Things/Lamp_m (mask), Things/Meal_b (stack)
  used(rel, words) {
    let p = rel.replace(/\\/g, '/').replace(/\.\w+$/, '').toLowerCase(); const tries = new Set([p]); let q = p;
    for (let i = 0; i < 4; i++) { const n = q.replace(/(?:_[a-z0-9]+|(?<=_(?:north|south|east|west))m)$/i, ''); if (n === q) break; q = n; tries.add(q); }
    for (const x of [...tries]) { let d = x; while (d.includes('/')) { d = d.slice(0, d.lastIndexOf('/')); if (d.split('/').length > 1) tries.add(d); } }
    for (const x of tries) if (words.has(x)) return true; return false;
  },
  async take(files, sub) {      // out of the mod, into Art (which never goes to the game nor to the zip)
    return Safety.step(DOC.tx('Take out what is not used', 'Sacar lo que no se usa'), async () => { for (const f of files) { const rel = f.slice(S.project.length + 1); await api.writeBase64(`${S.project}\\Art\\Not used\\${rel}`, await api.readBase64(f)); await api.deleteFile(f); } if (typeof refreshTree === 'function') refreshTree(); });
  },

  // ---------------------------------------------------------------- the round
  async scan(say = () => { }) {
    const out = [], add = (level, id, en, es, more = {}) => out.push({ level, id, t: [en, es], ...more }), tx = DOC.tx; if (!S.project || !S.ready) return out;
    for (const tab of S.tabs) if (tab.dirty) await saveTab(tab); await Overview.refresh?.();
    const at = (f, l) => async () => { DOC.close(); if (/\.cs$/i.test(f)) return CODE.openOwn(f, l); WS.show('script'); await openFile(f, { line: l || 1 }); }, base = (f) => f.split(/[\\/]/).pop(), see = (n) => () => { DOC.close(); WS.show('overview'); return Builder.select(n.defName); }, named = (n) => `${n.label || n.defName} (${n.defName})`;
    const nodes = Overview.nodes.filter(n => !n.isAbstract);

    say(tx('Reading every file…', 'Leyendo todos los archivos…'));
    const r = await api.brain('checkProject'), all = (r?.files || []).flatMap(f => f.diags.map(d => ({ ...d, path: f.path }))), line = (d) => ({ text: `${base(d.path)}:${d.line} · ${diagText(d)}`, go: at(d.path, d.line) }), errs = all.filter(d => d.sev === 'error'), warns = all.filter(d => d.sev === 'warning');
    if (errs.length) add('bad', 'errors', `${errs.length} errors in the XML`, `${errs.length} errores en el XML`, { list: errs.map(line) });
    if (warns.length) add('warn', 'warnings', `${warns.length} warnings in the XML`, `${warns.length} avisos en el XML`, { list: warns.map(line) });

    const T = await DOC.texts();
    if ((await api.list(S.project + '\\Source', '.cs').catch(() => [])).length) {
      say(tx('Building your C#…', 'Compilando tu C#…')); const b = await CODE.build(true), list = (b?.list || []).filter(d => d.path);
      if (b?.used && b.errors) add('bad', 'code', `${b.errors} errors in your C#: the game uses the last DLL that worked`, `${b.errors} errores en tu C#: el juego usa la última DLL que funcionó`, { list: [...(b.problems || []).map(p => ({ text: p })), ...list.filter(d => d.sev === 'error').map(d => ({ text: `${base(d.path)}:${d.line} · ${d.msg}`, go: at(d.path, d.line) }))] });
      const w = list.filter(d => d.sev === 'warning'); if (w.length) add('warn', 'codewarn', `${w.length} warnings in your C#`, `${w.length} avisos en tu C#`, { list: w.map(d => ({ text: `${base(d.path)}:${d.line} · ${d.msg}`, go: at(d.path, d.line) })) });
      if (b?.skipped?.length) add('warn', 'skipped', `Your C# is not built for ${b.skipped.join(', ')}: its reference files are missing`, `Tu C# no está compilado para ${b.skipped.join(', ')}: faltan sus archivos de referencia`, { go: () => { DOC.close(); WS.show('test'); } });
    }

    // Multiplayer plays the same game on every computer: what comes out different on each one breaks it ("desync")
    const risky = [];
    for (const f of await api.list(S.project + '\\Source', '.cs').catch(() => [])) {
      const lines = (await api.read(f)).split('\n');
      lines.forEach((l, i) => {
        const c = l.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/, ''), why = /\bUnityEngine\.Random\.|\bnew (System\.)?Random\(\s*\)/.test(c) ? tx('use Rand of the game instead', 'usa Rand, el del juego') : /\bDateTime\.(Now|UtcNow)\b|\bTime\.(realtimeSinceStartup|time|deltaTime)\b/.test(c) ? tx('the clock of each computer is different: use Find.TickManager.TicksGame', 'el reloj de cada ordenador es distinto: usa Find.TickManager.TicksGame') : /\bGuid\.NewGuid\b/.test(c) ? tx('it is different on each computer', 'es distinto en cada ordenador') : null;
        if (why) risky.push({ text: `${base(f)}:${i + 1} · ${l.trim().slice(0, 90)} → ${why}`, go: at(f, i + 1) });
      });
    }
    if (risky.length) add('tip', 'multiplayer', `${risky.length} lines of your C# may break games with the Multiplayer mod (fine if they only draw things)`, `${risky.length} líneas de tu C# pueden romper partidas con el mod Multiplayer (no importa si solo dibujan)`, { list: risky });

    const patches = (await api.list(S.project, '.xml')).filter(f => /[\\/]Patches[\\/]/i.test(f)); let k = 0; const dead = [], about0 = await api.read(S.project + '\\About\\About.xml').catch(() => '');
    for (const f of patches) {
      say(tx(`Trying the patches… ${++k} of ${patches.length}`, `Probando los parches… ${k} de ${patches.length}`)); const text = await api.read(f); let p; try { p = await api.brain('patchTest', { text, full: false }); } catch (e) { continue; } if (p.error) continue;
      const walk = (l, quiet) => { for (const o of l || []) { const q = quiet || /FindMod|Conditional|Sequence/.test(o.cls || ''); if (!o.ok && o.hits === 0 && o.xpath && !/Conditional/.test(o.cls || '')) { const i = text.indexOf(o.xpath); dead.push({ text: `${base(f)} · ${o.xpath}`, go: at(f, i < 0 ? 1 : text.slice(0, i).split('\n').length), quiet }); } walk(o.children, q); } }; walk(p.ops, false);
    }
    if (dead.length) add(dead.some(d => !d.quiet) ? 'bad' : 'warn', 'patches', `${dead.length} patches that hit nothing: they do not do anything`, `${dead.length} parches que no aciertan nada: no hacen nada`, { list: dead });

    say(tx('Looking at the other mods…', 'Mirando los otros mods…'));
    const c = await api.brain('conflicts', {}).catch(() => null), same = (c?.same || []).filter(x => !x.official), patched = new Set(patches.length ? [] : []);
    if (same.length) add('warn', 'same', `${same.length} names that another of your mods also uses: only the last one loaded stays`, `${same.length} nombres que también usa otro de tus mods: solo queda el último que se carga`, { list: same.map(x => { const n = nodes.find(q => q.defName === x.defName); return { text: `${x.defName} · ${x.mod}`, go: n && see(n) }; }) });
    const over = (c?.same || []).filter(x => x.official); if (over.length) add('warn', 'replaces', `${over.length} things that replace one of the game whole (a patch would be gentler)`, `${over.length} cosas que sustituyen enteras a una del juego (un parche sería más suave)`, { list: over.map(x => { const n = nodes.find(q => q.defName === x.defName); return { text: x.defName, go: n && see(n) }; }) });

    say(tx('Looking at pictures and sounds…', 'Mirando imágenes y sonidos…'));
    const pics = (await api.list(S.project + '\\Textures').catch(() => [])).filter(f => /\.(png|jpg|jpeg|dds)$/i.test(f)), snd = (await api.list(S.project + '\\Sounds').catch(() => [])).filter(f => /\.(ogg|wav|mp3)$/i.test(f)), cut = (f, d) => f.slice((S.project + d).length + 1);
    for (const [files, d, en, es] of [[pics, '\\Textures', 'pictures', 'imágenes'], [snd, '\\Sounds', 'sounds', 'sonidos']]) { const no = files.filter(f => !DOC.used(cut(f, d), T.words)); if (no.length) add('tip', 'unused' + d.slice(1), `${no.length} ${en} that nothing uses: they only make the mod heavier`, `${no.length} ${es} que nada usa: solo hacen el mod más pesado`, { list: no.map(f => ({ text: cut(f, d), show: f })), fix: [['Take them out (into the folder Art\\Not used)', 'Sacarlas del mod (a la carpeta Art\\Not used)'], () => DOC.take(no)] }); }
    const nopic = nodes.filter(n => document.querySelector(`.ovcard[data-def="${CSS.escape(n.defName)}"]`)?.dataset.nopic); if (nopic.length) add('warn', 'nopic', `${nopic.length} things without a picture`, `${nopic.length} cosas sin imagen`, { list: nopic.map(n => ({ text: named(n), go: see(n) })), lesson: 'picture' });

    say(tx('Looking at the texts…', 'Mirando los textos…')); const rows = await Translate.collect().catch(() => []), langs = [...new Set((await api.list(S.project + '\\Languages', '.xml').catch(() => [])).map(f => cut(f, '\\Languages').split('\\')[0]))].filter(l => !/^English$/i.test(l)), was = Translate.lang;
    if (rows.length && !langs.length) add('tip', 'onelang', `It is only in one language (${rows.length} texts)`, `Está en un solo idioma (${rows.length} textos)`, { go: () => { DOC.close(); WS.show('translate'); } });
    try { for (const l of langs) { Translate.lang = l; const have = await Translate.existing(), miss = rows.filter(x => !(have.get(x.key) ?? have.get(x.old) ?? '').trim()), live = new Set(rows.flatMap(x => [x.key, x.old])), old = [...have.keys()].filter(x => !live.has(x) && !nodes.some(n => x.startsWith(n.defName + '.'))), go = () => { DOC.close(); Translate.lang = l; Translate.rows = []; WS.show('translate'); }; if (miss.length && miss.length < rows.length) add('tip', 'miss-' + l, `${l.split(' ')[0]}: ${miss.length} of ${rows.length} texts are not translated`, `${l.split(' ')[0]}: ${miss.length} de ${rows.length} textos sin traducir`, { list: miss.map(x => ({ text: `${x.key} · ${x.en.slice(0, 90)}`, go })) }); if (old.length) add('tip', 'old-' + l, `${l.split(' ')[0]}: ${old.length} translations of things that are not in the mod any more`, `${l.split(' ')[0]}: ${old.length} traducciones de cosas que ya no están en el mod`, { list: old.map(x => ({ text: x, go })) }); } } finally { Translate.lang = was; }
    if (T.keys.size) { const kd = new Set(); for (const f of await api.list(S.project + '\\Languages\\English', '.xml').catch(() => [])) for (const m of (await api.read(f)).matchAll(/<([\w.]+)>/g)) kd.add(m[1]); const gone = [...T.keys].filter(x => !kd.has(x)); if (gone.length) add('warn', 'keyed', `${gone.length} texts your C# asks for with Translate() and that no Languages\\English\\Keyed file has`, `${gone.length} textos que tu C# pide con Translate() y que no están en ningún archivo de Languages\\English\\Keyed`, { list: gone.map(x => ({ text: x })) }); }

    // things that are there but cannot be reached, or say nothing
    const seen = /^(ThingDef|FactionDef|ResearchProjectDef|AbilityDef|GeneDef|XenotypeDef)$/, bare = [], blunt = []; for (const n of nodes.filter(x => seen.test(x.kind) && Overview.group(x) !== 'Projectiles')) { const sp = await Builder.span(n); if (!sp) continue; const x = sp.text.slice(sp.start, sp.end); if (!/<description>\s*[^<\s]/.test(x)) bare.push(n); if (Overview.group(n) === 'Weapons' && !/<recipeMaker|<costList|<costStuffCount/.test(x) && !Overview.nodes.some(q => q !== n && q.refs?.includes(n.defName))) blunt.push(n); }
    if (bare.length) add('tip', 'nodesc', `${bare.length} things without a description`, `${bare.length} cosas sin descripción`, { list: bare.map(n => ({ text: named(n), go: see(n) })) });
    if (blunt.length) add('tip', 'norecipe', `${blunt.length} weapons that nobody can make and nobody carries`, `${blunt.length} armas que nadie puede fabricar ni lleva nadie`, { list: blunt.map(n => ({ text: named(n), go: see(n) })) });
    const orphan = nodes.filter(n => n.kind === 'ResearchProjectDef' && !Overview.nodes.some(x => x !== n && x.refs?.includes(n.defName))); if (orphan.length) add('tip', 'research', `${orphan.length} researches that unlock nothing`, `${orphan.length} investigaciones que no desbloquean nada`, { list: orphan.map(n => ({ text: named(n), go: see(n) })) });

    // the page of the mod
    say(tx('Looking at the page of the mod…', 'Mirando la página del mod…')); const af = S.project + '\\About\\About.xml', open = at(af, 1), tag = (x) => (new RegExp(`<${x}>([\\s\\S]*?)</${x}>`).exec(about0.replace(/<modDependencies>[\s\S]*?<\/modDependencies>/g, '')) || ['', ''])[1].trim();
    if (!PIP.described(about0)) add('tip', 'about', 'The mod has no real description', 'El mod no tiene una descripción de verdad', { go: open, lesson: 'share' });
    const vers = [...tag('supportedVersions').matchAll(/<li>\s*([\d.]+)/g)].map(m => m[1]); if (!vers.length) add('bad', 'versions', 'About.xml does not say for which versions of the game it is', 'About.xml no dice para qué versiones del juego es', { go: open });
    for (const d of await api.tree(S.project).catch(() => [])) if (d.dir && /^1\.\d$/.test(d.name) && vers.length && !vers.includes(d.name)) add('warn', 'folder-' + d.name, `There is a folder ${d.name}, but About.xml does not say the mod is for ${d.name}`, `Hay una carpeta ${d.name}, pero About.xml no dice que el mod sea para ${d.name}`, { go: open });
    const dlls = (await api.list(S.project, '.dll').catch(() => [])).filter(f => /[\\/]Assemblies[\\/](0Harmony|UnityEngine|Assembly-CSharp)[^\\/]*\.dll$/i.test(f) && !/[\\/]Art[\\/]/i.test(f.slice(S.project.length)));
    if (dlls.length) add('warn', 'library', `${dlls.length} DLLs that must not travel inside a mod: Harmony, Unity or the game itself (two copies fight)`, `${dlls.length} DLL que no deben viajar dentro de un mod: Harmony, Unity o el propio juego (dos copias se pelean)`, { list: dlls.map(f => ({ text: f.slice(S.project.length + 1), show: f })), fix: [['Take them out, and ask for the Harmony mod', 'Sacarlas, y pedir el mod de Harmony'], () => Safety.step(tx('Take out the DLLs', 'Sacar las DLL'), async () => { for (const f of dlls) { await api.writeBase64(`${S.project}\\Art\\Not used\\${f.slice(S.project.length + 1)}`, await api.readBase64(f)); await api.deleteFile(f); } if (dlls.some(f => /0Harmony/i.test(f))) await MOUNTS.setHarmony(true); })] });
    const game = $('selVersion').value; if (vers.length && !vers.includes(game)) add('tip', 'oldgame', `The mod does not say that it works in RimWorld ${game}`, `El mod no dice que funcione en RimWorld ${game}`, { go: () => { DOC.close(); UPD.open(); } });
    if (/using HarmonyLib;/.test(T.code) && !/brrainz\.harmony/i.test(about0)) add('bad', 'harmony', 'Your C# uses Harmony, and About.xml does not ask for it', 'Tu C# usa Harmony, y About.xml no lo pide', { fix: [['Add it to About.xml', 'Añadirlo a About.xml'], () => MOUNTS.setHarmony(true)] });
    const pv = S.project + '\\About\\Preview.png'; if (!(await api.exists(pv))) add('tip', 'cover', 'No cover for the Workshop (About\\Preview.png)', 'Sin portada para la Workshop (About\\Preview.png)', { lesson: 'share' }); else { const b = (await api.readBase64(pv)).length * 0.75; if (b > 1e6) add('warn', 'coverbig', `The cover weighs ${(b / 1e6).toFixed(1)} MB: Steam wants less than 1 MB`, `La portada pesa ${(b / 1e6).toFixed(1)} MB: Steam quiere menos de 1 MB`, { show: pv }); }
    if (!/not (official|endorsed)[\s\S]{0,60}Ludeon|endorsed by Ludeon/i.test(about0)) add('tip', 'eula', 'The licence of RimWorld asks every mod that is shared to say that it is not official', 'La licencia de RimWorld pide que todo mod que se comparte diga que no es oficial', { fix: [['Add the sentence to the description', 'Añadir la frase a la descripción'], async () => { const x = await api.read(af); await Safety.step('EULA', async () => { await Builder.writeText(/<description>/.test(x) ? x.replace(/\s*<\/description>/, () => `\n\n${DOC.EULA}</description>`) : x.replace('</ModMetaData>', () => `  <description>${DOC.EULA}</description>\n</ModMetaData>`), af); }); }] });
    const P = await Builder.prefix().catch(() => ''), short = nodes.filter(n => P && !n.defName.includes('_') && !n.defName.toLowerCase().startsWith(P.toLowerCase())); if (short.length) add('tip', 'prefix', `${short.length} names without a prefix of yours (${P}_…): another mod could have the same`, `${short.length} nombres sin un prefijo tuyo (${P}_…): otro mod podría tener el mismo`, { list: short.map(n => ({ text: named(n), go: see(n) })) });
    return out.sort((a, b) => DOC.GROUPS.findIndex(g => g[0] === a.level) - DOC.GROUPS.findIndex(g => g[0] === b.level));
  },

  // ---------------------------------------------------------------- the window
  count: (s) => s.replace(/^(\d+) (\S)(.*)$/s, (m, n, a, b) => `${a.toUpperCase()}${b} (${n})`),     // "3 things without…" -> "Things without… (3)"
  close() { document.querySelector('.bmodal .docbox')?.closest('.bmodal')?.remove(); },
  async open() {
    if (DOC.busy) return; if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return; } DOC.close(); const box = el('div', 'docbox'), body = el('div', 'docbody'), top = el('div', 'small'); box.append(top, body);
    const p = Builder.modal('🩺 ' + DOC.tx('The doctor', 'El doctor'), box, [[DOC.tx('Close', 'Cerrar'), null]]); await DOC.run(top, body); return p;
  },
  async run(top, body) {
    DOC.busy = true; body.innerHTML = ''; top.textContent = DOC.tx('Looking…', 'Mirando…'); try { DOC.found = await DOC.scan(s => { top.textContent = s; }); } catch (e) { console.log('doctor ' + e.stack); top.textContent = e.message; DOC.busy = false; return; } DOC.busy = false; DOC.draw(top, body);
  },
  draw(top, body) {
    const f = DOC.found, n = (l) => f.filter(x => x.level === l).length, B = (label, key, fn, cls) => { const b = el('button', cls || 'mini', label); b.dataset.key = 'doc#' + key; b.onclick = fn; return b; }, again = () => DOC.run(top, body);
    top.innerHTML = ''; top.append(el('b', '', f.length ? DOC.GROUPS.filter(g => n(g[0])).map(g => `${g[1]} ${n(g[0])}`).join('   ') : '🟢 ' + DOC.tx('Your mod is healthy. Try it in the game!', 'Tu mod está sano. ¡Pruébalo en el juego!')), ' ', B(DOC.tx('Look again', 'Mirar otra vez'), 'again', again)); body.innerHTML = '';
    for (const [lv, icon, title] of DOC.GROUPS) {
      const l = f.filter(x => x.level === lv); if (!l.length) continue; body.append(el('h4', '', `${icon} ${Builder.tx(title)}`));
      for (const x of l) {
        const d = el('details', 'docitem'), s = el('summary', '', DOC.count(Builder.tx(x.t))); d.dataset.doc = x.id; d.open = lv === 'bad' && (x.list?.length || 0) < 12; d.append(s); const row = el('div', 'docrow');
        if (x.go) row.append(B(DOC.tx('Open it', 'Abrirlo'), 'go#' + x.id, () => x.go())); if (x.show) row.append(B(DOC.tx('Show the file', 'Ver el archivo'), 'show#' + x.id, () => api.showItem(x.show))); if (x.fix) row.append(B('🔧 ' + Builder.tx(x.fix[0]), 'fix#' + x.id, async (e) => { e.target.disabled = true; try { await x.fix[1](); } catch (err) { console.log('doctor fix ' + err.message); } await again(); })); if (x.lesson && PIP.lesson(x.lesson)) row.append(B(DOC.tx('Teach me', 'Enséñame'), 'learn#' + x.id, () => { DOC.close(); PIP.start(x.lesson); })); if (row.children.length) d.append(row);
        for (const i of (x.list || []).slice(0, 200)) { const r = el('div', 'docline' + (i.go || i.show ? ' go' : ''), i.text); if (i.go) r.onclick = i.go; else if (i.show) r.onclick = () => api.showItem(i.show); d.append(r); } if (x.list?.length > 200) d.append(el('div', 'small dim', '…')); body.append(d);
      }
    }
  },
};
