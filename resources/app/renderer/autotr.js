// SPANISH AT ONCE (P1): when a template makes defs, the texts it writes in English (labels, descriptions, job texts,
// stage names…) also get their Spanish version right away, saved the game's way in
// Languages\Spanish (Español(Castellano))\DefInjected\<DefType>\<file>.xml (the Translate tab shows and edits them).
// {L} is the name you gave (kept as you wrote it in both languages); {PAWN}, {ITEM}, TargetA… are the game's own words and
// stay as they are. A text not in the list stays untranslated (the Translate tab marks it as missing).
'use strict';

const AutoTr = {
  LANG: 'Spanish (Español(Castellano))',
  ES: {
    // ---- general
    '{L}': '{L}', 'Under the effect of {L}.': 'Bajo el efecto de {L}.', '{L}.': '{L}.', '{L} effect': 'efecto de {L}', 'Feeling the {L}.': 'Sintiendo {L}.',
    'a {L}': 'un {L}', '{L}s': '{L}', 'Your {L} units.': 'Tus unidades de {L}.', 'mode': 'modo', 'where': 'dónde', 'health': 'salud', 'speed': 'velocidad', 'strength': 'fuerza', 'healing': 'curación',
    'Special events happen': 'Ocurren eventos especiales', "Turn off to stop this mod's events.": 'Apágalo para detener los eventos de este mod.', 'How often': 'Con qué frecuencia',
    'The {L} are over.': 'Se acabaron los {L}.', 'it smells like fireworks': 'huele a fuegos artificiales', 'The air outside smells of gunpowder.': 'El aire de fuera huele a pólvora.',
    // ---- animals, products, values
    'butcher yield': 'rendimiento al carnear', 'leather yield': 'rendimiento de cuero', 'milk, wool and eggs': 'leche, lana y huevos', 'meat': 'carne', 'leather': 'cuero', 'products': 'productos',
    "{PAWN}'s {L}. Babies inherit them from their parents.": '{L} de {PAWN}. Los bebés lo heredan de sus padres.', 'Every animal on the map and its {L}. Click a column to sort.': 'Cada animal del mapa y su {L}. Pulsa una columna para ordenar.',
    'head': 'cabeza', '[PAWN_nameDef] {L}': '[PAWN_nameDef] {L}', 'Collect {ITEM} from {PAWN}': 'Recoger {ITEM} de {PAWN}', 'producing': 'produciendo', 'This part is producing for a while.': 'Esta parte está produciendo por un tiempo.',
    'collecting from TargetA.': 'recogiendo de TargetA.', 'collect from animals ({L})': 'recoger de animales ({L})', 'collect': 'recoger', 'collecting from': 'recogiendo de',
    'The {THING} hums as {OTHER} comes near.': '{THING} zumba cuando {OTHER} se acerca.',
    // ---- events, factions, crafting, parts
    '{L} crash': 'choque de {L}', 'Something has crashed nearby, and creatures are crawling out of it. A strange smoke is coming from it.': 'Algo se ha estrellado cerca y de dentro salen criaturas. Sale un humo extraño.',
    'Drop pods have crashed nearby.': 'Unas cápsulas se han estrellado cerca.', '{L} member': 'miembro de {L}', '{L} members': 'miembros de {L}', '{L} villager': 'aldeano de {L}', '{L} fighter': 'luchador de {L}', '{L} leader': 'líder de {L}',
    'cook {L}': 'cocinar {L}', 'Cook {L}.': 'Cocinar {L}.', 'Cooking {L}.': 'Cocinando {L}.', 'Harvesting a body part.': 'Extrayendo una parte del cuerpo.', 'without the part ({L})': 'sin la parte ({L})',
    'Corpses that no longer have the part, or are not fresh.': 'Cadáveres que ya no tienen la parte, o que no están frescos.', 'hidden': 'oculto', 'Not real clothing: it keeps the head hidden while the hediff lasts.': 'No es ropa real: mantiene la cabeza oculta mientras dura el hediff.',
    'An installed {L}.': 'Un {L} instalado.', 'install {L}': 'instalar {L}', 'Install a {L}.': 'Instalar un {L}.', 'Installing {L}.': 'Instalando {L}.',
    'What {PAWN} feels inside.': 'Lo que {PAWN} siente por dentro.', 'psychic sensitivity': 'sensibilidad psíquica', '{PAWN} meditates.': '{PAWN} medita.', '{PAWN}: {L}!': '{PAWN}: ¡{L}!',
    '{L} ore': 'mineral de {L}', 'Rock with veins of {L}.': 'Roca con vetas de {L}.', '{L} deposit': 'yacimiento de {L}', 'Rock rich in {L}.': 'Roca rica en {L}.', 'filling their {L}.': 'llenando su {L}.',
    '{L} plant': 'planta de {L}', 'Harvested {L}.': '{L} cosechado.', 'Working: {L}.': 'Trabajando: {L}.', '{L}: scanning…': '{L}: escaneando…',
    'blade': 'hoja', 'handle': 'mango', 'stock': 'culata', '{L} bullet': 'bala de {L}', 'tinkerer': 'manitas', 'Tinker': 'Trastear', 'do bills ({L})': 'hacer encargos ({L})', 'work': 'trabajar', 'working at': 'trabajando en',
    // ---- species
    '{L} nature': 'naturaleza de {L}', 'charge': 'carga', 'Its power. It goes to a charging station when low; empty, it slows down and shuts off.': 'Su energía. Va a una estación de carga cuando está baja; vacía, se ralentiza y se apaga.',
    'charging.': 'cargando.', 'drained': 'agotado', 'Out of charge: slower and slower, then shut off until charged.': 'Sin carga: cada vez más lento, y luego apagado hasta que se cargue.',
    'low': 'bajo', 'failing': 'fallando', 'shut off': 'apagado', '{L} charging station': 'estación de carga de {L}', 'A {L} stands here to fill its charge. Needs power.': 'Un {L} se queda aquí para llenar su carga. Necesita electricidad.',
    '{L} repair station': 'estación de reparación de {L}', 'A hurt {L} comes here by itself and is repaired. Needs power and steel to work.': 'Un {L} herido viene aquí solo y se repara. Necesita electricidad y acero para funcionar.',
    'being repaired.': 'siendo reparado.', 'repairing TargetA.': 'reparando a TargetA.', 'repair {L}': 'reparar {L}', 'repair': 'reparar', 'repairing': 'reparando',
    'android assembly bench': 'banco de montaje de androides', 'Where new androids are made.': 'Donde se hacen nuevos androides.', 'android chassis': 'chasis de androide',
    'When it is finished it wakes up as a new {L} of your colony.': 'Cuando está terminado despierta como un nuevo {L} de tu colonia.', 'make a {L}': 'hacer un {L}', 'Makes a new {L}.': 'Hace un nuevo {L}.', 'Making a {L}.': 'Haciendo un {L}.',
    'robot assembly bench': 'banco de montaje de robots', 'Where new robots are made.': 'Donde se hacen nuevos robots.', 'robot frame': 'armazón de robot',
    'golem forge': 'forja de gólems', 'Where new golems are made. The material you pick decides what the new one is made of.': 'Donde se hacen nuevos gólems. El material que elijas decide de qué está hecho el nuevo.', 'golem heart': 'corazón de gólem',
    'sap': 'savia', 'blue blood': 'sangre azul', 'ichor': 'icor', 'spore sap': 'savia de esporas',
    'sunlight sickness': 'enfermedad del sol', 'Sunlight burns a {L}: it grows under the open sky by day and fades in the shade.': 'La luz del sol quema a un {L}: crece bajo el cielo abierto de día y se va en la sombra.',
    'sun-touched': 'tocado por el sol', 'scorched': 'chamuscado', 'burning': 'ardiendo', 'blood thirst': 'sed de sangre',
    'A vampire drinks blood instead of eating. When low it bites someone (they lose some blood).': 'Un vampiro bebe sangre en vez de comer. Cuando le falta, muerde a alguien (pierde algo de sangre).',
    'feeding on TargetA.': 'alimentándose de TargetA.', 'withering': 'marchitándose', 'Without blood a {L} withers: weaker and weaker.': 'Sin sangre un {L} se marchita: cada vez más débil.', 'weak': 'débil', 'withered': 'marchito',
    'wolf form': 'forma de lobo', 'At night a {L} changes: faster, stronger, wilder. It goes back at dawn.': 'De noche un {L} cambia: más rápido, más fuerte, más salvaje. Vuelve al amanecer.',
    'binding circle': 'círculo de atadura', 'Where new constructs are made.': 'Donde se hacen nuevos constructos.', 'bound core': 'núcleo atado', 'bound purpose': 'propósito atado', 'I was made for this. A calm, steady purpose.': 'Fui hecho para esto. Un propósito tranquilo y firme.',
    'kin feeling': 'sentimiento de su gente', 'What it feels, being what it is.': 'Lo que siente, siendo lo que es.',
    'What a {L} is like: a machine: no food, charge instead; no illness; repaired, not healed.': 'Cómo es un {L}: una máquina: sin comida, carga en su lugar; sin enfermedades; se repara, no se cura.',
    'What a {L} is like: a machine: no food, sleep or feelings; charge instead; repaired, not healed.': 'Cómo es un {L}: una máquina: sin comida, sueño ni sentimientos; carga en su lugar; se repara, no se cura.',
    'What a {L} is like: a body of stone, metal or wood: no pain, no food, no sleep; slow and strong.': 'Cómo es un {L}: un cuerpo de piedra, metal o madera: sin dolor, sin comida, sin sueño; lento y fuerte.',
    'What a {L} is like: a soft body that heals fast and grows back.': 'Cómo es un {L}: un cuerpo blando que se cura rápido y vuelve a crecer.',
    'What a {L} is like: sunlight feeds it; lost parts grow back; fire is dangerous.': 'Cómo es un {L}: la luz del sol lo alimenta; las partes perdidas vuelven a crecer; el fuego es peligroso.',
    'What a {L} is like: a spirit: no body needs, half damage, no blood or pain.': 'Cómo es un {L}: un espíritu: sin necesidades del cuerpo, la mitad de daño, sin sangre ni dolor.',
    'What a {L} is like: a chitin shell and insect blood.': 'Cómo es un {L}: un caparazón de quitina y sangre de insecto.',
    'What a {L} is like: scales and cold blood: slow in the cold.': 'Cómo es un {L}: escamas y sangre fría: lento con el frío.',
    'What a {L} is like: a chitin shell and blue blood.': 'Cómo es un {L}: un caparazón de quitina y sangre azul.',
    'What a {L} is like: ichor in its veins; ageless and never ill.': 'Cómo es un {L}: icor en las venas; sin edad y nunca enfermo.',
    'What a {L} is like: blood instead of food; the sun burns; ageless.': 'Cómo es un {L}: sangre en vez de comida; el sol quema; sin edad.',
    'What a {L} is like: a wolf at night; heals fast.': 'Cómo es un {L}: un lobo de noche; se cura rápido.',
    'What a {L} is like: living fire: fire cannot hurt it.': 'Cómo es un {L}: fuego vivo: el fuego no puede hacerle daño.',
    'What a {L} is like: fungal flesh that grows back; at home in the dark.': 'Cómo es un {L}: carne de hongo que vuelve a crecer; en casa en la oscuridad.',
    'What a {L} is like: a bound body: no needs of flesh.': 'Cómo es un {L}: un cuerpo atado: sin necesidades de la carne.',
    'What a {L} is like: its own.': 'Cómo es un {L}: a su manera.',
  },
  // the Spanish of one English text, or null; label = the name the defs were made with
  es(en, label) {
    const d = AutoTr.ES;
    if (label && en === label) return label;
    if (!AutoTr.pats) {
      // patterns with {L}: a regular expression each (longest first, so "{L} charging station" wins over "{L}")
      AutoTr.pats = Object.keys(d).filter(k => k.includes('{L}')).sort((a, b) => b.length - a.length)
        .map(k => ({ k, re: new RegExp('^' + k.split('{L}').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$') }));
    }
    if (d[en] !== undefined && !en.includes('{L}')) return d[en];
    for (const p of AutoTr.pats) {
      const m = p.re.exec(en);
      if (m && m.slice(1).every(x => !label || x === label)) return d[p.k].replace(/\{L\}/g, m[1]);
    }
    return null;
  },
  // after a template made these defs: their Spanish, merged into the files the Translate tab uses
  async afterCreate(defNames, label) {
    if (typeof Translate === 'undefined' || !S.project || !defNames.length) return 0;
    const keepLang = Translate.lang, keepRows = Translate.rows;
    try {
      Translate.lang = AutoTr.LANG;
      const [rows, done] = await Promise.all([Translate.collect(), Translate.existing()]);
      const mine = new Set(defNames);
      let n = 0;
      for (const r of rows) {
        r.tr = done.get(r.key) ?? '';
        if (r.tr || !mine.has(r.key.split('.')[0])) continue;
        const es = AutoTr.es(r.en, label);
        if (es != null) { r.tr = es; n++; }
      }
      if (n) { Translate.rows = rows; await AutoTr.write(rows); }
      return n;
    } finally { Translate.lang = keepLang; Translate.rows = keepRows; }
  },
  // the same files Translate.save writes (one per def type and source file), without redrawing its tab
  async write(rows, lang) {
    const groups = new Map();
    for (const r of rows) { if (!r.tr.trim()) continue; const g = `${r.type}\\${r.file}`; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); }
    const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const home = `${S.project}\\Languages\\${lang || AutoTr.LANG}`, dir = home + '\\DefInjected';
    for (const [g, rs] of groups) {
      const body = rs.map(r => `  <!-- EN: ${x(r.en).replace(/--/g, '- -')} -->\n  <${r.key}>${x((r.pre || '') + r.tr)}</${r.key}>`).join('\n\n');
      await api.write(`${g.startsWith('Keyed\\') ? home : dir}\\${g}`, `<?xml version="1.0" encoding="utf-8"?>\n<LanguageData>\n\n${body}\n\n</LanguageData>\n`);
      // before 2026-12-25 the Studio's own types went to a folder without their namespace, where the game never looks
      if (/^[^\\]+\.[^\\]+\\/.test(g)) { const old = `${dir}\\${g.replace(/^[^\\]*\.([^\\.]+)\\/, '$1\\')}`; try { if (await api.exists(old)) { const doc = new DOMParser().parseFromString(await api.read(old), 'text/xml'), mine = new Set(rs.map(r => r.key)); if ([...doc.documentElement.children].every(c => mine.has(c.tagName))) await api.deleteFile(old); } } catch (e) { } }
    }
  },
};
