// THE FIRST START (plan 3, M4): language, where the game is, and how to begin. Also "About" (version, licences, what is not official)
// and the MANUAL: all the guides on one page, to read, print or send to somebody.
'use strict';

const WELCOME = {
  tx: (en, es) => Builder.tx([en, es]), page: 0, failed: null, back: null,
  VERSION: '1.4.0',
  LEGAL: ['RW-mod studio is not official: Ludeon Studios did not make it and does not endorse it. It is free, and it only works with a RimWorld that you own. Portions of the materials used to create this content/mod are trademarks and/or copyrighted works of Ludeon Studios Inc. All rights reserved by Ludeon. This content/mod is not official and is not endorsed by Ludeon.',
    'RW-mod studio no es oficial: Ludeon Studios no lo ha hecho ni lo respalda. Es gratis, y solo funciona con un RimWorld que sea tuyo. (En inglés, como lo pide la licencia del juego:) Portions of the materials used to create this content/mod are trademarks and/or copyrighted works of Ludeon Studios Inc. All rights reserved by Ludeon. This content/mod is not official and is not endorsed by Ludeon.'],
  LICENCES: [['Electron (and Chromium inside it)', 'MIT · BSD', 'the window'], ['.NET', 'MIT', 'runs the part that reads the game'], ['Monaco Editor', 'MIT', 'the text editor'], ['Roslyn (Microsoft.CodeAnalysis)', 'MIT', 'the C# compiler'], ['ICSharpCode.Decompiler (ILSpy)', 'MIT', 'reads the code of the game'], ['AssetRipper.TextureDecoder', 'MIT', 'opens the pictures of the game'], ['ZstdSharp', 'MIT', 'opens packed files'], ['SCOWL / Hunspell en_US', 'free, see its file', 'the English dictionary']],

  // ---------------------------------------------------------------- the first time
  async maybe() { if ((await api.paths()).test) return false; if (S.settings?.welcomed || (S.settings?.recent || []).length) return false; WELCOME.open(); return true; },
  close() { WELCOME.back?.remove(); WELCOME.back = null; },
  async done(fn) { S.settings = await api.setSettings({ welcomed: true }); WELCOME.close(); if (fn) await fn(); },
  open(page) {
    WELCOME.close(); WELCOME.page = page || 0; const b = WELCOME.back = el('div', 'bmodal welcome'); b.append(Object.assign(el('div', 'bmbox'), { id: 'wcBox' })); document.body.append(b); WELCOME.draw();
  },
  btn(label, key, fn, cls) { const b = el('button', cls || '', label); b.dataset.key = 'wc#' + key; b.onclick = fn; return b; },
  draw() {
    const x = $('wcBox'); if (!x) return; const { tx, btn } = WELCOME, go = (n) => { WELCOME.page = n; WELCOME.draw(); }, row = el('div', 'bmbtns'); x.innerHTML = '';
    x.append(el('h2', '', [tx('Welcome to RW-mod studio', 'Te damos la bienvenida a RW-mod studio'), tx('Your game', 'Tu juego'), tx('How shall we begin?', '¿Cómo empezamos?')][WELCOME.page]));
    if (WELCOME.page === 0) {
      x.append(el('p', '', tx('With this program you make mods for RimWorld: weapons, animals, peoples, stories, places… without writing code, or writing it if you like. It learns everything from the game on your computer, so it always speaks of your version and your expansions.', 'Con este programa haces mods para RimWorld: armas, animales, pueblos, historias, lugares… sin escribir código, o escribiéndolo si te gusta. Lo aprende todo del juego que tienes en el ordenador, así que siempre habla de tu versión y tus expansiones.')));
      const l = el('div', 'wccards'); for (const [k, a] of [['en', 'English'], ['es', 'Español']]) l.append(btn((S.lang === k ? '✔ ' : '') + a, 'lang#' + k, () => WELCOME.lang(k), S.lang === k ? 'primary' : '')); x.append(l, el('p', 'small dim', Builder.tx(WELCOME.LEGAL)));
      row.append(btn(tx('Go on ▶', 'Seguir ▶'), 'next', () => go(1), 'primary'));
    } else if (WELCOME.page === 1) {
      const s = S.summary; if (S.ready && s) x.append(el('p', '', '✔ ' + tx(`Found: RimWorld ${s.gameVersion || s.version}.`, `Encontrado: RimWorld ${s.gameVersion || s.version}.`)), el('div', 'small dim', s.game || ''));
      else if (WELCOME.failed) x.append(el('p', 'bad', tx('I cannot find RimWorld on this computer. Show me its folder: the one with the game\'s .exe and the folders Data and Mods. (In Steam: right click on the game > Manage > Browse local files.)', 'No encuentro RimWorld en este ordenador. Enséñame su carpeta: la que tiene el .exe del juego y las carpetas Data y Mods. (En Steam: clic derecho en el juego > Administrar > Ver archivos locales.)')), el('div', 'small dim', WELCOME.failed));
      else x.append(el('p', '', tx('I am reading your game: the first time takes a little longer…', 'Estoy leyendo tu juego: la primera vez tarda un poco más…')), Object.assign(el('div', 'small dim'), { id: 'wcProg' }));
      const p = el('div', 'wcfolder'), i = el('input'); i.type = 'text'; i.id = 'wcPath'; i.spellcheck = false; i.dataset.key = 'wc#path'; i.value = WELCOME.path ?? (S.ready && s?.game || S.settings?.gamePath || ''); i.oninput = () => { WELCOME.path = i.value; }; i.onkeydown = (e) => { if (e.key === 'Enter') WELCOME.pickGame(i.value); };
      if (!i.value) api.brain('findGame', {}).then(r => { if (i.isConnected && !i.value) i.value = WELCOME.path = r.found || r.usual; }).catch(() => { });      // where it is, or where Steam puts it
      p.append(i, btn(tx('Look for it…', 'Buscarla…'), 'game', () => WELCOME.pickGame()), btn(tx('Use this folder', 'Usar esta carpeta'), 'use', () => WELCOME.pickGame(i.value), WELCOME.failed ? 'primary' : '')); x.append(el('div', 'small', tx('Where is the game? (Steam puts it in the folder below. Any other folder or disk is fine, if the game is in it.)', '¿Dónde está el juego? (Steam lo pone en la carpeta de abajo. Cualquier otra carpeta o disco vale, si el juego está dentro.)')), p, Object.assign(el('div', 'small', WELCOME.said || ''), { id: 'wcSaid' }));
      x.append(el('p', 'small', tx('Your saved games and your other mods are never touched. When you try a mod, the game opens with a folder of saves of its own.', 'Tus partidas guardadas y tus otros mods no se tocan nunca. Cuando pruebas un mod, el juego se abre con una carpeta de partidas aparte.')));
      row.append(btn(tx('◀ Back', '◀ Atrás'), 'back', () => go(0)), btn(tx('Go on ▶', 'Seguir ▶'), 'next', () => go(2), 'primary'));
    } else {
      const c = el('div', 'wcways'), way = (key, icon, a, d, fn) => { const b = btn('', 'way#' + key, () => WELCOME.done(fn), 'cdtpl'); b.append(el('b', '', icon + ' ' + a), el('div', 'small', d)); b.disabled = !S.ready; c.append(b); };
      way('lesson', '◕‿◕', tx('Pip teaches me my first thing', 'Pip me enseña a hacer mi primera cosa'), tx('A sword in 8 minutes. Pip says where to press and why.', 'Una espada en 8 minutos. Pip dice dónde pulsar y por qué.'), () => PIP.start('sword'));
      way('invent', '✨', tx('Invent a mod with me', 'Inventa un mod conmigo'), tx('A theme and some cards: a people, their animals, their weapons, a story. You only choose.', 'Un tema y unas cartas: un pueblo, sus animales, sus armas, una historia. Tú solo eliges.'), () => INV.open());
      way('blank', '📄', tx('I know what I want', 'Ya sé lo que quiero'), tx('Name the mod, choose a card and add things.', 'Ponle nombre al mod, elige una tarjeta y añade cosas.'), () => { WS.show('home'); $('hName').focus(); });
      way('open', '📂', tx('I already have a mod', 'Ya tengo un mod'), tx('Open its folder: the Studio understands any mod of 1.6 or 1.7.', 'Abre su carpeta: el Studio entiende cualquier mod de 1.6 o 1.7.'), () => $('btnOpen').click());
      x.append(c); const l = el('label', 'small'), i = el('input'); i.type = 'checkbox'; i.checked = SIMPLE.on(); i.dataset.key = 'wc#simple'; i.onchange = () => SIMPLE.set(i.checked); l.append(i, ' ' + tx('Show only what matters most in each thing (you can open the rest whenever you want)', 'Enseñar solo lo más importante de cada cosa (el resto se abre cuando quieras)')); x.append(l); if (!S.ready) x.append(el('p', 'small dim', tx('Wait a moment: the game is still being read…', 'Espera un momento: todavía se está leyendo el juego…')));
      row.append(btn(tx('◀ Back', '◀ Atrás'), 'back', () => go(1)), btn(tx('Close', 'Cerrar'), 'close', () => WELCOME.done()));
    }
    x.append(row);
  },
  async lang(k) { if (k !== S.lang) await setLang(k); WELCOME.draw(); },
  async pickGame(folder) {
    const at = folder || await api.openFolder(); if (!at) return; WELCOME.path = at; const r = await api.brain('findGame', { path: at }).catch(() => ({})), f = r.found; WELCOME.said = '';
    if (!f) { WELCOME.said = '✖ ' + WELCOME.tx('The game is not in that folder: I look for its Data\\Core and its Assembly-CSharp.dll, there and in the folders near it.', 'El juego no está en esa carpeta: busco su Data\\Core y su Assembly-CSharp.dll, ahí y en las carpetas de al lado.'); return WELCOME.draw(); }
    WELCOME.path = f; if (S.ready && S.summary?.game && S.summary.game.toLowerCase() === f.toLowerCase()) { WELCOME.said = '✔ ' + WELCOME.tx('That is the one I am using.', 'Es la que estoy usando.'); return WELCOME.draw(); }
    if (!r.workshop) WELCOME.said = WELCOME.tx('This copy is not in a Steam library, so I see only the mods in its folder Mods.', 'Esta copia no está en una biblioteca de Steam, así que solo veo los mods de su carpeta Mods.');
    S.settings = await api.setSettings({ gamePath: f, version: '' }); WELCOME.failed = null; S.ready = false; S.summary = null; WELCOME.draw(); await startBrain(null);
  },
  brain(m) { if (m.event === 'failed') { WELCOME.failed = m.error || '?'; if (/not found|Choose the game folder/i.test(WELCOME.failed) && !WELCOME.back) WELCOME.open(1); } if (m.event === 'ready') WELCOME.failed = null; if (!WELCOME.back) return; if (m.event === 'progress') { const p = $('wcProg'); if (p) p.textContent = `${m.stage} ${m.done}/${m.total}`; return; } setTimeout(WELCOME.draw, 60); },

  // ---------------------------------------------------------------- about
  async about() {
    const { tx, btn } = WELCOME, b = el('div', 'docbox'); b.append(el('p', '', tx('Version ', 'Versión ') + WELCOME.VERSION + (S.summary ? ` · RimWorld ${S.summary.version}` : '')), el('p', 'small', Builder.tx(WELCOME.LEGAL)), el('h4', '', tx('Made with', 'Hecho con'))); const tb = el('table', 'wclic'); for (const [n, l, d] of WELCOME.LICENCES) { const r = el('tr'); r.append(el('td', '', n), el('td', 'dim', l), el('td', 'small dim', d)); tb.append(r); } b.append(tb);
    b.append(el('p', 'small', tx('Their licences are in the folder "licences" of the program. The class list of RimWorld 1.6 is not inside: if you ask for it, it is downloaded from nuget.org (Krafs.Rimworld.Ref, owned by Ludeon, for reference only).', 'Sus licencias están en la carpeta "licences" del programa. La lista de clases de RimWorld 1.6 no viene dentro: si la pides, se descarga de nuget.org (Krafs.Rimworld.Ref, propiedad de Ludeon, solo como referencia).')));
    const w = el('div', 'docrow'); w.append(btn(tx('📖 The manual', '📖 El manual'), 'manual', () => WELCOME.manual()), btn(tx('The folder of the game…', 'La carpeta del juego…'), 'gamepage', () => { document.querySelector('.bmodal')?.remove(); WELCOME.open(1); }), btn(tx('The first page again', 'La primera página otra vez'), 'again', () => { document.querySelector('.bmodal')?.remove(); WELCOME.open(0); })); b.append(w); return Builder.modal('RW-mod studio', b, [[tx('Close', 'Cerrar'), null]]);
  },

  // ---------------------------------------------------------------- the manual
  html(lang) {
    const i = lang === 'es' ? 1 : 0, T = (a) => Array.isArray(a) ? a[i] || a[0] : a || '', W = (en, es) => i ? es : en, cats = Guides.CATS.map(c => [c, window.GUIDES.filter(g => g.cat === c.id)]).filter(x => x[1].length), id = (g) => 'g-' + g.id, out = [];
    for (const [c, l] of cats) { out.push(`<h1 id="c-${c.id}">${c.icon} ${esc(T(c.t))}</h1>`); for (const g of l) { out.push(`<section id="${id(g)}"><h2>${g.icon || ''} ${esc(T(g.t))}</h2>`); if (g.intro) out.push(`<p class="in">${Guides.rich(T(g.intro))}</p>`); if (g.steps?.length) out.push('<ol>' + g.steps.map(s => `<li>${Guides.rich(s[i] || s[0])}</li>`).join('') + '</ol>'); if (g.tips?.length) out.push('<ul>' + g.tips.map(s => `<li>${Guides.rich(T(s))}</li>`).join('') + '</ul>'); if (g.xml) out.push(`<pre>${esc(g.xml)}</pre>`); const see = (g.see || []).map(x => window.GUIDES.find(q => q.id === x)).filter(Boolean); if (see.length) out.push(`<p class="see">${W('See also', 'Mira también')}: ${see.map(q => `<a href="#${id(q)}">${esc(T(q.t))}</a>`).join(' · ')}</p>`); out.push('</section>'); } }
    out.push(`<h1 id="c-qa">❓ ${W('Questions', 'Preguntas')}</h1>`); for (const q of window.QA) { const L = q[lang] || q.en; out.push(`<section><h2>${esc(L.q)}</h2><div>${L.a}</div></section>`); }
    return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RW-mod studio · ${W('Manual', 'Manual')}</title><style>
:root{--b:#fbfaf7;--t:#26241f;--d:#6d675c;--l:#8a4b14;--c:#efeae0}@media(prefers-color-scheme:dark){:root{--b:#1e1f22;--t:#dcd9d2;--d:#9a958a;--l:#e8b45a;--c:#2b2d31}}
body{margin:0;background:var(--b);color:var(--t);font:16px/1.55 "Segoe UI",system-ui,sans-serif}main{max-width:820px;margin:0 auto;padding:32px 20px 90px}h1{margin:56px 0 8px;font-size:26px;border-bottom:2px solid var(--l);padding-bottom:6px}h2{font-size:19px;margin:30px 0 6px}a{color:var(--l)}.in{color:var(--d)}li{margin:5px 0}pre{background:var(--c);padding:12px;overflow-x:auto;font:13px/1.45 Consolas,monospace}code{background:var(--c);padding:0 4px}.gdbtn{border:1px solid var(--d);border-radius:4px;padding:0 5px;font-size:.92em;white-space:nowrap}.see,.dim{color:var(--d);font-size:14px}nav{columns:2;column-gap:36px}nav div{break-inside:avoid;margin-bottom:14px}nav a{display:block;text-decoration:none;font-size:14px}nav b a{font-size:16px}@media(max-width:640px){nav{columns:1}}@media print{h1{break-before:page}section{break-inside:avoid}}
</style></head><body><main><p class="dim">RW-mod studio ${WELCOME.VERSION}</p><h1 style="margin-top:0">${W('The manual', 'El manual')}</h1><p>${W('All the guides of the program on one page. Names in a little box are buttons of the program. Ctrl+F finds a word; it can also be printed.', 'Todas las guías del programa en una página. Los nombres en un recuadro son botones del programa. Ctrl+F busca una palabra; también se puede imprimir.')}</p><nav>${cats.map(([c, l]) => `<div><b><a href="#c-${c.id}">${c.icon} ${esc(T(c.t))}</a></b>${l.map(g => `<a href="#${id(g)}">${esc(T(g.t))}</a>`).join('')}</div>`).join('')}<div><b><a href="#c-qa">❓ ${W('Questions', 'Preguntas')}</a></b></div></nav>${out.join('\n')}<hr><p class="dim">${esc(WELCOME.LEGAL[i])}</p></main></body></html>`;
  },
  manual() { return api.manual(S.lang, WELCOME.html(S.lang)); },
};
// the window has read its settings: is it the very first time?
(async () => { while (!S.settings || !S.lang) await new Promise(r => setTimeout(r, 40)); WELCOME.maybe(); })();
