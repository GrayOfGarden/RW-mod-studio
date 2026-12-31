// Textures workspace: procedural textures like Blender's texture nodes, as a stack of
// steps (bottom to top). Generators make a pattern and colour it; filters change the
// result. "Seamless" makes every generator repeat exactly at the edges.
'use strict';
const Proc = (() => {
  const P = { size: 256, seamless: true, steps: [], inited: false, timer: null, tile: false };
  const $ = (id) => document.getElementById(id);

  // ---- noise building blocks ------------------------------------------------------
  function hash(x, y, seed) { let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  const fade = t2 => t2 * t2 * t2 * (t2 * (t2 * 6 - 15) + 10);
  function grad(ix, iy, seed, x, y) { const a = hash(ix, iy, seed) * Math.PI * 2; return Math.cos(a) * x + Math.sin(a) * y; }
  // Perlin noise; with a period it repeats exactly (for seamless tiles).
  function perlin(x, y, seed, period) {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const w = (v) => period ? ((v % period) + period) % period : v;
    const n00 = grad(w(x0), w(y0), seed, fx, fy), n10 = grad(w(x0 + 1), w(y0), seed, fx - 1, fy);
    const n01 = grad(w(x0), w(y0 + 1), seed, fx, fy - 1), n11 = grad(w(x0 + 1), w(y0 + 1), seed, fx - 1, fy - 1);
    const u = fade(fx), v = fade(fy);
    return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;   // about -0.7..0.7
  }
  function fbm(u, v, s) {
    let sum = 0, amp = 1, norm = 0, f = s.scale;
    for (let o = 0; o < s.detail; o++) {
      const per = P.seamless ? Math.round(f) : 0;
      sum += amp * perlin(u * (per || f), v * (per || f), s.seed + o * 101, per);
      norm += amp; amp *= s.rough; f *= 2;
    }
    return sum / norm;
  }
  function voronoi(u, v, s) {
    const sc = P.seamless ? Math.max(1, Math.round(s.scale)) : s.scale;
    const x = u * sc, y = v * sc, cx0 = Math.floor(x), cy0 = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cxn = cx0 + i, cyn = cy0 + j;
      const wx = P.seamless ? ((cxn % sc) + sc) % sc : cxn, wy = P.seamless ? ((cyn % sc) + sc) % sc : cyn;
      const px = cxn + hash(wx, wy, s.seed), py = cyn + hash(wx, wy, s.seed + 7);
      const d = Math.hypot(px - x, py - y);
      if (d < d1) { d2 = d1; d1 = d; id = hash(wx, wy, s.seed + 13); } else if (d < d2) d2 = d;
    }
    if (s.mode === 'cells') return id;
    if (s.mode === 'crackle') return Math.min(1, (d2 - d1) * 2.5);
    return Math.min(1, d1);
  }
  // Blender's "magic" pattern: folded sines; returns a colour.
  function magic(u, v, s) {
    const k = s.scale * Math.PI * 2;
    let x = Math.sin((u + v) * k), y = Math.cos((-u + v) * k), z = -Math.cos((-u - v) * k);
    const dist = 1 + s.rough * 4;
    for (let i = 0; i < s.detail; i++) {
      x *= dist; y *= dist; z *= dist;
      const nx = Math.cos(x - y - z), ny = -Math.cos(x + y - z), nz = Math.sin(-x - y + z);
      x = nx; y = ny; z = nz;
    }
    return [0.5 + 0.5 * x, 0.5 + 0.5 * y, 0.5 + 0.5 * z];
  }
  function brick(u, v, s) {
    const rows = Math.max(1, Math.round(s.rows)), cols = Math.max(1, Math.round(s.rows / 2));
    const y = v * rows, row = Math.floor(y), x = u * cols + (row % 2) * 0.5, col = Math.floor(x);
    const fx = x - col, fy = y - row, m = s.mortar;
    if (fx < m / 2 || fx > 1 - m / 2 || fy < m || fy > 1 - m) return -1;   // mortar
    return 0.55 + 0.45 * (hash(((col % cols) + cols) % cols, ((row % rows) + rows) % rows, s.seed) - 0.5) * 2 * s.rough;
  }
  function genValue(s, u, v) {
    switch (s.gen) {
      case 'noise': return 0.5 + fbm(u, v, s) * 0.9;
      case 'ridged': return 1 - Math.abs(fbm(u, v, s)) * 1.6;
      case 'voronoi': return voronoi(u, v, s);
      case 'wave': {
        const sc = P.seamless ? Math.round(s.scale) : s.scale, warp = s.rough * fbm(u, v, { scale: 4, detail: 3, rough: 0.5, seed: s.seed });
        const a = s.angle * Math.PI / 180;
        const d = s.mode === 'rings' ? Math.hypot(u - 0.5, v - 0.5) * 2 : (u * Math.cos(a) + v * Math.sin(a));
        return 0.5 + 0.5 * Math.sin((d * sc + warp) * Math.PI * 2);
      }
      case 'wood': {
        const n = fbm(u, v, { scale: 3, detail: 3, rough: 0.5, seed: s.seed });
        return 0.5 + 0.5 * Math.sin((Math.hypot(u - 0.3, (v - 0.5) * 0.25) * s.scale * 10 + n * s.rough * 8) * Math.PI);
      }
      case 'checker': { const sc = Math.max(1, Math.round(s.scale)); return (Math.floor(u * sc) + Math.floor(v * sc)) % 2 ? 1 : 0; }
      case 'gradient': return s.mode === 'radial' ? Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) : s.mode === 'spherical' ? Math.max(0, 1 - ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 4) : u;
      case 'white': return hash(Math.floor(u * P.size), Math.floor(v * P.size), s.seed);
      case 'brick': return brick(u, v, s);
    }
    return 0;
  }

  // ---- steps ------------------------------------------------------------------
  const GENS = {
    noise: { scale: [4, 1, 32, 1], detail: [5, 1, 8, 1], rough: [0.5, 0.1, 0.9, 0.05] },
    ridged: { scale: [3, 1, 32, 1], detail: [5, 1, 8, 1], rough: [0.5, 0.1, 0.9, 0.05] },
    voronoi: { scale: [6, 1, 40, 1], mode: ['distance', 'cells', 'crackle'] },
    wave: { scale: [6, 1, 40, 1], rough: [0.3, 0, 3, 0.05], angle: [0, 0, 180, 45], mode: ['bands', 'rings'] },
    wood: { scale: [3, 1, 12, 0.5], rough: [0.4, 0, 2, 0.05] },
    magic: { scale: [1, 0.5, 6, 0.5], detail: [2, 0, 5, 1], rough: [0.3, 0, 1, 0.05] },
    brick: { rows: [8, 2, 32, 1], mortar: [0.08, 0.01, 0.3, 0.01], rough: [0.4, 0, 1, 0.05] },
    checker: { scale: [8, 1, 64, 1] },
    gradient: { mode: ['linear', 'radial', 'spherical'] },
    white: {},
  };
  const FLTS = { invert: {}, levels: { brightness: [0, -0.5, 0.5, 0.02], contrast: [1, 0.2, 3, 0.05] }, blur: { radius: [1, 1, 8, 1] }, warp: { amount: [0.05, 0, 0.3, 0.01], scale: [3, 1, 16, 1] }, posterize: { levels: [5, 2, 16, 1] }, emboss: { strength: [1.5, 0.2, 5, 0.1] } };
  function newGen(gen) {
    const s = { kind: 'gen', gen, seed: Math.floor(Math.random() * 9999), colorA: '#2b2b2b', colorB: '#d9d9d9', contrast: 1, blend: 'normal', amount: 1, mode: '' };
    for (const [k, v] of Object.entries(GENS[gen])) s[k] = Array.isArray(v) && typeof v[0] === 'number' ? v[0] : v[0];
    return s;
  }
  function newFlt(f) { const s = { kind: 'flt', flt: f }; for (const [k, v] of Object.entries(FLTS[f])) s[k] = v[0]; return s; }

  const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  function blendPx(mode, a, b) {
    switch (mode) {
      case 'multiply': return a * b;
      case 'add': return Math.min(1, a + b);
      case 'screen': return 1 - (1 - a) * (1 - b);
      case 'overlay': return a < 0.5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b);
      case 'darken': return Math.min(a, b);
      case 'lighten': return Math.max(a, b);
      default: return b;
    }
  }
  function compute() {
    const N = P.size, img = new Float32Array(N * N * 3);
    for (const s of P.steps) {
      if (s.kind === 'gen') {
        const A2 = hexRgb(s.colorA), B2 = hexRgb(s.colorB);
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const u = x / N, v = y / N, i = (y * N + x) * 3;
          let col;
          if (s.gen === 'magic') { const m = magic(u, v, s); col = [m[0] * B2[0] + (1 - m[0]) * A2[0] * 0.3, m[1] * B2[1] + (1 - m[1]) * A2[1] * 0.3, m[2] * B2[2] + (1 - m[2]) * A2[2] * 0.3]; }
          else {
            let val = genValue(s, u, v);
            if (val < 0) { col = A2.map(c => c * 0.6); }   // brick mortar: darker colour A
            else { val = Math.min(1, Math.max(0, (val - 0.5) * s.contrast + 0.5)); col = [A2[0] + (B2[0] - A2[0]) * val, A2[1] + (B2[1] - A2[1]) * val, A2[2] + (B2[2] - A2[2]) * val]; }
          }
          for (let c = 0; c < 3; c++) img[i + c] = img[i + c] * (1 - s.amount) + blendPx(s.blend, img[i + c], col[c]) * s.amount;
        }
      } else filter(s, img, N);
    }
    return img;
  }
  function wrapIdx(x, y, N) { if (P.seamless) { x = ((x % N) + N) % N; y = ((y % N) + N) % N; } else { x = Math.max(0, Math.min(N - 1, x)); y = Math.max(0, Math.min(N - 1, y)); } return (y * N + x) * 3; }
  function filter(s, img, N) {
    const copy = img.slice();
    if (s.flt === 'invert') for (let i = 0; i < img.length; i++) img[i] = 1 - img[i];
    if (s.flt === 'levels') for (let i = 0; i < img.length; i++) img[i] = Math.min(1, Math.max(0, (img[i] - 0.5) * s.contrast + 0.5 + s.brightness));
    if (s.flt === 'posterize') for (let i = 0; i < img.length; i++) img[i] = Math.round(img[i] * (s.levels - 1)) / (s.levels - 1);
    if (s.flt === 'blur') {
      const r = s.radius;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 3; for (let c = 0; c < 3; c++) { let sum = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { sum += copy[wrapIdx(x + dx, y + dy, N) + c]; n++; } img[o + c] = sum / n; } }
    }
    if (s.flt === 'warp') {
      const ns = { scale: s.scale, detail: 3, rough: 0.5, seed: 77 };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N, v = y / N, dx = fbm(u, v, ns) * s.amount * N, dy = fbm(u + 0.37, v + 0.71, ns) * s.amount * N;
        const si = wrapIdx(Math.round(x + dx), Math.round(y + dy), N), o = (y * N + x) * 3;
        img[o] = copy[si]; img[o + 1] = copy[si + 1]; img[o + 2] = copy[si + 2];
      }
    }
    if (s.flt === 'emboss') {
      const lum = (i) => (copy[i] + copy[i + 1] + copy[i + 2]) / 3;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const o = (y * N + x) * 3, d = (lum(wrapIdx(x + 1, y + 1, N)) - lum(wrapIdx(x - 1, y - 1, N))) * s.strength;
        const shade = Math.min(1.6, Math.max(0.2, 1 - d));
        for (let c = 0; c < 3; c++) img[o + c] = Math.min(1, copy[o + c] * shade);
      }
    }
  }
  function toCanvas(img) {
    const N = P.size, c = document.createElement('canvas'); c.width = c.height = N;
    const k = c.getContext('2d'), id = k.createImageData(N, N);
    for (let i = 0, j = 0; i < img.length; i += 3, j += 4) { id.data[j] = img[i] * 255; id.data[j + 1] = img[i + 1] * 255; id.data[j + 2] = img[i + 2] * 255; id.data[j + 3] = 255; }
    k.putImageData(id, 0, 0);
    return c;
  }
  let last = null;
  function update() {
    const t0 = performance.now();
    last = toCanvas(compute());
    const view = $('procCanvas'), show = Math.min(512, Math.max(256, P.size)) * (P.tile ? 1 : 1);
    view.width = view.height = show;
    const k = view.getContext('2d'); k.imageSmoothingEnabled = false;
    if (P.tile) { const h = show / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) k.drawImage(last, i * h, j * h, h, h); }
    else k.drawImage(last, 0, 0, show, show);
    $('procInfo').textContent = `${P.size}×${P.size} · ${Math.round(performance.now() - t0)} ms`;
  }
  function updateSoon() { clearTimeout(P.timer); P.timer = setTimeout(update, 120); }

  // ---- presets -------------------------------------------------------------------
  const PRESETS = {
    stone: () => [Object.assign(newGen('voronoi'), { scale: 5, mode: 'cells', colorA: '#5d5a55', colorB: '#9a958c' }), Object.assign(newGen('voronoi'), { scale: 5, mode: 'crackle', colorA: '#2d2b28', colorB: '#ffffff', blend: 'multiply' }), Object.assign(newGen('noise'), { scale: 8, detail: 5, colorA: '#7a766e', colorB: '#b5afa4', blend: 'overlay', amount: 0.6 }), newFlt('emboss')],
    wood: () => [Object.assign(newGen('wood'), { scale: 4, rough: 0.6, colorA: '#6b4423', colorB: '#a8743f' }), Object.assign(newGen('brick'), { rows: 6, mortar: 0.04, rough: 0.5, colorA: '#3a2412', colorB: '#ffffff', blend: 'multiply' }), Object.assign(newGen('noise'), { scale: 16, detail: 3, colorA: '#806040', colorB: '#c09060', blend: 'overlay', amount: 0.35 })],
    grass: () => [Object.assign(newGen('noise'), { scale: 4, detail: 5, colorA: '#3d5a24', colorB: '#6f8f3a' }), Object.assign(newGen('white'), { colorA: '#2f4a1c', colorB: '#9bbf5a', blend: 'overlay', amount: 0.5 }), Object.assign(newGen('voronoi'), { scale: 12, mode: 'cells', colorA: '#4a6a2a', colorB: '#7ea04a', blend: 'overlay', amount: 0.4 })],
    metal: () => [Object.assign(newGen('wave'), { scale: 40, rough: 0.2, angle: 0, colorA: '#8a8f96', colorB: '#c9ced4' }), Object.assign(newGen('noise'), { scale: 2, detail: 3, colorA: '#7a7f86', colorB: '#d0d5db', blend: 'overlay', amount: 0.5 }), Object.assign(newFlt('warp'), { amount: 0.02, scale: 6 })],
    fabric: () => [Object.assign(newGen('checker'), { scale: 64, colorA: '#7b2f2f', colorB: '#9c4040' }), Object.assign(newGen('noise'), { scale: 6, detail: 4, colorA: '#5a2020', colorB: '#c06060', blend: 'overlay', amount: 0.4 }), Object.assign(newFlt('blur'), { radius: 1 })],
    lava: () => [Object.assign(newGen('ridged'), { scale: 3, detail: 6, colorA: '#1a0a05', colorB: '#ff7a1a', contrast: 1.8 }), Object.assign(newGen('noise'), { scale: 6, detail: 4, colorA: '#000000', colorB: '#ffd060', blend: 'screen', amount: 0.35 }), Object.assign(newFlt('warp'), { amount: 0.06, scale: 3 })],
  };

  // ---- panels ----------------------------------------------------------------------
  function render() {
    const box = $('procSteps'); box.innerHTML = '';
    P.steps.forEach((s, idx) => box.prepend(stepUi(s, idx)));   // top of the list = top step
    $('procAdd').innerHTML = `<div class="small" style="width:100%">${esc(t('tex.add'))}:</div>` +
      Object.keys(GENS).map(g => `<button data-g="${g}">${esc(t('gen.' + g))}</button>`).join('') +
      Object.keys(FLTS).map(f => `<button data-f="${f}">${esc(t('flt.' + f))}</button>`).join('');
    $('procAdd').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { P.steps.push(newGen(b.dataset.g)); render(); updateSoon(); });
    $('procAdd').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { P.steps.push(newFlt(b.dataset.f)); render(); updateSoon(); });
    const sizes = [64, 128, 256, 512, 1024];
    $('procOut').innerHTML = `<label>${esc(t('tex.size'))} <select id="pSize">${sizes.map(z => `<option ${z === P.size ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
      <label><input type="checkbox" id="pSeam" ${P.seamless ? 'checked' : ''}> ${esc(t('tex.seamless'))}</label>
      <label><input type="checkbox" id="pTile" ${P.tile ? 'checked' : ''}> 2×2</label>
      <div class="small">${esc(t('tex.preset'))}</div><div style="display:flex;flex-wrap:wrap;gap:4px">${Object.keys(PRESETS).map(k => `<button data-p="${k}">${esc(t('preset.' + k))}</button>`).join('')}</div>
      <hr style="border-color:#333;width:100%"><button id="pToArt">${esc(t('tex.toArt'))}</button>
      <input type="text" id="pPath" value="${esc(P.path || 'Terrain/Surfaces/MyFloor')}"><button id="pSave">${esc(t('tex.export'))}</button><div class="small" id="pMsg"></div>`;
    $('pSize').onchange = (e) => { P.size = +e.target.value; updateSoon(); };
    $('pSeam').onchange = (e) => { P.seamless = e.target.checked; updateSoon(); };
    $('pTile').onchange = (e) => { P.tile = e.target.checked; update(); };
    $('procOut').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { P.steps = PRESETS[b.dataset.p](); render(); update(); });
    $('pToArt').onclick = () => { if (!last) update(); WS.show('art'); Art.addLayerFromCanvas(last, t('ws.textures')); };
    $('pSave').onclick = async () => {
      if (!S.project) { $('pMsg').textContent = t('exp.noProject'); return; }
      P.path = $('pPath').value.trim();
      const file = S.project + '\\Textures\\' + P.path.replace(/\//g, '\\') + '.png';
      await api.writeBase64(file, last.toDataURL('image/png').split(',')[1]);
      $('pMsg').textContent = t('exp.done', { n: 1, path: 'Textures/' + P.path });
      if (typeof refreshTree === 'function') refreshTree();
    };
  }
  function stepUi(s, idx) {
    const el = document.createElement('div'); el.className = 'pstep';
    const name = s.kind === 'gen' ? t('gen.' + s.gen) : t('flt.' + s.flt);
    let h = `<div class="pt"><b>${esc(name)}</b><button data-a="up">▲</button><button data-a="down">▼</button><button data-a="del">${esc(t('tex.del'))}</button></div>`;
    const spec = s.kind === 'gen' ? GENS[s.gen] : FLTS[s.flt];
    for (const [k, v] of Object.entries(spec)) {
      if (typeof v[0] === 'string') h += `<label>${esc(t('tex.mode'))}<select data-k="${k}">${v.map(o => `<option ${s[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select><span></span></label>`;
      else h += `<label>${esc(t('tex.' + k) === 'tex.' + k ? k : t('tex.' + k))}<input type="range" data-k="${k}" min="${v[1]}" max="${v[2]}" step="${v[3]}" value="${s[k]}"><span>${s[k]}</span></label>`;
    }
    if (s.kind === 'gen') {
      if (!['white', 'checker', 'gradient', 'magic'].includes(s.gen)) h += `<label>${esc(t('tex.seed'))}<input type="range" data-k="seed" min="0" max="9999" step="1" value="${s.seed}"><span>${s.seed}</span></label>`;
      h += `<label>${esc(t('tex.colorA'))}<input type="color" data-k="colorA" value="${s.colorA}"><span></span></label><label>${esc(t('tex.colorB'))}<input type="color" data-k="colorB" value="${s.colorB}"><span></span></label>`;
      if (s.gen !== 'magic') h += `<label>${esc(t('tex.contrast'))}<input type="range" data-k="contrast" min="0.2" max="4" step="0.05" value="${s.contrast}"><span>${s.contrast}</span></label>`;
      if (idx > 0) h += `<label>${esc(t('tex.blend'))}<select data-k="blend">${['normal', 'multiply', 'add', 'screen', 'overlay', 'darken', 'lighten'].map(o => `<option ${s.blend === o ? 'selected' : ''}>${o}</option>`).join('')}</select><span></span></label>
        <label>${esc(t('tex.amount'))}<input type="range" data-k="amount" min="0" max="1" step="0.05" value="${s.amount}"><span>${s.amount}</span></label>`;
    }
    el.innerHTML = h;
    el.querySelectorAll('[data-k]').forEach(inp => inp.oninput = inp.onchange = () => {
      const k = inp.dataset.k; s[k] = inp.type === 'range' ? parseFloat(inp.value) : inp.value;
      if (inp.nextElementSibling && inp.type === 'range') inp.nextElementSibling.textContent = s[k];
      updateSoon();
    });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'del') P.steps.splice(idx, 1);
      if (a === 'up' && idx < P.steps.length - 1) [P.steps[idx], P.steps[idx + 1]] = [P.steps[idx + 1], P.steps[idx]];
      if (a === 'down' && idx > 0) [P.steps[idx], P.steps[idx - 1]] = [P.steps[idx - 1], P.steps[idx]];
      render(); updateSoon();
    });
    return el;
  }
  return {
    onShow() { if (!P.inited) { P.inited = true; P.steps = PRESETS.stone(); render(); } update(); },
    get state() { return P; }, update, presets: PRESETS, newGen, newFlt, render,
    canvas: () => last,
  };
})();
