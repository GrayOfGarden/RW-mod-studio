// ARMORY, FUEL AND ROADS in the builder (runtime: brain/data/studioevents/Armory.cs, Fuel.cs, VehicleRoads.cs, Machines.cs).
//  - "＋ Add" -> Turrets and projectiles: a projectile that does anything, a laser gun, turrets (automatic, mounted - someone
//    sits at it -, energy / laser, cannon, grenade launcher, flamer).
//  - 💥 "What the projectile does" (every projectile): its own hit + a list with ＋ of everything a hit can do (damage of
//    any kind, a hediff, a mood, a gene, fire, an explosion, something appears, stun, push, pull, teleport, heal...).
//  - ✈ "How it flies": speed, arc, instant, through everything in its path (a laser), how many, walls, full range,
//    a trail, a beam line.
//  - 🎯 "What the turret shoots": its projectile (any: the game's, a mod's or yours), range, burst, cooldown, someone sits
//    at it, power.
//  - ⛽ "Its fuel, item by item" (vehicles, machines, turrets): 100 % = N, how long a full tank lasts, and the lines:
//    one item / a category ("any organ") / a material kind ("any metal"), each a fixed amount or value x multiplier.
//  - 🛣 "On the road" (vehicles): rides to far work by itself, caravans, enemies who arrive in it.
//  - 🧠 "One mind" (stasis capsule): mood, memories, family.
'use strict';

window.BUILD_CATS.push({ id: 'defense', icon: '🛡', t: ['Turrets and projectiles', 'Torretas y proyectiles'] });

const AR = {
  el: () => BodyNodes.defElement(),
  kids: (e) => WhenUI.kids(e), val: (e, n) => WhenUI.val(e, n), child: (e, n) => WhenUI.child(e, n),
  set: (p, v) => WhenUI.set(p, v),
  compIndex(e, cls) { return AR.kids(AR.child(e, 'comps')).findIndex(c => new RegExp(cls + '$').test(c.getAttribute('Class') || '') || AR.val(c, 'compClass') === cls); },
  num(val, ph, key, onCh, w) { const n = el('input'); n.type = 'number'; n.step = 'any'; n.style.width = w || '70px'; n.value = val ?? ''; n.placeholder = ph ?? ''; n.dataset.key = key; n.onchange = () => onCh(n.value); return n; },
  check(on, key, onCh) { const c = el('input'); c.type = 'checkbox'; c.checked = !!on; c.dataset.key = key; c.onchange = () => onCh(c.checked); return c; },
  sel(opts, val, key, onCh) { const s = el('select'); s.dataset.key = key; for (const [v, l] of opts) s.appendChild(opt(v, l)); s.value = val; s.onchange = () => onCh(s.value); return s; },
  row(card, label, ...w) { const r = el('div', 'sefield'); r.appendChild(el('span', 'small selab', label)); for (const x of w) if (x) r.appendChild(typeof x === 'string' ? el('span', 'small dim', x) : x); card.appendChild(r); return r; },
  line(card, ...w) { const r = el('div', 'whrow'); for (const x of w) if (x) r.appendChild(typeof x === 'string' ? el('span', 'small dim', x) : x); card.appendChild(r); return r; },
  // another def of the project (a turret's gun): its file, its element
  async other(defName) {
    const n = (Overview.nodes || []).find(x => x.defName === defName);
    if (!n) return null;
    const txt = await api.read(n.file);
    const doc = new DOMParser().parseFromString(txt, 'text/xml');
    const e = [...doc.getElementsByTagName('defName')].find(d => d.textContent.trim() === defName)?.parentElement;
    return e ? { node: n, el: e } : null;
  },
  // the closest it can shoot must stay below its range (else it can never shoot)
  minWarn(card, min, max, key) {
    const a = Number(min || 0), b = Number(max || 0);
    if (a > 0 && b > 0 && a >= b) { const w = el('div', 'small bad', t('gs.minTooBig', { min: a, max: b })); w.dataset.key = key; card.appendChild(w); }
    else if (a > 0) { const w = el('div', 'small dim', t('gs.minHelp', { min: a })); w.dataset.key = key; card.appendChild(w); }
  },
  async editOther(defName, ops) { const o = await AR.other(defName); if (!o) return; await FormView.applyToFile(o.node.file, defName, ops); await Builder.afterChange(Builder.node?.defName); },
};

// ================================================= 💥 what the projectile does =================================================
const PROJ = {
  // the ＋ menu: [group, [id, kind, preset fields]]
  MENU: [
    ['pr.g.damage', [['pen', 'Damage', { damage: 'Bullet', amount: '10', armorPenetration: '0.3' }], ['blunt', 'Damage', { damage: 'Blunt', amount: '10' }], ['cut', 'Damage', { damage: 'Cut', amount: '10' }], ['stab', 'Damage', { damage: 'Stab', amount: '10' }],
      ['burn', 'Damage', { damage: 'Burn', amount: '8' }], ['flame', 'Damage', { damage: 'Flame', amount: '8' }], ['frost', 'Damage', { damage: 'Frostbite', amount: '8' }], ['emp', 'Damage', { damage: 'EMP', amount: '20' }],
      ['stunDmg', 'Damage', { damage: 'Stun', amount: '20' }], ['anyDmg', 'Damage', { damage: 'Bomb', amount: '10' }]]],
    ['pr.g.health', [['Hediff', 'Hediff', { amount: '0.5' }], ['RemoveHediff', 'RemoveHediff', {}], ['Heal', 'Heal', { amount: '10' }], ['Kill', 'Kill', { chance: '0.05' }], ['Age', 'Age', { amount: '5' }]]],
    ['pr.g.mind', [['Mood', 'Mood', {}], ['MentalState', 'MentalState', { mentalState: 'Berserk' }], ['Need', 'Need', { need: 'Rest', amount: '-0.3' }], ['Skill', 'Skill', { skill: 'Shooting', amount: '500' }], ['Trait', 'Trait', { count: '0' }], ['JoinShooter', 'JoinShooter', { chance: '0.1' }]]],
    ['pr.g.body', [['Gene', 'Gene', {}]]],
    ['pr.g.place', [['Fire', 'Fire', { amount: '5' }], ['Explosion', 'Explosion', { radius: '2.9', damage: 'Bomb', amount: '20' }], ['Spawn', 'Spawn', { thing: 'Steel', count: '5' }], ['SpawnCreature', 'SpawnCreature', { pawnKind: 'Megascarab', count: '2' }],
      ['Gas', 'Gas', { gas: 'ToxGas', radius: '3' }], ['Filth', 'Filth', { thing: 'Filth_Blood', count: '4', radius: '2' }], ['Heat', 'Heat', { amount: '30' }], ['Flash', 'Flash', { radius: '2' }]]],
    ['pr.g.move', [['Stun', 'Stun', { amount: '3' }], ['Push', 'Push', { amount: '3' }], ['Pull', 'Pull', { amount: '3' }], ['Teleport', 'Teleport', { radius: '8' }]]],
  ],
  // the fields each kind shows: [field, type] (def types pick defs; n = a number with its own hint)
  FIELDS: {
    Damage: [['damage', 'DamageDef'], ['amount', 'n'], ['armorPenetration', 'n']], Hediff: [['hediff', 'HediffDef'], ['amount', 'n'], ['part', 'BodyPartDef']], Mood: [['thought', 'ThoughtDef']],
    Gene: [['gene', 'GeneDef'], ['xenogene', 'b']], Fire: [['amount', 'n']], Explosion: [['radius', 'n'], ['damage', 'DamageDef'], ['amount', 'n']], Spawn: [['thing', 'ThingDef'], ['count', 'n']],
    SpawnCreature: [['pawnKind', 'PawnKindDef'], ['count', 'n'], ['hostileCreature', 'b']], Gas: [['gas', 'gas'], ['radius', 'n']], Filth: [['thing', 'ThingDef'], ['count', 'n'], ['radius', 'n']],
    Stun: [['amount', 'n']], Push: [['amount', 'n']], Pull: [['amount', 'n']], Teleport: [['radius', 'n']], MentalState: [['mentalState', 'MentalStateDef']], Heal: [['amount', 'n']],
    Need: [['need', 'NeedDef'], ['amount', 'n']], RemoveHediff: [['hediff', 'HediffDef']], Skill: [['skill', 'SkillDef'], ['amount', 'n']], Trait: [['trait', 'TraitDef'], ['count', 'n']],
    Age: [['amount', 'n']], JoinShooter: [], Kill: [], Heat: [['amount', 'n']], Flash: [['radius', 'n']],
  },
  WHO: ['Anyone', 'People', 'Animals', 'Mechs', 'Enemies', 'Friends', 'Things'],
  GAS: ['BlindSmoke', 'ToxGas', 'RotStink', 'DeadlifeDust'],
  TRAIL: ['None', 'Smoke', 'Fire', 'Sparks', 'Glow', 'Filth', 'Gas'],
  extIdx: (e) => WhenUI.extIndex(e, 'ModExtension_StudioProjectile'),
  fl(kind, f) { const a = 'pr.f.' + kind + '.' + f, v = t(a); return v === a ? t('pr.f.' + f) : v; },
  isOurs: (e) => /\.Projectile_Studio$/.test(AR.val(e, 'thingClass') || ''),
  // makes it a Studio projectile (class + extension) and adds `more` ops; then builds the mod's DLL
  async ensure(more) {
    const e = AR.el(); const ns = await StudioEventsUI.namespace();
    const ops = [];
    if (!PROJ.isOurs(e)) ops.push({ op: 'set', path: 'thingClass', value: ns + '.Projectile_Studio' });
    let base;
    const k = PROJ.extIdx(e);
    if (k < 0) { ops.push({ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioProjectile' }); base = 'modExtensions/li[last]/'; }
    else base = `modExtensions/li[${k}]/`;
    ops.push(...more(base));
    const boom = AR.val(e, 'thingClass') === 'Projectile_Explosive', r = await Builder.edit(ops);
    if (boom) await Builder.forcedMiss(false);   // only the game's own exploding class wants the gun to miss a little
    if (!PROJ.isOurs(e)) await StudioEventsUI.build();
    return r;
  },
  async addEffect(id) {
    const it = PROJ.MENU.flatMap(g => g[1]).find(x => x[0] === id); if (!it) return;
    const [, kind, preset] = it;
    return PROJ.ensure((b) => { const o = [{ op: 'addItem', path: b + 'effects', value: '' }, { op: 'set', path: b + 'effects/li[last]/kind', value: kind }]; for (const [f, v] of Object.entries(preset)) o.push({ op: 'set', path: b + 'effects/li[last]/' + f, value: v }); return o; });
  },
  doesCard(card) {
    const e = AR.el();
    // its own hit (the game's bullet part)
    const pr = AR.child(e, 'projectile');
    const dmg = StudioEventsUI.defInput('DamageDef', AR.val(pr, 'damageDef') || '', (v) => AR.set('projectile/damageDef', v)); dmg.dataset.key = 'pr#own#damage';
    AR.row(card, t('pr.own'), dmg, AR.num(AR.val(pr, 'damageAmountBase'), '10', 'pr#own#amount', (v) => AR.set('projectile/damageAmountBase', v)), t('pr.amount'),
      AR.num(AR.val(pr, 'armorPenetrationBase'), '0.15', 'pr#own#ap', (v) => AR.set('projectile/armorPenetrationBase', v)), t('pr.ap'));
    const k = PROJ.extIdx(e);
    const x = k >= 0 ? AR.kids(AR.child(e, 'modExtensions'))[k] : null;
    if (x && !PROJ.isOurs(e)) {
      const fix = el('button', 'mini', t('pr.fix')); fix.dataset.key = 'pr#fix';
      fix.onclick = () => PROJ.ensure(() => []);
      AR.line(card, t('pr.notOurs'), fix);
    }
    const P = `modExtensions/li[${k}]/`;
    AR.kids(AR.child(x, 'effects')).forEach((li, i) => {
      const kind = AR.val(li, 'kind') || 'Damage';
      const E = `${P}effects/li[${i}]/`;
      const r = el('div', 'whrow prrow');
      r.appendChild(el('b', 'small', t('pr.k.' + kind)));
      for (const [f, type] of PROJ.FIELDS[kind] || []) {
        if (type === 'n') { r.append(el('span', 'small dim', PROJ.fl(kind, f)), AR.num(AR.val(li, f), '', `pr#${f}#${i}`, (v) => AR.set(E + f, v))); continue; }
        if (type === 'b') { const l = el('label', 'small'); l.append(AR.check(AR.val(li, f) === 'true', `pr#${f}#${i}`, (on) => AR.set(E + f, on ? 'true' : 'false')), t('pr.f.' + f)); r.appendChild(l); continue; }
        if (type === 'gas') { r.appendChild(AR.sel(PROJ.GAS.map(g => [g, t('pr.gas.' + g)]), AR.val(li, f) || 'BlindSmoke', `pr#gas#${i}`, (v) => AR.set(E + f, v))); continue; }
        const w = StudioEventsUI.defInput(type, AR.val(li, f) || '', (v) => AR.set(E + f, v)); w.dataset.key = `pr#${f}#${i}`; r.appendChild(w);
      }
      r.append(el('span', 'small dim', t('pr.chance')), AR.num(AR.val(li, 'chance'), '1', `pr#chance#${i}`, (v) => AR.set(E + 'chance', v), '55px'));
      r.appendChild(AR.sel(PROJ.WHO.map(w => [w, t('pr.who.' + w)]), AR.val(li, 'who') || 'Anyone', `pr#who#${i}`, (v) => AR.set(E + 'who', v === 'Anyone' ? '' : v)));
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `pr#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `${P}effects/li[${i}]` }]);
      r.appendChild(del);
      card.appendChild(r);
    });
    // ＋ what else it does
    const add = el('select'); add.dataset.key = 'pr#add';
    add.appendChild(opt('', t('pr.add')));
    for (const [g, items] of PROJ.MENU) { const og = document.createElement('optgroup'); og.label = t(g); for (const [id] of items) og.appendChild(opt(id, t('pr.m.' + id))); add.appendChild(og); }
    add.onchange = () => add.value && PROJ.addEffect(add.value);
    AR.row(card, '＋', add);
    card.appendChild(el('div', 'small dim', t('pr.help')));
  },

  // ✈ how it flies
  flightCard(card) {
    const e = AR.el(); const pr = AR.child(e, 'projectile');
    const k = PROJ.extIdx(e);
    const x = k >= 0 ? AR.kids(AR.child(e, 'modExtensions'))[k] : null;
    const P = `modExtensions/li[${k}]/`;
    // fields of the extension: written through ensure() when there is none yet
    const setX = (f, v) => k >= 0 && PROJ.isOurs(e) ? AR.set(P + f, v) : PROJ.ensure((b) => [v === '' || v == null ? { op: 'remove', path: b + f } : { op: 'set', path: b + f, value: String(v) }]);
    AR.row(card, t('pr.speed'), AR.num(AR.val(pr, 'speed'), '70', 'pr#speed', (v) => AR.set('projectile/speed', v)), t('pr.speedHelp'));
    AR.row(card, t('pr.arc'), AR.check(AR.val(pr, 'flyOverhead') === 'true', 'pr#arc', (on) => AR.set('projectile/flyOverhead', on ? 'true' : '')), t('pr.arcHelp'));
    AR.row(card, t('pr.instant'), AR.check(AR.val(x, 'instant') === 'true', 'pr#instant', (on) => setX('instant', on ? 'true' : '')), t('pr.instantHelp'));
    AR.row(card, t('pr.pierce'), AR.check(AR.val(x, 'pierce') === 'true', 'pr#pierce', (on) => setX('pierce', on ? 'true' : '')), t('pr.pierceHelp'));
    if (AR.val(x, 'pierce') === 'true') {
      AR.row(card, t('pr.maxHits'), AR.num(AR.val(x, 'maxHits'), '0', 'pr#maxHits', (v) => setX('maxHits', v)), t('pr.maxHitsHelp'));
      AR.row(card, t('pr.walls'), AR.check(AR.val(x, 'throughWalls') === 'true', 'pr#walls', (on) => setX('throughWalls', on ? 'true' : '')));
      AR.row(card, t('pr.friends'), AR.check(AR.val(x, 'hitFriends') === 'true', 'pr#friends', (on) => setX('hitFriends', on ? 'true' : '')));
    }
    AR.row(card, t('pr.fullRange'), AR.check(AR.val(x, 'fullRange') === 'true', 'pr#fullRange', (on) => setX('fullRange', on ? 'true' : '')), AR.num(AR.val(x, 'length'), t('pr.weaponRange'), 'pr#length', (v) => setX('length', v), '90px'));
    const tr = AR.val(x, 'trail') || 'None';
    AR.row(card, t('pr.trail'), AR.sel(PROJ.TRAIL.map(v => [v, t('pr.trail.' + v)]), tr, 'pr#trail', (v) => setX('trail', v === 'None' ? '' : v)),
      tr !== 'None' ? AR.num(AR.val(x, 'trailEvery'), '1', 'pr#trailEvery', (v) => setX('trailEvery', v)) : null, tr !== 'None' ? t('pr.trailEvery') : null);
    if (tr === 'Filth') { const w = StudioEventsUI.defInput('ThingDef', AR.val(x, 'trailFilth') || '', (v) => setX('trailFilth', v)); w.dataset.key = 'pr#trailFilth'; AR.row(card, t('pr.trailFilth'), w); }
    if (tr === 'Gas') AR.row(card, t('pr.trailGas'), AR.sel(PROJ.GAS.map(g => [g, t('pr.gas.' + g)]), AR.val(x, 'trailGas') || 'BlindSmoke', 'pr#trailGas', (v) => setX('trailGas', v)));
    // the beam line: a fleck of the mod (its own glowing picture in a colour)
    const beam = AR.val(x, 'beam');
    const col = el('input'); col.type = 'color'; col.value = '#ff3030'; col.dataset.key = 'pr#beamColor';
    const mk = el('button', 'mini', beam ? t('pr.beamRedo') : t('pr.beamMake')); mk.dataset.key = 'pr#beamMake';
    mk.onclick = async () => { const name = await PROJ.makeBeam(Builder.node.defName, col.value); await setX('beam', name); };
    const draw = el('button', 'mini', '🧩 ' + PX.tx('Draw it with shapes', 'Dibujarla con formas')); draw.dataset.key = 'pr#beamShapes'; draw.onclick = () => SHOT.rayCard(beam);
    const rm = beam ? el('button', 'mini fdel', '×') : null; if (rm) { rm.dataset.key = 'pr#beamDel'; rm.onclick = () => setX('beam', ''); }
    AR.row(card, t('pr.beam'), beam ? el('code', '', beam) : null, draw, col, mk, rm, beam ? AR.num(AR.val(x, 'beamWidth'), '1', 'pr#beamWidth', (v) => setX('beamWidth', v)) : null, beam ? t('pr.beamWidth') : null, beam ? AR.num(AR.val(x, 'beamPiece'), '0', 'pr#beamPiece', (v) => setX('beamPiece', +v > 0 ? v : '')) : null, beam ? PX.tx('its drawing repeats every … cells (0 = one drawing, stretched)', 'su dibujo se repite cada … casillas (0 = un solo dibujo, estirado)') : null);
    const pic = el('button', 'mini', t('pr.laserPic')); pic.dataset.key = 'pr#laserPic';
    pic.onclick = async () => { const P = await Builder.prefix(); const path = `Things/${P}/Projectiles/${Builder.node.defName}`; await VehicleArt.makeColored('laserBolt', path, col.value); await Builder.edit([{ op: 'set', path: 'graphicData/texPath', value: path }, { op: 'set', path: 'graphicData/shaderType', value: 'MoteGlow' }]); };
    AR.row(card, t('pr.look'), pic, t('pr.lookHelp'));
  },
  async makeBeam(defName, color) {
    const P = await Builder.prefix();
    const name = defName + '_Beam', path = `Things/${P}/Projectiles/${name}`;
    await VehicleArt.makeColored('beam', path, color);
    if (!(Overview.nodes || []).some(n => n.defName === name))
      await Builder.addDefs('Beams', [`  <FleckDef ParentName="FleckBase">\n    <defName>${name}</defName>\n    <graphicData>\n      <texPath>${path}</texPath>\n      <shaderType>MoteGlow</shaderType>\n      <renderInstanced>true</renderInstanced>\n    </graphicData>\n    <altitudeLayer>MoteOverhead</altitudeLayer>\n    <solidTime>0.05</solidTime>\n    <fadeOutTime>0.3</fadeOutTime>\n  </FleckDef>`]);
    return name;
  },
};

// ================================================== 🎯 what the turret shoots ==================================================
const TURRET = {
  gunOf: (e) => AR.val(AR.child(e, 'building'), 'turretGunDef'),
  turretCard(card) {
    const e = AR.el(); const gun = TURRET.gunOf(e);
    const b = AR.child(e, 'building');
    AR.row(card, t('tu.cooldown'), AR.num(AR.val(b, 'turretBurstCooldownTime'), '4.8', 'tu#cooldown', (v) => AR.set('building/turretBurstCooldownTime', v)), t('tu.seconds'));
    // someone sits at it (the game's mannable part + a place to stand)
    const mi = AR.compIndex(e, 'CompProperties_Mannable');
    AR.row(card, t('tu.manned'), AR.check(mi >= 0, 'tu#manned', (on) => Builder.edit(on
      ? [{ op: 'addItem', path: 'comps', cls: 'CompProperties_Mannable' }, { op: 'set', path: 'comps/li[last]/manWorkType', value: 'Violent' }, { op: 'set', path: 'hasInteractionCell', value: 'true' }, { op: 'set', path: 'interactionCellOffset', value: '(0,0,-1)' }]
      : [{ op: 'remove', path: `comps/li[${mi}]` }, { op: 'remove', path: 'hasInteractionCell' }, { op: 'remove', path: 'interactionCellOffset' }])), t('tu.mannedHelp'));
    const pi = AR.compIndex(e, 'CompPowerTrader');
    const pc = pi >= 0 ? AR.kids(AR.child(e, 'comps'))[pi] : null;
    AR.row(card, t('tu.power'), AR.check(pi >= 0, 'tu#power', (on) => Builder.edit(on
      ? [{ op: 'addItem', path: 'comps', cls: 'CompProperties_Power' }, { op: 'set', path: 'comps/li[last]/compClass', value: 'CompPowerTrader' }, { op: 'set', path: 'comps/li[last]/basePowerConsumption', value: '150' }]
      : [{ op: 'remove', path: `comps/li[${pi}]` }])),
      pi >= 0 ? AR.num(AR.val(pc, 'basePowerConsumption'), '150', 'tu#watts', (v) => AR.set(`comps/li[${pi}]/basePowerConsumption`, v)) : null, pi >= 0 ? t('tu.watts') : null);
    if (!gun) { card.appendChild(el('div', 'small dim', t('tu.noGun'))); return; }
    const box = el('div'); card.appendChild(box);
    box.appendChild(el('div', 'small dim', t('tu.loading')));
    AR.other(gun).then(o => {
      box.innerHTML = '';
      if (!o) { box.appendChild(el('div', 'small dim', t('tu.gunElsewhere', { gun }))); return; }
      const v = AR.kids(AR.child(o.el, 'verbs'))[0];
      const setG = (f, val) => AR.editOther(gun, [val === '' || val == null ? { op: 'remove', path: 'verbs/li[0]/' + f } : { op: 'set', path: 'verbs/li[0]/' + f, value: String(val) }]);
      const pj = StudioEventsUI.defInput('ThingDef', AR.val(v, 'defaultProjectile') || '', (val) => setG('defaultProjectile', val)); pj.dataset.key = 'tu#projectile';
      const open = el('button', 'mini', t('tu.openProjectile')); open.dataset.key = 'tu#openProjectile'; open.onclick = () => { const p = AR.val(v, 'defaultProjectile'); if (p && (Overview.nodes || []).some(n => n.defName === p)) Builder.select(p); };
      AR.row(box, t('tu.projectile'), pj, open);
      box.appendChild(el('div', 'small dim', t('tu.projectileHelp')));
      AR.row(box, t('tu.range'), AR.num(AR.val(v, 'range'), '28.9', 'tu#range', (val) => setG('range', val)), t('tu.cells'), AR.num(AR.val(v, 'minRange'), '0', 'tu#minRange', (val) => setG('minRange', val)), t('tu.minRange'));
      AR.minWarn(box, AR.val(v, 'minRange'), AR.val(v, 'range'), 'tu#minWarn');
      AR.row(box, t('tu.burst'), AR.num(AR.val(v, 'burstShotCount'), '1', 'tu#burst', (val) => setG('burstShotCount', val)), t('tu.shots'), AR.num(AR.val(v, 'ticksBetweenBurstShots'), '8', 'tu#between', (val) => setG('ticksBetweenBurstShots', val)), t('tu.ticksBetween'));
      AR.row(box, t('tu.warmup'), AR.num(AR.val(v, 'warmupTime'), '0', 'tu#warmup', (val) => setG('warmupTime', val)), t('tu.seconds'));
      AR.row(box, t('tu.perShot'), AR.num(AR.val(v, 'consumeFuelPerShot'), '0', 'tu#perShot', (val) => setG('consumeFuelPerShot', val)), t('tu.perShotHelp'));
    });
  },
};

// ===================================================== ⛽ fuel, item by item =====================================================
const FUEL = {
  PRESETS: [['organ', 'category', 'BodyPartsNatural', { byValue: 'true', multiplier: '0.05' }], ['leather', 'category', 'Leathers', { amount: '0.5' }], ['meat', 'category', 'MeatRaw', { amount: '0.2' }],
    ['metal', 'stuff', 'Metallic', { amount: '1' }], ['wood', 'stuff', 'Woody', { amount: '0.3' }], ['fabric', 'stuff', 'Fabric', { amount: '0.3' }], ['chemfuel', 'thing', 'Chemfuel', { amount: '1' }]],
  TYPE: { thing: 'ThingDef', category: 'ThingCategoryDef', stuff: 'StuffCategoryDef' },
  // the extension (made, with the old fuel filter turned into lines, the first time a line is added)
  async ensure(more) {
    const e = AR.el(); const ns = await StudioEventsUI.namespace();
    const ci = AR.compIndex(e, 'CompProperties_Refuelable');
    const ops = [];
    let k = WhenUI.extIndex(e, 'ModExtension_StudioFuel'), base;
    if (ci < 0) ops.push({ op: 'addItem', path: 'comps', cls: 'CompProperties_Refuelable' }, ...[['fuelCapacity', '100'], ['initialFuelPercent', '1'], ['autoRefuelPercent', '0.4'], ['consumeFuelOnlyWhenUsed', 'true'], ['showFuelGizmo', 'true'], ['fuelLabel', 'Fuel'], ['fuelGizmoLabel', 'Fuel']].map(([f, v]) => ({ op: 'set', path: 'comps/li[last]/' + f, value: v })), { op: 'set', path: 'comps/li[last]/fuelFilter/thingDefs', value: '' });
    if (k < 0) {
      ops.push({ op: 'addItem', path: 'modExtensions', cls: ns + '.ModExtension_StudioFuel' });
      base = 'modExtensions/li[last]/';
      // the game's fuel filter becomes lines (each item: its old amount), then it is emptied (the Studio's haulers refuel)
      if (ci >= 0) {
        const comp = AR.kids(AR.child(e, 'comps'))[ci];
        const mult = AR.val(comp, 'fuelMultiplier') || '1';
        for (const li of AR.kids(AR.child(AR.child(comp, 'fuelFilter'), 'thingDefs'))) ops.push({ op: 'addItem', path: base + 'sources', value: '' }, { op: 'set', path: base + 'sources/li[last]/thing', value: li.textContent.trim() }, { op: 'set', path: base + 'sources/li[last]/amount', value: mult });
        for (const li of AR.kids(AR.child(AR.child(comp, 'fuelFilter'), 'categories'))) ops.push({ op: 'addItem', path: base + 'sources', value: '' }, { op: 'set', path: base + 'sources/li[last]/category', value: li.textContent.trim() }, { op: 'set', path: base + 'sources/li[last]/amount', value: mult });
        ops.push({ op: 'remove', path: `comps/li[${ci}]/fuelFilter` }, { op: 'set', path: `comps/li[${ci}]/fuelFilter/thingDefs`, value: '' }, { op: 'remove', path: `comps/li[${ci}]/fuelMultiplier` });
      }
    } else base = `modExtensions/li[${k}]/`;
    ops.push(...more(base));
    const r = await Builder.edit(ops);
    if (k < 0) { await VehiclesUI.ensureShared(await Builder.prefix()); await StudioEventsUI.build(); }
    return r;
  },
  addLine(kind, def, vals) {
    return FUEL.ensure((b) => { const o = [{ op: 'addItem', path: b + 'sources', value: '' }, { op: 'set', path: b + 'sources/li[last]/' + kind, value: def }]; for (const [f, v] of Object.entries(vals || { amount: '1' })) o.push({ op: 'set', path: b + 'sources/li[last]/' + f, value: v }); return o; });
  },
  card(card) {
    const e = AR.el();
    const ci = AR.compIndex(e, 'CompProperties_Refuelable');
    const comp = ci >= 0 ? AR.kids(AR.child(e, 'comps'))[ci] : null;
    const k = WhenUI.extIndex(e, 'ModExtension_StudioFuel');
    const x = k >= 0 ? AR.kids(AR.child(e, 'modExtensions'))[k] : null;
    const vi = WhenUI.extIndex(e, 'ModExtension_StudioVehicle');
    const cap = Number(AR.val(comp, 'fuelCapacity') || 100);
    if (comp) AR.row(card, t('fu.full'), AR.num(AR.val(comp, 'fuelCapacity'), '100', 'fu#cap', (v) => AR.set(`comps/li[${ci}]/fuelCapacity`, v)), t('fu.fullHelp'));
    // how fast it is used
    if (vi >= 0) {
      const vx = AR.kids(AR.child(e, 'modExtensions'))[vi];
      const per = Number(AR.val(vx, 'fuelPerCell') || 0.05);
      AR.row(card, t('fu.perCell'), AR.num(AR.val(vx, 'fuelPerCell'), '0.05', 'fu#perCell', (v) => AR.set(`modExtensions/li[${vi}]/fuelPerCell`, v)), t('fu.lasts', { n: per > 0 ? Math.round(cap / per) : '∞', what: t('fu.cells') }));
    } else if (AR.compIndex(e, 'CompProperties_StudioMachine') >= 0) {
      AR.row(card, t('fu.hours'), AR.num(AR.val(x, 'fullHours'), '0', 'fu#hours', (v) => x ? AR.set(`modExtensions/li[${k}]/fullHours`, v) : FUEL.ensure((b) => [{ op: 'set', path: b + 'fullHours', value: v }])), t('fu.hoursHelp'));
    } else if (TURRET.gunOf(e)) card.appendChild(el('div', 'small dim', t('fu.turret')));
    // the lines
    if (!x && comp) {
      const items = AR.kids(AR.child(AR.child(comp, 'fuelFilter'), 'thingDefs')).map(li => li.textContent.trim());
      if (items.length) card.appendChild(el('div', 'small dim', t('fu.oldFilter', { items: items.join(', '), n: AR.val(comp, 'fuelMultiplier') || '1' })));
    }
    AR.kids(AR.child(x, 'sources')).forEach((li, i) => {
      const P = `modExtensions/li[${k}]/sources/li[${i}]/`;
      const kind = AR.child(li, 'category') ? 'category' : AR.child(li, 'stuff') ? 'stuff' : 'thing';
      const r = el('div', 'whrow');
      r.appendChild(AR.sel([['thing', t('fu.k.thing')], ['category', t('fu.k.category')], ['stuff', t('fu.k.stuff')]], kind, `fu#kind#${i}`, (v) => Builder.edit([{ op: 'remove', path: P + kind }, { op: 'set', path: P + v, value: { thing: 'Chemfuel', category: 'BodyPartsNatural', stuff: 'Metallic' }[v] }])));
      const w = StudioEventsUI.defInput(FUEL.TYPE[kind], AR.val(li, kind) || '', (v) => AR.set(P + kind, v)); w.dataset.key = `fu#def#${i}`; r.appendChild(w);
      const byV = AR.val(li, 'byValue') === 'true';
      r.appendChild(AR.sel([['fixed', t('fu.fixed')], ['value', t('fu.byValue')]], byV ? 'value' : 'fixed', `fu#mode#${i}`, (v) => Builder.edit(v === 'value' ? [{ op: 'set', path: P + 'byValue', value: 'true' }, { op: 'set', path: P + 'multiplier', value: '0.05' }] : [{ op: 'remove', path: P + 'byValue' }, { op: 'remove', path: P + 'multiplier' }])));
      if (byV) {
        const m = Number(AR.val(li, 'multiplier') || 0.1);
        r.append(AR.num(AR.val(li, 'multiplier'), '0.1', `fu#mult#${i}`, (v) => AR.set(P + 'multiplier', v)), el('span', 'small dim', t('fu.example', { a: +(100 * m).toFixed(2), b: +(500 * m).toFixed(2), pct: +((500 * m) / cap * 100).toFixed(1) })));
      } else {
        const a = Number(AR.val(li, 'amount') || 1);
        r.append(AR.num(AR.val(li, 'amount'), '1', `fu#amount#${i}`, (v) => AR.set(P + 'amount', v)), el('span', 'small dim', t('fu.each', { pct: +(a / cap * 100).toFixed(1), n: a > 0 ? Math.ceil(cap / a) : '∞' })));
      }
      const del = el('button', 'mini fdel', '×'); del.dataset.key = `fu#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `modExtensions/li[${k}]/sources/li[${i}]` }]);
      r.appendChild(del);
      card.appendChild(r);
    });
    // ＋ lines
    const pre = el('select'); pre.dataset.key = 'fu#preset'; pre.appendChild(opt('', t('fu.addPreset')));
    for (const [id] of FUEL.PRESETS) pre.appendChild(opt(id, t('fu.p.' + id)));
    pre.onchange = () => { const p = FUEL.PRESETS.find(z => z[0] === pre.value); if (p) FUEL.addLine(p[1], p[2], p[3]); };
    const one = StudioEventsUI.defInput('ThingDef', '', (v) => v && FUEL.addLine('thing', v)); one.dataset.key = 'fu#addThing';
    const cat = StudioEventsUI.defInput('ThingCategoryDef', '', (v) => v && FUEL.addLine('category', v)); cat.dataset.key = 'fu#addCategory';
    const stf = StudioEventsUI.defInput('StuffCategoryDef', '', (v) => v && FUEL.addLine('stuff', v)); stf.dataset.key = 'fu#addStuff';
    AR.row(card, t('fu.add'), pre);
    AR.row(card, t('fu.addThing'), one); AR.row(card, t('fu.addCategory'), cat); AR.row(card, t('fu.addStuff'), stf);
    if (x) AR.row(card, t('fu.auto'), AR.check(AR.val(x, 'autoRefuel') !== 'false', 'fu#auto', (on) => AR.set(`modExtensions/li[${k}]/autoRefuel`, on ? '' : 'false')));
    card.appendChild(el('div', 'small dim', t('fu.help')));
  },
};

// ========================================================= 🛣 on the road =========================================================
const ROAD = {
  card(card) {
    const e = AR.el();
    const k = WhenUI.extIndex(e, 'ModExtension_StudioVehicle');
    if (k < 0) return;
    const x = AR.kids(AR.child(e, 'modExtensions'))[k];
    const P = `modExtensions/li[${k}]/`;
    const n = (f, ph, key) => AR.num(AR.val(x, f), ph, 'rd#' + key, (v) => AR.set(P + f, v));
    card.appendChild(el('div', 'bgrouphead', t('rd.ride')));
    AR.row(card, t('rd.autoUse'), AR.check(AR.val(x, 'autoUse') !== 'false', 'rd#auto', (on) => AR.set(P + 'autoUse', on ? '' : 'false')), t('rd.autoHelp'));
    AR.row(card, t('rd.minCells'), n('autoMinCells', '30', 'minCells'), t('rd.cells'), n('autoMaxWalk', '30', 'maxWalk'), t('rd.maxWalk'));
    card.appendChild(el('div', 'bgrouphead', t('rd.caravan')));
    const speed = Number(AR.val(x, 'speed') || 9), fac = AR.val(x, 'speedIsFactor') === 'true' ? Math.max(1, speed) : Math.min(3, Math.max(1, speed / 4.6));
    AR.row(card, t('rd.caravanSpeed'), n('caravanSpeed', fac.toFixed(2), 'caravanSpeed'), t('rd.caravanSpeedHelp'));
    const per = Number(AR.val(x, 'fuelPerCell') || 0.05);
    AR.row(card, t('rd.perTile'), n('caravanFuelPerTile', (per * 40).toFixed(2), 'perTile'), t('rd.perTileHelp'));
    AR.row(card, t('rd.carry'), n('carryMass', '0', 'carry'), t('rd.carryHelp'));
    card.appendChild(el('div', 'bgrouphead', t('rd.enemies')));
    AR.row(card, t('rd.chance'), n('enemyChance', '0', 'chance'), t('rd.chanceHelp'));
    AR.row(card, t('rd.minPoints'), n('enemyMinPoints', '0', 'minPoints'), t('rd.minPointsHelp'));
    AR.row(card, t('rd.max'), n('enemyMaxPerRaid', '2', 'max'), t('rd.passengers'), n('enemyPassengers', '0', 'passengers'), AR.val(x, 'mortar') === 'true' ? t('rd.shells') : null, AR.val(x, 'mortar') === 'true' ? n('enemyShells', '12', 'shells') : null);
    AR.row(card, t('rd.tech'), AR.sel(['Neolithic', 'Medieval', 'Industrial', 'Spacer', 'Ultra', 'Archotech'].map(v => [v, v]), AR.val(x, 'enemyMinTech') || 'Industrial', 'rd#tech', (v) => AR.set(P + 'enemyMinTech', v === 'Industrial' ? '' : v)));
    const fbox = el('span');
    for (const f of AR.kids(AR.child(x, 'enemyFactions')).map(li => li.textContent.trim())) { const ch = el('span', 'bchip on', f + ' '); const b = el('button', 'mini fdel', '×'); b.onclick = () => Builder.edit([{ op: 'removeItem', path: P + 'enemyFactions', value: f }]); ch.appendChild(b); fbox.appendChild(ch); }
    const af = StudioEventsUI.defInput('FactionDef', '', (v) => v && Builder.edit([{ op: 'addItem', path: P + 'enemyFactions', value: v }])); af.dataset.key = 'rd#addFaction';
    AR.row(card, t('rd.factions'), fbox, af);
    card.appendChild(el('div', 'small dim', t('rd.help')));
  },
};

// =================================================== 🧠 the stasis link: one mind ===================================================
const LINKMIND = {
  card(card) {
    const e = AR.el();
    const k = WhenUI.extIndex(e, 'ModExtension_StudioLinkPod');
    if (k < 0) return;
    const x = AR.kids(AR.child(e, 'modExtensions'))[k];
    const P = `modExtensions/li[${k}]/`;
    for (const [f, key] of [['shareMind', 'lm.mind'], ['copyFamily', 'lm.family'], ['copyBio', 'lm.bio'], ['copyName', 'lm.name']])
      AR.row(card, t(key), AR.check(AR.val(x, f) !== 'false', 'lm#' + f, (on) => AR.set(P + f, on ? '' : 'false')));
    card.appendChild(el('div', 'small dim', t('lm.help')));
  },
};

window.BUILD_SPECIALS = window.BUILD_SPECIALS || {};
Object.assign(window.BUILD_SPECIALS, {
  projDoes: { has: () => true, render: (card) => PROJ.doesCard(card) },
  projFlight: { has: () => true, render: (card) => PROJ.flightCard(card) },
  turretShoots: { has: () => !!TURRET.gunOf(AR.el()), render: (card) => TURRET.turretCard(card) },
  fuelList: {
    has: () => { const e = AR.el(); return AR.compIndex(e, 'CompProperties_Refuelable') >= 0 || WhenUI.extIndex(e, 'ModExtension_StudioFuel') >= 0; },
    add: () => FUEL.ensure(() => []),
    render: (card) => FUEL.card(card),
  },
  vehRoad: { has: () => WhenUI.extIndex(AR.el(), 'ModExtension_StudioVehicle') >= 0, render: (card) => ROAD.card(card) },
  linkMind: { has: () => WhenUI.extIndex(AR.el(), 'ModExtension_StudioLinkPod') >= 0, render: (card) => LINKMIND.card(card) },
});

window.BUILD_CAPS.push(
  { id: 'projDoes', g: 'hits', special: 'projDoes', core: ['projectile'], t: ['💥 What the projectile does (＋ anything: damage, hediff, mood, gene, fire, push…)', '💥 Qué hace el proyectil (＋ lo que sea: daño, hediff, ánimo, gen, fuego, empujar…)'], kinds: ['projectile'] },
  { id: 'projFlight', g: 'hits', special: 'projFlight', core: ['projectile'], t: ['✈ How it flies (speed, instant, through everything, trail, beam)', '✈ Cómo vuela (velocidad, instantáneo, lo atraviesa todo, estela, rayo)'], kinds: ['projectile'] },
  { id: 'turretShoots', g: 'building', special: 'turretShoots', t: ['🎯 What the turret shoots (any projectile, range, burst, someone at it, power)', '🎯 Qué dispara la torreta (cualquier proyectil, alcance, ráfaga, alguien en ella, electricidad)'], kinds: ['building'] },
  { id: 'fuelList', g: 'building', special: 'fuelList', t: ['⛽ Its fuel, item by item (any item, "any organ", "any metal"… fixed or by value)', '⛽ Su combustible, objeto a objeto (cualquiera, "cualquier órgano", "cualquier metal"… fijo o por valor)'], kinds: ['building', 'animal'] },
  { id: 'vehRoad', g: 'worn', special: 'vehRoad', t: ['🛣 On the road: rides to far work, caravans, enemies who arrive in it', '🛣 En camino: va en él a trabajos lejanos, caravanas, enemigos que llegan en él'], kinds: ['apparel', 'item'] },
  { id: 'linkMind', g: 'building', special: 'linkMind', t: ['🧠 One mind: the robot shares mood, memories and family', '🧠 Una sola mente: el robot comparte ánimo, recuerdos y familia'], kinds: ['building'] },
);

// ======================================================== the templates ========================================================
const ARMORY_T = {
  // a Studio projectile: {X} = extra extension lines, {PJ} = projectile fields
  proj(o) {
    return `  <ThingDef ParentName="BaseBullet">
    <defName>${o.name}</defName>
    <label>${o.label}</label>
    <thingClass>{NS}.Projectile_Studio</thingClass>
    <graphicData>
      <texPath>${o.tex}</texPath>
      <graphicClass>Graphic_Single</graphicClass>${o.glow ? '\n      <shaderType>MoteGlow</shaderType>' : ''}${o.size ? `\n      <drawSize>(${o.size}, ${o.size})</drawSize>` : ''}
    </graphicData>
    <projectile>
${Object.entries(o.pj).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </projectile>
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioProjectile">
${Object.entries(o.x || {}).map(([k, v]) => `        <${k}>${v}</${k}>`).join('\n')}${o.effects ? `
        <effects>
${o.effects.map(ef => `          <li>\n${Object.entries(ef).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n')}\n          </li>`).join('\n')}
        </effects>` : ''}
      </li>
    </modExtensions>
  </ThingDef>`;
  },
  // a turret building + its gun (+ its projectile, given separately)
  turret(o) {
    const comps = [`      <li Class="CompProperties_Forbiddable"/>`];
    if (o.power) comps.push(`      <li Class="CompProperties_Power">\n        <compClass>CompPowerTrader</compClass>\n        <basePowerConsumption>${o.power}</basePowerConsumption>\n      </li>`, `      <li Class="CompProperties_Flickable"/>`, `      <li Class="CompProperties_Breakdownable"/>`);
    if (o.manned) comps.push(`      <li Class="CompProperties_Mannable">\n        <manWorkType>Violent</manWorkType>\n      </li>`);
    if (o.ammo) comps.push(`      <li Class="CompProperties_Refuelable">\n        <fuelLabel>${o.ammo.label}</fuelLabel>\n        <fuelGizmoLabel>${o.ammo.label}</fuelGizmoLabel>\n        <outOfFuelMessage>Needs ${o.ammo.label.toLowerCase()}</outOfFuelMessage>\n        <fuelFilter>\n          <thingDefs />\n        </fuelFilter>\n        <fuelCapacity>${o.ammo.cap}</fuelCapacity>\n        <initialFuelPercent>1</initialFuelPercent>\n        <autoRefuelPercent>0.5</autoRefuelPercent>\n        <showFuelGizmo>true</showFuelGizmo>\n        <minimumFueledThreshold>1</minimumFueledThreshold>\n        <consumeFuelOnlyWhenUsed>true</consumeFuelOnlyWhenUsed>\n        <fuelIconPath>UI/Overlays/Barrel</fuelIconPath>\n      </li>`);
    const ext = o.ammo ? `
    <modExtensions>
      <li Class="{NS}.ModExtension_StudioFuel">
        <sources>
${o.ammo.sources.map(s => `          <li>\n${Object.entries(s).map(([k, v]) => `            <${k}>${v}</${k}>`).join('\n')}\n          </li>`).join('\n')}
        </sources>
      </li>
    </modExtensions>` : '';
    return [`  <ThingDef ParentName="BuildingBase">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <thingClass>Building_TurretGun</thingClass>
    <drawerType>MapMeshAndRealTime</drawerType>
    <drawHighlight>true</drawHighlight>
    <drawHighlightOnlyForHostile>true</drawHighlightOnlyForHostile>
    <graphicData>
      <texPath>Things/{P}/Turrets/{N}_Base</texPath>
      <graphicClass>Graphic_Single</graphicClass>
      <drawSize>(${o.size || 3}, ${o.size || 3})</drawSize>
      <damageData>
        <rect>(0.2,0.2,0.6,0.6)</rect>
      </damageData>
    </graphicData>
    <uiIconPath>Things/{P}/Turrets/{N}_Base</uiIconPath>
    <minifiedDef>MinifiedThing</minifiedDef>
    <altitudeLayer>Building</altitudeLayer>
    <stealable>false</stealable>
    <rotatable>false</rotatable>
    <thingCategories>
      <li>BuildingsSecurity</li>
    </thingCategories>
    <statBases>
      <MaxHitPoints>${o.hp || 150}</MaxHitPoints>
      <Flammability>0.5</Flammability>
      <WorkToBuild>${o.work || 2500}</WorkToBuild>
      <Mass>${o.mass || 12}</Mass>
      <Beauty>-20</Beauty>
      <ShootingAccuracyTurret>${o.accuracy || 0.96}</ShootingAccuracyTurret>
    </statBases>
    <tickerType>Normal</tickerType>
    <comps>
${comps.join('\n')}
    </comps>
    <passability>PassThroughOnly</passability>
    <pathCost>50</pathCost>
    <fillPercent>0.4</fillPercent>
    <hasTooltip>true</hasTooltip>${o.manned ? '\n    <hasInteractionCell>true</hasInteractionCell>\n    <interactionCellOffset>(0,0,-1)</interactionCellOffset>' : ''}
    <costList>
${Object.entries(o.cost).map(([k, v]) => `      <${k}>${v}</${k}>`).join('\n')}
    </costList>
    <terrainAffordanceNeeded>Light</terrainAffordanceNeeded>
    <designationCategory>Security</designationCategory>
    <constructionSkillPrerequisite>5</constructionSkillPrerequisite>
    <building>
      <combatPower>${o.combat || 45}</combatPower>
      <ai_combatDangerous>true</ai_combatDangerous>
      <turretGunDef>{P}_{N}_Gun</turretGunDef>
      <turretBurstCooldownTime>${o.cooldown}</turretBurstCooldownTime>
      <turretTopDrawSize>${o.topSize || 2}</turretTopDrawSize>
    </building>
    <placeWorkers>
      <li>PlaceWorker_TurretTop</li>
      <li>PlaceWorker_ShowTurretRadius</li>${o.manned ? '\n      <li>PlaceWorker_PreventInteractionSpotOverlap</li>' : ''}
    </placeWorkers>${ext}
  </ThingDef>`, `  <ThingDef ParentName="BaseWeaponTurret">
    <defName>{P}_{N}_Gun</defName>
    <label>{L} gun</label>
    <description>The gun on top of the {L}.</description>
    <graphicData>
      <texPath>Things/{P}/Turrets/{N}_Top</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <statBases>
      <AccuracyTouch>0.8</AccuracyTouch>
      <AccuracyShort>0.75</AccuracyShort>
      <AccuracyMedium>0.55</AccuracyMedium>
      <AccuracyLong>0.35</AccuracyLong>
      <RangedWeapon_Cooldown>${o.cooldown}</RangedWeapon_Cooldown>
      <DeteriorationRate>0</DeteriorationRate>
      <Mass>5</Mass>
      <Flammability>0</Flammability>
    </statBases>
    <verbs>
      <li>
        <verbClass>Verb_Shoot</verbClass>
        <defaultProjectile>${o.projectile || '{P}_{N}_Shot'}</defaultProjectile>
        <warmupTime>${o.warmup || 0}</warmupTime>
        <range>${o.range}</range>${o.minRange ? `\n        <minRange>${o.minRange}</minRange>` : ''}
        <burstShotCount>${o.burst || 1}</burstShotCount>
        <ticksBetweenBurstShots>${o.between || 8}</ticksBetweenBurstShots>
        <soundCast>${o.sound || 'GunShotA'}</soundCast>
        <muzzleFlashScale>${o.flash || 9}</muzzleFlashScale>${o.ammo ? `\n        <consumeFuelPerShot>${o.ammo.perShot}</consumeFuelPerShot>` : ''}${o.arc ? '\n        <requireLineOfSight>false</requireLineOfSight>' : ''}
      </li>
    </verbs>
  </ThingDef>`];
  },
  after(art, color, top) {
    return async (main, P, N) => {
      await VehiclesUI.ensureShared(P);
      await VehicleArt.makeColored('turretBase', `Things/${P}/Turrets/${N}_Base`, color);
      await VehicleArt.makeColored(top, `Things/${P}/Turrets/${N}_Top`, color);
      if (art) await VehicleArt.makeColored(art.kind, `Things/${P}/Projectiles/${N}_Shot`, art.color);
      if (art?.beam) await PROJ.makeBeamFor(`{P}_{N}_Shot`.replace('{P}', P).replace('{N}', N), art.color, P);
    };
  },
};
// the beam of a template (its projectile is made by the same template)
PROJ.makeBeamFor = async (projName, color, P) => {
  const name = projName + '_Beam', path = `Things/${P}/Projectiles/${name}`;
  await VehicleArt.makeColored('beam', path, color);
  await Builder.addDefs('Beams', [`  <FleckDef ParentName="FleckBase">\n    <defName>${name}</defName>\n    <graphicData>\n      <texPath>${path}</texPath>\n      <shaderType>MoteGlow</shaderType>\n      <renderInstanced>true</renderInstanced>\n    </graphicData>\n    <altitudeLayer>MoteOverhead</altitudeLayer>\n    <solidTime>0.05</solidTime>\n    <fadeOutTime>0.3</fadeOutTime>\n  </FleckDef>`]);
};

{
  const T = ARMORY_T;
  const shot = (o) => T.proj(Object.assign({ name: '{P}_{N}_Shot', label: '{L} shot', tex: 'Things/{P}/Projectiles/{N}_Shot' }, o));
  const tur = (id, icon, en, es, den, des, label, o, pj, art, top) => ({ id, cat: 'defense', icon, t: [en, es], d: [den, des], label, file: 'Turrets', xml: [...T.turret(o), shot(pj)], after: T.after(art, o.color, top) });
  window.BUILD_TEMPLATES.push(
    // a projectile alone (give it to any gun, turret or vehicle)
    { id: 'projStudio', cat: 'defense', icon: '💥', t: ['Projectile that does anything (＋ effects)', 'Proyectil que hace lo que sea (＋ efectos)'],
      d: ['A bullet with a list of what it does: damage of any kind, a hediff or disease, a mood, a gene, fire, an explosion, something appears, stun, push… and how it flies (instant, through everything, a trail, a beam). Give it to any gun, turret or vehicle turret.', 'Una bala con una lista de lo que hace: daño de cualquier tipo, un hediff o enfermedad, un ánimo, un gen, fuego, una explosión, aparece algo, aturdir, empujar… y cómo vuela (instantáneo, lo atraviesa todo, estela, rayo). Dásela a cualquier arma, torreta o torreta de vehículo.'],
      label: ['amber dart', 'dardo ámbar'], file: 'Projectiles', xml: [T.proj({ name: '{P}_{N}', label: '{L}', tex: 'Things/{P}/Projectiles/{N}', pj: { damageDef: 'Bullet', damageAmountBase: '10', speed: '70' }, effects: [{ kind: 'Stun', amount: '1', chance: '0.3' }] })],
      after: async (main, P, N) => { await VehicleArt.makeColored('dart', `Things/${P}/Projectiles/${N}`, '#e0a030'); } },
    // a laser gun people carry
    { id: 'laserGun', cat: 'defense', icon: '🔦', t: ['Laser gun (a beam that burns through everything in its path)', 'Pistola láser (un rayo que quema todo a su paso)'],
      d: ['A gun whose shot is instant and goes on through everyone in its path to its full range, burning them; a red beam line shows where it went.', 'Un arma cuyo disparo es instantáneo y atraviesa a todos en su camino hasta su alcance máximo, quemándolos; una línea de rayo roja muestra por dónde pasó.'],
      label: ['amber laser', 'láser ámbar'], file: 'Weapons', xml: [`  <ThingDef ParentName="BaseHumanMakeableGun">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <graphicData>
      <texPath>Things/Item/Equipment/WeaponRanged/ChargeRifle</texPath>
      <graphicClass>Graphic_Single</graphicClass>
    </graphicData>
    <soundInteract>Interact_ChargeRifle</soundInteract>
    <techLevel>Spacer</techLevel>
    <statBases>
      <WorkToMake>30000</WorkToMake>
      <Mass>3.5</Mass>
      <AccuracyTouch>0.8</AccuracyTouch>
      <AccuracyShort>0.85</AccuracyShort>
      <AccuracyMedium>0.85</AccuracyMedium>
      <AccuracyLong>0.8</AccuracyLong>
      <RangedWeapon_Cooldown>2.2</RangedWeapon_Cooldown>
    </statBases>
    <costList>
      <Plasteel>40</Plasteel>
      <ComponentSpacer>2</ComponentSpacer>
    </costList>
    <recipeMaker>
      <researchPrerequisite>ChargedShot</researchPrerequisite>
      <skillRequirements>
        <Crafting>7</Crafting>
      </skillRequirements>
    </recipeMaker>
    <weaponTags>
      <li>SpacerGun</li>
    </weaponTags>
    <verbs>
      <li>
        <verbClass>Verb_Shoot</verbClass>
        <hasStandardCommand>true</hasStandardCommand>
        <defaultProjectile>{P}_{N}_Shot</defaultProjectile>
        <warmupTime>1.2</warmupTime>
        <range>30.9</range>
        <soundCast>Shot_ChargeRifle</soundCast>
        <muzzleFlashScale>9</muzzleFlashScale>
      </li>
    </verbs>
    <tools>
      <li>
        <label>stock</label>
        <capacities>
          <li>Blunt</li>
        </capacities>
        <power>9</power>
        <cooldownTime>2</cooldownTime>
      </li>
    </tools>
  </ThingDef>`, shot({ glow: true, pj: { damageDef: 'Burn', damageAmountBase: '14', armorPenetrationBase: '0.4', speed: '160' }, x: { instant: 'true', pierce: 'true', maxHits: '4', fullRange: 'true', beam: '{P}_{N}_Shot_Beam', beamWidth: '1.2' }, effects: [{ kind: 'Fire', amount: '2', chance: '0.15' }] })],
      after: async (main, P, N) => { await VehicleArt.makeColored('laserBolt', `Things/${P}/Projectiles/${N}_Shot`, '#ff3030'); await PROJ.makeBeamFor(`${P}_${N}_Shot`, '#ff3030', P); } },
    tur('turretAuto', '🗼', 'Automatic turret (power, shoots by itself)', 'Torreta automática (electricidad, dispara sola)',
      'A powered turret that shoots by itself; its bullets need steel for the barrel (each steel gives 1, by the fuel card). Change its projectile to anything in its 🎯 card.', 'Una torreta con electricidad que dispara sola; sus balas gastan acero del cañón (cada acero da 1, en la tarjeta de combustible). Cambia su proyectil por cualquiera en su tarjeta 🎯.',
      ['amber turret', 'torreta ámbar'], { power: 80, cooldown: 4.8, range: 28.9, burst: 2, cost: { Steel: 100, ComponentIndustrial: 3 }, color: '#7a7f86', ammo: { label: 'Barrel', cap: 60, perShot: 1, sources: [{ thing: 'Steel', amount: '1' }] } },
      { pj: { damageDef: 'Bullet', damageAmountBase: '12', speed: '70' } }, { kind: 'bullet', color: '#ffd060' }, 'turretGun'),
    tur('turretManned', '⛑️', 'Mounted gun (someone sits at it and fires)', 'Arma montada (alguien se sienta y dispara)',
      'A heavy gun on a stand: it only fires while a colonist mans it (like the game\'s mortar), no power needed. Bullets go through up to 2 people.', 'Un arma pesada en un soporte: solo dispara mientras un colono la maneja (como el mortero del juego), sin electricidad. Las balas atraviesan hasta 2 personas.',
      ['amber mounted gun', 'arma montada ámbar'], { manned: true, cooldown: 3.5, range: 34.9, burst: 5, between: 6, cost: { Steel: 120, ComponentIndustrial: 2 }, color: '#5d6b4a', combat: 60 },
      { pj: { damageDef: 'Bullet', damageAmountBase: '14', armorPenetrationBase: '0.3', speed: '90' }, x: { pierce: 'true', maxHits: '2' } }, { kind: 'bullet', color: '#ffd060' }, 'turretHeavy'),
    tur('turretLaser', '🔆', 'Energy turret (laser beam through everything, a lot of power)', 'Torreta de energía (rayo láser que lo atraviesa todo, mucha electricidad)',
      'A turret that needs a lot of power and no ammo: its laser is instant, burns through everyone in its path to full range and draws a red beam.', 'Una torreta que necesita mucha electricidad y nada de munición: su láser es instantáneo, quema a todos en su camino hasta el alcance máximo y dibuja un rayo rojo.',
      ['amber laser turret', 'torreta láser ámbar'], { power: 400, cooldown: 3, range: 32.9, burst: 1, cost: { Steel: 120, Plasteel: 30, ComponentSpacer: 1 }, color: '#4a5a8a', combat: 80, sound: 'Shot_ChargeRifle' },
      { glow: true, pj: { damageDef: 'Burn', damageAmountBase: '18', armorPenetrationBase: '0.5', speed: '160' }, x: { instant: 'true', pierce: 'true', fullRange: 'true', beam: '{P}_{N}_Shot_Beam', beamWidth: '1.4' }, effects: [{ kind: 'Fire', amount: '2', chance: '0.2' }] }, { kind: 'laserBolt', color: '#ff3030', beam: true }, 'turretLaser'),
    tur('turretCannon', '💣', 'Cannon (cannonballs, someone loads and fires it)', 'Cañón (balas de cañón, alguien lo carga y dispara)',
      'A black-powder cannon: a colonist mans it, each shot uses ammo (steel gives 1, any stone chunk 0.5... by the fuel card), the ball smashes through up to 3 in a line and knocks them back.', 'Un cañón de pólvora: un colono lo maneja, cada disparo gasta munición (el acero da 1, cualquier trozo de piedra 0,5... en la tarjeta de combustible), la bala atraviesa hasta 3 en fila y los empuja.',
      ['amber cannon', 'cañón ámbar'], { manned: true, cooldown: 8, range: 40.9, burst: 1, warmup: 1.5, cost: { Steel: 150, WoodLog: 60 }, color: '#3a3a3a', combat: 70, sound: 'Mortar_LaunchA', flash: 14, size: 3, topSize: 2.4, ammo: { label: 'Cannonballs', cap: 20, perShot: 1, sources: [{ thing: 'Steel', amount: '1' }, { category: 'StoneChunks', amount: '0.5' }] } },
      { size: 0.7, pj: { damageDef: 'Blunt', damageAmountBase: '40', armorPenetrationBase: '0.5', stoppingPower: '3', speed: '45' }, x: { pierce: 'true', maxHits: '3', trail: 'Smoke', trailEvery: '1.5' }, effects: [{ kind: 'Push', amount: '2', who: 'Anyone' }, { kind: 'Stun', amount: '1.5', chance: '0.5' }] }, { kind: 'cannonball', color: '#2a2a2a' }, 'turretCannon'),
    tur('turretGrenade', '🧨', 'Grenade launcher turret (arcs over walls)', 'Torreta lanzagranadas (por encima de los muros)',
      'Throws grenades over walls and cover (an arc), they explode where they land. Ammo: any metal by the fuel card.', 'Lanza granadas por encima de muros y coberturas (en arco), explotan donde caen. Munición: cualquier metal en la tarjeta de combustible.',
      ['amber grenade turret', 'torreta de granadas ámbar'], { power: 120, cooldown: 6, range: 30.9, minRange: 5, burst: 1, cost: { Steel: 120, ComponentIndustrial: 4 }, color: '#6a5a3a', sound: 'ThrowGrenade', arc: true, ammo: { label: 'Grenades', cap: 30, perShot: 1, sources: [{ stuff: 'Metallic', amount: '0.5' }] } },
      { pj: { damageDef: 'Bomb', damageAmountBase: '20', speed: '24', flyOverhead: 'true', explosionRadius: '1.9' }, x: { trail: 'Smoke', trailEvery: '2' } }, { kind: 'grenade', color: '#3f5a2a' }, 'turretGun'),
    tur('turretFlame', '🔥', 'Flamer turret (a burning trail, sets things on fire)', 'Torreta lanzallamas (estela ardiente, prende fuego)',
      'Short range: a slow fire blob that leaves a burning trail, sets on fire what it hits and makes them panic. Fuel: chemfuel 1 each, wood 0.3 each.', 'Corto alcance: una bola de fuego lenta que deja una estela ardiente, prende fuego a lo que toca y lo hace huir. Combustible: quimiocombustible 1 cada uno, madera 0,3 cada uno.',
      ['amber flamer', 'lanzallamas ámbar'], { power: 60, cooldown: 3, range: 14.9, burst: 3, between: 10, cost: { Steel: 90, ComponentIndustrial: 2 }, color: '#8a3a1a', sound: 'FireSpew_Resolve', ammo: { label: 'Fuel', cap: 50, perShot: 1, sources: [{ thing: 'Chemfuel', amount: '1' }, { thing: 'WoodLog', amount: '0.3' }] } },
      { glow: true, pj: { damageDef: 'Flame', damageAmountBase: '8', speed: '30' }, x: { trail: 'Fire', trailEvery: '2' }, effects: [{ kind: 'Fire', amount: '6' }, { kind: 'MentalState', mentalState: 'PanicFlee', chance: '0.25', who: 'People' }] }, { kind: 'fireBlob', color: '#ff7a1a' }, 'turretFlame'),
  );
}

// more first pictures (vehicleart.js): turrets (the top points EAST, as the game draws it), projectiles, a beam line
Object.assign(VehicleArt.shapes, {
  turretBase(x, c) { x.fillStyle = '#2a2a2a'; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.fill(); x.fillStyle = VehicleArt.shade(c, 0.8); x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); x.fillStyle = '#444'; for (let a = 0; a < 8; a++) { const r = a * Math.PI / 4; x.fillRect(64 + Math.cos(r) * 34 - 3, 64 + Math.sin(r) * 34 - 3, 6, 6); } },
  turretGun(x, c) { VehicleArt.rrect(x, 40, 46, 40, 36, 8, c, '#1a1a1a'); x.fillStyle = '#1a1a1a'; x.fillRect(78, 58, 44, 12); x.fillStyle = '#555'; x.fillRect(80, 60, 40, 8); },
  turretHeavy(x, c) { VehicleArt.rrect(x, 30, 40, 44, 48, 6, c, '#1a1a1a'); x.fillStyle = '#1a1a1a'; x.fillRect(72, 54, 54, 8); x.fillRect(72, 66, 54, 8); x.fillStyle = '#8a7a50'; x.fillRect(36, 84, 30, 10); },
  turretLaser(x, c) { VehicleArt.rrect(x, 36, 42, 44, 44, 14, c, '#1a1a1a'); x.fillStyle = '#1a1a1a'; x.fillRect(78, 56, 46, 16); x.fillStyle = '#ff5050'; x.fillRect(80, 61, 44, 6); x.fillStyle = '#9fd3ff'; x.beginPath(); x.arc(58, 64, 9, 0, 7); x.fill(); },
  turretCannon(x, c) { x.fillStyle = '#5a3a1a'; x.fillRect(24, 40, 36, 48); x.fillStyle = '#1a1a1a'; x.beginPath(); x.moveTo(40, 50); x.lineTo(124, 56); x.lineTo(124, 72); x.lineTo(40, 78); x.closePath(); x.fill(); x.fillStyle = c; x.fillRect(116, 54, 8, 20); x.fillStyle = '#333'; x.beginPath(); x.arc(42, 64, 16, 0, 7); x.fill(); },
  turretFlame(x, c) { VehicleArt.rrect(x, 34, 44, 40, 40, 10, c, '#1a1a1a'); x.fillStyle = '#1a1a1a'; x.fillRect(72, 58, 46, 12); x.fillStyle = '#ff9a3c'; x.beginPath(); x.moveTo(118, 54); x.lineTo(127, 64); x.lineTo(118, 74); x.fill(); x.fillStyle = '#c8b030'; x.beginPath(); x.arc(46, 64, 10, 0, 7); x.fill(); },
  bullet(x, c) { x.fillStyle = c; x.fillRect(60, 40, 8, 48); x.fillStyle = '#fff6c0'; x.fillRect(62, 40, 4, 20); },
  dart(x, c) { x.fillStyle = c; x.beginPath(); x.moveTo(64, 20); x.lineTo(72, 80); x.lineTo(64, 100); x.lineTo(56, 80); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(62, 30, 4, 30); },
  laserBolt(x, c) { const g = x.createLinearGradient(44, 0, 84, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.35, c); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.65, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(44, 8, 40, 112); },
  beam(x, c) { const g = x.createLinearGradient(0, 40, 0, 88);   /* the game stretches it along the line from left to right */ g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.4, c); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.6, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 40, 128, 48); },
  cannonball(x, c) { x.fillStyle = c; x.beginPath(); x.arc(64, 64, 40, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(50, 50, 12, 0, 7); x.fill(); },
  grenade(x, c) { x.fillStyle = c; x.beginPath(); x.ellipse(64, 70, 26, 34, 0, 0, 7); x.fill(); x.fillStyle = '#333'; x.fillRect(56, 26, 16, 14); x.strokeStyle = '#888'; x.lineWidth = 4; x.beginPath(); x.arc(80, 30, 9, 0, 7); x.stroke(); },
  fireBlob(x, c) { const g = x.createRadialGradient(64, 64, 4, 64, 64, 50); g.addColorStop(0, '#fff6a0'); g.addColorStop(0.4, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fill(); },
});
// one picture in a colour (no _north/_east/_south)
VehicleArt.makeColored = async (kind, path, color) => {
  const base = `${S.project}\\Textures\\${path.replace(/\//g, '\\')}`;
  await api.writeBase64(base + '.png', VehicleArt.b64(VehicleArt.canvas(kind, color, 0)));
  return base + '.png';
};

// plain-words names of the vehicle fields shown by the other cards
Object.assign(window.FIELD_TEXT, {
  'modExtensions/li[0]/projectile': ['Projectile (any)', 'The turret shoots this instead of its gun\'s own bullet: the game\'s, a mod\'s or one you made (a laser, a cannonball...).', 'Proyectil (cualquiera)', 'La torreta dispara esto en vez de la bala de su arma: del juego, de un mod o uno tuyo (un láser, una bala de cañón...).'],
});

// ====================================================== 🔫 how the gun shoots ======================================================
// Range, bullets per shot (a sniper 1, a minigun 25), the time between them (how long the burst lasts), aiming time,
// accuracy at four distances, the rest before shooting again, what it shoots - with a summary (shots per minute, damage
// per second) and ready kinds (sniper, minigun, pistol, assault rifle, shotgun-like, machine pistol).
const GUN = {
  PRESETS: {
    sniper: { range: '44.9', burstShotCount: '1', ticksBetweenBurstShots: '', warmupTime: '3.5', cool: '2.6', acc: ['0.5', '0.7', '0.86', '0.88'] },
    minigun: { range: '30.9', burstShotCount: '25', ticksBetweenBurstShots: '4', warmupTime: '2.5', cool: '2.3', acc: ['0.15', '0.25', '0.25', '0.1'] },
    pistol: { range: '25.9', burstShotCount: '1', ticksBetweenBurstShots: '', warmupTime: '0.3', cool: '1.6', acc: ['0.8', '0.65', '0.35', '0.2'] },
    rifle: { range: '30.9', burstShotCount: '3', ticksBetweenBurstShots: '10', warmupTime: '1', cool: '1.7', acc: ['0.6', '0.7', '0.65', '0.55'] },
    shotgun: { range: '15.9', burstShotCount: '1', ticksBetweenBurstShots: '', warmupTime: '1.2', cool: '1.25', acc: ['0.8', '0.87', '0.77', '0.64'] },
    smg: { range: '22.9', burstShotCount: '5', ticksBetweenBurstShots: '6', warmupTime: '0.9', cool: '1.5', acc: ['0.85', '0.65', '0.35', '0.2'] },
  },
  ACC: [['AccuracyTouch', 'gs.accTouch', '0.8'], ['AccuracyShort', 'gs.accShort', '0.7'], ['AccuracyMedium', 'gs.accMedium', '0.5'], ['AccuracyLong', 'gs.accLong', '0.3']],
  card(card) {
    const e = AR.el();
    const v = AR.kids(AR.child(e, 'verbs'))[0];
    if (!v) { card.appendChild(el('div', 'small dim', t('gs.noVerb'))); return; }
    const sb = AR.child(e, 'statBases');
    const V = (f) => AR.val(v, f), S2 = (f) => AR.val(sb, f);
    const setV = (f, x) => AR.set('verbs/li[0]/' + f, x), setS = (f, x) => AR.set('statBases/' + f, x);
    const pj = StudioEventsUI.defInput('ThingDef', V('defaultProjectile') || '', (x) => setV('defaultProjectile', x)); pj.dataset.key = 'gs#projectile';
    const open = el('button', 'mini', t('tu.openProjectile')); open.dataset.key = 'gs#openProjectile'; open.onclick = () => { const p = V('defaultProjectile'); if (p && (Overview.nodes || []).some(n => n.defName === p)) Builder.select(p); };
    AR.row(card, t('gs.shoots'), pj, open);
    AR.row(card, t('gs.range'), AR.num(V('range'), '24.9', 'gs#range', (x) => setV('range', x)), t('tu.cells'), AR.num(V('minRange'), '0', 'gs#minRange', (x) => setV('minRange', x)), t('tu.minRange'));
    AR.minWarn(card, V('minRange'), V('range'), 'gs#minWarn');
    const n = Number(V('burstShotCount') || 1), tb = Number(V('ticksBetweenBurstShots') || 0);
    AR.row(card, t('gs.bullets'), AR.num(V('burstShotCount'), '1', 'gs#burst', (x) => setV('burstShotCount', x)), t('gs.bulletsHelp'));
    AR.row(card, t('gs.between'), AR.num(V('ticksBetweenBurstShots'), '8', 'gs#between', (x) => setV('ticksBetweenBurstShots', x)), t('gs.betweenHelp', { s: (tb / 60).toFixed(2), burst: ((n - 1) * tb / 60).toFixed(1) }));
    AR.row(card, t('gs.aim'), AR.num(V('warmupTime'), '1', 'gs#aim', (x) => setV('warmupTime', x)), t('gs.aimHelp'));
    AR.row(card, t('gs.cooldown'), AR.num(S2('RangedWeapon_Cooldown'), '1.5', 'gs#cooldown', (x) => setS('RangedWeapon_Cooldown', x)), t('gs.cooldownHelp'));
    const accRow = AR.row(card, t('gs.accuracy'));
    for (const [f, key, ph] of GUN.ACC) accRow.append(el('span', 'small dim', t(key)), AR.num(S2(f), ph, 'gs#' + f, (x) => setS(f, x), '55px'));
    card.appendChild(el('div', 'small dim', t('gs.accHelp')));
    AR.row(card, t('gs.spread'), AR.num(V('forcedMissRadius'), '0', 'gs#spread', (x) => setV('forcedMissRadius', x)), t('gs.spreadHelp'));
    // ready kinds
    const pre = el('select'); pre.dataset.key = 'gs#preset'; pre.appendChild(opt('', t('gs.preset')));
    for (const k of Object.keys(GUN.PRESETS)) pre.appendChild(opt(k, t('gs.p.' + k)));
    pre.onchange = () => {
      const p = GUN.PRESETS[pre.value]; if (!p) return;
      const ops = [];
      for (const f of ['range', 'burstShotCount', 'ticksBetweenBurstShots', 'warmupTime']) ops.push(p[f] === '' ? { op: 'remove', path: 'verbs/li[0]/' + f } : { op: 'set', path: 'verbs/li[0]/' + f, value: p[f] });
      ops.push({ op: 'set', path: 'statBases/RangedWeapon_Cooldown', value: p.cool });
      GUN.ACC.forEach(([f], i) => ops.push({ op: 'set', path: 'statBases/' + f, value: p.acc[i] }));
      Builder.edit(ops);
    };
    AR.row(card, t('gs.kind'), pre);
    // the summary: one round = aim + the burst + the rest
    const aim = Number(V('warmupTime') || 0), cool = Number(S2('RangedWeapon_Cooldown') || 1.5);
    const cycle = aim + (n - 1) * tb / 60 + cool;
    const sum = el('div', 'small'); sum.dataset.key = 'gs#summary';
    sum.textContent = t('gs.summary', { cycle: cycle.toFixed(1), spm: Math.round(n * 60 / Math.max(0.1, cycle)) });
    card.appendChild(sum);
    const pname = V('defaultProjectile');
    if (pname && (Overview.nodes || []).some(x => x.defName === pname)) AR.other(pname).then(o => {
      const dmg = Number(AR.val(AR.child(o?.el, 'projectile'), 'damageAmountBase') || 0);
      if (dmg > 0) sum.textContent += ' ' + t('gs.dps', { d: dmg, dps: (dmg * n / Math.max(0.1, cycle)).toFixed(1) });
    });
  },
};
window.BUILD_SPECIALS.gunShoots = { has: () => true, render: (card) => GUN.card(card) };
window.BUILD_CAPS.push({ id: 'gunShoots', g: 'held', special: 'gunShoots', core: ['rangedWeapon'], t: ['🔫 How it shoots: range, bullets per shot, burst time, aim, accuracy, rest', '🔫 Cómo dispara: alcance, balas por disparo, duración de ráfaga, apuntar, precisión, descanso'], kinds: ['rangedWeapon'] });
