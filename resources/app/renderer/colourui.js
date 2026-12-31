// COLOURS IN THE GAME (runtime: brain/data/studioevents/Colours.cs). One card, "🎨 Colour", on nearly everything:
//  - things (items, weapons, clothes, buildings, plants): where the colour comes from (as drawn, one colour, each one different, its material), which
//    part of the picture takes it (TINT.parts: a grey copy of the picture and its mask), if the player may choose it (a button of the thing, or the
//    mod options), and the colours it takes WHEN something happens (damaged, with power, at night, cold, rotten, held in combat...).
//  - animals, races, genes, traits and hediffs: the colours of the skin (or the whole animal) and the hair, with their conditions; in a hediff a colour can
//    grow with it: a sickness that turns people blue little by little.
// The picture on the card is drawn as the game does it: the drawing multiplied by the colour, only where the mask says.
'use strict';

const TINT = {
  tx: (a) => Builder.tx(a),
  see: new Map(),                                  // defName -> which colour the picture shows (-1 = the usual one)
  CREATURES: ['animal', 'race', 'gene', 'trait', 'hediff'],
  EASY: ['#c8372d', '#d98a2b', '#e6cf4a', '#5f9e3a', '#2f8f8a', '#3f6fc4', '#7d4fb3', '#d982ab', '#f2f2ee', '#8d8d8d', '#3a3a40', '#7c5233'],
  // about a thing: n = [usual number, what it is]
  WHEN: {
    DamagedBelow: { t: ['it is damaged: less than', 'está dañado: menos de'], n: ['0.5', ['of its health (0-1)', 'de su salud (0-1)']] }, Powered: { t: ['it has power', 'tiene electricidad'] }, HasFuel: { t: ['it has fuel', 'tiene combustible'] },
    FuelBelow: { t: ['its fuel is below', 'le queda menos de'], n: ['0.25', ['of the tank (0-1)', 'del depósito (0-1)']] }, InUse: { t: ['somebody is using it', 'alguien lo está usando'] }, OnFire: { t: ['it is on fire', 'está ardiendo'] },
    Night: { t: ['it is night', 'es de noche'] }, InSunlight: { t: ['the sun shines on it', 'le da el sol'] }, InDarkness: { t: ['it is in the dark', 'está a oscuras'] }, Outdoors: { t: ['it is outdoors', 'está al aire libre'] },
    ColderThan: { t: ['it is colder than', 'hace más frío que'], n: ['0', ['°C', '°C']] }, HotterThan: { t: ['it is hotter than', 'hace más calor que'], n: ['30', ['°C', '°C']] }, Raining: { t: ['it rains or snows on it', 'le llueve o nieva encima'] },
    Season: { t: ['the season is', 'la estación es'], season: true }, Biome: { t: ['the biome is', 'el bioma es'], f: 'biome', def: 'BiomeDef' }, WorldEvent: { t: ['this world event is on', 'está pasando este evento del mundo'], f: 'condition', def: 'GameConditionDef' },
    QualityFrom: { t: ['its quality is at least', 'su calidad es al menos'], q: true }, Enemy: { t: ['it belongs to an enemy', 'es de un enemigo'] }, Held: { t: ['somebody holds it', 'alguien lo empuña'] }, Worn: { t: ['somebody wears it', 'alguien lo lleva puesto'] },
    StackFrom: { t: ['the pile has at least', 'el montón tiene al menos'], n: ['50', ['units', 'unidades']] }, RottenOver: { t: ['it is rotting: more than', 'se está pudriendo: más de'], n: ['0.5', ['of the way (0-1)', 'del camino (0-1)']] }, GrownOver: { t: ['it has grown more than', 'ha crecido más de'], n: ['0.95', ['(0-1)', '(0-1)']] },
    PersonNear: { t: ['a person is nearer than', 'hay una persona a menos de'], n: ['8', ['cells', 'casillas']] },
    NestAliveFrom: { t: ['its creatures alive are at least', 'sus criaturas vivas son al menos'], n: ['4', ['', '']], nest: true }, NestCountFrom: { t: ['nests like it on the map: at least', 'nidos como este en el mapa: al menos'], n: ['3', ['', '']], nest: true }, NestDaysFrom: { t: ['it has been alive for at least', 'lleva viva al menos'], n: ['5', ['days', 'días']], nest: true },
    NestNeedsCare: { t: ['it needs care', 'necesita cuidados'], nest: true }, NestHurtWithin: { t: ['it was hurt in the last', 'la han dañado en las últimas'], n: ['6', ['hours', 'horas']], nest: true },
    ClassOn: { t: ['there is class now', 'hay clase ahora'], school: true }, TastesOf: { t: ['it tastes', 'sabe'], taste: true }, StrainFrom: { t: ['its strain is at least', 'su casta es al menos'], n: ['3', ['(plants grown from seeds of the Studio get better: +1, +2…)', '(las plantas de semillas del Studio van mejorando: +1, +2…)']] }, AgedFrom: { t: ['what is inside has aged: at least', 'lo de dentro ha madurado: al menos'], n: ['1', ['(0-1; 1 = ready, 2 = the best it can be)', '(0-1; 1 = listo, 2 = en su mejor punto)']], aging: true },
    FilledFrom: { t: ['it is full: at least', 'está llena: al menos'], n: ['1', ['of its place (1 = full, 0 = anything in it)', 'de su sitio (1 = llena, 0 = algo dentro)']], store: true }, HoldsThing: { t: ['it holds', 'contiene'], f: 'thing', def: 'ThingDef', n: ['1', ['or more of', 'o más de']], store: true }, InStorage: { t: ['it is kept in a shelf or a chest', 'está guardado en una estantería o un cofre'] },
    ShowsDead: { t: ['whoever the statue shows is dead', 'ya murió quien muestra la estatua'], statue: true }, ShowsColonist: { t: ['whoever the statue shows lives in the colony', 'quien muestra la estatua vive en la colonia'], statue: true },
    Option: { t: ['this mod option is on', 'está activada esta opción del mod'], key: true },
  },
  QUALITY: [['Awful', 'Horrible'], ['Poor', 'Mala'], ['Normal', 'Normal'], ['Good', 'Buena'], ['Excellent', 'Excelente'], ['Masterwork', 'Obra maestra'], ['Legendary', 'Legendaria']],
  // which of them make sense for a kind of thing
  fits(k, kind) {
    if (TINT.WHEN[k].nest) return kind === 'building' && typeof NEST !== 'undefined' && !!NEST.get();
    if (TINT.WHEN[k].aging) return kind === 'building' && !!window.BUILD_SPECIALS?.aging?.has();
    if (TINT.WHEN[k].store) return kind === 'building' && !!window.BUILD_SPECIALS?.storage?.any();
    if (TINT.WHEN[k].statue) return kind === 'building' && !!window.BUILD_SPECIALS?.portrait?.has();
    if (TINT.WHEN[k].school) return kind === 'building' && !!window.BUILD_SPECIALS?.school?.has();
    if (k === 'TastesOf') return ['food', 'item', 'drug', 'medicine'].includes(kind) && !!KITCH.have();
    const b = kind === 'building', p = kind === 'plant', w = /Weapon$/.test(kind), a = kind === 'apparel', food = ['food', 'drug', 'medicine', 'item'].includes(kind);
    return { Powered: b, HasFuel: b || a, FuelBelow: b || a, InUse: b, QualityFrom: b || w || a || kind === 'item', Held: w, Worn: a, StackFrom: food, InStorage: food || w || a, RottenOver: food, GrownOver: p, StrainFrom: p || kind === 'item' && !!window.BUILD_SPECIALS?.seed?.has(), Enemy: b || w || a }[k] ?? true;
  },
  // ready-made rules: [id, icon, words, colour, strength, things, conditions about somebody, for]
  IDEAS: [
    ['hurt', '💥', ['dark when it is broken', 'oscuro cuando está roto'], '#4a4038', 0.7, [['DamagedBelow', '0.4']], [], (k) => !TINT.CREATURES.includes(k) && k !== 'plant'],
    ['off', '🔌', ['grey without power', 'gris sin electricidad'], '#6f7276', 0.8, [['Powered', '', true]], [], (k) => k === 'building'],
    ['use', '⚙️', ['lit up while it is used', 'encendido mientras se usa'], '#ffb347', 0.7, [['InUse']], [], (k) => k === 'building'],
    ['night', '🌙', ['blue at night', 'azul de noche'], '#5f7fd6', 0.6, [['Night']], [], () => true],
    ['cold', '❄️', ['pale blue in the cold', 'azul pálido con el frío'], '#a9d4f2', 0.7, [['ColderThan', '-5']], [], () => true],
    ['winter', '🌨️', ['white in winter', 'blanco en invierno'], '#f4f7fa', 0.9, [['Season', 'Winter']], [], () => true],
    ['rot', '🦠', ['green when it goes bad', 'verde cuando se estropea'], '#7f9a3e', 0.6, [['RottenOver', '0.5']], [], (k) => ['food', 'item', 'drug'].includes(k)],
    ['ripe', '🌾', ['golden when it is ripe', 'dorado cuando está maduro'], '#e8c04a', 0.7, [['GrownOver', '0.95']], [], (k) => k === 'plant'],
    ['fight', '⚔️', ['red while its owner fights', 'rojo mientras quien lo lleva lucha'], '#e0392b', 0.7, [], [['InCombat']], (k) => /Weapon$/.test(k) || k === 'apparel'],
    ['best', '👑', ['golden from masterwork', 'dorado desde obra maestra'], '#f0c23c', 0.8, [['QualityFrom', '5']], [], (k) => /Weapon$/.test(k) || k === 'apparel' || k === 'building'],
    ['little', '🩸', ['blue little by little, as it gets worse', 'azul poco a poco, según empeora'], '#3f7fd9', 0.75, [], [], (k) => k === 'hediff', { grow: 'true', severity: '0~1' }],
    ['always', '🎨', ['another colour, always', 'otro color, siempre'], '#6fae5a', 0.7, [], [], (k) => TINT.CREATURES.includes(k)],
    ['angry', '😡', ['red when fighting', 'rojo al luchar'], '#e0392b', 0.55, [], [['InCombat']], (k) => TINT.CREATURES.includes(k)],
    ['weak', '💔', ['pale when badly hurt', 'pálido cuando está malherido'], '#d9d6cf', 0.6, [], [['HealthBelow', '0.5']], (k) => TINT.CREATURES.includes(k)],
    ['old', '🧓', ['grey hair with age', 'pelo gris con la edad'], '#c9c9c9', 0.9, [], [['AgeAbove', '55']], (k) => ['race', 'gene', 'trait'].includes(k), { part: 'Hair' }],
  ],

  // ------------------------------------------------------------ colours as the game writes them
  hex(v) { const n = (String(v ?? '').match(/-?[\d.]+/g) || []).map(Number); if (n.length < 3) return null; const k = n.slice(0, 3).some(x => x > 1) ? 1 : 255; return SH.hex(n.slice(0, 3).map(x => Math.round(x * k))); },
  out: (hex) => `(${SH.rgb(hex).map(v => (v / 255).toFixed(3)).join(', ')})`,
  mix(a, b, k) { const x = SH.rgb(a), y = SH.rgb(b); return SH.hex(x.map((v, i) => Math.round(v + (y[i] - v) * k))); },
  num: (hex) => { const [r, g, b] = SH.rgb(hex); return Math.round(r) * 65536 + Math.round(g) * 256 + Math.round(b); },
  unnum: (n) => SH.hex([(n >> 16) & 255, (n >> 8) & 255, n & 255]),
  /** A picture as the game shows it: times the first colour where the mask is red, times the second where it is green (without a mask: all of it, the first). */
  paint(src, mask, one, two) {
    const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0); const im = x.getImageData(0, 0, w, h), d = im.data, a = SH.rgb(one || '#ffffff').map(v => v / 255), b = SH.rgb(two || '#ffffff').map(v => v / 255);
    let m = null; if (mask) { const q = document.createElement('canvas'); q.width = w; q.height = h; const y = q.getContext('2d', { willReadFrequently: true }); y.drawImage(mask, 0, 0, w, h); m = y.getImageData(0, 0, w, h).data; }
    for (let i = 0; i < d.length; i += 4) { const r = m ? m[i] / 255 : 1, g = m ? m[i + 1] / 255 : 0; for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 + (a[k] - 1) * r) * (1 + (b[k] - 1) * g); }
    x.putImageData(im, 0, 0); return c;
  },
  input(hex, key, fn) { const i = el('input'); i.type = 'color'; i.value = hex || '#ffffff'; i.dataset.key = key; i.onchange = () => fn(i.value); return i; },

  // ------------------------------------------------------------ the picture of the card that is open
  /** Where its picture is written: { tex, cls, shader, one, two, put(ops) }. An animal has it in its kind, once for each age. */
  async look(kind) {
    const v = Builder.view, d = Builder.desc, get = (p) => { const x = v.find(d.root, p); return x ? (x.present ? x.value : x.inherited) : null; };
    if (kind !== 'animal') return { tex: get('graphicData/texPath'), cls: get('graphicData/graphicClass') || 'Graphic_Single', shader: get('graphicData/shaderType'), one: TINT.hex(get('graphicData/color')), two: TINT.hex(get('graphicData/colorTwo')), worn: kind === 'apparel' ? get('apparel/wornGraphicPath') : null, put: (ops) => Builder.edit(ops) };
    const pk = (Builder.links?.kinds || [])[0]?.defName, o = pk ? await AR.other(pk) : null; if (!o) return null; const stages = AR.kids(AR.child(o.el, 'lifeStages')), g = AR.child(stages[stages.length - 1], 'bodyGraphicData'); if (!g) return null;
    return {
      tex: AR.val(g, 'texPath'), cls: 'Graphic_Multi', shader: AR.val(g, 'shaderType'), one: TINT.hex(AR.val(g, 'color')), two: TINT.hex(AR.val(g, 'colorTwo')),
      put: async (ops) => { await FormView.applyToFile(o.node.file, pk, stages.flatMap((s, i) => AR.child(s, 'bodyGraphicData') ? ops.filter(q => q.op !== 'remove' || AR.child(AR.child(s, 'bodyGraphicData'), q.path.split('/')[1])).map(q => ({ ...q, path: `lifeStages/li[${i}]/bodyGraphicData/` + q.path.replace(/^graphicData\//, '') })) : [])); return Builder.reload(); },
    };
  },
  /** The PNG files of the project behind a picture path (without its masks). */
  async files(tex) {
    if (!tex) return []; const root = S.project + '\\Textures\\', all = (await api.list(root.slice(0, -1), '.png').catch(() => [])) || [], t = tex.replace(/\\/g, '/').toLowerCase();
    return all.map(p => ({ file: p, rel: p.slice(root.length).replace(/\\/g, '/').replace(/\.png$/i, '') })).filter(q => { const r = q.rel.toLowerCase(); if (/_m$|_(north|south|east|west)m$/.test(r)) return false; return r === t || r.startsWith(t + '/') || r.startsWith(t + '_f') && /^\d+\//.test(r.slice(t.length + 2)) || r.startsWith(t + '_') && /_(north|south|east|west)$/.test(r); }).map((q, i) => [q, i, /^(\/|_f)\d*f?\d+/.test(q.rel.slice(t.length).toLowerCase())]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(q => q[0]);      // the other moments of a moving picture (spritefilm.js) after the usual one
  },
  maskOf: (rel) => rel + (/_(north|south|east|west)$/.test(rel) ? 'm' : '_m'),
  async read(file) { const im = new Image(); im.src = 'data:image/png;base64,' + await api.readBase64(file); await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); return c; },
  /** The picture to show and its mask. */
  async shown(L, kind) {
    if (!L?.tex) return null; const fs = await TINT.files(L.tex), one = fs.find(f => /_east$/.test(f.rel) && kind === 'animal') || fs.find(f => /_south$/.test(f.rel)) || fs[0];
    if (one) { const m = `${S.project}\\Textures\\${TINT.maskOf(one.rel).replace(/\//g, '\\')}.png`; return { src: await TINT.read(one.file), mask: (/CutoutComplex/.test(L.shader || '') || kind === 'plant') && await api.exists(m) ? await TINT.read(m) : null, own: true }; }
    const src = await LIFE.pic(L.tex + '_south') || await LIFE.pic(L.tex); return src ? { src, mask: null, own: false } : null;
  },

  // ------------------------------------------------------------ which part takes the colour
  /** The colours a picture is made of: [{ hex, share, a, b, lum }] by their tone, not by light and shadow. The black lines do not count. */
  tones(list) {
    const N = 24, bins = new Map(); let all = 0;
    for (const c of list) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const q = TINT.tone(d[i], d[i + 1], d[i + 2]); if (!q) continue; all++; const k = Math.round(q[0] * N) + ',' + Math.round(q[1] * N) + ',' + Math.round(q[2] * N); let z = bins.get(k); if (!z) bins.set(k, z = { n: 0, r: 0, g: 0, b: 0, a: 0, q: 0, v: 0 }); z.n++; z.r += d[i]; z.g += d[i + 1]; z.b += d[i + 2]; z.a += q[0]; z.q += q[1]; z.v += q[2]; } }
    const l = [...bins.values()].sort((x, y) => y.n - x.n), out = [];
    for (const z of l) { const a = z.a / z.n, b = z.q / z.n, v = z.v / z.n, near = out.map(o => ({ o, d: Math.hypot(o.a - a, o.b - b, o.v - v) })).sort((x, y) => x.d - y.d)[0]; if (near && (near.d < 0.17 || out.length >= 7 || z.n < all * 0.01)) { const o = near.o; o.n += z.n; o.r += z.r; o.g += z.g; o.bl += z.b; } else if (z.n >= all * 0.01 || !out.length) out.push({ a, b, v, n: z.n, r: z.r, g: z.g, bl: z.b }); }
    return out.map(o => ({ a: o.a, b: o.b, v: o.v, share: o.n / Math.max(1, all), hex: SH.hex([o.r / o.n, o.g / o.n, o.bl / o.n].map(Math.round)) })).filter(o => o.share >= 0.01).sort((x, y) => y.share - x.share);
  },
  // two numbers for the tone, and for greys a third one: how light (so white cloth and dark iron are not the same)
  tone(r, g, b) { const m = Math.max(r, g, b); return m < 46 ? null : [(r - g) / m, (g - b) / m, m / 510 * Math.max(0, 1 - (m - Math.min(r, g, b)) / m / 0.2)]; },
  nearest(tones, q) { let k = 0, m = 9; tones.forEach((o, i) => { const d = Math.hypot(o.a - q[0], o.b - q[1], o.v - q[2]); if (d < m) { m = d; k = i; } }); return k; },
  /** For each pixel: 0 (as it is), 1 or 2. */
  who(c, tones, slots) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, w = new Uint8Array(d.length / 4); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const q = TINT.tone(d[i], d[i + 1], d[i + 2]); if (q) w[i / 4] = slots[TINT.nearest(tones, q)]; } return w; },
  /** How light each part gets, and the colour that brings the picture back to what it was. */
  measure(list, whos) {
    const L = [null, [], []], sum = [null, [0, 0, 0, 0], [0, 0, 0, 0]];
    for (const [n, c] of list.entries()) { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) { const s = whos[n][i / 4]; if (!s || d[i + 3] < 128) continue; const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; L[s].push(l); sum[s][0] += d[i]; sum[s][1] += d[i + 1]; sum[s][2] += d[i + 2]; sum[s][3] += l; } }
    return [0, 1, 2].map(s => { if (!s || !L[s].length) return null; const v = L[s].sort((x, y) => x - y), top = Math.max(30, v[Math.floor(v.length * 0.95)]), k = top / Math.max(1, sum[s][3]); return { top, hex: SH.hex(sum[s].slice(0, 3).map(x => Math.min(255, Math.round(x * k)))) }; });
  },
  /** The grey picture and its mask. */
  split(c, who, M) {
    const w = c.width, h = c.height, mk = () => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; }, A = mk(), B = mk(), x = A.getContext('2d'), y = B.getContext('2d'), im = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), d = im.data, ms = y.createImageData(w, h), m = ms.data;
    for (let i = 0; i < d.length; i += 4) { m[i + 3] = 255; const s = d[i + 3] ? who[i / 4] : 0; if (!s || !M[s]) continue; m[i + s - 1] = 255; const l = Math.min(255, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 255 / M[s].top); d[i] = d[i + 1] = d[i + 2] = l; }
    x.putImageData(im, 0, 0); y.putImageData(ms, 0, 0); return [A, B];
  },
  /** Writes the grey pictures and the masks next to the first ones (which stay), and tells the card. */
  async apply(L, slots, tones, given) {
    const from = L.tex, to = from.replace(/_Tint$/, '') + '_Tint', fs = await TINT.files(from.replace(/_Tint$/, '')), worn = L.worn ? (await TINT.wornFiles(L.worn.replace(/_Tint$/, ''))) : [], cs = []; for (const f of fs) cs.push(await TINT.read(f.file));
    const whos = []; for (const [i, f] of fs.entries()) whos.push(given ? await given(f, cs[i]) : TINT.who(cs[i], tones, slots)); if (!whos.some(w => w.includes(1))) return null;
    const M = TINT.measure(cs, whos), whole = !given && slots.every(s => s === 1), base = from.replace(/_Tint$/, ''), ops = [];
    const save = async (rel, c, who) => { const [a, b] = TINT.split(c, who, M), at = (r) => `${S.project}\\Textures\\${r.replace(/\//g, '\\')}.png`, png = (q) => q.toDataURL('image/png').split(',')[1]; await api.writeBase64(at(rel), png(a)); if (!whole) await api.writeBase64(at(TINT.maskOf(rel)), png(b)); };
    for (let i = 0; i < fs.length; i++) await save(to + fs[i].rel.slice(base.length), cs[i], whos[i]);
    if (worn.length) { const wb = L.worn.replace(/_Tint$/, ''); for (const f of worn) { const c = await TINT.read(f.file); await save(wb + '_Tint' + f.rel.slice(wb.length), c, given ? await given(f, c) : TINT.who(c, tones, slots)); } ops.push({ op: 'set', path: 'apparel/wornGraphicPath', value: wb + '_Tint' }); ops.push(whole ? { op: 'remove', path: 'apparel/useWornGraphicMask' } : { op: 'set', path: 'apparel/useWornGraphicMask', value: 'true' }); }
    ops.push({ op: 'set', path: 'graphicData/texPath', value: to }, ...(Builder.kind === 'plant' ? await TINT.plantOps() : [{ op: 'set', path: 'graphicData/shaderType', value: whole ? 'Cutout' : 'CutoutComplex' }]), { op: 'set', path: 'graphicData/color', value: TINT.out(M[1]?.hex || '#ffffff') }, M[2] ? { op: 'set', path: 'graphicData/colorTwo', value: TINT.out(M[2].hex) } : { op: 'remove', path: 'graphicData/colorTwo' });
    ops.push(...TINT.over(base, to)); await api.write(TINT.memo(base), JSON.stringify({ tones, slots })); LIFE.pics.clear(); Overview.thumbs.clear(); await L.put(ops); if (Builder.kind === 'plant') await StudioEventsUI.build(); return { M, whole, files: fs.length + worn.length };
  },
  memo: (tex) => SPR.shapeFile(tex).replace(/\.json$/, '.tint.json'),
  // the half of a vehicle that is drawn over its driver goes with the rest
  over(from, to) { const x = PX.el() && PX.ext(PX.el(), 'ModExtension_StudioVehicle'); return x && AR.val(x.x, 'overTexPath') === from + '_Over' ? [{ op: 'set', path: x.P + 'overTexPath', value: to + '_Over' }] : []; },
  /** A new picture from the sprite maker: the same part takes the colour again (or the one chosen in the maker). */
  async after(T, made) {
    const hex = made?.opt.game ? made.res.colour?.c?.[made.opt.game] : null; if (T.kind === 'node' || T.kind === 'bodynode') return; const L = await TINT.look(T.kind).catch(() => null); if (!L?.tex) return; const base = L.tex.replace(/_Tint$/, ''); if (!hex && !((L.shader || T.kind === 'plant') && L.one && await api.exists(TINT.memo(base)))) return; const fs = await TINT.files(base); if (!fs.length) return;
    if (hex) {
      // the piece of each pixel: the same picture with that colour changed; where it is different, that is the part
      const far = SH.rgb(hex)[1] > 128 ? '#ff00ff' : '#00ff00', res = MAKER.copy(made.res); res.colour.c[made.opt.game] = far; const lists = [], listOf = (k) => lists[k] = lists[k] || (made.opt.film && FILM.can(made.kit) ? FILM.pics(made.kit, res, made.opt, k) : SPR.pics(made.kit, res, made.opt));
      const given = async (f, c) => { const w = made.w.files.find(q => q.path.toLowerCase() === f.rel.toLowerCase()), o = new Uint8Array(c.width * c.height); if (!w) return o; const p = listOf(w.k || 0)[w.i], z = SPR.paint(SPR.canvas(c.width), p.doc, p.view, { base: Math.min(256, p.doc.size || c.width) }), a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, b = z.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] && Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 36) o[i / 4] = 1; return o; };
      const r = await TINT.apply({ ...L, tex: base }, [], [], given); if (r) return r;
    }
    const cs = []; for (const f of fs) cs.push(await TINT.read(f.file)); const tones = TINT.tones(cs); let slots = tones.map(() => 0);
    if (hex) { const q = TINT.tone(...SH.rgb(hex)); if (q) slots[TINT.nearest(tones, q)] = 1; } else { let old = null; try { old = JSON.parse(await api.read(TINT.memo(base))); } catch (e) { } if (old) slots = tones.map(o => { const k = TINT.nearest(old.tones, [o.a, o.b, o.v]), z = old.tones[k]; return z && Math.hypot(z.a - o.a, z.b - o.b, z.v - o.v) < 0.2 ? old.slots[k] : 0; }); }
    if (!slots.includes(1)) return hex ? null : TINT.back({ ...L, tex: base }); return TINT.apply({ ...L, tex: base }, slots, tones);
  },
  async wornFiles(path) { const root = S.project + '\\Textures\\', all = (await api.list(root.slice(0, -1), '.png').catch(() => [])) || [], t = path.toLowerCase(); return all.map(p => ({ file: p, rel: p.slice(root.length).replace(/\\/g, '/').replace(/\.png$/i, '') })).filter(q => { const r = q.rel.toLowerCase(); return r.startsWith(t + '_') && /_(north|south|east|west)$/.test(r) && !r.startsWith(t + '_tint'); }); },
  async back(L) { const base = L.tex.replace(/_Tint$/, ''), ops = [{ op: 'set', path: 'graphicData/texPath', value: base }, { op: 'remove', path: 'graphicData/shaderType' }, { op: 'remove', path: 'graphicData/color' }, { op: 'remove', path: 'graphicData/colorTwo' }]; if (/_Tint$/.test(L.worn || '')) ops.push({ op: 'set', path: 'apparel/wornGraphicPath', value: L.worn.replace(/_Tint$/, '') }, { op: 'remove', path: 'apparel/useWornGraphicMask' }); ops.push(...TINT.over(base + '_Tint', base)); const v = Builder.view; LIFE.pics.clear(); Overview.thumbs.clear(); return L.put(Builder.kind === 'animal' ? ops : ops.filter(o => o.op !== 'remove' || v.find(Builder.desc.root, o.path)?.present)); },
  /** The window: the colours of the drawing, and who decides each one. */
  async parts(L) {
    const tx = PX.tx, fs = await TINT.files(L.tex.replace(/_Tint$/, '')); if (!fs.length) return Builder.modal(tx('Which part takes the colour', 'Qué parte recibe el color'), el('p', '', tx('This picture is not in your mod (it belongs to the game or to another mod). Give the thing a picture of your own first: [Make it with shapes] or a file.', 'Esta imagen no está en tu mod (es del juego o de otro mod). Primero dale a la cosa una imagen tuya: [Hacerlo con formas] o un archivo.')), [['OK', null, 'primary']]);
    const cs = []; for (const f of fs) cs.push(await TINT.read(f.file)); const tones = TINT.tones(cs), slots = tones.map((_, i) => i === 0 ? 1 : 0), body = el('div'), pics = el('div', 'tcpics'), rows = el('div', 'tcrows'), test = { 1: '#3f7fd9', 2: '#e0a92b' }, two = /Graphic_(Single|Multi)$/.test(L.cls);   // piles and plants (several pictures) only take one colour in the game
    const draw = () => { pics.innerHTML = ''; const whos = cs.map(c => TINT.who(c, tones, slots)), M = TINT.measure(cs, whos); cs.slice(0, 4).forEach((c, i) => { const [a, b] = TINT.split(c, whos[i], M), q = TINT.paint(a, b, test[1], test[2]); q.className = 'tcpic'; q.dataset.key = 'tcp#pic#' + i; pics.appendChild(q); }); };
    body.append(el('p', 'small', tx('These are the colours of your drawing. Choose which ones the game will decide: they become grey, and the game paints them. The rest stays as you drew it.', 'Estos son los colores de tu dibujo. Elige cuáles decidirá el juego: pasan a gris y el juego los pinta. El resto se queda como lo dibujaste.')), pics, rows);
    tones.forEach((o, i) => { const r = el('div', 'tcrow'), sw = el('span', 'sprsw'); sw.style.background = o.hex; r.append(sw, el('span', 'small', Math.round(o.share * 100) + ' %'), PX.sel([['0', tx('stays as it is', 'se queda como está')], ['1', tx('first colour', 'primer color')], ...(two ? [['2', tx('second colour', 'segundo color')]] : [])], String(slots[i]), 'tcp#t#' + i, (v) => { slots[i] = +v; draw(); })); rows.appendChild(r); });
    const all = el('button', 'mini', tx('Everything', 'Todo')); all.dataset.key = 'tcp#all'; all.onclick = () => { slots.fill(1); rows.querySelectorAll('select').forEach(s => { s.value = '1'; }); draw(); };
    const tr = el('div', 'tcrow'); tr.append(all, el('span', 'small', tx('try it with', 'pruébalo con')), ...[1, 2].map(k => { const i = el('input'); i.type = 'color'; i.value = test[k]; i.dataset.key = 'tcp#try#' + k; i.oninput = () => { test[k] = i.value; draw(); }; return i; })); rows.appendChild(tr); draw();
    const ok = await Builder.modal(tx('Which part takes the colour', 'Qué parte recibe el color'), body, [[tx('Use it', 'Usarlo'), () => true, 'primary'], [t('bld.cancel'), null]]); if (!ok || !slots.some(Boolean)) return null;
    if (!slots.includes(1) || !two) slots.forEach((s, i) => { if (s === 2) slots[i] = 1; }); return TINT.apply(L, slots, tones);
  },

  // ------------------------------------------------------------ the rules
  /** Reads the list of colours at `list` (an element). */
  rules: (list) => AR.kids(list).filter(x => x.tagName === 'li').map(li => ({ li, hex: TINT.hex(AR.val(li, 'color')) || '#ffffff', option: AR.val(li, 'option'), strength: parseFloat(AR.val(li, 'strength') ?? '1'), part: AR.val(li, 'part') || 'Skin', grow: AR.val(li, 'grow') === 'true' })),
  ideaOps(P, id) {
    const q = TINT.IDEAS.find(x => x[0] === id), [, , words, hex, strength, things, conds, , more] = q, L = P + 'colours/li[last]/', ops = [{ op: 'addItem', path: P + 'colours' }, { op: 'set', path: L + 'label', value: PX.tx(...words) }, { op: 'set', path: L + 'color', value: TINT.out(hex) }, { op: 'set', path: L + 'strength', value: String(strength) }];
    for (const k in more || {}) ops.push({ op: 'set', path: L + k, value: more[k] });
    for (const [kind, v, not] of things) { ops.push({ op: 'addItem', path: L + 'things' }, { op: 'set', path: L + 'things/li[last]/kind', value: kind }); if (not) ops.push({ op: 'set', path: L + 'things/li[last]/not', value: 'true' }); if (v) ops.push({ op: 'set', path: `${L}things/li[last]/${TINT.WHEN[kind].season ? 'season' : 'value'}`, value: v }); }
    for (const [kind, v] of conds) { ops.push({ op: 'addItem', path: L + 'conditions' }, { op: 'set', path: L + 'conditions/li[last]/kind', value: kind }); if (v) ops.push({ op: 'set', path: L + 'conditions/li[last]/value', value: v }); }
    return ops;
  },
  /** Conditions about the thing itself. */
  conds(card, list, base, key, kind, cls) {
    const tx = PX.tx, box = el('div', 'whbox'), T = (k) => TINT.tx(TINT.WHEN[k].t); card.appendChild(box);
    AR.kids(list).filter(x => x.tagName === 'li').forEach((li, i) => {
      const P = `${base}/li[${i}]/`, k = AR.val(li, 'kind') || 'Night', w = TINT.WHEN[k] || { t: [k, k] }, r = el('div', 'whrow'), not = WhenUI.not(AR.val(li, 'not') === 'true', `${key}#not#${i}`, (v) => PX.set(P + 'not', v)); r.append(not, el('span', 'small', TINT.tx(w.t)));
      if (w.n) r.append(PX.num(AR.val(li, 'value'), w.n[0], `${key}#value#${i}`, (v) => PX.set(P + 'value', v), '64px'), el('span', 'small dim', TINT.tx(w.n[1])));
      if (w.q) r.appendChild(PX.sel(TINT.QUALITY.map((q, n) => [String(n), TINT.tx(q)]), AR.val(li, 'value') || '4', `${key}#value#${i}`, (v) => PX.set(P + 'value', v)));
      if (w.season) r.appendChild(PX.sel(WhenUI.SEASONS.map(s => [s, t('wh.s.' + s)]), AR.val(li, 'season') || 'Winter', `${key}#season#${i}`, (v) => PX.set(P + 'season', v)));
      if (w.def) { const d = StudioEventsUI.defInput(w.def, AR.val(li, w.f) || '', (v) => PX.set(P + w.f, v)); d.dataset.key = `${key}#def#${i}`; r.appendChild(d); }
      if (w.taste) r.append(KITCH.tasteSel(AR.val(li, 'taste') || '', `${key}#taste#${i}`, (v) => PX.set(P + 'taste', v)));
      if (w.key) r.append(PX.txt(AR.val(li, 'key'), 'key', `${key}#key#${i}`, (v) => PX.set(P + 'key', v), '110px'), el('span', 'small dim', tx('its key; with a number: when it is that choice', 'su clave; con un número: cuando es esa opción')), PX.num(AR.val(li, 'value'), '', `${key}#value#${i}`, (v) => PX.set(P + 'value', v), '50px'));
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `${key}#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `${base}/li[${i}]` }]); r.appendChild(del); box.appendChild(r);
    });
    box.appendChild(PX.sel([['', '＋ ' + tx('a condition', 'una condición')], ...Object.keys(TINT.WHEN).filter(k => TINT.fits(k, kind)).map(k => [k, T(k)])], '', `${key}#add`, (k) => k && Builder.edit([cls ? { op: 'addItem', path: base, cls } : { op: 'addItem', path: base }, { op: 'set', path: base + '/li[last]/kind', value: k }]))); return box;
  },
  ruleList(card, kind, holder, P, draw) {
    const tx = PX.tx, list = AR.child(holder, 'colours'), rs = TINT.rules(list), pawn = TINT.CREATURES.includes(kind), me = Builder.node.defName;
    PX.sub(card, tx('It changes colour when…', 'Cambia de color cuando…')); if (rs.length > 1) PX.help(card, tx('The first one that is true wins: put the most important on top.', 'Gana la primera que se cumple: pon arriba la más importante.'));
    rs.forEach((r, i) => {
      const Q = `${P}colours/li[${i}]/`, b = el('div', 'tcrule'), h = el('div', 'tcrow'), K = `tc#${i}#`, btn = (key, text, tip, fn, cls) => { const x = el('button', 'mini' + (cls || ''), text); x.dataset.key = K + key; x.title = tip; x.onclick = fn; return x; };
      h.append(TINT.input(r.hex, K + 'color', (v) => PX.set(Q + 'color', TINT.out(v))), PX.txt(AR.val(r.li, 'label'), tx('a name for you', 'un nombre para ti'), K + 'label', (v) => PX.set(Q + 'label', v), '170px'), btn('see', '👁', tx('see it in the picture', 'verlo en la imagen'), () => { TINT.see.set(me, i); draw(); }), btn('up', '▲', tx('more important', 'más importante'), () => i && Builder.edit([{ op: 'move', path: `${P}colours/li[${i}]`, dir: -1 }])), btn('del', '×', '', () => { TINT.see.delete(me); return Builder.edit([{ op: 'remove', path: `${P}colours/li[${i}]` }]); }, ' fdel')); b.appendChild(h);
      b.appendChild(SPR.slider(tx('strength', 'fuerza'), 0.05, 1, r.strength, 0.05, (v) => { r.strength = v; TINT.see.set(me, i); draw(rs); }, (v) => { TINT.see.set(me, i); return PX.set(Q + 'strength', String(v)); }, K + 'strength'));
      if (pawn) { const w = el('div', 'tcrow'); w.append(el('span', 'small', tx('it colours', 'colorea')), PX.sel([['Skin', kind === 'animal' ? tx('the whole animal', 'todo el animal') : tx('the skin (or the whole animal)', 'la piel (o todo el animal)')], ...(kind === 'animal' ? [] : [['Hair', tx('the hair', 'el pelo')], ['Both', tx('both', 'las dos cosas')]])], r.part, K + 'part', (v) => PX.set(Q + 'part', v))); b.appendChild(w); }
      if (kind === 'hediff') {
        const w = el('div', 'tcrow'), sv = (AR.val(r.li, 'severity') || '').split('~'), put = (a, z) => PX.set(Q + 'severity', a === '' && z === '' ? '' : `${a || 0}~${z || 9999}`), lo = sv[0] && +sv[0] ? sv[0] : '', hi = sv[1] && +sv[1] < 999 ? sv[1] : '';
        const g = el('label', 'small'); g.append(PX.check(r.grow, K + 'grow', (v) => PX.set(Q + 'grow', v ? 'true' : '')), tx('little by little, as it gets worse', 'poco a poco, según empeora')); w.append(el('span', 'small', tx('severity from', 'gravedad de')), PX.num(lo, '0', K + 'from', (v) => put(v, hi), '54px'), el('span', 'small', tx('to', 'a')), PX.num(hi, tx('any', 'toda'), K + 'to', (v) => put(lo, v), '54px'), g); b.appendChild(w);
      }
      if (r.option) { const w = el('div', 'tcrow'); w.append(el('span', 'small', tx('the colour comes from the mod option ', 'el color sale de la opción del mod ') + r.option), btn('noopt', '×', tx('use the colour of here', 'usar el color de aquí'), () => PX.set(Q + 'option', ''), ' fdel')); b.appendChild(w); }
      // the conditions: about the thing or the place, and about somebody
      TINT.conds(b, AR.child(r.li, 'things'), Q + 'things', K + 'w', kind);
      if (pawn || /Weapon$/.test(kind) || kind === 'apparel') { b.appendChild(el('div', 'small dim', pawn ? tx('and about the person or animal:', 'y sobre la persona o el animal:') : tx('and about whoever has it:', 'y sobre quien lo tiene:'))); WhenUI.editor(b, AR.child(r.li, 'conditions'), Q + 'conditions', K + 'p'); }
      if (AR.kids(AR.child(r.li, 'things')).length + AR.kids(AR.child(r.li, 'conditions')).length > 1) { const l = el('label', 'small'); l.append(PX.check(AR.val(r.li, 'any') === 'true', K + 'any', (v) => PX.set(Q + 'any', v ? 'true' : '')), tx('one of them is enough', 'basta con una')); b.appendChild(l); }
      card.appendChild(b);
    });
    const add = el('div', 'tcideas'); for (const q of TINT.IDEAS.filter(x => x[7](kind))) { const x = el('button', 'mini', q[1] + ' ' + PX.tx(...q[2])); x.dataset.key = 'tc#idea#' + q[0]; x.onclick = () => TINT.addIdea(kind, q[0]); add.appendChild(x); } card.append(el('div', 'small', tx('Add one (then change anything of it):', 'Añade una (y después cambia lo que quieras):')), add);
  },
  async addIdea(kind, id) {
    const pawn = TINT.CREATURES.includes(kind), cls = pawn ? 'ModExtension_StudioColours' : 'CompProperties_StudioColour', at = pawn ? 'modExtensions' : 'comps', e = PX.el(), had = pawn ? PX.ext(e, cls) : PX.comp(e, cls), me = Builder.node.defName;
    const n = had ? AR.kids(AR.child(had.x, 'colours')).length : 0; TINT.see.set(me, n); if (had) return Builder.edit(TINT.ideaOps(had.P, id));
    const ns = await StudioEventsUI.namespace(); const r = await Builder.edit([{ op: 'addItem', path: at, cls: ns + '.' + cls }, ...TINT.ideaOps(at + '/li[last]/', id)]); await StudioEventsUI.build(); return r;
  },

  // ------------------------------------------------------------ the player decides
  async compOps() { const c = PX.comp(PX.el(), 'CompProperties_StudioColour'); if (c) return { ops: [], P: c.P }; const ns = await StudioEventsUI.namespace(); return { ops: [{ op: 'addItem', path: 'comps', cls: ns + '.CompProperties_StudioColour' }], P: 'comps/li[last]/', fresh: true }; },
  async choices(on) {
    const { ops, P, fresh } = await TINT.compOps(); if (!on) return Builder.edit([{ op: 'remove', path: P + 'choices' }]);
    const r = await Builder.edit([...ops, ...TINT.EASY.map(h => ({ op: 'addItem', path: P + 'choices', value: TINT.out(h) }))]); if (fresh) await StudioEventsUI.build(); return r;
  },
  /** A colour of its own in the options of the mod. */
  async option(on, hex) {
    const me = Builder.node.defName, label = Builder.desc?.label || me; if (!on) { const c = PX.comp(PX.el(), 'CompProperties_StudioColour'); return c && Builder.edit([{ op: 'remove', path: c.P + 'option' }]); }
    let page = (Overview.nodes || []).find(n => /StudioSettingsDef$/.test(n.kind || ''))?.defName; const fresh = !page; if (!page) page = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'modSettings'), Builder.tx(['settings', 'ajustes']), '');
    await Builder.select(page); const used = new Set(MORE.lis(PX.el(), 'settings').map(s => MORE.val(s, 'key'))), key = TUNE.key(me, 'colour', used);
    await Builder.edit([...(fresh ? [{ op: 'remove', path: 'settings/li[1]' }, { op: 'remove', path: 'settings/li[0]' }] : []), ...TUNE.setting({ key, label: PX.tx(`Colour of ${label}`, `Color de ${label}`), kind: 'Colour', defaultValue: TINT.num(hex || '#ffffff') }, [])]);
    await Builder.select(me); const { ops, P } = await TINT.compOps(); const r = await Builder.edit([...ops, { op: 'set', path: P + 'option', value: key }]); await StudioEventsUI.build(); return r;
  },
  compHas(re) { const c = Builder.view.find(Builder.desc.root, 'comps'); return [...(c?.children || []), ...(c?.fromParent || [])].some(x => re.test((x.cls || '') + ' ' + (x.value || '') + ' ' + (x.children || []).map(y => y.value || '').join(' '))); },
  // the game's own plants know no colours: they always need the part of the studio, which paints their picture (Colours.cs)
  async plantOps() { return Builder.kind === 'plant' && !PX.comp(PX.el(), 'CompProperties_StudioColour') ? (await TINT.compOps()).ops : []; },
  /** Where the usual colour comes from. */
  async from(mode, L) {
    const has = (p) => Builder.view.find(Builder.desc.root, p)?.present, out = []; if (has('colorGenerator') && mode !== 'each') out.push({ op: 'remove', path: 'colorGenerator' });
    if (mode === 'drawn') { if (has('graphicData/color')) out.push({ op: 'remove', path: 'graphicData/color' }); }
    if (mode === 'one') out.push({ op: 'set', path: 'graphicData/color', value: TINT.out(L.one || '#c8372d') });
    if (mode === 'each') { out.push({ op: 'add', path: 'colorGenerator' }, { op: 'attr', path: 'colorGenerator', name: 'Class', value: 'ColorGenerator_Options' }); for (const h of TINT.EASY.slice(0, 6)) out.push({ op: 'addItem', path: 'colorGenerator/options' }, { op: 'set', path: 'colorGenerator/options/li[last]/only', value: TINT.out(h) }); if (!TINT.compHas(/CompColorable/)) out.push({ op: 'addItem', path: 'comps' }, { op: 'set', path: 'comps/li[last]/compClass', value: 'CompColorable' }); }
    const more = mode === 'drawn' ? [] : await TINT.plantOps(), r = await Builder.edit([...out, ...more]); if (more.length) await StudioEventsUI.build(); return r;
  },

  // ------------------------------------------------------------ the cards
  stage(card, L, kind, holder, stuff) {
    const st = el('div', 'tcstage'), c = el('canvas', 'tccv'), chips = el('div', 'tcchips'), me = Builder.node.defName, tx = PX.tx, pawn = TINT.CREATURES.includes(kind) && kind !== 'animal'; c.width = pawn ? 330 : 200; c.height = 200; c.dataset.key = 'tc#pic'; c.style.background = SPR.ground; st.append(c, chips); card.appendChild(st);
    let pic = null; const usual = () => stuff ? TINT.stuff || '#ffffff' : L?.one || '#ffffff', rs0 = TINT.rules(AR.child(holder, 'colours'));
    const draw = async (rs = rs0) => {
      const k = TINT.see.get(me) ?? -1, r = rs[k], x = c.getContext('2d'); chips.innerHTML = ''; const chip = (i, hex, text) => { const b = el('button', 'mini' + (i === (r ? k : -1) ? ' active' : '')), s = el('span', 'sprsw'); s.style.background = hex; b.append(s, ' ' + text); b.dataset.key = 'tc#show#' + i; b.onclick = () => { TINT.see.set(me, i); draw(rs); }; chips.appendChild(b); };
      chip(-1, pawn ? BodyNodes.skin : usual(), tx('the usual one', 'el de siempre')); rs.forEach((q, i) => chip(i, q.hex, AR.val(q.li, 'label') || String(i + 1)));
      if (pawn) {
        // a colour that grows is shown at its start, half way and at the end; the others from three sides
        const skinAt = (q) => r && r.part !== 'Hair' ? TINT.mix(BodyNodes.skin, r.hex, r.strength * q) : BodyNodes.skin, hairAt = (q) => r && r.part !== 'Skin' ? TINT.mix(BodyNodes.hair, r.hex, r.strength * q) : BodyNodes.hair, unit = (h) => SH.rgb(h).map(v => v / 255), grows = r?.grow, t2 = el('canvas'); t2.width = c.width; t2.height = c.height; const y = t2.getContext('2d');
        for (const [i, rot] of ['south', 'east', 'north'].entries()) { const q = grows ? [0.15, 0.55, 1][i] : 1; await PawnDraw.drawPawn(y, 55 + i * 110, 122, 95, { rot: grows ? 'south' : rot, body: BodyNodes.body, sex: BodyNodes.sex, hair: BodyNodes.hairStyle, skin: unit(skinAt(q)), hairColor: unit(hairAt(q)), nodes: [] }); } x.clearRect(0, 0, c.width, c.height); x.drawImage(t2, 0, 0); c.dataset.seen = skinAt(1) + ' ' + hairAt(1); return;
      }
      if (pic === null) pic = await TINT.shown(L, kind) || false; x.clearRect(0, 0, c.width, c.height); if (!pic) return; const col = r ? TINT.mix(usual(), r.hex, r.strength) : usual(), im = TINT.paint(pic.src, pic.mask, col, L.two), z = Math.min(184 / im.width, 184 / im.height); x.imageSmoothingEnabled = true; x.drawImage(im, 100 - im.width * z / 2, 100 - im.height * z / 2, im.width * z, im.height * z); c.dataset.seen = col;
    };
    draw(); return draw;
  },
  async card(card, kind) {
    const tx = PX.tx, e = PX.el(), L = await TINT.look(kind), me = Builder.node.defName, comp = PX.comp(e, 'CompProperties_StudioColour'), v = Builder.view, d = Builder.desc, has = (p) => { const x = v.find(d.root, p); return x && (x.present || x.inheritedObj || (x.children || []).length || (x.fromParent || []).length); };
    if (!L?.tex) { PX.help(card, tx('Give it a picture first.', 'Primero dale una imagen.')); return; }
    const stuff = !!has('stuffCategories'), draw = TINT.stage(card, L, kind, comp?.x, stuff), each = v.find(d.root, 'colorGenerator')?.present, mode = each ? 'each' : L.one ? 'one' : 'drawn';
    if (stuff) {
      // made of a material: the game colours it by itself; here one only looks at it in each one
      const list = TINT.stuffs = TINT.stuffs || await api.brain('stuffColors').catch(() => []) || [], s = PX.sel([['', tx('no material', 'ningún material')], ...list.map(q => [q.color, q.label])], TINT.stuff || '', 'tc#stuff', (h) => { TINT.stuff = h; TINT.see.set(me, -1); draw(); });
      PX.row(card, tx('its colour', 'su color'), el('span', '', tx('the one of the material it is made of', 'el del material del que está hecho')), ' ' + tx('see it in', 'verlo en'), s);
    } else PX.row(card, tx('its colour', 'su color'), PX.sel([['drawn', tx('as it is drawn', 'como está dibujado')], ['one', tx('this one', 'este')], ['each', tx('each one different', 'cada uno distinto')]], mode, 'tc#from', (m) => TINT.from(m, L)), mode === 'one' ? TINT.input(L.one, 'tc#one', (h) => PX.set('graphicData/color', TINT.out(h))) : null);
    if (each) { const box = el('div', 'tcrow'); AR.kids(AR.child(AR.child(e, 'colorGenerator'), 'options')).forEach((li, i) => { const x = el('button', 'mini fdel', '×'); x.dataset.key = `tc#each#${i}#del`; x.onclick = () => Builder.edit([{ op: 'remove', path: `colorGenerator/options/li[${i}]` }]); box.append(TINT.input(TINT.hex(AR.val(li, 'only')), `tc#each#${i}`, (h) => PX.set(`colorGenerator/options/li[${i}]/only`, TINT.out(h))), x); }); const a = el('button', 'mini', '＋'); a.dataset.key = 'tc#each#add'; a.onclick = () => Builder.edit([{ op: 'addItem', path: 'colorGenerator/options' }, { op: 'set', path: 'colorGenerator/options/li[last]/only', value: TINT.out('#808080') }]); box.appendChild(a); card.appendChild(box); }
    TINT.partRow(card, L);
    // the player
    const ch = comp ? AR.kids(AR.child(comp.x, 'choices')) : [], op = comp ? AR.val(comp.x, 'option') : null, line = (key, on, text, fn) => { const l = el('label', 'small tcline'); l.append(PX.check(on, key, fn), ' ' + text); card.appendChild(l); };
    PX.sub(card, tx('The player can choose it', 'El jugador puede elegirlo')); line('tc#choices', ch.length > 0, tx('with a button of each one, in the game', 'con un botón de cada uno, en el juego'), (on) => TINT.choices(on));
    if (ch.length) { const box = el('div', 'tcrow'); ch.forEach((li, i) => { const x = el('button', 'mini fdel', '×'); x.dataset.key = `tc#ch#${i}#del`; x.onclick = () => Builder.edit([{ op: 'remove', path: `${comp.P}choices/li[${i}]` }]); box.append(TINT.input(TINT.hex(li.textContent), `tc#ch#${i}`, (h) => PX.set(`${comp.P}choices/li[${i}]`, TINT.out(h))), x); }); const a = el('button', 'mini', '＋'); a.dataset.key = 'tc#ch#add'; a.onclick = () => Builder.edit([{ op: 'addItem', path: comp.P + 'choices', value: TINT.out('#808080') }]); box.appendChild(a); card.appendChild(box); }
    line('tc#option', !!op, tx('for all of them at once, in the options of the mod', 'para todos a la vez, en las opciones del mod') + (op ? ` (${op})` : ''), (on) => TINT.option(on, L.one));
    if (kind === 'building') line('tc#paint', /true/i.test(v.find(d.root, 'building/paintable')?.value || v.find(d.root, 'building/paintable')?.inherited || ''), tx('with the paint of the game (needs dye). Painted ones keep their paint and do not change colour', 'con la pintura del juego (necesita tinte). Los pintados conservan la pintura y no cambian de color'), (on) => PX.set('building/paintable', on ? 'true' : ''));
    TINT.ruleList(card, kind, comp?.x, comp?.P, draw);
  },
  partRow(card, L) {
    const tx = PX.tx, b = el('button', 'mini', '✂️ ' + tx('Choose the part that takes the colour…', 'Elegir la parte que recibe el color…')); b.dataset.key = 'tc#parts'; b.onclick = () => TINT.parts(L); const split = /_Tint$/.test(L.tex), back = split ? el('button', 'mini', '↩ ' + tx('the first picture', 'la primera imagen')) : null; if (back) { back.dataset.key = 'tc#back'; back.onclick = () => TINT.back(L); }
    PX.row(card, tx('where', 'dónde'), el('span', 'small', /CutoutComplex/.test(L.shader || '') || split && Builder.kind === 'plant' ? tx('only in a part of the drawing', 'solo en una parte del dibujo') : tx('all over the drawing', 'en todo el dibujo')), b, back);
    if (L.two) PX.row(card, tx('second colour', 'segundo color'), TINT.input(L.two, 'tc#two', (h) => L.put([{ op: 'set', path: 'graphicData/colorTwo', value: TINT.out(h) }])));
  },
  async pawnCard(card, kind) {
    const tx = PX.tx, e = PX.el(), x = PX.ext(e, 'ModExtension_StudioColours'), L = kind === 'animal' ? await TINT.look(kind) : null, draw = TINT.stage(card, L, kind, x?.x);
    if (L) { PX.row(card, tx('its colour', 'su color'), TINT.input(L.one || '#ffffff', 'tc#one', (h) => L.put([{ op: 'set', path: 'graphicData/color', value: TINT.out(h) }])), tx('white = as it is drawn', 'blanco = como está dibujado')); TINT.partRow(card, L); }
    // the tint every hediff of the game can have, when this one has it
    const tint = kind === 'hediff' && TINT.hex(PX.val(e, 'skinColorTint')); if (tint) PX.row(card, tx('tint of the skin (the game\'s own)', 'tinte de la piel (el del juego)'), TINT.input(tint, 'tc#tint', (h) => PX.set('skinColorTint', TINT.out(h))), PX.num(PX.val(e, 'skinColorTintStrength'), '0.5', 'tc#tintk', (v) => PX.set('skinColorTintStrength', v), '56px'));
    TINT.ruleList(card, kind, x?.x, x?.P, draw); PX.help(card, kind === 'animal' ? tx('Pictures in greys take the colour best.', 'Las imágenes en grises son las que mejor reciben el color.') : tx('Clothes keep their colour: each piece has its own 🎨 card.', 'La ropa conserva su color: cada prenda tiene su propia tarjeta 🎨.'));
  },
  has(kind) { const e = PX.el(); return TINT.CREATURES.includes(kind) ? !!PX.ext(e, 'ModExtension_StudioColours') || TINT.open === Builder.node?.defName : !!PX.comp(e, 'CompProperties_StudioColour') || !!Builder.view?.find(Builder.desc.root, 'colorGenerator')?.present || !!Builder.view?.find(Builder.desc.root, 'graphicData/color')?.present || TINT.open === Builder.node?.defName; },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
Object.assign(window.BUILD_SPECIALS, {
  colourCard: { has: () => TINT.has(Builder.kind), add: () => { TINT.open = Builder.node.defName; SIMPLE.expand('card:colour'); return Builder.render(); }, render: (card) => (TINT.CREATURES.includes(Builder.kind) ? TINT.pawnCard(card, Builder.kind) : TINT.card(card, Builder.kind)) },
});
window.BUILD_CAPS.push(
  { id: 'colour', g: 'colour', special: 'colourCard', t: ['🎨 Colour: which one, where, and when it changes', '🎨 Color: cuál, dónde y cuándo cambia'], kinds: ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant'] },
  { id: 'colourPawn', g: 'colour', special: 'colourCard', t: ['🎨 Colour of the skin or the hair, and when it changes', '🎨 Color de la piel o del pelo, y cuándo cambia'], kinds: ['animal', 'race', 'gene', 'trait', 'hediff'] },
);
window.BUILD_GROUPS.splice(1, 0, { id: 'colour', t: ['Colour', 'Color'] });
for (const k of ['meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'item', 'food', 'drug', 'medicine', 'plant', 'animal', 'race', 'gene', 'hediff']) SIMPLE.MAP[k]?.adds?.push(TINT.CREATURES.includes(k) ? 'colourPawn' : 'colour');

window.BUILD_TEMPLATES.push(
  { id: 'colourSickness', cat: 'health', icon: '🎨', t: ['Sickness that changes the colour (blue skin, green, grey hair…)', 'Enfermedad que cambia el color (piel azul, verde, pelo gris…)'],
    d: ['Whoever has it changes colour little by little as it gets worse, and gets the usual one back when cured. Works on people and animals.', 'Quien la tiene cambia de color poco a poco según empeora, y recupera el suyo al curarse. Funciona con personas y animales.'],
    label: ['blue fever', 'fiebre azul'], file: 'Health', xml: [`  <HediffDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.45, 0.65, 1)</defaultLabelColor>
    <initialSeverity>0.1</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <tendable>true</tendable>
    <makesSickThought>true</makesSickThought>
    <stages>
      <li>
        <label>first signs</label>
      </li>
      <li>
        <label>spreading</label>
        <minSeverity>0.4</minSeverity>
        <capMods>
          <li>
            <capacity>Moving</capacity>
            <offset>-0.1</offset>
          </li>
        </capMods>
      </li>
      <li>
        <label>deep blue</label>
        <minSeverity>0.8</minSeverity>
        <painOffset>0.1</painOffset>
        <capMods>
          <li>
            <capacity>Moving</capacity>
            <offset>-0.25</offset>
          </li>
        </capMods>
      </li>
    </stages>
    <comps>
      <li Class="HediffCompProperties_SeverityPerDay">
        <severityPerDay>0.25</severityPerDay>
      </li>
      <li Class="HediffCompProperties_TendDuration">
        <baseTendDurationHours>24</baseTendDurationHours>
        <severityPerDayTended>-0.35</severityPerDayTended>
      </li>
    </comps>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioColours">
        <colours>
          <li>
            <label>{L}</label>
            <color>(0.247, 0.498, 0.851)</color>
            <strength>0.8</strength>
            <severity>0~1</severity>
            <grow>true</grow>
          </li>
        </colours>
      </li>
    </modExtensions>
  </HediffDef>`] },
);
