// ⛰ MORE GROUND (Z3) in the builder: shaped caves, ore veins, ruins and weather that does something (runtime:
// brain/data/studioevents/GroundMore.cs), each made from a template and given to the biomes you choose.
//  - ON WHICH BIOMES: one patch file per thing (Patches\Biomes_<def>.xml) puts the map step into the biomes' extraGenSteps
//    (weather: into baseWeatherCommonalities, with its chance). Works the same for your biomes, the game's and other mods'.
//  - each card has a drawing made the runtime's way (the same shapes over a mountain map) with a seed.
'use strict';

const GROUND = {
  seed: 777, tx: (en, es) => Builder.tx([en, es]),
  el: () => BodyNodes.defElement(),
  step: (e) => WhenUI.child(e, 'genStep'),
  cls: (e) => (GROUND.step(e)?.getAttribute('Class') || '').split('.').pop(),
  fileOf: (def) => `${S.project}\\Patches\\Biomes_${def}.xml`,

  // ---- on which biomes ----
  // [{ b: 'TemperateForest', w: 1 }] from the patch file (w: a weather's chance)
  async biomesOf(def) {
    const f = GROUND.fileOf(def); if (!await api.exists(f)) return [];
    const txt = await api.read(f);
    return [...txt.matchAll(/<!-- biome (\S+)(?: ([\d.]+))? -->/g)].map(m => ({ b: m[1], w: m[2] ? +m[2] : 1 }));
  },
  async setBiomes(def, list, extra) {
    const f = GROUND.fileOf(def), weather = Builder.node?.kind === 'WeatherDef' && Builder.node.defName === def || extra?.weather;
    await Safety.step(t('sf.change', { name: def }), async () => {
      if (!list.length) { if (await api.exists(f)) await api.deleteFile(f); return; }
      const field = weather ? 'baseWeatherCommonalities' : 'extraGenSteps', steps = [def, ...(extra?.steps || [])];
      const inner = (w) => weather ? `<${def}>${w}</${def}>` : steps.map(s => `<li>${s}</li>`).join('');
      const one = ({ b, w }) => `  <!-- biome ${b}${weather ? ' ' + w : ''} -->
  <Operation Class="PatchOperationConditional">
    <xpath>Defs/BiomeDef[defName="${b}"]/${field}</xpath>
    <success>Always</success>
    <match Class="PatchOperationAdd">
      <xpath>Defs/BiomeDef[defName="${b}"]/${field}</xpath>
      <value>${inner(w)}</value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>Defs/BiomeDef[defName="${b}"]</xpath>
      <success>Always</success>
      <value>
        <${field}>${inner(w)}</${field}>
      </value>
    </nomatch>
  </Operation>`;
      await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<Patch>\n  <!-- Written by RW-mod studio: the biomes that have ${def}. Change them in its card. -->\n${list.map(one).join('\n')}\n</Patch>\n`);
    });
  },
  // the caves' floors need a second step after the game chose the ground (shared, written once)
  async ensureFloors(ns) {
    const f = `${S.project}\\Defs\\StudioShared_CaveFloors.xml`;
    if (!await api.exists(f)) await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by RW-mod studio: puts the floors and things into the Studio caves, after the game chose the ground. -->\n<Defs>\n  <GenStepDef>\n    <defName>${ns}_StudioCaveFloors</defName>\n    <order>222</order>\n    <genStep Class="${ns}.GenStep_StudioCaveFloors" />\n  </GenStepDef>\n</Defs>\n`);
    return `${ns}_StudioCaveFloors`;
  },
  async extras(def) {
    const e = GROUND.el(); if (!/GenStep_StudioCaves$/.test(GROUND.cls(e))) return {};
    return { steps: [await GROUND.ensureFloors(await StudioEventsUI.namespace())] };
  },
  async biomeChips(card, weather) {
    const def = Builder.node.defName, list = await GROUND.biomesOf(def);
    card.appendChild(el('div', 'stsub', GROUND.tx('On which biomes', 'En qué biomas')));
    const save = async (l) => { await GROUND.setBiomes(def, l, { ...(await GROUND.extras(def)), weather }); await Builder.reload(); };
    const box = el('div', 'bchips');
    list.forEach((x, i) => {
      const ch = el('span', 'bchip on', Planet.labelOf(x.b) + ' '); ch.title = x.b; ch.dataset.key = 'gm#biome#' + x.b;
      if (weather) { const n = AR.num(x.w, '1', 'gm#w#' + x.b, (v) => save(list.map((y, k) => k === i ? { ...y, w: +v || 1 } : y)), '52px'); ch.appendChild(n); }
      const rm = el('button', 'mini fdel', '×'); rm.dataset.key = 'gm#del#' + x.b; rm.onclick = () => save(list.filter((_, k) => k !== i)); ch.appendChild(rm); box.appendChild(ch);
    });
    const add = StudioEventsUI.defInput('BiomeDef', '', (v) => v && !list.some(x => x.b === v) && save([...list, { b: v, w: 1 }])); add.dataset.key = 'gm#addBiome'; box.appendChild(add);
    // one click: every biome of this mod
    const mine = (Overview.nodes || []).filter(n => n.kind === 'BiomeDef' && !list.some(x => x.b === n.defName));
    for (const n of mine.slice(0, 4)) { const b = el('button', 'mini', '＋ ' + (n.label || n.defName)); b.dataset.key = 'gm#mine#' + n.defName; b.onclick = () => save([...list, { b: n.defName, w: 1 }]); box.appendChild(b); }
    card.appendChild(box);
    if (!list.length) card.appendChild(el('div', 'small bad', GROUND.tx('No biome has it yet, so it never appears in the game. Choose at least one.', 'Ningún bioma lo tiene todavía, así que nunca aparece en el juego. Elige al menos uno.')));
    else { // try it on the first one
      GameTest.box(card, def, () => { const b = list[0].b; return weather ? { biome: b, weather: def } : { biome: b, hills: /Ruins/.test(GROUND.cls(GROUND.el())) ? 'SmallHills' : 'Mountainous' }; }, GROUND.tx('Try it in the game on: ', 'Probar en el juego en: ') + Planet.labelOf(list[0].b));
    }
  },

  // ---- the drawing: a mountain map with the caves / ore of the runtime's shapes ----
  N: 125,                                          // drawn at half size: 1 pixel = 2 cells
  mountain(seed) {
    const N = 250, n1 = BIOGEN.perlin(seed + 2), n2 = BIOGEN.perlin(seed + 3), m = new Uint8Array(N * N);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) m[z * N + x] = 0.5 + 0.5 * (BIOGEN.fbm(n1, x, z, 0.019, 3) + 0.25 * BIOGEN.fbm(n2, x, z, 0.045, 4)) > 0.58 ? 1 : 0;
    return m;
  },
  caves(m, g, rnd) {
    const N = 250, out = new Uint8Array(N * N), rock = (x, z) => x >= 0 && z >= 0 && x < N && z < N && m[z * N + x] === 1, set = (x, z) => { if (rock(x, z)) out[z * N + x] = 1; };
    const R = (a, b) => a + rnd() * (b - a), RI = (a, b) => Math.floor(R(a, b + 1)), all = []; for (let i = 0; i < m.length; i++) if (m[i]) all.push(i); if (all.length < 60) return out;
    const pick = () => { const i = all[Math.floor(rnd() * all.length)]; return [i % N, Math.floor(i / N)]; };
    const carve = (x, z, w) => { const r = Math.max(0.6, w / 2), k = Math.ceil(r); for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) if (dx * dx + dz * dz <= r * r) set(Math.floor(x) + dx, Math.floor(z) + dz); };
    const path = (a, b, w, bend) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 0.5) return; const ux = dx / len, uz = dz / len, amp = Math.min(len * 0.15, 6) * bend, ph = R(0, 6.28); for (let d = 0; d <= len; d += 0.6) { const o = Math.sin(ph + d / len * 7) * amp * Math.sin(d / len * Math.PI); carve(a[0] + ux * d - uz * o, a[1] + uz * d + ux * o, w); } };
    const outside = (c) => { for (let r = 2; r < 90; r += 2) for (let k = 0; k < 24; k++) { const x = Math.floor(c[0] + Math.sin(k * 15 * Math.PI / 180) * r), z = Math.floor(c[1] + Math.cos(k * 15 * Math.PI / 180) * r); if (x >= 0 && z >= 0 && x < N && z < N && !rock(x, z)) return [x, z]; } return null; };
    const block = (x0, z0, w, h) => { for (let x = 0; x < w; x++) for (let z = 0; z < h; z++) set(x0 + x, z0 + z); };
    const n = RI(g.count[0], g.count[1]), size = () => R(g.size[0], g.size[1]);
    if (g.shape === 'Rooms') {
      const spots = [], ns = BIOGEN.perlin(GROUND.seed + 40);
      for (let i = 0; i < n * 30 && spots.length < n; i++) {
        const c = pick(), r = size(), ri = Math.ceil(r); if (spots.some(s => Math.hypot(s[0] - c[0], s[1] - c[1]) < g.size[1] * 2 + 2)) continue;
        if (!rock(c[0] + ri, c[1]) || !rock(c[0] - ri, c[1]) || !rock(c[0], c[1] + ri) || !rock(c[0], c[1] - ri)) continue;
        spots.push(c); const k = Math.ceil(r * 1.4);
        for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) if (Math.hypot(dx, dz) < r * (1 + 0.35 * BIOGEN.fbm(ns, c[0] + dx, c[1] + dz, 0.18, 3))) set(c[0] + dx, c[1] + dz);
      }
      if (g.corridor > 0 && spots.length) {
        const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), joined = [spots[0]];
        for (const s of spots.slice(1).sort((a, b) => D(a, spots[0]) - D(b, spots[0]))) { const to = joined.slice().sort((a, b) => D(a, s) - D(b, s))[0]; if (D(to, s) < 70) path(s, to, g.corridor, 1); joined.push(s); }
        if (g.open) for (let i = 0; i < Math.max(1, Math.floor(spots.length / 6)); i++) { const s = spots[Math.floor(rnd() * spots.length)], o = outside(s); if (o) path(s, o, g.corridor, 0.6); }
      }
    } else if (g.shape === 'Maze') {
      const w = Math.max(1, Math.round((g.size[0] + g.size[1]) / 2)), st = w + 2, nx = Math.floor((N - 6) / st), seen = new Uint8Array(nx * nx);
      const mid = (x, z) => [3 + x * st + (w >> 1), 3 + z * st + (w >> 1)], ok = (x, z) => x >= 0 && z >= 0 && x < nx && z < nx && !seen[z * nx + x] && rock(...mid(x, z));
      const starts = [...Array(nx * nx).keys()].sort(() => rnd() - 0.5);
      for (const s of starts) {
        const sx = s % nx, sz = Math.floor(s / nx); if (!ok(sx, sz)) continue; const stack = [[sx, sz]]; seen[s] = 1; block(3 + sx * st, 3 + sz * st, w, w); let made = 1;
        while (stack.length) {
          const c = stack[stack.length - 1], next = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => ok(c[0] + d[0], c[1] + d[1])); if (!next.length) { stack.pop(); continue; }
          const d = next[Math.floor(rnd() * next.length)], q = [c[0] + d[0], c[1] + d[1]]; seen[q[1] * nx + q[0]] = 1; block(3 + q[0] * st, 3 + q[1] * st, w, w); made++;
          block(3 + Math.min(c[0], q[0]) * st + (d[0] ? w : 0), 3 + Math.min(c[1], q[1]) * st + (d[1] ? w : 0), d[0] ? 2 : w, d[1] ? 2 : w); stack.push(q);
        }
        if (g.open && made > 4) { const c = mid(sx, sz), o = outside(c); if (o) path(c, o, w, 0); }
      }
    } else if (g.shape === 'Spiral') {
      for (let i = 0; i < n; i++) {
        const c = pick(), w = size(), gap = Math.max(w + 1.5, g.winding), a = R(0, 6.28), sg = rnd() < 0.5 ? 1 : -1; let last = c; carve(c[0], c[1], w * 1.8);
        for (let th = 0; th < 6.28 * 4;) { const r = gap * th / 6.28, v = [c[0] + Math.cos(a + th * sg) * r, c[1] + Math.sin(a + th * sg) * r]; if (v[0] < 0 || v[1] < 0 || v[0] >= N || v[1] >= N) break; last = v; carve(v[0], v[1], w); th += 0.6 / Math.max(1, r); }
        if (g.open && rock(Math.floor(last[0]), Math.floor(last[1]))) { const o = outside(last); if (o) path(last, o, w, 0.4); }
      }
    } else if (g.shape === 'Halls') {
      for (let i = 0; i < n; i++) {
        const c = pick(), wi = Math.max(1, Math.round(size())), len = RI(18, 45), ac = i % 2 === 0, a = ac ? [c[0] - (len >> 1), c[1]] : [c[0], c[1] - (len >> 1)];
        block(a[0] - (ac ? 0 : wi >> 1), a[1] - (ac ? wi >> 1 : 0), ac ? len : wi, ac ? wi : len);
        for (let k = 6; k < len - 4; k += RI(7, 11)) { const s = RI(3, 5), off = rnd() < 0.5 ? wi - (wi >> 1) : -(wi >> 1) - s; block(a[0] + (ac ? k : off), a[1] + (ac ? off : k), s, s); }
        if (g.open) { const o = outside(a); if (o) path(a, o, wi, 0); }
      }
    } else {   // Tunnels: a walk like the game's digger (a start on the edge, turning, thinner and thinner, splitting)
      const edge = all.filter(i => !rock(i % N + 1, Math.floor(i / N)) || !rock(i % N, Math.floor(i / N) + 1));
      const dig = (x, z, dir, w, depth) => { const nd = BIOGEN.perlin(Math.floor(rnd() * 1e9)); let k = 0; while (w >= 1.4 && k < 400) { if (!rock(Math.floor(x), Math.floor(z)) && k > 3) break; carve(x, z, w); dir += BIOGEN.fbm(nd, k * 0.12, 0.5, 1, 3) * g.winding * Math.PI / 180; x += Math.cos(dir); z += Math.sin(dir); w -= 0.034; k++; if (depth < 3 && k > 10 && w > 1.8 && rnd() < g.branches * 0.3) dig(x, z, dir + (rnd() < 0.5 ? 1 : -1) * R(0.7, 1.57), w - R(0.2, 0.4), depth + 1); } };
      const mountains = Math.max(1, Math.round(all.length / 6000));
      for (let i = 0; i < n * mountains; i++) { const from = g.open && edge.length ? edge : all, q = from[Math.floor(rnd() * from.length)], x = q % N, z = Math.floor(q / N); let best = 0, bd = -1; for (let a = 0; a < 8; a++) { let d = 0; while (d < 40 && rock(Math.floor(x + Math.cos(a * 0.785) * d), Math.floor(z + Math.sin(a * 0.785) * d))) d++; if (d > bd) { bd = d; best = a * 0.785; } } dig(x, z, best, size(), 0); }
    }
    return out;
  },
  ores(m, cv, veins, rnd) {
    const N = 250, out = new Int16Array(N * N).fill(-1), R = (a, b) => a + rnd() * (b - a), free = (x, z) => x >= 0 && z >= 0 && x < N && z < N && m[z * N + x] && !cv[z * N + x] && out[z * N + x] < 0;
    const byCave = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && z + b >= 0 && x + a < N && z + b < N && cv[(z + b) * N + x + a]);
    veins.forEach((v, vi) => {
      const from = []; for (let i = 0; i < N * N; i++) if (free(i % N, Math.floor(i / N)) && (v.shape !== 'Ring' || byCave(i % N, Math.floor(i / N)))) from.push(i); if (!from.length) return;
      for (let c = Math.round(R(v.count[0], v.count[1])); c > 0; c--) {
        const q = from[Math.floor(rnd() * from.length)], sx = q % N, sz = Math.floor(q / N), want = Math.round(R(v.size[0], v.size[1])); let done = 0; const set = (x, z) => { if (done < want && free(x, z)) { out[z * N + x] = vi; done++; } };
        if (v.shape === 'Vein') { let x = sx, z = sz, dir = R(0, 6.28); for (let k = 0; k < want * 6 && done < want; k++) { const r = Math.max(0.5, v.width / 2), kk = Math.ceil(r); for (let a = -kk; a <= kk; a++) for (let b = -kk; b <= kk; b++) if (a * a + b * b <= r * r) set(Math.floor(x) + a, Math.floor(z) + b); dir += R(-0.38, 0.38); x += Math.cos(dir) * 0.8; z += Math.sin(dir) * 0.8; if (x < 0 || z < 0 || x >= N || z >= N) { x = sx; z = sz; dir += Math.PI; } } }
        else if (v.shape === 'Dust') { const r = Math.sqrt(want * 8 / Math.PI); for (let k = 0; k < want * 6 && done < want; k++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * r; set(Math.floor(sx + Math.cos(a) * d), Math.floor(sz + Math.sin(a) * d)); } }
        else { const open = [[sx, sz]], seen = new Set([sz * N + sx]); while (open.length && done < want) { const [x, z] = v.shape === 'Ring' ? open.shift() : open.splice(Math.floor(rnd() * Math.min(open.length, 6)), 1)[0]; set(x, z); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const k = (z + b) * N + x + a; if (seen.has(k) || !free(x + a, z + b) || (v.shape === 'Ring' && !byCave(x + a, z + b))) continue; seen.add(k); open.push([x + a, z + b]); } } }
      }
    });
    return out;
  },
  VC: ['#e8c34a', '#6fd3e8', '#e86f6f', '#9be86f', '#c58af0', '#f0a35a'],
  draw(canvas, g, veins) {
    const N = 250, m = GROUND.mountain(GROUND.seed), rnd = BIOGEN.rng(GROUND.seed + 9), cv = g ? GROUND.caves(m, g, rnd) : GROUND.caves(m, { shape: 'Rooms', count: [6, 6], size: [3, 5], corridor: 2, open: true, winding: 8, branches: 0 }, rnd), ov = veins ? GROUND.ores(m, cv, veins, rnd) : null;
    const x = canvas.getContext('2d'), img = x.createImageData(N, N), cols = GROUND.VC.map(c => BIOGEN.rgb(c)); let nc = 0; const no = {};
    for (let i = 0; i < N * N; i++) { let c = m[i] ? (cv[i] ? (nc++, [150, 138, 122]) : [74, 68, 64]) : [92, 110, 66]; if (ov && ov[i] >= 0) { c = cols[ov[i] % cols.length]; no[ov[i]] = (no[ov[i]] || 0) + 1; } img.data.set([...c, 255], i * 4); }
    x.putImageData(img, 0, 0); canvas.dataset.caves = nc; canvas.dataset.ores = Object.values(no).reduce((a, b) => a + b, 0);
    return { caves: nc, ores: no };
  },
  // the drawing with its seed button; get() gives [caves, veins] of the moment
  preview(card, get) {
    const row = el('div', 'whrow'), c = el('canvas', 'bgcanvas'); c.width = 250; c.height = 250; c.dataset.key = 'gm#preview'; c.classList.add('gmprev');
    const redraw = () => GROUND.draw(c, ...get());
    const b = el('button', 'mini', '🎲 ' + GROUND.tx('another mountain', 'otra montaña')); b.dataset.key = 'gm#reroll'; b.onclick = () => { GROUND.seed = Math.floor(Math.random() * 1e9); redraw(); };
    row.append(b, el('span', 'small dim', GROUND.tx('an example: every map is different', 'un ejemplo: cada mapa es distinto'))); card.append(row, c); redraw();
    return redraw;
  },

  // ---- small widgets on a field of the genStep ----
  txt(...a) { const i = PX.txt(...a); i.classList.add('gmsmall'); return i; },
  two(v, d) { const p = String(v || d).split('~').map(Number); return [p[0], p.length > 1 ? p[1] : p[0]]; },
  range(card, e, f, d, en, es, min, max, step) {
    const cur = GROUND.two(WhenUI.val(e, f), d), P = 'genStep/' + f;
    const set = () => { const a = Math.min(+i.value, +j.value), b = Math.max(+i.value, +j.value); Builder.edit([{ op: 'set', path: P, value: a === b ? String(a) : a + '~' + b }]); };
    const mk = (k) => { const n = el('input'); n.type = 'number'; n.min = min; n.max = max; n.step = step; n.value = cur[k]; n.style.width = '64px'; n.dataset.key = `gm#${f}#${k}`; n.onchange = set; return n; };
    const i = mk(0), j = mk(1); PX.row(card, GROUND.tx(en, es), i, GROUND.tx('to', 'a'), j);
  },
  // things left inside (caves, ruins): [thing, how many, stack]
  things(card, e, en, es) {
    PX.sub(card, GROUND.tx(en, es)); const list = WhenUI.kids(WhenUI.child(e, 'things')), P = (i) => `genStep/things/li[${i}]/`;
    list.forEach((li, i) => {
      const w = StudioEventsUI.defInput('ThingDef', WhenUI.val(li, 'thing'), (v) => PX.set(P(i) + 'thing', v)); w.dataset.key = `gm#th#${i}`;
      const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `genStep/things/li[${i}]` }]);
      PX.line(card, w, GROUND.tx('how many', 'cuántas'), GROUND.txt(WhenUI.val(li, 'count'), '3~6', `gm#th#${i}#count`, (v) => PX.set(P(i) + 'count', v), '60px'), GROUND.tx('in stacks of', 'en montones de'), GROUND.txt(WhenUI.val(li, 'stack'), '1', `gm#th#${i}#stack`, (v) => PX.set(P(i) + 'stack', v), '60px'), rm);
    });
    const add = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'set', path: P(list.length) + 'thing', value: v }, { op: 'set', path: P(list.length) + 'count', value: '3~6' }])); add.dataset.key = 'gm#addThing'; PX.row(card, GROUND.tx('＋ a thing', '＋ una cosa'), add);
  },

  cavesOf(e) { const v = (f, d) => { const s = WhenUI.val(e, f); return s == null || s === '' ? d : s; }; return { shape: v('shape', 'Rooms'), count: GROUND.two(v('count', '8~14')), size: GROUND.two(v('size', '3~6')), corridor: +v('corridor', 2), winding: +v('winding', 8), branches: +v('branches', 0.1), open: v('open', 'true') !== 'false' }; },
  CAVES: { Rooms: ['rooms joined by corridors', 'salas unidas por pasillos'], Tunnels: ['winding tunnels', 'túneles que serpentean'], Maze: ['a maze', 'un laberinto'], Spiral: ['spirals', 'espirales'], Halls: ['straight halls with side rooms', 'galerías rectas con cuartos'] },
  async cavesCard(card) {
    const e = GROUND.step(GROUND.el()), g = GROUND.cavesOf(e), set = (f, v) => PX.set('genStep/' + f, v);
    GROUND.preview(card, () => [g, null]);
    PX.row(card, GROUND.tx('shape', 'forma'), AR.sel(Object.entries(GROUND.CAVES).map(([k, l]) => [k, Builder.tx(l)]), g.shape, 'gm#shape', (v) => {
      // numbers that suit the shape, when you change it
      const D = { Rooms: ['8~14', '3~6'], Tunnels: ['2~4', '3~5'], Maze: ['1', '2'], Spiral: ['2~3', '2~3'], Halls: ['6~10', '2~4'] }[v];
      Builder.edit([{ op: 'set', path: 'genStep/shape', value: v }, { op: 'set', path: 'genStep/count', value: D[0] }, { op: 'set', path: 'genStep/size', value: D[1] }]);
    }));
    if (g.shape !== 'Maze') GROUND.range(card, e, 'count', '8~14', ...(g.shape === 'Tunnels' ? ['tunnels in each mountain', 'túneles en cada montaña'] : ['how many', 'cuántas']), 1, 60, 1);
    GROUND.range(card, e, 'size', '3~6', ...(g.shape === 'Rooms' ? ['size of a room (radius)', 'tamaño de una sala (radio)'] : ['width', 'ancho']), 1, 25, 0.5);
    if (g.shape === 'Rooms') PX.row(card, GROUND.tx('corridors between them: width (0 = none)', 'pasillos entre ellas: ancho (0 = ninguno)'), AR.num(g.corridor, '2', 'gm#corridor', (v) => set('corridor', v)));
    if (g.shape === 'Tunnels') { PX.row(card, GROUND.tx('how much they turn (0 = straight, 8 = the game\'s)', 'cuánto giran (0 = rectos, 8 = los del juego)'), AR.num(g.winding, '8', 'gm#winding', (v) => set('winding', v))); PX.row(card, GROUND.tx('chance to split', 'probabilidad de dividirse'), AR.num(g.branches, '0.1', 'gm#branches', (v) => set('branches', v))); }
    if (g.shape === 'Spiral') PX.row(card, GROUND.tx('space between its turns', 'espacio entre sus vueltas'), AR.num(g.winding, '8', 'gm#winding', (v) => set('winding', v)));
    PX.row(card, GROUND.tx('they can be entered from outside', 'se puede entrar desde fuera'), AR.check(g.open, 'gm#open', (on) => set('open', on ? 'true' : 'false')), g.open ? null : GROUND.tx('(hidden: found by mining)', '(escondidas: se encuentran al excavar)'));
    const fl = StudioEventsUI.defInput('TerrainDef', WhenUI.val(e, 'floor'), (v) => set('floor', v)); fl.dataset.key = 'gm#floor';
    PX.row(card, GROUND.tx('floor (empty: the rock\'s)', 'suelo (vacío: el de la roca)'), fl, GROUND.tx('on this part of it (0-1)', 'en esta parte (0-1)'), AR.num(WhenUI.val(e, 'floorChance'), '1', 'gm#floorChance', (v) => set('floorChance', v), '56px'));
    GROUND.things(card, e, 'Inside them (on the whole map)', 'Dentro (en todo el mapa)');
    PX.help(card, GROUND.tx('Caves need mountains: raise "mountains x" in the biome\'s "the map\'s shape", or test on a mountainous tile. The game\'s own caves stay; turn them off in the biome with "no caves".', 'Las cuevas necesitan montañas: sube "montañas x" en "la forma del mapa" del bioma, o prueba en una casilla montañosa. Las cuevas del juego siguen; quítalas en el bioma con "sin cuevas".'));
    await GROUND.biomeChips(card);
  },

  VEINS: { Vein: ['a winding vein', 'una veta que serpentea'], Lump: ['a lump (like the game)', 'un bulto (como el juego)'], Ring: ['along the walls of caves', 'en las paredes de las cuevas'], Dust: ['single blocks spread out', 'bloques sueltos repartidos'] },
  veinsOf(e) { return WhenUI.kids(WhenUI.child(e, 'veins')).map(li => ({ ore: WhenUI.val(li, 'ore'), shape: WhenUI.val(li, 'shape') || 'Vein', count: GROUND.two(WhenUI.val(li, 'count'), '3~6'), size: GROUND.two(WhenUI.val(li, 'size'), '20~40'), width: +(WhenUI.val(li, 'width') || 1.5) })); },
  async veinsCard(card) {
    const e = GROUND.step(GROUND.el()), list = GROUND.veinsOf(e), P = (i) => `genStep/veins/li[${i}]/`;
    GROUND.preview(card, () => [null, list]);
    list.forEach((v, i) => {
      const box = el('div', 'bsub'); const sw = el('span', 'bgsw'); sw.style.background = GROUND.VC[i % GROUND.VC.length];
      const ore = StudioEventsUI.defInput('ThingDef', v.ore, (x) => PX.set(P(i) + 'ore', x)); ore.dataset.key = `gm#v#${i}#ore`;
      const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `genStep/veins/li[${i}]` }]);
      PX.line(box, sw, ore, AR.sel(Object.entries(GROUND.VEINS).map(([k, l]) => [k, Builder.tx(l)]), v.shape, `gm#v#${i}#shape`, (x) => PX.set(P(i) + 'shape', x)), rm);
      PX.line(box, GROUND.tx('how many on a map', 'cuántas en un mapa'), GROUND.txt(v.count.join('~'), '3~6', `gm#v#${i}#count`, (x) => PX.set(P(i) + 'count', x), '64px'), GROUND.tx('blocks in each', 'bloques en cada una'), GROUND.txt(v.size.join('~'), '20~40', `gm#v#${i}#size`, (x) => PX.set(P(i) + 'size', x), '64px'), ...(v.shape === 'Vein' ? [GROUND.tx('thick', 'grosor'), AR.num(v.width, '1.5', `gm#v#${i}#width`, (x) => PX.set(P(i) + 'width', x), '56px')] : []));
      card.appendChild(box);
    });
    // the ore blocks of the game and of this mod
    const add = el('div', 'bchips'); const own = (Overview.nodes || []).filter(n => /_Mineable/.test(n.defName)).map(n => [n.defName, n.label || n.defName]);
    for (const [d, l] of [['MineableSteel', GROUND.tx('steel', 'acero')], ['MineableComponentsIndustrial', GROUND.tx('components', 'componentes')], ['MineableSilver', GROUND.tx('silver', 'plata')], ['MineableGold', GROUND.tx('gold', 'oro')], ['MineableUranium', GROUND.tx('uranium', 'uranio')], ['MineablePlasteel', GROUND.tx('plasteel', 'plastiacero')], ['MineableJade', GROUND.tx('jade', 'jade')], ...own]) {
      const b = el('button', 'mini', '＋ ' + l); b.dataset.key = 'gm#add#' + d; b.onclick = () => Builder.edit([{ op: 'set', path: P(list.length) + 'ore', value: d }, { op: 'set', path: P(list.length) + 'shape', value: 'Vein' }, { op: 'set', path: P(list.length) + 'count', value: '3~6' }, { op: 'set', path: P(list.length) + 'size', value: '20~40' }]); add.appendChild(b);
    }
    PX.row(card, GROUND.tx('add an ore', 'añadir un mineral'), add);
    const go = el('input'); go.type = 'range'; go.min = 0; go.max = 1; go.step = 0.05; go.value = WhenUI.val(e, 'gameOres') || 1; go.dataset.key = 'gm#gameOres'; const gl = el('span', 'small', Math.round(go.value * 100) + '%'); go.oninput = () => { gl.textContent = Math.round(go.value * 100) + '%'; }; go.onchange = () => PX.set('genStep/gameOres', go.value);
    PX.row(card, GROUND.tx('the game\'s own ore that stays', 'el mineral del juego que se queda'), go, gl);
    PX.help(card, GROUND.tx('An ore is a block of rock ("MineableSteel"). For a mineral of your own, make it with "Mineral" first: its block appears here.', 'Un mineral es un bloque de roca ("MineableSteel"). Para uno tuyo, créalo primero con "Mineral": su bloque aparece aquí.'));
    await GROUND.biomeChips(card);
  },

  RUINS: { House: ['broken houses', 'casas rotas'], StoneCircle: ['circles of stones', 'círculos de piedras'], Temple: ['temples with columns', 'templos con columnas'], Walls: ['old walls', 'muros viejos'] },
  async ruinsCard(card) {
    const e = GROUND.step(GROUND.el()), set = (f, v) => PX.set('genStep/' + f, v), have = WhenUI.kids(WhenUI.child(e, 'shapes')).map(x => x.textContent.trim());
    const ch = el('div', 'bchips');
    for (const [k, l] of Object.entries(GROUND.RUINS)) { const on = !have.length || have.includes(k); const b = el('button', 'mini' + (on ? ' active' : ''), (on ? '✓ ' : '') + Builder.tx(l)); b.dataset.key = 'gm#ruin#' + k; b.onclick = () => { const all = Object.keys(GROUND.RUINS), now = have.length ? have : all, next = now.includes(k) ? now.filter(x => x !== k) : [...now, k]; if (!next.length) return; Builder.edit([{ op: 'remove', path: 'genStep/shapes' }, ...(next.length === all.length ? [] : next.map((x, i) => ({ op: 'set', path: `genStep/shapes/li[${i}]`, value: x })))]); }; ch.appendChild(b); }
    PX.row(card, GROUND.tx('what they are', 'qué son'), ch);
    GROUND.range(card, e, 'count', '3~6', 'how many on a map', 'cuántas en un mapa', 1, 40, 1);
    GROUND.range(card, e, 'size', '7~15', 'size (cells)', 'tamaño (casillas)', 5, 40, 1);
    const mat = StudioEventsUI.defInput('ThingDef', WhenUI.val(e, 'material'), (v) => set('material', v)); mat.dataset.key = 'gm#material';
    PX.row(card, GROUND.tx('made of (empty: the stone of the map)', 'hechas de (vacío: la piedra del mapa)'), mat);
    const fl = StudioEventsUI.defInput('TerrainDef', WhenUI.val(e, 'floor'), (v) => set('floor', v)); fl.dataset.key = 'gm#floor'; PX.row(card, GROUND.tx('floor (empty: tiles of that stone)', 'suelo (vacío: baldosas de esa piedra)'), fl);
    const br = el('input'); br.type = 'range'; br.min = 0; br.max = 0.95; br.step = 0.05; br.value = WhenUI.val(e, 'broken') || 0.4; br.dataset.key = 'gm#broken'; br.onchange = () => set('broken', br.value); PX.row(card, GROUND.tx('how broken', 'cómo de rotas'), br, Math.round(br.value * 100) + '%');
    GROUND.things(card, e, 'Left inside (in each ruin)', 'Lo que queda dentro (en cada ruina)');
    const gd = StudioEventsUI.defInput('PawnKindDef', WhenUI.val(e, 'guards'), (v) => set('guards', v)); gd.dataset.key = 'gm#guards';
    PX.row(card, GROUND.tx('someone lives there', 'alguien vive ahí'), gd, GROUND.tx('how many', 'cuántos'), GROUND.txt(WhenUI.val(e, 'guardCount'), '1~3', 'gm#guardCount', (v) => set('guardCount', v), '56px'), GROUND.tx('chance', 'probabilidad'), AR.num(WhenUI.val(e, 'guardChance'), '0.3', 'gm#guardChance', (v) => set('guardChance', v), '56px'));
    PX.help(card, GROUND.tx('For a ruin with rooms you design yourself, use "Procedural place": it can be given to biomes the same way.', 'Para una ruina con habitaciones diseñadas por ti, usa "Lugar procedural": se puede dar a biomas de la misma manera.'));
    await GROUND.biomeChips(card);
  },

  // ---- weather ----
  async weatherCard(card) {
    const e = GROUND.el(), k = WhenUI.extIndex(e, 'ModExtension_StudioWeather'), x = k >= 0 ? WhenUI.ext(e, 'ModExtension_StudioWeather') : null, P = `modExtensions/li[${k}]/`, set = (f, v) => PX.set(f, v);
    const num = (f, ph, en, es) => PX.row(card, GROUND.tx(en, es), AR.num(WhenUI.val(e, f), ph, 'gw#' + f, (v) => set(f, v)));
    num('rainRate', '0', 'rain (0-1, more = heavier)', 'lluvia (0-1, más = más fuerte)'); num('snowRate', '0', 'snow', 'nieve'); num('windSpeedFactor', '1', 'wind x', 'viento x'); num('moveSpeedMultiplier', '1', 'walking speed x', 'velocidad al andar x'); num('accuracyMultiplier', '1', 'aim x', 'puntería x');
    PX.row(card, GROUND.tx('temperatures it comes with (°C)', 'temperaturas con las que viene (°C)'), GROUND.txt(WhenUI.val(e, 'temperatureRange'), '-999~999', 'gw#temperatureRange', (v) => set('temperatureRange', v), '90px'));
    // the colour of the light (the game keeps four: day, dusk, night's edge, night)
    const day = WhenUI.child(e, 'skyColorsDay'); const c0 = (WhenUI.val(day, 'sky') || '(1,1,1)').replace(/[()]/g, '').split(',').map(Number), hex = '#' + c0.map(v => Math.round(Math.min(1, Math.max(0, v || 0)) * 255).toString(16).padStart(2, '0')).join('');
    const col = el('input'); col.type = 'color'; col.value = hex; col.dataset.key = 'gw#sky';
    col.onchange = () => { const n = parseInt(col.value.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255), s = (f) => '(' + rgb.map(v => (v * f).toFixed(2)).join(',') + ')'; Builder.edit([['skyColorsDay', 1], ['skyColorsDusk', 0.85], ['skyColorsNightEdge', 0.5], ['skyColorsNightMid', 0.45]].flatMap(([f, m]) => [{ op: 'set', path: f + '/sky', value: s(m) }, { op: 'set', path: f + '/overlay', value: s(m * 0.85) }])); };
    PX.row(card, GROUND.tx('colour of the light', 'color de la luz'), col);
    PX.sub(card, GROUND.tx('What it does to whoever is outside', 'Qué le hace a quien está fuera'));
    if (!x) { const b = el('button', 'mini', GROUND.tx('＋ it does something', '＋ que haga algo')); b.dataset.key = 'gw#on'; b.onclick = async () => { await PX.addExt('ModExtension_StudioWeather', [['hediff', 'ToxicBuildup'], ['severityPerHour', '0.02']]); await StudioEventsUI.build(); }; card.appendChild(b); }
    else {
      const di = (type, f, en, es, ...more) => { const w = StudioEventsUI.defInput(type, WhenUI.val(x, f), (v) => set(P + f, v)); w.dataset.key = 'gw#' + f; PX.row(card, GROUND.tx(en, es), w, ...more); };
      di('HediffDef', 'hediff', 'gives this condition', 'da este estado', GROUND.tx('each hour', 'cada hora'), AR.num(WhenUI.val(x, 'severityPerHour'), '0.05', 'gw#severityPerHour', (v) => set(P + 'severityPerHour', v), '60px'));
      di('DamageDef', 'damage', 'hurts with', 'hiere con', GROUND.tx('each hour', 'cada hora'), AR.num(WhenUI.val(x, 'damagePerHour'), '1', 'gw#damagePerHour', (v) => set(P + 'damagePerHour', v), '60px'));
      const fl = (f, d, en, es) => [AR.check((WhenUI.val(x, f) || d) === 'true', 'gw#' + f, (on) => set(P + f, on ? 'true' : 'false')), GROUND.tx(en, es)];
      PX.row(card, GROUND.tx('to whom', 'a quién'), ...fl('people', 'true', 'people', 'personas'), ...fl('animals', 'true', 'animals', 'animales'), ...fl('mechs', 'false', 'mechanoids', 'mecanoides'));
      PX.row(card, GROUND.tx('plants that die each day (0.1 = one in ten)', 'plantas que mueren al día (0,1 = una de cada diez)'), AR.num(WhenUI.val(x, 'plantsDiePerDay'), '0', 'gw#plantsDiePerDay', (v) => set(P + 'plantsDiePerDay', v)));
      di('ThingDef', 'gearThatProtects', 'wearing this protects', 'llevar esto protege');
    }
    await GROUND.biomeChips(card, true);
    PX.help(card, GROUND.tx('The number of each biome is its chance next to its other weathers (clear sky is usually 18, rain 2).', 'El número de cada bioma es su probabilidad junto a sus otros climas (el cielo despejado suele tener 18, la lluvia 2).'));
  },
  async placeBiomes(card) { await GROUND.biomeChips(card); },
};

const gmCard = (fn) => async (card) => { try { await fn(card); } catch (e) { card.appendChild(el('div', 'small bad', String(e.message || e))); } };
const isStep = (c) => () => BodyNodes.defElement()?.tagName === 'GenStepDef' && GROUND.cls(BodyNodes.defElement()) === c;
window.BUILD_SPECIALS.studioCaves = { has: isStep('GenStep_StudioCaves'), render: gmCard(GROUND.cavesCard) };
window.BUILD_SPECIALS.studioVeins = { has: isStep('GenStep_StudioVeins'), render: gmCard(GROUND.veinsCard) };
window.BUILD_SPECIALS.studioRuins = { has: isStep('GenStep_StudioRuins'), render: gmCard(GROUND.ruinsCard) };
window.BUILD_SPECIALS.placeBiomes = { has: isStep('GenStep_StudioPlace'), render: gmCard(GROUND.placeBiomes) };
window.BUILD_SPECIALS.studioWeather = { has: () => true, render: gmCard(GROUND.weatherCard) };
window.BUILD_CAPS.push(
  { id: 'studioCaves', g: 'basic', special: 'studioCaves', t: ['🕳 The caves: shape, size, floor, what is inside, biomes', '🕳 Las cuevas: forma, tamaño, suelo, qué hay dentro, biomas'], kinds: ['auto'] },
  { id: 'studioVeins', g: 'basic', special: 'studioVeins', t: ['⛏ The ore veins: which, how many, their shape, biomes', '⛏ Las vetas: cuáles, cuántas, su forma, biomas'], kinds: ['auto'] },
  { id: 'studioRuins', g: 'basic', special: 'studioRuins', t: ['🏛 The ruins: what they are, material, contents, biomes', '🏛 Las ruinas: qué son, material, contenido, biomas'], kinds: ['auto'] },
  { id: 'placeBiomes', g: 'basic', special: 'placeBiomes', t: ['🌍 This place on the maps of some biomes', '🌍 Este lugar en los mapas de algunos biomas'], kinds: ['auto'] },
  { id: 'studioWeather', g: 'basic', special: 'studioWeather', core: ['weather'], t: ['🌧 The weather: rain, light, what it does, biomes', '🌧 El clima: lluvia, luz, qué hace, biomas'], kinds: ['weather'] },
);

const gmStep = (cls, order, inner) => [`  <GenStepDef>
    <defName>{P}_{N}</defName>
    <order>${order}</order>
    <genStep Class="{NS}.${cls}">
${inner}
    </genStep>
  </GenStepDef>`];
window.BUILD_TEMPLATES.push(
  { id: 'cavesStudio', cat: 'world', icon: '🕳', t: ['Caves with a shape (rooms, tunnels, maze, spiral, halls)', 'Cuevas con forma (salas, túneles, laberinto, espiral, galerías)'],
    d: ['Caves inside the mountains of the biomes you choose: round rooms joined by corridors, winding tunnels, a maze, spirals or straight halls. How many, how wide, hidden or open, their own floor and what is inside. With a drawing.', 'Cuevas dentro de las montañas de los biomas que elijas: salas redondas unidas por pasillos, túneles que serpentean, un laberinto, espirales o galerías rectas. Cuántas, cómo de anchas, escondidas o abiertas, su suelo y qué hay dentro. Con un dibujo.'],
    label: ['mushroom caves', 'cuevas de setas'], file: 'MapGen', xml: gmStep('GenStep_StudioCaves', 21, `      <shape>Rooms</shape>
      <count>8~14</count>
      <size>3~6</size>
      <corridor>2</corridor>
      <floor>SoilRich</floor>
      <floorChance>0.5</floorChance>
      <things>
        <li>
          <thing>Agarilux</thing>
          <count>10~20</count>
        </li>
        <li>
          <thing>Glowstool</thing>
          <count>20~40</count>
        </li>
      </things>`) },
  { id: 'veinsStudio', cat: 'world', icon: '⛏', t: ['Ore veins (which ores, how many, their shape)', 'Vetas de mineral (cuáles, cuántas, su forma)'],
    d: ['Ore in the rock of the biomes you choose: long veins, lumps, a layer along the cave walls or loose blocks. You say which ores, how many and how big, and how much of the game\'s own ore stays.', 'Mineral en la roca de los biomas que elijas: vetas largas, bultos, una capa en las paredes de las cuevas o bloques sueltos. Tú dices cuáles, cuántas y cómo de grandes, y cuánto queda del mineral del juego.'],
    label: ['gold veins', 'vetas de oro'], file: 'MapGen', xml: gmStep('GenStep_StudioVeins', 205, `      <veins>
        <li>
          <ore>MineableGold</ore>
          <shape>Vein</shape>
          <count>4~7</count>
          <size>15~30</size>
          <width>1.5</width>
        </li>
        <li>
          <ore>MineableSteel</ore>
          <shape>Lump</shape>
          <count>6~10</count>
          <size>25~45</size>
        </li>
      </veins>
      <gameOres>0.5</gameOres>`) },
  { id: 'ruinsStudio', cat: 'world', icon: '🏛', t: ['Ancient ruins (houses, stone circles, temples, walls)', 'Ruinas antiguas (casas, círculos de piedra, templos, muros)'],
    d: ['Broken buildings on the maps of the biomes you choose: their kind, size, material, how broken they are, what is left inside and who lives there.', 'Construcciones rotas en los mapas de los biomas que elijas: su tipo, tamaño, material, cómo de rotas están, qué queda dentro y quién vive ahí.'],
    label: ['old temples', 'templos viejos'], file: 'MapGen', xml: gmStep('GenStep_StudioRuins', 751, `      <shapes>
        <li>Temple</li>
        <li>StoneCircle</li>
      </shapes>
      <count>3~5</count>
      <size>9~16</size>
      <broken>0.35</broken>
      <things>
        <li>
          <thing>Silver</thing>
          <count>1~2</count>
          <stack>20~80</stack>
        </li>
        <li>
          <thing>ChunkSlagSteel</thing>
          <count>1~3</count>
        </li>
      </things>`) },
  { id: 'weatherStudio', cat: 'world', icon: '🌧', t: ['Weather of a biome (acid rain, spores…)', 'Clima de un bioma (lluvia ácida, esporas…)'],
    d: ['A weather that only comes in the biomes you choose, with its rain, wind and light colour. It can give a condition, hurt or kill plants; whoever is under a roof is safe.', 'Un clima que solo llega en los biomas que elijas, con su lluvia, viento y color de luz. Puede dar un estado, herir o matar plantas; quien está bajo techo está a salvo.'],
    label: ['acid rain', 'lluvia ácida'], file: 'Weather', xml: [`  <WeatherDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <temperatureRange>0~100</temperatureRange>
    <windSpeedFactor>1.3</windSpeedFactor>
    <accuracyMultiplier>0.8</accuracyMultiplier>
    <favorability>Bad</favorability>
    <perceivePriority>1</perceivePriority>
    <rainRate>0.8</rainRate>
    <moveSpeedMultiplier>0.9</moveSpeedMultiplier>
    <ambientSounds>
      <li>Ambient_Rain</li>
    </ambientSounds>
    <overlayClasses>
      <li>WeatherOverlay_Rain</li>
    </overlayClasses>
    <skyColorsDay>
      <sky>(0.75,0.88,0.55)</sky>
      <shadow>(0.92,0.92,0.92)</shadow>
      <overlay>(0.64,0.75,0.47)</overlay>
      <saturation>0.9</saturation>
    </skyColorsDay>
    <skyColorsDusk>
      <sky>(0.64,0.75,0.47)</sky>
      <shadow>(0.92,0.92,0.92)</shadow>
      <overlay>(0.54,0.64,0.40)</overlay>
      <saturation>0.9</saturation>
    </skyColorsDusk>
    <skyColorsNightEdge>
      <sky>(0.38,0.44,0.28)</sky>
      <shadow>(0.92,0.92,0.92)</shadow>
      <overlay>(0.32,0.37,0.23)</overlay>
      <saturation>0.9</saturation>
    </skyColorsNightEdge>
    <skyColorsNightMid>
      <sky>(0.34,0.40,0.25)</sky>
      <shadow>(0.92,0.92,0.92)</shadow>
      <overlay>(0.29,0.34,0.21)</overlay>
      <saturation>0.9</saturation>
    </skyColorsNightMid>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioWeather">
        <hediff>ToxicBuildup</hediff>
        <severityPerHour>0.01</severityPerHour>
        <plantsDiePerDay>0.05</plantsDiePerDay>
      </li>
    </modExtensions>
  </WeatherDef>`] },
);
