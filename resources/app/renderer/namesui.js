// NAME LISTS: a name generator (RulePackDef) edited as lists - patterns ("[first] [last]") and the words of each part -
// with a preview of names, and "use it for" a kind of people (male / female), a xenotype, a faction (its name, its
// settlements' names) or a culture. Also the Humanoid Alien Races race made from scratch (ParentName Human, like HAR mods).
'use strict';

window.BUILD_TEMPLATES.push(
  { id: 'namesFaction', cat: 'story', icon: '🏳', t: ["Name list for factions","Lista de nombres para facciones"],
    d: ["Names for a faction (\"The Free Compact of Ashmere\"): patterns, kinds of union, adjectives and place words. Fill [place] with invented words using the 🎲 name maker.","Nombres de una facción (\"El Pacto Libre de Ashmere\"): patrones, tipos de unión, adjetivos y palabras de lugar. Rellena [place] con palabras inventadas con el 🎲 creador de nombres."],
    label: ["amber faction names","nombres de facción ámbar"], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name(p=2)->[place] [union]</li>
        <li>r_name->The [adjective] [union] of [place]</li>
        <li>r_name->[union] of [place]</li>
        <li>union->Compact</li>
        <li>union->Alliance</li>
        <li>union->League</li>
        <li>union->Covenant</li>
        <li>union->Free Cities</li>
        <li>union->Dominion</li>
        <li>adjective->Free</li>
        <li>adjective->United</li>
        <li>adjective->Iron</li>
        <li>adjective->Northern</li>
        <li>adjective->Amber</li>
        <li>place->Ashmere</li>
        <li>place->Kelvar</li>
        <li>place->Dunmore</li>
        <li>place->Varenhold</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
  { id: 'namesSettlement', cat: 'story', icon: '🏘', t: ["Name list for settlements (towns, bases)","Lista de nombres para asentamientos (pueblos, bases)"],
    d: ["Names for a faction's towns (\"New Ashford\", \"Kelvarwick\", \"Dun-by-the-River\"). Fill [place] with invented words using the 🎲 name maker.","Nombres para los pueblos de una facción (\"Nueva Ashford\", \"Kelvarwick\", \"Dun-junto-al-Río\"). Rellena [place] con palabras inventadas con el 🎲 creador de nombres."],
    label: ["amber town names","nombres de pueblo ámbar"], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name(p=3)->[place]</li>
        <li>r_name(p=2)->[place][town]</li>
        <li>r_name->New [place]</li>
        <li>r_name->[place]-by-the-[feature]</li>
        <li>town->ford</li>
        <li>town->wick</li>
        <li>town->hold</li>
        <li>town->stead</li>
        <li>town->bury</li>
        <li>town->ton</li>
        <li>feature->River</li>
        <li>feature->Lake</li>
        <li>feature->Hills</li>
        <li>feature->Sea</li>
        <li>feature->Pass</li>
        <li>place->Ash</li>
        <li>place->Kelvar</li>
        <li>place->Dun</li>
        <li>place->Mira</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
  { id: 'namesArt', cat: 'story', icon: '🖼', t: ["Name list for art and item names","Lista de nombres para arte y objetos"],
    d: ["The titles the game gives to sculptures, art weapons and furniture (\"The Weeping Lantern\", \"Kelvar's Promise\"). Use it for a thing with art, or for the game's own art names.","Los títulos que el juego da a esculturas, armas de arte y muebles (\"La Linterna que Llora\", \"La Promesa de Kelvar\"). Úsala para una cosa con arte, o para los nombres de arte del propio juego."],
    label: ["amber art names","nombres de arte ámbar"], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_art_name(p=2)->The [adjective] [thing]</li>
        <li>r_art_name->[maker]'s [concept]</li>
        <li>r_art_name->[thing] of [concept]</li>
        <li>adjective->Weeping</li>
        <li>adjective->Silent</li>
        <li>adjective->Amber</li>
        <li>adjective->Last</li>
        <li>adjective->Broken</li>
        <li>thing->Lantern</li>
        <li>thing->Crown</li>
        <li>thing->Wanderer</li>
        <li>thing->Tide</li>
        <li>concept->Promise</li>
        <li>concept->Sorrow</li>
        <li>concept->Dawn</li>
        <li>concept->Mercy</li>
        <li>maker->Kelvar</li>
        <li>maker->Mira</li>
        <li>maker->Ashe</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
  { id: 'namesShip', cat: 'story', icon: '🚀', t: ["Name list for ships (gravships, vehicles)","Lista de nombres para naves (gravships, vehículos)"],
    d: ["Names for ships (\"The Amber Heron\", \"Dawn Runner\"). Use it to add to (or replace) the game's gravship names, or for your own things.","Nombres para naves (\"La Garza Ámbar\", \"Corredor del Alba\"). Úsala para añadirla a (o cambiar) los nombres de gravship del juego, o para tus propias cosas."],
    label: ["amber ship names","nombres de nave ámbar"], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name(p=2)->The [adjective] [noun]</li>
        <li>r_name->[noun] [runner]</li>
        <li>r_name->[place]'s [noun]</li>
        <li>adjective->Amber</li>
        <li>adjective->Restless</li>
        <li>adjective->Bright</li>
        <li>adjective->Far</li>
        <li>noun->Heron</li>
        <li>noun->Dawn</li>
        <li>noun->Lantern</li>
        <li>noun->Comet</li>
        <li>runner->Runner</li>
        <li>runner->Seeker</li>
        <li>runner->Wanderer</li>
        <li>place->Kelvar</li>
        <li>place->Ashmere</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
  { id: 'namesPeople', cat: 'story', icon: '🧑', t: ['Name list for people (first, nickname, last)', 'Lista de nombres para personas (nombre, apodo, apellido)'],
    d: ['Names for a kind of people, a xenotype, a faction or a culture: lists of first names, nicknames and last names.', 'Nombres para un tipo de gente, un xenotipo, una facción o una cultura: listas de nombres, apodos y apellidos.'],
    label: ['amber names', 'nombres ámbar'], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name->[first] [last]</li>
        <li>r_name->[first] '[nick]' [last]</li>
        <li>first->Ashe</li>
        <li>first->Brannor</li>
        <li>first->Cyra</li>
        <li>first->Dalen</li>
        <li>nick->Ember</li>
        <li>nick->Stone</li>
        <li>last->Vale</li>
        <li>last->Hollowmere</li>
        <li>last->Brightwater</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
  { id: 'harRace', cat: 'frameworks', icon: '👽', t: ['Humanoid Alien Races: a new race (starts like Human)', 'Humanoid Alien Races: una raza nueva (empieza como Humano)'],
    d: ['A HAR race made from scratch the way HAR mods do it: everything human, and you change what differs (life, body, gender, graphics, restrictions). Needs the HAR mod; comes with its kind of people.', 'Una raza HAR hecha desde cero como lo hacen los mods HAR: todo humano, y cambias lo que difiere (vida, cuerpo, sexo, gráficos, restricciones). Necesita el mod HAR; viene con su tipo de gente.'],
    label: ['ambersouls', 'almas ámbar'], file: 'Races', xml: [`  <AlienRace.ThingDef_AlienRace ParentName="Human" MayRequire="erdelf.HumanoidAlienRaces">
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <alienRace>
      <generalSettings>
        <maleGenderProbability>0.5</maleGenderProbability>
        <humanRecipeImport>true</humanRecipeImport>
        <immuneToAge>false</immuneToAge>
      </generalSettings>
    </alienRace>
    <race>
      <lifeExpectancy>90</lifeExpectancy>
    </race>
  </AlienRace.ThingDef_AlienRace>`, `  <PawnKindDef ParentName="OutlanderBase" MayRequire="erdelf.HumanoidAlienRaces">
    <defName>{P}_{N}Colonist</defName>
    <label>{L}</label>
    <race>{P}_{N}</race>
  </PawnKindDef>`] },
);

const NamesUI = {
  // "first->Ashe" lines -> { patterns: [...r_name], parts: Map(key -> [words]), root }. A weight "key(p=2)->Ashe" stays with
  // its word as "(p=2)Ashe" (shown like that in the boxes, written back as key(p=2)->Ashe)
  parse(lines) {
    const parts = new Map(), patterns = [];
    // the root: r_name (people, factions, towns, ships) or r_art_name (titles of art); a list can carry both (one points at the other)
    const keys = lines.map(l => (/^\s*(\w+)/.exec(l) || [])[1]);
    const root = keys.includes('r_name') && !(keys.includes('r_art_name') && lines.some(l => /^\s*r_name\s*->\s*\[r_art_name\]\s*$/.test(l))) ? 'r_name' : keys.includes('r_art_name') ? 'r_art_name' : 'r_name';
    for (const l of lines) {
      const m = /^\s*(\w+)\s*(\(p=[\d.]+\))?\s*->(.*)$/.exec(l);
      if (!m) continue;
      const word = (m[2] || '') + m[3];
      if (m[1] === root) patterns.push(word);
      else { if (!parts.has(m[1])) parts.set(m[1], []); parts.get(m[1]).push(word); }
    }
    return { patterns, parts, root };
  },
  // "(p=2)Ashe" + key -> "key(p=2)->Ashe"
  line(key, word) { const m = /^\s*(\(p=[\d.]+\))\s*(.*)$/.exec(word); return m ? `${key}${m[1]}->${m[2]}` : `${key}->${word}`; },
  lines() { return [...(BodyNodes.defElement()?.querySelector('rulesStrings')?.children || [])].map(li => li.textContent); },
  // a name like the game makes it: a random pattern (by weight), each [part] a random word of it (parts can use parts)
  make(model) {
    const w = (x) => { const m = /^\s*\(p=([\d.]+)\)/.exec(x); return m ? +m[1] : 1; }, bare = (x) => x.replace(/^\s*\(p=[\d.]+\)\s*/, '');
    const pickW = (a) => { const tot = a.reduce((t, x) => t + w(x), 0); let r = Math.random() * tot; for (const x of a) if ((r -= w(x)) <= 0) return bare(x); return bare(a[0] || ''); };
    let s = pickW(model.patterns.length ? model.patterns : ['[first]']) || '';
    for (let i = 0; i < 12 && /\[\w+\]/.test(s); i++) s = s.replace(/\[(\w+)\]/g, (_, k) => model.parts.has(k) ? pickW(model.parts.get(k)) : k);
    return s.charAt(0).toUpperCase() + s.slice(1);
  },
  async save(model) {
    const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const lis = [...model.patterns.map(p => NamesUI.line(model.root || 'r_name', p)), ...[...model.parts].flatMap(([k, ws]) => ws.filter(w => w.trim()).map(w => NamesUI.line(k, w)))];
    return Builder.edit([{ op: 'raw', path: 'rulePack/rulesStrings', value: lis.map(l => `<li>${x(l)}</li>`).join('') }]);
  },
  render(card, d) {
    const model = NamesUI.parse(NamesUI.lines());
    NameMaker.section(card);
    card.appendChild(el('div', 'stsub', t('nm.patterns')));
    const pat = el('textarea'); pat.rows = Math.max(2, model.patterns.length); pat.value = model.patterns.join('\n'); pat.dataset.key = 'nm#patterns'; pat.style.width = '100%';
    pat.onchange = () => { model.patterns = pat.value.split('\n').map(s => s.trim()).filter(Boolean); NamesUI.save(model); };
    card.append(pat, el('div', 'small dim', t('nm.patternsHelp')));
    card.appendChild(el('div', 'stsub', t('nm.parts')));
    const grid = el('div', 'nmparts');
    // the name maker's own helper lists (place_syl_start, place_C…) are not shown as boxes: they come from its rules
    const helpers = [...model.parts.keys()].filter(k => NameMaker.helper(k));
    for (const [k, ws] of model.parts) {
      if (helpers.includes(k)) continue;
      const box = el('div', 'nmpart');
      box.appendChild(el('b', '', `[${k}] · ${ws.length}`));
      const ta = el('textarea'); ta.rows = Math.min(10, Math.max(3, ws.length)); ta.value = ws.join('\n'); ta.dataset.key = 'nm#part#' + k;
      ta.onchange = () => { model.parts.set(k, ta.value.split('\n').map(s => s.trim()).filter(Boolean)); NamesUI.save(model); };
      box.appendChild(ta); grid.appendChild(box);
    }
    card.appendChild(grid);
    if (helpers.length) card.appendChild(el('div', 'small dim', t('nm.helpers', { n: helpers.length })));
    const addPart = el('button', 'mini', t('nm.addPart')); addPart.dataset.key = 'nm#addPart';
    addPart.onclick = async () => {
      const input = el('input'); input.type = 'text'; input.value = 'title';
      const r = await Builder.modal(t('nm.addPart'), input, [[t('bld.create'), 'ok', 'primary'], [t('bld.cancel'), null]]);
      const k = input.value.trim().replace(/\W+/g, '');
      if (r === 'ok' && k && !model.parts.has(k)) { model.parts.set(k, ['…']); NamesUI.save(model); }
    };
    card.appendChild(addPart);
    // preview
    const prev = el('div', 'nmpreview');
    const roll = () => { prev.innerHTML = ''; for (let i = 0; i < 10; i++) prev.appendChild(el('span', 'bchip on', NamesUI.make(model))); };
    const again = el('button', 'mini', t('nm.preview')); again.dataset.key = 'nm#preview'; again.onclick = roll;
    card.append(el('div', 'stsub', t('nm.previewTitle')), prev, again);
    roll();
    // use it for…
    card.appendChild(el('div', 'stsub', t('nm.useFor')));
    const targets = [['PawnKindDef', 'nameMaker'], ['PawnKindDef', 'nameMakerFemale'], ['XenotypeDef', 'nameMaker'], ['XenotypeDef', 'nameMakerFemale'], ['FactionDef', 'factionNameMaker'], ['FactionDef', 'settlementNameMaker'], ['FactionDef', 'playerInitialSettlementNameMaker'], ['CultureDef', 'pawnNameMaker'], ['CultureDef', 'pawnNameMakerFemale'], ['ThingDef', 'art']];
    // things: only those that can carry art (weapons, buildings, apparel, items), not races or projectiles
    const defs = (Overview.nodes || []).filter(n => targets.some(([ty]) => ty === n.kind) && (n.kind !== 'ThingDef' || ['Weapons', 'Buildings', 'Apparel', 'Items'].includes(Overview.group(n))));
    const sel = el('select'); sel.dataset.key = 'nm#target';
    for (const n of defs) for (const [ty, f] of targets.filter(x => x[0] === n.kind)) sel.appendChild(opt(`${n.defName}|${f}`, `${n.label || n.defName} → ${t('nm.f.' + f)}`));
    // the game's own name lists: add yours to them, or use only yours
    const og = el('optgroup'); og.label = t('nm.gameLists');
    for (const g of NamesUI.GAME) for (const how of ['add', 'replace']) og.appendChild(opt(`${g}|game-${how}`, `${t('nm.game.' + g)} (${g}) → ${t('nm.how.' + how)}`));
    sel.appendChild(og);
    const use = el('button', 'mini', t('nm.use')); use.dataset.key = 'nm#use';
    use.onclick = () => NamesUI.useFor(sel.value);
    const row = el('div', 'bbtns'); row.append(sel, use);
    card.append(row, el('div', 'small dim', t(defs.length ? 'nm.useHelp' : 'nm.noTargets')));
  },
  // the game's name lists a mod can add to (or take over): RulePackDefs the game's code or defs use
  GAME: ['NamerGravship', 'NamerInitialSettlementColony', 'NamerSettlementOutlander', 'NamerFactionOutlander', 'NamerSettlementTribal', 'NamerFactionTribal', 'NamerSettlementPirate', 'NamerFactionPirate', 'NamerArtSculpture', 'NamerArtFurniture', 'NamerArtWeaponGun', 'NamerArtWeaponMelee'],
  ART: /^NamerArt/,
  // "Def|field": point the def's field at this list; "Namer…|game-add/replace": a patch on the game's list
  async useFor(value) {
    const [def, f] = value.split('|'), me = Builder.node.defName;
    // art titles use the root r_art_name, the rest r_name: a line that leads one to the other is added when needed
    const wantsArt = f === 'art' || (f.startsWith('game-') && NamesUI.ART.test(def));
    await NamesUI.ensureRoot(wantsArt ? 'r_art_name' : 'r_name');
    if (f.startsWith('game-')) {
      const how = f.slice(5), file = `${S.project}\\Patches\\Names_${me}.xml`;
      const cur = await api.exists(file) ? await api.read(file) : '';
      const ops = (cur.match(/<!-- RMS:use (.*?) -->/g) || []).map(x => /<!-- RMS:use (.*?) -->/.exec(x)[1]).filter(x => !x.startsWith(def + '|'));
      ops.push(`${def}|${how}`);
      await api.write(file, NamesUI.patchXml(me, ops));
      await Builder.afterChange(me);
      $('stLibrary').textContent = t('nm.gameUsed', { d: def, how: t('nm.how.' + how) });
      return file;
    }
    await Builder.select(def);
    if (f === 'art') {
      // the thing's art comp (made if it has none): its nameMaker
      let i = [...(BodyNodes.defElement()?.querySelector(':scope > comps')?.children || [])].findIndex(li => li.getAttribute('Class') === 'CompProperties_Art');
      if (i < 0) { await Builder.edit([{ op: 'addItem', path: 'comps', cls: 'CompProperties_Art' }]); i = BodyNodes.defElement().querySelector(':scope > comps').children.length - 1; }
      await Builder.edit([{ op: 'set', path: `comps/li[${i}]/nameMaker`, value: me }]);
    } else await Builder.edit([{ op: 'set', path: f, value: me }]);
    await Builder.select(me);
    $('stLibrary').textContent = t('nm.used', { d: def, f: t('nm.f.' + f) });
    return true;
  },
  // make sure the list answers to this root (adds "root->[other root]" when it only has the other one)
  async ensureRoot(root) {
    const lines = NamesUI.lines(), has = (k) => lines.some(l => new RegExp(`^\\s*${k}\\s*(\\(p=[\\d.]+\\))?\\s*->`).test(l));
    if (has(root)) return false;
    const other = root === 'r_name' ? 'r_art_name' : 'r_name';
    if (!has(other)) return false;
    await Builder.edit([{ op: 'raw', path: 'rulePack/rulesStrings', value: [...lines, `${root}->[${other}]`].map(l => `<li>${String(l).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</li>`).join('') }]);
    return true;
  },
  // Patches\Names_<list>.xml: for each game list, "add" = the game's list also includes this one (its names mix in);
  // "replace" = the game's own starting rules are taken out first, so only this list's names come out
  patchXml(me, ops) {
    const root = (g) => NamesUI.ART.test(g) ? 'r_art_name' : 'r_name';
    const one = (o) => {
      const [g, how] = o.split('|');
      const x = `Defs/RulePackDef[defName="${g}"]`;
      return `  <!-- RMS:use ${o} -->
${how === 'replace' ? `  <Operation Class="PatchOperationRemove">
    <xpath>${x}/rulePack/rulesStrings/li[starts-with(normalize-space(.), '${root(g)}-') or starts-with(normalize-space(.), '${root(g)}(')]</xpath>
    <success>Always</success>
  </Operation>
` : ''}  <Operation Class="PatchOperationConditional">
    <xpath>${x}/include</xpath>
    <match Class="PatchOperationAdd">
      <xpath>${x}/include</xpath>
      <value><li>${me}</li></value>
    </match>
    <nomatch Class="PatchOperationAdd">
      <xpath>${x}</xpath>
      <value><include><li>${me}</li></include></value>
    </nomatch>
  </Operation>`;
    };
    return `<?xml version="1.0" encoding="utf-8"?>
<!-- The game's own name lists that use ${me} (written by the Studio's name list panel). -->
<Patch>
${ops.map(one).join('\n')}
</Patch>
`;
  },
};
