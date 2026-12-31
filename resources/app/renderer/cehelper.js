// WORKS WITH COMBAT EXTENDED (plan 3, M6). Combat Extended changes how guns, blades and armour work: a mod without a patch for it has guns
// without ammo and armour made of paper. This looks at the things of the project, says what each one is like (you can change it) and writes
// the patch in Compat\CombatExtended, a folder the game only reads when Combat Extended is on (LoadFolders.xml).
// The numbers of each kind of gun are the ones Combat Extended gives to the game's own gun of that kind (its patches, version for 1.7).
'use strict';

const CE = {
  ID: 'CETeam.CombatExtended', DIR: 'Compat\\CombatExtended', tx: (en, es) => MORE.tx(en, es),
  FILE: () => `${S.project}\\${CE.DIR}\\Patches\\Studio_CombatExtended.xml`,
  // id: [name, mass, bulk, sights, spread, sway, cooldown, recoil, warmup, range, burst, ticks between, magazine, reload, one at a time, aimed burst, aim, ammo, bullet]
  GUNS: {
    revolver: [['revolver', 'revólver'], 1.39, 2.79, 0.7, 0.16, 1.39, 0.49, 2.96, 0.6, 12, 1, 0, 6, 4.6, 0, 0, 'Snapshot', '44Magnum', 'Bullet_44Magnum_FMJ'],
    pistol: [['pistol', 'pistola'], 1.11, 2.1, 0.7, 0.17, 1.07, 0.38, 2.72, 0.6, 12, 1, 0, 7, 4, 0, 0, 'Snapshot', '45ACP', 'Bullet_45ACP_FMJ'],
    machinePistol: [['machine pistol', 'pistola ametralladora'], 2.84, 2.95, 0.7, 0.16, 1.93, 0.36, 1.71, 0.6, 12, 6, 3, 30, 4, 0, 3, 'Snapshot', '45ACP', 'Bullet_45ACP_FMJ'],
    smg: [['submachine gun', 'subfusil'], 2.5, 4.5, 1, 0.14, 0.94, 0.37, 1.79, 0.6, 25, 6, 6, 25, 4, 0, 3, 'Snapshot', '45ACP', 'Bullet_45ACP_FMJ'],
    shotgun: [['shotgun', 'escopeta'], 3.05, 10, 1, 0.14, 1.31, 0.99, 2.72, 0.6, 16, 1, 0, 5, 0.85, 1, 0, 'Snapshot', '12Gauge', 'Bullet_12Gauge_Buck'],
    bolt: [['hunting rifle, one shot at a time', 'rifle de caza, tiro a tiro'], 4.19, 12.6, 1, 0.02, 1.68, 1.17, 2.04, 1.1, 55, 1, 0, 10, 4.3, 0, 0, 'AimedShot', '303British', 'Bullet_303British_FMJ'],
    rifle: [['assault rifle', 'fusil de asalto'], 3.26, 10.03, 1, 0.07, 1.33, 0.36, 1.5, 1.1, 55, 6, 4, 30, 4, 0, 3, 'AimedShot', '556x45mmNATO', 'Bullet_556x45mmNATO_FMJ'],
    sniper: [['sniper rifle', 'rifle de francotirador'], 7.3, 11.92, 2.6, 0.05, 1.35, 1.36, 1.5, 1.8, 75, 1, 0, 5, 4, 0, 0, 'AimedShot', '762x51mmNATO', 'Bullet_762x51mmNATO_FMJ'],
    lmg: [['machine gun', 'ametralladora'], 8.7, 12.9, 1, 0.05, 1.37, 0.56, 1.38, 1.3, 62, 10, 7, 50, 4.9, 0, 5, 'SuppressFire', '303British', 'Bullet_303British_FMJ'],
    minigun: [['minigun', 'minigun'], 20, 10, 1, 0.06, 3.22, 0.35, 0.97, 2.1, 62, 50, 2, 250, 9.2, 0, 25, 'Snapshot', '762x51mmNATO', 'Bullet_762x51mmNATO_FMJ'],
    charge: [['charge rifle (energy)', 'fusil de carga (energía)'], 3, 7, 1.1, 0.08, 1.2, 0.36, 1.46, 1, 55, 6, 5, 30, 4, 0, 3, 'AimedShot', '6x24mmCharged', 'Bullet_6x24mmCharged'],
    lance: [['charge lance (one strong shot)', 'lanza de carga (un tiro fuerte)'], 8, 13, 1, 0.01, 0.88, 0.36, 0.92, 1.3, 62, 1, 0, 10, 4, 0, 0, 'AimedShot', '5x35mmCharged', 'Bullet_5x35mmCharged'],
    fire: [['fire launcher', 'lanzallamas de granadas'], 8, 10, 1.1, 0.15, 1.8, 0.43, 3.87, 1, 40, 1, 0, 5, 0.85, 1, 0, 'SuppressFire', '30x64mmFuel', 'Bullet_30x64mmFuel_Incendiary'],
    bow: [['short bow', 'arco corto'], 0.8, 3, 0.8, 1, 2, 1, 0, 1, 14, 1, 0, 0, 0, 0, 0, '', 'Arrow', 'Projectile_Arrow_Stone'],
    greatbow: [['great bow', 'arco largo'], 3, 5, 0.8, 1, 2, 1, 0, 1.3, 30, 1, 0, 0, 0, 0, 0, '', 'GreatArrow', 'Projectile_GreatArrow_Stone'],
  },
  SHAPES: [['Humanoid', ['like a person', 'como una persona']], ['Quadruped', ['four legs', 'cuatro patas']], ['QuadrupedLow', ['four legs, low (crocodile)', 'cuatro patas, bajo (cocodrilo)']], ['QuadrupedTall', ['four legs, tall (giraffe)', 'cuatro patas, alto (jirafa)']], ['Birdlike', ['like a bird', 'como un ave']], ['Serpentine', ['like a snake', 'como una serpiente']]],
  /** What is this gun most like? By its words first, then by its numbers. */
  guess(o) {
    const w = (o.def + ' ' + o.label).toLowerCase(), has = (r) => r.test(w);
    if (has(/great ?bow|longbow|arco largo/)) return 'greatbow'; if (has(/\bbow\b|bow_|arco|crossbow|ballesta/)) return 'bow'; if (has(/revolver|revólver/)) return 'revolver'; if (has(/shotgun|escopeta/)) return 'shotgun'; if (has(/minigun|gatling/)) return 'minigun';
    if (has(/sniper|francotirador/)) return 'sniper'; if (has(/lance|railgun/)) return 'lance'; if (has(/charge|plasma|laser|láser|energy|pulse/)) return o.burst > 1 ? 'charge' : 'lance'; if (has(/incendiary|flame|fire launcher|lanzallamas/)) return 'fire'; if (has(/lmg|machine ?gun|ametralladora/)) return 'lmg'; if (has(/smg|subfusil/)) return 'smg'; if (has(/machine ?pistol/)) return 'machinePistol'; if (has(/pistol|pistola/)) return 'pistol';
    if (o.burst >= 15) return 'minigun'; if (o.burst >= 5) return 'lmg'; if (o.burst > 1) return o.range < 24 ? 'smg' : 'rifle'; return o.range >= 40 ? 'sniper' : o.range >= 30 ? 'bolt' : 'pistol';
  },
  shape(body) { return /Bird|Chicken/i.test(body) ? 'Birdlike' : /Snake|Worm/i.test(body) ? 'Serpentine' : /Human|Monkey|Mech.*(Pikeman|Scyther)/i.test(body) ? 'Humanoid' : /Turtle|Beetle|Lizard/i.test(body) ? 'QuadrupedLow' : 'Quadruped'; },

  /** The things of the project that Combat Extended has something to say about. */
  async scan() {
    const old = new Map(); if (S.project && await api.exists(CE.FILE())) for (const m of (await api.read(CE.FILE())).matchAll(/<!-- studio (\S+) (\S+) (\S+) (\S+) (\S+) -->/g)) old.set(m[1], { as: m[2], ammo: m[3], mag: +m[4], range: +m[5] });
    const out = [];
    for (const { n, e } of await MORE.els(['ThingDef'])) {
      const v = MORE.lis(e, 'verbs')[0], tools = MORE.lis(e, 'tools').length, base = { def: n.defName, label: n.label || n.defName, e, tools }, was = old.get(n.defName);
      const parent = e.getAttribute('ParentName') || '';
      if (v && MORE.val(v, 'defaultProjectile') && !MORE.kid(e, 'building')) {
        const cls = MORE.val(v, 'verbClass'), o = { ...base, kind: 'gun', range: +MORE.val(v, 'range') || 25, burst: +MORE.val(v, 'burstShotCount') || 1 };
        o.as = was?.as || CE.guess(o); const G = CE.GUNS[o.as]; o.ammo = was?.ammo || G[17]; o.mag = was?.mag ?? G[12]; o.ceRange = was?.range || G[9];
        const pj = MORE.val(v, 'defaultProjectile'), pe = await MORE.el('ThingDef', pj); o.rules = !!pe && /ModExtension_Events|RMS_/.test(pe.outerHTML); if (cls && !/^(Verb_Shoot|Verb_ShootOneUse|Verb_LaunchProjectile)$/.test(cls)) o.no = CE.tx('it does not fire normal bullets', 'no dispara balas normales');
        out.push(o);
      } else if (MORE.kid(e, 'race')) { if (tools) out.push({ ...base, kind: 'animal', as: was?.as || CE.shape(MORE.val(e, 'race/body')) }); }
      else if (MORE.kid(e, 'apparel')) { const s = +MORE.val(e, 'statBases/ArmorRating_Sharp') || 0, b = +MORE.val(e, 'statBases/ArmorRating_Blunt') || 0, spacer = /Spacer|Ultra|Archotech/.test(MORE.val(e, 'techLevel')) || /Power|Recon/.test(parent); if (s || b) out.push({ ...base, kind: 'armor', s, b, as: was?.as || (spacer ? 'hard' : 'soft') }); }
      else if (tools && !MORE.kid(e, 'building')) out.push({ ...base, kind: 'melee', as: 'melee' });
    }
    return out;
  },
  r: (x, d = 2) => String(+(+x).toFixed(d)),
  // sharp and blunt penetration for each point of damage, by the way of hitting (middle values of the patches of installed mods)
  PEN: { Cut: [0.09, 0.28], Stab: [0.11, 0.13], Scratch: [0.07, 0.08], Bite: [0.05, 0.48], ToxicBite: [0.09, 0.6], Blunt: [0, 0.27], Poke: [0, 0.25] },
  tools(e, ind) {
    return MORE.lis(e, 'tools').map(li => {
      const cap = MORE.lis(li, 'capacities')[0]?.textContent.trim(), p = +MORE.val(li, 'power') || 5, [s, b] = CE.PEN[cap] || (/cut|slash/i.test(cap) ? CE.PEN.Cut : /stab|pierc/i.test(cap) ? CE.PEN.Stab : /bite/i.test(cap) ? CE.PEN.Bite : CE.PEN.Blunt);
      const keep = [...li.children].filter(c => !/^armorPenetration/.test(c.tagName)).map(c => `${ind}    ` + new XMLSerializer().serializeToString(c).replace(/\r?\n\s*/g, ' ')).join('\n');
      return `${ind}  <li Class="CombatExtended.ToolCE">\n${keep}${s ? `\n${ind}    <armorPenetrationSharp>${CE.r(p * s)}</armorPenetrationSharp>` : ''}\n${ind}    <armorPenetrationBlunt>${CE.r(p * b, 3)}</armorPenetrationBlunt>\n${ind}  </li>`;
    }).join('\n');
  },
  toolsOp: (o) => !o.tools ? '' : `  <Operation Class="PatchOperationReplace">\n    <xpath>Defs/ThingDef[defName="${o.def}"]/tools</xpath>\n    <value>\n      <tools>\n${CE.tools(o.e, '      ')}\n      </tools>\n    </value>\n  </Operation>`,
  /** A stat written in the thing: replaced when it is there, added when it is not. */
  stat: (def, k, v) => `  <Operation Class="PatchOperationConditional">
    <xpath>Defs/ThingDef[defName="${def}"]/statBases/${k}</xpath>
    <match Class="PatchOperationReplace">
      <xpath>Defs/ThingDef[defName="${def}"]/statBases/${k}</xpath>
      <value><${k}>${v}</${k}></value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>Defs/ThingDef[defName="${def}"]/statBases</xpath>
      <value><${k}>${v}</${k}></value>
    </nomatch>
  </Operation>`,
  xmlOf(o) {
    const head = `  <!-- ${o.label.replace(/--/g, '-')} -->\n  <!-- studio ${o.def} ${o.as} ${o.ammo || '-'} ${o.mag ?? 0} ${o.ceRange || 0} -->\n`;
    if (o.kind === 'gun') {
      const G = CE.GUNS[o.as], v = MORE.lis(o.e, 'verbs')[0], bow = !G[16], t = (k, x, ind = '      ') => `${ind}<${k}>${x}</${k}>`, own = o.ammo === G[17];
      return head + `  <Operation Class="CombatExtended.PatchOperationMakeGunCECompatible">
    <defName>${o.def}</defName>
    <statBases>
${[['Mass', G[1]], ['Bulk', G[2]], ['SightsEfficiency', G[3]], ['ShotSpread', G[4]], ['SwayFactor', G[5]], ['RangedWeapon_Cooldown', G[6]]].map(([k, x]) => t(k, x)).join('\n')}
    </statBases>
    <Properties>
${[G[7] ? t('recoilAmount', G[7]) : '', t('verbClass', 'CombatExtended.Verb_ShootCE'), t('hasStandardCommand', 'true'), t('defaultProjectile', own ? G[18] : `Bullet_${o.ammo}_FMJ`), t('warmupTime', G[8]), t('range', o.ceRange), G[10] > 1 ? t('burstShotCount', G[10]) + '\n' + t('ticksBetweenBurstShots', G[11]) : '',
    ...['soundCast', 'soundCastTail', 'muzzleFlashScale'].map(k => MORE.val(v, k) ? t(k, MORE.val(v, k)) : '')].filter(Boolean).join('\n')}
    </Properties>
    <AmmoUser>
${[bow ? '' : t('magazineSize', o.mag), bow ? '' : t('reloadTime', G[13]), G[14] ? t('reloadOneAtATime', 'true') : '', t('ammoSet', 'AmmoSet_' + o.ammo)].filter(Boolean).join('\n')}
    </AmmoUser>
    <FireModes>${bow ? '' : '\n' + [G[15] ? t('aimedBurstShotCount', G[15]) : '', t('aiUseBurstMode', G[15] ? 'TRUE' : 'FALSE'), t('aiAimMode', G[16])].filter(Boolean).join('\n') + '\n    '}</FireModes>
  </Operation>` + (o.tools ? '\n' + CE.toolsOp(o) : '');
    }
    if (o.kind === 'armor') { const hard = o.as === 'hard', s = hard ? o.s * 22 : o.s * 4, b = hard ? o.b * 112 : o.b * 19; return head + [CE.stat(o.def, 'ArmorRating_Sharp', CE.r(s, 1)), CE.stat(o.def, 'ArmorRating_Blunt', CE.r(b, 1)), CE.stat(o.def, 'Bulk', hard ? 80 : 5), CE.stat(o.def, 'WornBulk', hard ? 12 : 2.5)].join('\n'); }
    if (o.kind === 'animal') return head + `${CE.toolsOp(o)}\n  <Operation Class="PatchOperationAddModExtension">\n    <xpath>Defs/ThingDef[defName="${o.def}"]</xpath>\n    <value>\n      <li Class="CombatExtended.RacePropertiesExtensionCE">\n        <bodyShape>${o.as}</bodyShape>\n      </li>\n    </value>\n  </Operation>`;
    return head + CE.toolsOp(o) + '\n' + CE.stat(o.def, 'Bulk', CE.r(Math.max(1, Math.min(12, (Math.max(...MORE.lis(o.e, 'tools').map(x => +MORE.val(x, 'power') || 0)) || 10) / 3)), 1));
  },
  /** The folder is only read with Combat Extended on. A mod without LoadFolders.xml gets one that keeps what the game did by itself. */
  async loadFolders() {
    const lf = S.project + '\\LoadFolders.xml', line = `    <li IfModActive="${CE.ID}">${CE.DIR.replace(/\\/g, '/')}</li>`;
    if (await api.exists(lf)) { let x = await api.read(lf); if (x.includes(CE.DIR.replace(/\\/g, '/'))) return; x = x.replace(/\n?[ \t]*<\/v(1\.\d)>/g, (m, v) => `\n${line}\n  </v${v}>`); await api.write(lf, x); return; }
    const about = await api.read(S.project + '\\About\\About.xml'), vs = [...((/<supportedVersions>([\s\S]*?)<\/supportedVersions>/.exec(about) || [])[1] || '').matchAll(/<li>\s*(1\.\d)\s*<\/li>/g)].map(m => m[1]), common = await api.exists(S.project + '\\Common');
    await api.write(lf, `<?xml version="1.0" encoding="utf-8"?>\n<loadFolders>\n${(vs.length ? vs : [S.summary?.version || '1.7']).map(v => `  <v${v}>\n    <li>/</li>\n${common ? '    <li>Common</li>\n' : ''}    <li>${v}</li>\n${line}\n  </v${v}>`).join('\n')}\n</loadFolders>\n`);
  },
  async write(list) {
    await Safety.step(CE.tx('Works with Combat Extended', 'Funciona con Combat Extended'), async () => {
      await api.write(CE.FILE(), `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by RW-mod studio: Test > More tools > Works with Combat Extended. Pressing that button again writes this file again;\n     what you want to write by hand goes in another file of this folder. -->\n<Patch>\n${list.map(CE.xmlOf).join('\n\n')}\n</Patch>\n`);
      await CE.loadFolders();
    });
    if (typeof refreshTree === 'function') refreshTree();
  },
  async open() {
    const box = $('tToolsOut'); if (!S.project) return ToolsUI.show(esc(t('ov.noProject')));
    box.innerHTML = ''; const list = await CE.scan();
    box.appendChild(el('p', 'small', CE.tx('Combat Extended changes how guns, blades and armour work. Here is what each thing of your mod would be in it. Look at it, change what is wrong, and write the patch.', 'Combat Extended cambia cómo funcionan las armas y armaduras. Aquí está lo que sería en él cada cosa de tu mod. Míralo, cambia lo que esté mal y escribe el parche.')));
    if (!list.length) { box.appendChild(el('p', 'small', CE.tx('This project has no guns, blades, armour or animals of its own: it needs nothing.', 'Este proyecto no tiene armas, armaduras ni animales propios: no necesita nada.'))); return; }
    const K = { gun: '🔫', melee: '🗡', armor: '🛡', animal: '🐾' };
    for (const o of list) {
      const r = el('div', 'gvrow'), ck = el('input'); r.dataset.ce = o.def; ck.type = 'checkbox'; ck.checked = !o.no; ck.dataset.key = 'ce#on#' + o.def; ck.onchange = () => { o.off = !ck.checked; }; o.off = !!o.no; r.append(ck, el('span', '', `${K[o.kind]} `), el('b', '', o.label));
      if (o.no) { ck.disabled = true; r.appendChild(el('span', 'small bad', o.no + CE.tx(': it has to be done by hand', ': hay que hacerlo a mano'))); box.appendChild(r); continue; }
      if (o.kind === 'gun') {
        const am = MORE.text(o.ammo, 'ce#ammo#' + o.def, (v) => { if (v) o.ammo = v.replace(/^AmmoSet_/, ''); }, '110px'), mg = MORE.num(o.mag, 'ce#mag#' + o.def, (v) => { o.mag = Math.max(0, +v || 0); }, '56px'), rg = MORE.num(o.ceRange, 'ce#range#' + o.def, (v) => { o.ceRange = Math.max(1, +v || 1); }, '56px');
        r.append(MORE.sel(o.as, 'ce#as#' + o.def, Object.entries(CE.GUNS).map(([k, g]) => [k, Builder.tx(g[0])]), (v) => { o.as = v; const G = CE.GUNS[v]; o.ammo = am.value = G[17]; o.mag = mg.value = G[12]; o.ceRange = rg.value = G[9]; }), el('span', 'small', CE.tx('ammo', 'munición')), am, el('span', 'small', CE.tx('magazine', 'cargador')), mg, el('span', 'small', CE.tx('range', 'alcance')), rg);
        if (o.rules) r.appendChild(el('span', 'small bad', CE.tx('its bullet has rules of yours: with Combat Extended it fires normal ammo, so they do not run', 'su bala tiene reglas tuyas: con Combat Extended dispara munición normal, así que no se ejecutan')));
      } else if (o.kind === 'armor') r.appendChild(MORE.sel(o.as, 'ce#as#' + o.def, [['soft', CE.tx('cloth, leather, flak', 'tela, cuero, antibalas')], ['hard', CE.tx('hard armour (like marine armour)', 'armadura dura (como la de marine)')]], (v) => { o.as = v; }));
      else if (o.kind === 'animal') r.appendChild(MORE.sel(o.as, 'ce#as#' + o.def, CE.SHAPES.map(([k, l]) => [k, Builder.tx(l)]), (v) => { o.as = v; }));
      else r.appendChild(el('span', 'small', CE.tx('its penetration comes from its damage', 'su penetración sale de su daño')));
      box.appendChild(r);
    }
    const go = MORE.btn(CE.tx('Write the patch', 'Escribir el parche'), 'ce#go', async () => { const l = list.filter(o => !o.off); if (!l.length) return; await CE.write(l); msg.textContent = CE.tx(`Written: ${l.length} thing(s) in ${CE.DIR}\\Patches. The folder is only read with Combat Extended on.`, `Escrito: ${l.length} cosa(s) en ${CE.DIR}\\Patches. La carpeta solo se lee con Combat Extended activado.`); }, 'primary'), msg = el('p', 'small ok'); msg.id = 'ceMsg';
    box.append(go, msg, el('p', 'small dim', CE.tx('The numbers are the ones Combat Extended gives to the game\'s own weapon of that kind: a good start, not a finished balance. The damage of a gun comes from its ammo. Try it in the game with Combat Extended on.', 'Los números son los que Combat Extended da al arma del juego de ese tipo: un buen comienzo, no un equilibrio acabado. El daño de un arma sale de su munición. Pruébalo en el juego con Combat Extended activado.')));
  },
};
