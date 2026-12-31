// AMMUNITION FOR GUNS (plan 6, D3; in the game: Ammo.cs). One maker for all of it: which families there are and which guns use each, the kinds of
// ammunition with their picture, how much people carry, enemies, and what the player can choose in the options. Also one more kind for what you have.
//   res = { who, fams: [{ id, magazine, reload }], kinds: [{ fam, k, own? }], carry, foes, art: { shape: {fam: id}, look } }
'use strict';

const AMMO = {
  MOMENTS: ['MagazineEmpty', 'OutOfAmmo', 'Reloaded'],
  // the families: which guns look like it, the noun of its ammunition (g = gender of the Spanish one), how it is made
  FAMS: [
    { id: 'light', look: 'Light', t: ['light bullets', 'balas ligeras'], one: ['light bullet', 'bala ligera'], g: 1, art: 'rounds', shapes: ['rounds', 'boxed', 'magazines'], cost: [['Steel', 8]], n: 80, work: 400, res: 'Gunsmithing', guns: ['pistols, submachine guns, light rifles', 'pistolas, subfusiles, fusiles ligeros'], price: 0.35 },
    { id: 'heavy', look: 'Heavy', t: ['heavy bullets', 'balas pesadas'], one: ['heavy bullet', 'bala pesada'], g: 1, art: 'belt', shapes: ['belt', 'magazines', 'boxed', 'rounds'], cost: [['Steel', 12]], n: 80, work: 500, res: 'Gunsmithing', guns: ['sniper rifles, machine guns, assault rifles', 'fusiles de francotirador, ametralladoras, fusiles de asalto'], price: 0.5 },
    { id: 'shell', look: 'Shotgun', t: ['shotgun shells', 'cartuchos de escopeta'], one: ['shell', 'cartucho'], g: 0, art: 'shells', shapes: ['shells', 'boxed'], cost: [['Steel', 8]], n: 40, work: 400, res: 'Gunsmithing', guns: ['shotguns', 'escopetas'], price: 0.7 },
    { id: 'arrow', look: 'Bow', t: ['arrows', 'flechas'], one: ['arrow', 'flecha'], g: 1, art: 'arrows', shapes: ['arrows', 'needles'], cost: [['WoodLog', 10]], n: 40, work: 350, res: null, hand: true, guns: ['bows and what tribes throw', 'arcos y lo que lanzan las tribus'], price: 0.35 },
    { id: 'rocket', look: 'Explosive', t: ['launcher grenades', 'granadas de lanzador'], one: ['grenade', 'granada'], g: 1, art: 'rockets', shapes: ['rockets'], cost: [['Steel', 10], ['Chemfuel', 8]], n: 10, work: 600, res: 'Gunsmithing', guns: ['grenade and rocket launchers', 'lanzagranadas y lanzacohetes'], price: 5 },
    { id: 'cell', look: 'Energy', t: ['energy cells', 'celdas de energía'], one: ['cell', 'celda'], g: 1, art: 'cells', shapes: ['cells', 'magazines'], cost: [['Steel', 10], ['Plasteel', 1]], n: 60, work: 600, res: 'ChargedShot', guns: ['charge weapons and lasers', 'armas de carga y láseres'], price: 0.9 },
  ],
  // the kinds: what is different in the gun while it is loaded. f = factors of the gun, x = extra damage, dmg = another kind of damage
  KINDS: [
    { id: 'plain', t: ['', '', ''], col: '#c9a24a', w: 0, common: 1, fams: null, d: ['Nothing special: the gun fires as always.', 'Nada especial: el arma dispara como siempre.'] },
    { id: 'pierce', t: ['armour-piercing', 'perforante', 'perforante'], col: '#3f78b8', f: { armor: 1.8, damage: 0.85 }, w: 2.4, common: 0.4, more: [['Steel', 6]], tags: ['strong', 'smart', 'stone'], fams: ['light', 'heavy', 'shell', 'arrow', 'cell'], d: ['It goes through armour, and hurts a little less.', 'Atraviesa la armadura, y hiere un poco menos.'] },
    { id: 'hollow', t: ['hollow-point', 'expansivo', 'expansiva'], col: '#a83a2c', f: { armor: 0.45, damage: 1.3 }, w: 2.2, common: 0.4, more: [['Steel', 4]], tags: ['blood', 'fierce', 'beast'], fams: ['light', 'heavy', 'arrow'], d: ['A terrible wound on bare skin, almost nothing on armour.', 'Una herida terrible en la piel desnuda, casi nada en una armadura.'] },
    { id: 'fire', t: ['incendiary', 'incendiario', 'incendiaria'], col: '#f08a30', f: { damage: 0.8 }, x: [['Flame', 5, 0.7]], w: 2, common: 0.2, more: [['Chemfuel', 6]], tags: ['fire', 'sun'], fams: ['light', 'heavy', 'shell', 'arrow', 'cell'], d: ['It burns, and can set people on fire.', 'Quema, y puede prender fuego a la gente.'] },
    { id: 'cold', t: ['freezing', 'helado', 'helada'], col: '#78c4e4', f: { damage: 0.85 }, x: [['Frostbite', 5, 0.8]], w: 1.1, common: 0.1, more: [['Steel', 4]], tags: ['cold', 'water'], fams: ['light', 'heavy', 'arrow', 'cell'], d: ['It leaves frostbite around the wound.', 'Deja congelación alrededor de la herida.'] },
    { id: 'emp', t: ['EMP', 'electromagnético', 'electromagnética'], col: '#4fd0ff', f: { damage: 0.6 }, x: [['EMP', 8, 1]], w: 1.5, common: 0.12, more: [['ComponentIndustrial', 1]], tags: ['machine', 'smart', 'mind'], fams: ['light', 'heavy', 'shell', 'cell'], d: ['It stuns mechanoids and turrets, and breaks shields.', 'Aturde a mecanoides y torretas, y rompe escudos.'] },
    { id: 'acid', t: ['acid', 'ácido', 'ácida'], col: '#8fdc3a', f: { damage: 0.8, armor: 1.2 }, x: [['AcidBurn', 5, 0.9]], w: 1, common: 0.1, more: [['Chemfuel', 4]], tags: ['poison', 'alien', 'insect', 'swamp'], fams: ['light', 'heavy', 'shell', 'arrow'], d: ['It keeps burning the skin where it hits.', 'Sigue quemando la piel donde da.'] },
    { id: 'stun', t: ['rubber', 'de goma', 'de goma'], col: '#8a5ac0', f: { damage: 0.35, armor: 0.3 }, x: [['Stun', 6, 0.5]], w: 1.2, common: 0.03, tags: ['calm', 'social', 'heal'], fams: ['light', 'shell'], d: ['It stuns more than it wounds: to take people alive.', 'Aturde más que hiere: para coger a la gente viva.'] },
    { id: 'far', t: ['long-range', 'de largo alcance', 'de largo alcance'], col: '#e9eef2', f: { range: 1.2, warmup: 1.15 }, w: 1.3, common: 0.15, more: [['Steel', 5]], tags: ['fast', 'smart', 'space'], fams: ['heavy', 'light', 'arrow'], d: ['It reaches further, and takes a little longer to aim.', 'Llega más lejos, y se tarda algo más en apuntar.'] },
    { id: 'quick', t: ['quick', 'rápido', 'rápida'], col: '#e0d83a', f: { warmup: 0.75, damage: 0.85 }, w: 1.1, common: 0.2, tags: ['fast'], fams: ['light', 'arrow', 'cell'], d: ['Lighter: they aim sooner, and it hurts less.', 'Más ligera: apuntan antes, y hiere menos.'] },
    { id: 'pellets', t: ['buckshot', 'de perdigones', 'de perdigones'], col: '#d8742e', f: { damage: 0.45, armor: 0.6, range: 0.85 }, pellets: 4, w: 2, common: 0.5, more: [['Steel', 4]], tags: ['beast', 'fierce', 'wood'], fams: ['shell', 'rocket'], d: ['Four at a time, weaker each: deadly from close.', 'Cuatro a la vez, más flojos: mortales de cerca.'] },
    { id: 'heavyload', t: ['overcharged', 'sobrecargado', 'sobrecargada'], col: '#ff5a3a', f: { damage: 1.35, warmup: 1.25 }, w: 1.3, common: 0.15, more: [['Steel', 8]], tags: ['strong', 'fire', 'space'], fams: ['cell', 'rocket', 'heavy'], d: ['It hits harder, and takes longer to aim.', 'Pega más fuerte, y se tarda más en apuntar.'] },
    { id: 'poor', t: ['home-made', 'casero', 'casera'], col: '#8f8a80', f: { damage: 0.75, armor: 0.7, range: 0.9 }, n: 1.6, w: 1, common: 0.7, tags: ['poor', 'rusty', 'old'], fams: ['light', 'heavy', 'shell', 'arrow'], d: ['Bad and cheap: many come out of the same metal.', 'Mala y barata: salen muchas del mismo metal.'] },
  ],
  STATS: { damage: ['RangedWeapon_DamageMultiplier', 'damage', 'daño'], armor: ['RangedWeapon_ArmorPenetrationMultiplier', 'through armour', 'contra armadura'], range: ['RangedWeapon_RangeMultiplier', 'range', 'alcance'], warmup: ['RangedWeapon_WarmupMultiplier', 'time to aim', 'tiempo de apuntar'] },
  HURTS: [['', ['nothing more', 'nada más']], ['Flame', ['fire', 'fuego']], ['Frostbite', ['cold', 'frío']], ['EMP', ['EMP', 'electromagnético']], ['AcidBurn', ['acid', 'ácido']], ['Stun', ['stun', 'aturdimiento']], ['Blunt', ['a blow', 'un golpe']], ['Cut', ['cuts', 'cortes']]],
  WHO: [{ id: 'all', t: ['every gun', 'todas las armas'], v: 2, w: 3 }, { id: 'mine', t: ['only the guns of this mod', 'solo las armas de este mod'], v: 1, w: 1 }, { id: 'off', t: ['none, until the player turns it on', 'ninguna, hasta que el jugador lo active'], v: 0, w: 0.2 }],
  CARRY: [{ id: 'two', t: ['2 magazines', '2 cargadores'], v: 2, w: 1 }, { id: 'three', t: ['3 magazines', '3 cargadores'], v: 3, w: 2.5 }, { id: 'five', t: ['5 magazines', '5 cargadores'], v: 5, w: 1, tags: ['strong', 'fierce'] }],
  FOES: [{ id: 'few', t: ['they bring little, and run out', 'traen poca, y se les acaba'], n: [1, 2], out: true, w: 1, tags: ['poor'] }, { id: 'normal', t: ['they bring 2 to 4 magazines, and then fight hand to hand', 'traen de 2 a 4 cargadores, y luego pelean cuerpo a cuerpo'], n: [2, 4], out: true, w: 3 }, { id: 'endless', t: ['they reload, but never run out', 'recargan, pero no se les acaba nunca'], n: [2, 3], out: false, w: 0.8, tags: ['strong', 'fierce'] }],
  by: (f, id) => AMMO[f].find(x => x.id === id), fam: (id) => AMMO.by('FAMS', id) || AMMO.FAMS[0], kind: (id) => AMMO.by('KINDS', id) || AMMO.KINDS[0],
  have: () => (Overview.nodes || []).find(n => /StudioAmmoDef$/.test(n.kind || '')),
  /** One ammunition with everything worked out: its own numbers over the ones of its kind. */
  of(x) {
    const F = AMMO.fam(x.fam), K = AMMO.kind(x.k), o = x.own || {}, es = K.t[1 + F.g], f = { ...(K.f || {}), ...(o.f || {}) }, hurt = o.hurt !== undefined ? o.hurt : K.x?.[0]?.[0] || '';
    return { F, K, name: o.name || [K.t[0] ? `${K.t[0]} ${F.t[0]}` : F.t[0], es ? F.t[1].replace(/^(\S+)/, `$1`) + ' ' + AMMO.plural(es) : F.t[1]], f, hurt, amount: o.amount ?? K.x?.[0]?.[1] ?? 5, chance: K.x?.[0]?.[2] ?? 1, pellets: o.pellets ?? K.pellets ?? 1, n: o.n ?? Math.round(F.n * (K.n || 1)), cost: [...F.cost, ...(K.more || [])], shape: o.shape || x.shape || F.art, proj: o.proj || '' };
  },
  plural: (s) => /^de |s$/.test(s) ? s : s + 's', pct: (v) => (v >= 1 ? '+' : '') + Math.round((v - 1) * 100) + '%',
  tell(a) { const i = PXL(), l = Object.entries(a.f).filter(([, v]) => v !== 1).map(([k, v]) => `${AMMO.pct(v)} ${AMMO.STATS[k][1 + i]}`); if (a.pellets > 1) l.push(WRK.tx(`${a.pellets} at a time`, `${a.pellets} a la vez`)); if (a.hurt) l.push(`+${WRK.r1(a.amount)} ${AMMO.HURTS.find(h => h[0] === a.hurt)?.[1][i] || a.hurt}`); return l.join(', ') || WRK.tx('as always', 'como siempre'); },
  art(x, seed, look) { const a = AMMO.of(x), kit = KIT.get('ammo'), c = MAKER.ctx({ seed: seed || 5, turn: {}, theme: '', res: {}, opt: {}, strange: 0.1 }, 'a'), pal = kit.palettes[look ?? 0] || kit.palettes[0], base = { ...pal.c }; if (a.F.id === 'arrow') Object.assign(base, kit.palettes[2].c); if (a.F.id === 'cell' && !look) Object.assign(base, kit.palettes[3].c); base.accent = a.K.col; if (a.K.id !== 'plain' && !['arrow', 'cell'].includes(a.F.id)) base.light = '#' + SH.mix(SH.rgb(base.light), SH.rgb(a.K.col), 0.55).map(n => Math.round(n).toString(16).padStart(2, '0')).join(''); return WRK.rollArt(c, 'ammo', {}, { thing: WRK.piece('ammo', 'thing', a.shape, c), detail: { k: 'none', p: {} }, colour: { name: pal.t, c: base, pat: 'none', patAmount: 0.4, patScale: 0.05 } }); },

  // ------------------------------------------------------------------------------------------------ rolling
  rollFams: (c) => AMMO.FAMS.map(f => ({ id: f.id, magazine: 0, reload: 0 })),
  rollKinds(c) {
    if (c.opt.what === 'one') { const F = c.opt.fam && c.opt.fam !== 'any' ? AMMO.fam(c.opt.fam) : c.pick(AMMO.FAMS, () => 1), l = AMMO.KINDS.filter(k => k.fams?.includes(F.id)), k = c.pick(l, x => x.w * WRK.fit(c, x.tags)); return [{ fam: F.id, k: k.id, shape: c.pick(F.shapes, () => 1) }]; }
    const out = []; for (const f of c.res.fams) { const F = AMMO.fam(f.id), shape = c.chance(0.6) ? F.art : c.pick(F.shapes, () => 1); out.push({ fam: f.id, k: 'plain', shape }); for (const k of c.sample(AMMO.KINDS.filter(k => k.fams?.includes(f.id)), ['light', 'heavy', 'shell'].includes(f.id) ? c.int(1, 3) : c.int(0, 2), k => k.w * WRK.fit(c, k.tags))) out.push({ fam: f.id, k: k.id, shape }); } return out;
  },

  // ------------------------------------------------------------------------------------------------ writing it
  itemXml(dn, a, tex, p) { return `  <ThingDef ParentName="ResourceBase">
    <defName>${dn}</defName>
    <label>${Builder.xmlEsc(a.name[0])}</label>
    <description>${Builder.xmlEsc(`${a.K.d[0]} For ${a.F.guns[0]}.`)}</description>
    <graphicData>
      <texPath>${tex}</texPath>
      <graphicClass>Graphic_StackCount</graphicClass>
      <drawSize>0.85</drawSize>
    </graphicData>
    <stackLimit>${a.F.id === 'rocket' ? 50 : 200}</stackLimit>
    <healthAffectsPrice>false</healthAffectsPrice>
    <techLevel>${a.F.id === 'arrow' ? 'Neolithic' : a.F.id === 'cell' ? 'Spacer' : 'Industrial'}</techLevel>
    <statBases>
      <MaxHitPoints>50</MaxHitPoints>
      <MarketValue>${WRK.r2(a.F.price * (1 + 0.35 * (a.K.more || []).length) / (a.K.n || 1))}</MarketValue>
      <Mass>${a.F.id === 'rocket' ? 0.3 : a.F.id === 'light' ? 0.01 : 0.02}</Mass>
      <Flammability>${a.F.id === 'arrow' ? 1 : 0.4}</Flammability>
    </statBases>
    <thingCategories>
      <li>{P}_Ammunition</li>
    </thingCategories>
    <comps>
      <li Class="{NS}.CompProperties_StudioAmmo">
        <family>${a.F.id}</family>
        <common>${a.K.common}</common>${Object.keys(a.f).length ? `\n        <factors>\n${Object.entries(a.f).map(([k, v]) => `          <${AMMO.STATS[k][0]}>${v}</${AMMO.STATS[k][0]}>`).join('\n')}\n        </factors>` : ''}${a.proj ? `\n        <projectile>${a.proj}</projectile>` : ''}${a.hurt ? `\n        <extra>\n          <li>\n            <def>${a.hurt}</def>\n            <amount>${a.amount}</amount>\n            <chance>${a.chance}</chance>\n          </li>\n        </extra>` : ''}${a.pellets > 1 ? `\n        <pellets>${a.pellets}</pellets>` : ''}
      </li>
    </comps>
  </ThingDef>`; },
  recipeXml(rec, dn, a) { const ids = [...new Set(a.cost.map(c => c[0]))], need = ids.map(i => [i, a.cost.filter(c => c[0] === i).reduce((s, c) => s + c[1], 0)]); return `  <RecipeDef>
    <defName>${rec}</defName>
    <label>make ${Builder.xmlEsc(a.name[0])}</label>
    <description>Make ${a.n} ${Builder.xmlEsc(a.name[0])}.</description>
    <jobString>Making ${Builder.xmlEsc(a.name[0])}.</jobString>
    <workAmount>${a.F.work}</workAmount>
    <workSpeedStat>GeneralLaborSpeed</workSpeedStat>
    <workSkill>Crafting</workSkill>
    <effectWorking>${a.F.hand ? 'Tailor' : 'Smith'}</effectWorking>
    <soundWorking>${a.F.hand ? 'Recipe_Tailor' : 'Recipe_Smith'}</soundWorking>
    <ingredients>
${need.map(([d, n]) => `      <li>\n        <filter>\n          <thingDefs>\n            <li>${d}</li>\n          </thingDefs>\n        </filter>\n        <count>${n}</count>\n      </li>`).join('\n')}
    </ingredients>
    <fixedIngredientFilter>
      <thingDefs>
${need.map(([d]) => `        <li>${d}</li>`).join('\n')}
      </thingDefs>
    </fixedIngredientFilter>
    <products>
      <${dn}>${a.n}</${dn}>
    </products>${a.F.res ? `\n    <researchPrerequisite>${a.F.res}</researchPrerequisite>` : ''}
    <recipeUsers>
${(a.F.hand ? ['CraftingSpot', 'FueledSmithy', 'ElectricSmithy'] : ['TableMachining', ...(a.F.id === 'cell' ? ['FabricationBench'] : [])]).map(x => `      <li>${x}</li>`).join('\n')}
    </recipeUsers>
  </RecipeDef>`; },
  /** What all the ammunition of the mod shares, written once: the category, the job of reloading, and the idea of fetching rounds. */
  async shared(P) {
    const f = `${S.project}\\Defs\\StudioShared_Ammo.xml`; if (await api.exists(f)) return; const NS = await StudioEventsUI.namespace();
    await api.write(f, `<?xml version="1.0" encoding="utf-8"?>\n<!-- Shared by the Studio's ammunition (written once). -->\n<Defs>\n  <ThingCategoryDef>\n    <defName>${P}_Ammunition</defName>\n    <label>ammunition</label>\n    <parent>Items</parent>\n    <iconPath>UI/Icons/ThingCategories/WeaponsRanged</iconPath>\n  </ThingCategoryDef>\n  <JobDef>\n    <defName>${P}_Reload</defName>\n    <driverClass>${NS}.JobDriver_StudioReload</driverClass>\n    <reportString>reloading.</reportString>\n    <casualInterruptible>false</casualInterruptible>\n    <alwaysShowWeapon>true</alwaysShowWeapon>\n  </JobDef>\n  <ThinkTreeDef>\n    <defName>${P}_FetchAmmo</defName>\n    <insertTag>Humanlike_PreMain</insertTag>\n    <insertPriority>50</insertPriority>\n    <thinkRoot Class="${NS}.JobGiver_StudioAmmo" />\n  </ThinkTreeDef>\n</Defs>\n`);
    await SENT.setSpanish({ [`${P}_Ammunition.label`]: 'munición', [`${P}_Reload.reportString`]: 'recargando.' });
  },
  async make(res, st) {
    const P = await Builder.prefix(), name = WRK.names(P), defs = [], es = {}, all = st.opt.what !== 'one'; let first = null; await AMMO.shared(P);
    if (all) {
      const dn = first = name('Ammunition_Rules'), opt = name('AmmoOptions'), key = P.toLowerCase() + '_ammo', W = AMMO.by('WHO', res.who?.id) || AMMO.WHO[0], C = AMMO.by('CARRY', res.carry?.id) || AMMO.CARRY[1], E = AMMO.by('FOES', res.foes?.id) || AMMO.FOES[1];
      res.fams.forEach((f, i) => { es[`${dn}.families.${i}.label`] = AMMO.fam(f.id).t[1]; }); es[dn + '.label'] = 'munición'; es[dn + '.description'] = 'Qué munición usa cada arma.';
      defs.push(`  <{NS}.StudioAmmoDef>
    <defName>${dn}</defName>
    <label>ammunition</label>
    <description>Which ammunition each gun uses.</description>
    <families>
${res.fams.map(f => { const F = AMMO.fam(f.id); return `      <li>\n        <id>${F.id}</id>\n        <label>${F.t[0]}</label>\n        <looks>\n          <li>${F.look}</li>\n        </looks>${f.magazine ? `\n        <magazine>${f.magazine}</magazine>` : ''}${f.reload ? `\n        <reload>${f.reload}</reload>` : ''}\n      </li>`; }).join('\n')}
    </families>
    <setting>${key}</setting>
    <magazines>${C.v}</magazines>
    <enemiesRunOut>${E.out}</enemiesRunOut>
    <enemyMagazines>${E.n[0]}~${E.n[1]}</enemyMagazines>
  </{NS}.StudioAmmoDef>`, `  <{NS}.StudioSettingsDef>
    <defName>${opt}</defName>
    <label>ammunition</label>
    <settings>
      <li>
        <key>${key}</key>
        <label>Guns need ammunition</label>
        <description>You can change it in the middle of a game: nothing is lost.</description>
        <kind>Choice</kind>
        <defaultValue>${W.v}</defaultValue>
        <choices>
          <li>
            <label>no</label>
            <value>0</value>
          </li>
          <li>
            <label>only the guns of this mod</label>
            <value>1</value>
          </li>
          <li>
            <label>every gun</label>
            <value>2</value>
          </li>
        </choices>
      </li>
    </settings>
  </{NS}.StudioSettingsDef>`); Object.assign(es, { [opt + '.label']: 'munición', [opt + '.settings.0.label']: 'Las armas necesitan munición', [opt + '.settings.0.description']: 'Puedes cambiarlo a mitad de partida: no se pierde nada.', [opt + '.settings.0.choices.0.label']: 'no', [opt + '.settings.0.choices.1.label']: 'solo las armas de este mod', [opt + '.settings.0.choices.2.label']: 'todas las armas' });
    }
    for (const [i, x] of res.kinds.entries()) {
      const a = AMMO.of(x), n = Builder.camel(a.name[0]), dn = name('Ammo_' + n), rec = name('Make' + n), w = await SPR.save(KIT.get('ammo'), AMMO.art(x, st.seed + i, res.look?.id), {}, `Things/${P}/Ammo/${dn.slice(P.length + 1)}`, { seed: st.seed + i, theme: st.theme, strange: st.strange }); first = first || dn;
      defs.push(AMMO.itemXml(dn, a, w.tex).replace('{P}', P), AMMO.recipeXml(rec, dn, a)); es[dn + '.label'] = a.name[1]; es[dn + '.description'] = `${a.K.d[1]} Para ${a.F.guns[1]}.`; es[rec + '.label'] = `hacer ${a.name[1]}`; es[rec + '.description'] = `Hace ${a.n} ${a.name[1]}.`; es[rec + '.jobString'] = `Haciendo ${a.name[1]}.`;
    }
    return WRK.write('Ammo', defs, es, first);
  },

  // ------------------------------------------------------------------------------------------------ the maker
  recipe() {
    const tx = WRK.tx, key = 'amm', all = (st) => st.opt.what !== 'one', num = (v, k, on, w) => AR.num(v, '', k, (x) => x !== '' && isFinite(+x) && +x >= 0 && on(+x), w || '54px'), pic = (x, i, st, w, at = 2) => WRK.pic('ammo', AMMO.art(x, st.seed + i, st.res.look?.id), at, w), chip = (k) => { const s = el('span', 'sprsw'); s.style.background = AMMO.kind(k).col; return s; };
    return {
      id: 'ammo', icon: '🔸', t: ['Ammunition for guns', 'Munición para las armas'], d: ['Guns have a magazine, spend bullets and are reloaded. Kinds of bullets that burn, go through armour, stun… The player chooses if every gun needs them. Without Combat Extended.', 'Las armas tienen cargador, gastan balas y se recargan. Tipos de bala que queman, atraviesan armaduras, aturden… El jugador elige si las necesitan todas. Sin Combat Extended.'],
      options: [{ id: 'what', t: ['Make', 'Hacer'], def: 'all', values: [['all', ['ammunition for the whole game', 'munición para todo el juego']], ['one', ['one more kind for what I have', 'un tipo más para lo que tengo']]] }, { id: 'fam', t: ['For', 'Para'], def: 'any', when: (st) => st.opt.what === 'one', values: [['any', ['any guns', 'cualquier arma']], ...AMMO.FAMS.map(f => [f.id, f.guns])] }],
      head: (res, st) => { const h = el('div', 'sprhead'), p = el('div', 'sprpics'), f = el('div', 'crefacts'), n = res.kinds.length; h.style.background = SPR.ground; f.dataset.key = 'mk#amm#facts'; res.kinds.slice(0, 16).forEach((x, i) => { const w = pic(x, i, st, n > 9 ? 70 : n > 3 ? 92 : 150); w.title = AMMO.of(x).name[PXL()]; p.appendChild(w); }); h.appendChild(p); const row = (a, b, cls) => { const d = el('div', 'small ' + (cls || '')); d.append(el('b', '', a + ' '), b); f.appendChild(d); };
        for (const x of res.kinds.filter(x => all(st) ? x.k !== 'plain' : true).slice(0, 8)) { const a = AMMO.of(x); row(a.name[PXL()] + ':', AMMO.tell(a)); } if (all(st)) row(tx('Guns:', 'Armas:'), (AMMO.by('WHO', res.who?.id) || AMMO.WHO[0]).t[PXL()] + tx(' (the player can change it in the options)', ' (el jugador puede cambiarlo en las opciones)')); if (all(st) && AMMO.have()) row('⚠', tx('this mod already has ammunition. For another kind choose "one more kind".', 'este mod ya tiene munición. Para otro tipo elige «un tipo más».'), 'bad'); if (!all(st) && !AMMO.have()) row('⚠', tx('this mod has no ammunition yet: make first the one for the whole game, or no gun will use this.', 'este mod no tiene munición todavía: haz primero la de todo el juego, o ninguna arma usará esta.'), 'bad'); h.appendChild(f); return h; },
      title: (res, st) => all(st) ? tx(`Ammunition: ${res.kinds.length} kinds`, `Munición: ${res.kinds.length} tipos`) : res.kinds[0] ? AMMO.of(res.kinds[0]).name[PXL()] : '—',
      lines: [
        Object.assign(WRK.one(key, 'who', ['Which guns need it', 'Qué armas la necesitan'], AMMO.WHO), { when: all }),
        { id: 'fams', t: ['Families', 'Familias'], when: all, roll: AMMO.rollFams, show: (v) => v.map(f => AMMO.fam(f.id).t[PXL()] + (f.magazine ? ` (${f.magazine})` : '')).join(', '),
          edit: (v, c, set) => { const b = el('div'), put = (i, x) => set(v.map((f, j) => j === i ? { ...f, ...x } : f)); v.forEach((f, i) => { const F = AMMO.fam(f.id), r = el('div', 'whrow'), del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#amm#fDel#${i}`; del.onclick = () => set(v.filter((_, j) => j !== i)); r.append(el('b', 'small', F.t[PXL()]), el('span', 'small dim', F.guns[PXL()]), el('span', 'small', tx('magazine', 'cargador')), num(f.magazine, `mk#amm#fMag#${i}`, (x) => put(i, { magazine: Math.min(500, Math.round(x)) })), el('span', 'small', tx('seconds to reload', 'segundos en recargar')), num(f.reload, `mk#amm#fRel#${i}`, (x) => put(i, { reload: Math.min(60, x) })), del); b.appendChild(r); }); const rest = AMMO.FAMS.filter(f => !v.some(q => q.id === f.id)); if (rest.length) b.appendChild(PX.sel([['', tx('＋ another family', '＋ otra familia')], ...rest.map(f => [f.id, f.t[PXL()]])], '', 'mk#amm#fAdd', (x) => x && set([...v, { id: x, magazine: 0, reload: 0 }]))); b.appendChild(el('div', 'small dim', tx('0 = by what each gun is (a pistol 10, a machine gun 60…). A family you take out needs no ammunition.', '0 = según lo que sea cada arma (una pistola 10, una ametralladora 60…). Una familia que quites no necesita munición.'))); return b; } },
        { id: 'kinds', t: ['Kinds of ammunition', 'Tipos de munición'], roll: AMMO.rollKinds, show: (v) => { const d = el('div'); for (const x of v) { const a = AMMO.of(x), r = el('div'); r.append(chip(x.k), ` ${a.name[PXL()]}`, el('span', 'small dim', x.k === 'plain' && !x.own ? '' : ' ' + AMMO.tell(a))); d.appendChild(r); } return d; },
          edit: (v, c, set) => { const b = el('div'), own = (i, x) => set(v.map((k, j) => j === i ? { ...k, own: { ...k.own, ...x } } : k)); v.forEach((x, i) => { const a = AMMO.of(x), box = el('div', 'bsub'), r = el('div', 'whrow'), q = el('div', 'whrow'), del = el('button', 'mini fdel', '×'); del.dataset.key = `mk#amm#kDel#${i}`; del.onclick = () => set(v.filter((_, j) => j !== i));
            r.append(chip(x.k), PX.txt(a.name[0], 'English', `mk#amm#kEn#${i}`, (n) => n && own(i, { name: [n, a.name[1]] }), '150px'), PX.txt(a.name[1], 'Español', `mk#amm#kEs#${i}`, (n) => n && own(i, { name: [a.name[0], n] }), '150px'), PX.sel(KIT.get('ammo').places[0].kinds.map(k => [k.id, k.t[PXL()]]), a.shape, `mk#amm#kSh#${i}`, (n) => own(i, { shape: n })), el('span', 'small', tx('made at once', 'por tanda')), num(a.n, `mk#amm#kN#${i}`, (n) => n >= 1 && own(i, { n: Math.round(n) })), del);
            for (const k in AMMO.STATS) q.append(el('span', 'small' + (a.f[k] ? '' : ' dim'), AMMO.STATS[k][1 + PXL()] + ' ×'), num(a.f[k] ?? 1, `mk#amm#k${k}#${i}`, (n) => n > 0 && own(i, { f: { ...a.f, [k]: Math.min(10, n) } }), '46px')); q.append(el('span', 'small', tx('and', 'y')), PX.sel(AMMO.HURTS.map(h => [h[0], h[1][PXL()]]), a.hurt, `mk#amm#kHurt#${i}`, (n) => own(i, { hurt: n }))); if (a.hurt) q.append(num(a.amount, `mk#amm#kAm#${i}`, (n) => own(i, { amount: n }), '46px')); q.append(el('span', 'small', tx('pellets', 'perdigones')), num(a.pellets, `mk#amm#kPel#${i}`, (n) => own(i, { pellets: Math.max(1, Math.min(12, Math.round(n))) }), '46px'));
            const mine = (Overview.nodes || []).filter(n => n.kind === 'ThingDef' && /Bullet|Proj|Shot|Arrow/i.test(n.defName)); if (mine.length) q.append(el('span', 'small', tx('flies as', 'vuela como')), PX.sel([['', tx('the one of the gun', 'el del arma')], ...mine.map(n => [n.defName, n.label || n.defName])], a.proj, `mk#amm#kPr#${i}`, (n) => own(i, { proj: n }))); box.append(r, q); b.appendChild(box); });
            const fams = all(c.st) ? c.res.fams.map(f => f.id) : AMMO.FAMS.map(f => f.id), o = []; for (const f of fams) for (const k of AMMO.KINDS) if ((!k.fams || k.fams.includes(f)) && !v.some(x => x.fam === f && x.k === k.id)) o.push([`${f}|${k.id}`, AMMO.of({ fam: f, k: k.id }).name[PXL()]]); if (all(c.st) || !v.length) b.appendChild(PX.sel([['', tx('＋ another one', '＋ otra')], ...o], '', 'mk#amm#kAdd', (x) => { if (!x) return; const [fam, k] = x.split('|'); set([...v, { fam, k, shape: v.find(q => q.fam === fam)?.shape }]); })); return b; } },
        Object.assign(WRK.one(key, 'carry', ['What people carry', 'Lo que lleva la gente'], AMMO.CARRY), { when: all }), Object.assign(WRK.one(key, 'foes', ['Enemies', 'Los enemigos'], AMMO.FOES), { when: all }),
        { id: 'look', t: ['Colours', 'Colores'], roll: (c) => ({ id: c.pick(KIT.get('ammo').palettes.map((p, i) => ({ i, p })), q => q.p.w * (q.i ? 0.4 : 1.6) * WRK.fit(c, q.p.tags)).i }), show: (v) => KIT.get('ammo').palettes[v.id].t[PXL()], edit: (v, c, set) => { const b = el('div', 'whrow'); KIT.get('ammo').palettes.forEach((p, i) => { const q = el('button', 'mini' + (v.id === i ? ' active' : ''), p.t[PXL()]); q.dataset.key = `mk#amm#look#${i}`; q.onclick = () => set({ id: i }); b.appendChild(q); }); return b; } },
      ],
      points: (res, st) => { const l = res.kinds.map(AMMO.of), S1 = (a) => { let v = 1; for (const [k, x] of Object.entries(a.f)) v *= k === 'warmup' ? 1 / Math.sqrt(x) : k === 'armor' ? Math.pow(x, 0.45) : x; return v * (a.pellets > 1 ? a.pellets : 1) + (a.hurt ? a.amount * 0.035 : 0); }, best = l.reduce((m, a) => S1(a) > S1(m || a) ? a : m || a, null), g = best ? S1(best) : 0, lost = res.fams && all(st) ? res.fams.find(f => !res.kinds.some(k => k.fam === f.id)) : null, off = all(st) ? res.kinds.find(k => !res.fams.some(f => f.id === k.fam)) : null;
        return { good: WRK.r1(Math.max(0, (g - 1) * 5)), bad: all(st) ? 2 : 0, cls: g > 2 || lost || off || !l.length ? 'bad' : '', text: !l.length ? tx('add at least one', 'añade al menos una') : off ? tx(`no family uses "${AMMO.of(off).name[0]}"`, `ninguna familia usa «${AMMO.of(off).name[1]}»`) : lost ? tx(`there are no ${AMMO.fam(lost.id).t[0]}: those guns will not need ammunition`, `no hay ${AMMO.fam(lost.id).t[1]}: esas armas no necesitarán munición`) : g > 2 ? tx(`"${best.name[0]}" is worth ${WRK.r1(g)} normal ones: too much`, `«${best.name[1]}» vale por ${WRK.r1(g)} normales: demasiado`) : tx('running out of bullets is part of the game now', 'quedarse sin balas ahora es parte del juego') }; },
      card: (res, st) => { const d = el('div'), g = el('div', 'guncard'); res.kinds.slice(0, 3).forEach((x, i) => g.append(pic(x, i, st, 62))); d.append(el('b', '', all(st) ? tx(`${res.kinds.length} kinds`, `${res.kinds.length} tipos`) : res.kinds[0] ? AMMO.of(res.kinds[0]).name[PXL()] : ''), g); return d; },
      make: (res, st) => { if (!res.kinds.length) throw new Error(tx('There is nothing to make.', 'No hay nada que hacer.')); return AMMO.make(res, st); },
    };
  },
};
MAKER.recipes.push(AMMO.recipe());

// ------------------------------------------------------------------------------------------------ the cards: the rules, a gun, an ammunition
{
  const tx = (a, b) => PX.tx(a, b), SP = window.BUILD_SPECIALS, small = (s) => el('span', 'small', s), v = (e, f, d = '') => PX.child(e, f)?.textContent.trim() || d, lis = (e, f) => { const x = PX.child(e, f); return x ? PX.kids(x).filter(q => q.tagName === 'li') : []; }, famSel = (val, k, on) => PX.sel([...AMMO.FAMS.map(f => [f.id, f.t[PXL()]]), ...(val && !AMMO.FAMS.some(f => f.id === val) ? [[val, val]] : [])], val, k, on);
  SP.ammoCard = { has: () => true, render(card) {
    const e = PX.el(); card.appendChild(el('b', 'small', tx('Families, and which guns use each', 'Familias, y qué armas usan cada una')));
    lis(e, 'families').forEach((f, i) => { const P = `families/li[${i}]/`, b = el('div', 'bsub'), r = el('div', 'whrow'), g = el('div', 'bchips'), del = el('button', 'mini fdel', '×'); del.dataset.key = `am#del#${i}`; del.onclick = () => Builder.edit([{ op: 'remove', path: `families/li[${i}]` }]); r.append(PX.txt(v(f, 'label'), '', `am#label#${i}`, (x) => x && PX.set(P + 'label', x), '130px'), small(tx('magazine (0 = by the gun)', 'cargador (0 = según el arma)')), PX.num(v(f, 'magazine', '0'), '0', `am#mag#${i}`, (x) => PX.set(P + 'magazine', x), '56px'), small(tx('seconds to reload', 'segundos en recargar')), PX.num(v(f, 'reload', '0'), '0', `am#rel#${i}`, (x) => PX.set(P + 'reload', x), '56px'), del); lis(f, 'looks').forEach(l => g.append(small((AMMO.FAMS.find(x => x.look === l.textContent.trim())?.guns || [l.textContent, l.textContent])[PXL()]))); lis(f, 'guns').forEach((l, j) => { const q = el('button', 'mini active', l.textContent.trim() + ' ×'); q.dataset.key = `am#gun#${i}#${j}`; q.onclick = () => Builder.edit([{ op: 'remove', path: `${P}guns/li[${j}]` }]); g.appendChild(q); }); const w = StudioEventsUI.defInput('ThingDef', '', (x) => x && Builder.edit([{ op: 'addItem', path: P + 'guns', value: x }])); w.dataset.key = `am#gunAdd#${i}`; g.append(small(tx('＋ this gun too', '＋ esta arma también')), w); b.append(r, g); card.appendChild(b); });
    const r = el('div', 'whrow'), E = v(e, 'enemyMagazines', '2~4').split('~'); r.append(small(tx('people carry this many magazines', 'la gente lleva tantos cargadores')), PX.num(v(e, 'magazines', '3'), '3', 'am#magazines', (x) => PX.set('magazines', x), '56px'), small(tx('enemies, from', 'los enemigos, de')), PX.num(E[0], '2', 'am#e0', (x) => PX.set('enemyMagazines', `${x}~${Math.max(+x, +(E[1] ?? E[0]))}`), '50px'), small(tx('to', 'a')), PX.num(E[1] ?? E[0], '4', 'am#e1', (x) => PX.set('enemyMagazines', `${Math.min(+x, +E[0])}~${x}`), '50px'), PX.sel([['true', tx('and they can run out', 'y se les puede acabar')], ['false', tx('and never run out', 'y no se les acaba')]], v(e, 'enemiesRunOut', 'true'), 'am#out', (x) => PX.set('enemiesRunOut', x))); card.append(r, el('div', 'small dim', tx('Another kind of bullet: 🎲 Makers > Ammunition > one more kind. Turrets, mechanoids, grenades and single use weapons never need any.', 'Otro tipo de bala: 🎲 Creadores > Munición > un tipo más. Torretas, mecanoides, granadas y armas de un solo uso nunca necesitan.')));
  } };
  const comp = (cls) => () => { const e = PX.el(), i = AR.compIndex(e, cls); return i < 0 ? null : { x: PX.kids(PX.child(e, 'comps'))[i], P: `comps/li[${i}]/` }; }, add = (cls, fam) => async () => { await Builder.edit([{ op: 'addItem', path: 'comps', cls: `${await StudioEventsUI.namespace()}.${cls}` }, { op: 'set', path: 'comps/li[last]/family', value: fam }]); await StudioEventsUI.build(); }, none = () => AMMO.have() ? null : el('div', 'small dim', tx('⚠ This mod has no ammunition rules yet: make them in 🎲 Makers > Ammunition, or this does nothing.', '⚠ Este mod no tiene reglas de munición todavía: hazlas en 🎲 Creadores > Munición, o esto no hará nada.'));
  SP.gunAmmo = { get: comp('CompProperties_StudioGun'), has: () => !!SP.gunAmmo.get(), add: add('CompProperties_StudioGun', 'light'), render(card) { const c = SP.gunAmmo.get(); if (!c) return; const r = el('div', 'whrow'); r.append(small(tx('it fires', 'dispara')), famSel(v(c.x, 'family', 'light'), 'ga#family', (x) => PX.set(c.P + 'family', x)), small(tx('magazine', 'cargador')), PX.num(v(c.x, 'magazine', '0'), '0', 'ga#mag', (x) => PX.set(c.P + 'magazine', x), '56px'), small(tx('seconds to reload', 'segundos en recargar')), PX.num(v(c.x, 'reload', '0'), '0', 'ga#rel', (x) => PX.set(c.P + 'reload', x), '56px'), small(tx('(0 = by what the gun is)', '(0 = según lo que sea el arma)'))); card.append(r, ...[none()].filter(Boolean)); } };
  SP.ammoItem = { get: comp('CompProperties_StudioAmmo'), has: () => !!SP.ammoItem.get(), add: add('CompProperties_StudioAmmo', 'light'), render(card) {
    const c = SP.ammoItem.get(); if (!c) return; const r = el('div', 'whrow'), q = el('div', 'whrow'), F = PX.child(c.x, 'factors'), X = lis(c.x, 'extra')[0]; r.append(small(tx('for the guns that fire', 'para las armas que disparan')), famSel(v(c.x, 'family', 'light'), 'ai#family', (x) => PX.set(c.P + 'family', x)), small(tx('pellets', 'perdigones')), PX.num(v(c.x, 'pellets', '1'), '1', 'ai#pel', (x) => PX.set(c.P + 'pellets', x), '50px'), small(tx('enemies come with it (0 to 1)', 'los enemigos la traen (0 a 1)')), PX.num(v(c.x, 'common', '1'), '1', 'ai#common', (x) => PX.set(c.P + 'common', x), '50px'));
    for (const k in AMMO.STATS) q.append(small(AMMO.STATS[k][1 + PXL()] + ' ×'), PX.num((F && v(F, AMMO.STATS[k][0])) || '1', '1', `ai#${k}`, (x) => PX.set(`${c.P}factors/${AMMO.STATS[k][0]}`, x), '50px')); q.append(small(tx('and', 'y')), PX.sel(AMMO.HURTS.map(h => [h[0], h[1][PXL()]]), X ? v(X, 'def') : '', 'ai#hurt', (x) => Builder.edit(!x ? [{ op: 'remove', path: c.P + 'extra' }] : X ? [{ op: 'set', path: c.P + 'extra/li[0]/def', value: x }] : [{ op: 'addItem', path: c.P + 'extra', value: '' }, { op: 'set', path: c.P + 'extra/li[last]/def', value: x }, { op: 'set', path: c.P + 'extra/li[last]/amount', value: '5' }]))); if (X) q.append(PX.num(v(X, 'amount', '5'), '5', 'ai#amount', (x) => PX.set(c.P + 'extra/li[0]/amount', x), '50px'));
    const pr = StudioEventsUI.defInput('ThingDef', v(c.x, 'projectile'), (x) => PX.set(c.P + 'projectile', x)); pr.dataset.key = 'ai#proj'; const z = el('div', 'whrow'); z.append(small(tx('flies as another projectile (empty = the one of the gun)', 'vuela como otro proyectil (vacío = el del arma)')), pr); card.append(r, q, z, ...[none()].filter(Boolean));
  } };
  window.BUILD_CAPS.push({ id: 'ammoSetup', g: 'basic', special: 'ammoCard', core: ['ammoRules'], t: ['🔸 Ammunition: which guns use what', '🔸 Munición: qué arma usa qué'], kinds: ['ammoRules'] },
    { id: 'gunAmmo', g: 'comps', special: 'gunAmmo', comp: 'CompProperties_StudioGun', t: ['🔸 Its magazine and its ammunition', '🔸 Su cargador y su munición'], kinds: ['rangedWeapon'] }, { id: 'ammoItem', g: 'comps', special: 'ammoItem', comp: 'CompProperties_StudioAmmo', t: ['🔸 It is ammunition for guns', '🔸 Es munición para armas'], kinds: ['item'] });
}
