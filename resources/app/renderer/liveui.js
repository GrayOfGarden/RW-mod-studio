// CHANGE IT WITH THE GAME OPEN (plan 3, I7). The game can read its defs again without closing: the Studio copies what changed to the copy the
// game is using and its test helper (brain/data/testhelper) asks the game to do it. New C#, sounds and languages still need the game to start again.
'use strict';

const LIVE = {
  tx: (en, es) => Builder.tx([en, es]), busy: false,
  init() { const b = $('tLive'); b.textContent = '⚡ ' + LIVE.tx('Send my changes to the open game', 'Enviar mis cambios al juego abierto'); b.title = LIVE.tx('Without closing it: the numbers, texts and pictures you changed. A new part (comp), event or C# may need the game to start again.', 'Sin cerrarlo: los números, textos y dibujos que cambiaste. Una parte (comp), un evento o C# nuevos pueden necesitar abrir el juego otra vez.'); b.onclick = () => LIVE.send(); },
  on(yes) { $('tLive').disabled = !yes; },
  say(html) { let d = $('tLiveOut'); if (!d) { d = el('div', 'tout'); d.id = 'tLiveOut'; $('tRunOut').after(d); } d.innerHTML = html; },
  async send() {
    if (LIVE.busy || !TestWS.run) return null; LIVE.busy = true; $('tLive').disabled = true;
    try {
      await TestWS.saveAll(); await StudioEventsUI.build(); const c = await api.refreshCopy(S.project, TestWS.run.gameCopy), n = c.error ? 0 : c.xml.length + c.pictures.length + c.removed.length;
      if (c.error) { LIVE.say(esc(LIVE.tx('That game is not the one this mod is being tested in.', 'Ese juego no es en el que se está probando este mod.'))); return c; }
      // only what this game would really read: its own version's DLL, sounds, About. Languages apart, in few words; the source code is not read by the game
      const v = S.summary?.gameShort || '', old = c.restart.filter(r => !/^Source\\/i.test(r) && !(/^(1\.\d)\\/.test(r) && !r.startsWith(v + '\\'))), langs = old.filter(r => /(^|\\)Languages\\/i.test(r)), rest = old.filter(r => !langs.includes(r)).map(r => /\.dll$/i.test(r) ? LIVE.tx('new C# or rules (', 'C# o reglas nuevas (') + r.split('\\').pop() + ')' : r); if (langs.length) rest.push(LIVE.tx('translations', 'traducciones'));
      const again = rest.length ? `<span class="small bad">${esc(LIVE.tx('This needs the game to start again: ', 'Esto necesita abrir el juego otra vez: ') + rest.slice(0, 6).join(', ') + (rest.length > 6 ? '…' : ''))}</span>` : '';
      if (!n) { LIVE.say(esc(LIVE.tx('Nothing to send: the game already has it.', 'Nada que enviar: el juego ya lo tiene.')) + (again ? '<br>' + again : '')); return { ...c, seconds: 0, errors: [] }; }
      LIVE.say(esc(LIVE.tx(`Sending ${n} file(s)… the game stops for a moment.`, `Enviando ${n} archivo(s)… el juego se para un momento.`)));
      const id = 'live' + Date.now(), dir = TestWS.saveDir + '\\StudioTest', pics = c.pictures.map(r => r.replace(/^.*?Textures\\/i, '').replace(/\.\w+$/, '').replace(/\\/g, '/') + '|' + TestWS.run.gameCopy + '\\' + r);
      await api.write(dir + '\\live.txt', ['id=' + id, 'mod=' + TestWS.run.gameCopy, ...pics].join('\n'));
      const end = Date.now() + 240000; let a = null; while (Date.now() < end && TestWS.run && !a) { await new Promise(r => setTimeout(r, 400)); if (await api.exists(`${dir}\\${id}.json`)) try { a = JSON.parse(await api.read(`${dir}\\${id}.json`)); } catch (e) { } }
      if (!a) { LIVE.say(`<span class="bad">${esc(LIVE.tx('The game did not answer. Is it still loading?', 'El juego no respondió. ¿Sigue cargando?'))}</span>`); return { ...c, error: 'noAnswer' }; }
      LIVE.say((a.errors.length ? `<span class="bad">${esc(LIVE.tx(`The game read it in ${a.seconds} s, with ${a.errors.length} problem(s):`, `El juego lo leyó en ${a.seconds} s, con ${a.errors.length} problema(s):`))}</span><br>${a.errors.map(e => esc(e.slice(0, 260))).join('<br>')}`
        : `<span class="ok">✔ ${esc(LIVE.tx(`The game has it (${n} file(s), ${a.seconds} s).`, `El juego ya lo tiene (${n} archivo(s), ${a.seconds} s).`))}</span>`) + (again ? '<br>' + again : ''));
      return { ...c, ...a };
    } finally { LIVE.busy = false; LIVE.on(!!TestWS.run); }
  },
};
