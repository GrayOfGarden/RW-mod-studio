// TOOLS: your mod's settings page (StudioSettingsDef) and key bindings with rules (KeyBindingDef + ModExtension_Events),
// runtime in brain/data/studioevents/Settings.cs; and "5. More tools" in the Test tab: Steam Workshop preparation, make it
// work in another game version, other mods that touch the same things (brain RPC conflicts), performance check.
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'modSettings', cat: 'ui', icon: '⚙', t: ['Settings page for your mod (Options → Mod settings)', 'Página de ajustes de tu mod (Opciones → Ajustes de mods)'],
    d: ['Switches and sliders players see in the game\'s options; they change the numbers of your things (damage, cost, hunger…), take a thing out of the game, or turn rules on and off.', 'Interruptores y deslizadores que los jugadores ven en las opciones; cambian los números de tus cosas (daño, coste, hambre…), quitan una cosa del juego o activan reglas.'],
    label: ['settings', 'ajustes'], file: 'Settings', xml: [`  <{NS}.StudioSettingsDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <settings>
      <li>
        <key>events</key>
        <label>Special events happen</label>
        <description>Turn off to stop this mod's events.</description>
        <kind>Switch</kind>
        <defaultValue>1</defaultValue>
      </li>
      <li>
        <key>chance</key>
        <label>How often</label>
        <kind>Slider</kind>
        <defaultValue>0.5</defaultValue>
        <min>0</min>
        <max>1</max>
      </li>
    </settings>
  </{NS}.StudioSettingsDef>`] },
  { id: 'keyBinding', cat: 'ui', icon: '⌨', t: ['Key that does something (key binding + rules)', 'Tecla que hace algo (atajo + reglas)'],
    d: ['A key players can press (and change in Controls): its rules run on the selected pawns or things.', 'Una tecla que los jugadores pueden pulsar (y cambiar en Controles): sus reglas se ejecutan sobre lo seleccionado.'],
    label: ['amber pulse', 'pulso ámbar'], file: 'Keys', xml: [`  <KeyBindingDef ParentName="GameKeyBinding">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <defaultKeyCodeA>Backslash</defaultKeyCodeA>
    <modExtensions>
      <li Class="{NS}.ModExtension_Events">
        <rules>
          <li>
            <on>KeyPressed</on>
            <actions>
              <li Class="{NS}.Action_Message">
                <text>{PAWN}: {L}!</text>
              </li>
            </actions>
          </li>
        </rules>
      </li>
    </modExtensions>
  </KeyBindingDef>`] },
);

const ToolsUI = {
  // ---- the settings page's own panel ----
  settingsCard: (card) => TUNE.card(card),      // tunerui.js

  // ---- "5. More tools" in the Test tab ----
  initTest() {
    const col = document.querySelector('#ws-test .testcol');
    if (!col || $('tTools')) return;
    const sec = el('section', 'tsec'); sec.id = 'tTools';
    sec.innerHTML = `<h3>${esc(t('tl.title'))}</h3>`;
    const b = (id, label, fn) => { const x = el('button', '', label); x.id = id; x.onclick = fn; return x; };
    const out = el('div', 'tout'); out.id = 'tToolsOut';
    const row = el('div', 'row2');
    row.append(b('tWorkshop', t('tl.workshop'), () => ToolsUI.workshop()), b('tUpdate', '⏫ ' + t('tl.update'), () => UPD.open()), b('tBehind', t('tl.behind'), () => UPD.mods()), b('tVersion', t('tl.version'), () => ToolsUI.newVersion()), b('tConflicts', t('tl.conflicts'), () => ToolsUI.conflicts()), b('tPerf', t('tl.perf'), () => ToolsUI.perf()), b('tCE', '🎯 ' + CE.tx('Works with Combat Extended', 'Funciona con Combat Extended'), () => CE.open()));
    sec.append(row, out);
    col.appendChild(sec);
  },
  show(html) { $('tToolsOut').innerHTML = html; },
  // Steam Workshop: what is ready, a Preview.png from any picture, and how to upload (the game's own uploader)
  async workshop() {
    if (!S.project) return ToolsUI.show(esc(t('ov.noProject')));
    const about = await api.read(S.project + '\\About\\About.xml').catch(() => '');
    const g = (n) => (new RegExp(`<${n}>([\\s\\S]*?)<\\/${n}>`).exec(about) || [])[1]?.trim() || '';
    const prev = S.project + '\\About\\Preview.png';
    const hasPrev = await api.exists(prev);
    let size = '';
    if (hasPrev) { const img = new Image(); img.src = 'data:image/png;base64,' + await api.readBase64(prev); await img.decode().catch(() => { }); size = `${img.width}×${img.height}`; }
    const items = [
      [!!g('name'), t('tl.wName', { v: g('name') })], [!!g('author'), t('tl.wAuthor', { v: g('author') })], [/^\w[\w.]*\.\w+$/.test(g('packageId')), t('tl.wPackage', { v: g('packageId') })],
      [g('description').length >= 40, t('tl.wDesc', { n: g('description').length })], [/<li>1\.\d<\/li>/.test(about), t('tl.wVersions')],
      [hasPrev, hasPrev ? t('tl.wPreview', { s: size }) : t('tl.wNoPreview')], [!(await api.exists(S.project + '\\About\\PublishedFileId.txt')) || true, t('tl.wId')],
    ];
    ToolsUI.show(`<ul class="tlist">${items.map(([ok, s]) => `<li class="${ok ? 'ok' : 'bad'}">${ok ? '✔' : '✖'} ${esc(s)}</li>`).join('')}</ul>
      <button id="tMakePreview" class="mini">${esc(t('tl.makePreview'))}</button><p class="small">${esc(t('tl.wHow'))}</p>`);
    $('tMakePreview').onclick = () => ToolsUI.makePreview();
  },
  // a 640×360 Preview.png from any picture (cropped to fill)
  async makePreview(file) {
    file = file || await api.openFileDialog({ filters: [{ name: t('fx.pictures'), extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }] });
    if (!file) return null;
    const ext = file.split('.').pop().toLowerCase();
    const img = await ArtFx.image(`data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,` + await api.readBase64(file));
    const c = ArtFx.canvas(640, 360), g = c.getContext('2d'), k = Math.max(640 / img.width, 360 / img.height);
    g.drawImage(img, (640 - img.width * k) / 2, (360 - img.height * k) / 2, img.width * k, img.height * k);
    await api.writeBase64(S.project + '\\About\\Preview.png', c.toDataURL('image/png').split(',')[1]);
    return ToolsUI.workshop();
  },
  // another game version: add it to About.xml, copy the newest version folder (if the mod has version folders), then check
  async newVersion(target) {
    if (!S.project) return ToolsUI.show(esc(t('ov.noProject')));
    if (!target) {
      const sel = el('select'); for (const v of ['1.5', '1.6', '1.7', '1.8']) sel.appendChild(opt(v, v)); sel.value = '1.7';
      const r = await Builder.modal(t('tl.version'), sel, [[t('tl.versionGo'), 'ok', 'primary'], [t('bld.cancel'), null]]);
      if (r !== 'ok') return null; target = sel.value;
    }
    await Safety.backup('version');
    const { done } = await ToolsUI.addVersion(target);
    ToolsUI.show(`<ul class="tlist">${(done.length ? done : [t('tl.vNothing', { v: target })]).map(s => `<li class="ok">✔ ${esc(s)}</li>`).join('')}</ul><p class="small">${esc(t('tl.vNext', { v: target }))}</p>`);
    return done;
  },
  // the version in About.xml, its folder and LoadFolders.xml; only = the mod is not for the older versions any more
  async addVersion(target, { only = false } = {}) {
    const aboutPath = S.project + '\\About\\About.xml';
    let about = await api.read(aboutPath);
    const olds0 = about;
    const done = [], files = [], block = `<supportedVersions>\n    <li>${target}</li>\n  </supportedVersions>`, put = async (x) => { if (x === about) return; about = x; await api.write(aboutPath, about); files.push(aboutPath); done.push(t('tl.vAbout', { v: target })); };
    if (!/<supportedVersions>[\s\S]*?<\/supportedVersions>/.test(about)) await put(about.replace('</ModMetaData>', `  ${block}\n</ModMetaData>`));
    else if (only) await put(about.replace(/<supportedVersions>[\s\S]*?<\/supportedVersions>/, block));
    else if (!new RegExp(`<li>\\s*${target.replace('.', '\\.')}\\s*</li>`).test(about)) await put(about.replace(/(<supportedVersions>)/, `$1\n    <li>${target}</li>`));
    const versions = (olds0.match(/<li>\s*(1\.\d)\s*<\/li>/g) || []).map(x => x.replace(/<\/?li>/g, '').trim()).filter(v => v !== target).sort();
    let from = null;
    for (const v of versions.reverse()) if (await api.exists(`${S.project}\\${v}`)) { from = v; break; }
    // a folder that only has the DLL the Studio built does not count as "already there"
    const has = (await api.list(`${S.project}\\${target}`).catch(() => [])).some(f => !/[\\/]Assemblies[\\/]/i.test(f));
    if (from && !has) { await api.copyDir(`${S.project}\\${from}`, `${S.project}\\${target}`, true); done.push(t('tl.vCopied', { a: from, b: target })); }
    const lf = S.project + '\\LoadFolders.xml';
    if (await api.exists(lf)) { let x = await api.read(lf); if (!x.includes(`<v${target}>`)) {
      // the same folders as the newest older version (Common, the ones for other mods...), with its own folder instead of the old one
      const was = [...x.matchAll(/<v(1\.\d)>([\s\S]*?)<\/v\1>/g)].filter(m => m[1] < target).sort((a, b) => a[1] < b[1] ? 1 : -1)[0]; let inner = was ? was[2] : `\n    <li>/</li>\n    <li>${target}</li>\n  `;
      if (was) for (const m of [...inner.matchAll(/<li([^>]*)>([^<]*)<\/li>/g)]) { const path = m[2].trim(), mine = path.replace(/^(\/?)1\.\d(?=\/|$)/, '$1' + target); if (mine !== path && await api.exists(S.project + '\\' + mine.replace(/^\//, '').replace(/\//g, '\\'))) inner = inner.replace(m[0], () => `<li${m[1]}>${mine}</li>`); }
      x = x.replace(/<\/loadFolders>/i, (e) => `  <v${target}>${inner}</v${target}>\n${e}`); await api.write(lf, x); files.push(lf); done.push(t('tl.vLoadFolders')); } }
    return { done, files };
  },
  async conflicts() {
    if (!S.project) return ToolsUI.show(esc(t('ov.noProject')));
    ToolsUI.show(esc(t('tl.cWorking')));
    const r = await api.brain('conflicts', {});
    const li = (s, cls) => `<li class="${cls}">${s}</li>`;
    const same = r.same.map(x => li(esc(t(x.official ? 'tl.cReplaces' : 'tl.cSame', { d: x.defName, type: x.type, mod: x.mod })), x.official ? 'warn' : 'bad'));
    const pat = r.patches.map(x => li(esc(t(x.yours ? 'tl.cPatchYours' : 'tl.cPatchSame', { d: x.defName, mod: x.mod })) + ` <span class="small dim">${esc(x.file.split(/[\\/]/).slice(-2).join('/'))}</span>`, 'warn'));
    ToolsUI.show(`<p class="small">${esc(t('tl.cSummary', { defs: r.defs, same: r.same.length, patches: r.patches.length }))}</p>` + (same.length + pat.length ? `<ul class="tlist">${same.join('')}${pat.join('')}</ul>` : `<p class="ok">✔ ${esc(t('tl.cNone'))}</p>`));
    return r;
  },
  // a test run that measures: the mod's code time and the game's speed land in the log
  async perf() {
    if (!S.project) return ToolsUI.show(esc(t('ov.noProject')));
    const marker = S.project + '\\StudioPerf.txt';
    await api.write(marker, 'Performance check by RW-mod studio (removed after the copy).');
    // the test run copies the project (with the marker) into the game; the project keeps no marker
    try { await TestWS.start(); } finally { await api.deleteFile(marker); }
    ToolsUI.show(esc(t('tl.perfStarted')));
  },
};
document.addEventListener('DOMContentLoaded', () => ToolsUI.initTest());
