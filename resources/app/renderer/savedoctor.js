// TEST tab: takes one or more mods out of a saved game (brain/SaveDoctor.cs). The save itself is never changed: a copy is written.
'use strict';
const SAVEDOC = {
  file: null, head: null, picked: new Set(), folders: {},
  tx: (a, b) => (S.lang === 'es' ? b : a),
  WHAT: { 'creatures and people of its races': 'criaturas y personas de sus razas', things: 'cosas', needs: 'necesidades', 'health conditions': 'estados de salud', components: 'componentes', areas: 'áreas', traits: 'rasgos', memories: 'recuerdos', abilities: 'habilidades', genes: 'genes', 'places on the planet': 'lugares del planeta', 'other parts': 'otras piezas', 'entries in lists': 'entradas de listas', 'jobs people were doing': 'trabajos que alguien estaba haciendo', values: 'valores', 'tiles of the planet': 'casillas del planeta', 'links to them': 'enlaces a ellos', reservations: 'reservas' },
  wire() {
    const at = document.querySelector('#ws-test .tsec:last-of-type'); if (!at || $('sdBox')) return; const s = el('section', 'tsec'); s.id = 'sdBox'; at.after(s); SAVEDOC.show();
  },
  show() {
    const s = $('sdBox'), tx = SAVEDOC.tx; if (!s) return; s.innerHTML = '';
    s.append(el('h3', '', tx('6. Take a mod out of a saved game', '6. Quitar un mod de una partida guardada')), el('p', 'small', tx('Removing a mod in the middle of a game leaves broken pieces behind: people stuck in a job that no longer exists, holes in the planet. This writes a COPY of the save without anything of that mod. It works with any mod, not only the ones made here. Your save is not touched.', 'Quitar un mod a mitad de partida deja piezas rotas: gente atascada en un trabajo que ya no existe, huecos en el planeta. Esto escribe una COPIA de la partida sin nada de ese mod. Sirve para cualquier mod, no solo los hechos aquí. Tu partida no se toca.')));
    const row = el('div', 'row2'), pick = el('button', '', tx('Choose a save…', 'Elegir una partida…')); pick.dataset.key = 'sd#pick'; pick.onclick = async () => { const f = await api.openFileDialog({ defaultPath: SAVEDOC.start(), filters: [{ name: 'RimWorld', extensions: ['rws'] }] }); if (f) SAVEDOC.open(f); };
    row.appendChild(pick); s.appendChild(row); const h = SAVEDOC.head; if (!h) { if (SAVEDOC.error) s.appendChild(el('div', 'bad small', SAVEDOC.error)); return; }
    s.appendChild(el('div', 'small', `${SAVEDOC.file.split(/[\\/]/).pop()} · ${(h.size / 1048576).toFixed(1)} MB · RimWorld ${h.version || '?'}`));
    const mods = h.mods.filter(m => !m.official), box = el('div', 'sdmods'); if (!mods.length) box.appendChild(el('div', 'small', tx('This save uses no mods.', 'Esta partida no usa mods.')));
    for (const m of mods) {
      const mine = SAVEDOC.folderOf(m), l = el('label', 'tline'), c = el('input'); c.type = 'checkbox'; c.dataset.key = 'sd#mod#' + m.id; c.checked = SAVEDOC.picked.has(m.id); c.disabled = !mine; c.onchange = () => { c.checked ? SAVEDOC.picked.add(m.id) : SAVEDOC.picked.delete(m.id); go.disabled = !SAVEDOC.picked.size; };
      l.append(c, el('span', '', m.name)); box.appendChild(l);
      if (!mine) { const b = el('button', 'mini', tx('not found: where is its folder?', 'no lo encuentro: ¿dónde está su carpeta?')); b.onclick = async (ev) => { ev.preventDefault(); const f = await api.openFolder(); if (f) { SAVEDOC.folders[m.id] = f; SAVEDOC.show(); } }; l.appendChild(b); }
    }
    const go = el('button', 'primary', tx('Write a copy without them', 'Escribir una copia sin ellos')); go.dataset.key = 'sd#go'; go.disabled = !SAVEDOC.picked.size; go.onclick = () => SAVEDOC.go(); const r2 = el('div', 'row2'); r2.appendChild(go); s.append(box, r2); const out = el('div', 'tout'); out.id = 'sdOut'; s.appendChild(out);
  },
  // the saves of the test folder when there are some, else the game's own
  start() { return (TestWS.saveDir ? TestWS.saveDir + '\\Saves' : undefined); },
  norm: (id) => id.toLowerCase().replace(/_steam$/, ''),
  folderOf(m) { return SAVEDOC.folders[m.id] || (S.project && SAVEDOC.mine && SAVEDOC.norm(m.id) === SAVEDOC.mine ? S.project : m.folder); },
  async open(file) {
    SAVEDOC.file = file; SAVEDOC.picked.clear(); SAVEDOC.head = null; SAVEDOC.error = ''; SAVEDOC.mine = ''; try { SAVEDOC.mine = SAVEDOC.norm((await api.read(S.project + '\\About\\About.xml')).match(/<packageId>\s*([^<]+?)\s*</)[1]); } catch (e) { }
    try { const h = await api.brain('saveHead', { file }); if (h.error) SAVEDOC.error = SAVEDOC.tx('That file is not a saved game.', 'Ese archivo no es una partida guardada.'); else SAVEDOC.head = h; } catch (e) { SAVEDOC.error = e.message; } SAVEDOC.show();
  },
  async go() {
    const tx = SAVEDOC.tx, list = SAVEDOC.head.mods.filter(m => SAVEDOC.picked.has(m.id)), out = $('sdOut'); out.textContent = tx('Working… (some seconds)', 'Trabajando… (unos segundos)'); let r; try { r = await api.brain('saveTake', { file: SAVEDOC.file, mods: list.map(m => ({ id: m.id, folder: SAVEDOC.folderOf(m) })), name: list.length === 1 ? list[0].name : tx(`${list.length} mods`, `${list.length} mods`) }); } catch (e) { r = { error: e.message }; }
    out.innerHTML = ''; SAVEDOC.last = r; if (r.error) { out.appendChild(el('div', 'bad', r.error === 'noFolder' ? tx('The folder of the mod was not found.', 'No se encontró la carpeta del mod.') : r.error === 'nothingInIt' ? tx('That folder has nothing a save could hold: it can simply be removed.', 'Esa carpeta no tiene nada que una partida pueda guardar: se puede quitar sin más.') : r.error)); return r; }
    out.append(el('div', 'ok', tx('Written: ', 'Escrita: ') + r.file.split(/[\\/]/).pop()), el('div', 'small', r.did.length ? tx('Taken out: ', 'Se quitó: ') + r.did.map(d => `${d.n} ${tx(d.what, SAVEDOC.WHAT[d.what] || d.what)}`).join(', ') : tx('The save had nothing of it.', 'La partida no tenía nada suyo.')));
    for (const w of r.warn) if (w.startsWith('faction:')) out.appendChild(el('div', 'small', tx(`The faction ${w.slice(8)} was turned into a common outlander union: its people keep existing.`, `La facción ${w.slice(8)} se convirtió en una unión de forasteros común: su gente sigue existiendo.`)));
    const b = el('button', 'mini', tx('Show it in its folder', 'Mostrarla en su carpeta')); b.onclick = () => api.showItem(r.file); out.append(b, el('div', 'small dim', tx('Now turn the mod off in the game and open the copy. Keep the old save until you have played a while.', 'Ahora desactiva el mod en el juego y abre la copia. Guarda la partida vieja hasta haber jugado un rato.'))); return r;
  },
};
{ const on = TestWS.onShow; TestWS.onShow = async (...a) => { const r = await on.apply(TestWS, a); SAVEDOC.wire(); SAVEDOC.show(); return r; }; }
window.SAVEDOC = SAVEDOC;
