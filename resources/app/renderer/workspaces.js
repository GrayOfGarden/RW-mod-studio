// Workspace tabs (like Blender): one full-screen layout per job, the project stays open.
'use strict';
const WS = {
  current: null,
  show(id) {
    // until a mod is started or opened there is only the start screen
    if (id !== 'home' && !S.project) { if (WS.current !== 'home') WS.show('home'); WS.closed(); return false; }
    if (id === WS.current && id !== 'home') return;
    WS.current = id;
    document.querySelectorAll('.ws').forEach(el => el.classList.add('hidden'));
    const target = id === 'animation' ? 'art' : id;
    document.getElementById('ws-' + target).classList.remove('hidden');
    document.getElementById('ws-art').classList.toggle('anim', id === 'animation');
    document.querySelectorAll('.wstab').forEach(b => b.classList.toggle('active', b.dataset.ws === id));
    if (id === 'home') Home.render();
    if (id === 'overview') Overview.refresh();
    if (id === 'script' && S.editor) setTimeout(() => S.editor.layout(), 0);
    if (target === 'art') Art.onShow(id === 'animation');
    if (id === 'textures') Proc.onShow();
    if (id === 'test') TestWS.onShow();
    if (id === 'formulas') FormulasWS.onShow();
    if (id === 'balance') BalanceWS.onShow();
    if (id === 'research') ResearchWS.onShow();
    if (id === 'preview') PreviewWS.onShow();
    if (id === 'stories') StoryEd.onShow();
    if (id === 'guides') Guides.onShow();
    if (id === 'translate') Translate.onShow();
    if (id === 'code') CODE.onShow();
  },
  // the tabs are grey while there is no mod; clicking one says why and shows where to start
  lock() { const no = !S.project; document.querySelectorAll('.wstab').forEach(b => { const x = no && b.dataset.ws !== 'home' && b.dataset.ws !== 'guides'; b.classList.toggle('shut', x); b.setAttribute('aria-disabled', x); if (x) { b.dataset.said = b.dataset.said ?? b.title; b.title = t('ws.shut'); } else if (b.dataset.said !== undefined) { b.title = b.dataset.said; delete b.dataset.said; } }); },
  closed() {
    document.getElementById('shutSay')?.remove(); const say = el('div', 'shutsay', '☝ ' + t('ws.shut')); say.id = 'shutSay'; document.body.appendChild(say); clearTimeout(WS.saying); WS.saying = setTimeout(() => say.remove(), 5000);
    for (const s of ['#hTemplates', '#hRecent']) { const e = document.querySelector(s); if (e) { e.classList.remove('gdflash'); void e.offsetWidth; e.classList.add('gdflash'); setTimeout(() => e.classList.remove('gdflash'), 2600); } } },
  // called by openProject in app.js
  async projectOpened(folder) {
    const name = S.projectInfo?.name || folder.split(/[\\/]/).pop();
    const versions = S.projectInfo?.versions || [];
    const recent = (S.settings.recent || []).filter(r => r.path.toLowerCase() !== folder.toLowerCase());
    recent.unshift({ path: folder, name, versions, opened: new Date().toISOString() });
    S.settings = await api.setSettings({ recent: recent.slice(0, 20) });
    if (WS.current === 'home' || !WS.current) WS.show('overview');
    else if (WS.current === 'overview') Overview.refresh();
  },
};
document.querySelectorAll('.wstab').forEach(b => b.onclick = () => b.dataset.ws === 'guides' && !S.project ? Guides.open(Guides.sel) : WS.show(b.dataset.ws));
window.addEventListener('load', () => { WS.show('home'); WS.lock(); });

// "Copy to game": the mod goes into RimWorld's Mods folder so it can be turned on and tried.
document.getElementById('btnCopyGame').onclick = async () => {
  const st = document.getElementById('stLibrary');
  if (!S.project) { st.textContent = t('ov.noProject'); return; }
  if (!S.summary) { st.textContent = t('pip.building'); return; }
  for (const tab of S.tabs) if (tab.dirty) await saveTab(tab);
  await StudioEventsUI.build();
  const r = await Busy.around(t('busy.copy'), () => api.copyToGame(S.project, S.summary.game));
  st.textContent = r.error === 'otherMod' ? t('ui.copyOther', { dest: r.dest }) : r.error ? t('ui.copyNoAbout') : t('ui.copiedGame', { files: r.files, dest: r.dest });
  return r;
};
