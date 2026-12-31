// The game's formulas, written once and used by the form panels, the BALANCE tab and the FORMULAS tab.
// Each one follows RimWorld 1.7's own code (read with the brain's "decompile" command):
//  - ranged: VerbProperties.GetHitChanceFactor (accuracy lerped between 3, 12, 25 and 40 cells)
//  - melee:  StatWorker_MeleeAverageDPS (each attack weighted by damage² × chanceFactor)
//  - armor:  ArmorUtility.ApplyArmor (half the left-over armor deflects, the rest halves the damage)
//  - value:  StatWorker_MarketValue.CalculatedBaseMarketValue (costs + work × 0.0036)
//  - plants: Plant.Resting (plants only grow 55% of the day) and growDays
//  - research: ResearchProjectDef.CostFactor (+50% per tech level the colony is behind, Industrial at most)
'use strict';

const Calc = {
  lerp: (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t)),
  num: (v, d) => (typeof v === 'number' && isFinite(v) ? v : d),

  // The weapon's own hit chance at a distance (a perfect shooter).
  hit(acc, dist) {
    const [t, s, m, l] = acc;
    if (dist <= 3) return t;
    if (dist <= 12) return Calc.lerp(t, s, (dist - 3) / 9);
    if (dist <= 25) return Calc.lerp(s, m, (dist - 12) / 13);
    if (dist <= 40) return Calc.lerp(m, l, (dist - 25) / 15);
    return l;
  },
  // Ranged damage per second: one burst = aim + cooldown + the gaps between shots.
  ranged(g) {
    if (!g) return null;
    const burst = Math.max(1, g.burst || 1);
    const secs = (g.warmup || 0) + (g.cooldown || 0) + (burst - 1) * (g.ticksBetween || 0) / 60;
    const dmg = burst * (g.damage || 0);
    const raw = secs > 0 ? dmg / secs : 0;
    const at = (d) => (d <= (g.range || 0) ? raw * Calc.hit(g.acc || [1, 1, 1, 1], d) : 0);
    return { raw, secs, burstDamage: dmg, touch: at(3), short: at(12), medium: at(25), long: at(40), damage: g.damage || 0, ap: g.ap || 0, range: g.range || 0 };
  },
  // Melee damage per second: every attack (one per damage kind of each tool), weighted like the game picks them.
  melee(tools) {
    if (!tools || !tools.length) return null;
    let wd = 0, wc = 0, wa = 0, w = 0;
    for (const t of tools) {
      const kinds = Math.max(1, (t.capacities || []).length);
      const weight = t.power * t.power * (t.chance ?? 1) * kinds;
      wd += weight * t.power; wc += weight * (t.cooldown || 0); wa += weight * (t.ap || 0); w += weight;
    }
    if (!w || !wc) return { dps: 0, damage: 0, cooldown: 0, ap: 0 };
    return { dps: wd / wc, damage: wd / w, cooldown: wc / w, ap: wa / w };
  },
  // The part of a hit that gets through armor, on average.
  armorTaken(armor, ap) {
    const r = Math.max(0, armor - ap);
    const deflect = Math.min(1, r * 0.5), half = Math.min(1, r) - deflect;
    return (1 - deflect - half) + half * 0.5;
  },
  // Base market value from the costs (no material chosen): what the game counts when MarketValue is not set.
  marketFromCost(cost, values, work, stuffCount) {
    let v = 0;
    for (const k of Object.keys(cost || {})) v += cost[k] * (values?.[k] || 0);
    if (stuffCount > 0) v += stuffCount * 2;
    if (work > 2) v += work * 0.0036;
    return v;
  },
  // Food from a crop: nutrition per day for one cell at full light and fertility.
  plant(p) {
    if (!p) return null;
    const realDays = (p.growDays || 0) / 0.55;
    const perHarvest = (p.yield || 0) * (p.harvestedNutrition || 0);
    return { realDays, perHarvest, perDay: realDays > 0 ? perHarvest / realDays : 0, valuePerDay: realDays > 0 ? (p.yield || 0) * (p.harvestedValue || 0) / realDays : 0 };
  },
  // Research cost for a colony of a tech level (Neolithic tribes pay more for Industrial projects).
  TECH: ['Undefined', 'Animal', 'Neolithic', 'Medieval', 'Industrial', 'Spacer', 'Ultra', 'Archotech'],
  research(baseCost, tech, colonyTech) {
    const ti = Calc.TECH.indexOf(tech), ci = Calc.TECH.indexOf(colonyTech);
    if (ti <= 0) return baseCost;
    const capped = Math.min(ti, 4);
    return ci >= capped ? baseCost : baseCost * (1 + (capped - ci) * 0.5);
  },
  // A stat of a balance row: the def's own value, or the StatDef's default.
  stat(row, name) { return row.stats && name in row.stats ? row.stats[name] : row['d_' + name] ?? 0; },

  // ---- the panel under a friendly section ------------------------------------------------------
  // It asks the brain for the def's numbers (merged with its parents) and the game's defs of the
  // same kind, then says where the def stands: "stronger than 70% of the game's guns".
  formPanel(kind, desc, view) {
    const box = el('div', 'fcalc');
    box.textContent = '…';
    const text = (view || FormView).currentText();
    if (text == null) return null;
    (async () => {
      let row, group;
      try {
        [row, group] = await Promise.all([api.brain('defNumbers', { text, offset: desc.start }), Calc.group(desc.kind)]);
      } catch (e) { box.textContent = e.message; return; }
      if (!row) { box.remove(); return; }
      box.innerHTML = Calc.describe(kind, row, group);
    })();
    return box;
  },
  groups: new Map(),
  group(kind) {
    if (!Calc.groups.has(kind)) Calc.groups.set(kind, api.brain('balance', { kind, all: false }).then(rows => rows.filter(r => r.official && !r.hidden)).catch(() => []));
    return Calc.groups.get(kind);
  },
  // How many of the game's defs have a lower value (0..100).
  rank(value, values) {
    if (!values.length) return null;
    return Math.round(100 * values.filter(v => v < value).length / values.length);
  },
  f: (v, d) => (v == null || !isFinite(v) ? '—' : Number(v).toFixed(d ?? 1)),
  pct: (v) => (v == null || !isFinite(v) ? '—' : Math.round(v * 100) + '%'),
  // Which game defs a def is fairly compared with: crops with crops, material-made apparel with material-made apparel.
  peers(kind, row, group) {
    if (kind === 'plant') return group.filter(r => r.plant && r.plant.sowTags?.length && r.plant.harvestedNutrition > 0);
    if (kind === 'apparel') { const stuff = !!row.stuffCategories?.length; return group.filter(r => !!r.stuffCategories?.length === stuff); }
    return group;
  },
  describe(kind, row, group) {
    const f = Calc.f, pct = Calc.pct;
    group = Calc.peers(kind, row, group);
    const same = group.filter(r => r.techLevel === row.techLevel);
    const cmp = (val, get, label) => {
      const vals = (same.length >= 5 ? same : group).map(get).filter(v => v != null && isFinite(v));
      const r = Calc.rank(val, vals);
      return r == null ? '' : ` <span class="cmp">${esc(t('calc.rank', { r, n: vals.length, what: label, tech: same.length >= 5 ? row.techLevel : t('calc.allTech') }))}</span>`;
    };
    const lines = [];
    if (kind === 'ranged' && row.ranged) {
      const c = Calc.ranged(row.ranged);
      lines.push(`<b>${f(c.short)}</b> ${esc(t('calc.dpsAt', { d: 12 }))} · <b>${f(c.medium)}</b> ${esc(t('calc.dpsAt', { d: 25 }))}` + cmp(c.medium, r => Calc.ranged(r.ranged)?.medium, t('calc.guns')));
      lines.push(esc(t('calc.rangedWhy', { burst: row.ranged.burst, dmg: f(c.damage, 0), secs: f(c.secs, 2), raw: f(c.raw), ap: pct(c.ap) })));
      if (!row.ranged.damage) lines.push(esc(t('calc.noProjectile', { p: row.ranged.projectile || '?' })));
    } else if (kind === 'melee' && row.melee) {
      const c = Calc.melee(row.melee);
      lines.push(`<b>${f(c.dps, 2)}</b> ${esc(t('calc.meleeDps'))}` + cmp(c.dps, r => Calc.melee(r.melee)?.dps, t('calc.meleeWeapons')));
      lines.push(esc(t('calc.meleeWhy', { dmg: f(c.damage), cd: f(c.cooldown, 2), ap: pct(c.ap) })));
      if (row.stuffCategories?.length) lines.push(`<span class="why">${esc(t('calc.stuffNote'))}</span>`);
    } else if (kind === 'apparel') {
      const s = (n) => Calc.stat(row, n);
      const stuffy = !!row.stuffCategories?.length;
      lines.push(esc(t('calc.armor', { sharp: pct(s('ArmorRating_Sharp')), blunt: pct(s('ArmorRating_Blunt')), heat: pct(s('ArmorRating_Heat')) })) +
        (stuffy ? cmp(s('StuffEffectMultiplierArmor'), r => Calc.stat(r, 'StuffEffectMultiplierArmor'), t('calc.apparelStuff')) : cmp(s('ArmorRating_Sharp'), r => Calc.stat(r, 'ArmorRating_Sharp'), t('calc.apparelSharp'))));
      lines.push(esc(t('calc.insulation', { cold: f(s('Insulation_Cold'), 0), heat: f(s('Insulation_Heat'), 0), min: f(16 - s('Insulation_Cold'), 0), max: f(26 + s('Insulation_Heat'), 0) })));
      const bullet = Calc.armorTaken(s('ArmorRating_Sharp'), 0.15);
      lines.push(`<span class="why">${esc(t('calc.armorEx', { p: pct(1 - bullet) }))}</span>`);
      if (row.stuffCategories?.length) lines.push(`<span class="why">${esc(t('calc.stuffApparel'))}</span>`);
    } else if (kind === 'plant' && row.plant) {
      const c = Calc.plant(row.plant);
      lines.push(`<b>${f(c.perDay, 3)}</b> ${esc(t('calc.nutritionDay'))}` + cmp(c.perDay, r => Calc.plant(r.plant)?.perDay, t('calc.plants')));
      lines.push(esc(t('calc.plantWhy', { days: f(row.plant.growDays), real: f(c.realDays), yield: f(row.plant.yield, 0), n: f(row.plant.harvestedNutrition, 2) })));
    } else if (kind === 'food' && row.ingestible) {
      const n = row.ingestible.nutrition, v = row.market;
      lines.push(`<b>${f(n, 2)}</b> ${esc(t('calc.nutrition'))} · <b>${f(v)}</b> ${esc(t('calc.silver'))}` + cmp(n, r => r.ingestible?.nutrition, t('calc.foods')));
      if (n > 0) lines.push(esc(t('calc.valuePerNutrition', { v: f(v / n) })));
      if (row.ingestible.rotDays != null) lines.push(esc(t('calc.rots', { d: f(row.ingestible.rotDays) })));
    } else if (kind === 'building') {
      const s = (n) => Calc.stat(row, n);
      lines.push(esc(t('calc.building', { hp: f(s('MaxHitPoints'), 0), beauty: f(s('Beauty'), 1), comfort: f(s('Comfort'), 2), work: f(s('WorkToBuild'), 0) })) + cmp(s('Beauty'), r => Calc.stat(r, 'Beauty'), t('calc.buildingsBeauty')));
    }
    // value: set by hand or worked out from the costs
    if (row.marketSet) lines.push(esc(t('calc.valueSet', { v: f(row.market) })));
    else if (Object.keys(row.cost || {}).length || row.costStuffCount) lines.push(esc(t('calc.valueCost', { v: f(row.market), work: f(row.work, 0) })));
    return lines.join('<br>');
  },
};
window.Calc = Calc;
