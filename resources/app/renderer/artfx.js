// TRANSFORM A PICTURE (Art tab): turn any picture (a photo, a drawing, something from the internet) into a game-style
// picture: remove its background, trim, lower the resolution, change brightness / contrast / saturation / hue, fewer
// colours (automatic or a palette, with dithering), clean stray pixels, lines between colour areas and an outline.
// Every setting is live; presets set them all at once. The result opens as a new picture or a new layer in Art.
// ArtFx.process(image, options) -> canvas is pure (same input, same output) so tests can check it.
'use strict';

const ArtFx = {
  DEFAULTS: { w: 64, h: 64, exact: true, pad: 1, method: 'smooth', removeBg: true, bgTol: 40, trim: true, alphaCut: 128,
    bright: 0, contrast: 1.15, sat: 1.2, hue: 0, colors: 16, palette: 'auto', dither: 'none', ditherAmt: 0.5, despeckle: true,
    inner: false, innerTol: 90, innerDark: 0.55, outline: 1, outlineColor: '#000000', outlineMode: 'solid', corners: true },
  PRESETS: {
    rimItem: { w: 64, h: 64, method: 'smooth', colors: 24, contrast: 1.15, sat: 1.1, outline: 1, outlineMode: 'solid', inner: false, dither: 'none', despeckle: true },
    rimBig: { w: 128, h: 128, method: 'smooth', colors: 32, contrast: 1.1, sat: 1.05, outline: 2, outlineMode: 'solid', inner: true, innerTol: 110, dither: 'none' },
    pixel32: { w: 32, h: 32, method: 'majority', colors: 12, contrast: 1.25, sat: 1.3, outline: 1, outlineMode: 'selout', inner: false, dither: 'none', despeckle: true },
    pixel16: { w: 16, h: 16, method: 'majority', colors: 8, contrast: 1.3, sat: 1.35, outline: 1, outlineMode: 'solid', inner: false, dither: 'none' },
    cartoon: { w: 128, h: 128, method: 'smooth', colors: 10, contrast: 1.3, sat: 1.4, outline: 2, outlineMode: 'solid', inner: true, innerTol: 70, dither: 'none' },
    retro: { w: 64, h: 64, method: 'majority', colors: 0, palette: 'pico8', dither: 'ordered', ditherAmt: 0.5, outline: 1, outlineMode: 'solid' },
    close: { w: 128, h: 128, method: 'smooth', colors: 0, palette: 'auto', contrast: 1, sat: 1, outline: 0, inner: false, despeckle: false },
  },
  PALETTES: {
    pico8: ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'],
    endesga32: ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e', '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'],
    rimworld: ['#2b2721', '#4a4237', '#6b5d4b', '#8e7c63', '#b3a084', '#d6c7a8', '#3d4a3a', '#5d6e4f', '#7f8f63', '#6b3b2e', '#93533d', '#b87a52', '#3a4552', '#5a6b7c', '#8a9aa8', '#c8ccc6'],
    gameboy: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
  },
  o: null, src: null, timer: 0,

  // ---------------------------------------------------------------- the pure part
  process(img, opt) {
    const o = Object.assign({}, ArtFx.DEFAULTS, opt);
    // 1) the source at its size (at most 1024 on its long side: enough for any game picture, keeps it fast)
    const k0 = Math.min(1, 1024 / Math.max(img.width, img.height));
    let c = ArtFx.canvas(Math.max(1, Math.round(img.width * k0)), Math.max(1, Math.round(img.height * k0)));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    // 2) background: the colour of the corners, removed from the edges inwards (the same colour inside the picture stays)
    if (o.removeBg) ArtFx.removeBackground(c, o.bgTol);
    // 3) trim the empty border
    if (o.trim) c = ArtFx.trim(c);
    // 4) smaller: fits in w×h (minus room for the outline), centred on a canvas of exactly w×h
    const room = (o.outline || 0) + (o.pad || 0);
    const fw = Math.max(1, o.w - room * 2), fh = Math.max(1, o.h - room * 2);
    const k = Math.min(fw / c.width, fh / c.height);
    const tw = Math.max(1, Math.round(c.width * k)), th = Math.max(1, Math.round(c.height * k));
    const small = o.method === 'majority' ? ArtFx.majority(c, tw, th) : ArtFx.resize(c, tw, th, o.method === 'smooth');
    const out = ArtFx.canvas(o.exact ? o.w : tw + room * 2, o.exact ? o.h : th + room * 2);
    out.getContext('2d').drawImage(small, Math.floor((out.width - tw) / 2), Math.floor((out.height - th) / 2));
    const g = out.getContext('2d'), id = g.getImageData(0, 0, out.width, out.height), d = id.data, W = out.width, H = out.height;
    // 5) hard edges: each pixel fully there or not there
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= o.alphaCut ? 255 : 0;
    // 6) brightness, contrast, saturation, hue
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let [r, gg, b] = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255];
      r = (r - 0.5) * o.contrast + 0.5 + o.bright; gg = (gg - 0.5) * o.contrast + 0.5 + o.bright; b = (b - 0.5) * o.contrast + 0.5 + o.bright;
      let [hh, s, l] = ArtFx.rgb2hsl(ArtFx.cl(r), ArtFx.cl(gg), ArtFx.cl(b));
      s = ArtFx.cl(s * o.sat); hh = (hh + o.hue / 360 + 1) % 1;
      [r, gg, b] = ArtFx.hsl2rgb(hh, s, l);
      d[i] = r * 255; d[i + 1] = gg * 255; d[i + 2] = b * 255;
    }
    // 7) fewer colours: automatic (k-means) or a palette, with dithering
    let pal = o.palette !== 'auto' && ArtFx.PALETTES[o.palette] ? ArtFx.PALETTES[o.palette].map(ArtFx.hex) : null;
    if (!pal && o.colors > 0) pal = ArtFx.kmeans(d, o.colors);
    if (pal) ArtFx.mapPalette(d, W, H, pal, o.dither, o.ditherAmt);
    // 8) stray single pixels take the colour most of their neighbours have
    if (o.despeckle) ArtFx.despeckle(d, W, H);
    // 9) lines between colour areas (a darker shade of the lighter side)
    if (o.inner) ArtFx.innerLines(d, W, H, o.innerTol, o.innerDark);
    // 10) the outline around the shape
    for (let n = 0; n < (o.outline || 0); n++) ArtFx.outline(d, W, H, o.outlineMode === 'selout' ? null : ArtFx.hex(o.outlineColor), o.corners);
    g.putImageData(id, 0, 0);
    return out;
  },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; },
  hex(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || '#000000'); const n = parseInt(m ? m[1] : '000000', 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; },
  rgb2hsl(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const dd = mx - mn, s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
    const h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    return [h / 6, s, l];
  },
  hsl2rgb(h, s, l) {
    if (!s) return [l, l, l];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  },
  removeBackground(c, tol) {
    const g = c.getContext('2d'), W = c.width, H = c.height, id = g.getImageData(0, 0, W, H), d = id.data;
    const at = (x, y) => (y * W + x) * 4;
    const corners = [at(0, 0), at(W - 1, 0), at(0, H - 1), at(W - 1, H - 1)].filter(i => d[i + 3] > 200);
    if (!corners.length) return;   // already transparent
    const bg = [0, 1, 2].map(j => corners.reduce((s, i) => s + d[i + j], 0) / corners.length);
    const near = (i) => d[i + 3] > 0 && Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) <= tol * 3;
    const seen = new Uint8Array(W * H), stack = [];
    for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
    while (stack.length) {
      const p = stack.pop();
      if (seen[p]) continue;
      seen[p] = 1;
      if (!near(p * 4)) continue;
      d[p * 4 + 3] = 0;
      const x = p % W, y = (p / W) | 0;
      if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1); if (y > 0) stack.push(p - W); if (y < H - 1) stack.push(p + W);
    }
    g.putImageData(id, 0, 0);
  },
  trim(c) {
    const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    const t = ArtFx.canvas(x1 - x0 + 1, y1 - y0 + 1);
    t.getContext('2d').drawImage(c, -x0, -y0);
    return t;
  },
  // smooth: halve step by step (keeps detail, no shimmering); sharp: nearest pixel
  resize(c, w, h, smooth) {
    let cur = c;
    if (smooth) while (cur.width / 2 >= w && cur.height / 2 >= h) { const n = ArtFx.canvas(Math.ceil(cur.width / 2), Math.ceil(cur.height / 2)); const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    const out = ArtFx.canvas(w, h), g = out.getContext('2d');
    g.imageSmoothingEnabled = smooth; if (smooth) g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, w, h);
    return out;
  },
  // pixel art: each new pixel takes the colour most common in its block (crisp areas, no blur)
  majority(c, w, h) {
    const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
    const out = ArtFx.canvas(w, h), g = out.getContext('2d'), od = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const xa = Math.floor(x * W / w), xb = Math.max(xa + 1, Math.floor((x + 1) * W / w)), ya = Math.floor(y * H / h), yb = Math.max(ya + 1, Math.floor((y + 1) * H / h));
      const count = new Map(); let solid = 0, n = 0;
      for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
        const i = (yy * W + xx) * 4; n++;
        if (d[i + 3] < 128) continue;
        solid++;
        const key = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4;
        const e = count.get(key); if (e) { e[0]++; e[1] += d[i]; e[2] += d[i + 1]; e[3] += d[i + 2]; } else count.set(key, [1, d[i], d[i + 1], d[i + 2]]);
      }
      const o = (y * w + x) * 4;
      if (solid * 2 < n) continue;
      let best = null; for (const e of count.values()) if (!best || e[0] > best[0]) best = e;
      od.data[o] = best[1] / best[0]; od.data[o + 1] = best[2] / best[0]; od.data[o + 2] = best[3] / best[0]; od.data[o + 3] = 255;
    }
    g.putImageData(od, 0, 0);
    return out;
  },
  // k colours that fit the picture (k-means, the same start every time)
  kmeans(d, k) {
    const px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [[0, 0, 0]];
    const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    // start: spread out (the farthest pixel from the chosen ones, each time)
    const cen = [px[0].slice()];
    const step = Math.max(1, Math.floor(px.length / 4000));
    while (cen.length < Math.min(k, px.length)) {
      let far = null, fd = -1;
      for (let i = 0; i < px.length; i += step) { let m = Infinity; for (const c of cen) m = Math.min(m, dist(px[i], c)); if (m > fd) { fd = m; far = px[i]; } }
      if (fd <= 0) break;
      cen.push(far.slice());
    }
    for (let it = 0; it < 8; it++) {
      const sum = cen.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < px.length; i += step) { let bi = 0, bd = Infinity; for (let j = 0; j < cen.length; j++) { const dd = dist(px[i], cen[j]); if (dd < bd) { bd = dd; bi = j; } } const s = sum[bi]; s[0] += px[i][0]; s[1] += px[i][1]; s[2] += px[i][2]; s[3]++; }
      for (let j = 0; j < cen.length; j++) if (sum[j][3]) cen[j] = [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]];
    }
    return cen.map(c => c.map(Math.round));
  },
  mapPalette(d, W, H, pal, dither, amt) {
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const nearest = (r, g, b) => { let bi = 0, bd = Infinity; for (let j = 0; j < pal.length; j++) { const p = pal[j], dd = (r - p[0]) ** 2 * 0.3 + (g - p[1]) ** 2 * 0.59 + (b - p[2]) ** 2 * 0.11; if (dd < bd) { bd = dd; bi = j; } } return pal[bi]; };
    const err = dither === 'fs' ? new Float32Array(W * H * 3) : null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = y * W + x, i = p * 4;
      if (!d[i + 3]) continue;
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (dither === 'ordered') { const t = (BAYER[(y % 4) * 4 + x % 4] / 16 - 0.5) * 64 * amt; r += t; g += t; b += t; }
      if (err) { r += err[p * 3]; g += err[p * 3 + 1]; b += err[p * 3 + 2]; }
      const c = nearest(r, g, b);
      if (err) {
        const er = (r - c[0]) * amt, eg = (g - c[1]) * amt, eb = (b - c[2]) * amt;
        const push = (q, f) => { if (q < 0 || q >= W * H || !d[q * 4 + 3]) return; err[q * 3] += er * f; err[q * 3 + 1] += eg * f; err[q * 3 + 2] += eb * f; };
        if (x < W - 1) push(p + 1, 7 / 16); if (y < H - 1) { if (x > 0) push(p + W - 1, 3 / 16); push(p + W, 5 / 16); if (x < W - 1) push(p + W + 1, 1 / 16); }
      }
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
  },
  despeckle(d, W, H) {
    const src = new Uint8ClampedArray(d);
    const same = (a, b) => src[a] === src[b] && src[a + 1] === src[b + 1] && src[a + 2] === src[b + 2] && src[a + 3] === src[b + 3];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 4, n = [i - 4, i + 4, i - W * 4, i + W * 4];
      if (!src[i + 3] || n.some(q => same(q, i))) continue;
      // the colour that most neighbours share (at least 3 of 4)
      for (const q of n) if (n.filter(r => same(r, q)).length >= 3) { d[i] = src[q]; d[i + 1] = src[q + 1]; d[i + 2] = src[q + 2]; d[i + 3] = src[q + 3]; break; }
    }
  },
  innerLines(d, W, H, tol, dark) {
    const src = new Uint8ClampedArray(d);
    const lum = (i) => src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (!src[i + 3]) continue;
      for (const q of [x < W - 1 ? i + 4 : -1, y < H - 1 ? i + W * 4 : -1, x > 0 ? i - 4 : -1, y > 0 ? i - W * 4 : -1]) {
        if (q < 0 || !src[q + 3]) continue;
        const diff = Math.abs(src[i] - src[q]) + Math.abs(src[i + 1] - src[q + 1]) + Math.abs(src[i + 2] - src[q + 2]);
        // the line goes on the lighter side, so areas keep their size
        if (diff > tol && lum(i) > lum(q)) { d[i] = src[q] * dark; d[i + 1] = src[q + 1] * dark; d[i + 2] = src[q + 2] * dark; break; }
      }
    }
  },
  // one pixel of outline around the shape: a colour, or a darker shade of the colour beside it ("selout")
  outline(d, W, H, color, corners) {
    const src = new Uint8ClampedArray(d);
    const dirs = corners ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (src[i + 3]) continue;
      for (const [dx, dy] of dirs) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const q = (yy * W + xx) * 4;
        if (!src[q + 3]) continue;
        const c = color || [src[q] * 0.35, src[q + 1] * 0.35, src[q + 2] * 0.35];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        break;
      }
    }
  },

  // ---------------------------------------------------------------- the window
  async loadFile() {
    const f = await api.openFileDialog({ filters: [{ name: t('fx.pictures'), extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'] }] });
    if (!f) return null;
    const ext = f.split('.').pop().toLowerCase(), mime = ext === 'jpg' ? 'jpeg' : ext;
    return ArtFx.image(`data:image/${mime};base64,` + await api.readBase64(f));
  },
  image(src) { return new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('not a picture')); i.src = src; }); },
  async fromClipboard() {
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find(x => x.startsWith('image/'));
        if (type) return ArtFx.image(URL.createObjectURL(await item.getType(type)));
      }
    } catch (e) { }
    return null;
  },
  fromCurrent() { const A = Art.state; if (!A.doc) return null; return Art.composite(A.doc.frame, true); },

  async open(src) {
    ArtFx.o = Object.assign({}, ArtFx.DEFAULTS, S.settings?.test ? {} : (S.settings?.artFx || {}));
    ArtFx.src = src || null;
    document.querySelector('.fxmodal')?.remove();
    const m = el('div', 'modal fxmodal'); m.id = 'fxModal';
    const box = el('div', 'box fxbox');
    box.appendChild(el('h3', '', t('fx.title')));
    const srcRow = el('div', 'fxsrc');
    const b = (txt, key, fn) => { const x = el('button', 'mini', txt); x.dataset.key = key; x.onclick = fn; return x; };
    srcRow.append(
      b(t('fx.fromFile'), 'fx#file', async () => { const i = await ArtFx.loadFile().catch(() => null); if (i) { ArtFx.src = i; ArtFx.update(); } }),
      b(t('fx.fromClipboard'), 'fx#clip', async () => { const i = await ArtFx.fromClipboard(); if (i) { ArtFx.src = i; ArtFx.update(); } else ArtFx.note(t('fx.noClipboard')); }),
      b(t('fx.fromCurrent'), 'fx#current', () => { const c = ArtFx.fromCurrent(); if (c) { ArtFx.src = c; ArtFx.update(); } }));
    box.appendChild(srcRow);
    const body = el('div', 'fxbody');
    const views = el('div', 'fxviews');
    const v1 = el('div', 'fxview'), v2 = el('div', 'fxview');
    v1.append(el('div', 'small dim', t('fx.before')), el('canvas', 'fxbefore')); v2.append(el('div', 'small dim', t('fx.after')), el('canvas', 'fxafter'));
    const zoom = el('input'); zoom.type = 'range'; zoom.min = '1'; zoom.max = '12'; zoom.value = '6'; zoom.dataset.key = 'fx#zoom'; zoom.oninput = () => ArtFx.drawViews();
    v2.appendChild(zoom);
    views.append(v1, v2);
    const ctl = el('div', 'fxctl');
    body.append(views, ctl);
    box.appendChild(body);
    const note = el('div', 'small dim fxnote'); box.appendChild(note);
    const btns = el('div', 'btns');
    btns.append(b(t('fx.cancel'), 'fx#cancel', () => m.remove()), b(t('fx.asLayer'), 'fx#layer', () => ArtFx.finish('layer')), b(t('fx.asNew'), 'fx#new', () => ArtFx.finish('new')));
    btns.lastChild.classList.add('primary');
    box.appendChild(btns);
    m.appendChild(box);
    m.addEventListener('keydown', e => e.stopPropagation());
    document.body.appendChild(m);
    ArtFx.controls(ctl);
    ArtFx.update();
    return m;
  },
  note(s) { const n = document.querySelector('.fxnote'); if (n) n.textContent = s; },
  controls(ctl) {
    ctl.innerHTML = '';
    const o = ArtFx.o;
    const sec = (title) => { const s = el('div', 'fxsec'); s.appendChild(el('div', 'fxsech', title)); ctl.appendChild(s); return s; };
    const ch = (k, v) => { o[k] = v; ArtFx.update(); };
    const slider = (s, k, label, min, max, step, fmt) => {
      const r = el('label', 'fxrow'); const i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = o[k]; i.dataset.key = 'fx#' + k;
      const v = el('span', 'fxval', fmt ? fmt(o[k]) : String(o[k]));
      i.oninput = () => { v.textContent = fmt ? fmt(+i.value) : i.value; ch(k, +i.value); };
      r.append(el('span', 'fxlab', label), i, v); s.appendChild(r);
    };
    const check = (s, k, label) => { const r = el('label', 'fxrow'); const i = el('input'); i.type = 'checkbox'; i.checked = !!o[k]; i.dataset.key = 'fx#' + k; i.onchange = () => ch(k, i.checked); r.append(i, el('span', '', ' ' + label)); s.appendChild(r); };
    const select = (s, k, label, opts) => { const r = el('label', 'fxrow'); const i = el('select'); i.dataset.key = 'fx#' + k; for (const [v, tx] of opts) i.appendChild(opt(v, tx)); i.value = o[k]; i.onchange = () => ch(k, isNaN(+i.value) || i.value === '' ? i.value : +i.value); r.append(el('span', 'fxlab', label), i); s.appendChild(r); };
    const pct = (v) => Math.round(v * 100) + '%';
    // presets
    const p = sec(t('fx.presets'));
    const pr = el('div', 'fxpresets');
    for (const id of Object.keys(ArtFx.PRESETS)) { const x = el('button', 'mini', t('fx.p.' + id)); x.dataset.key = 'fx#preset#' + id; x.onclick = () => { Object.assign(o, ArtFx.DEFAULTS, ArtFx.PRESETS[id]); ArtFx.controls(ctl); ArtFx.update(); }; pr.appendChild(x); }
    p.appendChild(pr);
    // size
    const s1 = sec(t('fx.size'));
    const size = el('div', 'fxrow');
    const n = (k) => { const i = el('input'); i.type = 'number'; i.min = '4'; i.max = '1024'; i.value = o[k]; i.style.width = '64px'; i.dataset.key = 'fx#' + k; i.onchange = () => ch(k, Math.max(4, Math.min(1024, +i.value || 64))); return i; };
    size.append(el('span', 'fxlab', t('fx.wh')), n('w'), el('span', '', '×'), n('h'));
    for (const z of [16, 32, 64, 128, 256]) { const x = el('button', 'mini', String(z)); x.onclick = () => { o.w = o.h = z; ArtFx.controls(ctl); ArtFx.update(); }; size.appendChild(x); }
    s1.appendChild(size);
    select(s1, 'method', t('fx.method'), [['smooth', t('fx.m.smooth')], ['nearest', t('fx.m.nearest')], ['majority', t('fx.m.majority')]]);
    check(s1, 'exact', t('fx.exact'));
    slider(s1, 'pad', t('fx.pad'), 0, 16, 1);
    // background
    const s2 = sec(t('fx.background'));
    check(s2, 'removeBg', t('fx.removeBg'));
    slider(s2, 'bgTol', t('fx.bgTol'), 0, 160, 1);
    check(s2, 'trim', t('fx.trim'));
    slider(s2, 'alphaCut', t('fx.alphaCut'), 1, 255, 1);
    // colour
    const s3 = sec(t('fx.color'));
    slider(s3, 'bright', t('fx.bright'), -0.5, 0.5, 0.01, pct);
    slider(s3, 'contrast', t('fx.contrast'), 0.3, 2.5, 0.05, pct);
    slider(s3, 'sat', t('fx.sat'), 0, 2.5, 0.05, pct);
    slider(s3, 'hue', t('fx.hue'), -180, 180, 1, (v) => v + '°');
    // colours
    const s4 = sec(t('fx.colors'));
    select(s4, 'palette', t('fx.palette'), [['auto', t('fx.pal.auto')], ['rimworld', t('fx.pal.rimworld')], ['endesga32', 'ENDESGA 32'], ['pico8', 'PICO-8'], ['gameboy', 'Game Boy']]);
    slider(s4, 'colors', t('fx.colorCount'), 0, 64, 1, (v) => v ? String(v) : t('fx.all'));
    select(s4, 'dither', t('fx.dither'), [['none', t('fx.d.none')], ['ordered', t('fx.d.ordered')], ['fs', t('fx.d.fs')]]);
    slider(s4, 'ditherAmt', t('fx.ditherAmt'), 0, 1, 0.05, pct);
    check(s4, 'despeckle', t('fx.despeckle'));
    // lines
    const s5 = sec(t('fx.lines'));
    slider(s5, 'outline', t('fx.outline'), 0, 4, 1);
    select(s5, 'outlineMode', t('fx.outlineMode'), [['solid', t('fx.om.solid')], ['selout', t('fx.om.selout')]]);
    const oc = el('label', 'fxrow'); const ci = el('input'); ci.type = 'color'; ci.value = o.outlineColor; ci.dataset.key = 'fx#outlineColor'; ci.oninput = () => ch('outlineColor', ci.value); oc.append(el('span', 'fxlab', t('fx.outlineColor')), ci); s5.appendChild(oc);
    check(s5, 'corners', t('fx.corners'));
    check(s5, 'inner', t('fx.inner'));
    slider(s5, 'innerTol', t('fx.innerTol'), 10, 300, 5);
    slider(s5, 'innerDark', t('fx.innerDark'), 0.1, 0.9, 0.05, pct);
  },
  update() {
    clearTimeout(ArtFx.timer);
    ArtFx.timer = setTimeout(() => {
      if (!ArtFx.src) { ArtFx.note(t('fx.pick')); ArtFx.result = null; ArtFx.drawViews(); return; }
      const t0 = performance.now();
      try { ArtFx.result = ArtFx.process(ArtFx.src, ArtFx.o); } catch (e) { ArtFx.note(e.message); return; }
      const colors = new Set(); const d = ArtFx.result.getContext('2d').getImageData(0, 0, ArtFx.result.width, ArtFx.result.height).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]) colors.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
      ArtFx.note(t('fx.info', { w: ArtFx.result.width, h: ArtFx.result.height, n: colors.size, ms: Math.round(performance.now() - t0) }));
      ArtFx.drawViews();
      if (!S.settings?.test) api.setSettings({ artFx: ArtFx.o }).then(s => { if (s) S.settings = s; });
    }, 60);
  },
  drawViews() {
    const a = document.querySelector('.fxbefore'), b = document.querySelector('.fxafter');
    if (!a || !b) return;
    const max = 300;
    if (ArtFx.src) { const k = Math.min(1, max / Math.max(ArtFx.src.width, ArtFx.src.height)); a.width = Math.max(1, ArtFx.src.width * k); a.height = Math.max(1, ArtFx.src.height * k); a.getContext('2d').drawImage(ArtFx.src, 0, 0, a.width, a.height); }
    const r = ArtFx.result;
    if (!r) { b.width = b.height = 1; return; }
    const z = +(document.querySelector('[data-key="fx#zoom"]')?.value || 6);
    const k = Math.max(1, Math.min(z, Math.floor(600 / Math.max(r.width, r.height)) || 1));
    b.width = r.width * k; b.height = r.height * k;
    const g = b.getContext('2d'); g.imageSmoothingEnabled = false;
    // checkerboard, so transparent parts show
    for (let y = 0; y < b.height; y += 8) for (let x = 0; x < b.width; x += 8) { g.fillStyle = ((x + y) / 8) % 2 ? '#2a2d33' : '#1f2227'; g.fillRect(x, y, 8, 8); }
    g.drawImage(r, 0, 0, b.width, b.height);
  },
  finish(how) {
    const r = ArtFx.result;
    if (!r) return;
    if (how === 'new' || !Art.state.doc) Art.newDoc(r.width, r.height, t('fx.name'));
    Art.addLayerFromCanvas(r, t('fx.name'));
    if (how === 'new') { const d = Art.state.doc; if (d.layers.length > 1 && d.layers[0].cels && !ArtFx.hasPixels(d.layers[0])) { d.layers.splice(0, 1); d.active = Math.max(0, d.active - 1); } Art.setTool && Art.setTool(Art.state.tool); }
    document.querySelector('.fxmodal')?.remove();
  },
  hasPixels(layer) { const c = Object.values(layer.cels || {})[0]; if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; },
};
