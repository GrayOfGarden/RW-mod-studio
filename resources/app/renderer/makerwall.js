// THE MAKER OF WALLS, FENCES AND PIPES (plan 6, A7): one piece is designed and the 16 joints come out by themselves (spritekit16.js, spritewall.js).
// What it is, what it joins with, what it is made of, how much it endures, good and bad sides. No code of its own: the game knows how to join.
// The card "It joins with its neighbours" is for any building: BUILD_SPECIALS.joins.
//   res = { what: { id, own }, joins, stuff: { id, mat }, art, good, weak, name, text }
'use strict';

const JOIN = {
  // forms = shapes of the kit; hp, cost, work = the ones of the game for the same thing
  WHAT: [
    { id: 'wall', t: ['a wall (closes a room and holds the roof)', 'un muro (cierra una habitación y sostiene el techo)'], w: 3, is: 'wall', hp: 300, cost: 5, work: 135, tags: ['stone', 'strong', 'calm'], noun: [['wall', 'muro'], ['bulwark', 'paredón']], say: ['Nobody gets through it, and it holds up a roof.', 'Nadie lo atraviesa, y sostiene un techo.'] },
    { id: 'fence', t: ['a fence (animals of the pen stay in, people climb over it)', 'una valla (los animales del corral no salen, la gente la salta)'], w: 2.2, is: 'fence', hp: 40, cost: 1, work: 70, tags: ['wood', 'beast', 'plant'], noun: [['fence', 'cercado'], ['palings', 'vallado']], say: ['It keeps the animals of a pen inside; people climb over it slowly.', 'Los animales del corral no la pasan; la gente la salta despacio.'] },
    { id: 'low', t: ['low cover to shoot from behind', 'parapeto para disparar a cubierto'], w: 1.4, is: 'low', hp: 300, cost: 5, work: 320, tags: ['fierce', 'strong', 'poor'], noun: [['barrier', 'parapeto'], ['breastwork', 'murete']], say: ['Whoever crouches behind it is harder to hit.', 'A quien se agacha detrás cuesta más darle.'] },
    { id: 'line', t: ['a line on the floor that is walked over (pipe, channel, track)', 'una línea en el suelo que se pisa (tubería, canal, vía)'], w: 1.2, is: 'line', hp: 80, cost: 1, work: 50, tags: ['machine', 'water'], noun: [['pipe', 'conducto'], ['duct', 'canal']], say: ['It lies on the floor and nobody trips on it.', 'Va por el suelo y nadie tropieza.'] },
    { id: 'cable', t: ['a power cable', 'un cable de electricidad'], w: 1.1, is: 'line', hp: 80, cost: 1, work: 35, power: true, paint: true, tags: ['machine', 'smart', 'fire'], noun: [['cable', 'cableado'], ['power line', 'tendido']], say: ['It carries electricity from one end to the other.', 'Lleva la electricidad de una punta a la otra.'] },
  ],
  JOINS: [
    { id: 'game', t: ['with the ones of the game too (walls with walls, fences with fences…)', 'también con los del juego (muros con muros, vallas con vallas…)'], w: 4 }, { id: 'own', t: ['only with itself', 'solo consigo mismo'], w: 1 },
    ...[1, 2, 3].map(n => ({ id: 'fam' + n, t: [`with everything of my family ${n}`, `con todo lo de mi familia ${n}`], w: 0, flag: 'Custom' + n })),
  ],
  STUFF: [
    { id: 'any', t: ['metal, wood or stone', 'metal, madera o piedra'], cats: ['Metallic', 'Woody', 'Stony'], w: 2.5 }, { id: 'wood', t: ['only wood', 'solo madera'], cats: ['Woody'], w: 0.8, tags: ['wood', 'poor', 'old'] }, { id: 'metal', t: ['only metal', 'solo metal'], cats: ['Metallic'], w: 0.8, tags: ['machine', 'strong', 'space'] }, { id: 'stone', t: ['only stone', 'solo piedra'], cats: ['Stony'], w: 0.8, tags: ['stone', 'old', 'royal'] },
    { id: 'paint', t: ['in its own colours, always of the same material', 'con sus propios colores, siempre del mismo material'], cats: null, w: 2 },
  ],
  // what each shape is made of when it keeps its own colours
  MAT: { logs: 'WoodLog', stakes: 'WoodLog', hedge: 'WoodLog', rails: 'WoodLog', pickets: 'WoodLog', planks: 'WoodLog', rope: 'WoodLog', bones: 'WoodLog', brick: 'BlocksSandstone', rubble: 'BlocksGranite', sacks: 'Cloth', crystal: 'Jade', flesh: 'Cloth' },
  PALE: { brick: [1, 2], rubble: [2], logs: [3], stakes: [3], hedge: [4], glass: [6, 5], crystal: [9, 12], flesh: [11], rails: [3], pickets: [0, 3], iron: [7], rope: [3], wire: [8, 5], bones: [10], sacks: [3, 10], planks: [3], pipe: [5, 8, 6], cable: [5, 6], gutter: [2, 5], plates: [5, 8, 6], plain: [2, 6, 12] },
  GOOD: [
    { id: 'tough', t: ['endures a lot', 'aguanta mucho'], v: 0.8, w: 1.2, hp: 2.2, not: ['frail'], tags: ['strong', 'stone', 'machine'], say: ['Raiders look for another way in.', 'Los asaltantes buscan otra entrada.'] }, { id: 'fireproof', t: ['does not burn', 'no arde'], v: 0.5, w: 1, flam: 0, not: ['burns'], tags: ['fire', 'stone'], say: ['Fire stops at it.', 'El fuego se para en él.'] },
    { id: 'pretty', t: ['nice to look at', 'agradable de ver'], v: 0.4, w: 1, beauty: 3, not: ['ugly'], tags: ['royal', 'holy', 'plant'], say: ['People walk along it just to see it.', 'La gente pasea a su lado solo por verlo.'] }, { id: 'quick', t: ['built very fast', 'se construye muy rápido'], v: 0.4, w: 0.9, work: 0.4, not: ['slow'], tags: ['fast', 'poor'], say: ['A whole side goes up in a morning.', 'Un lado entero se levanta en una mañana.'] },
    { id: 'wired', t: ['carries electricity inside', 'lleva la electricidad por dentro'], v: 0.8, w: 0.9, on: ['wall', 'fence', 'low'], tags: ['machine', 'smart'], say: ['The cables go inside, where nobody cuts them.', 'Los cables van por dentro, donde nadie los corta.'] }, { id: 'glow', t: ['gives a little light', 'da un poco de luz'], v: 0.5, w: 0.7, tags: ['holy', 'space', 'fungus', 'sun'], say: ['At night one finds the way by it.', 'De noche sirve de guía.'] },
    { id: 'light', t: ['lets the light through', 'deja pasar la luz'], v: 0.5, w: 0.8, on: ['wall'], tags: ['sun', 'plant', 'space'], say: ['The light of one side is seen on the other.', 'La luz de un lado se ve en el otro.'] }, { id: 'slits', t: ['one can shoot through it (air and cold get through too)', 'se puede disparar a través (también pasan el aire y el frío)'], v: 1, w: 0.8, on: ['wall'], tags: ['fierce', 'smart'], say: ['It has gaps as wide as a barrel, and the wind comes in through them.', 'Tiene huecos del ancho de un cañón, y por ellos entra el viento.'] },
    { id: 'cover', t: ['covers more', 'cubre más'], v: 0.7, w: 1, on: ['fence', 'low'], cover: 0.15, tags: ['strong', 'fierce'], say: ['Only the eyes show over it.', 'Por encima solo asoman los ojos.'] }, { id: 'step', t: ['people get over it without losing time', 'se pasa por encima sin perder tiempo'], v: 0.6, w: 0.6, on: ['fence', 'low'], path: 0.3, not: ['tangle'], tags: ['fast', 'small'], say: ['There is always a place to put a foot.', 'Siempre hay dónde apoyar el pie.'] },
  ],
  WEAK: [
    { id: 'frail', t: ['breaks easily', 'se rompe con facilidad'], v: 0.8, w: 1, hp: 0.45, tags: ['small', 'poor'], say: ['A good kick is enough.', 'Basta una buena patada.'] }, { id: 'burns', t: ['burns very easily', 'arde con mucha facilidad'], v: 0.5, w: 0.9, flam: 1.8, tags: ['wood', 'fire', 'plant'], say: ['One spark runs along all of it.', 'Una chispa lo recorre entero.'] },
    { id: 'ugly', t: ['ugly', 'feo'], v: 0.4, w: 1, beauty: -5, tags: ['scary', 'rusty', 'alien'], say: ['It is better not to look at it.', 'Es mejor no mirarlo.'] }, { id: 'slow', t: ['takes long to build', 'tarda mucho en construirse'], v: 0.5, w: 1, work: 2.6, tags: ['old', 'royal', 'stone'], say: ['Every piece is fitted by hand.', 'Cada pieza se encaja a mano.'] },
    { id: 'dear', t: ['needs a lot of material', 'necesita mucho material'], v: 0.6, w: 1, k: 2, tags: ['royal', 'strong'], say: ['It eats the store in one afternoon.', 'Vacía el almacén en una tarde.'] }, { id: 'noroof', t: ['does not hold the roof', 'no sostiene el techo'], v: 0.8, w: 0.6, on: ['wall'], tags: ['poor', 'small'], say: ['Do not trust it with a roof.', 'No le confíes un techo.'] },
    { id: 'tangle', t: ['very slow to get over', 'muy lento de saltar'], v: 0.3, w: 0.8, on: ['fence', 'low'], path: 1.9, tags: ['fierce', 'plant'], say: ['It catches on the clothes.', 'Se engancha en la ropa.'] },
  ],
  what: (res) => WRK.by(JOIN.WHAT, res.what?.id) || JOIN.WHAT[0], forms: (is) => KIT.get('joined').places[0].kinds.filter(k => k.is === is), on: (q, res) => !q.on || q.on.includes(JOIN.what(res).id),
  sides: (res) => [...(res.good || []).map(i => WRK.by(JOIN.GOOD, i)), ...(res.weak || []).map(i => WRK.by(JOIN.WEAK, i))].filter(q => q && JOIN.on(q, res)),
  num(res) {
    const W = JOIN.what(res), S = JOIN.sides(res), own = res.what?.own || {}, mul = (k) => S.reduce((a, s) => a * (s[k] || 1), 1), last = (k, d) => S.reduce((a, s) => s[k] !== undefined ? s[k] : a, d), stuff = W.paint ? WRK.by(JOIN.STUFF, 'paint') : WRK.by(JOIN.STUFF, res.stuff?.id) || JOIN.STUFF[0], has = (i) => S.some(s => s.id === i), form = res.art?.form?.k;
    const o = { W, S, stuff, has, hp: Math.max(1, Math.round(own.hp ?? W.hp * mul('hp'))), cost: Math.max(1, Math.round(own.cost ?? W.cost * mul('k'))), work: Math.max(1, Math.round(own.work ?? W.work * mul('work'))), beauty: last('beauty', W.id === 'low' ? -3 : W.id === 'cable' ? -2 : 0), flam: last('flam', stuff.cats ? 1 : /^Blocks|^Jade/.test(res.stuff?.mat || JOIN.MAT[form] || '') ? 0 : /WoodLog|Cloth/.test(res.stuff?.mat || JOIN.MAT[form] || '') ? 1 : 0.2) };
    o.fill = W.id === 'wall' ? (has('slits') ? 0.75 : 1) : W.id === 'fence' ? WRK.r2(0.25 + (has('cover') ? 0.15 : 0)) : W.id === 'low' ? WRK.r2(0.55 + (has('cover') ? 0.13 : 0)) : 0; o.path = Math.round((W.id === 'fence' ? 80 : W.id === 'low' ? 42 : 0) * mul('path')); o.mat = res.stuff?.mat || JOIN.MAT[form] || 'Steel'; o.power = W.power || has('wired'); o.joins = WRK.by(JOIN.JOINS, res.joins?.id) || JOIN.JOINS[0]; return o;
  },
  // ------------------------------------------------------------------------------------------------ rolling
  dye(res, c) { const kit = KIT.get('joined'), pale = JOIN.num(res).stuff.cats ? [0] : JOIN.PALE[res.art.form.k] || [2], now = kit.palettes.findIndex(p => Builder.tx(p.t) === Builder.tx(res.art.colour?.name || [''])); if (JOIN.num(res).stuff.cats ? now !== 0 : now === 0 && pale[0] !== 0 || now < 0 && !res.art.colour?.c) res.art.colour = SLIB.colour(kit, c ? c.pick(pale) : pale[0]); },
  rollArt(c) {
    const W = JOIN.what(c.res), l = JOIN.forms(W.is).filter(f => W.id === 'cable' ? f.id === 'cable' : W.id === 'line' ? f.id !== 'cable' : true), f = c.pick(l.filter(k => !k.odd || c.strange >= k.odd), k => (k.w ?? 1) * WRK.fit(c, k.tags)), art = WRK.rollArt(c, 'joined', {}, { form: { k: f.id, p: KIT.params(f, c) } });
    art.colour = SLIB.colour(KIT.get('joined'), JOIN.num(c.res).stuff.cats ? 0 : c.pick(JOIN.PALE[f.id] || [2])); return art;
  },
  // what must agree: the shape with what it is, the colours with the material
  suit(res) {
    if (!res.art) return; const W = JOIN.what(res), l = JOIN.forms(W.is), ok = (id) => l.some(k => k.id === id) && (W.id !== 'cable' || id === 'cable') && (W.id !== 'line' || id !== 'cable'); if (!ok(res.art.form?.k) && !res.art.form?.mine) { const f = l.find(k => ok(k.id)); res.art.form = { k: f.id, p: SLIB.mid(f) }; delete res.art._docs; res.art.colour = SLIB.colour(KIT.get('joined'), JOIN.num(res).stuff.cats ? 0 : (JOIN.PALE[f.id] || [2])[0]); }
    for (const k of ['good', 'weak']) if (res[k]) res[k] = res[k].filter(i => JOIN.on(WRK.by(JOIN[k.toUpperCase()], i), res)); if (W.paint && res.stuff?.id !== 'paint') res.stuff = { id: 'paint' }; JOIN.dye(res);
  },
  text(c) { const o = JOIN.num(c.res); return WRK.tell(c, 'joined', [o.W.say, ...o.S.slice(0, 2).map(s => s.say)]); },
  // ------------------------------------------------------------------------------------------------ the window
  facts(res) {
    const o = JOIN.num(res), tx = WRK.tx, g = JOIN.what(res); return [[tx('It joins', 'Se une'), Builder.tx(o.joins.t)], [tx('Endures', 'Aguanta'), tx(`${o.hp} (the game's, ${g.hp})`, `${o.hp} (el del juego, ${g.hp})`)], [tx('Covers', 'Cubre'), o.fill && o.fill < 1 ? Math.round(o.fill * 100) + ' %' : null],
      [tx('To get over it', 'Saltarlo'), o.path ? tx(`${o.path} (the game's fence, 80)`, `${o.path} (la valla del juego, 80)`) : null], [tx('Costs', 'Cuesta'), o.stuff.cats ? `${o.cost} ${tx('of', 'de')} ${Builder.tx(o.stuff.t).replace(/^(only|solo) /, '')}` : WRK.costText({ [o.mat]: o.cost })], [tx('Carries electricity', 'Lleva electricidad'), o.power ? tx('yes', 'sí') : null]];
  },
  head(res) { const h = el('div', 'sprhead'), f = el('div', 'crefacts'), p = el('div', 'sprpics'), [W, H] = MAKER.room(); h.style.background = SPR.ground; p.appendChild(WALL.show(res.art, {}, Math.round(Math.min(W - 14, H * 0.75, 420)), 'mk#join#pic')); h.appendChild(p); f.dataset.key = 'mk#join#facts'; for (const [k, v] of JOIN.facts(res)) if (v) { const d = el('div', 'small'); d.append(el('b', '', k + ' '), String(v)); f.appendChild(d); } h.appendChild(f); return h; },
  recipe() {
    const tx = WRK.tx, num = (c) => JOIN.num(c.res), key = 'join';
    return {
      id: 'joined', icon: '🧱', t: ['Walls, fences and pipes', 'Muros, vallas y tuberías'], d: ['A wall, a fence, a palisade, a hedge, sandbags, a pipe, a cable… You design one piece and the Studio draws all its joints: corners, crossings and ends.', 'Un muro, una valla, una empalizada, un seto, sacos terreros, una tubería, un cable… Diseñas una pieza y el Studio dibuja todas sus uniones: esquinas, cruces y puntas.'],
      options: [{ id: 'what', t: ['What', 'Qué'], def: '', values: [['', ['any', 'cualquiera']], ...JOIN.WHAT.map(z => [z.id, [z.t[0].split(' (')[0], z.t[1].split(' (')[0]]])] }],
      head: (res) => JOIN.head(res), title: (res) => res.name?.[WRK.lang()] || '?', after: (st) => JOIN.suit(st.res),
      lines: [
        WRK.one(key, 'what', ['What it is', 'Qué es'], JOIN.WHAT, { w: (q, c) => c.opt.what ? (q.id === c.opt.what ? 1 : 0) : 1, more: (v, c, set) => WRK.numbers(key, [['hp', 'endures', 'aguanta'], ['cost', 'material', 'material'], ['work', 'work to build', 'trabajo de construirlo']], num(c), v.own || {}, (n) => set({ ...v, own: n })) }),
        WRK.one(key, 'joins', ['What it joins with', 'Con qué se une'], JOIN.JOINS),
        WRK.one(key, 'stuff', ['Made of', 'Hecho de'], JOIN.STUFF, { ok: (q, c) => !JOIN.what(c.res).paint || q.id === 'paint', more: (v, c, set) => { const b = el('div', 'whrow'), o = num(c); if (o.stuff.cats) return b; const i = StudioEventsUI.defInput('ThingDef', o.mat, (n) => n && set({ ...v, mat: n })); i.dataset.key = 'mk#join#mat'; b.append(el('span', 'small', tx('of', 'de')), i); return b; } }),
        WRK.art(key, 'joined', (c) => JOIN.rollArt(c), ['form', 'top', 'post', 'mark']),
        WRK.many(key, 'good', ['Good sides', 'Lados buenos'], JOIN.GOOD, '＋', { ok: (q, c) => JOIN.on(q, c.res), roll: (c) => WRK.rollMany(c, JOIN.GOOD, c.chance(0.5 + c.strange * 0.3) ? 1 : 0, q => JOIN.on(q, c.res)) }),
        WRK.many(key, 'weak', ['Weak sides', 'Puntos débiles'], JOIN.WEAK, '－', { ok: (q, c) => JOIN.on(q, c.res), roll: (c) => { const G = (c.res.good || []).map(i => WRK.by(JOIN.GOOD, i)); return G.length ? WRK.rollWeak(c, JOIN.WEAK, G, q => JOIN.on(q, c.res)) : []; } }),
        WRK.name(key, (c) => WRK.rollName(c, c.pick(JOIN.what(c.res).noun))), WRK.text(key, (c) => JOIN.text(c)),
      ],
      points: (res) => { const S = JOIN.sides(res), sum = (l) => WRK.r1((l || []).reduce((a, i) => a + (S.find(s => s.id === i)?.v || 0), 0)), good = sum(res.good), bad = sum(res.weak); return { good, bad, cls: good > bad + 1.2 ? 'bad' : '', text: good > bad + 1.2 ? tx('better than the ones of the game for the same price: add a weak side', 'mejor que los del juego por el mismo precio: añade un punto débil') : tx('close to the ones of the game', 'parecido a los del juego') }; },
      card: (res) => { const d = el('div'), g = el('div', 'guncard'); g.append(WALL.show(res.art, {}, 150, 'mk#join#card', ['###.', '#.##', '###.'])); d.append(el('b', '', res.name[WRK.lang()]), g, el('div', 'small dim', Builder.tx(JOIN.what(res).t).split(' (')[0])); return d; },
      make: (res, st) => JOIN.make(res, st),
    };
  },
  // ------------------------------------------------------------------------------------------------ writing it
  FLAGS: { wall: ['Wall', 'Rock'], fence: ['Fences'], low: ['Barricades'], line: null, cable: ['PowerConduit'] },
  /** A group of joints that no card of the project uses yet (the first three are the families). */
  async free() { const files = [...new Set((Overview.nodes || []).map(n => n.file).filter(Boolean))], used = new Set(); for (const f of files) for (const m of (await api.read(f).catch(() => '')).matchAll(/<li>Custom(\d+)<\/li>/g)) used.add(+m[1]); for (let i = 4; i <= 10; i++) if (!used.has(i)) return 'Custom' + i; return 'Custom10'; },
  async flags(o) { return o.joins.flag ? [o.joins.flag] : o.joins.id === 'own' || !JOIN.FLAGS[o.W.id] ? [await JOIN.free()] : JOIN.FLAGS[o.W.id]; },
  asym: () => `\n      <asymmetricLink>\n        <linkFlags>\n          <li>Wall</li>\n          <li>Rock</li>\n        </linkFlags>\n        <linkToDoors>true</linkToDoors>\n      </asymmetricLink>`,
  xml(dn, res, o, w, flags) {
    const e = Builder.xmlEsc, id = o.W.id, wall = id === 'wall', C = [], link = wall ? w.link : id === 'fence' && o.joins.id === 'game' ? 'Asymmetric' : id === 'cable' && o.joins.id === 'game' ? 'Transmitter' : 'Basic', floor = id === 'line' || id === 'cable';
    if (o.power) C.push('      <li Class="CompProperties_Power">\n        <compClass>CompPowerTransmitter</compClass>\n        <transmitsPower>true</transmitsPower>\n      </li>'); if (o.has('glow')) C.push(WRK.glow(3, res.art.colour?.c?.accent));
    const cats = o.stuff.cats, tag = wall || id === 'fence' ? 'Wall' : id === 'low' ? 'Barricade' : id === 'cable' ? 'Conduit' : dn;
    return `  <ThingDef${wall ? ' ParentName="Wall"' : ' ParentName="BuildingBase"'}>
    <defName>${dn}</defName>
    <label>${e(res.name.en)}</label>
    <description>${e(res.text.en)}</description>
    <thingClass>Building</thingClass>
    <category>Building</category>${wall ? '' : `\n    <replaceTags>\n      <li>${tag}</li>\n    </replaceTags>`}
    <graphicData${wall ? ' Inherit="False"' : ''}>
      <texPath>${w.tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>${w.own ? '\n      <shaderType>CutoutComplex</shaderType>' : ''}
      <linkType>${link}</linkType>
      <linkFlags>
${WRK.li(flags, '        ')}
      </linkFlags>${link === 'Asymmetric' ? JOIN.asym() : ''}${wall ? `\n      <damageData>\n${['cornerTL', 'cornerTR', 'cornerBL', 'cornerBR'].map(k => `        <${k}>Damage/Corner</${k}>`).join('\n')}\n${['edgeTop', 'edgeBot', 'edgeLeft', 'edgeRight'].map(k => `        <${k}>Damage/Edge</${k}>`).join('\n')}\n      </damageData>` : `\n      <damageData>\n        <rect>(0.3,0.2,0.4,0.6)</rect>\n      </damageData>`}
    </graphicData>
    <uiIconPath>${w.icon}</uiIconPath>${wall ? '\n    <uiIconPathsStuff Inherit="False" />' : ''}
    <uiIconScale>1.2</uiIconScale>
    <altitudeLayer>${floor ? 'Conduits' : 'Building'}</altitudeLayer>
    <passability>${wall ? 'Impassable' : floor ? 'Standable' : 'PassThroughOnly'}</passability>${o.path ? `\n    <pathCost>${o.path}</pathCost>${id === 'low' ? '\n    <pathCostIgnoreRepeat>true</pathCostIgnoreRepeat>' : ''}` : ''}
    <fillPercent>${o.fill}</fillPercent>${wall ? `${o.has('light') || o.has('slits') ? '\n    <blockLight>false</blockLight>' : ''}${o.has('slits') ? '\n    <coversFloor>false</coversFloor>\n    <disableImpassableShotOverConfigError>true</disableImpassableShotOverConfigError>' : ''}${o.has('noroof') ? '\n    <holdsRoof>false</holdsRoof>' : ''}` : `${id === 'low' ? '\n    <castEdgeShadows>true</castEdgeShadows>\n    <staticSunShadowHeight>0.2</staticSunShadowHeight>' : ''}${floor ? `\n    <drawerType>MapMeshOnly</drawerType>\n    <clearBuildingArea>false</clearBuildingArea>` : '\n    <canOverlapZones>false</canOverlapZones>\n    <fertility>0</fertility>'}
    <rotatable>false</rotatable>
    <selectable>true</selectable>
    <neverMultiSelect>true</neverMultiSelect>
    <drawStyleCategory>${floor ? 'Conduits' : 'Defenses'}</drawStyleCategory>
    <leaveResourcesWhenKilled>false</leaveResourcesWhenKilled>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>${cats && id !== 'fence' && !floor ? '\n    <useStuffTerrainAffordance>true</useStuffTerrainAffordance>' : ''}
    <designationCategory>${id === 'low' ? 'Security' : id === 'cable' ? 'Power' : 'Structure'}</designationCategory>`}
    <uiOrder>${wall ? 2001 : id === 'fence' ? 2021 : id === 'low' ? 11 : id === 'cable' ? 2001 : 2100}</uiOrder>
    <statBases>
      <MaxHitPoints>${o.hp}</MaxHitPoints>
      <WorkToBuild>${o.work}</WorkToBuild>
      <Flammability>${o.flam}</Flammability>${o.beauty ? `\n      <Beauty>${o.beauty}</Beauty>` : ''}
    </statBases>
    ${cats ? `<stuffCategories${wall ? ' Inherit="False"' : ''}>\n${WRK.li(cats, '      ')}\n    </stuffCategories>\n    <costStuffCount>${o.cost}</costStuffCount>` : `${wall ? '<stuffCategories Inherit="False" />\n    <costStuffCount>0</costStuffCount>\n    <useStuffTerrainAffordance>false</useStuffTerrainAffordance>\n    ' : ''}<costList>\n${WRK.rows({ [o.mat]: o.cost }, '      ')}\n    </costList>`}${id === 'cable' || o.power ? '\n    <researchPrerequisites>\n      <li>Electricity</li>\n    </researchPrerequisites>' : ''}
    <building>
      <isInert>true</isInert>${wall ? `\n      <blueprintGraphicData IsNull="True" />${o.has('slits') ? '\n      <isStuffableAirtight>false</isStuffableAirtight>' : cats ? '' : '\n      <isAirtight>true</isAirtight>'}` : `\n      <ai_chillDestination>false</ai_chillDestination>${floor ? '\n      <isEdifice>false</isEdifice>\n      <canConstructInCorner>true</canConstructInCorner>' : '\n      <isFence>true</isFence>\n      <isPlaceOverableWall>true</isPlaceOverableWall>'}${id === 'cable' ? '\n      <isPowerConduit>true</isPowerConduit>' : ''}${id === 'fence' ? '\n      <ai_neverTrashThis>true</ai_neverTrashThis>\n      <relatedBuildCommands>\n        <li>PenMarker</li>\n        <li>FenceGate</li>\n      </relatedBuildCommands>' : ''}`}
      <paintable>true</paintable>
    </building>${C.length ? `\n    <comps>\n${C.join('\n')}\n    </comps>` : ''}${id === 'cable' ? '\n    <placeWorkers>\n      <li>PlaceWorker_Conduit</li>\n    </placeWorkers>' : ''}
  </ThingDef>`;
  },
  async make(res, st) {
    const P = await Builder.prefix(), o = JOIN.num(res), name = WRK.names(P), dn = name(Builder.camel(res.name.en)), short = dn.slice(P.length + 1), kit = KIT.get('joined'), s = await SPR.save(kit, res.art, {}, `Things/${P}/Linked/${short}`, { seed: st.seed, theme: st.theme, strange: st.strange });
    const w = { tex: s.tex, own: s.own, icon: s.set.find(x => x[0] === 'uiIconPath')[1], link: s.set.find(x => x[0] === 'graphicData/linkType')[1] };
    return WRK.write('Walls', [JOIN.xml(dn, res, o, w, await JOIN.flags(o))], { [dn + '.label']: res.name.es, [dn + '.description']: res.text.es }, dn);
  },
};
MAKER.recipes.push(JOIN.recipe());

// ---------------------------------------------------------------------------------------------------- the card of any building
window.BUILD_SPECIALS.joins = {
  TYPES: [['None', ['with nothing', 'con nada']], ['Basic', ['on its four sides', 'por sus cuatro lados']], ['CornerFiller', ['like a wall (it also fills the holes between four)', 'como un muro (rellena además el hueco entre cuatro)']], ['Asymmetric', ['like a fence (it reaches the walls, but the walls ignore it)', 'como una valla (llega a los muros, pero ellos no la notan)']], ['Transmitter', ['like a power cable (with everything that carries electricity)', 'como un cable (con todo lo que lleva electricidad)']]],
  GROUPS: [['Wall', ['walls', 'muros']], ['Rock', ['the rock of the mountain', 'la roca de la montaña']], ['Fences', ['fences', 'vallas']], ['Barricades', ['barricades', 'barricadas']], ['Sandbags', ['sandbags', 'sacos terreros']], ['PowerConduit', ['power cables', 'cables']], ['MapEdge', ['the edge of the map', 'el borde del mapa']], ...Array.from({ length: 10 }, (_, i) => ['Custom' + (i + 1), i < 3 ? [`my family ${i + 1}`, `mi familia ${i + 1}`] : [`own group ${i + 1}`, `grupo propio ${i + 1}`]])],
  val: (p) => { const q = Builder.desc && Builder.view.find(Builder.desc.root, p); return (q ? (q.present ? q.value : q.inherited) : '') || ''; },
  type: () => window.BUILD_SPECIALS.joins.val('graphicData/linkType') || 'None', has: () => window.BUILD_SPECIALS.joins.type() !== 'None',
  flags() { const g = PX.child(PX.el(), 'graphicData'), f = g && PX.child(g, 'linkFlags'); return f ? PX.kids(f).map(x => x.textContent.trim()) : []; },
  async add() {
    // a sheet of joints at once: with the picture it had it would look broken until somebody drew one
    const f = await JOIN.free(), pic = []; if (!/_Atlas$/.test(window.BUILD_SPECIALS.joins.val('graphicData/texPath'))) { const r = MAKER.recipes.find(x => x.make && x.id === JOIN.recipe().id), st = Object.assign(MAKER.blank(r), { strange: 0 }); MAKER.roll(r, st); const P = await Builder.prefix(), w = await SPR.save(KIT.get('joined'), st.res.art, {}, `Things/${P}/Linked/${Builder.node.defName.replace(P + '_', '')}`, { seed: st.seed, theme: '', strange: 0 }); pic.push({ op: 'set', path: 'graphicData/texPath', value: w.tex }, { op: 'set', path: 'uiIconPath', value: w.tex.replace(/_Atlas$/, '_MenuIcon') }); }
    await Builder.edit([...pic, { op: 'set', path: 'graphicData/graphicClass', value: 'Graphic_Single' }, { op: 'set', path: 'graphicData/linkType', value: 'Basic' }, { op: 'addItem', path: 'graphicData/linkFlags', value: f }, { op: 'set', path: 'rotatable', value: 'false' }]); await SPR.forCard('joined', !pic.length); },
  render(card) {
    const me = window.BUILD_SPECIALS.joins, tx = WRK.tx, r = el('div', 'whrow'), t = me.type(), F = me.flags();
    r.append(el('span', 'small', tx('It joins', 'Se une')), PX.sel(me.TYPES.map(([k, n]) => [k, Builder.tx(n)]), t, 'jn#type', (n) => { const g = PX.child(PX.el(), 'graphicData'), was = g && PX.child(g, 'asymmetricLink'), ops = [{ op: 'set', path: 'graphicData/linkType', value: n }]; if (n === 'Asymmetric' && !was) ops.push({ op: 'addItem', path: 'graphicData/asymmetricLink/linkFlags', value: 'Wall' }, { op: 'addItem', path: 'graphicData/asymmetricLink/linkFlags', value: 'Rock' }, { op: 'set', path: 'graphicData/asymmetricLink/linkToDoors', value: 'true' }); if (n !== 'Asymmetric' && was) ops.push({ op: 'remove', path: 'graphicData/asymmetricLink' }); Builder.edit(ops); })); card.appendChild(r);
    if (F.length || !me.val('graphicData/linkFlags')) { card.appendChild(el('div', 'small', tx('It belongs to these groups, and joins with whatever shares one of them:', 'Es de estos grupos, y se une con todo lo que comparta alguno:'))); const c = el('div', 'bchips'); for (const [k, n] of me.GROUPS) { const on = F.includes(k), b = el('button', 'mini' + (on ? ' active' : ''), Builder.tx(n)); b.dataset.key = 'jn#g#' + k; b.onclick = () => Builder.edit([on ? { op: 'remove', path: `graphicData/linkFlags/li[${F.indexOf(k)}]` } : { op: 'addItem', path: 'graphicData/linkFlags', value: k }]); c.appendChild(b); } card.appendChild(c); }
    const b = el('button', 'mini', '🧱 ' + tx('Draw its joints with shapes', 'Dibujar sus uniones con formas')); b.dataset.key = 'jn#draw'; b.onclick = () => SPR.forCard('joined', !/_Atlas$/.test(me.val('graphicData/texPath'))); card.appendChild(b);
    PX.help(card, tx('What joins needs one sheet with 16 drawings (corners, crossings, ends): the button makes it from a single piece. With an ordinary picture it would look cut into pieces.', 'Lo que se une necesita una hoja con 16 dibujos (esquinas, cruces, puntas): el botón la hace a partir de una sola pieza. Con una imagen normal se vería cortado en trozos.'));
  },
};
window.BUILD_CAPS.push({ id: 'joins', g: 'comps', special: 'joins', t: ['It joins with its neighbours (like walls, fences or pipes)', 'Se une con sus vecinos (como los muros, las vallas o las tuberías)'], kinds: ['building'] });
