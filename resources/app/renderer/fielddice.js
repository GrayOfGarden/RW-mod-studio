// A DICE NEXT TO EVERY FIELD of the normal panel: a value that makes sense for that kind of thing. The brain reads what the
// game's own defs of the same kind say in that field (mods only when the game has too few) and the dice picks between the
// weak and the strong ones. Click = a usual one; right click = weak / usual / strong / anything, with the numbers.
// And the ✍ button of the sentence maker next to every description.
'use strict';

const FieldDice = {
  cache: new Map(),
  // only fields where a random value means something
  can(node) {
    if (!node || !['leaf', 'entry'].includes(node.kind) || !node.path || /(^|\/)(defName|label|description|texPath|graphicClass|thingClass|x|y|altitudeLayer|uiOrder|order|index|key)$/i.test(node.path) || /Path$|Class$|color/i.test(node.name || '')) return false;
    return ['int', 'float'].includes(node.vk) || node.kind === 'entry' || (node.vk === 'enum' && (node.options || []).length > 1);
  },
  // verbs/li[0]/range -> the same; comps/li[2]/x -> comps/li[@Class]/x, so other defs are asked for the same component
  path(node) {
    const parts = node.path.split('/'); let cur = '';
    return parts.map(p => { cur = cur ? cur + '/' + p : p; if (!/^li\[\d+\]$/.test(p)) return p; const e = BodyNodes.at ? BodyNodes.at(cur) : null; const c = e?.getAttribute?.('Class'); return c ? `li[@${c}]` : p; }).join('/');
  },
  async values(node) {
    const type = Builder.node?.kind || 'ThingDef', path = FieldDice.path(node), key = type + '|' + path + '|' + Builder.node?.defName;
    if (!FieldDice.cache.has(key)) FieldDice.cache.set(key, api.brain('valuesOf', { type, path, defName: Builder.node?.defName }).catch(() => null));
    return FieldDice.cache.get(key);
  },
  nice(v, whole) { if (whole) return String(Math.round(v)); const a = Math.abs(v); const d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3; return String(+v.toFixed(d)); },
  /** A value: how = weak | usual | strong | any. Numbers are picked between real ones, so they keep the shape of the game's. */
  roll(v, node, how = 'usual', rnd = Math.random) {
    if (!v) return null;
    const span = { weak: [0.02, 0.25], usual: [0.2, 0.8], strong: [0.75, 0.97], any: [0, 1] }[how], q = span[0] + rnd() * (span[1] - span[0]);
    const words = (v.words || []).filter(w => node.vk !== 'enum' || (node.options || []).includes(w.t));
    if (v.count >= 3 && node.vk !== 'enum') {
      const n = v.nums, i = q * (n.length - 1), a = n[Math.floor(i)], b = n[Math.min(n.length - 1, Math.floor(i) + 1)];
      return FieldDice.nice(a + (b - a) * rnd(), v.whole || node.vk === 'int');
    }
    if (words.length) return NameGen.pickW(words.map(w => ({ t: w.t, w: how === 'any' ? 1 : w.n })), rnd).t;
    if (node.vk === 'enum') return node.options[Math.floor(rnd() * node.options.length)];
    // nothing to compare with: around the value it has
    const cur = parseFloat(node.value ?? node.inherited ?? node.def); if (!isFinite(cur) || cur === 0) return null;
    return FieldDice.nice(cur * ({ weak: 0.6, usual: 0.85, strong: 1.3, any: 0.5 }[how] + rnd() * 0.3 * (how === 'any' ? 4 : 1)), node.vk === 'int');
  },
  button(view, node) {
    const b = el('button', 'fx mini fdice', '🎲'); b.dataset.dice = node.path;
    b.title = PX.tx('A value that makes sense for this kind of thing (right click: weak, strong…)', 'Un valor con sentido para este tipo de cosa (clic derecho: flojo, fuerte…)');
    const put = async (how) => { const v = await FieldDice.values(node), x = FieldDice.roll(v, node, how); if (x === null) { $('stLibrary').textContent = PX.tx('Nothing in the game to compare this with.', 'No hay nada en el juego con lo que comparar esto.'); return; } $('stLibrary').textContent = `${node.name}: ${x}` + (v?.count >= 3 ? `  (${PX.tx('the game', 'el juego')}: ${v.low} … ${v.mid} … ${v.high})` : ''); return view.commit(node, x); };
    b.onclick = () => put('usual');
    b.onmouseenter = async () => { const v = await FieldDice.values(node); if (v?.count >= 3) b.title = `${PX.tx('In the game', 'En el juego')}: ${v.low} … ${v.mid} … ${v.high}  (${v.count})\n${PX.tx('Click: a usual one. Right click: weak, strong…', 'Clic: uno normal. Clic derecho: flojo, fuerte…')}`; };
    b.oncontextmenu = async (e) => {
      e.preventDefault(); const v = await FieldDice.values(node); Builder.closeMenus();
      const m = el('div', 'bmenu'), l = el('div', 'bmitems'); m.appendChild(l);
      for (const [how, name] of [['weak', PX.tx('a weak one', 'uno flojo')], ['usual', PX.tx('a usual one', 'uno normal')], ['strong', PX.tx('a strong one', 'uno fuerte')], ['any', PX.tx('anything', 'cualquiera')]]) { const i = el('div', 'bmitem', '🎲 ' + name + (v?.count >= 3 ? `  (${{ weak: v.min + ' … ' + v.low, usual: v.low + ' … ' + v.high, strong: v.high + ' … ' + v.max, any: v.min + ' … ' + v.max }[how]})` : '')); i.dataset.how = how; i.onclick = () => { Builder.closeMenus(); put(how); }; l.appendChild(i); }
      document.body.appendChild(m); const r = b.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 280) + 'px'; m.style.top = Math.min(r.bottom + 2, innerHeight - 170) + 'px';
      setTimeout(() => document.addEventListener('mousedown', Builder.outside), 0);
    };
    return b;
  },
  // the ✍ button of a description: a text from the sentence maker, English in the def and Spanish in the translation
  sentence(defName) {
    const b = el('button', 'mini loclang lldesc', '✍'); b.dataset.key = 'sentence'; b.title = PX.tx('Sentence maker: a description for this', 'Creador de frases: una descripción para esto');
    b.onclick = () => {
      const label = Builder.desc?.root ? (FormView.find(Builder.desc.root, 'label')?.value || defName) : defName, [en, es] = RACE.plural(label);
      return SENT.open({ kind: SENT.kindOf(Builder.node?.kind, Builder.kind), vars: { L: label, Ls: [en, es] }, onPick: (s) => FieldDice.writeText(defName, 'description', s) });
    };
    return b;
  },
  async writeText(defName, field, s) { await Safety.step(PX.tx('Description', 'Descripción'), async () => { await Builder.edit([{ op: 'set', path: field, value: s.en }]); await SENT.setSpanish({ [`${defName}.${field}`]: s.es }); }); return true; },
};
{
  const row0 = FormView.row;
  FormView.row = function (node, path) {
    const r = row0.call(this, node, path);
    if (this.edit && FieldDice.can(node) && Builder.node && r.isConnected !== undefined) r.insertBefore(FieldDice.button(this, node), r.querySelector(':scope > .fdel'));
    return r;
  };
}

