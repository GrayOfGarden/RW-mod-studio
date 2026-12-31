// PICTURES for vehicles and machines (first drafts, redraw them in the Art tab): seen from above, drawn facing north and
// turned for east and south (RimWorld mirrors east for west). One-picture things (a turret, a missile, a pad) get a
// single PNG. Everything is written into the project's Textures folder.
'use strict';

const VehicleArt = {
  SIZE: 128,
  // the shapes, drawn facing north on a 128 × 128 canvas (x right, y down)
  shapes: {
    car(x, c) {
      VehicleArt.wheels(x, [[30, 30], [86, 30], [30, 84], [86, 84]], 12, 22);
      VehicleArt.rrect(x, 36, 14, 56, 100, 14, c, '#1a1a1a');
      VehicleArt.rrect(x, 42, 30, 44, 18, 5, '#9fd3ff', '#1a1a1a');          // windscreen
      VehicleArt.rrect(x, 42, 84, 44, 12, 4, '#7fb6e0', '#1a1a1a');          // back window
      VehicleArt.rrect(x, 44, 50, 40, 32, 4, VehicleArt.shade(c, 0.85), null); // roof
      x.fillStyle = '#ffe680'; x.fillRect(40, 15, 10, 5); x.fillRect(78, 15, 10, 5);   // lights
    },
    bike(x, c) {
      VehicleArt.wheels(x, [[58, 14], [58, 92]], 12, 24);
      VehicleArt.rrect(x, 54, 30, 20, 64, 8, c, '#1a1a1a');
      x.strokeStyle = '#1a1a1a'; x.lineWidth = 5; x.beginPath(); x.moveTo(40, 34); x.lineTo(88, 34); x.stroke();
      x.fillStyle = '#ffe680'; x.fillRect(60, 26, 8, 4);
    },
    bicycle(x, c) {
      x.strokeStyle = '#1a1a1a'; x.lineWidth = 6;
      x.beginPath(); x.arc(64, 26, 3, 0, 7); x.stroke();
      x.fillStyle = '#222'; x.fillRect(61, 12, 6, 28); x.fillRect(61, 88, 6, 28);   // thin wheels
      x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 30); x.lineTo(64, 96); x.stroke();
      x.strokeStyle = '#1a1a1a'; x.lineWidth = 4; x.beginPath(); x.moveTo(46, 32); x.lineTo(82, 32); x.stroke();
      VehicleArt.rrect(x, 58, 70, 12, 14, 4, '#3a2a1a', null);                       // seat
    },
    tank(x, c) {
      // treads
      for (const tx of [18, 92]) { VehicleArt.rrect(x, tx, 10, 18, 108, 4, '#2b2b2b', '#111'); x.fillStyle = '#444'; for (let y = 14; y < 116; y += 9) x.fillRect(tx + 2, y, 14, 3); }
      VehicleArt.rrect(x, 34, 16, 60, 96, 6, c, '#1a1a1a');
      VehicleArt.rrect(x, 40, 22, 48, 20, 4, VehicleArt.shade(c, 0.8), null);
    },
    turretTank(x, c) {
      x.fillStyle = '#1a1a1a'; x.fillRect(60, 4, 8, 54);                            // barrel to the north
      x.fillStyle = VehicleArt.shade(c, 0.7); x.fillRect(61, 6, 6, 50);
      x.beginPath(); x.arc(64, 70, 24, 0, Math.PI * 2); x.fillStyle = VehicleArt.shade(c, 0.9); x.fill(); x.lineWidth = 4; x.strokeStyle = '#1a1a1a'; x.stroke();
      x.beginPath(); x.arc(64, 70, 8, 0, Math.PI * 2); x.fillStyle = VehicleArt.shade(c, 0.6); x.fill();
    },
    turretGun(x, c) {
      x.fillStyle = '#1a1a1a'; x.fillRect(61, 10, 6, 52); x.fillRect(57, 10, 3, 34);
      x.beginPath(); x.arc(64, 72, 14, 0, Math.PI * 2); x.fillStyle = '#555'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1a1a1a'; x.stroke();
    },
    boat(x, c) {
      x.beginPath(); x.moveTo(64, 6); x.quadraticCurveTo(104, 40, 98, 118); x.lineTo(30, 118); x.quadraticCurveTo(24, 40, 64, 6); x.closePath();
      x.fillStyle = c; x.fill(); x.lineWidth = 5; x.strokeStyle = '#1a1a1a'; x.stroke();
      x.beginPath(); x.moveTo(64, 20); x.quadraticCurveTo(92, 46, 88, 110); x.lineTo(40, 110); x.quadraticCurveTo(36, 46, 64, 20); x.closePath(); x.fillStyle = '#8a6a44'; x.fill();
      x.fillStyle = '#5a4026'; x.fillRect(42, 60, 44, 8); x.fillRect(42, 86, 44, 8);   // benches
    },
    wheelchair(x, c) {
      VehicleArt.wheels(x, [[22, 54], [94, 54]], 12, 44);
      VehicleArt.wheels(x, [[44, 20], [76, 20]], 8, 10);
      VehicleArt.rrect(x, 38, 34, 52, 50, 6, c, '#1a1a1a');
      VehicleArt.rrect(x, 40, 82, 48, 14, 4, VehicleArt.shade(c, 0.7), '#1a1a1a');   // backrest
    },
    exo(x, c) {
      x.strokeStyle = '#1a1a1a'; x.lineWidth = 9; x.lineCap = 'round';
      x.beginPath(); x.moveTo(40, 30); x.lineTo(88, 30); x.moveTo(64, 30); x.lineTo(64, 90); x.moveTo(44, 90); x.lineTo(84, 90); x.moveTo(44, 90); x.lineTo(40, 122); x.moveTo(84, 90); x.lineTo(88, 122); x.stroke();
      x.strokeStyle = c; x.lineWidth = 5;
      x.beginPath(); x.moveTo(40, 30); x.lineTo(88, 30); x.moveTo(64, 30); x.lineTo(64, 90); x.moveTo(44, 90); x.lineTo(84, 90); x.moveTo(44, 90); x.lineTo(40, 122); x.moveTo(84, 90); x.lineTo(88, 122); x.stroke();
    },
    arms(x, c) {
      x.lineCap = 'round';
      const arm = (sx, sy, cx, cy, ex, ey) => { for (const [w, col] of [[11, '#1a1a1a'], [7, c]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke(); } x.beginPath(); x.arc(ex, ey, 6, 0, 7); x.fillStyle = '#1a1a1a'; x.fill(); };
      arm(56, 70, 20, 60, 10, 20); arm(72, 70, 108, 60, 118, 20); arm(56, 78, 14, 96, 8, 120); arm(72, 78, 114, 96, 120, 120);
      VehicleArt.rrect(x, 50, 60, 28, 26, 6, VehicleArt.shade(c, 0.8), '#1a1a1a');
    },
    jetpack(x, c) {
      for (const tx of [36, 70]) { VehicleArt.rrect(x, tx, 24, 22, 70, 10, c, '#1a1a1a'); x.fillStyle = '#333'; x.fillRect(tx + 5, 94, 12, 12); }
      VehicleArt.rrect(x, 54, 40, 20, 40, 4, '#444', '#1a1a1a');
      x.fillStyle = '#ff9a3c'; x.beginPath(); x.moveTo(41, 106); x.lineTo(47, 124); x.lineTo(53, 106); x.fill(); x.beginPath(); x.moveTo(75, 106); x.lineTo(81, 124); x.lineTo(87, 106); x.fill();
    },
    missile(x, c) {
      x.beginPath(); x.moveTo(64, 6); x.quadraticCurveTo(80, 24, 76, 40); x.lineTo(76, 104); x.lineTo(52, 104); x.lineTo(52, 40); x.quadraticCurveTo(48, 24, 64, 6); x.closePath();
      x.fillStyle = '#d8d8d8'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#1a1a1a'; x.stroke();
      x.fillStyle = c; x.fillRect(52, 40, 24, 10);
      x.fillStyle = '#555'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 12, 86); x.lineTo(64 + s * 28, 118); x.lineTo(64 + s * 12, 104); x.fill(); }
    },
    pad(x, c) {
      VehicleArt.rrect(x, 6, 6, 116, 116, 10, '#6a6a6a', '#1a1a1a');
      x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.lineWidth = 8; x.strokeStyle = '#e8c83a'; x.stroke();
      x.fillStyle = '#3a3a3a'; x.fillRect(58, 20, 12, 88); x.fillRect(20, 58, 88, 12);
    },
    console(x, c) {
      VehicleArt.rrect(x, 10, 30, 108, 70, 8, '#5a5a62', '#1a1a1a');
      VehicleArt.rrect(x, 20, 38, 88, 34, 4, '#1d3a2a', '#111');
      x.fillStyle = '#5cff9a'; x.fillRect(26, 50, 30, 3); x.fillRect(26, 58, 50, 3);
      x.fillStyle = '#d33'; x.beginPath(); x.arc(92, 86, 7, 0, 7); x.fill();
      x.fillStyle = '#e8c83a'; for (let i = 0; i < 5; i++) x.fillRect(24 + i * 12, 82, 8, 8);
    },
  },
  rrect(x, l, t0, w, h, r, fill, stroke) {
    x.beginPath(); x.moveTo(l + r, t0); x.arcTo(l + w, t0, l + w, t0 + h, r); x.arcTo(l + w, t0 + h, l, t0 + h, r); x.arcTo(l, t0 + h, l, t0, r); x.arcTo(l, t0, l + w, t0, r); x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (stroke) { x.lineWidth = 4; x.strokeStyle = stroke; x.stroke(); }
  },
  wheels(x, list, w, h) { for (const [cx, cy] of list) VehicleArt.rrect(x, cx - w / 2, cy - h / 2, w, h, 3, '#222', '#000'); },
  shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f)))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); },
  // one canvas facing north, turned by deg
  canvas(kind, color, deg) {
    const n = VehicleArt.SIZE, c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d');
    x.translate(n / 2, n / 2); x.rotate(deg * Math.PI / 180); x.translate(-n / 2, -n / 2);
    VehicleArt.shapes[kind](x, color);
    return c;
  },
  b64(c) { return c.toDataURL('image/png').split(',')[1]; },
  // writes Textures/<path>_north/_east/_south.png (multi = true) or Textures/<path>.png
  async make(kind, path, color, multi) {
    const base = `${S.project}\\Textures\\${path.replace(/\//g, '\\')}`;
    if (!multi) { await api.writeBase64(base + '.png', VehicleArt.b64(VehicleArt.canvas(kind, color, 0))); return [base + '.png']; }
    const out = [];
    for (const [side, deg] of [['north', 0], ['east', 90], ['south', 180]]) { await api.writeBase64(`${base}_${side}.png`, VehicleArt.b64(VehicleArt.canvas(kind, color, deg))); out.push(`${base}_${side}.png`); }
    return out;
  },
};
