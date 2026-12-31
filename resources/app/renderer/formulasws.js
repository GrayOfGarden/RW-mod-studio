// FORMULAS workspace: calculators with the game's real formulas (formulas.js), each with the formula
// in plain words. Several can take their numbers from a def of your mod or of the game.
'use strict';

const FormulasWS = {
  wired: false, cur: 'ranged',
  LIST: ['ranged', 'melee', 'armor', 'market', 'crop', 'research', 'warmth', 'addiction'],
  // inputs of each calculator: id, default value
  INPUTS: {
    ranged: [['damage', 11], ['burst', 1], ['ticksBetween', 15], ['warmup', 1], ['cooldown', 1.5], ['accT', 0.6], ['accS', 0.7], ['accM', 0.65], ['accL', 0.55], ['range', 24.9]],
    melee: [['power1', 9], ['cool1', 2], ['chance1', 1], ['kinds1', 1], ['power2', 0], ['cool2', 2], ['chance2', 1], ['kinds2', 1], ['power3', 0], ['cool3', 2], ['chance3', 1], ['kinds3', 1]],
    armor: [['armor', 0.5], ['ap', 0.15], ['damage', 10], ['layers', 1]],
    market: [['mat1', 'Steel'], ['count1', 50], ['mat2', 'ComponentIndustrial'], ['count2', 1], ['mat3', ''], ['count3', 0], ['stuffCount', 0], ['work', 8000]],
    crop: [['growDays', 5.8], ['yield', 11], ['nutrition', 0.05], ['people', 3], ['fertility', 1]],
    research: [['baseCost', 1000], ['tech', 'Industrial'], ['colony', 'Neolithic']],
    warmth: [['cold', 0], ['heat', 0], ['outside', -10]],
    addiction: [['addictiveness', 0.02], ['doses', 10]],
  },
  vals: {},

  onShow() {
    if (!FormulasWS.wired) FormulasWS.wire();
    FormulasWS.draw();
  },
  wire() {
    FormulasWS.wired = true;
    for (const k of FormulasWS.LIST) FormulasWS.vals[k] = Object.fromEntries(FormulasWS.INPUTS[k]);
  },
  draw() {
    const nav = $('fmNav');
    nav.innerHTML = '';
    for (const k of FormulasWS.LIST) {
      const b = el('button', 'fmbtn' + (k === FormulasWS.cur ? ' active' : ''), t('fm.' + k));
      b.dataset.calc = k;
      b.onclick = () => { FormulasWS.cur = k; FormulasWS.draw(); };
      nav.appendChild(b);
    }
    const box = $('fmBody');
    box.innerHTML = '';
    const k = FormulasWS.cur, v = FormulasWS.vals[k];
    box.appendChild(el('h2', '', t('fm.' + k)));
    box.appendChild(el('p', 'fmwhat', t('fm.' + k + '.what')));
    // "fill from a def"
    if (['ranged', 'melee', 'armor', 'market', 'crop'].includes(k)) {
      const row = el('div', 'fmfill');
      const i = el('input'); i.type = 'text'; i.placeholder = t('fm.fillFrom'); i.id = 'fmFillDef';
      FormView.defList(i, 'ThingDef');
      const b = el('button', '', t('fm.fill'));
      b.onclick = () => FormulasWS.fill(i.value.trim());
      i.onkeydown = (e) => { if (e.key === 'Enter') FormulasWS.fill(i.value.trim()); };
      row.append(i, b);
      box.appendChild(row);
    }
    const grid = el('div', 'fmgrid');
    for (const [id] of FormulasWS.INPUTS[k]) {
      const lab = el('label', 'fmin');
      lab.appendChild(el('span', '', t('fm.' + k + '.' + id)));
      let inp;
      if (id === 'tech' || id === 'colony') {
        inp = el('select');
        for (const tl of Calc.TECH.slice(2)) inp.appendChild(opt(tl, tl));
      } else { inp = el('input'); inp.type = 'text'; }
      inp.value = v[id]; inp.dataset.id = id;
      inp.oninput = inp.onchange = () => { v[id] = /^(mat\d|tech|colony)$/.test(id) ? inp.value : parseFloat(inp.value) || 0; FormulasWS.result(); };
      if (/^mat\d$/.test(id)) { FormView.defList(inp, 'ThingDef'); inp.onchange = async () => { v[id] = inp.value.trim(); await FormulasWS.values(); FormulasWS.result(); }; }
      lab.appendChild(inp);
      grid.appendChild(lab);
    }
    box.appendChild(grid);
    box.appendChild(el('div', 'fmout', ''));
    box.appendChild(el('canvas', 'fmchart'));
    box.appendChild(el('p', 'fmhow small', t('fm.' + k + '.how')));
    if (k === 'market') FormulasWS.values().then(() => FormulasWS.result()); else FormulasWS.result();
  },
  // the market value of each material (from the game, as the brain works it out)
  matValues: {},
  async values() {
    const v = FormulasWS.vals.market;
    for (const id of ['mat1', 'mat2', 'mat3']) {
      const n = v[id];
      if (!n || n in FormulasWS.matValues) continue;
      try { const r = await api.brain('defNumbersByName', { defName: n }); FormulasWS.matValues[n] = r ? r.market : null; } catch (e) { FormulasWS.matValues[n] = null; }
    }
  },
  async fill(defName) {
    if (!defName) return null;
    let r;
    try { r = await api.brain('defNumbersByName', { defName }); } catch (e) { return null; }
    if (!r) { FormulasWS.out(t('fm.noDef', { d: defName })); return null; }
    const k = FormulasWS.cur, v = FormulasWS.vals[k];
    if (k === 'ranged' && r.ranged) Object.assign(v, { damage: r.ranged.damage, burst: r.ranged.burst, ticksBetween: r.ranged.ticksBetween, warmup: r.ranged.warmup, cooldown: r.ranged.cooldown, accT: r.ranged.acc[0], accS: r.ranged.acc[1], accM: r.ranged.acc[2], accL: r.ranged.acc[3], range: r.ranged.range });
    else if (k === 'melee' && r.melee) r.melee.slice(0, 3).forEach((m, i) => Object.assign(v, { ['power' + (i + 1)]: m.power, ['cool' + (i + 1)]: m.cooldown, ['chance' + (i + 1)]: m.chance, ['kinds' + (i + 1)]: Math.max(1, m.capacities.length) }));
    else if (k === 'armor') v.armor = Calc.stat(r, 'ArmorRating_Sharp');
    else if (k === 'market') { const c = Object.entries(r.cost || {}); [1, 2, 3].forEach(i => { v['mat' + i] = c[i - 1]?.[0] || ''; v['count' + i] = c[i - 1]?.[1] || 0; }); v.stuffCount = r.costStuffCount || 0; v.work = r.work; Object.assign(FormulasWS.matValues, r.costValues || {}); }
    else if (k === 'crop' && r.plant) Object.assign(v, { growDays: r.plant.growDays, yield: r.plant.yield, nutrition: r.plant.harvestedNutrition });
    else { FormulasWS.out(t('fm.notThatKind', { d: defName })); return null; }
    FormulasWS.draw();
    return r;
  },
  out(html) { const o = document.querySelector('.fmout'); if (o) o.innerHTML = html; },
  result() {
    const k = FormulasWS.cur, v = FormulasWS.vals[k], f = Calc.f, pct = Calc.pct;
    let html = '', chart = null;
    if (k === 'ranged') {
      const g = { damage: v.damage, burst: v.burst, ticksBetween: v.ticksBetween, warmup: v.warmup, cooldown: v.cooldown, acc: [v.accT, v.accS, v.accM, v.accL], range: v.range };
      const c = Calc.ranged(g);
      html = t('fm.ranged.out', { raw: f(c.raw, 2), secs: f(c.secs, 2), t: f(c.touch, 2), s: f(c.short, 2), m: f(c.medium, 2), l: f(c.long, 2) });
      chart = { label: t('fm.ranged.chart'), pts: [] };
      for (let d = 1; d <= Math.max(5, Math.ceil(v.range)); d++) chart.pts.push([d, c.raw * Calc.hit(g.acc, d)]);
    } else if (k === 'melee') {
      const tools = [1, 2, 3].map(i => ({ power: v['power' + i], cooldown: v['cool' + i], chance: v['chance' + i], capacities: new Array(Math.max(1, v['kinds' + i] | 0)).fill('x'), ap: v['power' + i] * 0.015 })).filter(x => x.power > 0);
      const c = Calc.melee(tools) || { dps: 0, damage: 0, cooldown: 0, ap: 0 };
      html = t('fm.melee.out', { dps: f(c.dps, 2), dmg: f(c.damage), cd: f(c.cooldown, 2), ap: pct(c.ap) });
    } else if (k === 'armor') {
      let through = 1;
      for (let i = 0; i < Math.max(1, v.layers | 0); i++) through *= Calc.armorTaken(v.armor, v.ap);
      const r = Math.max(0, v.armor - v.ap);
      html = t('fm.armor.out', { left: pct(r), deflect: pct(Math.min(1, r / 2)), half: pct(Math.min(1, r) - Math.min(1, r / 2)), full: pct(1 - Math.min(1, r)), avg: f(v.damage * through), through: pct(through) });
      chart = { label: t('fm.armor.chart'), pts: [] };
      for (let a = 0; a <= 200; a += 5) chart.pts.push([a / 100, v.damage * Calc.armorTaken(a / 100, v.ap)]);
    } else if (k === 'market') {
      const cost = {}, values = FormulasWS.matValues;
      for (const i of [1, 2, 3]) if (v['mat' + i] && v['count' + i]) cost[v['mat' + i]] = v['count' + i];
      const val = Calc.marketFromCost(cost, values, v.work, v.stuffCount);
      const parts = Object.keys(cost).map(m => `${cost[m]} × ${m} (${values[m] == null ? '?' : f(values[m], 2)})`).join(' + ');
      html = t('fm.market.out', { v: f(val, 1), parts: parts || '—', work: f(v.work * 0.0036, 1), stuff: f(v.stuffCount * 2, 0) });
    } else if (k === 'crop') {
      const c = Calc.plant({ growDays: v.growDays, yield: v.yield * v.fertility, harvestedNutrition: v.nutrition });
      const need = 1.6 * v.people;          // a person eats about 1.6 nutrition a day (Need_Food)
      html = t('fm.crop.out', { real: f(c.realDays, 1), per: f(c.perDay, 3), cells: Math.ceil(need / Math.max(1e-9, c.perDay)), people: v.people, need: f(need, 1) });
    } else if (k === 'research') {
      const c = Calc.research(v.baseCost, v.tech, v.colony);
      html = t('fm.research.out', { cost: f(c, 0), factor: f(c / Math.max(1, v.baseCost), 2) });
      chart = null;
    } else if (k === 'warmth') {
      const min = 16 - v.cold, max = 26 + v.heat;
      html = t('fm.warmth.out', { min: f(min, 0), max: f(max, 0), ok: v.outside >= min && v.outside <= max ? t('fm.warmth.ok') : v.outside < min ? t('fm.warmth.cold', { d: f(min - v.outside, 0) }) : t('fm.warmth.hot', { d: f(v.outside - max, 0) }) });
    } else if (k === 'addiction') {
      const p = 1 - Math.pow(1 - Math.max(0, Math.min(1, v.addictiveness)), Math.max(0, v.doses | 0));
      html = t('fm.addiction.out', { p: pct(p), doses: v.doses | 0 });
      chart = { label: t('fm.addiction.chart'), pts: [] };
      for (let d = 0; d <= Math.max(10, v.doses * 2); d++) chart.pts.push([d, 1 - Math.pow(1 - v.addictiveness, d)]);
    }
    FormulasWS.out(html);
    FormulasWS.chart(chart);
    return html;
  },
  // a small line chart (value by distance, by armor, by doses)
  chart(c) {
    const cv = document.querySelector('.fmchart');
    if (!cv) return;
    cv.style.display = c ? '' : 'none';
    if (!c || !c.pts.length) return;
    const W = cv.width = 520, H = cv.height = 180, x = cv.getContext('2d');
    x.fillStyle = '#202226'; x.fillRect(0, 0, W, H);
    const xs = c.pts.map(p => p[0]), ys = c.pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(1e-9, ...ys);
    const px = (v) => 36 + (v - x0) / Math.max(1e-9, x1 - x0) * (W - 50), py = (v) => H - 22 - v / y1 * (H - 40);
    x.strokeStyle = '#3a3d44'; x.beginPath(); x.moveTo(36, 10); x.lineTo(36, H - 22); x.lineTo(W - 10, H - 22); x.stroke();
    x.strokeStyle = '#7ee2a8'; x.lineWidth = 2; x.beginPath();
    c.pts.forEach((p, i) => (i ? x.lineTo(px(p[0]), py(p[1])) : x.moveTo(px(p[0]), py(p[1]))));
    x.stroke();
    x.fillStyle = '#9aa0a6'; x.font = '11px Segoe UI';
    x.fillText(c.label, 40, 14);
    x.fillText(Calc.f(y1, 2), 2, 14); x.fillText(String(x0), 30, H - 6); x.fillText(String(x1), W - 30, H - 6);
  },
};
