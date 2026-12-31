// THE ARMOUR AND CLOTHES SET (plan 4, K9): head, body, legs, cloak. One look for all, each piece with its numbers, and one bonus for
// wearing the whole of it (SetBonus.cs). Like the weapon set, numbers and pictures are worked out from few choices.
//   res = { job, look, name, head, body, legs, cloak, bonus, price }    a piece = { form, seed, own: { sharp, cold... } }
'use strict';

const SET = {
  by: (l, id) => l.find(x => x.id === id),
  // ------------------------------------------------------------------------------------------------ what it is made for
  // arm = how much armour (1 = like the best of its time); cold / hot = how well it keeps them out; gives = the bonuses that suit it
  JOBS: [
    { id: 'guard', t: ['for those who stand in front', 'para quien va delante'], n: ['guard', 'guardia'], w: 2, arm: 1, cold: 0.3, hot: 0.2, tags: ['strong', 'fierce', 'machine', 'stone'], gives: ['tough', 'melee', 'painless', 'carry'], head: ['helmet', 'full'], body: ['armour', 'chitin'], cloak: ['coat', 'poncho'] },
    { id: 'hunter', t: ['for hunting', 'para cazar'], n: ['hunter', 'caza'], w: 1.4, arm: 0.5, cold: 0.5, hot: 0.4, tags: ['beast', 'bird', 'wood', 'plant'], gives: ['aim', 'aimtime', 'tame', 'speed'], head: ['hood', 'brim', 'cap'], body: ['vest', 'coat', 'shirt'], cloak: ['poncho', 'coat'] },
    { id: 'scout', t: ['for going far and fast', 'para ir lejos y rápido'], n: ['scout', 'exploración'], w: 1.4, arm: 0.35, cold: 0.5, hot: 0.5, tags: ['fast', 'dark', 'small'], gives: ['speed', 'dodge', 'rest'], head: ['hood', 'cap', 'mask'], body: ['shirt', 'vest'], cloak: ['poncho', 'coat'] },
    { id: 'winter', t: ['for the snow', 'para la nieve'], n: ['winter', 'invierno'], w: 1.2, arm: 0.3, cold: 1.1, hot: 0, tags: ['cold', 'water'], gives: ['cold', 'rest', 'heal'], head: ['wool', 'hood'], body: ['coat', 'robe'], cloak: ['coat', 'poncho'] },
    { id: 'desert', t: ['for the sun', 'para el sol'], n: ['desert', 'desierto'], w: 1.1, arm: 0.3, cold: 0.1, hot: 1.1, tags: ['sun', 'fire', 'reptile'], gives: ['hot', 'speed', 'rest'], head: ['brim', 'hood'], body: ['robe', 'shirt'], cloak: ['poncho', 'coat'] },
    { id: 'work', t: ['for building and digging', 'para construir y cavar'], n: ['work', 'trabajo'], w: 1.2, arm: 0.4, cold: 0.3, hot: 0.3, tags: ['stone', 'machine', 'poor', 'rusty'], gives: ['work', 'mine', 'carry'], head: ['helmet', 'cap'], body: ['vest', 'shirt'], cloak: ['poncho', 'coat'] },
    { id: 'field', t: ['for the fields', 'para el campo'], n: ['field', 'campo'], w: 1, arm: 0.15, cold: 0.3, hot: 0.6, tags: ['plant', 'food', 'calm', 'life'], gives: ['plants', 'tame', 'work'], head: ['brim', 'cap', 'shroom'], body: ['shirt', 'dress', 'poncho'], cloak: ['poncho'] },
    { id: 'healer', t: ['for healing others', 'para curar a otros'], n: ['healer', 'curación'], w: 1, arm: 0.2, cold: 0.4, hot: 0.3, tags: ['heal', 'holy', 'blood', 'calm'], gives: ['tend', 'immune', 'heal'], head: ['mask', 'cap', 'hood'], body: ['robe', 'coat', 'dress'], cloak: ['coat', 'poncho'] },
    { id: 'mind', t: ['for the mind', 'para la mente'], n: ['seer', 'vidente'], w: 1, arm: 0.2, cold: 0.4, hot: 0.4, tags: ['mind', 'holy', 'dark', 'smart', 'space'], gives: ['psy', 'learn', 'calm'], head: ['cone', 'hood', 'crown'], body: ['robe'], cloak: ['coat', 'poncho'] },
    { id: 'court', t: ['to be looked at', 'para que te miren'], n: ['court', 'gala'], w: 0.9, arm: 0.1, cold: 0.3, hot: 0.2, tags: ['royal', 'social', 'love'], gives: ['charm', 'beauty', 'trade'], head: ['crown', 'brim'], body: ['dress', 'coat', 'robe'], cloak: ['coat'] },
    { id: 'waste', t: ['for bad air', 'para el aire malo'], n: ['wasteland', 'páramo'], w: 0.9, arm: 0.5, cold: 0.4, hot: 0.4, tags: ['poison', 'fungus', 'rusty', 'insect'], gives: ['tox', 'immune', 'heal'], head: ['full', 'mask'], body: ['coat', 'chitin', 'vest'], cloak: ['poncho', 'coat'] },
  ],
  // bonuses the race maker does not have
  MORE: [
    { id: 'tend', stat: 'MedicalTendQuality', how: 'off', v: [0.08, 0.15, 0.25], met: [1, 2, 3], tags: ['heal', 'calm'], say: ['tend wounds better', 'curan mejor las heridas'] }, { id: 'beauty', stat: 'PawnBeauty', how: 'off', v: [0.5, 1, 2], met: [1, 2, 3], tags: ['royal', 'love', 'social'], say: ['are nicer to look at', 'son más agradables de ver'], one: ['is nicer to look at', 'es más agradable de ver'] },
    { id: 'trade', stat: 'TradePriceImprovement', how: 'off', v: [0.05, 0.1, 0.18], met: [1, 2, 3], tags: ['social', 'royal'], say: ['get better prices', 'consiguen mejores precios'] }, { id: 'calm', stat: 'MentalBreakThreshold', how: 'off', v: [-0.03, -0.06, -0.1], met: [1, 2, 3], tags: ['calm', 'holy', 'mind'], say: ['keep their nerve', 'mantienen la calma'], one: ['keeps calm', 'mantiene la calma'] },
    { id: 'painless', stat: 'PainShockThreshold', how: 'off', v: [0.08, 0.15, 0.25], met: [1, 2, 3], tags: ['strong', 'fierce'], say: ['stand more pain', 'aguantan más dolor'] },
  ],
  PRICE: [
    { id: 'none', t: ['nothing bad', 'nada malo'], met: 0 }, { id: 'slow', t: ['walks slower', 'camina más lento'], stat: 'MoveSpeed', how: 'off', v: -0.35, met: 2 }, { id: 'tired', t: ['gets tired sooner', 'se cansa antes'], stat: 'RestFallRateFactor', how: 'fac', v: 1.25, met: 1 }, { id: 'hungry', t: ['gets hungrier', 'pasa más hambre'], stage: { hungerRateFactor: 1.4 }, met: 1 },
    { id: 'rude', t: ['makes people uneasy', 'incomoda a la gente'], stat: 'SocialImpact', how: 'fac', v: 0.75, met: 1 }, { id: 'nervous', t: ['loses control sooner', 'pierde los nervios antes'], stat: 'MentalBreakThreshold', how: 'off', v: 0.05, met: 2 }, { id: 'pain', t: ['feels pain more', 'siente más el dolor'], stage: { painFactor: 1.35 }, met: 2 },
  ],
  effects: () => [...RACEDATA.EFFECTS, ...SET.MORE], one: (e) => e.one || TRB.one(e),
  TECH: [
    { id: 'T', t: ['cloth and bone (tribal)', 'tela y hueso (tribal)'], w: 1, level: 'Neolithic', tags: ['beast', 'poor', 'wood', 'plant', 'bone'], arm: [0.38, 0.2, 0.14], work: 3000, craft: 2 }, { id: 'M', t: ['steel plates (medieval)', 'placas de acero (medieval)'], w: 1, level: 'Medieval', tags: ['royal', 'holy', 'stone'], arm: [0.68, 0.28, 0.22], work: 9000, craft: 4 },
    { id: 'I', t: ['armour that stops bullets (industrial)', 'blindaje que para balas (industrial)'], w: 1.3, level: 'Industrial', tags: ['machine', 'rusty', 'fierce'], arm: [1, 0.36, 0.3], work: 12000, craft: 5 }, { id: 'S', t: ['powered (space)', 'con motor (espacial)'], w: 0.7, level: 'Spacer', tags: ['space', 'smart', 'machine'], arm: [1.12, 0.46, 0.55], work: 40000, craft: 8 },
  ],
  // what each place covers: part of the armour, cold, heat, mass and price of the set
  PARTS: {
    head: { t: ['Head', 'Cabeza'], kit: 'hat', arm: 0.75, cold: 5, hot: 3, share: 0.22, layers: ['Overhead'], groups: ['UpperHead'] }, body: { t: ['Body', 'Cuerpo'], kit: 'clothes', arm: 1, cold: 10, hot: 4, share: 0.42, layers: ['Middle'], groups: ['Torso', 'Neck', 'Shoulders', 'Arms'] },
    legs: { t: ['Legs', 'Piernas'], kit: 'clothes', arm: 0.45, cold: 5, hot: 2, share: 0.16, layers: ['OnSkin'], groups: ['Legs'] }, cloak: { t: ['Cloak', 'Capa'], kit: 'clothes', arm: 0.3, cold: 12, hot: 6, share: 0.2, layers: ['Shell'], groups: ['Torso', 'Neck', 'Shoulders', 'Arms', 'Legs'] },
  },
  NOUN: { brim: ['hat', 'sombrero'], helmet: ['helmet', 'casco'], full: ['closed helmet', 'yelmo'], cap: ['cap', 'gorra'], wool: ['woolly hat', 'gorro'], hood: ['hood', 'capucha'], crown: ['crown', 'corona'], cone: ['pointed hat', 'gorro de punta'], mask: ['mask', 'máscara'], shroom: ['mushroom hat', 'sombrero de seta'], armour: ['armour', 'armadura'], vest: ['vest', 'chaleco'], shirt: ['shirt', 'camisa'], robe: ['robe', 'túnica'], dress: ['dress', 'vestido'], chitin: ['shell armour', 'coraza'], coat: ['coat', 'abrigo'], poncho: ['poncho', 'poncho'], pants: ['trousers', 'pantalones'] },
  noun: (k, form) => k === 'cloak' ? (form === 'coat' ? ['cloak', 'capa'] : ['mantle', 'manto']) : SET.NOUN[form] || [form, form],
  parts: (st) => ({ 4: ['head', 'body', 'legs', 'cloak'], 3: ['head', 'body', 'legs'], 2: ['head', 'body'] })[st.opt.pieces] || ['head', 'body', 'legs'],
  tech: (res) => SET.by(SET.TECH, res.job.tech) || SET.TECH[2], job: (res) => SET.by(SET.JOBS, res.job.id) || SET.JOBS[0],

  // ------------------------------------------------------------------------------------------------ numbers
  num(res, k) {
    const J = SET.job(res), T = SET.tech(res), P = SET.PARTS[k], o = res[k]?.own || {}, a = J.arm * P.arm, r = (x, n = 100) => Math.round(x * n) / n, heavy = J.arm >= 0.6 && k !== 'cloak', cost = {}, tl = 'TMIS'.indexOf(T.id);
    const v = { sharp: r(T.arm[0] * a + 0.02), blunt: r(T.arm[1] * a + 0.02), heat: r(T.arm[2] * a + 0.03), cold: Math.round(P.cold * (0.35 + 1.4 * J.cold) * (1 + tl * 0.12)), hot: Math.round(P.hot * (0.3 + 1.4 * J.hot) * (1 + tl * 0.12)) };
    v.mass = r((heavy ? [2, 9, 5, 7][tl] : 1.6) * P.share * 2.2 * (0.5 + J.arm * 0.6), 10); v.hp = Math.round((90 + 130 * a + tl * 25) / 10) * 10; v.work = Math.round(T.work * P.share * 2 * (0.45 + 0.75 * J.arm) / 100) * 100; v.move = heavy ? -r([0.04, 0.3, 0.15, 0.2][tl] * P.share * 2) : 0;
    const cloth = Math.round(130 * P.share * (heavy ? 0.45 : 1) / 5) * 5; cost.Cloth = cloth; const plate = 170 * P.share * (0.15 + J.arm);
    if (T.id === 'T') { if (J.arm > 0.4) cost.WoodLog = Math.round(plate * 0.6 / 5) * 5; } else if (T.id !== 'S') cost.Steel = Math.max(5, Math.round(plate * (heavy ? 1 : 0.3) / 5) * 5); if (T.id === 'I') { const c = Math.round(3 * P.share * 2 * J.arm); if (c) cost.ComponentIndustrial = c; }
    if (T.id === 'S') { cost.Plasteel = Math.round(Math.max(10, plate * (heavy ? 1 : 0.35)) / 5) * 5; cost.ComponentSpacer = Math.max(k === 'body' ? 1 : 0, Math.round(5 * P.share * J.arm)); if (!cost.ComponentSpacer) delete cost.ComponentSpacer; if (heavy) { delete cost.Cloth; cost.Uranium = Math.round(40 * P.share); } }
    return Object.assign(v, { cost, heavy }, o);
  },
  VALUE: { Cloth: 1.5, Steel: 1.9, WoodLog: 1.2, ComponentIndustrial: 32, ComponentSpacer: 200, Plasteel: 9, Uranium: 6 },
  silver: (n) => Math.round(Object.entries(n.cost).reduce((s, [k, v]) => s + (SET.VALUE[k] || 2) * v, 0) + n.work * 0.0036),
  names: (res) => { const J = SET.job(res), w = res.name; return { set: [`${w.en} ${J.n[0]} set`, `conjunto de ${J.n[1]} ${w.es}`], piece: (k) => { const n = SET.noun(k, res[k].form); return res[k].name || [`${w.en} ${J.n[0]} ${n[0]}`, `${n[1]} de ${J.n[1]} ${w.es}`]; } }; },
  points(res, st) { const b = (res.bonus?.list || []).reduce((s, x) => s + (SET.by(SET.effects(), x.id)?.met[x.L] || 0), 0) + (res.bonus?.power ? 2 : 0) + (st.opt.half ? 0.5 : 0), J = SET.job(res), p = SET.by(SET.PRICE, res.price?.id)?.met || 0, all = SET.parts(st).length; return { good: b + J.arm * 2, bad: p + all * 0.75 + (J.arm >= 0.6 ? 1.2 : 0) }; },

  // ------------------------------------------------------------------------------------------------ pictures
  cache: new Map(),
  sprite(res, k) {
    const f = res.look, x = res[k], key = JSON.stringify([f, k, x.form, x.seed]); if (SET.cache.has(key)) return SET.cache.get(key);
    const kit = KIT.get(SET.PARTS[k].kit), rec = MAKER.recipes.find(r => r.id === 'spr_' + kit.id), st = Object.assign(MAKER.blank(rec), { seed: x.seed, theme: f.theme, strange: Math.min(f.strange, 0.5) }); MAKER.roll(rec, st);
    const v = st.res, rnd = NameGen.rng((x.seed ^ 0x3c1f) >>> 0), set = (pl, id) => { const q = kit.places.find(p => p.id === pl)?.kinds.find(y => y.id === id); if (q) v[pl] = { k: id, p: KIT.params(q, { rnd, strange: 0.2 }) }; };
    set('form', x.form); if (k === 'legs') { for (const pl of ['front', 'shoulders', 'neck', 'extra', 'hem']) if (v[pl] && kit.places.find(p => p.id === pl).kinds.some(q => q.id === 'none')) set(pl, 'none'); } if (k === 'cloak') { set('shoulders', x.form === 'coat' ? 'cape' : 'none'); set('front', 'none'); if (v.form.p.open !== undefined) v.form.p.open = 0.085; }
    // what all the pieces share: a neck, a belt, pads...
    if (kit.id === 'clothes' && f.motif && k !== 'legs' && kit.places.some(p => p.id === f.motif.pl)) v[f.motif.pl] = MAKER.copy(f.motif.v); if (kit.id === 'hat' && f.crest) v[f.crest.pl] = MAKER.copy(f.crest.v);
    v.colour = MAKER.copy(f.colour); if (k === 'legs' || k === 'cloak') { const c = v.colour.c; if (k === 'legs') [c.main, c.dark] = [c.dark, c.main]; }
    delete v._docs; SET.cache.set(key, v); if (SET.cache.size > 500) SET.cache.delete(SET.cache.keys().next().value); return v;
  },
  /** The whole set on one person (front, side or back). */
  person(c, res, st, view) {
    const x = c.getContext('2d'), s = Math.round(c.height / 1.2), y0 = c.height - s * 1.09, ox = (c.width - s) / 2, up = y0 - s * 0.2267 + s * 0.09, parts = SET.parts(st), wait = [], tmp = [];
    const layer = (k) => { const v = SET.sprite(res, k), p = SPR.pics(KIT.get(SET.PARTS[k].kit), v, {}).find(q => q.view === view && (q.id === 'Male' || k === 'head' && !q.id)); if (!p) return; const t = SPR.canvas(s); SPR.paint(t, p.doc, p.view, {}); return t; };
    const put = (im, y) => { if (im instanceof Promise) wait.push(im); else if (im) x.drawImage(im, ox, y, s, s); }, d = { front: 'south', back: 'north', side: 'east' }[view], H = 'Things/Pawn/Humanlike/', bodyY = y0 + s * 0.09; x.clearRect(0, 0, c.width, c.height);
    put(SPR.under(`${H}Bodies/Naked_Male_${d}`), bodyY); for (const k of ['legs', 'body', 'cloak']) if (parts.includes(k) && res[k]) put(tmp[k] = layer(k), bodyY); put(SPR.under(`${H}Heads/Male/Male_Average_Normal_${d}`), up); if (parts.includes('head') && res.head) put(layer('head'), up);
    if (wait.length) Promise.all(wait).then(() => { if (c.isConnected) SET.person(c, res, st, view); }); return c;
  },
  figure(res, st, view, show, key) { const c = SPR.canvas(show * 2, show); c.height = Math.round(show * 2.4); c.style.height = Math.round(show * 1.2) + 'px'; if (key) c.dataset.key = key; SPR.later(c, () => SET.person(c, res, st, view)); return c; },
  icon(res, k, show) { const c = SPR.canvas(show * 2, show); SPR.later(c, () => { const p = SPR.pics(KIT.get(SET.PARTS[k].kit), SET.sprite(res, k), {}).find(q => k === 'head' ? q.view === 'side' : q.id === 'item'); if (p) SPR.paint(c, p.doc, p.view, {}); }); return c; },

  // ------------------------------------------------------------------------------------------------ rolling
  rollPiece(c, k) {
    const J = SET.job(c.res), T = SET.tech(c.res), kit = KIT.get(SET.PARTS[k].kit), F = kit.places.find(p => p.id === 'form').kinds, l = k === 'legs' ? ['pants'] : J[k], form = c.pick(l, id => { const q = F.find(x => x.id === id); return !q || (q.odd && c.strange < 0.35) ? 0 : (0.4 + 2 * TAGS.fit(q.tags || [], c.theme)) * (id === 'full' ? (T.id === 'S' ? 4 : T.id === 'T' ? 0.05 : 0.6) : 1); }) || l[0];
    return { form, seed: Math.floor(c.rnd() * 1e9) };
  },
  rollBonus(c) {
    const J = SET.job(c.res), E = SET.effects(), n = c.strange > 0.7 ? 2 : c.chance(0.4) ? 2 : 1, out = []; while (out.length < n) { const e = c.pick(E, x => out.some(o => o.id === x.id) ? 0 : (J.gives.includes(x.id) ? 4 : 0.02 + c.strange * 0.35) * (1 + (c.theme.size ? 2 * TAGS.fit(x.tags, c.theme) : 0))); out.push({ id: e.id, L: c.pick([0, 1, 2], i => [n > 1 ? 2 : 0.6, 2, 0.4 + c.strange][i]) }); }
    const pw = SET.powers(), r = { list: out }; if (pw.length && c.chance(0.15 + c.strange * 0.35)) r.power = c.pick(pw).defName; return r;
  },
  powers: () => (Overview.nodes || []).filter(n => n.kind === 'AbilityDef'),
  gives(res) { const i = PXL(), E = SET.effects(), l = (res.bonus?.list || []).map(b => { const e = SET.by(E, b.id); return `${SET.one(e)[i]} (${TRB.num(e, b.L)})`; }), p = res.bonus?.power && SET.powers().find(n => n.defName === res.bonus.power); if (p) l.push('✨ ' + (p.label || p.defName)); return l.join(', '); },
  recipe() {
    const tx = PX.tx, sel = (l, v, key, set) => PX.sel(l, v, 'mk#set#' + key, set), cap = (s) => s[0].toUpperCase() + s.slice(1);
    const piece = (k) => ({ id: k, t: SET.PARTS[k].t, when: (s) => SET.parts(s).includes(k), roll: (c) => SET.rollPiece(c, k),
      show: (v, c) => { if (!v || !c.res.look || !c.res.name) return '—'; const d = el('div', 'gunrow'), n = SET.num(c.res, k), t = el('div'); t.append(el('b', '', SET.names(c.res).piece(k)[PXL()]), el('div', 'small dim', `${tx('sharp', 'corte')} ${Math.round(n.sharp * 100)}%  ${tx('blunt', 'golpe')} ${Math.round(n.blunt * 100)}%  ${tx('heat', 'calor')} ${Math.round(n.heat * 100)}%  ❄ ${n.cold}°  ☀ ${n.hot}°${n.move ? `  ${tx('speed', 'velocidad')} ${n.move}` : ''}`), el('div', 'small dim', Object.entries(n.cost).map(([a, b]) => `${b} ${SET.mat(a)}`).join(', ') + `  ≈ ${SET.silver(n)} ${tx('silver', 'plata')}`)); d.append(SET.icon(c.res, k, 56), t); return d; },
      edit: (v, c, set) => { const b = el('div'), r = el('div', 'whrow'), n = SET.num(c.res, k), kit = KIT.get(SET.PARTS[k].kit), put = (o) => set(Object.assign(MAKER.copy(v), o)), nm = SET.names(c.res).piece(k); if (k !== 'legs') r.append(sel(kit.places.find(p => p.id === 'form').kinds.filter(q => q.id !== 'pants').map(q => [q.id, Builder.tx(q.t)]), v.form, k + '#form', (x) => put({ form: x }))); for (const j of [0, 1]) r.append(PX.txt(v.name?.[j] || '', nm[j], `mk#set#${k}#name${j}`, (x) => { const l = nm.slice(); if (!x) { const m = MAKER.copy(v); delete m.name; return set(m); } l[j] = x; put({ name: l }); }, '190px')); const q = el('button', 'mini', '🎲 ' + tx('another picture', 'otra imagen')); q.dataset.key = `mk#set#${k}#pic`; q.onclick = () => put({ seed: Math.floor(Math.random() * 1e9) }); r.appendChild(q); b.appendChild(r);
        const g = el('div', 'whrow'); for (const [f, en, es] of [['sharp', 'sharp', 'corte'], ['blunt', 'blunt', 'golpe'], ['heat', 'heat', 'calor'], ['cold', 'cold °', 'frío °'], ['hot', 'hot °', 'calor °'], ['mass', 'kg', 'kg'], ['move', 'speed', 'velocidad'], ['work', 'work', 'trabajo']]) g.append(el('span', 'small' + (v.own?.[f] !== undefined ? '' : ' dim'), tx(en, es)), AR.num(n[f], '', `mk#set#${k}#${f}`, (x) => { const w = Object.assign({}, v.own); if (x === '' || isNaN(+x)) delete w[f]; else w[f] = +x; put({ own: w }); }, '58px')); b.appendChild(g); return b; } });
    return {
      id: 'set', icon: '🛡', t: ['Armour and clothes set', 'Conjunto de armadura y ropa'], d: ['Head, body, legs and cloak with one look, and one bonus for wearing it all.', 'Cabeza, cuerpo, piernas y capa con un solo aspecto, y un premio por llevarlo entero.'],
      options: [
        { id: 'pieces', t: ['Pieces', 'Piezas'], def: '4', values: [['2', ['head and body', 'cabeza y cuerpo']], ['3', ['head, body, legs', 'cabeza, cuerpo, piernas']], ['4', ['all four, with a cloak', 'las cuatro, con capa']]] }, { id: 'half', t: ['half of the bonus for half of the set', 'medio premio con medio conjunto'], def: false }, { id: 'foes', t: ['raiders can wear it too', 'los asaltantes también pueden llevarlo'], def: false },
      ],
      lines: [
        { id: 'job', t: ['What it is for', 'Para qué sirve'], roll: (c) => ({ id: c.pick(SET.JOBS, x => x.w * (c.theme.size ? 0.15 + 3 * TAGS.fit(x.tags, c.theme) : 1)).id, tech: c.pick(SET.TECH, x => x.w * (c.theme.size ? 0.4 + 2 * TAGS.fit(x.tags, c.theme) : 1)).id }), show: (v) => v ? `${cap(SET.by(SET.JOBS, v.id).t[PXL()])} · ${SET.by(SET.TECH, v.tech).t[PXL()]}` : '—', edit: (v, c, set) => { const b = el('div', 'whrow'); b.append(sel(SET.JOBS.map(j => [j.id, cap(j.t[PXL()])]), v.id, 'job', (x) => set({ id: x, tech: v.tech })), sel(SET.TECH.map(j => [j.id, cap(j.t[PXL()])]), v.tech, 'tech', (x) => set({ id: v.id, tech: x }))); return b; } },
        { id: 'look', t: ['Its look', 'Su aspecto'], roll: (c) => { const kit = KIT.get('clothes'), hat = KIT.get('hat'), some = (K, l) => { const pl = c.pick(l), P = K.places.find(p => p.id === pl); let v = null; for (let i = 0; i < 12 && (!v || v.k === 'none'); i++) v = KIT.rollPlace(P, c, { form: { k: 'coat', p: {} } }); return v && v.k !== 'none' ? { pl, v } : null; }; let colour = KIT.rollColour(kit, c); for (let i = 0; i < 12 && /tints/.test(colour.name?.[0] || ''); i++) colour = KIT.rollColour(kit, c);   // these are not made of a material that tints them
          return { theme: c.st.theme, strange: c.strange, colour, motif: some(kit, ['neck', 'shoulders', 'belt', 'front']), crest: some(hat, ['front', 'top', 'extra']) }; },
          show: (v) => { const kit = KIT.get('clothes'), hat = KIT.get('hat'), d = el('span'), nm = (K, m) => m ? Builder.tx(K.places.find(p => p.id === m.pl).kinds.find(x => x.id === m.v.k)?.t || ['', '']) : ''; for (const k in kit.colours) { const s = el('span', 'sprsw'); s.style.background = v.colour.c[k] || '#999'; d.appendChild(s); } d.append(' ' + (v.colour.name ? Builder.tx(v.colour.name) : tx('your own', 'tuyos')), el('span', 'small dim', '  ' + [nm(kit, v.motif), nm(hat, v.crest)].filter(Boolean).join(' · '))); return d; },
          edit: (v, c, set) => { const kit = KIT.get('clothes'), b = el('div', 'whrow'); for (const k in kit.colours) { const i = el('input'); i.type = 'color'; i.value = v.colour.c[k] || '#999999'; i.dataset.key = 'mk#set#col#' + k; i.onchange = () => { const n = MAKER.copy(v); n.colour.c[k] = i.value; delete n.colour.name; set(n); }; b.append(el('span', 'small dim', Builder.tx(kit.colours[k])), i); } for (const [f, K, lab] of [['motif', kit, tx('on the clothes', 'en la ropa')], ['crest', KIT.get('hat'), tx('on the head', 'en la cabeza')]]) { const l = K.places.filter(p => (f === 'motif' ? ['neck', 'shoulders', 'belt', 'front'] : ['front', 'top', 'extra']).includes(p.id)).flatMap(p => p.kinds.filter(k => k.id !== 'none').map(k => [p.id + '/' + k.id, Builder.tx(k.t)])); b.append(el('span', 'small dim', lab), sel([['', tx('nothing', 'nada')], ...l], v[f] ? v[f].pl + '/' + v[f].v.k : '', f, (x) => { const n = MAKER.copy(v), [pl, k] = x.split('/'); n[f] = x ? { pl, v: { k, p: KIT.params(K.places.find(p => p.id === pl).kinds.find(q => q.id === k), { rnd: Math.random, strange: 0.2 }) } } : null; set(n); })); } return b; } },
        { id: 'name', t: ['Name', 'Nombre'], roll: (c) => { const not = { winter: ['sun', 'fire'], desert: ['cold', 'water'] }[c.res.job?.id] || [], w = c.pick(FAC.WORDS, x => x.tags.some(k => not.includes(k)) ? 0 : FAC.fit(c, x.tags, 0.15)); return { en: w.en, es: w.es }; }, show: (v, c) => el('b', '', SET.names(c.res).set[PXL()]), edit: (v, c, set) => { const b = el('div', 'whrow'); b.append(PX.txt(v.en, 'ash', 'mk#set#wordEn', (x) => x && set({ en: x, es: v.es }), '140px'), PX.txt(v.es, 'de la ceniza', 'mk#set#wordEs', (x) => x && set({ en: v.en, es: x }), '160px')); return b; } },
        piece('head'), piece('body'), piece('legs'), piece('cloak'),
        { id: 'bonus', t: ['For wearing it all', 'Por llevarlo entero'], roll: (c) => SET.rollBonus(c), show: (v, c) => cap(SET.gives(c.res) || '—'), edit: (v, c, set) => { const b = el('div', 'whrow'), E = SET.effects(), lv = [['0', tx('a little', 'un poco')], ['1', tx('quite', 'bastante')], ['2', tx('a lot', 'mucho')]]; for (let i = 0; i < 3; i++) { const x = v.list[i]; b.append(sel([['', tx('nothing', 'nada')], ...E.map(e => [e.id, cap(SET.one(e)[PXL()])])], x?.id || '', 'bonus' + i, (id) => { const n = MAKER.copy(v); if (id) n.list[i] = { id, L: x?.L ?? 1 }; else n.list.splice(i, 1); n.list = n.list.filter(Boolean); set(n); })); if (x) b.append(sel(lv, String(x.L), 'bonusL' + i, (L) => { const n = MAKER.copy(v); n.list[i].L = +L; set(n); })); else break; } const pw = SET.powers(); if (pw.length) b.append(sel([['', tx('no power', 'sin poder')], ...pw.map(n => [n.defName, '✨ ' + (n.label || n.defName)])], v.power || '', 'power', (x) => { const n = MAKER.copy(v); if (x) n.power = x; else delete n.power; set(n); })); return b; } },
        { id: 'price', t: ['And in exchange', 'Y a cambio'], roll: (c) => ({ id: c.pick(SET.PRICE, p => { const b = (c.res.bonus?.list || []).reduce((s, x) => s + SET.by(SET.effects(), x.id).met[x.L], 0); return p.id === 'none' ? (b > 3 ? 0.4 : 3) : (0.4 + b * 0.25) * (p.id === 'slow' && (c.res.bonus?.list || []).some(x => x.id === 'speed') ? 0 : p.id === 'nervous' && (c.res.bonus?.list || []).some(x => x.id === 'calm') ? 0 : 1); }).id }), show: (v) => v ? cap(SET.by(SET.PRICE, v.id).t[PXL()]) : '—', edit: (v, c, set) => sel(SET.PRICE.map(p => [p.id, cap(p.t[PXL()])]), v.id, 'price', (x) => set({ id: x })) },
        { id: 'text', t: ['Its text', 'Su texto'], roll: (c) => SENT.make('weapon', { rnd: c.rnd, theme: c.theme }), show: (v) => el('span', 'small', v?.[PXL() ? 'es' : 'en'] || '—'), edit: (v, c, set) => { const b = el('div'); for (const k of ['en', 'es']) { const a = el('textarea'); a.rows = 2; a.style.width = '100%'; a.value = v[k]; a.dataset.key = 'mk#set#text' + k; a.onchange = () => set(Object.assign({}, v, { [k]: a.value })); b.appendChild(a); } return b; } },
      ],
      head: (res, st) => { const d = el('div', 'setfig'); d.dataset.key = 'mk#set#head'; if (!res.look || !res.body) return d; for (const v of ['front', 'side', 'back']) d.appendChild(SET.figure(res, st, v, 150, 'mk#set#fig#' + v)); const t = el('div', 'small'), all = SET.parts(st).map(k => SET.num(res, k)), sum = (f) => Math.round(all.reduce((s, n) => s + n[f], 0) * 100) / 100; t.append(el('div', '', `❄ ${sum('cold')}°   ☀ ${sum('hot')}°   ${sum('mass')} kg   ≈ ${all.reduce((s, n) => s + SET.silver(n), 0)} ${tx('silver', 'plata')}`), el('div', '', `★ ${SET.gives(res) || '—'}`)); if (res.price?.id !== 'none') t.append(el('div', 'dim', '－ ' + SET.by(SET.PRICE, res.price.id).t[PXL()])); t.append(el('div', 'dim', SET.against(res))); d.appendChild(t); return d; },
      title: (res) => res.name && res.job ? cap(SET.names(res).set[PXL()]) : '', points: (res, st) => { if (!res.bonus || !res.job) return null; const p = SET.points(res, st), g = Math.round(p.good * 10) / 10, b = Math.round(p.bad * 10) / 10; return { good: g, bad: b, cls: g - b > 3.5 ? 'bad' : '', text: g - b > 3.5 ? tx('it is a very good set for its price', 'es muy bueno para lo que cuesta') : '' }; },
      card: (res, st) => { const d = el('div'); d.append(SET.figure(res, st, 'front', 90), el('b', '', SET.names(res).set[PXL()]), el('div', 'small dim', SET.gives(res))); return d; }, make: (res, st) => SET.make(res, st),
    };
  },
  mat: (k) => ({ Cloth: PX.tx('cloth', 'tela'), Steel: PX.tx('steel', 'acero'), WoodLog: PX.tx('wood', 'madera'), ComponentIndustrial: PX.tx('components', 'componentes'), ComponentSpacer: PX.tx('advanced components', 'componentes avanzados'), Plasteel: PX.tx('plasteel', 'plastiacero'), Uranium: PX.tx('uranium', 'uranio') })[k] || k,
  // next to something everybody knows
  against(res) { const s = SET.num(res, 'body').sharp, l = [[0.05, ['clothes, not armour', 'es ropa, no armadura']], [0.3, ['protects like thick leather', 'protege como el cuero grueso']], [0.6, ['protects less than plate armour', 'protege menos que una armadura de placas']], [0.9, ['protects like plate armour', 'protege como una armadura de placas']], [1.05, ['protects like a flak vest', 'protege como un chaleco antibalas']], [9, ['protects like marine armour', 'protege como una armadura de marine']]]; return l.find(x => s <= x[0])[1][PXL()]; },

  // ------------------------------------------------------------------------------------------------ writing it
  groups: (k, form) => k === 'head' ? (form === 'full' ? ['FullHead'] : form === 'mask' ? ['Eyes', 'UpperHead'] : ['UpperHead']) : k === 'body' && ['vest', 'poncho'].includes(form) ? ['Torso', 'Neck', 'Shoulders'] : k === 'body' && ['robe', 'dress', 'coat'].includes(form) ? ['Torso', 'Neck', 'Shoulders', 'Arms', 'Legs'] : SET.PARTS[k].groups,
  bench(res) { const T = res.job.tech, heavy = SET.job(res).arm >= 0.6; return heavy ? { T: ['', ['CraftingSpot', 'HandTailoringBench']], M: ['PlateArmor', ['FueledSmithy', 'ElectricSmithy']], I: ['FlakArmor', ['TableMachining']], S: ['PoweredArmor', ['FabricationBench']] }[T] : { T: ['', ['CraftingSpot', 'HandTailoringBench', 'ElectricTailoringBench']], M: ['ComplexClothing', ['HandTailoringBench', 'ElectricTailoringBench']], I: ['ComplexClothing', ['HandTailoringBench', 'ElectricTailoringBench']], S: ['Fabrication', ['FabricationBench']] }[T]; },
  async make(res, st) {
    const q = Builder.xmlEsc, P = await Builder.prefix(), NS = await StudioEventsUI.namespace(), taken = new Set((Overview.nodes || []).map(n => n.defName)), free = (d) => { let x = d; for (let i = 2; taken.has(x); i++) x = d + Builder.nth(i); taken.add(x); return x; }, es = {}, defs = [], T = SET.tech(res), N = SET.names(res), root = free(`${P}_${Builder.camel(N.set[0])}`), J = SET.job(res), hd = free(root + 'Bonus'), parts = SET.parts(st), dn = {};
    for (const k of parts) dn[k] = free(`${P}_${Builder.camel(N.piece(k)[0])}`); const [research, users] = SET.bench(res), li = (l, pad) => l.map(x => `${pad}<li>${x}</li>`).join('\n'), nums = (o, pad) => Object.entries(o).map(([k, v]) => `${pad}<${k}>${v}</${k}>`).join('\n');
    for (const k of parts) {
      const x = res[k], n = SET.num(res, k), L = N.piece(k), base = `Things/${P}/Apparel/${dn[k].slice(P.length + 1)}`, pic = await SPR.save(KIT.get(SET.PARTS[k].kit), SET.sprite(res, k), {}, base, { seed: x.seed, theme: res.look.theme, strange: res.look.strange }), worn = (pic.set.find(s => s[0] === 'apparel/wornGraphicPath') || [])[1];
      const does = [`${J.t[0]}. ${res.text.en}`, `${J.t[1]}. ${res.text.es}`], up = (s) => s[0].toUpperCase() + s.slice(1), foes = { T: 'Neolithic', M: 'MedievalMilitary', I: 'IndustrialMilitaryBasic', S: 'SpacerMilitary' }[T.id];
      defs.push(`  <ThingDef ParentName="${k === 'head' ? 'HatMakeableBase' : 'ApparelMakeableBase'}">
    <defName>${dn[k]}</defName>
    <label>${q(L[0])}</label>
    <description>${q(`${up(SET.noun(k, x.form)[0])} ${does[0]}`)}</description>
    <techLevel>${T.level}</techLevel>
    <graphicData>
      <texPath>${pic.tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <statBases>
      <WorkToMake>${n.work}</WorkToMake>
      <MaxHitPoints>${n.hp}</MaxHitPoints>
      <Mass>${n.mass}</Mass>
      <Flammability>${n.heavy ? 0.4 : 0.9}</Flammability>
      <ArmorRating_Sharp>${n.sharp}</ArmorRating_Sharp>
      <ArmorRating_Blunt>${n.blunt}</ArmorRating_Blunt>
      <ArmorRating_Heat>${n.heat}</ArmorRating_Heat>
      <Insulation_Cold>${n.cold}</Insulation_Cold>
      <Insulation_Heat>${n.hot}</Insulation_Heat>
      <EquipDelay>${n.heavy ? 4 : 1.5}</EquipDelay>
    </statBases>${n.move ? `\n    <equippedStatOffsets>\n      <MoveSpeed>${n.move}</MoveSpeed>\n    </equippedStatOffsets>` : ''}
    <costList>
${nums(n.cost, '      ')}
    </costList>
    <recipeMaker>${research ? `\n      <researchPrerequisite>${research}</researchPrerequisite>` : ''}
      <skillRequirements>
        <Crafting>${T.craft}</Crafting>
      </skillRequirements>
      <recipeUsers Inherit="False">
${li(users, '        ')}
      </recipeUsers>
    </recipeMaker>
    <thingCategories Inherit="False">
      <li>${k === 'head' ? (n.heavy ? 'ArmorHeadgear' : 'Headgear') : n.heavy ? 'ApparelArmor' : 'Apparel'}</li>
    </thingCategories>
    <apparel>
      <bodyPartGroups>
${li(SET.groups(k, x.form), '        ')}
      </bodyPartGroups>
      <wornGraphicPath>${worn}</wornGraphicPath>
      <layers Inherit="False">
${li(SET.PARTS[k].layers, '        ')}
      </layers>
      <tags>
        <li>${root}</li>${st.opt.foes ? `\n        <li>${foes}</li>` : ''}
      </tags>
    </apparel>
    <comps>
      <li Class="${NS}.CompProperties_StudioSet">
        <set>${root}</set>
      </li>
    </comps>
  </ThingDef>`);
      Object.assign(es, { [dn[k] + '.label']: L[1], [dn[k] + '.description']: `${up(SET.noun(k, x.form)[1])} ${does[1]}` });
    }
    // the bonus: a hediff whose severity is the part of the set that is worn
    const E = SET.effects(), stage = (f) => { const off = {}, fac = {}, own = {}, r = (x) => Math.round(x * 1000) / 1000, add = (how, stat, v) => { if (how === 'fac') fac[stat] = r((fac[stat] ?? 1) * (1 + (v - 1) * f)); else off[stat] = r((off[stat] || 0) + v * f); }; for (const b of res.bonus.list) { const e = SET.by(E, b.id); add(e.how, e.stat, e.v[b.L]); } const p = SET.by(SET.PRICE, res.price.id); if (p?.stat) add(p.how, p.stat, p.v); for (const k in p?.stage || {}) own[k] = r(1 + (p.stage[k] - 1) * f); return `${Object.keys(own).length ? '\n' + nums(own, '        ') : ''}${Object.keys(off).length ? `\n        <statOffsets>\n${nums(off, '          ')}\n        </statOffsets>` : ''}${Object.keys(fac).length ? `\n        <statFactors>\n${nums(fac, '          ')}\n        </statFactors>` : ''}`; };
    const what = (i) => [...res.bonus.list.map(b => SET.one(SET.by(E, b.id))[i]), ...(res.price.id === 'none' ? [] : [(i ? 'pero ' : 'but ') + SET.by(SET.PRICE, res.price.id).t[i]])].join(', ');
    const bl = [`all of the ${N.set[0]}`, `el ${N.set[1]} completo`], text = [`Whoever wears it whole ${what(0)}.`, `Quien lo lleva entero ${what(1)}.`], half = st.opt.half;
    defs.push(`  <HediffDef>
    <defName>${hd}</defName>
    <label>${q(bl[0])}</label>
    <description>${q(text[0])}</description>
    <hediffClass>HediffWithComps</hediffClass>
    <defaultLabelColor>(0.95, 0.85, 0.5)</defaultLabelColor>
    <isBad>false</isBad>
    <everCurableByItem>false</everCurableByItem>
    <initialSeverity>1</initialSeverity>
    <maxSeverity>1</maxSeverity>
    <stages>${half ? `\n      <li>\n        <label>${'half'}</label>${stage(0.5)}\n      </li>` : ''}
      <li>${half ? '\n        <minSeverity>0.99</minSeverity>' : ''}${stage(1)}
      </li>
    </stages>${res.bonus.power ? `\n    <comps>\n      <li Class="HediffCompProperties_GiveAbility">\n        <abilityDef>${res.bonus.power}</abilityDef>\n      </li>\n    </comps>` : ''}
  </HediffDef>`, `  <${NS}.StudioSetDef>
    <defName>${root}</defName>
    <label>${q(N.set[0])}</label>
    <description>${q(text[0])}</description>
    <pieces>
${li(parts.map(k => dn[k]), '      ')}
    </pieces>
    <bonus>${hd}</bonus>
    <need>${half ? Math.ceil(parts.length / 2) : 0}</need>
  </${NS}.StudioSetDef>`);
    Object.assign(es, { [hd + '.label']: bl[1], [hd + '.description']: text[1], [root + '.label']: N.set[1], [root + '.description']: text[1] }); if (half) es[hd + '.stages.0.label'] = 'a medias';
    await Builder.addDefs('Apparel', defs); await StudioEventsUI.build(); await Builder.afterChange(root); await SENT.setSpanish(es); return root;
  },
};
MAKER.recipes.push(SET.recipe());
