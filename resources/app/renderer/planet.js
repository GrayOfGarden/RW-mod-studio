// 🌍 WORLD PAINTER (Z2): where your biome appears, on a real RimWorld planet. planet_data.js holds the numbers of a full
// planet the game itself made (360 x 180 points: temperature, rain, height, hills, swamp, the biome that won and its score).
// Your biome is scored on every point with the same formula as the runtime (BiomeWorker_Studio): it takes a point when its
// score beats the winner's. So nothing of the game's own biomes is imitated: it is what the game decided.
//  - the chart: temperature across, rain upwards, the game's biomes behind; your biome is a box you drag.
//  - bars for height and swamp, the score, sea or land; all of it redraws the planet while you drag.
//  - the other Studio biomes of your mod take part too.
'use strict';

const Planet = {
  W: 360, H: 180, d: null, bins: null, others: [],
  tx: (en, es) => Builder.tx([en, es]),
  CH: { w: 560, h: 340, t0: -50, t1: 45, r0: 0, r1: 4000 },
  COLORS: { TemperateForest: '#5b8a3c', TemperateSwamp: '#4c6b45', BorealForest: '#5f8f7a', Tundra: '#a9b3a0', ColdBog: '#6d8078', IceSheet: '#e6eef2', SeaIce: '#c9dbe6', AridShrubland: '#b7a85a', Desert: '#d9bd7c', ExtremeDesert: '#e6cf9f', TropicalRainforest: '#2f7031', TropicalSwamp: '#3b5a35',
    Ocean: '#27435e', Lake: '#3b6a90', Grasslands: '#9bb455', Glowforest: '#4a5f86', Scarlands: '#7c5a4c', LavaField: '#8a3a2a', GlacialPlain: '#bcd3dc' },
  MINE: '#ff3fd0', OTHER: ['#ffd23f', '#3fe0ff', '#ff8a3f', '#b98aff'],

  load() {
    if (Planet.d) return Planet.d;
    const P = window.PLANET; if (!P) return null;
    const raw = atob(P.data), n = Planet.W * Planet.H, i16 = (o) => { const v = raw.charCodeAt(o) | (raw.charCodeAt(o + 1) << 8); return v > 32767 ? v - 65536 : v; };
    const d = { t: new Float32Array(n), r: new Float32Array(n), e: new Float32Array(n), hill: new Uint8Array(n), sw: new Float32Array(n), b: new Uint8Array(n), s: new Float32Array(n), names: P.biomes, area: new Float32Array(Planet.H) };
    for (let i = 0; i < n; i++) { const o = i * 11; d.t[i] = i16(o) / 10; d.r[i] = i16(o + 2); d.e[i] = i16(o + 4); d.hill[i] = raw.charCodeAt(o + 6); d.sw[i] = raw.charCodeAt(o + 7) / 200; d.b[i] = raw.charCodeAt(o + 8); d.s[i] = i16(o + 9) / 10; }
    for (let y = 0; y < Planet.H; y++) d.area[y] = Math.cos((89.5 - y) * Math.PI / 180);
    d.rgb = d.names.map(b => BIOGEN.rgb(Planet.colorOf(b.defName)));
    // the chart's background: the biome that wins most often at each temperature and rain
    const C = Planet.CH, bw = 95, bh = 80, count = {}; d.bw = bw; d.bh = bh;
    for (let i = 0; i < n; i++) { if (d.e[i] <= 0) continue; const x = Math.floor((d.t[i] - C.t0) / (C.t1 - C.t0) * bw), y = Math.floor((d.r[i] - C.r0) / (C.r1 - C.r0) * bh); if (x < 0 || y < 0 || x >= bw || y >= bh) continue; const k = y * bw + x; (count[k] ||= {})[d.b[i]] = (count[k][d.b[i]] || 0) + d.area[Math.floor(i / Planet.W)]; }
    d.bins = new Int16Array(bw * bh).fill(-1);
    for (const k in count) d.bins[k] = +Object.entries(count[k]).sort((a, b) => b[1] - a[1])[0][0];
    return Planet.d = d;
  },
  colorOf(def) { if (Planet.COLORS[def]) return Planet.COLORS[def]; let h = 0; for (const c of def) h = (h * 31 + c.charCodeAt(0)) | 0; return `hsl(${Math.abs(h) % 360},30%,45%)`; },
  labelOf(def) { return Planet.LABELS_ES && S.lang === 'es' && Planet.LABELS_ES[def] || (Overview.nodes || []).find(n => n.defName === def && n.kind === 'BiomeDef')?.label || Planet.load()?.names.find(b => b.defName === def)?.label || def; },
  LABELS_ES: { TemperateForest: 'bosque templado', TemperateSwamp: 'pantano templado', BorealForest: 'bosque boreal', Tundra: 'tundra', ColdBog: 'ciénaga fría', IceSheet: 'capa de hielo', SeaIce: 'hielo marino', AridShrubland: 'matorral árido', Desert: 'desierto', ExtremeDesert: 'desierto extremo', TropicalRainforest: 'selva tropical', TropicalSwamp: 'pantano tropical', Ocean: 'océano', Lake: 'lago', Grasslands: 'pradera', Glowforest: 'bosque luminoso', Scarlands: 'tierras de cicatrices', LavaField: 'campo de lava', GlacialPlain: 'llanura glacial' },

  // "5~22", "300", "" -> [5, 22]
  range(v, lo, hi) { if (!v) return [lo, hi]; const p = String(v).split('~').map(Number); const a = isNaN(p[0]) ? lo : p[0], b = p.length > 1 ? (isNaN(p[1]) ? hi : p[1]) : a; return [a, b]; },
  rules(x) {
    const v = (f) => WhenUI.val(x, f);
    return { t: Planet.range(v('temperature'), -999, 999), r: Planet.range(v('rainfall'), 0, 99999), e: Planet.range(v('elevation'), -99999, 99999), sw: Planet.range(v('swampiness'), 0, 1), water: v('water') === 'true', score: +(v('score') || 20), prefer: v('preferTemperature') ? +v('preferTemperature') : null };
  },
  // the runtime's formula (BiomeWorker_Studio.GetScore)
  score(q, d, i) {
    const water = d.e[i] <= 0; if (water !== q.water) return -100;
    if (d.t[i] < q.t[0] || d.t[i] > q.t[1] || d.r[i] < q.r[0] || d.r[i] > q.r[1] || d.e[i] < q.e[0] || d.e[i] > q.e[1] || d.sw[i] < q.sw[0] || d.sw[i] > q.sw[1]) return 0;
    let s = q.score; if (q.prefer != null && q.prefer > -900) s -= Math.abs(d.t[i] - q.prefer) * 0.5;
    return Math.max(0.01, s);
  },

  draw(canvas, q, others) {
    const d = Planet.load(), W = Planet.W, H = Planet.H, x = canvas.getContext('2d'), img = x.createImageData(W, H), mine = BIOGEN.rgb(Planet.MINE), oc = others.map((o, k) => BIOGEN.rgb(Planet.OTHER[k % 4]));
    let got = 0, land = 0, fits = 0; const from = {}, all = {}; const own = Planet.own = new Int8Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) {
      const i = y * W + k, a = d.area[y]; let best = d.s[i], who = -1;
      others.forEach((o, n) => { const s = Planet.score(o.q, d, i); if (s > best) { best = s; who = n + 1; } });
      const s = q ? Planet.score(q, d, i) : -100; const inside = s > 0;
      if (d.e[i] > 0) land += a;
      if (inside) fits += a;
      all[d.b[i]] = (all[d.b[i]] || 0) + a;
      if (s > best) { who = 0; got += a; from[d.b[i]] = (from[d.b[i]] || 0) + a; }
      own[i] = who;
      let c = who === 0 ? mine : who > 0 ? oc[who - 1] : d.rgb[d.b[i]];
      if (who < 0) { const g = (c[0] + c[1] + c[2]) / 3, f = q ? 0.55 : 0.1, dim = q ? 0.8 : 1; c = c.map(v => (v * (1 - f) + g * f) * dim); if (d.hill[i] >= 4 && d.e[i] > 0) c = c.map(v => v * 0.8); if (inside) c = c.map((v, n) => v * 0.55 + mine[n] * 0.45); }   // inside its ranges, but another biome wins
      const o4 = i * 4; img.data[o4] = c[0]; img.data[o4 + 1] = c[1]; img.data[o4 + 2] = c[2]; img.data[o4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return { got, land, fits, share: got / land * 100, from: Object.entries(from).sort((a, b) => b[1] - a[1]).map(([b, a]) => ({ b: d.names[b].defName, part: a / all[b] * 100, of: a / got * 100 })) };
  },
  chart(canvas, q) {
    const d = Planet.load(), C = Planet.CH, x = canvas.getContext('2d'); x.fillStyle = '#1b1c1f'; x.fillRect(0, 0, C.w, C.h);
    const cw = C.w / d.bw, ch = C.h / d.bh;
    for (let y = 0; y < d.bh; y++) for (let k = 0; k < d.bw; k++) { const b = d.bins[y * d.bw + k]; if (b < 0) continue; x.fillStyle = Planet.colorOf(d.names[b].defName); x.fillRect(k * cw, C.h - (y + 1) * ch, cw + 0.6, ch + 0.6); }
    x.font = '11px sans-serif'; x.fillStyle = 'rgba(255,255,255,0.75)'; x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 1;
    for (let v = -40; v <= 40; v += 10) { const px = Planet.px(v); x.beginPath(); x.moveTo(px, 0); x.lineTo(px, C.h); x.stroke(); x.fillText(v + '°', px + 2, C.h - 4); }
    for (let v = 500; v < C.r1; v += 500) { const py = Planet.py(v); x.beginPath(); x.moveTo(0, py); x.lineTo(C.w, py); x.stroke(); x.fillText(v + ' mm', 3, py - 3); }
    if (!q) return;
    const [x0, x1, y0, y1] = Planet.rect(q);
    x.fillStyle = 'rgba(255,63,208,0.25)'; x.fillRect(x0, y1, x1 - x0, y0 - y1); x.strokeStyle = Planet.MINE; x.lineWidth = 2; x.strokeRect(x0 + 1, y1 + 1, Math.max(2, x1 - x0 - 2), Math.max(2, y0 - y1 - 2));
    x.fillStyle = Planet.MINE; for (const [a, b] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) x.fillRect(Math.min(C.w - 7, Math.max(0, a - 3)), Math.min(C.h - 7, Math.max(0, b - 3)), 7, 7);
  },
  px: (t) => (t - Planet.CH.t0) / (Planet.CH.t1 - Planet.CH.t0) * Planet.CH.w,
  py: (r) => Planet.CH.h - (r - Planet.CH.r0) / (Planet.CH.r1 - Planet.CH.r0) * Planet.CH.h,
  rect(q) { const C = Planet.CH, cl = (v, m) => Math.min(m, Math.max(0, v)); return [cl(Planet.px(q.t[0]), C.w), cl(Planet.px(q.t[1]), C.w), cl(Planet.py(q.r[0]), C.h), cl(Planet.py(q.r[1]), C.h)]; },

  // the other Studio biomes of the project
  async scan(me) {
    const out = [];
    for (const n of (Overview.nodes || []).filter(m => m.kind === 'BiomeDef' && m.defName !== me)) {
      try { const e = [...new DOMParser().parseFromString(await api.read(n.file), 'text/xml').getElementsByTagName('defName')].find(z => z.textContent.trim() === n.defName)?.parentElement; const k = WhenUI.extIndex(e, 'ModExtension_StudioBiome'); if (k >= 0) out.push({ def: n.defName, label: n.label || n.defName, q: Planet.rules(WhenUI.ext(e, 'ModExtension_StudioBiome')) }); } catch (err) { }
    }
    return out.slice(0, 4);
  },

  // the card: chart + bars + planet. P = the path of the biome's extension
  async card(card, x, P) {
    const d = Planet.load(); if (!d) return;
    const me = Builder.node?.defName, q = Planet.rules(x), others = await Planet.scan(me), C = Planet.CH;
    const wrap = el('div', 'plwrap'), left = el('div'), right = el('div');
    const ch = el('canvas', 'plchart'); ch.width = C.w; ch.height = C.h; ch.dataset.key = 'pl#chart';
    const map = el('canvas', 'plmap'); map.width = Planet.W; map.height = Planet.H; map.dataset.key = 'pl#map';
    const facts = el('div', 'small'); facts.dataset.key = 'pl#facts';
    const tip = el('div', 'small dim pltip', Planet.tx('move the mouse over the planet to read a place', 'pasa el ratón por el planeta para leer un sitio'));
    let res = null;
    const redraw = () => {
      Planet.chart(ch, q); res = Planet.draw(map, q, others);
      map.dataset.share = res.share.toFixed(2);
      facts.innerHTML = '';
      const pct = (v) => v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2);
      const h = el('div'); const sw = el('span', 'bgsw'); sw.style.background = Planet.MINE; h.append(sw, el('b', '', ' ' + pct(res.share) + '% '), q.water ? Planet.tx('as big as this part of the land (it is a sea biome)', 'como esta parte de la tierra (es un bioma de mar)') : Planet.tx('of the land of this planet', 'de la tierra de este planeta')); facts.appendChild(h);
      if (!res.got) facts.appendChild(el('div', 'bad', res.fits ? Planet.tx('It fits in some places (pale pink), but another biome scores higher there: raise its strength.', 'Cabe en algunos sitios (rosa pálido), pero otro bioma puntúa más allí: sube su fuerza.') : Planet.tx('No place on this planet is inside these ranges.', 'Ningún sitio de este planeta está dentro de estos rangos.')));
      else facts.appendChild(el('div', '', Planet.tx('It takes: ', 'Le quita: ') + res.from.slice(0, 4).map(f => `${Planet.labelOf(f.b)} ${pct(f.part)}%`).join(', ')));
      others.forEach((o, k) => { const l = el('div'); const s = el('span', 'bgsw'); s.style.background = Planet.OTHER[k % 4]; l.append(s, ' ' + o.label); facts.appendChild(l); });
    };
    // dragging the box: its edges, its corners, or all of it
    let drag = null;
    const at = (ev) => { const b = ch.getBoundingClientRect(); return [(ev.clientX - b.left) * C.w / b.width, (ev.clientY - b.top) * C.h / b.height]; };
    const hit = (px, py) => { const [x0, x1, y0, y1] = Planet.rect(q), n = 7; const inY = py > y1 - n && py < y0 + n, inX = px > x0 - n && px < x1 + n; const l = inY && Math.abs(px - x0) < n, r = inY && Math.abs(px - x1) < n, b = inX && Math.abs(py - y0) < n, u = inX && Math.abs(py - y1) < n; if (l || r || b || u) return { l: l && !(r && px > (x0 + x1) / 2), r: r && !(l && px <= (x0 + x1) / 2), b: b && !u, u }; return px > x0 && px < x1 && py > y1 && py < y0 ? { move: true } : { make: true }; };
    const T = (px) => { const v = C.t0 + px / C.w * (C.t1 - C.t0); return Math.round(v * 2) / 2; }, R = (py) => Math.round((C.r0 + (C.h - py) / C.h * (C.r1 - C.r0)) / 10) * 10;
    // the border of the chart means "no limit"
    const setT = (i, px) => { q.t[i] = i === 0 ? (px <= 2 ? -999 : Math.min(T(px), q.t[1] - 0.5)) : (px >= C.w - 2 ? 999 : Math.max(T(px), q.t[0] + 0.5)); };
    const setR = (i, py) => { q.r[i] = i === 0 ? (py >= C.h - 2 ? 0 : Math.min(R(py), q.r[1] - 10)) : (py <= 2 ? 99999 : Math.max(R(py), q.r[0] + 10)); };
    ch.onpointerdown = (ev) => { const [px, py] = at(ev), h = hit(px, py); ch.setPointerCapture(ev.pointerId); drag = { h, px, py, t: [Math.max(C.t0, q.t[0]), Math.min(C.t1, q.t[1])], r: [q.r[0], Math.min(C.r1, q.r[1])] }; if (h.make) { q.t = [T(px), T(px) + 0.5]; q.r = [Math.max(0, R(py)), R(py) + 10]; drag.h = { corner: true }; drag.a = [T(px), R(py)]; } };
    ch.onpointermove = (ev) => {
      const [px, py] = at(ev);
      if (!drag) { const h = hit(px, py); ch.style.cursor = h.move ? 'move' : (h.l || h.r) && (h.b || h.u) ? 'nesw-resize' : h.l || h.r ? 'ew-resize' : h.b || h.u ? 'ns-resize' : 'crosshair'; return; }
      const h = drag.h;
      if (h.corner) { q.t = [Math.min(drag.a[0], T(px)), Math.max(drag.a[0] + 0.5, T(px))]; q.r = [Math.max(0, Math.min(drag.a[1], R(py))), Math.max(drag.a[1] + 10, R(py))]; }
      else if (h.move) { const dt = T(px) - T(drag.px), dr = R(py) - R(drag.py); q.t = [drag.t[0] + dt, drag.t[1] + dt]; q.r = [Math.max(0, drag.r[0] + dr), Math.max(10, drag.r[1] + dr)]; }
      else { if (h.l) setT(0, px); if (h.r) setT(1, px); if (h.b) setR(0, py); if (h.u) setR(1, py); }
      redraw();
    };
    const f = (v) => String(Math.round(v * 100) / 100);
    const save = (...what) => Builder.edit(what.map(k => ({ t: ['temperature', q.t[0] <= -900 && q.t[1] >= 900 ? '' : f(q.t[0]) + '~' + f(q.t[1])], r: ['rainfall', q.r[0] <= 0 && q.r[1] >= 90000 ? '' : f(q.r[0]) + '~' + f(q.r[1])], e: ['elevation', q.e[0] <= -9000 && q.e[1] >= 9000 ? '' : f(q.e[0]) + '~' + f(q.e[1])], sw: ['swampiness', q.sw[0] <= 0 && q.sw[1] >= 1 ? '' : f(q.sw[0]) + '~' + f(q.sw[1])], score: ['score', f(q.score)] }[k])).map(([n, v]) => v === '' ? { op: 'remove', path: P + n } : { op: 'set', path: P + n, value: v }));
    ch.onpointerup = () => { if (!drag) return; drag = null; save('t', 'r'); };
    // two-handled bars: height and swamp
    const bar = (key, en, es, lo, hi, step, unit) => {
      const r = el('div', 'whrow'); const cur = q[key];
      const mk = (i) => { const s = el('input'); s.type = 'range'; s.min = lo; s.max = hi; s.step = step; s.value = Math.min(hi, Math.max(lo, cur[i])); s.dataset.key = `pl#${key}#${i}`; s.style.width = '150px'; return s; };
      const a = mk(0), b = mk(1), txt = el('span', 'small'); const say = () => { txt.textContent = (cur[0] <= lo ? Planet.tx('any', 'cualquiera') : f(cur[0]) + unit) + ' … ' + (cur[1] >= hi ? Planet.tx('any', 'cualquiera') : f(cur[1]) + unit); };
      const upd = () => { const free = key === 'e' ? [-99999, 99999] : [0, 1]; let v0 = +a.value, v1 = +b.value; if (v0 > v1) [v0, v1] = [v1, v0]; cur[0] = v0 <= lo ? free[0] : v0; cur[1] = v1 >= hi ? free[1] : v1; say(); redraw(); };
      a.oninput = b.oninput = upd; a.onchange = b.onchange = () => { upd(); save(key); };
      say(); r.append(el('span', 'small selab', Planet.tx(en, es)), a, b, txt); left.appendChild(r);
    };
    left.appendChild(ch);
    left.appendChild(el('div', 'small dim', Planet.tx('Temperature across, rain upwards. Drag the pink box or its edges; dragging outside it makes a new one. An edge pushed to the border means "no limit".', 'Temperatura en horizontal, lluvia hacia arriba. Arrastra la caja rosa o sus bordes; arrastrar fuera hace una nueva. Un borde llevado hasta el límite significa "sin límite".')));
    bar('e', 'height (m)', 'altura (m)', 0, 5000, 50, ' m'); bar('sw', 'swampy', 'pantanoso', 0, 1, 0.05, '');
    const sr = el('div', 'whrow'), sl = el('input'), sv = el('span', 'small', String(q.score)); sl.type = 'range'; sl.min = 1; sl.max = 80; sl.step = 1; sl.value = q.score; sl.dataset.key = 'pl#score'; sl.style.width = '308px';
    sl.oninput = () => { q.score = +sl.value; sv.textContent = sl.value; redraw(); }; sl.onchange = () => { sl.oninput(); save('score'); };
    sr.append(el('span', 'small selab', Planet.tx('strength against the others', 'fuerza contra los demás')), sl, sv); left.appendChild(sr);
    map.onmousemove = (ev) => {
      const b = map.getBoundingClientRect(), k = Math.floor((ev.clientX - b.left) / b.width * Planet.W), y = Math.floor((ev.clientY - b.top) / b.height * Planet.H), i = y * Planet.W + k; if (i < 0 || i >= d.t.length) return;
      const who = Planet.own[i]; const nm = who === 0 ? (Builder.desc?.label || me) : who > 0 ? others[who - 1].label : Planet.labelOf(d.names[d.b[i]].defName);
      tip.textContent = `${nm} · ${d.t[i].toFixed(0)} °C · ${d.r[i].toFixed(0)} mm · ${d.e[i].toFixed(0)} m · ${Planet.tx('swampy', 'pantanoso')} ${d.sw[i].toFixed(1)} · ${Planet.tx('the game\'s winner scored', 'el ganador del juego puntuó')} ${d.s[i].toFixed(0)}`;
    };
    right.append(map, tip, facts); wrap.append(left, right); card.appendChild(wrap);
    redraw();
  },
};
