// WHAT THE TURRET, VEHICLE AND MACHINE MAKERS SHARE (makerturret.js, makervehicle.js, makermachine.js): lines that pick one thing
// of a list, chips of good and bad sides, the picture line, names, texts, fuels, and small pieces of the cards they write.
'use strict';

const WRK = {
  tx: (a, b) => PX.tx(a, b), by: (list, id) => list.find(x => x.id === id), cl: (x, a, b) => Math.max(a, Math.min(b, x)), r1: (x) => Math.round(x * 10) / 10, r2: (x) => Math.round(x * 100) / 100, to: (x, s) => Math.max(s, Math.round(x / s) * s),
  fit: (c, tags, a = 0.35) => c.theme.size ? a + 3 * TAGS.fit(tags || [], c.theme) : 1, up: (s) => s ? s[0].toUpperCase() + s.slice(1) : '', lang: () => PXL() ? 'es' : 'en',

  // ------------------------------------------------------------------------------------------------ lines of a recipe (key = 'tur', 'veh', 'mch')
  /** A line that picks one thing of a list. x = { ok(q, c), w(q, c), roll(q, c), fix(q, old) -> value, more(v, c, set) -> element } */
  one(key, id, t, list, x = {}) {
    const can = (q, c) => (!q.odd || c.strange >= q.odd) && (!x.ok || x.ok(q, c));
    return { id, t, roll: (c) => { const l = list.filter(q => can(q, c)), q = c.pick(l.length ? l : list, k => (k.w ?? 1) * WRK.fit(c, k.tags) * (x.w ? x.w(k, c) : 1)) || l[0] || list[0]; return x.roll ? x.roll(q, c) : { id: q.id }; },
      show: (v, c) => { const q = WRK.by(list, v?.id); return x.show ? x.show(q, v, c) : q ? Builder.tx(q.t) : '—'; },
      edit: (v, c, set) => { const s = PX.sel(list.filter(q => !x.ok || x.ok(q, c) || q.id === v?.id).map(q => [q.id, Builder.tx(q.t)]), v?.id, `mk#${key}#${id}`, (n) => set(x.fix ? x.fix(WRK.by(list, n), v, c) : { id: n })); if (!x.more) return s; const b = el('div'); b.append(s, x.more(v, c, set)); return b; } };
  },
  // good sides or bad sides: several of a list
  many(key, id, t, list, sign, x) {
    return { id, t, roll: (c) => x.roll(c), show: (v) => { const d = el('div'); for (const i of v || []) { const q = WRK.by(list, i); if (q) d.appendChild(el('div', '', sign + ' ' + Builder.tx(q.t))); } return v?.length ? d : WRK.tx('none', 'ninguno'); },
      edit: (v, c, set) => { const b = el('div', 'bchips'); for (const q of list) { const on = (v || []).includes(q.id); if (!on && x.ok && !x.ok(q, c)) continue; const h = el('button', 'mini' + (on ? ' active' : ''), Builder.tx(q.t)); h.dataset.key = `mk#${key}#${id}#${q.id}`; h.onclick = () => { const n = on ? v.filter(i => i !== q.id) : [...(v || []).filter(i => !(q.not || []).includes(i) && !(WRK.by(list, i)?.not || []).includes(q.id)), q.id]; if (n.length <= 5) set(n); else MAKER.note(WRK.tx('At most 5.', 'Como mucho 5.')); }; b.appendChild(h); } return b; } };
  },
  rollMany(c, list, n, ok, w) { const out = []; while (out.length < n) { const l = list.filter(q => !out.includes(q.id) && (!q.odd || c.strange >= q.odd) && (!ok || ok(q)) && !out.some(i => (q.not || []).includes(i) || (WRK.by(list, i).not || []).includes(q.id))), q = c.pick(l, k => (k.w ?? 1) * WRK.fit(c, k.tags) * (w ? w(k) : 1)); if (!q) break; out.push(q.id); } return out; },
  // a bad side that has nothing to do with the good ones, or answers them
  rollWeak(c, list, good, ok) { const answer = new Set(good.flatMap(q => q.tags || []).flatMap(k => TAGS.ANSWER[k] || [])); const free = (q) => !good.some(g => (g.not || []).includes(q.id) || (q.not || []).includes(g.id)); return WRK.rollMany(c, list, 1 + (c.chance(0.35) ? 1 : 0), q => free(q) && (!ok || ok(q)), q => (q.tags || []).some(k => answer.has(k)) ? 2 : 1); },
  name(key, roll) { return { id: 'name', t: ['Name', 'Nombre'], roll, show: (v) => el('b', '', v?.[WRK.lang()] || '—'), edit: (v, c, set) => { const b = el('div', 'whrow'); b.append(el('span', 'small', 'English'), PX.txt(v.en, '', `mk#${key}#nameEn`, (x) => x && set({ en: x, es: v.es === v.en ? x : v.es }), '180px'), el('span', 'small', 'Español'), PX.txt(v.es, '', `mk#${key}#nameEs`, (x) => x && set({ en: v.en, es: x }), '180px')); return b; } }; },
  text(key, roll) { return { id: 'text', t: ['What is told about it', 'Lo que se cuenta'], follow: true, roll, show: (v) => v?.[WRK.lang()] || '—', edit: (v, c, set) => { const b = el('div'); for (const k of ['en', 'es']) { const a = el('textarea'); a.rows = 3; a.style.width = '100%'; a.value = v[k]; a.dataset.key = `mk#${key}#text#${k}`; a.onchange = () => set(Object.assign({}, v, { [k]: a.value })); b.append(el('div', 'small dim', k === 'en' ? 'English' : 'Español'), a); } return b; } }; },
  /** The numbers of a line, to change by hand: fields = [[id, English, Spanish]]; now = what they are now; own = what was typed. */
  numbers(key, fields, now, own, set) { const b = el('div', 'whrow'); for (const [f, en, es] of fields) b.append(el('span', 'small' + (own[f] !== undefined ? '' : ' dim'), WRK.tx(en, es)), AR.num(now[f], '', `mk#${key}#own#${f}`, (x) => { const n = Object.assign({}, own); if (x === '' || !(+x >= 0)) delete n[f]; else n[f] = +x; set(n); }, '62px')); return b; },

  // ------------------------------------------------------------------------------------------------ the picture
  /** Rolls a picture with its skeleton. keep = pieces that are already decided: { gun: { k, p } } */
  rollArt(c, kid, opt = {}, keep = {}) {
    const r = MAKER.recipes.find(x => x.id === 'spr_' + kid), st = Object.assign(MAKER.blank(r), { seed: Math.floor(c.rnd() * 1e9), theme: c.st.theme, strange: Math.min(0.9, c.strange) }); Object.assign(st.opt, opt);
    for (const k in keep) { st.res[k] = MAKER.copy(keep[k]); st.lock[k] = true; }
    MAKER.roll(r, st); delete st.res._docs; return st.res;
  },
  piece: (kid, pl, id, c) => { const k = KIT.get(kid).places.find(p => p.id === pl).kinds.find(x => x.id === id); return { k: id, p: KIT.params(k, c) }; },
  seen: new Map(),
  // one of its pictures. at = number in the list of all its pictures (documents and sides, in order)
  pic(kid, art, at, w, key) {
    const c = SPR.canvas(w * 2, w), kit = KIT.get(kid); if (key) c.dataset.key = key;
    // a picture that has not changed is not drawn again (the window is redrawn with each click)
    const id = `${kid}|${at}|${w}|${JSON.stringify(art, (k, v) => k === '_docs' ? undefined : v)}`, old = WRK.seen.get(id); if (old) { c.getContext('2d').drawImage(old, 0, 0); return c; }
    SPR.later(c, () => { const l = KIT.docsOf(kit).flatMap((d, i) => d.views.map(view => ({ i, id: d.id, view }))), p = SLIB.one(kit, art, {}, l[at]); SPR.paint(c, p.doc, p.view); if (WRK.seen.size > 80) WRK.seen.delete(WRK.seen.keys().next().value); WRK.seen.set(id, c); }); return c;
  },
  pics(kid, art, list, key) { const [W, H] = MAKER.room(), p = el('div', 'sprpics'); list.forEach((at, i) => p.appendChild(WRK.pic(kid, art, at, Math.round(i ? Math.min((W - 14) / 2, H * 0.32, 220) : Math.min(W, H * 0.5, 340)), `mk#${key}#pic${at}`))); return p; },
  head(kid, art, list, key, facts) {
    const h = el('div', 'sprhead'), f = el('div', 'crefacts'); h.style.background = SPR.ground; h.appendChild(WRK.pics(kid, art, list, key)); f.dataset.key = `mk#${key}#facts`;
    for (const [k, v, cls] of facts) if (v !== null && v !== undefined && v !== '') { const d = el('div', 'small ' + (cls || '')); d.append(el('b', '', k + ' '), String(v)); f.appendChild(d); }
    h.appendChild(f); return h;
  },
  /** The line of the picture: every piece can be changed; the shapes themselves on its card. */
  art(key, kid, roll, main) {
    const kit = () => KIT.get(kid), shown = (pl, v) => !pl.when || pl.when(v);
    return { id: 'art', t: ['Its picture', 'Su imagen'], roll, show: (v) => { const d = el('span'); for (const k in kit().colours) { const s = el('span', 'sprsw'); s.style.background = v.colour?.c?.[k] || '#999'; d.appendChild(s); } d.append(' ' + main.map(pl => { const p = kit().places.find(q => q.id === pl), k = p && shown(p, v) && p.kinds.find(x => x.id === v[pl]?.k); return k && k.id !== 'none' ? Builder.tx(k.t) : null; }).filter(Boolean).join(' · ')); return d; },
      edit: (v, c, set) => {
        const box = el('div', 'cregrid'), put = (k, n) => { const x = MAKER.copy(v); delete x._docs; x[k] = n; set(x); };
        for (const pl of kit().places) { if (!shown(pl, v)) continue; const l = el('label', 'small'); l.append(el('span', 'dim', Builder.tx(pl.t) + ' '), PX.sel(pl.kinds.filter(k => !k.when || k.when(v) || k.id === v[pl.id]?.k).map(k => [k.id, Builder.tx(k.t)]), v[pl.id]?.k || pl.kinds[0].id, `mk#${key}#pl#${pl.id}`, (id) => put(pl.id, WRK.piece(kid, pl.id, id, c)))); box.appendChild(l); }
        for (const k in kit().colours) { const l = el('label', 'small'), i = el('input'); i.type = 'color'; i.value = v.colour?.c?.[k] || '#999999'; i.dataset.key = `mk#${key}#col#${k}`; i.onchange = () => { const n = MAKER.copy(v.colour); n.c[k] = i.value; delete n.name; put('colour', n); }; l.append(el('span', 'dim', Builder.tx(kit().colours[k]) + ' '), i); box.appendChild(l); }
        box.appendChild(el('div', 'small dim', WRK.tx('The shapes themselves (longer, thicker…) are changed on its card afterwards: "Make it with shapes".', 'Las formas en sí (más largas, más gruesas…) se cambian después en su tarjeta: "Hacerlo con formas".'))); return box;
      } };
  },

  // ------------------------------------------------------------------------------------------------ words
  FIRST: () => CRE.list(CRE.FIRST).filter(x => /^de[l ]/.test(x.es)),
  /** "ash buggy" = "buggy de ceniza"; now and then a word of its own: "Skarn buggy" = "buggy Skarn". noun = [en, es] */
  rollName(c, noun) { if (c.chance(0.22)) { const w = GUNS.word(c.rnd, c.pick(Object.keys(NameGen.PRESETS))); return { en: `${w} ${noun[0]}`, es: `${noun[1]} ${w}` }; } const a = c.pick(WRK.FIRST(), x => WRK.fit(c, x.tags, 0.2)); return { en: `${a.en} ${noun[0]}`, es: `${noun[1]} ${a.es}` }; },
  /** A text of several sentences: [[en, es], ...] and at the end one of the sentence maker. */
  tell(c, kind, parts) { const s = SENT.make(kind, { rnd: c.rnd, theme: c.theme }); parts = parts.filter(Boolean).concat(s.en ? [[s.en, s.es]] : []); return { en: parts.map(p => p[0]).join(' '), es: parts.map(p => p[1]).join(' ') }; },

  // ------------------------------------------------------------------------------------------------ what it burns. e = how much one is worth (chemfuel = 1), like the game's generators
  FUEL: [
    { id: 'chemfuel', t: ['chemfuel', 'quimiocombustible'], thing: 'Chemfuel', e: 1, price: 2.3, w: 2.4, tags: ['fire', 'machine', 'fast'] }, { id: 'wood', t: ['wood', 'madera'], thing: 'WoodLog', e: 0.2, price: 1.2, w: 1.6, tags: ['wood', 'fire', 'old', 'plant'] },
    { id: 'hay', t: ['hay', 'heno'], thing: 'Hay', e: 0.12, price: 0.6, w: 0.5, tags: ['plant', 'beast', 'food', 'calm'] }, { id: 'veg', t: ['raw vegetables', 'verduras crudas'], cat: 'PlantFoodRaw', e: 0.3, price: 1.1, w: 0.4, tags: ['plant', 'food'] },
    { id: 'meat', t: ['raw meat', 'carne cruda'], cat: 'MeatRaw', e: 0.3, price: 2, w: 0.35, odd: 0.2, tags: ['blood', 'beast', 'scary', 'alien'] }, { id: 'jelly', t: ['insect jelly', 'gelatina de insecto'], thing: 'InsectJelly', e: 1.6, price: 8, w: 0.4, odd: 0.3, tags: ['insect', 'alien'] },
    { id: 'uranium', t: ['uranium', 'uranio'], thing: 'Uranium', e: 7, price: 6, w: 0.6, odd: 0.15, tags: ['space', 'smart', 'poison'] },
  ],
  filter: (f, pad) => f.cat ? `${pad}<categories>\n${pad}  <li>${f.cat}</li>\n${pad}</categories>` : `${pad}<thingDefs>\n${pad}  <li>${f.thing}</li>\n${pad}</thingDefs>`,
  // the Studio's own fuel list (Fuel.cs), for what the game's cannot do: vehicles and machines with an operator
  studioFuel: (f, hours) => `      <li Class="{NS}.ModExtension_StudioFuel">${hours ? `\n        <fullHours>${hours}</fullHours>` : ''}\n        <sources>\n          <li>\n            <${f.cat ? 'category' : 'thing'}>${f.cat || f.thing}</${f.cat ? 'category' : 'thing'}>\n            <amount>${f.e}</amount>\n          </li>\n        </sources>\n      </li>`,
  refuel: (f, o) => `      <li Class="CompProperties_Refuelable">${o.rate ? `\n        <fuelConsumptionRate>${o.rate}</fuelConsumptionRate>` : ''}\n        <fuelCapacity>${o.cap}</fuelCapacity>\n        <fuelFilter>\n${f ? WRK.filter(f, '          ') : '          <thingDefs />'}\n        </fuelFilter>${f && f.e !== 1 ? `\n        <fuelMultiplier>${f.e}</fuelMultiplier>` : ''}${(o.more || []).map(x => '\n        ' + x).join('')}\n      </li>`,
  power: (w) => `      <li Class="CompProperties_Power">\n        <compClass>CompPowerTrader</compClass>\n        <basePowerConsumption>${Math.round(w)}</basePowerConsumption>\n      </li>\n      <li Class="CompProperties_Flickable" />`,
  explode: (r) => `      <li Class="CompProperties_Explosive">\n        <wickTicks>240</wickTicks>\n        <explosiveRadius>${r}</explosiveRadius>\n        <explosiveDamageType>Bomb</explosiveDamageType>\n        <chanceNeverExplodeFromDamage>0.4</chanceNeverExplodeFromDamage>\n      </li>`,
  glow: (r, col) => `      <li Class="CompProperties_Glower">\n        <glowRadius>${r}</glowRadius>\n        <glowColor>(${SH.rgb(col || '#ffd890').map(Math.round).join(', ')}, 0)</glowColor>\n      </li>`,
  stun: '      <li Class="CompProperties_Stunnable">\n        <affectedDamageDefs>\n          <li>Stun</li>\n          <li>EMP</li>\n        </affectedDamageDefs>\n      </li>',
  rows: (o, pad) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== 0).map(([k, v]) => `${pad}<${k}>${v}</${k}>`).join('\n'),
  li: (l, pad) => l.map(x => `${pad}<li>${x}</li>`).join('\n'),
  costText: (cost) => Object.entries(cost).filter(([, n]) => n).map(([k, n]) => `${n} ${WRK.MAT[k] ? Builder.tx(WRK.MAT[k]) : k}`).join(', '),
  MAT: { Steel: ['steel', 'acero'], Plasteel: ['plasteel', 'plastiacero'], ComponentIndustrial: ['components', 'componentes'], ComponentSpacer: ['advanced components', 'componentes avanzados'], WoodLog: ['wood', 'madera'], Uranium: ['uranium', 'uranio'], Cloth: ['cloth', 'tela'], Gold: ['gold', 'oro'] },
  // a name nobody has yet
  names(P) { const taken = new Set((Overview.nodes || []).map(n => n.defName)); return (n) => { let k = 2, x = `${P}_${n}`; while (taken.has(x)) x = `${P}_${n}${Builder.nth(k++)}`; taken.add(x); return x; }; },
  /** Writes the cards, builds the Studio's part when they use it, and adds the Spanish. */
  async write(file, defs, es, dn) {
    const own = defs.some(x => x.includes('{NS}')), NS = own ? await StudioEventsUI.namespace() : '';
    await Builder.addDefs(file, defs.map(x => x.replace(/\{NS\}/g, NS))); if (own) await StudioEventsUI.build(); await Builder.afterChange(dn); await SENT.setSpanish(es); return dn;
  },
};
