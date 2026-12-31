// Start screen (like Aseprite's home tab): new project from a starter, recent projects.
'use strict';
const Home = {
  inited: false,
  // starters that are a tool more than a file: the empty mod is made, and the tool opens
  THEN: { retexture: () => AddonUI.pickMod(), patch: () => AddonUI.pickMod(), csharp: () => { WS.show('code'); return CODE.create(); }, race: () => MAKER.open('race') },
  async render() {
    if (!Home.inited) await Home.init();
    Home.renderTemplates();
    Home.renderRecent();
    const tips = window.QA;
    const pick = tips[Math.floor(Date.now() / 86400000) % tips.length];
    const L = pick[S.lang] || pick.en;
    document.getElementById('hTip').innerHTML = `<b>${esc(t('home.tip'))}:</b> ${esc(L.q)}<div class="small" style="margin-top:6px">${L.a}</div>`;
  },
  async init() {
    Home.inited = true;
    Home.projectsDir = await api.projectsDir();
    const name = document.getElementById('hName'), pkg = document.getElementById('hPackage'), where = document.getElementById('hWhere');
    document.getElementById('hAuthor').value = S.settings.author || '';
    where.value = S.settings.projectsWhere || Home.projectsDir;
    document.getElementById('hDefault').onclick = () => { where.value = Home.projectsDir; };
    let pkgTouched = false;
    pkg.oninput = () => { pkgTouched = true; };
    name.oninput = () => { if (!pkgTouched) pkg.value = Home.packageFrom(document.getElementById('hAuthor').value, name.value); };
    document.getElementById('hAuthor').oninput = () => { if (!pkgTouched) pkg.value = Home.packageFrom(document.getElementById('hAuthor').value, name.value); };
    document.getElementById('hBrowse').onclick = async () => { const f = await api.openFolder(); if (f) where.value = f; };
  },
  packageFrom(author, name) {
    const clean = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
    return (clean(author) || 'me') + '.' + (clean(name) || 'mymod');
  },
  prefixFrom(name) {
    const words = (name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    let p = words.map(w => w[0].toUpperCase() + w.slice(1)).join('');
    if (!p || /^[0-9]/.test(p)) p = 'My' + p;
    return p.slice(0, 16);
  },
  // starters that begin with a mod the person has
  MODS: [
    { id: 'addon', icon: '🧩', t: ['Addon for a mod', 'Addon para un mod'], d: ['Choose one of your mods and add things to it, or change its things. The mod itself is not touched.', 'Elige uno de tus mods y añádele cosas, o cambia las suyas. El mod en sí no se toca.'], run: () => Home.addon() },
    { id: 'branch', icon: '🌿', key: 'home.branch', run: () => Home.pickBranch() },
    { id: 'behind', icon: '⏫', key: 'home.behind', run: () => UPD.mods() },
    { id: 'compat', icon: '⚖', t: ['Do two mods work together?', '¿Funcionan juntos dos mods?'], d: ['Choose two mods: I tell you what breaks between them, and I make the addon that fixes it.', 'Elige dos mods: te digo qué se rompe entre ellos, y hago el addon que lo arregla.'], run: () => COMPAT.open() },
    { id: 'same', icon: '🔗', t: ['One for several mods', 'Uno para varios mods'], d: ['Three mods with three coppers: make them one, and every recipe uses the same.', 'Tres mods con tres cobres: haz que sea uno, y que todas las recetas usen el mismo.'], run: () => Home.oneForAll() },
    { id: 'translate', icon: '🌐', t: ['Translate a mod', 'Traducir un mod'], d: ['Choose a mod: its texts next to yours, in a small mod of its own that works with the original.', 'Elige un mod: sus textos junto a los tuyos, en un mod pequeño aparte que funciona con el original.'], run: () => Home.translate() },
  ],
  renderTemplates() {
    const box = document.getElementById('hTemplates');
    box.innerHTML = '';
    const head = (en, es) => box.appendChild(el('h3', 'thead', Builder.tx([en, es])));
    const add = (id, icon, name, text, run) => {
      const card = document.createElement('div');
      card.className = 'tcard';
      card.dataset.id = id;
      card.innerHTML = `<div class="ti">${esc(icon)}</div><b>${esc(name)}</b><div class="td">${esc(text)}</div>`;
      card.onclick = run;
      box.appendChild(card);
    };
    const old = ['retexture', 'patch'], own = (tp) => { const L = tp[S.lang] || tp.en; add(tp.id, tp.icon, L[0], L[1], async () => { const made = await Home.create(tp); if (made && Home.THEN[tp.id]) await Home.THEN[tp.id](); }); };
    head('Something new', 'Algo nuevo');
    for (const tp of window.TEMPLATES) if (!old.includes(tp.id)) own(tp);
    head('With a mod you have', 'Con un mod que tienes');
    for (const m of Home.MODS) add(m.id, m.icon, m.key ? t(m.key) : Builder.tx(m.t), m.key ? t(m.key + 'Text') : Builder.tx(m.d), () => { if (!S.ready) { document.getElementById('hMsg').textContent = t('pip.building'); return null; } return m.run(); });
    for (const tp of window.TEMPLATES) if (old.includes(tp.id)) own(tp);
  },
  /** One of the installed mods. */
  async pickMod(title, o = {}) {
    if (!S.ready) { document.getElementById('hMsg').textContent = t('pip.building'); return null; }
    const mods = (await api.brain('installedMods').catch(() => [])).filter(m => !m.official && m.packageId !== o.not);
    const body = el('div', 'adpick');
    const q = el('input'); q.type = 'text'; q.placeholder = t('ad.search'); q.id = 'brSearch';
    const list = el('div', 'adlist');
    body.append(q, list);
    let chosen = null, resolve;
    const done = new Promise(r => resolve = r);
    const draw = () => {
      list.innerHTML = '';
      const s = q.value.trim().toLowerCase(), hit = mods.filter(m => !s || (m.name + ' ' + m.packageId).toLowerCase().includes(s));
      for (const m of hit.slice(0, 300)) {
        const it = el('div', 'aditem'); it.dataset.pkg = m.packageId;
        it.append(el('b', '', m.name), el('span', 'small dim', ' · ' + m.packageId + (m.active ? '' : ' · ' + t('ad.inactive')) + (m.license ? ' · ' + t('ad.hasLicense') : '')));
        it.onclick = () => { chosen = m; resolve(true); };
        list.appendChild(it);
      }
      if (!hit.length) list.appendChild(el('div', 'hint', t('ad.none')));
      if (hit.length > 300) list.appendChild(el('div', 'hint', Builder.tx([`${hit.length - 300} more: write a part of the name.`, `${hit.length - 300} más: escribe una parte del nombre.`])));
    };
    q.oninput = draw; draw(); setTimeout(() => q.focus(), 50);
    const modal = Builder.modal(title, body, [[t('bld.cancel'), null]]);
    await Promise.race([done, modal]);
    body.closest('.bmodal')?.remove();      // only this window: another one can be open under it
    return chosen;
  },
  async pickBranch() { const m = await Home.pickMod(t('home.branchPick')); return m ? Home.branch(m) : null; },
  /** An empty project with the name the person wrote, or with this one (and a number if there is one already). */
  async auto(name, desc) {
    const box = document.getElementById('hName'), had = box.value.trim(), set = (v) => { box.value = v; box.dispatchEvent(new Event('input')); }, where = document.getElementById('hWhere').value.replace(/[\\/]+$/, '');
    const clean = (s) => s.replace(/[<>:"/\\|?*]+/g, '').trim(); let n = had || name;
    if (!had) for (let k = 2; await api.exists(where + '\\' + clean(n)) && !(await api.isEmptyDir(where + '\\' + clean(n))); k++) n = `${name} ${k}`;
    set(n); const made = await Home.create(window.TEMPLATES.find(x => x.id === 'blank'), desc); if (!had) set(''); return made;
  },
  async addon() {
    const m = await Home.pickMod(Builder.tx(['Which mod is the addon for?', '¿Para qué mod es el addon?'])); if (!m) return null;
    const how = await Builder.modal(t('ad.howTitle', { mod: m.name }), el('div', 'small', t('ad.howText')), [[t('ad.needed'), 'needed', 'primary'], [t('ad.optional'), 'optional'], [t('bld.cancel'), null]]); if (!how) return null;
    const made = await Home.auto(Builder.tx([`${m.name} addon`, `Addon de ${m.name}`]), Builder.tx([`An addon for "${m.name}".`, `Un addon para "${m.name}".`])); if (!made) return null;
    await AddonUI.addMod(m, how === 'optional'); return made;
  },
  async oneForAll() {
    const mods = await SAME.pickMods([]); if (!mods) return null; if (mods.length < 2) { document.getElementById('hMsg').textContent = Builder.tx(['Tick two mods or more.', 'Marca dos mods o más.']); return null; }
    const all = await api.brain('installedMods').catch(() => []), l = mods.map(p => all.find(m => m.packageId === p)).filter(Boolean), names = l.slice(0, 3).map(m => m.name.slice(0, 24)).join(', ') + (l.length > 3 ? '…' : '');
    const made = await Home.auto(Builder.tx([`One for all - ${names}`, `Uno para todos - ${names}`]), Builder.tx([`The same materials for: ${l.map(m => m.name).join(', ')}.`, `Los mismos materiales para: ${l.map(m => m.name).join(', ')}.`])); if (!made) return null;
    for (const m of l) await AddonUI.addMod(m, true); await SAME.open(); return made;
  },
  async translate() {
    const m = await Home.pickMod(Builder.tx(['Which mod do you want to translate?', '¿Qué mod quieres traducir?'])); if (!m) return null;
    const made = await Home.auto(Builder.tx([`${m.name} translation`, `Traducción de ${m.name}`]), Builder.tx([`A translation of "${m.name}".`, `Una traducción de "${m.name}".`])); if (!made) return null;
    await AddonUI.addMod(m, false); Translate.of = m.packageId; Translate.ofFor = S.project; WS.show('translate'); return made;
  },
  // Copies the mod into a new project: its own name and packageId, no Workshop id (a new upload), "based on"
  // credit in the description, and incompatibleWith the original so both are never on at once.
  async branch(m) {
    const msg = document.getElementById('hMsg');
    const author = document.getElementById('hAuthor').value.trim() || 'me';
    let name = document.getElementById('hName').value.trim();
    if (!name) name = m.name + ' (' + t('home.branchWord') + ')';
    const pkg = document.getElementById('hPackage').value.trim() || Home.packageFrom(author, name);
    const folder = document.getElementById('hWhere').value.replace(/[\\/]+$/, '') + '\\' + name.replace(/[<>:"/\\|?*]+/g, '').trim();
    if (await api.exists(folder) && !(await api.isEmptyDir(folder))) { msg.textContent = t('home.exists'); return null; }
    const r = await api.copyDir(m.folder, folder);
    if (r.error) { msg.textContent = t('home.exists'); return null; }
    const aboutPath = folder + '\\About\\About.xml';
    let about = await api.read(aboutPath);
    const x = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const origAuthor = (/<author>([^<]*)<\/author>/.exec(about) || [])[1] || (/<authors>\s*<li>([^<]*)<\/li>/.exec(about) || [])[1] || '?';
    about = about.replace(/<name>[^<]*<\/name>/, `<name>${x(name)}</name>`)
      // only the mod's own packageId (the one equal to the original's): dependencies have packageIds too, often before it
      .replace(new RegExp(`<packageId>\\s*${m.packageId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</packageId>`, 'i'), `<packageId>${pkg}</packageId>`)
      .replace(/<author>[^<]*<\/author>/, `<author>${x(author)}</author>`);
    const credit = t('home.branchCredit', { mod: m.name, author: origAuthor });
    about = /<description>/.test(about) ? about.replace(/<description>/, `<description>${x(credit)}\n\n`) : about.replace('</ModMetaData>', `  <description>${x(credit)}</description>\n</ModMetaData>`);
    if (!new RegExp(`<incompatibleWith>[\\s\\S]*${m.packageId.replace(/\./g, '\\.')}`, 'i').test(about))
      about = about.includes('</incompatibleWith>') ? about.replace('</incompatibleWith>', `    <li>${m.packageId}</li>\n  </incompatibleWith>`) : about.replace('</ModMetaData>', `  <incompatibleWith>\n    <li>${m.packageId}</li>\n  </incompatibleWith>\n</ModMetaData>`);
    await api.write(aboutPath, about);
    // (the copy leaves out About/PublishedFileId.txt: the Workshop id belongs to the original, a branch is a new upload)
    await api.setSettings({ author, projectsWhere: document.getElementById('hWhere').value });
    msg.textContent = t('home.branchDone', { name, files: r.files }) + ' ' + t(m.license ? 'home.branchLicense' : 'home.branchNoLicense');
    await openProject(folder);
    return folder;
  },
  renderRecent() {
    const box = document.getElementById('hRecent');
    box.innerHTML = '';
    const list = S.settings.recent || [];
    if (!list.length) { box.innerHTML = `<div class="hint">${esc(t('home.noRecent'))}</div>`; return; }
    for (const r of list) {
      const row = document.createElement('div');
      row.className = 'rcard';
      const d = new Date(r.opened);
      row.innerHTML = `<div><div class="rn">${esc(r.name)}</div><div class="rp">${esc(r.path)}</div><div class="small">${esc(t('home.opened', { d: d.toLocaleDateString() + ' ' + d.toLocaleTimeString().slice(0, 5) }))}${r.versions && r.versions.length ? ' · ' + esc(r.versions.join(', ')) : ''}</div></div><span class="rx" title="${esc(t('home.remove'))}">×</span>`;
      row.onclick = async (e) => {
        if (e.target.classList.contains('rx')) {
          S.settings = await api.setSettings({ recent: list.filter(x => x !== r) });
          return Home.renderRecent();
        }
        if (!(await api.exists(r.path))) { row.querySelector('.small').textContent = t('home.missing'); return; }
        await openProject(r.path);
      };
      box.appendChild(row);
    }
  },
  async create(tp, desc) {
    const msg = document.getElementById('hMsg');
    const name = document.getElementById('hName').value.trim();
    const author = document.getElementById('hAuthor').value.trim() || 'me';
    const pkg = document.getElementById('hPackage').value.trim() || Home.packageFrom(author, name);
    const versions = [document.getElementById('hV16').checked ? '1.6' : null, document.getElementById('hV17').checked ? '1.7' : null].filter(Boolean);
    if (!name) { msg.textContent = t('home.needName'); return null; }
    if (!versions.length) { msg.textContent = t('home.needVersion'); return null; }
    const folderName = name.replace(/[<>:"/\\|?*]+/g, '').trim();
    const folder = document.getElementById('hWhere').value.replace(/[\\/]+$/, '') + '\\' + folderName;
    if (await api.exists(folder) && !(await api.isEmptyDir(folder))) { msg.textContent = t('home.exists'); return null; }
    const prefix = Home.prefixFrom(name);
    const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fill = (s) => s.replace(/\{\{PREFIX\}\}/g, prefix).replace(/\{\{NAME\}\}/g, xmlEsc(name)).replace(/\{\{AUTHOR\}\}/g, xmlEsc(author))
      .replace(/\{\{PACKAGEID\}\}/g, pkg).replace(/\{\{DESCRIPTION\}\}/g, xmlEsc(desc || t('home.defaultDesc')))
      .replace(/\{\{VERSIONS\}\}/g, versions.map(v => `    <li>${v}</li>`).join('\n'));
    await api.write(folder + '\\About\\About.xml', fill(window.TEMPLATE_ABOUT));
    for (const sub of ['Defs', 'Textures', 'Patches', 'Languages', 'Art']) await api.mkdir(folder + '\\' + sub);
    for (const [rel, text] of Object.entries(tp.files || {})) await api.write(folder + '\\' + rel.replace(/\//g, '\\'), fill(text));
    await api.setSettings({ author, projectsWhere: document.getElementById('hWhere').value });
    msg.textContent = t('home.created', { name });
    await openProject(folder);
    return folder;
  },
};
