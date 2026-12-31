// WHAT THE PLAYER CAN CHANGE (the user, 2026-12-25): the settings page of the mod (Options > Mod settings), where a slider changes a number of
// a thing and a switch takes a thing out of the game, at once and without a restart. Runtime: brain/data/studioevents/Settings.cs + Tweaks.cs.
'use strict';

const TUNE = {
  tx: (en, es) => MORE.tx(en, es),
  KINDS: ['Switch', 'Slider', 'WholeNumber', 'Choice', 'Title', 'Colour'],
  // numbers nobody wants on a settings page: where things are drawn, picture sizes, inner codes
  SKIP: /(^|\/)(graphicData|uiIcon\w*|\w*[Oo]ffset(?:North|South|East|West)?|drawSize|altitudeLayer|displayPriority\w*|order|index|key|seed|uiOrder|displayOrder\w*|listOrder|equippedAngleOffset|muzzleFlashScale|modExtensions\/li\[\d+\]\/rules)(\/|$)/,

  /** The def with what it inherits, as the game has it in memory. */
  async merged(type, defName) {
    let e = await MORE.el(type, defName), text = e ? new XMLSerializer().serializeToString(e) : (await api.brain('defsOfType', { type, xml: true, only: defName }).catch(() => []))[0]?.xml; if (!text) return null;
    text = `<Defs>\n${text}\n</Defs>`; const m = await api.brain('mergedDef', { text, offset: text.indexOf('<defName>') + 3 }).catch(() => null);
    try { const d = new DOMParser().parseFromString(m?.xml || text, 'text/xml'); return m?.xml ? d.documentElement : d.documentElement.firstElementChild; } catch (x) { return e; }
  },
  /** Its numbers: [{ path, value, kind: int | dec | bool | range }]. */
  numbers(e) {
    const out = [], walk = (x, path) => {
      const kids = [...x.children];
      if (!kids.length) {
        const v = x.textContent.trim(); if (!path || TUNE.SKIP.test(path)) return;
        const kind = /^-?\d+$/.test(v) ? 'int' : /^-?\d*\.\d+$/.test(v) ? 'dec' : /^(true|false)$/i.test(v) ? 'bool' : /^-?[\d.]+~-?[\d.]+$/.test(v) ? 'range' : null; if (kind) out.push({ path, value: v, kind }); return;
      }
      let i = 0; for (const k of kids) walk(k, (path ? path + '/' : '') + (k.tagName === 'li' ? `li[${i++}]` : k.tagName));
    };
    walk(e, ''); return out;
  },
  /** Plain words for a number: "Damage (tools 1)". */
  name(path) {
    const p = path.split('/'), leaf = p[p.length - 1], i = S.lang === 'es' ? 2 : 0, ft = window.FIELD_TEXT, plain = path.replace(/li\[\d+\]\//g, '');
    const one = (k, q) => (/^(statBases|equippedStatOffsets|statOffsets|statFactors)$/.test(q || '') && ft['stat:' + k] || ft[plain] || ft[k] || ft['stat:' + k])?.[i] || k.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    if (/^li\[/.test(leaf)) return `${one(p[p.length - 2])} ${+/\d+/.exec(leaf)[0] + 1}`;
    if (/^cost(List)?$/.test(p[p.length - 2] || '')) return `${TUNE.tx('Cost in', 'Coste en')} ${leaf}`;
    const li = p.map((x, k) => /^li\[/.test(x) ? `${one(p[k - 1])} ${+/\d+/.exec(x)[0] + 1}` : '').filter(Boolean);
    return one(leaf, p[p.length - 2]) + (li.length ? ` (${li.join(', ')})` : '');
  },
  known(path) { const p = path.split('/'), k = p[p.length - 1], ft = window.FIELD_TEXT; return !!(ft[path] || ft[k] || ft['stat:' + k]); },
  things: () => (Overview.nodes || []).filter(n => n.defName && !n.isAbstract && !/Studio\w*Def$|^(KeyBindingDef|ThingCategoryDef|DesignatorDropdownGroupDef)$/.test(n.kind)),
  // kinds a switch can take out of the game
  CAN_GO: /^(ThingDef|TerrainDef|RecipeDef|IncidentDef|QuestScriptDef|TraitDef|TraderKindDef|PawnKindDef)$/,

  /** The window: a thing, its numbers, and one slider for each or one for all. o.only = 'thing' (a switch), o.at = the setting that gets them. */
  async ask(o = {}) {
    const body = el('div', 'tunebox'), all = TUNE.things().filter(n => o.only !== 'thing' || TUNE.CAN_GO.test(n.kind)), pick = el('select'), box = el('div', 'tunelist'), how = el('div', 'row2'); let cur = null, nums = [], mode = o.mode || 'each';
    pick.dataset.key = 'tn#thing'; for (const n of all) pick.appendChild(opt(n.kind + '|' + n.defName, `${n.label || n.defName} (${n.defName})`));
    const game = MORE.btn(TUNE.tx('A thing of the game or of another mod…', 'Algo del juego o de otro mod…'), 'tn#game', async () => {
      const l = await api.brain('defOptions', { type: 'ThingDef', query: '', limit: 9000 }), r = await Builder.pick(TUNE.tx('Which one?', '¿Cuál?'), l.filter(x => !x.project).map(x => ({ defName: x.defName, label: x.label || x.defName, from: { source: 'game', mod: x.mod } })));
      if (r?.defName) { const v = 'ThingDef|' + r.defName; if (![...pick.options].some(q => q.value === v)) pick.appendChild(opt(v, `${r.label} (${r.defName})`)); pick.value = v; draw(); }
    });
    const row = el('div', 'row2'); row.append(pick, game); body.appendChild(row);
    const draw = async () => {
      const [type, def] = pick.value.split('|'); box.innerHTML = ''; cur = { type, def, label: (pick.selectedOptions[0]?.textContent || def).replace(/ \([^()]*\)$/, '') }; nums = []; if (!def || o.only === 'thing') return;
      const e = await TUNE.merged(type, def); if (!e || cur.def !== def) return; const mine = await MORE.el(type, def), flat = (p) => p.replace(/li\[\d+\]/g, 'li'), own = new Set((mine ? TUNE.numbers(mine) : []).map(x => flat(x.path) + x.value));
      // first what is written in the thing itself, then the numbers with a plain name; the rest goes in a drawer
      nums = TUNE.numbers(e).map(x => ({ ...x, name: TUNE.name(x.path), rank: own.has(flat(x.path) + x.value) ? 0 : x.kind !== 'bool' && TUNE.known(x.path) ? 1 : 2 })).sort((a, b) => a.rank - b.rank);
      const drawer = el('details', ''); drawer.appendChild(el('summary', 'small', TUNE.tx(`${nums.filter(x => x.rank === 2).length} more, that come from its kind of thing`, `${nums.filter(x => x.rank === 2).length} más, que vienen de su tipo de cosa`)));
      if (!nums.length) box.appendChild(el('p', 'small', TUNE.tx('It has no numbers.', 'No tiene números.')));
      for (const x of nums) { const l = el('label', 'tunerow'), c = el('input'); c.type = 'checkbox'; c.dataset.key = 'tn#n#' + x.path; c.onchange = () => { x.on = c.checked; }; l.append(c, el('span', '', x.name), el('b', '', x.value), el('code', 'small dim', x.path)); l.title = x.path; (x.rank === 2 ? drawer : box).appendChild(l); }
      if (drawer.children.length > 1) box.appendChild(drawer);
    };
    pick.onchange = draw; if (o.def && all.some(n => n.defName === o.def)) pick.value = all.find(n => n.defName === o.def).kind + '|' + o.def; body.appendChild(box);
    if (o.only !== 'thing' && !o.at) for (const [id, en, es] of [['each', 'a slider for each number', 'un deslizador para cada número'], ['all', 'one slider that multiplies them all (×)', 'un deslizador que los multiplica todos (×)']]) { const l = el('label', ''), r = el('input'); r.type = 'radio'; r.name = 'tnhow'; r.checked = mode === id; r.dataset.key = 'tn#how#' + id; r.onchange = () => { mode = id; }; l.append(r, document.createTextNode(' ' + TUNE.tx(en, es) + '  ')); how.appendChild(l); }
    body.appendChild(how); await draw();
    const ok = await Builder.modal(o.only === 'thing' ? TUNE.tx('Which thing can the player turn off?', '¿Qué cosa puede apagar el jugador?') : TUNE.tx('What can the player change?', '¿Qué puede cambiar el jugador?'), body, [[t('ms.add'), () => true, 'primary'], [t('bld.cancel'), null]]);
    return ok && cur?.def ? { ...cur, nums: nums.filter(x => x.on), mode } : null;
  },
  // ---- writing: everything is ops on the settings def ----
  key: (def, leaf, used) => { let k = (def.replace(/^[A-Za-z0-9]+_/, '') + '_' + leaf).replace(/[^A-Za-z0-9_]/g, ''), n = 1, r = k; while (used.has(r)) r = k + (++n); used.add(r); return r; },
  change: (P, c) => [{ op: 'addItem', path: P + '/changes' }, ...Object.entries(c).filter(([, v]) => v !== '' && v != null).map(([k, v]) => ({ op: 'set', path: `${P}/changes/li[last]/${k}`, value: String(v) }))],
  setting: (f, changes) => [{ op: 'addItem', path: 'settings' }, ...Object.entries(f).filter(([, v]) => v !== '' && v != null).map(([k, v]) => ({ op: 'set', path: 'settings/li[last]/' + k, value: String(v) })), ...changes.flatMap(c => TUNE.change('settings/li[last]', c))],
  was: (x) => x.kind === 'range' ? '' : x.kind === 'bool' ? (/true/i.test(x.value) ? 1 : 0) : x.value,
  nice(v) { const k = Math.pow(10, Math.floor(Math.log10(v))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(m => m * k).find(m => m >= v - 1e-9); },
  /** A good slider for a number: up to three times what it is now, in steps that can be read. */
  slider(x) {
    if (x.kind === 'bool') return { kind: 'Switch', defaultValue: TUNE.was(x) }; const v = +x.value;
    if (x.kind !== 'int' && v >= 0 && v <= 1 && /chance|probab|commonality|severity|percent|ArmorRating|Insulation/i.test(x.path)) return { kind: 'Slider', defaultValue: x.value, min: 0, max: 1, step: 0.01, unit: /chance|probab|percent/i.test(x.path) ? '%' : '' };
    const max = TUNE.nice(Math.max(Math.abs(v) * 3, x.kind === 'int' ? 5 : 0.1)), step = x.kind === 'int' ? '' : +(Math.pow(10, Math.floor(Math.log10(max)) - 2)).toFixed(6), low = v < 0 ? -max : 0;
    return { kind: x.kind === 'int' ? 'WholeNumber' : 'Slider', defaultValue: x.value, min: low, max: v < 0 ? 0 : max, step };
  },
  ops(r, used) {
    r = { ...r, nums: r.nums.map(x => x.name ? x : { ...x, name: TUNE.name(x.path) }) };
    const nums = r.nums, C = (x, mode) => ({ type: r.type, def: r.def, field: x.path, mode, was: TUNE.was(x) }), cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    if (r.mode === 'all') { const l = nums.filter(x => x.kind !== 'bool'); return l.length ? TUNE.setting({ key: TUNE.key(r.def, 'power', used), label: l.length === 1 ? `${cap(r.label)}: ${l[0].name} ×` : `${cap(r.label)} ×`, kind: 'Slider', defaultValue: 1, min: 0, max: 3, step: 0.05, unit: '×' }, l.map(x => C(x, 'Times'))) : []; }
    return nums.flatMap(x => x.kind === 'range' ? TUNE.setting({ key: TUNE.key(r.def, x.path.split('/').pop(), used), label: `${cap(r.label)}: ${x.name} ×`, kind: 'Slider', defaultValue: 1, min: 0, max: 3, step: 0.05, unit: '×' }, [C(x, 'Times')])
      : TUNE.setting({ key: TUNE.key(r.def, x.path.replace(/\/?li\[\d+\]/g, '').split('/').pop() || 'number', used), label: `${cap(r.label)}: ${x.name}`, ...TUNE.slider(x) }, [C(x, 'Is')]));
  },
  goneOps: (r, used) => TUNE.setting({ key: TUNE.key(r.def, 'on', used), label: TUNE.tx(`${r.label.charAt(0).toUpperCase() + r.label.slice(1)} is in the game`, `${r.label.charAt(0).toUpperCase() + r.label.slice(1)}: está en el juego`), description: TUNE.tx('Off: it is not built, made, sold nor found any more. What is already in your game stays.', 'Apagado: ya no se construye, fabrica, vende ni aparece. Lo que ya hay en tu partida se queda.'), kind: 'Switch', defaultValue: 1 }, [{ type: r.type, def: r.def, mode: 'Exists' }]),

  /** From a thing's own panel: "the player can change this". Makes the settings page when there is none. */
  async from(defName) {
    let page = (Overview.nodes || []).find(n => /\.StudioSettingsDef$/.test(n.kind || '') || /StudioSettingsDef$/.test(n.kind || '')); const r = await TUNE.ask({ def: defName }); if (!r?.nums.length) return;
    let name = page?.defName, fresh = !page; if (!name) name = await Builder.create(window.BUILD_TEMPLATES.find(x => x.id === 'modSettings'), Builder.tx(['settings', 'ajustes']), '');
    await Builder.select(name); const e = BodyNodes.defElement(), used = new Set(MORE.lis(e, 'settings').map(s => MORE.val(s, 'key')));
    await Builder.edit([...(fresh ? [{ op: 'remove', path: 'settings/li[1]' }, { op: 'remove', path: 'settings/li[0]' }] : []), ...TUNE.ops(r, used)]);
  },

  // ---- the card ----
  async card(card) {
    const e = BodyNodes.defElement(), list = MORE.lis(e, 'settings'), used = new Set(list.map(s => MORE.val(s, 'key'))), box = el('div'); card.appendChild(box);
    const set = (path, v) => Builder.edit([v === '' || v == null ? { op: 'remove', path } : { op: 'set', path, value: String(v) }]), labelOf = (d) => (Overview.nodes || []).find(n => n.defName === d)?.label || d;
    const top = el('div', 'row2');
    top.append(MORE.btn(TUNE.tx('＋ A number of a thing', '＋ Un número de una cosa'), 'ms#num', async () => { const r = await TUNE.ask(); if (r?.nums.length) await Builder.edit(TUNE.ops(r, used)); }, 'mini primary'),
      MORE.btn(TUNE.tx('＋ Turn a thing on or off', '＋ Encender o apagar una cosa'), 'ms#gone', async () => { const r = await TUNE.ask({ only: 'thing' }); if (r) await Builder.edit(TUNE.goneOps(r, used)); }),
      MORE.btn(t('ms.add'), 'ms#add', () => Builder.edit(TUNE.setting({ key: 'setting' + (list.length + 1), label: TUNE.tx('New setting', 'Ajuste nuevo') }, []))),
      MORE.btn(TUNE.tx('＋ A title', '＋ Un título'), 'ms#title', () => Builder.edit(TUNE.setting({ key: 'title' + (list.length + 1), label: TUNE.tx('More', 'Más'), kind: 'Title' }, []))));
    list.forEach((s, i) => {
      const P = `settings/li[${i}]`, val = (n) => MORE.val(s, n), kind = val('kind') || 'Switch', b = el('div', 'tuneset'), line = el('div', 'gvrow'), tx = (f, ph, w) => MORE.text(val(f), `ms#${i}#${f}`, (v) => set(`${P}/${f}`, v), w, ph); b.dataset.set = val('key');
      line.append(tx('label', t('ms.label'), '230px'), MORE.sel(kind, `ms#${i}#kind`, TUNE.KINDS.map(k => [k, k === 'Choice' ? TUNE.tx('choice', 'elección') : k === 'Title' ? TUNE.tx('title', 'título') : k === 'Colour' ? TUNE.tx('colour', 'color') : t('ms.k.' + k)]), (v) => set(P + '/kind', v)));
      if (kind === 'Colour') line.append(el('span', 'small', t('ms.default')), TINT.input(TINT.unnum(+val('defaultValue') || 0), `ms#${i}#defaultValue`, (h) => set(P + '/defaultValue', TINT.num(h)))); else if (kind !== 'Title') line.append(el('span', 'small', t('ms.default')), tx('defaultValue', '1', '54px'));
      if (/Slider|WholeNumber/.test(kind)) line.append(el('span', 'small', t('gv.from')), tx('min', '0', '50px'), el('span', 'small', t('gv.to')), tx('max', '1', '50px'), el('span', 'small', TUNE.tx('step', 'paso')), tx('step', '0', '46px'), tx('unit', TUNE.tx('unit', 'unidad'), '52px'));
      if (kind !== 'Title') line.append(el('span', 'small dim', TUNE.tx('key', 'clave')), tx('key', 'key', '110px'));
      line.append(MORE.btn('×', `ms#${i}#del`, () => Builder.edit([{ op: 'remove', path: P }]), 'mini fdel')); b.appendChild(line);
      if (kind === 'Choice') {
        const ch = el('div', 'tunesub'); MORE.lis(s, 'choices').forEach((c, k) => { ch.append(MORE.text(MORE.val(c, 'label'), `ms#${i}#c#${k}#label`, (v) => set(`${P}/choices/li[${k}]/label`, v), '130px', t('ms.label')), document.createTextNode(' = '), MORE.text(MORE.val(c, 'value'), `ms#${i}#c#${k}#value`, (v) => set(`${P}/choices/li[${k}]/value`, v), '50px', '1'), MORE.btn('×', `ms#${i}#c#${k}#del`, () => Builder.edit([{ op: 'remove', path: `${P}/choices/li[${k}]` }]), 'mini fdel')); });
        ch.appendChild(MORE.btn(TUNE.tx('＋ Choice', '＋ Opción'), `ms#${i}#c#add`, () => { const n = MORE.lis(s, 'choices').length; return Builder.edit([{ op: 'addItem', path: P + '/choices' }, { op: 'set', path: P + '/choices/li[last]/label', value: TUNE.tx('choice ', 'opción ') + (n + 1) }, { op: 'set', path: P + '/choices/li[last]/value', value: String(n) }]); })); b.appendChild(ch);
      }
      if (kind === 'Colour') b.appendChild(el('div', 'tunesub small dim', TUNE.tx('Things and rules use it from their 🎨 Colour card.', 'Las cosas y las reglas la usan desde su tarjeta 🎨 Color.')));
      else if (kind !== 'Title') {
        const sub = el('div', 'tunesub'), cs = MORE.lis(s, 'changes'); if (cs.length) sub.appendChild(el('span', 'small', TUNE.tx('It changes: ', 'Cambia: ')));
        cs.forEach((c, k) => {
          const d = MORE.val(c, 'def'), m = MORE.val(c, 'mode') || 'Is', f = MORE.val(c, 'field'), chip = el('span', 'bchip on'); chip.title = `${d} ${f}`; chip.append(MORE.link(d, labelOf(d)), document.createTextNode(m === 'Exists' ? TUNE.tx(' is in the game ', ' está en el juego ') : ` · ${TUNE.name(f)} `));
          if (m !== 'Exists') chip.appendChild(MORE.sel(m, `ms#${i}#m#${k}`, [['Is', TUNE.tx('is this', 'es este')], ['Times', TUNE.tx('times this', 'por este')]], (v) => set(`${P}/changes/li[${k}]/mode`, v)));
          chip.appendChild(MORE.btn('×', `ms#${i}#x#${k}`, () => Builder.edit([{ op: 'remove', path: `${P}/changes/li[${k}]` }]), 'mini fdel')); sub.appendChild(chip);
          TUNE.check(sub, c, s, P, k, i, kind);
        });
        sub.appendChild(MORE.btn(TUNE.tx('＋ also a number', '＋ también un número'), `ms#${i}#also`, async () => { const r = await TUNE.ask({ at: P }); if (r?.nums.length) await Builder.edit(r.nums.flatMap(x => TUNE.change(P, { type: r.type, def: r.def, field: x.path, mode: x.kind === 'range' || cs.some(c => MORE.val(c, 'mode') === 'Times') ? 'Times' : 'Is', was: TUNE.was(x) }))); }));
        if (kind === 'Switch') sub.appendChild(MORE.btn(TUNE.tx('＋ also a thing on/off', '＋ también una cosa'), `ms#${i}#alsogone`, async () => { const r = await TUNE.ask({ only: 'thing' }); if (r) await Builder.edit(TUNE.change(P, { type: r.type, def: r.def, mode: 'Exists' })); }));
        if (!cs.length) sub.appendChild(el('span', 'small dim', TUNE.tx(` It changes no number. Rules can use it: "only if setting ${val('key')}".`, ` No cambia ningún número. Las reglas pueden usarlo: "solo si el ajuste ${val('key')}".`)));
        b.appendChild(sub);
      }
      box.appendChild(b);
    });
    card.append(top, el('div', 'small dim', TUNE.tx('Players find it in Options → Mod settings → your mod. What they move changes at once, also in a game already started, and [Reset all] brings your numbers back.', 'Los jugadores la encuentran en Opciones → Ajustes de mods → tu mod. Lo que mueven cambia al momento, también en una partida empezada, y [Restablecer todo] devuelve tus números.')));
  },
  /** The number of the thing was edited after making its setting: the player would get the old one. */
  async check(sub, c, s, P, k, i, kind) {
    const f = MORE.val(c, 'field'), d = MORE.val(c, 'def'), was = MORE.val(c, 'was'), m = MORE.val(c, 'mode') || 'Is'; if (!f || !(Overview.nodes || []).some(n => n.defName === d)) return;
    const e = await TUNE.merged(MORE.val(c, 'type') || 'ThingDef', d), x = e && TUNE.numbers(e).find(q => q.path === f);
    if (!x) { sub.appendChild(el('span', 'small bad', TUNE.tx(`"${f}" is not in that thing any more`, `"${f}" ya no está en esa cosa`))); return; }
    const now = String(TUNE.was(x)); if (now === '' || +now === +was) return;
    sub.append(el('span', 'small bad', TUNE.tx(`the thing says ${x.value} now `, `la cosa dice ahora ${x.value} `)), MORE.btn(TUNE.tx('Use it', 'Usarlo'), `ms#${i}#use#${k}`, () => Builder.edit([{ op: 'set', path: `${P}/changes/li[${k}]/was`, value: now }, ...(m === 'Is' ? [{ op: 'set', path: P + '/defaultValue', value: now }] : [])])));
  },
};
