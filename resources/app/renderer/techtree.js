// TECH TREE in the builder: lock things behind research, from both sides.
//  - A research project's panel: "What it unlocks" (game, DLCs, mods and yours: brain RPC researchUnlocks), "＋ Lock one of
//    my things behind it" (writes the right field for its kind) and "＋ Lock a thing of the game or a mod behind it" (a patch
//    in Patches/Research_<project>.xml that adds or replaces its research).
//  - A thing's panel: "Locked behind research" shows what it needs now and picks any research (game, DLC, mod or yours, or
//    a new one) - this is how your things go into an existing research.
//  - "＋ Add" -> Knowledge and style -> "Research tab" (ResearchTabDef: your own tab in the research screen).
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'researchTab', cat: 'knowledge', icon: '🗂', t: ['Research tab (your own page in the research screen)', 'Pestaña de investigación (tu propia página en la pantalla de investigación)'],
    d: ['A new tab in the research screen, like Main or Anomaly; research projects choose it in their "tab" field.', 'Una pestaña nueva en la pantalla de investigación, como Principal o Anomaly; los proyectos la eligen en su campo "tab".'],
    label: ['arcane studies', 'estudios arcanos'], file: 'Research', xml: [`  <ResearchTabDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
  </ResearchTabDef>`] },
);

const TechTree = {
  // which field locks this def behind research (by its kind and what it has)
  fieldFor(xml, tag) {
    if (tag === 'RecipeDef') return { path: 'researchPrerequisite', list: false };
    if (tag === 'TerrainDef') return { path: 'researchPrerequisites', list: true };
    if (/<designationCategory>/.test(xml)) return { path: 'researchPrerequisites', list: true };
    if (/<recipeMaker>/.test(xml)) return { path: 'recipeMaker/researchPrerequisite', list: false };
    if (/<plant>/.test(xml)) return { path: 'plant/sowResearchPrerequisites', list: true };
    return null;
  },
  defXml(text, def) {
    const i = text.indexOf(`<defName>${def}</defName>`);
    if (i < 0) return { xml: '', tag: '' };
    const s = text.lastIndexOf('\n  <', i), tag = /^\n  <([\w.]+)/.exec(text.slice(s))?.[1] || '';
    const e = text.indexOf(`\n  </${tag}>`, i);
    return { xml: text.slice(s, e), tag };
  },
  // ---------- a research project's panel ----------
  async unlocksCard(card, d) {
    const me = Builder.node.defName;
    const box = el('div', 'ttlist'); box.textContent = t('tt.loading');
    card.appendChild(box);
    const add = el('div', 'bbtns');
    const mine = el('button', 'mini', t('tt.lockMine')); mine.dataset.key = 'tt#lockMine'; mine.onclick = () => TechTree.lockMine(me);
    const game = el('button', 'mini', t('tt.lockGame')); game.dataset.key = 'tt#lockGame'; game.onclick = () => TechTree.lockGame(me);
    add.append(mine, game);
    card.append(add, el('div', 'small dim', t('tt.help')));
    let list = [];
    try { list = await api.brain('researchUnlocks', { project: me }); } catch (e) { box.textContent = e.message; return; }
    box.innerHTML = '';
    if (!list.length) { box.appendChild(el('div', 'small dim', t('tt.nothing'))); return; }
    const icon = { ThingDef: '📦', RecipeDef: '📜', TerrainDef: '▦', ResearchProjectDef: '🔬' };
    for (const u of list) {
      const r = el('div', 'ttrow' + (u.mine ? ' mine' : ''));
      r.dataset.def = u.defName;
      r.append(el('span', '', icon[u.type] || '•'), el('span', 'ttname', u.label || u.defName), el('span', 'small dim', ` ${u.mine ? t('tt.yours') : u.mod} · ${u.field}`));
      if (u.mine && u.type !== 'ResearchProjectDef') {
        const x = el('button', 'mini fdel', '×'); x.title = t('tt.unlock'); x.onclick = () => TechTree.unlockMine(u.defName, me);
        r.appendChild(x);
      }
      if (u.mine) { r.style.cursor = 'pointer'; r.querySelector('.ttname').onclick = () => Builder.select(u.defName); }
      box.appendChild(r);
    }
  },
  async editOther(def, fn) {
    const keep = Builder.sel;
    await Builder.select(def);
    try { return await fn(); } finally { await Builder.select(keep); }
  },
  async lockMine(research) {
    const nodes = (Overview.nodes || []).filter(m => ['ThingDef', 'RecipeDef', 'TerrainDef'].includes(m.kind) && !m.isAbstract);
    const it = await Builder.pick(t('tt.pickMine'), nodes.map(m => ({ defName: m.defName, label: m.label || m.defName, from: { source: 'project' } })));
    if (!it || it.create) return null;
    const n = nodes.find(m => m.defName === it.defName);
    const { xml, tag } = TechTree.defXml(await api.read(n.file), n.defName);
    const f = TechTree.fieldFor(xml, tag);
    if (!f) { $('stLibrary').textContent = t('tt.cantLock', { d: n.defName }); return null; }
    await TechTree.editOther(n.defName, () => Builder.edit([f.list ? { op: 'addItem', path: f.path, value: research } : { op: 'set', path: f.path, value: research }]));
    $('stLibrary').textContent = t('tt.locked', { d: n.label || n.defName, r: research });
    return Builder.render();
  },
  async unlockMine(def, research) {
    const n = (Overview.nodes || []).find(m => m.defName === def);
    if (!n) return null;
    const { xml, tag } = TechTree.defXml(await api.read(n.file), def);
    const f = TechTree.fieldFor(xml, tag);
    await TechTree.editOther(def, () => Builder.edit([f && f.list ? { op: 'removeItem', path: f.path, value: research } : { op: 'remove', path: f ? f.path : 'researchPrerequisite' }]));
    return Builder.render();
  },
  // a thing of the game or a mod: a patch that adds this research to it (or replaces the one it has)
  async lockGame(research) {
    let items = [];
    try { items = (await api.brain('defOptions', { type: 'ThingDef', query: '', limit: 3000 })).filter(r => !r.project).map(r => ({ defName: r.defName, label: r.label || r.defName, from: { source: 'game', mod: r.mod } })); } catch (e) { }
    const it = await Builder.pick(t('tt.pickGame'), items);
    if (!it || it.create) return null;
    const one = (await api.brain('defsOfType', { type: 'ThingDef', xml: true, only: it.defName }))[0];
    const f = TechTree.fieldFor(one?.xml || '', 'ThingDef');
    if (!f) { $('stLibrary').textContent = t('tt.cantLock', { d: it.defName }); return null; }
    const X = `Defs/ThingDef[defName="${it.defName}"]`;
    const parent = f.path.includes('/') ? f.path.split('/')[0] : '';
    const leaf = f.path.split('/').pop();
    const op = f.list
      ? `  <Operation Class="PatchOperationConditional">
    <xpath>${X}/${f.path}</xpath>
    <match Class="PatchOperationAdd">
      <xpath>${X}/${f.path}</xpath>
      <value>
        <li>${research}</li>
      </value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>${X}${parent ? '/' + parent : ''}</xpath>
      <value>
        <${leaf}>
          <li>${research}</li>
        </${leaf}>
      </value>
    </nomatch>
  </Operation>`
      : `  <Operation Class="PatchOperationConditional">
    <xpath>${X}/${f.path}</xpath>
    <match Class="PatchOperationReplace">
      <xpath>${X}/${f.path}</xpath>
      <value>
        <${leaf}>${research}</${leaf}>
      </value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>${X}${parent ? '/' + parent : ''}</xpath>
      <value>
        <${leaf}>${research}</${leaf}>
      </value>
    </nomatch>
  </Operation>`;
    const path = `${S.project}\\Patches\\Research_${research}.xml`;
    let text = (await api.exists(path)) ? await api.read(path) : '<?xml version="1.0" encoding="utf-8"?>\n<Patch>\n\n</Patch>\n';
    if (text.includes(`defName="${it.defName}"]/${f.path}`)) { $('stLibrary').textContent = t('tt.already', { d: it.defName }); return path; }
    text = text.replace(/\s*<\/Patch>\s*$/, `\n\n  <!-- ${Builder.xmlEsc(it.label)} needs ${research} -->\n${op}\n\n</Patch>\n`);
    await api.write(path, text);
    $('stLibrary').textContent = t('tt.patched', { d: it.label, r: research });
    await Builder.afterChange(Builder.sel);
    return path;
  },
  // ---------- a thing's panel: "Locked behind research" ----------
  async lockedCard(card, d) {
    const n = Builder.node; if (!n) return;                 // closed meanwhile
    const { xml, tag } = TechTree.defXml(await api.read(n.file), n.defName);
    const f = TechTree.fieldFor(xml, tag);
    if (!f) { card.appendChild(el('div', 'small dim', t('tt.noField'))); return; }
    const v = Builder.view, node = v.find(d.root, f.path);
    const now = f.list ? (node?.children || []).map(c => c.value) : (node?.present ? [node.value] : []);
    const box = el('div', 'bchips');
    for (const r of now) {
      const ch = el('span', 'bchip on', r + ' ');
      const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.edit([f.list ? { op: 'removeItem', path: f.path, value: r } : { op: 'remove', path: f.path }]);
      ch.appendChild(x); box.appendChild(ch);
    }
    const add = el('button', 'mini', t(now.length && !f.list ? 'tt.change' : 'tt.pickResearch')); add.dataset.key = 'tt#pickResearch';
    add.onclick = async () => {
      let items = [];
      try { items = (await api.brain('defOptions', { type: 'ResearchProjectDef', query: '', limit: 2000 })).map(r => ({ defName: r.defName, label: r.label || r.defName, from: { source: r.project ? 'project' : 'game', mod: r.mod } })); } catch (e) { }
      const it = await Builder.pick(t('tt.pickResearch'), items, { create: { label: t('tt.newResearch') } });
      if (!it) return null;
      let research = it.defName;
      if (it.create) { const keep = Builder.sel; research = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'research'), (d.label || 'new') + ' research', ''); await Builder.select(keep); }
      return Builder.edit([f.list ? { op: 'addItem', path: f.path, value: research } : { op: 'set', path: f.path, value: research }]);
    };
    box.appendChild(add);
    card.append(box, el('div', 'small dim', t('tt.lockedHelp', { f: f.path })));
  },
};
