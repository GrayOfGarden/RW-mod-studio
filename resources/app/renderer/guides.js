// GUIDES: a library of step-by-step tutorials inside the program (EN + ES), in the "Guides" tab.
// Data: window.GUIDES (app/helpdata/guides*.js): { id, cat, icon, t:[en,es], intro:[en,es], tags, steps:[[en, es, show?]],
//   xml?: an example to copy, see?: [ids of related guides] }.
// "show" on a step = where it happens: "ws:<tab>" switches tab, "#id" / ".class" flashes that part of the window,
//   "add:<template>" opens "＋ Add" with that kind already chosen (needs an open project). Several, separated by spaces.
// Ticks (steps done) are remembered in the settings (guidesDone). Pip's question box also finds guides.
'use strict';
window.GUIDES = window.GUIDES || [];

const Guides = {
  CATS: [
    { id: 'start', icon: '🚀', t: ['Start here', 'Empieza aquí'] },
    { id: 'program', icon: '🧭', t: ['Using the program', 'Usar el programa'] },
    { id: 'make', icon: '🛠', t: ['How to make…', 'Cómo hacer…'] },
    { id: 'events', icon: '⚡', t: ['Events, stories and places', 'Eventos, historias y lugares'] },
    { id: 'creatures', icon: '🐾', t: ['Creatures, bodies and minds', 'Criaturas, cuerpos y mentes'] },
    { id: 'code', icon: '⌨', t: ['Your own code (C#)', 'Tu propio código (C#)'] },
    { id: 'share', icon: '📦', t: ['Addons, patches and sharing', 'Addons, parches y compartir'] },
    { id: 'fix', icon: '🩹', t: ['When something goes wrong', 'Cuando algo sale mal'] },
  ],
  sel: null, q: '',
  tx(a) { return Array.isArray(a) ? (S.lang === 'es' ? a[1] || a[0] : a[0]) : (a || ''); },
  done() { return S.settings?.guidesDone || {}; },

  onShow() { Guides.render(); },
  // words of a guide for the search
  words(g) { return [Guides.tx(g.t), Guides.tx(g.intro), g.tags || '', ...(g.steps || []).map(s => S.lang === 'es' ? s[1] : s[0]), ...(g.tips || []).map(Guides.tx)].join(' ').toLowerCase(); },
  find(q) {
    const ws = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9ñ]+/).filter(w => w.length > 1);
    if (!ws.length) return [];
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // small words of questions ("how do I make a…") don't count; at least half of the other words must be found
    const STOP = new Set(['how', 'do', 'can', 'the', 'and', 'make', 'my', 'for', 'with', 'what', 'que', 'como', 'hago', 'hacer', 'puedo', 'un', 'una', 'el', 'la', 'los', 'las', 'de', 'del', 'mi', 'con', 'para', 'por', 'cómo']);
    const key = ws.filter(w => !STOP.has(w));
    const use = key.length ? key : ws;
    return window.GUIDES.map(g => {
      const title = norm(Guides.tx(g.t).toLowerCase()), all = norm(Guides.words(g)), tags = norm(g.tags || '');
      let score = 0, hit = 0;
      for (const w of use) { if (title.includes(w)) { score += 5; hit++; } else if (tags.includes(w)) { score += 3; hit++; } else if (all.includes(w)) { score += 1; hit++; } }
      return hit >= Math.max(1, Math.ceil(use.length / 2)) ? { g, score: score + hit * 2 } : null;
    }).filter(Boolean).sort((a, b) => b.score - a.score).map(x => x.g);
  },

  render() {
    const box = $('gdFloat') || $('guidesBody');
    if (!box) return;
    box.innerHTML = '';
    const side = el('div', 'gdside'), main = el('div', 'gdmain');
    const q = el('input', 'gdsearch'); q.type = 'search'; q.placeholder = t('gd.search'); q.value = Guides.q; q.id = 'gdSearch';
    q.oninput = () => { Guides.q = q.value; Guides.drawList(list); };
    const list = el('div', 'gdlist');
    side.append(el('h3', '', t('gd.title')), q, list);
    Guides.drawList(list);
    box.append(side, main);
    Guides.drawGuide(main);
  },
  drawList(list) {
    list.innerHTML = '';
    const done = Guides.done();
    const item = (g) => {
      const n = (g.steps || []).length, d = (done[g.id] || []).length;
      const b = el('button', 'gditem' + (Guides.sel === g.id ? ' sel' : '') + (n && d >= n ? ' done' : ''));
      b.dataset.guide = g.id;
      b.append(el('span', 'gdicon', g.icon || '📄'), el('span', 'gdname', Guides.tx(g.t)));
      if (d) b.appendChild(el('span', 'small dim', ` ${Math.min(d, n)}/${n}`));
      b.onclick = () => Guides.open(g.id);
      return b;
    };
    if (Guides.q.trim().length >= 2) {
      const found = Guides.find(Guides.q);
      if (!found.length) list.appendChild(el('div', 'small dim', t('gd.none')));
      for (const g of found) list.appendChild(item(g));
      return;
    }
    for (const c of Guides.CATS) {
      const gs = window.GUIDES.filter(g => g.cat === c.id);
      if (!gs.length) continue;
      list.appendChild(el('div', 'gdcat', `${c.icon} ${Guides.tx(c.t)}`));
      for (const g of gs) list.appendChild(item(g));
    }
  },
  open(id) {
    Guides.sel = id;
    // without a mod the tabs are closed: the guides are read in a window over the start screen
    if (!S.project) return Guides.float();
    if (WS.current !== 'guides') WS.show('guides'); else Guides.render();
  },
  float() {
    if (!$('gdFloat')) {
      const back = el('div', 'mkback'), win = el('div', 'mkwin gdwin'), h = el('div', 'mkhead'), x = el('button', 'mini', '✕'), box = el('div', 'gdfloat'); back.id = 'gdWin'; box.id = 'gdFloat'; back.tabIndex = -1;
      x.dataset.key = 'gd#close'; x.onclick = () => back.remove(); back.onkeydown = (e) => { if (e.key === 'Escape') back.remove(); };
      h.append(el('b', '', '📖 ' + t('ws.guides')), el('span', 'spacer'), x); win.append(h, box); back.appendChild(win); document.body.appendChild(back); back.focus();
    }
    Guides.render(); return $('gdWin');
  },
  drawGuide(main) {
    const g = window.GUIDES.find(x => x.id === Guides.sel);
    if (!g) {
      main.appendChild(el('h2', '', t('gd.welcome')));
      main.appendChild(el('p', '', t('gd.welcomeText')));
      const first = window.GUIDES.find(x => x.id === 'first-mod');
      if (first) { const b = el('button', 'primary', '🚀 ' + Guides.tx(first.t)); b.onclick = () => Guides.open(first.id); main.appendChild(b); }
      const m = el('button', '', t('gd.manual')); m.id = 'gdManual'; m.onclick = () => WELCOME.manual(); main.append(' ', m);
      return;
    }
    main.appendChild(el('h2', '', `${g.icon || ''} ${Guides.tx(g.t)}`));
    if (g.intro) main.appendChild(el('p', 'gdintro', Guides.tx(g.intro)));
    const done = new Set(Guides.done()[g.id] || []);
    const ol = el('ol', 'gdsteps');
    (g.steps || []).forEach((s, i) => {
      const li = el('li', done.has(i) ? 'done' : '');
      const cb = el('input'); cb.type = 'checkbox'; cb.checked = done.has(i); cb.title = t('gd.tick'); cb.dataset.step = i;
      cb.onchange = () => Guides.tick(g.id, i, cb.checked);
      const text = el('span', 'gdtext'); text.innerHTML = Guides.rich(S.lang === 'es' ? s[1] : s[0]);
      li.append(cb, text);
      if (s[2]) { const b = el('button', 'mini', t('gd.show')); b.dataset.show = s[2]; b.onclick = () => Guides.show(s[2]); li.appendChild(b); }
      ol.appendChild(li);
    });
    main.appendChild(ol);
    if (g.tips?.length) { const u = el('ul', 'gdtips'); for (const x of g.tips) { const li = el('li'); li.innerHTML = Guides.rich(Guides.tx(x)); u.appendChild(li); } main.append(el('h4', '', t('gd.tips')), u); }
    if (g.xml) {
      main.appendChild(el('h4', '', t('gd.example')));
      const pre = el('pre', 'gdxml'); pre.textContent = g.xml;
      const copy = el('button', 'mini', t('gd.copy')); copy.onclick = () => { navigator.clipboard.writeText(g.xml); copy.textContent = t('gd.copied'); };
      main.append(copy, pre);
    }
    if (g.see?.length) {
      main.appendChild(el('h4', '', t('gd.see')));
      const row = el('div', 'gdsee');
      for (const id of g.see) { const o = window.GUIDES.find(x => x.id === id); if (!o) continue; const b = el('button', 'mini', `${o.icon || ''} ${Guides.tx(o.t)}`); b.onclick = () => Guides.open(id); row.appendChild(b); }
      main.appendChild(row);
    }
  },
  // **bold**, `code` and the names of buttons in [brackets]
  rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]/g, '<span class="gdbtn">$1</span>'); },
  async tick(id, i, on) {
    const all = Object.assign({}, Guides.done());
    const set = new Set(all[id] || []);
    on ? set.add(i) : set.delete(i);
    all[id] = [...set].sort((a, b) => a - b);
    S.settings = await api.setSettings({ guidesDone: all });
    const list = document.querySelector('#gdFloat .gdlist') || document.querySelector('#guidesBody .gdlist');
    if (list) Guides.drawList(list);
  },
  // "Show me": go to the tab and flash the part of the window
  async show(spec) {
    if (!S.project && /ws:|add:/.test(spec) && !/^ws:home/.test(spec)) { document.getElementById('gdWin')?.remove(); WS.closed(); return; }
    document.getElementById('gdWin')?.remove();
    for (const part of spec.split(' ')) {
      if (part.startsWith('ws:')) { WS.show(part.slice(3)); await new Promise(r => setTimeout(r, 250)); }
      else if (part.startsWith('add:')) {
        const tp = window.BUILD_TEMPLATES.find(x => x.id === part.slice(4));
        if (!S.project) { $('stLibrary').textContent = t('gd.needProject'); WS.show('home'); return; }
        if (tp) { WS.show('overview'); await Builder.askName(tp); }
      } else {
        const target = document.querySelector(part);
        if (!target) continue;
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        target.classList.remove('gdflash'); void target.offsetWidth; target.classList.add('gdflash');
        setTimeout(() => target.classList.remove('gdflash'), 2600);
      }
    }
  },
};
