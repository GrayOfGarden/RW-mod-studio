// "MY SPRITES": the pictures of this mod as small pictures, to put one on the card that is open (sprites.js, builder.js).
//   A sprite of the sprite maker that fits the card is USED WHERE IT IS (nothing is copied, "Open its shapes" keeps working, and
//   changing it from this card saves it under the name of the card: the first one stays as it was).
//   Any other PNG of the mod is copied for the card, the same as "Choose a PNG...".
'use strict';

Object.assign(SPR, {
  lastMade: '',       // the sprite made last (its path inside Textures): it goes first in the list
  /** [{ tex, name, file, saved?, w?, fits }] - one for each sprite; its sides, masks and coloured copies are not listed apart. */
  async mine(kind) {
    const root = S.project + '\\Textures\\', low = (x) => x.toLowerCase(), list = async (d, e) => (await api.list(S.project + d, e).catch(() => [])) || [];
    const all = (await list('\\Textures', '.png')).map(p => ({ file: p, rel: p.slice(root.length).replace(/\\/g, '/').replace(/\.png$/i, '') })), by = new Map(all.map(f => [low(f.rel), f])), used = new Set(), out = [];
    const fits = SPR.fits(kind), take = (rel) => { for (const x of ['', 'm', '_m']) used.add(low(rel + x)); };
    // 1. made here: the file with its shapes says which pictures belong together
    for (const f of await list('\\Art\\shapes', '.json')) {
      if (/\.tint\.json$/i.test(f)) continue;
      try {
        const o = JSON.parse(await api.read(f)), kit = o.format === 'rms-shapes' && KIT.get(o.kit); if (!kit) continue;
        const w = SPR.paths(kit, o.base, o.res), files = w.files.filter(q => by.has(low(q.path))); if (!files.length) continue;
        w.own = SPR.owns(kit, o.opt || {}); w.res = o.res; w.files.forEach(q => take(q.path));
        out.push({ tex: w.tex, name: o.base.split('/').pop(), file: by.get(low((files.find(q => /_south$/.test(q.path)) || files[0]).path)).file, saved: o, w, fits: fits.includes(o.kit) && files.length === w.files.length });
      } catch (e) { console.log('my sprites: ' + f + ' ' + e.message); }
    }
    // 2. drawn in Art or brought from outside: the sides of one thing are one sprite
    const sides = new Map();
    for (const f of all) {
      const r = low(f.rel); if (used.has(r) || /_tint(\/|_|m$|$)/.test(r) || (/_(north|south|east|west)m$/.test(r) && by.has(r.slice(0, -1))) || (/_m$/.test(r) && by.has(r.slice(0, -2)))) continue;
      const m = /^(.*)_(south|east|north|west)$/i.exec(f.rel), tex = m ? m[1] : f.rel, old = sides.get(low(tex)), rank = m ? ['south', 'east', 'north', 'west'].indexOf(low(m[2])) : -1;
      if (!old || rank < old.rank) sides.set(low(tex), { tex, name: tex.split('/').pop(), file: f.file, rank, fits: false });
    }
    out.push(...sides.values());
    const n = (x) => (x.tex === SPR.lastMade ? 0 : x.fits ? 1 : x.saved ? 2 : 3);
    return out.sort((a, b) => n(a) - n(b) || a.name.localeCompare(b.name));
  },
  mineButton(kind) {
    const b = el('button', '', '🖼 ' + PX.tx('My sprites', 'Mis sprites')); b.dataset.key = 'spr#mine'; b.title = PX.tx('choose one of the pictures you already made in this mod', 'elige una de las imágenes que ya hiciste en este mod');
    b.onclick = () => SPR.pickMine(); return b;
  },
  /** The window with the small pictures, for the card that is open. */
  async pickMine() {
    const T = { def: Builder.node.defName, kind: Builder.kind, label: Builder.desc.label || Builder.node.defName, base: Builder.picBase(Builder.desc) }, tx = PX.tx;
    let list = await SPR.mine(T.kind); if (T.kind === 'animal') list = list.filter(x => x.fits);      // an animal needs its three sides
    const now = String(await SPR.texOf() || '').replace(/_Tint$/, '').toLowerCase(), box = el('div'), g = el('div', 'sprown sprmine'), find = el('input'); let chosen = null, note = null;
    find.type = 'search'; find.placeholder = tx('Search by name', 'Buscar por nombre'); find.dataset.key = 'spr#mine#find';
    box.append(el('div', 'small dim', tx('The pictures of this mod. Click one, then "Use this one".', 'Las imágenes de este mod. Pulsa una y luego "Usar esta".')), find, g);
    const tiles = list.map(x => {
      const d = el('div', 'sprmineit'), p = el('div', 'sprownit'), im = el('img'); d.title = x.tex; d.dataset.tex = x.tex; d.dataset.key = 'spr#mine#' + x.tex; p.appendChild(im);
      const cap = el('span', 'small', x.name); d.append(p, cap); if (x.tex.toLowerCase() === now) { d.classList.add('now'); cap.textContent = '✓ ' + x.name; }
      d.onclick = () => { chosen = x; g.querySelectorAll('.sel').forEach(q => q.classList.remove('sel')); p.classList.add('sel'); }; g.appendChild(d); return { x, d, im };
    });
    if (!list.length) g.appendChild(el('div', 'small dim', tx('No sprites for this in the mod yet: press "Make it with shapes".', 'Todavía no hay sprites para esto en el mod: pulsa "Hacerlo con formas".')));
    find.oninput = () => { const q = find.value.trim().toLowerCase(); for (const z of tiles) z.d.style.display = !q || z.x.tex.toLowerCase().includes(q) ? '' : 'none'; };
    // the pictures come one after the other: the window opens at once, also with hundreds
    (async () => { await new Promise(r => setTimeout(r, 0)); for (const z of tiles) { if (!g.isConnected) return; try { z.im.src = 'data:image/png;base64,' + await api.readBase64(z.x.file); } catch (e) { z.d.title += ' - ' + e.message; } } })();
    note = await Builder.modal('🖼 ' + tx('My sprites', 'Mis sprites') + ' → ' + T.label, box, [[tx('Use this one', 'Usar esta'), () => chosen, 'primary'], [t('bld.cancel'), null]]);
    return note ? SPR.useMine(note, T) : null;
  },
  /** Puts one of them on the card; one Undo takes it off. */
  async useMine(x, T) {
    if (Builder.node?.defName !== T.def) await Builder.select(T.def);
    await Safety.step(t('sf.change', { name: T.label }), async () => {
      if (!x.fits) { await Builder.usePicture(x.file); return; }
      const kit = KIT.get(x.saved.kit), opt = x.saved.opt || {}, had = /_Tint$/.test(await SPR.texOf() || ''); await SPR.loadAll(x.saved.res);
      await SPR.put(kit, T, x.w, opt); await TINT.after(T, { kit, res: x.saved.res, opt, w: x.w });
      // the picture before took a colour of the game and this one does not: that colour goes away
      if (had) { const L = await TINT.look(T.kind).catch(() => null); if (L?.tex && !/_Tint$/.test(L.tex)) await TINT.back(L); }
    });
    Overview.thumbs.clear(); await Overview.refresh(); await Builder.select(T.def);
    $('stLibrary').textContent = PX.tx(`${T.label} now uses the sprite ${x.name}.`, `${T.label} usa ahora el sprite ${x.name}.`); return x.tex;
  },
});
