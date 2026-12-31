// 🌄 GROUND AND GENERATION (Y1) in the builder - on every biome (runtime: brain/data/studioevents/BiomeGen.cs).
//  - Fertility bands: which floor each fertility gives (drag the borders on the bar).
//  - Patches: extra noises (frequency = blob size, octaves, thresholds dragged on a bar -1..1) that paint marsh, mud,
//    water, sand… over the bands, only between two fertilities, at least N cells big, ponds.
//  - Map shape (a Studio map step): more / fewer mountains, richer / poorer ground, rough ground, a basin, plateau, ridge,
//    ring or island; the game's own knobs: rock types, rivers, gravel, beach / riverbank / mud / gravel floors, geysers.
//  - Tile features and landmarks (Odyssey and the game's caves): never on this biome / allowed on it.
//  - A live 250 x 250 preview made the game's way (fertility noise, elevation noise x hills, patches first, gravel at
//    0.55-0.61, rock floor from 0.61, rock walls from 0.70, the bands) with rivers, plants, a landmark, "🎲 new seed" and a lock.
//  - 🏔 Studio landmarks (TileMutatorDef + TileMutatorWorker_Studio): crater, crater lake, ring, plateau, patch, spring.
'use strict';

const BIOGEN = {
  colors: null, rocks: null, seed: 12345, locked: false, hills: 'LargeHills', river: false, riverW: 8, plants: true, landmark: '', parentCache: {},
  HILLS: { Flat: 0.8, SmallHills: 0.9, LargeHills: 1, Mountainous: 1.1, Impassable: 1.2 },
  tx: (en, es) => Builder.tx([en, es]),
  kids: (e) => WhenUI.kids(e), val: (e, n) => WhenUI.val(e, n), child: (e, n) => WhenUI.child(e, n),
  set: (p, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path: p } : { op: 'set', path: p, value: String(v) }]),

  // ---- colours of the floors (the brain averages each picture) ----
  async loadColors() { return BIOGEN._loading ??= BIOGEN._load(); },
  async _load() {
    BIOGEN.colors = {};
    try { for (const r of await api.brain('terrainColors', { project: S.project })) if (r.color) BIOGEN.colors[r.defName] = r.color; } catch (e) { }
    BIOGEN.rocks = {};
    try { for (const r of await api.brain('stuffColors', {})) BIOGEN.rocks[r.defName] = r.color; } catch (e) { }
  },
  colorOf(def) {
    if (!def) return '#808080';
    if (BIOGEN.colors[def]) return BIOGEN.colors[def];
    const m = /^(.*)_(Rough|RoughHewn|Smooth)$/.exec(def); if (m && BIOGEN.rocks[m[1]]) return BIOGEN.shade(BIOGEN.rocks[m[1]], 0.85);
    let h = 0; for (const c of def) h = (h * 31 + c.charCodeAt(0)) | 0;
    return `hsl(${Math.abs(h) % 360},35%,45%)`;
  },
  shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); },
  rgb(c) { if (c.startsWith('#')) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; } const d = document.createElement('div'); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/\d+/g).map(Number); d.remove(); return m; },

  // ---- noise: seeded Perlin with octaves (like the game's LibNoise Perlin) ----
  rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
  perlin(seed) {
    const r = BIOGEN.rng(seed); const p = new Uint8Array(512); const q = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
    for (let i = 0; i < 512; i++) p[i] = q[i & 255];
    const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
    const grad = (h, x, y) => { const u = (h & 2) ? -x : x, v = (h & 1) ? -y : y; return (h & 4) ? u + v * 0.5 : u * 0.5 + v; };
    return (x, y) => {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
      const u = fade(x), v = fade(y), a = p[X] + Y, b = p[X + 1] + Y;
      return lerp(lerp(grad(p[a], x, y), grad(p[b], x - 1, y), u), lerp(grad(p[a + 1], x, y - 1), grad(p[b + 1], x - 1, y - 1), u), v) * 1.3;
    };
  },
  fbm(n, x, y, freq, oct = 6, lac = 2, pers = 0.5) { let s = 0, f = freq, a = 1; for (let o = 0; o < oct; o++) { s += n(x * f, y * f) * a; f *= lac; a *= pers; } return s; },

  // ---- what the biome has (its own lists, or its parent's) ----
  async parentXml(e) {
    const par = e?.getAttribute('ParentName'); if (!par) return null;
    if (BIOGEN.parentCache[par] !== undefined) return BIOGEN.parentCache[par];
    let x = null;
    try { const one = (await api.brain('defsOfType', { type: 'BiomeDef', xml: true, only: par }))[0]; if (one?.xml) x = new DOMParser().parseFromString('<D>' + one.xml + '</D>', 'text/xml').documentElement.firstElementChild; } catch (e2) { }
    if (!x) { const n = (Overview.nodes || []).find(m => m.defName === par); if (n) { const t0 = await api.read(n.file); x = [...new DOMParser().parseFromString(t0, 'text/xml').getElementsByTagName('defName')].find(d => d.textContent.trim() === par)?.parentElement || null; } }
    return BIOGEN.parentCache[par] = x;
  },
  bandsOf(x) { return BIOGEN.kids(BIOGEN.child(x, 'terrainsByFertility')).map(li => ({ terrain: BIOGEN.val(li, 'terrain'), min: +(BIOGEN.val(li, 'min') || -999), max: +(BIOGEN.val(li, 'max') || 999) })); },
  patchesOf(x) {
    return BIOGEN.kids(BIOGEN.child(x, 'terrainPatchMakers')).map(li => ({
      freq: +(BIOGEN.val(li, 'perlinFrequency') || 0.01), lac: +(BIOGEN.val(li, 'perlinLacunarity') || 2), pers: +(BIOGEN.val(li, 'perlinPersistence') || 0.5), oct: +(BIOGEN.val(li, 'perlinOctaves') || 6),
      minF: +(BIOGEN.val(li, 'minFertility') || -999), maxF: +(BIOGEN.val(li, 'maxFertility') || 999), minSize: +(BIOGEN.val(li, 'minSize') || 0), pond: BIOGEN.val(li, 'isPond') === 'true',
      th: BIOGEN.kids(BIOGEN.child(li, 'thresholds')).map(t => ({ terrain: BIOGEN.val(t, 'terrain'), min: +(BIOGEN.val(t, 'min') || -999), max: +(BIOGEN.val(t, 'max') || 999) })),
    }));
  },
  extOf(e) { const k = WhenUI.extIndex(e, 'ModExtension_StudioBiomeGen'); return k >= 0 ? { k, x: BIOGEN.kids(BIOGEN.child(e, 'modExtensions'))[k], P: `modExtensions/li[${k}]/` } : null; },
  gen(x) {
    const g = (f, d) => { const v = BIOGEN.val(x, f); return v === '' || v == null ? d : +v; };
    return { mountains: g('mountains', 1), elevationOffset: g('elevationOffset', 0), fertilityScale: g('fertilityScale', 1), fertilityOffset: g('fertilityOffset', 0), roughness: g('roughness', 0), roughnessFrequency: g('roughnessFrequency', 0.05),
      shape: BIOGEN.val(x, 'shape') || 'None', shapeStrength: g('shapeStrength', 0.35), shapeSize: g('shapeSize', 0.5) };
  },

  // ---- the preview (the game's order: patches, gravel, rock floor, bands; rock walls from 0.70) ----
  render(canvas, o) {
    const N = 250, ctx = canvas.getContext('2d'), img = ctx.createImageData(N, N);
    const s = BIOGEN.seed, nF = BIOGEN.perlin(s + 1), nE = BIOGEN.perlin(s + 2), nD = BIOGEN.perlin(s + 3), nR = BIOGEN.perlin(s + 4), nRiv = BIOGEN.perlin(s + 5), nL = BIOGEN.perlin(s + 6), rnd = BIOGEN.rng(s + 7);
    const pn = o.patches.map((_, i) => BIOGEN.perlin(s + 100 + i));
    const hill = BIOGEN.HILLS[BIOGEN.hills] || 1, G = o.gen || BIOGEN.gen(null);
    const R = N / 2, angle = (s % 180) * Math.PI / 180;
    const shape = (x, z) => {
      if (G.shape === 'None') return 0;
      const dx = (x - R) / R, dz = (z - R) / R, d = Math.hypot(dx, dz), sz = Math.min(1, Math.max(0.05, G.shapeSize)), k = G.shapeStrength;
      const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      switch (G.shape) {
        case 'Basin': return k * Math.max(-1, Math.min(1, d - sz)) * 2;
        case 'Plateau': return k * (1 - sm(sz, sz + 0.15, d));
        case 'Ring': { const q = (d - sz) / 0.12; return k * Math.exp(-q * q); }
        case 'Ridge': { const dl = Math.abs(dx * Math.sin(angle) - dz * Math.cos(angle)); const q = dl / Math.max(0.05, sz * 0.3); return k * Math.exp(-q * q); }
        case 'Island': return -k * sm(sz, 1, d);
      }
      return 0;
    };
    const L = o.landmark; const lc = L ? { x: R + (BIOGEN.rng(s + 9)() - 0.5) * L.offCenter * R, z: R + (BIOGEN.rng(s + 10)() - 0.5) * L.offCenter * R } : null;
    const lD = (x, z) => Math.hypot(x - lc.x, z - lc.z) / Math.max(1, L.radius * R) + L.roughness * nL(x * 0.06, z * 0.06);
    const rockC = BIOGEN.rgb(BIOGEN.rocks[o.rock] ? BIOGEN.shade(BIOGEN.rocks[o.rock], 0.55) : '#4a4440');
    const floorC = BIOGEN.rgb(BIOGEN.rocks[o.rock] ? BIOGEN.shade(BIOGEN.rocks[o.rock], 0.9) : '#7a706a');
    const cache = {}; const col = (t) => cache[t] || (cache[t] = BIOGEN.rgb(BIOGEN.colorOf(t)));
    const count = {}; let rocks = 0, plants = 0;
    const band = (list, v) => list.find(b => v >= b.min && v < b.max)?.terrain;
    const riverZ = (x) => R + 35 * BIOGEN.fbm(nRiv, x, 0.5, 0.008, 3);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      let fert = 0.5 + 0.5 * BIOGEN.fbm(nF, x, z, 0.021, 6);
      let elev = (0.5 + 0.5 * (BIOGEN.fbm(nE, x, z, 0.019, 3) + 0.25 * BIOGEN.fbm(nD, x, z, 0.045, 4))) * hill;
      elev = elev * G.mountains + G.elevationOffset + (G.roughness > 0 ? G.roughness * BIOGEN.fbm(nR, x, z, G.roughnessFrequency, 4) : 0) + shape(x, z);
      fert = fert * G.fertilityScale + G.fertilityOffset;
      let lTerr = null, ld = 9;
      if (L) {
        ld = lD(x, z);
        if (['Crater', 'CraterLake', 'Spring'].includes(L.shape)) { if (ld < 1) elev = Math.min(elev, 0.5) + L.elevation * (1 - ld); else if (ld < 1 + L.edge * 3) elev += Math.abs(L.elevation) * 0.5 * (1 - (ld - 1) / (L.edge * 3)); }
        else if (L.shape === 'Ring') { const q = (ld - 1) / Math.max(0.05, L.edge * 2); elev += L.elevation * Math.exp(-q * q); }
        else if (L.shape === 'Plateau' && ld < 1) { const t = 1 - ld; elev += L.elevation * t * t * (3 - 2 * t); }
        if ((L.shape === 'CraterLake' || L.shape === 'Spring') && L.deep && ld < 0.45) lTerr = L.deep;
        else if (ld < 1) lTerr = L.inner || null;
        else if (ld < 1 + L.edge) lTerr = L.edgeT || null;
        if (L.shape === 'Ring' && Math.abs(ld - 1) > L.edge) lTerr = null;
      }
      let terr = null, rgb;
      for (let i = 0; i < o.patches.length && !terr; i++) { const pm = o.patches[i]; if (fert < pm.minF || fert > pm.maxF) continue; terr = band(pm.th, BIOGEN.fbm(pn[i], x, z, pm.freq, Math.min(pm.oct, 6), pm.lac, pm.pers)); }
      let wall = false;
      if (!terr) { if (elev > 0.55 && elev < 0.61 && !o.noGravel) terr = o.gravel || 'Gravel'; else if (elev >= 0.61) { terr = '#rockfloor'; wall = elev >= 0.7; } }
      if (!terr) terr = band(o.bands, fert) || 'Sand';
      if (BIOGEN.river) { const rz = riverZ(x), dz = Math.abs(z - rz); if (dz < BIOGEN.riverW / 2) { terr = 'WaterMovingShallow'; wall = false; } else if (dz < BIOGEN.riverW / 2 + 2) { terr = o.bank || 'Riverbank'; wall = false; } }
      if (lTerr) { terr = lTerr; wall = false; }
      if (wall) { rgb = rockC; rocks++; }
      else if (terr === '#rockfloor') rgb = floorC;
      else rgb = col(terr);
      count[wall ? '#rock' : terr] = (count[wall ? '#rock' : terr] || 0) + 1;
      const i4 = (z * N + x) * 4;
      let [r, g, b] = rgb;
      if (!wall && BIOGEN.plants && o.plantDensity > 0 && fert > 0.6 && !/Water|Marsh|Mud|#rockfloor|Gravel|Sand|Ice/.test(terr) && rnd() < o.plantDensity * (fert - 0.5) * 0.35) { r = r * 0.45; g = g * 0.7; b = b * 0.4; plants++; }
      img.data[i4] = r; img.data[i4 + 1] = g; img.data[i4 + 2] = b; img.data[i4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return { count, rocks, plants, total: N * N };
  },

  // a bar of bands you can drag (fertility 0..1.2, or patch noise -1..1)
  bar(card, list, lo, hi, key, onDrop, onMove) {
    const W = 520, H = 30, c = el('canvas'); c.width = W; c.height = H; c.className = 'bgbar'; c.dataset.key = key;
    const xOf = (v) => (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * W, vOf = (px) => lo + px / W * (hi - lo);
    const draw = () => {
      const x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.fillStyle = '#222'; x.fillRect(0, 0, W, H);
      list.forEach(b => { x.fillStyle = BIOGEN.colorOf(b.terrain); x.fillRect(xOf(b.min), 0, Math.max(1, xOf(b.max) - xOf(b.min)), H); x.fillStyle = 'rgba(0,0,0,0.65)'; x.font = '11px sans-serif'; x.fillText(b.terrain || '?', xOf(b.min) + 4, 19); });
      x.fillStyle = '#fff'; for (let i = 0; i < list.length - 1; i++) x.fillRect(xOf(list[i].max) - 1, 0, 3, H);
      x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = '9px sans-serif'; x.fillText(lo.toFixed(1), 2, 9); x.fillText(hi.toFixed(1), W - 18, 9);
    };
    let drag = -1;
    c.onmousedown = (ev) => { const px = ev.offsetX; for (let i = 0; i < list.length - 1; i++) if (Math.abs(xOf(list[i].max) - px) < 6) { drag = i; return; } };
    c.onmousemove = (ev) => {
      if (drag < 0) { c.style.cursor = list.some((b, i) => i < list.length - 1 && Math.abs(xOf(b.max) - ev.offsetX) < 6) ? 'ew-resize' : 'default'; return; }
      const v = Math.round(vOf(ev.offsetX) * 100) / 100;
      const a = list[drag], b = list[drag + 1];
      if (v <= (a.min < lo ? lo : a.min) + 0.01 || v >= (b.max > hi ? hi : b.max) - 0.01) return;
      a.max = v; b.min = v; draw(); onMove && onMove();
    };
    const up = () => { if (drag < 0) return; const i = drag; drag = -1; onDrop(i, list[i].max); };
    c.onmouseup = up; c.onmouseleave = up;
    draw(); card.appendChild(c);
    return c;
  },

  async card(card) {
    await BIOGEN.loadColors();
    const e = BodyNodes.defElement();
    const par = await BIOGEN.parentXml(e);
    const ownBands = !!BIOGEN.child(e, 'terrainsByFertility'), ownPatches = !!BIOGEN.child(e, 'terrainPatchMakers');
    const bands = BIOGEN.bandsOf(ownBands ? e : par), patches = BIOGEN.patchesOf(ownPatches ? e : par);
    const ext = BIOGEN.extOf(e);
    const o = () => ({ bands, patches, gen: BIOGEN.gen(ext?.x), rock: BIOGEN.kids(BIOGEN.child(e, 'forceRockTypes'))[0]?.textContent.trim() || 'Granite', noGravel: BIOGEN.val(e, 'noGravel') === 'true', gravel: BIOGEN.val(e, 'gravelTerrain'), bank: BIOGEN.val(e, 'riverbankTerrain'), plantDensity: +(BIOGEN.val(e, 'plantDensity') || BIOGEN.val(par, 'plantDensity') || 0.5), landmark: BIOGEN.landmarkOf(BIOGEN.landmark) });
    // --- the preview (at the top: everything below changes it) ---
    const prevBox = el('div', 'bgprev');
    const cv = el('canvas'); cv.width = 250; cv.height = 250; cv.className = 'bgcanvas'; cv.dataset.key = 'bg#preview';
    const legend = el('div', 'small bglegend'); legend.dataset.key = 'bg#legend';
    const redraw = () => {
      const r = BIOGEN.render(cv, o());
      legend.innerHTML = '';
      Object.entries(r.count).sort((a, b) => b[1] - a[1]).slice(0, 9).forEach(([k, n]) => { const s = el('div'); const sw = el('span', 'bgsw'); sw.style.background = k === '#rock' ? '#4a4440' : k === '#rockfloor' ? '#7a706a' : BIOGEN.colorOf(k); s.append(sw, ' ' + (k === '#rock' ? BIOGEN.tx('rock (mountain)', 'roca (montaña)') : k === '#rockfloor' ? BIOGEN.tx('rock floor', 'suelo de roca') : k) + ' ' + Math.round(n * 100 / r.total) + '%'); legend.appendChild(s); });
      legend.appendChild(el('div', 'dim', BIOGEN.tx('seed', 'semilla') + ' ' + BIOGEN.seed + (r.plants ? ' · ' + BIOGEN.tx('plants', 'plantas') + ' ' + r.plants : '')));
      cv.dataset.rock = String(Math.round(r.rocks * 100 / r.total));
    };
    const ctl = el('div', 'whrow');
    const seedIn = el('input'); seedIn.type = 'number'; seedIn.value = BIOGEN.seed; seedIn.style.width = '90px'; seedIn.dataset.key = 'bg#seed'; seedIn.onchange = () => { BIOGEN.seed = +seedIn.value || 1; redraw(); };
    const reroll = el('button', 'mini', '🎲 ' + BIOGEN.tx('new seed', 'nueva semilla')); reroll.dataset.key = 'bg#reroll';
    reroll.onclick = () => { if (BIOGEN.locked) return; BIOGEN.seed = Math.floor(Math.random() * 1e9); seedIn.value = BIOGEN.seed; redraw(); };
    const lock = el('label', 'small'); const lk = el('input'); lk.type = 'checkbox'; lk.checked = BIOGEN.locked; lk.dataset.key = 'bg#lock'; lk.onchange = () => { BIOGEN.locked = lk.checked; reroll.disabled = lk.checked; }; reroll.disabled = BIOGEN.locked; lock.append(lk, ' 🔒 ' + BIOGEN.tx('keep this seed', 'mantener esta semilla'));
    const hills = el('select'); hills.dataset.key = 'bg#hills'; for (const h of Object.keys(BIOGEN.HILLS)) hills.appendChild(opt(h, t('bg.h.' + h))); hills.value = BIOGEN.hills; hills.onchange = () => { BIOGEN.hills = hills.value; redraw(); };
    ctl.append(seedIn, reroll, lock, hills);
    const ctl2 = el('div', 'whrow');
    const riv = el('label', 'small'); const rc = el('input'); rc.type = 'checkbox'; rc.checked = BIOGEN.river; rc.dataset.key = 'bg#river'; rc.onchange = () => { BIOGEN.river = rc.checked; redraw(); }; riv.append(rc, ' ' + BIOGEN.tx('a river', 'un río'));
    const rw = el('input'); rw.type = 'range'; rw.min = '3'; rw.max = '24'; rw.value = BIOGEN.riverW; rw.dataset.key = 'bg#riverW'; rw.oninput = () => { BIOGEN.riverW = +rw.value; if (BIOGEN.river) redraw(); };
    const pl = el('label', 'small'); const pc = el('input'); pc.type = 'checkbox'; pc.checked = BIOGEN.plants; pc.dataset.key = 'bg#plants'; pc.onchange = () => { BIOGEN.plants = pc.checked; redraw(); }; pl.append(pc, ' ' + BIOGEN.tx('plants', 'plantas'));
    const lmSel = el('select'); lmSel.dataset.key = 'bg#landmark'; lmSel.appendChild(opt('', BIOGEN.tx('no landmark', 'sin hito')));
    for (const n of BIOGEN.landmarkNames()) lmSel.appendChild(opt(n, '🏔 ' + n));
    for (const [k, l] of Object.entries(BIOGEN.SKETCH)) lmSel.appendChild(opt('#' + k, Builder.tx(l) + ' (' + BIOGEN.tx('sketch', 'boceto') + ')'));
    lmSel.value = BIOGEN.landmark; lmSel.onchange = () => { BIOGEN.landmark = lmSel.value; redraw(); };
    ctl2.append(riv, rw, pl, lmSel);
    prevBox.append(cv, legend);
    card.append(el('div', 'stsub', BIOGEN.tx('Preview (made the game\'s way)', 'Vista previa (hecha como el juego)')), ctl, ctl2, prevBox);
    PX.help(card, BIOGEN.tx('A map of 250 × 250 cells. The game picks the floor in this order: the patches, gravel and rock floor by height, the fertility bands; rock walls (mountains) from height 0.70. The world map decides the hills of each tile and its rivers; the game\'s own landmarks are drawn as sketches - "test in game" shows the real thing.', 'Un mapa de 250 × 250 casillas. El juego elige el suelo en este orden: los parches, grava y suelo de roca por la altura, las franjas de fertilidad; paredes de roca (montañas) desde la altura 0,70. El mapa del mundo decide las colinas de cada casilla y sus ríos; los hitos del juego se dibujan como bocetos - "probar en el juego" muestra el resultado real.'));
    // --- the real thing: the game makes this map (gametest.js) ---
    const bext = WhenUI.ext(e, 'ModExtension_StudioBiome');
    if (!(bext && WhenUI.val(bext, 'water') === 'true')) GameTest.box(card, Builder.node.defName, () => ({ biome: Builder.node.defName, hills: BIOGEN.hills, mutators: BIOGEN.landmark && !BIOGEN.landmark.startsWith('#') ? BIOGEN.landmark : '' }), BIOGEN.tx('Test this biome in the game', 'Probar este bioma en el juego'), GameTest.tryOf(Builder.node, e));
    // --- fertility bands ---
    card.appendChild(el('div', 'stsub', BIOGEN.tx('Floors by fertility', 'Suelos por fertilidad')));
    if (!ownBands) { const b = el('button', 'mini', BIOGEN.tx('these come from its parent - make my own copy', 'vienen de su padre - hacer mi propia copia')); b.dataset.key = 'bg#ownBands'; b.onclick = () => BIOGEN.ownList('terrainsByFertility', par); card.appendChild(b); }
    BIOGEN.bar(card, bands, 0, 1.2, 'bg#bands', (i, v) => ownBands && Builder.edit([{ op: 'set', path: `terrainsByFertility/li[${i}]/max`, value: String(v) }, { op: 'set', path: `terrainsByFertility/li[${i + 1}]/min`, value: String(v) }]), redraw);
    if (ownBands) {
      bands.forEach((b, i) => {
        const r = el('div', 'whrow');
        const w = StudioEventsUI.defInput('TerrainDef', b.terrain, (v) => BIOGEN.set(`terrainsByFertility/li[${i}]/terrain`, v)); w.dataset.key = `bg#band#${i}#terrain`;
        const sw = el('span', 'bgsw'); sw.style.background = BIOGEN.colorOf(b.terrain);
        r.append(sw, w, el('span', 'small dim', BIOGEN.tx('from', 'de')), AR.num(b.min <= -999 ? '' : b.min, '−∞', `bg#band#${i}#min`, (v) => BIOGEN.set(`terrainsByFertility/li[${i}]/min`, v === '' ? '-999' : v), '60px'), el('span', 'small dim', BIOGEN.tx('to', 'a')), AR.num(b.max >= 999 ? '' : b.max, '∞', `bg#band#${i}#max`, (v) => BIOGEN.set(`terrainsByFertility/li[${i}]/max`, v === '' ? '999' : v), '60px'));
        const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: `terrainsByFertility/li[${i}]` }]); r.appendChild(del);
        card.appendChild(r);
      });
      const add = el('button', 'mini', BIOGEN.tx('＋ a band', '＋ una franja')); add.dataset.key = 'bg#addBand';
      add.onclick = () => { const last = bands[bands.length - 1]; const at = last && last.min > -999 ? Math.min(1.1, last.min + 0.1) : 1; const ops = []; if (last) ops.push({ op: 'set', path: `terrainsByFertility/li[${bands.length - 1}]/max`, value: String(at) }); ops.push({ op: 'set', path: `terrainsByFertility/li[${bands.length}]/terrain`, value: 'SoilRich' }, { op: 'set', path: `terrainsByFertility/li[${bands.length}]/min`, value: String(at) }, { op: 'set', path: `terrainsByFertility/li[${bands.length}]/max`, value: '999' }); Builder.edit(ops); };
      card.appendChild(add);
    }
    PX.help(card, BIOGEN.tx('Drag the white borders. Fertility goes about 0 to 1 over a map (the game\'s noise); the first band that holds the value wins.', 'Arrastra los bordes blancos. La fertilidad va más o menos de 0 a 1 en un mapa (el ruido del juego); gana la primera franja que contiene el valor.'));
    // --- patches ---
    card.appendChild(el('div', 'stsub', BIOGEN.tx('Patches (marsh, mud, water, sand… over the bands)', 'Parches (pantano, barro, agua, arena… sobre las franjas)')));
    if (!ownPatches) { const b = el('button', 'mini', BIOGEN.tx('these come from its parent - make my own copy', 'vienen de su padre - hacer mi propia copia')); b.dataset.key = 'bg#ownPatches'; b.onclick = () => BIOGEN.ownList('terrainPatchMakers', par); card.appendChild(b); }
    patches.forEach((pm, k) => {
      const P = `terrainPatchMakers/li[${k}]/`;
      const box = el('div', 'bsub');
      const fr = el('input'); fr.type = 'range'; fr.min = '0.002'; fr.max = '0.12'; fr.step = '0.001'; fr.value = pm.freq; fr.dataset.key = `bg#pm#${k}#freqR`;
      const fn = AR.num(pm.freq, '0.01', `bg#pm#${k}#freq`, (v) => ownPatches && BIOGEN.set(P + 'perlinFrequency', v), '64px');
      fr.oninput = () => { pm.freq = +fr.value; fn.value = fr.value; redraw(); }; fr.onchange = () => ownPatches && BIOGEN.set(P + 'perlinFrequency', fr.value);
      box.appendChild(PX.line(el('span'), el('b', 'small', '#' + (k + 1)), el('span', 'small dim', BIOGEN.tx('frequency (small = big blobs)', 'frecuencia (pequeña = manchas grandes)')), fr, fn,
        el('span', 'small dim', BIOGEN.tx('octaves', 'octavas')), AR.num(pm.oct, '6', `bg#pm#${k}#oct`, (v) => ownPatches && BIOGEN.set(P + 'perlinOctaves', v), '44px')));
      box.appendChild(PX.line(el('span'), el('span', 'small dim', BIOGEN.tx('only between fertility', 'solo entre fertilidad')), AR.num(pm.minF <= -999 ? '' : pm.minF, '−∞', `bg#pm#${k}#minF`, (v) => ownPatches && BIOGEN.set(P + 'minFertility', v), '56px'), '–', AR.num(pm.maxF >= 999 ? '' : pm.maxF, '∞', `bg#pm#${k}#maxF`, (v) => ownPatches && BIOGEN.set(P + 'maxFertility', v), '56px'),
        el('span', 'small dim', BIOGEN.tx('at least cells', 'al menos casillas')), AR.num(pm.minSize || '', '0', `bg#pm#${k}#minSize`, (v) => ownPatches && BIOGEN.set(P + 'minSize', v), '56px'),
        AR.check(pm.pond, `bg#pm#${k}#pond`, (on) => ownPatches && BIOGEN.set(P + 'isPond', on ? 'true' : '')), el('span', 'small', BIOGEN.tx('pond', 'charca'))));
      BIOGEN.bar(box, pm.th, -1, 1, `bg#pm#${k}#bar`, (i, v) => ownPatches && Builder.edit([{ op: 'set', path: `${P}thresholds/li[${i}]/max`, value: String(v) }, { op: 'set', path: `${P}thresholds/li[${i + 1}]/min`, value: String(v) }]), redraw);
      if (ownPatches) {
        pm.th.forEach((tq, j) => {
          const r = el('div', 'whrow');
          const w = StudioEventsUI.defInput('TerrainDef', tq.terrain, (v) => BIOGEN.set(`${P}thresholds/li[${j}]/terrain`, v)); w.dataset.key = `bg#pm#${k}#th#${j}#terrain`;
          const sw = el('span', 'bgsw'); sw.style.background = BIOGEN.colorOf(tq.terrain);
          r.append(sw, w, AR.num(tq.min <= -999 ? '' : tq.min, '−∞', `bg#pm#${k}#th#${j}#min`, (v) => BIOGEN.set(`${P}thresholds/li[${j}]/min`, v === '' ? '-999' : v), '56px'), '–', AR.num(tq.max >= 999 ? '' : tq.max, '∞', `bg#pm#${k}#th#${j}#max`, (v) => BIOGEN.set(`${P}thresholds/li[${j}]/max`, v === '' ? '999' : v), '56px'));
          const del = el('button', 'mini fdel', '×'); del.onclick = () => Builder.edit([{ op: 'remove', path: `${P}thresholds/li[${j}]` }]); r.appendChild(del);
          box.appendChild(r);
        });
        const addT = el('button', 'mini', BIOGEN.tx('＋ a floor in this patch', '＋ un suelo en este parche')); addT.dataset.key = `bg#pm#${k}#addTh`;
        addT.onclick = () => Builder.edit([{ op: 'set', path: `${P}thresholds/li[${pm.th.length}]/terrain`, value: 'Mud' }, { op: 'set', path: `${P}thresholds/li[${pm.th.length}]/min`, value: '0.6' }, { op: 'set', path: `${P}thresholds/li[${pm.th.length}]/max`, value: '999' }]);
        const delP = el('button', 'mini fdel', BIOGEN.tx('remove this patch', 'quitar este parche')); delP.onclick = () => Builder.edit([{ op: 'remove', path: `terrainPatchMakers/li[${k}]` }]);
        box.append(addT, delP);
      }
      card.appendChild(box);
    });
    if (ownPatches) {
      const addP = el('button', 'mini', BIOGEN.tx('＋ a patch', '＋ un parche')); addP.dataset.key = 'bg#addPatch';
      addP.onclick = () => { const n = patches.length, Q = `terrainPatchMakers/li[${n}]/`; Builder.edit([{ op: 'set', path: Q + 'perlinFrequency', value: '0.03' }, { op: 'set', path: Q + 'thresholds/li[0]/terrain', value: 'Marsh' }, { op: 'set', path: Q + 'thresholds/li[0]/min', value: '0.45' }, { op: 'set', path: Q + 'thresholds/li[0]/max', value: '999' }]); };
      card.appendChild(addP);
    }
    // --- the map's shape ---
    card.appendChild(el('div', 'stsub', BIOGEN.tx('The map\'s shape', 'La forma del mapa')));
    if (!ext) { const b = el('button', 'mini', BIOGEN.tx('shape its maps (a Studio map step)', 'dar forma a sus mapas (un paso del Studio)')); b.dataset.key = 'bg#shapeOn'; b.onclick = () => BIOGEN.ensureExt(); card.appendChild(b); }
    else {
      const { x, P } = ext; const g = BIOGEN.gen(x);
      const slider = (f, min, max, step, en, es) => {
        const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = g[f]; r.dataset.key = 'bg#' + f;
        const n = AR.num(g[f], '', 'bg#' + f + 'N', (v) => BIOGEN.set(P + f, v), '60px');
        r.oninput = () => { n.value = r.value; const gg = BIOGEN.gen(x); gg[f] = +r.value; const oo = o(); oo.gen = gg; const res = BIOGEN.render(cv, oo); cv.dataset.rock = String(Math.round(res.rocks * 100 / res.total)); };
        r.onchange = () => BIOGEN.set(P + f, r.value);
        PX.row(card, BIOGEN.tx(en, es), r, n);
      };
      slider('mountains', '0.3', '1.8', '0.01', 'mountains x (rock from 0.70)', 'montañas x (roca desde 0,70)');
      slider('elevationOffset', '-0.5', '0.5', '0.01', 'height +', 'altura +');
      slider('fertilityScale', '0.3', '2', '0.01', 'fertility x', 'fertilidad x');
      slider('fertilityOffset', '-0.5', '0.5', '0.01', 'fertility +', 'fertilidad +');
      slider('roughness', '0', '0.4', '0.01', 'rough ground', 'suelo áspero');
      PX.row(card, BIOGEN.tx('a shape over the map', 'una forma sobre el mapa'), AR.sel(['None', 'Basin', 'Plateau', 'Ridge', 'Ring', 'Island'].map(s0 => [s0, t('bg.s.' + s0)]), g.shape, 'bg#shape', (v) => BIOGEN.set(P + 'shape', v === 'None' ? '' : v)));
      if (g.shape !== 'None') { slider('shapeStrength', '0', '1', '0.01', 'its strength', 'su fuerza'); slider('shapeSize', '0.05', '1', '0.01', 'its size', 'su tamaño'); }
    }
    // the game's own knobs
    const rocks = el('div', 'bchips');
    BIOGEN.kids(BIOGEN.child(e, 'forceRockTypes')).forEach((r0, i) => { const ch = el('span', 'bchip on', r0.textContent.trim() + ' '); const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `forceRockTypes/li[${i}]` }]); ch.appendChild(rm); rocks.appendChild(ch); });
    const addR = StudioEventsUI.defInput('ThingDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'forceRockTypes', value: v }])); addR.dataset.key = 'bg#rock'; rocks.appendChild(addR);
    PX.row(card, BIOGEN.tx('rock types (empty: the world\'s)', 'tipos de roca (vacío: los del mundo)'), rocks);
    const flag = (f, def, en, es) => PX.row(card, BIOGEN.tx(en, es), AR.check(def ? BIOGEN.val(e, f) !== 'false' : BIOGEN.val(e, f) === 'true', 'bg#' + f, (on) => BIOGEN.set(f, def ? (on ? '' : 'false') : (on ? 'true' : ''))));
    flag('allowRivers', true, 'rivers can cross it', 'los ríos pueden cruzarlo');
    flag('noGravel', false, 'no gravel at the foot of mountains', 'sin grava al pie de las montañas');
    const tf = (f, en, es) => { const w = StudioEventsUI.defInput('TerrainDef', BIOGEN.val(e, f), (v) => BIOGEN.set(f, v)); w.dataset.key = 'bg#' + f; return [BIOGEN.tx(en, es), w]; };
    PX.row(card, ...tf('coastalBeachTerrain', 'beach', 'playa'), ...tf('riverbankTerrain', 'riverbank', 'orilla'));
    PX.row(card, ...tf('mudTerrain', 'mud', 'barro'), ...tf('gravelTerrain', 'gravel', 'grava'));
    PX.row(card, BIOGEN.tx('geysers x', 'géiseres x'), AR.num(BIOGEN.val(e, 'geyserCountFactor'), '1', 'bg#geysers', (v) => BIOGEN.set('geyserCountFactor', v)));
    // --- tile features and landmarks ---
    card.appendChild(el('div', 'stsub', BIOGEN.tx('Tile features and landmarks (Odyssey, caves)', 'Rasgos de casilla e hitos (Odyssey, cuevas)')));
    if (ext) {
      const { x, P } = ext;
      for (const [list, en, es] of [['neverFeatures', 'never on this biome', 'nunca en este bioma'], ['allowFeatures', 'allowed on it', 'permitidos en él']]) {
        const box = el('div', 'bchips');
        BIOGEN.kids(BIOGEN.child(x, list)).forEach((f, i) => { const ch = el('span', 'bchip on', f.textContent.trim() + ' '); const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `${P}${list}/li[${i}]` }]); ch.appendChild(rm); box.appendChild(ch); });
        const add = StudioEventsUI.defInput('TileMutatorDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + list, value: v }])); add.dataset.key = 'bg#' + list; box.appendChild(add);
        if (list === 'neverFeatures' && !BIOGEN.kids(BIOGEN.child(x, list)).some(f => f.textContent.trim() === 'Caves')) { const nc = el('button', 'mini', BIOGEN.tx('no caves', 'sin cuevas')); nc.dataset.key = 'bg#noCaves'; nc.onclick = () => Builder.edit([{ op: 'addItem', path: P + list, value: 'Caves' }]); box.appendChild(nc); }
        PX.row(card, BIOGEN.tx(en, es), box);
      }
      PX.help(card, BIOGEN.tx('Features are given to world tiles when the world is made (rivers, lakes, caves, cliffs… - most come with Odyssey). Odyssey ones are skipped when Odyssey is not loaded. Your own landmark: the 🏔 template in "World and maps".', 'Los rasgos se dan a las casillas del mundo cuando se crea (ríos, lagos, cuevas, acantilados… - casi todos vienen con Odyssey). Los de Odyssey se ignoran si Odyssey no está. Tu propio hito: la plantilla 🏔 en "Mundo y mapas".'));
    } else PX.help(card, BIOGEN.tx('Turn on "shape its maps" to choose them.', 'Activa "dar forma a sus mapas" para elegirlos.'));
    redraw();
  },
  async ownList(field, par) {
    // a copy of the parent's list (the game's or the project's), written into this biome
    const src = BIOGEN.child(par, field);
    if (!src) { await Builder.edit([{ op: 'set', path: field, value: '' }]); return; }
    const ops = [];
    BIOGEN.kids(src).forEach((li, i) => {
      for (const c of li.children) {
        if (c.children.length && c.tagName === 'thresholds') BIOGEN.kids(c).forEach((t0, j) => { for (const cc of t0.children) ops.push({ op: 'set', path: `${field}/li[${i}]/thresholds/li[${j}]/${cc.tagName}`, value: cc.textContent.trim() }); });
        else if (!c.children.length) ops.push({ op: 'set', path: `${field}/li[${i}]/${c.tagName}`, value: c.textContent.trim() });
      }
    });
    ops.push({ op: 'attr', path: field, name: 'Inherit', value: 'False' });
    await Builder.edit(ops);
  },
  async ensureExt() {
    const ns = await StudioEventsUI.namespace();
    await BIOGEN.ensureShared(ns);
    const e = BodyNodes.defElement();
    const ops = [{ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioBiomeGen' }];
    if (!BIOGEN.kids(BIOGEN.child(e, 'extraGenSteps')).some(s0 => s0.textContent.trim() === ns + '_StudioBiomeShape')) ops.push({ op: 'addItem', path: 'extraGenSteps', value: ns + '_StudioBiomeShape' });
    await Builder.edit(ops);
    await StudioEventsUI.build();
  },
  async ensureShared(ns) {
    const f = `${S.project}\\Defs\\StudioShared_BiomeGen.xml`;
    if (await api.exists(f)) return;
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by RW-mod studio: the map step that shapes the maps of biomes with "the map's shape" (after the game's elevation and fertility). -->\n<Defs>\n  <GenStepDef>\n    <defName>${ns}_StudioBiomeShape</defName>\n    <order>11</order>\n    <genStep Class="${ns}.GenStep_StudioBiomeShape" />\n  </GenStepDef>\n</Defs>\n`);
  },

  // ---- landmarks in the preview: the project's Studio landmarks, and sketches of the game's ----
  SKETCH: { Lake: ['lake', 'lago'], Crater: ['crater', 'cráter'], Plateau: ['plateau', 'meseta'], Oasis: ['oasis', 'oasis'], LavaLake: ['lava lake', 'lago de lava'], Ring: ['ring of cliffs', 'anillo de acantilados'] },
  landmarkNames() { return (BIOGEN._lm || []).map(l => l.defName); },
  async scanLandmarks() {
    BIOGEN._lm = [];
    for (const n of (Overview.nodes || []).filter(m => m.kind === 'TileMutatorDef')) {
      try { const t0 = await api.read(n.file); const d = [...new DOMParser().parseFromString(t0, 'text/xml').getElementsByTagName('defName')].find(x => x.textContent.trim() === n.defName)?.parentElement; const k = WhenUI.extIndex(d, 'ModExtension_StudioLandmark'); if (k >= 0) BIOGEN._lm.push({ defName: n.defName, x: BIOGEN.kids(BIOGEN.child(d, 'modExtensions'))[k] }); } catch (e) { }
    }
  },
  landmarkOf(name) {
    if (!name) return null;
    if (name.startsWith('#')) {
      const k = name.slice(1);
      return { Lake: { shape: 'CraterLake', radius: 0.35, edge: 0.1, elevation: -0.3, roughness: 0.1, offCenter: 0.2, deep: 'WaterDeep', inner: 'WaterShallow', edgeT: 'Mud' }, Crater: { shape: 'Crater', radius: 0.3, edge: 0.12, elevation: -0.4, roughness: 0.08, offCenter: 0.3, inner: 'Gravel' }, Plateau: { shape: 'Plateau', radius: 0.35, edge: 0.1, elevation: 0.35, roughness: 0.1, offCenter: 0.2 }, Oasis: { shape: 'Spring', radius: 0.18, edge: 0.15, elevation: -0.2, roughness: 0.1, offCenter: 0.1, deep: 'WaterShallow', inner: 'SoilRich', edgeT: 'Soil' }, LavaLake: { shape: 'CraterLake', radius: 0.3, edge: 0.1, elevation: -0.3, roughness: 0.1, offCenter: 0.2, deep: 'LavaDeep', inner: 'LavaShallow', edgeT: 'VolcanicRock' }, Ring: { shape: 'Ring', radius: 0.45, edge: 0.08, elevation: 0.45, roughness: 0.06, offCenter: 0.1 } }[k] || null;
    }
    const l = (BIOGEN._lm || []).find(z => z.defName === name); if (!l) return null;
    const v = (f, d) => { const s0 = BIOGEN.val(l.x, f); return s0 === '' || s0 == null ? d : +s0; };
    return { shape: BIOGEN.val(l.x, 'shape') || 'Crater', radius: v('radius', 0.3), edge: v('edge', 0.12), elevation: v('elevation', -0.4), roughness: v('roughness', 0.08), offCenter: v('offCenter', 0.3), inner: BIOGEN.val(l.x, 'inner'), edgeT: BIOGEN.val(l.x, 'edgeTerrain'), deep: BIOGEN.val(l.x, 'deepInner') };
  },
  // the 🏔 card on a Studio landmark (a TileMutatorDef with ModExtension_StudioLandmark)
  async landmarkCard(card) {
    await BIOGEN.loadColors();
    const e = BodyNodes.defElement(); const k = WhenUI.extIndex(e, 'ModExtension_StudioLandmark'); if (k < 0) return;
    const x = BIOGEN.kids(BIOGEN.child(e, 'modExtensions'))[k], P = `modExtensions/li[${k}]/`;
    PX.row(card, BIOGEN.tx('shape', 'forma'), AR.sel(['Crater', 'CraterLake', 'Ring', 'Plateau', 'Patch', 'Spring'].map(s0 => [s0, t('bg.l.' + s0)]), BIOGEN.val(x, 'shape') || 'Crater', 'lm#shape', (v) => BIOGEN.set(P + 'shape', v)));
    for (const [f, ph, en, es] of [['radius', '0.3', 'size (part of the map\'s half width)', 'tamaño (parte de la mitad del mapa)'], ['edge', '0.12', 'edge width', 'ancho del borde'], ['elevation', '-0.4', 'height change (− lower, + higher)', 'cambio de altura (− más bajo, + más alto)'], ['roughness', '0.08', 'ragged edges', 'bordes irregulares'], ['offCenter', '0.3', 'how far from the middle', 'cuánto lejos del centro']])
      PX.row(card, BIOGEN.tx(en, es), AR.num(BIOGEN.val(x, f), ph, 'lm#' + f, (v) => BIOGEN.set(P + f, v)));
    for (const [f, en, es] of [['inner', 'floor inside', 'suelo dentro'], ['edgeTerrain', 'floor on the edge', 'suelo en el borde'], ['deepInner', 'the middle of a lake / spring', 'el centro de un lago / manantial']]) { const w = StudioEventsUI.defInput('TerrainDef', BIOGEN.val(x, f), (v) => BIOGEN.set(P + f, v)); w.dataset.key = 'lm#' + f; PX.row(card, BIOGEN.tx(en, es), w); }
    const wl = el('div', 'bchips');
    BIOGEN.kids(BIOGEN.child(e, 'biomeWhitelist')).forEach((b, i) => { const ch = el('span', 'bchip on', b.textContent.trim() + ' '); const rm = el('button', 'mini fdel', '×'); rm.onclick = () => Builder.edit([{ op: 'remove', path: `biomeWhitelist/li[${i}]` }]); ch.appendChild(rm); wl.appendChild(ch); });
    const addB = StudioEventsUI.defInput('BiomeDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: 'biomeWhitelist', value: v }])); addB.dataset.key = 'lm#biome'; wl.appendChild(addB);
    PX.row(card, BIOGEN.tx('only on these biomes (empty: any)', 'solo en estos biomas (vacío: cualquiera)'), wl);
    PX.row(card, BIOGEN.tx('chance on a tile that has no landmark', 'probabilidad en una casilla sin hito'), AR.num(BIOGEN.val(e, 'chanceOnNonLandmarkTile'), '0.01', 'lm#chance', (v) => BIOGEN.set('chanceOnNonLandmarkTile', v)));
    PX.help(card, BIOGEN.tx('Pick it in a biome\'s preview (🏔) to see it on that biome. With Odyssey it is also a named landmark on the world map (its LandmarkDef, made by the template).', 'Elígelo en la vista previa de un bioma (🏔) para verlo en ese bioma. Con Odyssey también es un hito con nombre en el mapa del mundo (su LandmarkDef, hecho por la plantilla).'));
  },
};

window.BUILD_SPECIALS.biomeGround = { has: () => true, render: async (card) => { try { await BIOGEN.scanLandmarks(); await BIOGEN.card(card); } catch (e) { card.appendChild(el('div', 'small bad', String(e.message || e))); } } };
window.BUILD_SPECIALS.landmarkCard = { has: () => WhenUI.extIndex(BodyNodes.defElement(), 'ModExtension_StudioLandmark') >= 0, render: (card) => BIOGEN.landmarkCard(card) };
window.BUILD_CAPS.push(
  { id: 'biomeGround', g: 'basic', special: 'biomeGround', core: ['biome'], t: ['🌄 Ground and generation: floors, patches, the map\'s shape, rocks, rivers, landmarks - with a live preview', '🌄 Suelo y generación: suelos, parches, la forma del mapa, rocas, ríos, hitos - con vista previa'], kinds: ['biome'] },
  { id: 'landmarkCard', g: 'basic', special: 'landmarkCard', t: ['🏔 The landmark: shape, size, floors, height, biomes', '🏔 El hito: forma, tamaño, suelos, altura, biomas'], kinds: ['auto'] },
);

window.BUILD_TEMPLATES.push(
  { id: 'landmarkStudio', cat: 'world', icon: '🏔', t: ['Landmark: a crater lake (your own shape, Odyssey world map)', 'Hito: un lago en un cráter (tu propia forma, mapa del mundo de Odyssey)'],
    d: ['A landmark of your own: a crater with a lake in the middle, mud on its shore and reeds inside. Change its shape (crater, crater lake, ring of rock, plateau, patch, spring), size, floors and height; pick it in a biome\'s preview to see it. With Odyssey it shows on the world map with a name.', 'Un hito propio: un cráter con un lago en el centro, barro en la orilla y juncos dentro. Cambia su forma (cráter, lago en cráter, anillo de roca, meseta, parche, manantial), tamaño, suelos y altura; elígelo en la vista previa de un bioma para verlo. Con Odyssey aparece con nombre en el mapa del mundo.'],
    label: ['amber crater lake', 'lago del cráter ámbar'], file: 'Landmarks', after: async (main, P, N) => { await VehicleArt.makeColored('landmarkIcon', `World/${P}/${N}`, '#4a8ad0'); }, xml: [`  <TileMutatorDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <categories>
      <li>Lake</li>
    </categories>
    <workerClass>{NS}.TileMutatorWorker_Studio</workerClass>
    <genOrder>60</genOrder>
    <chanceOnNonLandmarkTile>0.004</chanceOnNonLandmarkTile>
    <canSpawnOnRiver>false</canSpawnOnRiver>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioLandmark">
        <shape>CraterLake</shape>
        <radius>0.3</radius>
        <edge>0.1</edge>
        <elevation>-0.35</elevation>
        <roughness>0.1</roughness>
        <inner>WaterShallow</inner>
        <deepInner>WaterDeep</deepInner>
        <edgeTerrain>Mud</edgeTerrain>
        <plants>
          <Plant_Bush>0.02</Plant_Bush>
        </plants>
      </li>
    </modExtensions>
  </TileMutatorDef>`, `  <LandmarkDef MayRequire="Ludeon.RimWorld.Odyssey">
    <defName>{P}_{N}Landmark</defName>
    <label>{L}</label>
    <drawScale>0.7</drawScale>
    <iconTexturePath>World/{P}/{N}</iconTexturePath>
    <commonality>0.2</commonality>
    <nameMaker>NamerLandmark_Lake</nameMaker>
    <category>lake</category>
    <mutatorChances>
      <{P}_{N} Required="True" />
    </mutatorChances>
  </LandmarkDef>`] },
);
Object.assign(VehicleArt.shapes, {
  landmarkIcon(x, c) { x.fillStyle = '#6a5a4a'; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.fillStyle = '#8a7a64'; x.beginPath(); x.arc(64, 64, 44, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.ellipse(64, 66, 30, 24, 0.3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(56, 58, 10, 5, 0.3, 0, 7); x.fill(); },
});
