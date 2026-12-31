// DRAWING WITHOUT WAITING: a few helpers (spriteworker.js) draw at the same time, and the window stays free while a slider moves.
//   DRAW.put(canvas, { kit, res, opt, i, view, under } | { doc, view, under }, { ss, px, live })   draws on the canvas when it is ready
// Without helpers (they could not start) everything is drawn in the window, one after the other, as before.
'use strict';

const DRAW = {
  crew: [], line: [], busy: new Map(), n: 0, on: undefined, turn: 0,
  start() {
    if (DRAW.on !== undefined) return DRAW.on; DRAW.on = false;
    try {
      const many = Math.max(2, Math.min(5, (navigator.hardwareConcurrency || 4) - 1));
      for (let i = 0; i < many; i++) {
        const w = new Worker('spriteworker.js'), h = { w, free: false, sent: new Map() };
        w.onmessage = (ev) => { const d = ev.data; if (d.ready) { h.free = true; DRAW.on = true; DRAW.go(); return; } h.free = true; const j = DRAW.busy.get(d.n); DRAW.busy.delete(d.n); if (d.error) console.error('drawing: ' + d.error); j?.ok(d.error ? null : d); DRAW.go(); };
        w.onerror = (e) => { console.error('drawing helper: ' + (e.message || 'stopped')); DRAW.crew = DRAW.crew.filter(x => x !== h); for (const [n, j] of DRAW.busy) if (j.h === h) { DRAW.busy.delete(n); j.ok(null); } if (!DRAW.crew.length) { DRAW.on = false; for (const j of DRAW.line.splice(0)) j.ok(null); } };
        DRAW.crew.push(h); w.postMessage({ ping: 1 });
      }
    } catch (e) { console.error('drawing helpers: ' + e.message); DRAW.on = false; }
    return DRAW.on;
  },
  // the drawings of the user that a job needs, sent once to each helper
  srcs(j) { const s = new Set(); for (const k in j.res || {}) { if (j.res[k]?.own) s.add(j.res[k].own); for (const p of j.res[k]?.made || []) if (p.src) s.add(p.src); } for (const p of j.doc?.parts || []) if (p.src) s.add(p.src); return [...s]; },
  go() {
    for (const h of DRAW.crew) {
      if (!h.free) continue; let j; while ((j = DRAW.line.shift()) && j.c && !j.c.isConnected) j.ok(null); if (!j) return;      // what is not on the screen any more is not drawn
      h.free = false; j.h = h; const n = ++DRAW.n, pics = DRAW.srcs(j.job).map(s => [s, SH.pics.get(s)]).filter(([s, im]) => im && h.sent.get(s) !== im); for (const [s, im] of pics) h.sent.set(s, im);
      DRAW.busy.set(n, j); h.w.postMessage({ ...j.job, n, ...(pics.length ? { pics: pics.map(([s, im]) => [s, { w: im.w, h: im.h, data: im.data }]) } : {}) });
    }
  },
  ask(job, c, first) { return new Promise(ok => { const j = { job, ok, c }; if (first) DRAW.line.unshift(j); else DRAW.line.push(j); if (!DRAW.soon) { DRAW.soon = true; setTimeout(() => { DRAW.soon = false; DRAW.go(); }, 0); } }); },
  idle: () => !DRAW.line.length && !DRAW.busy.size,

  job(p, px, o) {
    if (p.doc) return { doc: p.doc, view: p.view, px, o }; const { kit, res, opt = {} } = p;
    // a kit made here (the picture mixers) or shapes moved by hand: built in the window, drawn by the helpers
    if (res._docs || !KIT.kinds.includes(kit)) return { doc: SPR.pics(kit, res, opt).find(q => q.i === p.i && q.view === p.view).doc, view: p.view, px, o };
    const r = Object.assign({}, res); delete r._docs; return { kit: kit.id, res: r, set: SPR.set(kit, opt), look: opt.look || kit.look || 'game', i: p.i, view: p.view, px, o };
  },
  /** Draws p on the canvas c when it is ready. Resolves to true when it was drawn (and not replaced by a newer one). */
  async put(c, p, { ss = 2, px, live, after, smooth = true } = {}) {
    const my = c.turn = ++DRAW.turn, o = { ss }; let im = null;
    if (DRAW.start()) { im = await DRAW.ask(DRAW.job(p, px || c.width, o), live ? null : c, live); if (c.turn !== my) return false; }
    if (!im && DRAW.on) return false;
    const x = c.getContext('2d'), t = SPR.canvas(px || c.width); if (im) t.getContext('2d').putImageData(new ImageData(im.data, im.w, im.h), 0, 0); else { if (!c.isConnected && !live) await new Promise(r => setTimeout(r, 0)); const d = p.doc ? p : SPR.pics(p.kit, p.res, p.opt || {}).find(q => q.i === p.i && q.view === p.view); SPR.paint(t, d.doc, d.view, o); }
    const us = await Promise.all((p.under || []).map(u => SPR.under(u))); if (c.turn !== my) return false;
    x.imageSmoothingEnabled = smooth; x.clearRect(0, 0, c.width, c.height); const pk = p.kit?.peek; x.save(); if (pk) { x.translate(c.width / 2, c.height / 2); x.scale(pk[0], pk[0]); x.translate(-c.width / 2, -c.height / 2 - pk[1] * c.height); } const lay = (top) => us.forEach((u, i) => { if (u && (p.under[i][0] === '^') === top) x.drawImage(u, 0, 0, c.width, c.height); }); lay(false); if (p.kit?.clip || p.clip) SPR.onSkin(x, t, us[0]); else x.drawImage(t, 0, 0, c.width, c.height); lay(true); x.restore(); if (after) after(); return true;
  },
  // until the new picture is there, the old one stays (no blinking when the window is drawn again)
  old: new Map(),
  keep(key, c) { const p = DRAW.old.get(key); if (p && p.width) c.getContext('2d').drawImage(p, 0, 0, c.width, c.height); DRAW.old.delete(key); DRAW.old.set(key, c); if (DRAW.old.size > 260) DRAW.old.delete(DRAW.old.keys().next().value); return c; },
};
