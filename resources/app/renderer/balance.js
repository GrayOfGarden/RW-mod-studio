// BALANCE workspace: your defs next to the game's in one table (guns by damage per second, apparel by
// armor and warmth, crops by food per day...). Your rows are coloured when they are stronger than 90%
// or weaker than 90% of the game's defs of the same kind (and tech level).
'use strict';

const BalanceWS = {
  kind: 'rangedWeapon', rows: [], sort: null, desc: true, loading: false,
  KINDS: ['rangedWeapon', 'meleeWeapon', 'apparel', 'building', 'turret', 'vehicle', 'plant', 'food', 'drug', 'medicine', 'item', 'projectile'],
  // columns: id, value from a row, direction (1 = higher is stronger, -1 = lower is stronger, 0 = neither), format
  cols() {
    const st = (n) => (r) => Calc.stat(r, n);
    const rg = (k) => (r) => { const c = Calc.ranged(r.ranged); return c ? c[k] : null; };
    const ml = (k) => (r) => { const c = Calc.melee(r.melee); return c ? c[k] : null; };
    const value = { id: 'market', get: (r) => r.market, dir: 0, fmt: 'f0' };
    const mass = { id: 'mass', get: st('Mass'), dir: 0, fmt: 'f2' };
    return {
      rangedWeapon: [
        { id: 'dps12', get: rg('short'), dir: 1, fmt: 'f2' }, { id: 'dps25', get: rg('medium'), dir: 1, fmt: 'f2' }, { id: 'dpsRaw', get: rg('raw'), dir: 1, fmt: 'f2' },
        { id: 'damage', get: (r) => r.ranged?.damage, dir: 1, fmt: 'f0' }, { id: 'ap', get: (r) => r.ranged?.ap, dir: 1, fmt: 'pct' },
        { id: 'range', get: (r) => r.ranged?.range, dir: 1, fmt: 'f1' }, { id: 'burst', get: (r) => r.ranged?.burst, dir: 0, fmt: 'f0' },
        { id: 'warmup', get: (r) => r.ranged?.warmup, dir: -1, fmt: 'f2' }, { id: 'cooldown', get: (r) => r.ranged?.cooldown, dir: -1, fmt: 'f2' },
        { id: 'accMed', get: (r) => r.ranged?.acc?.[2], dir: 1, fmt: 'pct' }, mass, value,
      ],
      meleeWeapon: [
        { id: 'meleeDps', get: ml('dps'), dir: 1, fmt: 'f2' }, { id: 'hit', get: ml('damage'), dir: 1, fmt: 'f1' }, { id: 'perHit', get: ml('cooldown'), dir: -1, fmt: 'f2' },
        { id: 'ap', get: ml('ap'), dir: 1, fmt: 'pct' }, { id: 'stuff', get: (r) => (r.stuffCategories?.length ? r.costStuffCount : null), dir: 0, fmt: 'f0' }, mass, value,
      ],
      apparel: [
        { id: 'sharp', get: st('ArmorRating_Sharp'), dir: 1, fmt: 'pct' }, { id: 'blunt', get: st('ArmorRating_Blunt'), dir: 1, fmt: 'pct' }, { id: 'heat', get: st('ArmorRating_Heat'), dir: 1, fmt: 'pct' },
        { id: 'cold', get: st('Insulation_Cold'), dir: 1, fmt: 'f0' }, { id: 'hot', get: st('Insulation_Heat'), dir: 1, fmt: 'f0' },
        { id: 'stuffArmor', get: (r) => (r.stuffCategories?.length ? Calc.stat(r, 'StuffEffectMultiplierArmor') : null), dir: 1, fmt: 'f2' },
        { id: 'layers', get: (r) => (r.apparel?.layers || []).join(', '), dir: 0, fmt: 'text' }, mass, value,
      ],
      building: [
        { id: 'hp', get: st('MaxHitPoints'), dir: 1, fmt: 'f0' }, { id: 'beauty', get: st('Beauty'), dir: 1, fmt: 'f1' }, { id: 'comfort', get: st('Comfort'), dir: 1, fmt: 'f2' },
        { id: 'work', get: st('WorkToBuild'), dir: -1, fmt: 'f0' }, { id: 'size', get: (r) => r.size || '', dir: 0, fmt: 'text' }, value,
      ],
      plant: [
        { id: 'perDay', get: (r) => Calc.plant(r.plant)?.perDay, dir: 1, fmt: 'f3' }, { id: 'growDays', get: (r) => r.plant?.growDays, dir: -1, fmt: 'f1' },
        { id: 'realDays', get: (r) => Calc.plant(r.plant)?.realDays, dir: -1, fmt: 'f1' }, { id: 'yield', get: (r) => r.plant?.yield, dir: 1, fmt: 'f0' },
        { id: 'harvest', get: (r) => r.plant?.harvested || '', dir: 0, fmt: 'text' }, { id: 'valueDay', get: (r) => Calc.plant(r.plant)?.valuePerDay, dir: 1, fmt: 'f2' },
      ],
      food: [
        { id: 'nutrition', get: (r) => r.ingestible?.nutrition, dir: 1, fmt: 'f2' }, { id: 'pref', get: (r) => r.ingestible?.preferability || '', dir: 0, fmt: 'text' },
        { id: 'perNutrition', get: (r) => (r.ingestible?.nutrition ? r.market / r.ingestible.nutrition : null), dir: 0, fmt: 'f1' },
        { id: 'rot', get: (r) => r.ingestible?.rotDays, dir: 1, fmt: 'f1' }, mass, value,
      ],
      drug: [
        { id: 'category', get: (r) => r.ingestible?.drugCategory || '', dir: 0, fmt: 'text' }, { id: 'addict', get: (r) => r.ingestible?.addictiveness, dir: -1, fmt: 'pct' },
        { id: 'joy', get: (r) => r.ingestible?.joy, dir: 1, fmt: 'pct' }, mass, value,
      ],
      medicine: [
        { id: 'potency', get: st('MedicalPotency'), dir: 1, fmt: 'pct' }, { id: 'maxQuality', get: st('MedicalQualityMax'), dir: 1, fmt: 'pct' }, mass, value,
      ],
      item: [value, mass, { id: 'hp', get: st('MaxHitPoints'), dir: 1, fmt: 'f0' }, { id: 'beauty', get: st('Beauty'), dir: 1, fmt: 'f1' }],
      // round V: turrets (their gun's damage per second against the game's turrets) and vehicles (against the game's pack animals)
      turret: [
        { id: 'dps12', get: rg('short'), dir: 1, fmt: 'f2' }, { id: 'dps25', get: rg('medium'), dir: 1, fmt: 'f2' }, { id: 'dpsRaw', get: rg('raw'), dir: 1, fmt: 'f2' },
        { id: 'damage', get: (r) => r.ranged?.damage, dir: 1, fmt: 'f0' }, { id: 'range', get: (r) => r.ranged?.range, dir: 1, fmt: 'f1' }, { id: 'burst', get: (r) => r.ranged?.burst, dir: 0, fmt: 'f0' },
        { id: 'cooldown', get: (r) => r.ranged?.cooldown, dir: -1, fmt: 'f2' }, { id: 'power', get: (r) => r.turret?.power, dir: -1, fmt: 'f0' }, { id: 'hp', get: st('MaxHitPoints'), dir: 1, fmt: 'f0' }, value,
      ],
      vehicle: [
        { id: 'vspeed', get: (r) => r.vehicle?.speed, dir: 1, fmt: 'f1' }, { id: 'carry', get: (r) => r.vehicle?.carry, dir: 1, fmt: 'f0' }, { id: 'seats', get: (r) => r.vehicle?.seats, dir: 1, fmt: 'f0' },
        { id: 'fuelCell', get: (r) => r.vehicle?.fuel, dir: -1, fmt: 'f3' }, { id: 'protect', get: (r) => r.vehicle?.protect, dir: 1, fmt: 'pct' }, { id: 'sharp', get: (r) => r.vehicle?.armor, dir: 1, fmt: 'pct' },
        { id: 'ram', get: (r) => r.vehicle?.ram, dir: 1, fmt: 'f0' }, { id: 'hp', get: st('MaxHitPoints'), dir: 1, fmt: 'f0' }, value,
      ],
      projectile: [
        { id: 'damage', get: (r) => r.projectileProps?.damage, dir: 1, fmt: 'f0' }, { id: 'ap', get: (r) => r.projectileProps?.ap, dir: 1, fmt: 'pct' },
        { id: 'speed', get: (r) => r.projectileProps?.speed, dir: 1, fmt: 'f0' }, { id: 'stopping', get: (r) => r.projectileProps?.stoppingPower, dir: 1, fmt: 'f1' },
        { id: 'radius', get: (r) => r.projectileProps?.explosionRadius, dir: 1, fmt: 'f1' },
      ],
    }[BalanceWS.kind] || [value];
  },
  fmt(v, f) {
    if (v == null || v === '' || (typeof v === 'number' && !isFinite(v))) return '—';
    if (f === 'text') return String(v);
    if (f === 'pct') return Math.round(v * 100) + '%';
    return Number(v).toFixed(+f.slice(1));
  },

  wired: false,
  onShow() {
    if (!BalanceWS.wired) BalanceWS.wire();
    BalanceWS.drawKinds();
    BalanceWS.load();
  },
  wire() {
    BalanceWS.wired = true;
    $('balAll').onchange = () => BalanceWS.load();
    $('balTech').onchange = () => BalanceWS.render();
    $('balHidden').onchange = () => BalanceWS.render();
    $('balSearch').oninput = () => BalanceWS.render();
    $('balSave').onclick = async () => { for (const tab of S.tabs) if (tab.dirty) await saveTab(tab); BalanceWS.load(); };
  },
  drawKinds() {
    const box = $('balKinds');
    box.innerHTML = '';
    for (const k of BalanceWS.KINDS) {
      const b = el('button', 'mini' + (k === BalanceWS.kind ? ' active' : ''), t('form.kind.' + k));
      b.dataset.kind = k;
      b.onclick = () => { BalanceWS.kind = k; BalanceWS.sort = null; BalanceWS.drawKinds(); BalanceWS.load(); };
      box.appendChild(b);
    }
  },
  async load() {
    const tbl = $('balTable');
    $('balDirty').classList.toggle('hidden', !S.tabs.some(x => x.dirty));
    if (!S.ready) { tbl.innerHTML = `<tr><td class="hint">${esc(t('pip.building'))}</td></tr>`; return null; }
    tbl.innerHTML = `<tr><td class="hint">${esc(t('bal.reading'))}</td></tr>`;
    const kind = BalanceWS.kind, all = $('balAll').checked;
    let rows;
    try { rows = await api.brain('balance', { kind, all }); } catch (e) { tbl.innerHTML = `<tr><td class="hint">${esc(e.message)}</td></tr>`; return null; }
    if (kind !== BalanceWS.kind) return null;
    BalanceWS.rows = rows;
    BalanceWS.render();
    return rows;
  },
  // How strong a value is among the game's rows (0 = weakest, 100 = strongest).
  strength(row, col, pool) {
    const v = col.get(row);
    if (typeof v !== 'number' || !isFinite(v) || !col.dir) return null;
    const vals = pool.map(col.get).filter(x => typeof x === 'number' && isFinite(x));
    if (vals.length < 3) return null;
    const below = vals.filter(x => x < v).length, above = vals.filter(x => x > v).length;
    const pct = Math.round(100 * (col.dir > 0 ? below : above) / vals.length);
    return { pct, n: vals.length };
  },
  render() {
    const cols = BalanceWS.cols();
    const q = $('balSearch').value.trim().toLowerCase();
    const showHidden = $('balHidden').checked;
    let rows = BalanceWS.rows.filter(r => r.project || showHidden || !r.hidden);
    if (q) rows = rows.filter(r => r.project || (r.defName + ' ' + r.label + ' ' + r.mod).toLowerCase().includes(q));
    const mine = rows.filter(r => r.project), others = rows.filter(r => !r.project);
    const game = BalanceWS.rows.filter(r => !r.project && !r.hidden);
    const sortCol = cols.find(c => c.id === BalanceWS.sort) || cols[0];
    const key = (r) => { const v = sortCol.get(r); return typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' ? v : -Infinity); };
    others.sort((a, b) => { const x = key(a), y = key(b); const c = typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y)) : x - y; return BalanceWS.desc ? -c : c; });
    const tbl = $('balTable');
    tbl.innerHTML = '';
    const head = el('tr');
    head.appendChild(el('th', 'bname', t('bal.name')));
    head.appendChild(el('th', '', t('bal.tech')));
    for (const c of cols) {
      const th = el('th', 'bnum' + (c.id === sortCol.id ? ' sorted' : ''), t('bal.col.' + c.id) + (c.id === sortCol.id ? (BalanceWS.desc ? ' ▾' : ' ▴') : ''));
      th.title = t('bal.tip.' + c.id) === 'bal.tip.' + c.id ? '' : t('bal.tip.' + c.id);
      th.onclick = () => { if (BalanceWS.sort === c.id) BalanceWS.desc = !BalanceWS.desc; else { BalanceWS.sort = c.id; BalanceWS.desc = true; } BalanceWS.render(); };
      head.appendChild(th);
    }
    head.appendChild(el('th', '', t('bal.mod')));
    const thead = el('thead'); thead.appendChild(head); tbl.appendChild(thead);
    const body = el('tbody');
    const flags = [], notes = new Map();   // def name -> { strong: [...], weak: [...] }
    const addRow = (r) => {
      const tr = el('tr', r.project ? 'mine' : (r.official ? '' : 'modrow'));
      const nm = el('td', 'bname');
      nm.innerHTML = `<b>${esc(r.label || r.defName)}</b> <span class="small">${esc(r.defName)}</span>`;
      tr.appendChild(nm);
      tr.appendChild(el('td', 'small', r.techLevel === 'Undefined' ? '' : r.techLevel));
      // the game's defs of the same tech level (when there are enough), else all of them
      const sameTech = game.filter(g => g.techLevel === r.techLevel);
      const pool = $('balTech').checked && sameTech.length >= 5 ? sameTech : game;
      for (const c of cols) {
        const td = el('td', 'bnum', BalanceWS.fmt(c.get(r), c.fmt));
        if (r.project) {
          const s = BalanceWS.strength(r, c, Calc.peers(BalanceWS.kind, r, pool));
          if (s) {
            td.title = t('bal.strongerThan', { pct: s.pct, n: s.n, tech: pool === sameTech ? r.techLevel : t('calc.allTech') });
            const nm = r.label || r.defName;
            if (!notes.has(nm)) notes.set(nm, { strong: [], weak: [] });
            if (s.pct >= 90) { td.classList.add('strong'); notes.get(nm).strong.push(`${t('bal.col.' + c.id)} ${s.pct}%`); }
            else if (s.pct <= 10) { td.classList.add('weak'); notes.get(nm).weak.push(`${t('bal.col.' + c.id)} ${100 - s.pct}%`); }
          }
        }
        tr.appendChild(td);
      }
      tr.appendChild(el('td', 'small', r.project ? t('bal.yours') : r.mod));
      tr.onclick = () => BalanceWS.open(r);
      body.appendChild(tr);
    };
    mine.forEach(addRow);
    if (mine.length && others.length) { const sep = el('tr', 'bsep'); const td = el('td', '', t('bal.gameRows', { n: others.length })); td.colSpan = cols.length + 3; sep.appendChild(td); body.appendChild(sep); }
    others.slice(0, 1500).forEach(addRow);
    for (const [nm, n] of notes) {
      if (n.strong.length) flags.push(t('bal.flagStrong', { name: nm, cols: n.strong.join(', ') }));
      if (n.weak.length) flags.push(t('bal.flagWeak', { name: nm, cols: n.weak.join(', ') }));
    }
    tbl.appendChild(body);
    $('balSummary').innerHTML = mine.length
      ? (flags.length ? `<b>${esc(t('bal.flags'))}</b> ` + flags.slice(0, 8).map(esc).join(' · ') : esc(t('bal.noFlags', { n: mine.length })))
      : esc(t(S.project ? 'bal.noneOfKind' : 'ov.noProject'));
    return { mine: mine.length, others: others.length, flags };
  },
  async open(r) {
    if (!r.file) return;
    WS.show('script');
    if (r.project) return openFile(r.file, { line: r.line });
    const content = await api.read(r.file);
    return openFile(r.file, { line: r.line, readOnly: true, mod: r.mod, title: r.file.split(/[\\/]/).pop() + ' · ' + r.mod, content });
  },
};
