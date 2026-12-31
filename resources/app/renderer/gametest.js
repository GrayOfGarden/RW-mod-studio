// 📷 TRY IT IN THE GAME (Z1): starts RimWorld in the test save folder with your mod and the Studio's test helper (a tiny mod
// of its own that is in the game's Mods folder only while the test runs), puts the thing in front of the camera, takes the
// pictures and brings them here with what the game really made (floors, rock, ore, plants, animals…).
//  - a biome: the colony starts on a tile of it (the hills and the landmark of the preview); a picture of the whole map
//    and one from close. "How much of the world has it" is counted too.
//  - anything that can be drawn (creatures, people kinds, xenotypes, genes, hair, clothes, weapons, buildings, items,
//    plants): on a clean floor, from the three sides.
// The game stays open afterwards to walk around, or closes by itself (your choice).
'use strict';

const GameTest = {
  results: {},                         // defName -> the last answer (this session)
  now: null,                           // the running one: { def, id, timer, busy }
  tx: (en, es) => Builder.tx([en, es]),
  dir: () => `${TestWS.saveDir}\\StudioTest`,

  // what the test helper calls this kind of thing, or null when there is nothing to photograph
  showOf(node, el) {
    const tag = (node?.kind || '').split('.').pop();
    if (['PawnKindDef', 'XenotypeDef', 'GeneDef', 'HairDef'].includes(tag)) return `${tag}:${node.defName}`;
    if (tag !== 'ThingDef') return null;
    const cat = el && WhenUI.val(el, 'category'), par = el?.getAttribute('ParentName') || '';
    if (/Projectile|Mote|Ethereal|Gas/.test(cat || '') || /Bullet|Projectile|Mote|Filth/.test(par) || (el && WhenUI.child(el, 'projectile'))) return null;
    return `ThingDef:${node.defName}`;
  },

  // what can be USED in the arena of the test helper (a gun shoots, a power is cast, a condition lives through a fight), or null
  tryOf(node, el) {
    const tag = (node?.kind || '').split('.').pop();
    if (tag === 'StudioKitchenDef') return `Kitchen:${node.defName}`; if (tag === 'StudioColonyDef') return `Wish:${node.defName}`; if (el && /ModExtension_Studio(SunShade|Wings)/.test(new XMLSerializer().serializeToString(el)) || tag === 'XenotypeDef' && XENOIN.now?.d === node.defName && XENOIN.now.list.length) return `Wish:${node.defName}`; if (tag === 'StudioRoutineDef') return `Routine:${node.defName}`; if (tag === 'StudioLessonDef') return `School:${node.defName}`; if (tag === 'StudioAmmoDef') return `Ammo:${node.defName}`;
    if (['HediffDef', 'TraitDef'].includes(tag) && el && /(HediffCompProperties|ModExtension)_Events/.test(new XMLSerializer().serializeToString(el)) && /<on>(Health|Hediff|Event|Incident|HolderHit)/.test(el.innerHTML)) return `Rules:${node.defName}`;
    if (tag === 'HediffDef' && el && /ModExtension_StudioMutation/.test(new XMLSerializer().serializeToString(el))) return `Change:${node.defName}`;
    if (tag === 'HediffDef' && el && /ModExtension_StudioColours/.test(el.innerHTML) && !/HediffCompProperties_StudioSpread/.test(el.innerHTML)) return `Colour:${node.defName}`;
    if (tag === 'HediffDef' && el && /HediffCompProperties_StudioSpread|<makesSickThought>true/.test(new XMLSerializer().serializeToString(el))) return `Sick:${node.defName}`;
    if (['HediffDef', 'GeneDef', 'TraitDef'].includes(tag) && el && /ModExtension_StudioColours/.test(new XMLSerializer().serializeToString(el))) return `Colour:${node.defName}`;
    if (tag === 'BiomeDef' && el && /ModExtension_StudioBiomeRules/.test(new XMLSerializer().serializeToString(el))) return `Odd:${node.defName}`;
    if (tag === 'LayoutDef' && el && /<legend>/.test(new XMLSerializer().serializeToString(el)) && (Overview.nodes || []).some(n => n.defName === node.defName + 'Site')) return `Ruin:${node.defName}`;
    if (['AbilityDef', 'GeneDef', 'HediffDef', 'StudioEvolveDef', 'StudioScarDef', 'StudioTouchDef', 'StudioNemesisDef', 'FactionDef', 'StudioSetDef', 'StoryDef'].includes(tag)) return `${tag}:${node.defName}`;
    if (tag !== 'ThingDef' || !el || node.isAbstract) return null;
    const x = new XMLSerializer().serializeToString(el); if (/<turretGunDef>|ModExtension_StudioVehicle|CompProperties_StudioMachine/.test(x) || /<thingClass>Building_WorkTable</.test(x) && !/ParentName="BenchBase"/.test(x)) return `Works:${node.defName}`; if (node.race && /AnimalThingBase|<thinkTreeMain>Animal</.test(x)) return `Beast:${node.defName}`;
    if (/ParentName="(SculptureBase|ArtBuildingBase)"/.test(x)) return `Art:${node.defName}`;
    if (/<outcomeDoers>/.test(x) && !/<race>/.test(x)) return `Taste:${node.defName}`;
    if (/CompProperties_StudioStorage/.test(x)) return `Store:${node.defName}`;
    if (/<linkType>(Basic|CornerFiller|Asymmetric|Transmitter)</.test(x) && !/<projectile>/.test(x)) return `Join:${node.defName}`;
    if (/CompProperties_StudioAging/.test(x)) return `Aging:${node.defName}`;
    if (/CompProperties_StudioSeed/.test(x)) return `Seed:${node.defName}`;
    if (/CompProperties_StudioNest/.test(x)) return `Nest:${node.defName}`;
    if (/CompProperties_StudioFilm/.test(x) && !/<projectile>/.test(x)) return `Film:${node.defName}`;
    if (/CompProperties_StudioColour/.test(x) && Overview.group(node) !== 'Weapons') return `Colour:${node.defName}`;
    return Overview.group(node) === 'Weapons' || /CompProperties_(Usable|Events|UseEvents|EquippableAbility)/.test(x) && !/<race>|<plant>/.test(x) ? `ThingDef:${node.defName}` : null;
  },
  // what happened, in words
  told(a) {
    const box = el('div', 'small gtfacts'); box.dataset.key = 'gt#told'; const tx = GameTest.tx, line = (k, v, cls) => { if (!v || (Array.isArray(v) && !v.length)) return; const d = el('div', cls || ''); d.append(el('b', '', k + ': '), Array.isArray(v) ? v.map(GameTest.say).join(' · ') : v); box.appendChild(d); };
    for (const r of a.trials || []) {
      if (r.how === 'shoot') line(tx('It shot', 'Disparó'), tx(`${r.shots} times in ${(r.ticks / 60).toFixed(0)} s, ${r.hits} hits, ${Math.round(r.damage)} damage in all`, `${r.shots} veces en ${(r.ticks / 60).toFixed(0)} s, ${r.hits} aciertos, ${Math.round(r.damage)} de daño en total`));
      if (r.how === 'faction') {   // a whole faction (makerfaction.js)
        const es = S.lang === 'es', T = (s) => !es ? s : s.replace(/(\d) of 6 without clothes; /, '$1 de 6 sin ropa; ').replace(/^arrive riding: (\d+) of (\d+)/, 'llegan montados: $1 de $2').replace(/^name: /, 'nombre: ').replace(/^leader: /, 'líder: ').replace(/^with you: /, 'contigo: ').replace(/^towns: /, 'pueblos: ').replace(/^attack of (\d+): /, 'ataque de $1: ').replace(/^ways: /, 'maneras: ').replace('no weapon', 'sin arma').replace(/\(armed (\d) of 6\)/, '(armados $1 de 6)').replace('; wears ', '; viste: ').replace('; can ', '; sabe: '), rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k + ':'), ...l.map(x => el('div', '', '· ' + T(x)))); box.appendChild(d); };
        rows(tx('In the world', 'En el mundo'), r.self); rows(tx('Its people', 'Su gente'), r.friend); rows(tx('What comes', 'Lo que viene'), r.ground); line(tx('How they can attack', 'Cómo pueden atacar'), r.log.map(T)); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'story') {   // a story played twice: saying yes, saying no
        const rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k), ...l.map(x => el('div', '', '· ' + x))); box.appendChild(d); };
        rows(tx('Saying yes to everything:', 'Diciendo que sí a todo:'), r.log); rows(tx('Saying no to everything:', 'Diciendo que no a todo:'), r.ground); rows(tx('How everybody ends:', 'Cómo acaba cada cual:'), r.self); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'marks') {   // marks on people, made by a good hand, nemesis (marksui.js)
        const d = el('div'); d.append(el('b', '', tx('What happened', 'Lo que pasó') + ':'), ...r.log.map(x => el('div', '', '· ' + x))); box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'rules') {   // each rule was given what starts it
        for (const x of r.log || []) { const m = /^([A-Za-z]+)( .*?)? = (.*)$/.exec(x), word = m && window.I18N_EN?.['se.on.' + m[1]] ? t('se.on.' + m[1]) + (m[2] || '') : null, K = { 'turned into': 'se convierte en', 'and when it is over': 'y cuando termina', 'if it is killed': 'si la matan', 'comes by itself': 'viene sola' }, k = x.split(' = ')[0], v = x.split(' = ').slice(1).join(' = '); if (!word && !(k in K)) continue;
          line(word || tx(k, K[k]), S.lang !== 'es' ? v : v.replace(/^yes/, 'sí').replace(/^NO\b/, 'NO').replace('not tried here', 'aquí no se prueba').replace('(too early)', '(demasiado pronto)').replace(/ at (\d+)%/, ' con $1 %').replace(', angry', ', furiosa').replace('the person is back, alive', 'la persona ha vuelto, viva').replace('the person dies', 'la persona muere').replace('the person is back', 'la persona ha vuelto').replace(', on the ground', ', en el suelo').replace('NOT back', 'NO ha vuelto').replace('on day', 'el día').replace(/(\d+) of (\d+) at (\d+)h, for ([\d.]+) hours/, '$1 de $2 a las $3 h, durante $4 horas'), /^(NO|TOO)/.test(v) ? 'bad' : ''); }
        line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'nest') {   // the life of a nest (nestui.js)
        const es = S.lang === 'es', W = { 'on this new map': 'en este mapa nuevo', 'creatures at first': 'criaturas al principio', 'and later': 'y después', gives: 'da', ground: 'suelo', 'looked after': 'cuidado', 'not looked after': 'sin cuidados', 'new nests': 'nidos nuevos', grows: 'crece', bond: 'vínculo', 'conditions to make creatures': 'condiciones para crear criaturas', 'conditions to spread': 'condiciones para extenderse', 'conditions to grow': 'condiciones para crecer', 'with a cave on the map': 'con una cueva en el mapa', 'a person with the bond is one of them': 'una persona con el vínculo es de los suyos', 'and without it': 'y sin él', 'when all of them die': 'cuando mueren todas', destroyed: 'destruido', 'a place in nature': 'un sitio en la naturaleza', 'appears later': 'aparece más tarde' }, say = (v) => !es ? v : v.replace(/^none$/, 'ninguna').replace(/cells changed/, 'casillas cambiadas').replace(/dirty/, 'sucias').replace(/^by nobody/, 'por nadie').replace(/^by /, 'por ').replace(/, in (\d+) s$/, ', en $1 s').replace(/^loses (\d+) health/, 'pierde $1 de salud').replace(/, at ([\d, ]+) cells/, ', a $1 casillas').replace(/, health (\d+) of (\d+)/, ', salud $1 de $2').replace(/keeps (\d+) of its (\d+) creatures/, 'conserva $1 de sus $2 criaturas').replace(/^(\d+) of (\d+) have it/, '$1 de $2 lo tienen').replace('yes, and looks after it', 'sí, y lo cuida').replace('yes, but does not look after it', 'sí, pero no lo cuida').replace(/^yes$/, 'sí').replace(/^true now$/, 'se cumplen ahora').replace(/^not now$/, 'ahora no').replace('still theirs', 'sigue siendo suya').replace(/^free$/, 'libre').replace('the nest is gone too', 'el nido también desaparece').replace('the nest stays', 'el nido sigue').replace(', hurt', ', dañado').replace('no room', 'sin sitio').replace('not broken', 'no se rompe').replace('broken', 'roto').replace(/(\d+) come out/, 'salen $1').replace(', in the open', ', al aire libre').replace('none on this map', 'ninguno en este mapa').replace('yes, with a letter', 'sí, con una carta').replace('no place', 'no hay sitio').replace(/^no$/, 'no');
        const d = el('div'); d.append(el('b', '', tx('Its life, in a hurry', 'Su vida, deprisa') + ':'), ...r.log.map(q => { const [k, v] = q.split(' = '); return el('div', '', '· ' + (es ? W[k] || k : k) + ': ' + say(v || '')); })); box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'colour') {   // its colours in each moment (colourui.js)
        const es = S.lang === 'es', W = { new: 'nuevo', damaged: 'dañado', 'without power': 'sin electricidad', 'with power': 'con electricidad', rotten: 'podrido', grown: 'maduro', 'held in combat': 'empuñado luchando', 'worn in combat': 'puesto luchando', 'a rule': 'con una regla', after: 'después', quiet: 'tranquilo', fighting: 'luchando', 'badly hurt': 'malherido', cured: 'curado', animal: 'animal' };
        const d = el('div'); d.append(el('b', '', tx('Its colour in each moment', 'Su color en cada momento') + ':')); for (const x of r.log) { const [k, v] = x.split(' = '), q = el('div'), c = /(\d+),(\d+),(\d+)/.exec(v || ''); if (c) { const s = el('span', 'sprsw'); s.style.background = `rgb(${c[1]},${c[2]},${c[3]})`; q.appendChild(s); } q.append(' ' + (es ? W[k] || k.replace('severity', 'gravedad') : k) + (/its own/.test(v) ? tx(': its own', ': el suyo') : '')); d.appendChild(q); }
        box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'film') {   // a moving picture (spritefilm.js)
        const es = S.lang === 'es', W = { pictures: 'imágenes', seen: 'vistas en 4 segundos', 'without power': 'sin electricidad', 'with power': 'con electricidad', 'in the hands': 'en las manos', fighting: 'luchando', walking: 'andando', dead: 'muerto', 'a rule: once': 'con una regla: una vez', 'a rule: still': 'con una regla: quieta', 'a rule: moving': 'con una regla: moviéndose', 'saved and loaded': 'al guardar y cargar', 'drawn each time': 'se dibuja cada vez' };
        const d = el('div'); d.append(el('b', '', tx('Its picture (which one is seen, moment by moment)', 'Su imagen (cuál se ve, momento a momento)') + ':')); for (const x of r.log) { const [k, v] = x.split(' = '); d.appendChild(el('div', '', '· ' + (es ? W[k] || k : k) + ': ' + (es ? String(v).replace('yes', 'sí') : v))); } box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'odd') {   // the odd rule of a biome (makerbiome.js)
        const rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k + ':'), ...l.map(x => el('div', '', '· ' + x))); box.appendChild(d); };
        rows(tx('Some hours there', 'Unas horas allí'), r.log); line(tx('Somebody under the sky', 'Alguien al aire libre'), r.self); line(tx('Somebody under a roof', 'Alguien bajo techo'), r.friend); line(tx('The wild animals', 'Los animales salvajes'), r.foes); line(tx('On the ground', 'En el suelo'), r.ground); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'ruin') {   // a painted place, visited twice (makerruin.js, layoutui.js)
        const es = S.lang === 'es', W = [['walls ', 'muros '], [' of ', ' de '], ['furniture ', 'muebles '], ['bodies ', 'cuerpos '], ['bones ', 'en los huesos '], ['pages ', 'páginas '], ['living there ', 'viven allí '], ['roof in the air ', 'techo en el aire '], ['things ', 'cosas '], ['plants inside ', 'plantas dentro '], ['letter: ', 'carta: ']], T = (s) => es ? W.reduce((q, [a, b]) => q.replace(a, b), s) : s, rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k + ':'), ...l.map(x => el('div', '', '· ' + T(x)))); box.appendChild(d); };
        rows(tx('What is there (two visits)', 'Lo que hay (dos visitas)'), r.log); rows(tx('Its pages', 'Sus páginas'), r.ground); rows(tx('After reading them all', 'Al leerlas todas'), r.self); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'taste' || r.how === 'sick') {   // drugs, dishes and illnesses (makerbody.js)
        const es = S.lang === 'es', W = [['before: ', 'antes: '], ['then: ', 'después: '], ['thinks: ', 'piensa: '], ['taken: ', 'al tomarlo: '], ['wearing off: ', 'al pasarse: '], ['after twelve: ', 'tras doce: '], ['nothing', 'nada'], ['dead', 'muere'], ['food ', 'comida '], ['awake ', 'consciencia '], ['moving ', 'moverse '], ['hands ', 'manos '], ['breathing ', 'respirar '], ['pain ', 'dolor '], ['dangerous', 'peligroso'], ['caught by ', 'se contagiaron '], [' nearby', ' cercanos'], ['changes ', 'cambia '], [' a day; dies at ', ' al día; mata en '], ['never', 'nunca'], ['cured by ', 'lo cura '], ['; now ', '; ahora '], ['healthy', 'con salud'], ['; can catch it again: ', '; puede cogerla otra vez: '], ['yes', 'sí'], ['leaves something in ', 'deja algo en '], [' of ', ' de ']], T = (s) => !es ? s : W.reduce((q, [a, b]) => q.split(a).join(b), s), rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k + ':'), ...l.map(x => el('div', '', '· ' + T(x)))); box.appendChild(d); };
        rows(r.how === 'sick' ? tx('Its stages', 'Sus etapas') : tx('What it does', 'Qué hace'), r.log); rows(tx('The person', 'La persona'), r.self); rows(tx('How it goes', 'Cómo va'), r.ground); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'set') {   // a set of clothes (makerset.js)
        const es = S.lang === 'es', T = (s) => !es ? s : s.replace(/^bare: /, 'sin nada: ').replace(/^dressed: /, 'con el conjunto: ').replace(/^worn: (\d+) of/, 'puestas: $1 de').replace(/^can: /, 'sabe: ').replace(/^(\d+) of (\d+): /, '$1 de $2: ').replace('one off: ', 'sin una: ').replace('on again: ', 'puesta otra vez: ').replace('bonus', 'premio').replace('nothing', 'nada'), rows = (k, l) => { if (!l.length) return; const d = el('div'); d.append(el('b', '', k + ':'), ...l.map(x => el('div', '', '· ' + T(x)))); box.appendChild(d); };
        rows(tx('Who wears it', 'Quien lo lleva'), r.self); rows(tx('Piece by piece', 'Pieza a pieza'), r.log); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'art') {   // a work of art (makerart.js)
        const es = S.lang === 'es', W = { beauty: 'belleza', 'material factor': 'multiplicador del material', 'made at': 'se hace en', title: 'título', plaque: 'placa', 'somebody looks at it': 'alguien la mira', 'they feel': 'siente', tiredness: 'descanso', 'its rules ran': 'veces que actuaron sus reglas' }, V = (v) => !es ? v : v.replace(/\bAwful\b/, 'horrible').replace(/\bPoor\b/, 'pobre').replace(/\bNormal\b/, 'normal').replace(/\bGood\b/, 'buena').replace(/\bExcellent\b/, 'excelente').replace(/\bMasterwork\b/, 'obra maestra').replace(/\bLegendary\b/, 'legendaria').replace(/^yes\b/, 'sí').replace(/, joy /, ', diversión ').replace(/^nothing new$/, 'nada nuevo').replace(/^NOWHERE$/, 'EN NINGÚN SITIO');
        const d = el('div'); d.append(el('b', '', tx('In the game', 'En el juego') + ':'), ...r.log.map(q => { const i = q.indexOf(' = '), k = q.slice(0, i); return el('div', '', '· ' + (es ? W[k] || k : k) + ': ' + V(q.slice(i + 3))); })); box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (['store', 'join', 'seed', 'aging', 'kitchen', 'ammo', 'school', 'routine', 'wish'].includes(r.how)) {   // a storage, a seed, a building where things age (makerstore.js, makerfarm.js)
        const es = S.lang === 'es', W = { 'when it is built': 'al construirla', 'it stops': 'para el sol', 'in the sun, speed': 'al sol, velocidad', 'seconds in the air': 'segundos en el aire', 'on a long way it flies': 'en un camino largo vuela', 'it gets there': 'llega', 'and comes down': 'y se posa', 'on foot it could not': 'a pie no podría', 'under a roof': 'bajo un techo', 'over the wall': 'por encima del muro', 'in a caravan': 'en caravana', 'with somebody who cannot': 'con alguien que no vuela', 'it sets off': 'sale volando', 'it lands there': 'se posa allí', 'they dress for war': 'se visten para la guerra', 'they wear': 'llevan', 'the armour is on': 'la armadura, puesta', 'back to daily life': 'de vuelta a la vida diaria', 'as before': 'como antes', 'enemies come': 'vienen enemigos', 'enemies gone': 'se van los enemigos', 'nobody slaughters': 'no se sacrifican', 'nobody hunts': 'no se cazan', 'the limit of the game': 'el límite del juego', 'joints right': 'uniones bien hechas', 'they get through': 'lo atraviesan', 'they walk over it': 'pasan por encima', 'it closes a room': 'cierra una habitación', 'holds the roof': 'sostiene el techo', 'cover': 'cubre', 'carries electricity': 'lleva electricidad', 'next to the ones of the game': 'junto a los del juego', 'it takes': 'admite', piles: 'montones', 'inside it says': 'su ficha dice', 'goes bad': 'se estropea', 'it works': 'funciona', 'without power': 'sin electricidad', 'they find it': 'la encuentran', 'they put it in': 'guardan una cosa', 'they feel': 'sienten', 'they take it out': 'la sacan', 'its rules ran': 'sus reglas ocurrieron', 'outside it looks': 'fuera se ve', 'taken down': 'al quitarla', 'it is of': 'es de', 'the work is': 'el trabajo es', 'without seeds': 'sin semillas', 'two strains in a pile': 'dos castas en un montón', 'with seeds': 'con semillas', sown: 'sembradas', 'seeds left': 'semillas que quedan', grows: 'crece', 'kept for seed': 'guardada para semilla', 'its seeds': 'sus semillas', 'sold by': 'la venden', 'a trader brings': 'un comerciante trae', bench: 'se saca en', ways: 'recetas', here: 'aquí', filled: 'llena', 'half a day': 'medio día', 'it says': 'su ficha dice', ready: 'lista', 'a job to take it': 'alguien la vacía', 'waiting for the best: a job': 'esperando a lo mejor: alguien la vacía', taken: 'se sacó', 'eaten, they feel': 'al comerlo sienten', 'bad weather': 'mal tiempo', dish: 'plato', 'guns that use': 'armas que usan', 'left alone': 'no tocadas', 'shots fired': 'disparos', 'then they reload': 'luego recarga', 'loaded with': 'cargada con', 'with nothing left': 'sin nada', 'fetches from the floor': 'coge del suelo', 'an enemy brings': 'un enemigo trae', 'traders who sell it': 'comerciantes que la venden', 'option off': 'opción apagada', 'only this mod': 'solo este mod', 'the same again': 'otra vez lo mismo', 'different things': 'cosas distintas', 'their favourite': 'su favorito', 'cannot stand': 'no lo soporta', 'cooked near the sauce': 'cocinado cerca de la salsa', 'cooked far from it': 'cocinado lejos', 'with the button off': 'con el botón apagado', 'sauce left': 'salsa que queda', 'who can': 'pueden', 'they start': 'empiezan', together: 'a la vez', 'the steps': 'los pasos', 'it ended': 'acabó', 'by itself': 'sola', 'right click': 'clic derecho', memory: 'recuerdo', moments: 'momentos', lessons: 'lecciones', places: 'sitios', 'the apprentice': 'el aprendiz', 'the apprentice ends': 'el aprendiz al acabar', 'a child knows': 'un niño sabe', 'right click on the master': 'clic derecho en el maestro' }; if (r.how === 'school') r.log = r.log.map(q => { const i = q.indexOf(' = '), n = (d) => Overview.nodes.find(x => x.defName === d)?.label || d, w = (s) => !es ? s : s.replace(/ it says$/, ', su ficha').replace(/ its buttons$/, ', sus botones').replace(/ in class$/, ', en clase').replace(/ at the end$/, ', al final').replace(/ after$/, ', después').replace(/ by itself at its hour$/, ', sola a su hora').replace(/ the teacher is called to fight$/, ', llaman al maestro a pelear').replace(/^a prisoner can learn /, 'un prisionero puede aprender '); return w(q.slice(0, i).replace(/\w+_\w+/g, n)) + ' = ' + q.slice(i + 3).replace(/\b\w+_Lesson_\w+/g, n); });
        const V = (s) => !es ? s : s.replace('it takes nothing', 'no admite nada').replace('what is put in it is forbidden', 'lo que se guarda queda prohibido').replace('it can fly', 'puede volar').replace(/^yes, in/, 'sí, en').replace('daily clothes', 'ropa de diario').replace(/^they dress for war$/, 'se visten para la guerra').replace(/ of (\d+) males, (\d+) of (\d+) females/, ' de $1 machos, $2 de $3 hembras').replace(/ males, (\d+) in all/, ' machos, $1 en total').replace(/; born (\d+) of/, '; nacen $1 de').replace(/\bof what it does on the floor at (\S+) C/, 'de lo que haría en el suelo a $1 °C').replace(/^(\d+) of (\d+) \((\d+) in a square\)/, '$1 de $2 ($3 por casilla)').replace(/^yes$/, 'sí').replace(/^NO$/, 'NO').replace('as always', 'como siempre').replace('its things stay', 'sus cosas se quedan').replace('nobody sows', 'nadie siembra').replace(/^they sow (\d+) squares with/, 'siembran $1 casillas con').replace(' times', ' veces').replace('lost after a day', 'se pierde tras un día').replace('it stops', 'se para').replace('somebody cuts it', 'alguien la corta').replace('of what it should', 'de lo que debe').replace(/should be/, 'debían ser').replace('left inside', 'dentro quedan').replace(' kinds of trader', ' clases de comerciante').replace(/^True$/, 'sí').replace(/^none$/, 'nada').replace(/^NOBODY COMES/, 'NO VIENE NADIE').replace(/^(\d+) learn, /, 'aprenden $1, ').replace('the best teaches', 'enseña el mejor').replace('nobody teaches', 'nadie enseña').replace('an hour is worth', 'una hora vale').replace(' xp; one of them', ' de experiencia; uno de ellos').replace('know it', 'la saben').replace('the class is over', 'la clase acabó').replace('the class ends', 'la clase acaba').replace('known already', 'ya la saben').replace('for prisoners', 'para prisioneros').replace('learns next to the master', 'aprende junto al maestro').replace('while the master does', 'mientras el maestro hace').replace('knows it, passion', 'la sabe, pasión').replace('free again', 'libre otra vez').replace(', it likes ', ', le gusta de ').replace(': good', ': bien').replace(': bad', ': mal');
        const d = el('div'); d.append(el('b', '', tx('In the game', 'En el juego') + ':'), ...r.log.filter(q => q.includes(' = ')).map(q => { const i = q.indexOf(' = '), m = /^(way \d+ )?(.*)$/.exec(q.slice(0, i)); return el('div', '', '· ' + (m[1] ? (es ? m[1].replace('way', 'receta') : m[1]).replace(/\d+/, (n) => +n + 1) + ': ' : '') + (es ? W[m[2]] || m[2] : m[2]) + ': ' + V(q.slice(i + 3))); })); box.appendChild(d); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'works') {   // a turret, a vehicle or a machine (makerturret.js, makervehicle.js, makermachine.js)
        const es = S.lang === 'es', T = (s) => !es ? s : s.replace(/^range /, 'alcance ').replace(', hp ', ', aguanta ').replace(', ammo ', ', munición ').replace(/^speed /, 'velocidad ').replace(', carries ', ', carga ').replace(', fuel none', ', sin combustible').replace(', fuel ', ', combustible ').replace(/^drove (\S+) cells in (\S+) ticks, used /, 'recorrió $1 casillas en $2 ticks y gastó ').replace(/^power /, 'electricidad ').replace(/^fuel /, 'combustible ').replace(/^light /, 'luz ').replace(' for plants ', ', para plantas ').replace(/^temperature /, 'temperatura ').replace(/^works: /, 'trabajándola: ').replace(/^alone: /, 'sola: ').replace(/nothing$/, 'nada');
        line(tx('It was used', 'Se usó'), r.self.map(T)); if (r.hits) line(tx('It shot', 'Disparó'), tx(`${r.hits} of 3 hit, ${Math.round(r.damage)} damage in all`, `${r.hits} de 3 alcanzados, ${Math.round(r.damage)} de daño en total`)); line(tx('It gave', 'Dio'), r.ground.filter(g => /^(works|alone): /.test(g)).map(T)); continue;
      }
      if (r.how === 'beast') {   // a whole animal (makercreature.js)
        const es = S.lang === 'es', T = (s) => (!es ? s : s.replace(/^gives /, 'da ').replace(/^carries (\d+) kg/, 'carga $1 kg').replace(/^after its death: /, 'tras su muerte: ').replace(/^butchered: /, 'al descuartizarla: ').replace(/^no body is left/, 'no queda cuerpo').replace(/^the body wears away ([\d.]+) a day outdoors, ([\d.]+) in a closed room; after 5 days it is (.*)$/, (m, a, b, c) => `el cuerpo pierde ${a} al día al aire libre, ${b} en una habitación cerrada; a los 5 días está ${{ fresh: 'fresco', rotten: 'podrido', 'dry bones': 'en los huesos', gone: 'desaparecido' }[c] || c}`).replace(/^speed ([\d.]+), health ([\d.]+), hits ([\d.]+)\/s, wild ([\d.]+), eats /, 'velocidad $1, salud $2, golpea $3/s, salvajismo $4, come ').replace(/^does /, 'hace: ').replace(/^first wound from ([\d.]+) tiles away/, 'primera herida desde $1 casillas'));
        line(tx('In the game', 'En el juego'), r.self.filter(x => /^speed /.test(x)).map(T)); line(tx('A fight', 'Una pelea'), GameTest.say(r.note) + tx(` (${Math.round(r.damage)} damage in ${(r.shots / 60).toFixed(0)} s)`, ` (${Math.round(r.damage)} de daño en ${(r.shots / 60).toFixed(0)} s)`)); line(tx('What it did', 'Lo que hizo'), r.log.map(T)); line(tx('The person', 'La persona'), r.foes); line(tx('What it leaves', 'Lo que deja'), r.ground.map(T)); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      if (r.how === 'breed' || r.how === 'career' || r.how === 'change') {   // things that change with time (lifeui.js)
        const es = S.lang === 'es', T = (s) => (!es ? s : s.replace(/^generation (\d+): (\d+) born, (\d+) different/, 'generación $1: nacen $2, $3 diferentes').replace(/\(new\)/g, '(nuevo)').replace(/^after (\d+): /, 'tras $1: ').replace(/^its last line: /, 'su última línea: '));
        const l = r.how === 'breed' ? tx('Generations', 'Generaciones') : r.how === 'career' ? tx('Its names, kill by kill', 'Sus nombres, muerte a muerte') : tx('With the change', 'Con el cambio');
        line(tx('Tried', 'Se probó'), GameTest.say(r.note)); if (r.self.length) { const d = el('div'); d.append(el('b', '', l + ':'), ...r.self.map(x => el('div', '', '· ' + T(x)))); box.appendChild(d); }
        line(r.how === 'career' ? tx('Its story', 'Su historia') : tx('What it shows', 'Lo que muestra'), r.ground.filter(x => x.trim()).map(T)); line(tx('Errors', 'Errores'), r.errors, 'bad'); continue;
      }
      line(tx('Used', 'Se usó'), GameTest.say(r.note)); line(tx('Its owner', 'Su dueño'), r.self); line(tx('The enemies', 'Los enemigos'), r.foes); line(tx('A friend', 'Un amigo'), r.friend); line(tx('Around', 'Alrededor'), r.ground); line(tx('Rules that ran', 'Reglas que se cumplieron'), r.log); line(tx('Errors', 'Errores'), r.errors, 'bad');
      if (r.how !== 'shoot' && ![r.self, r.foes, r.friend, r.ground].some(x => x.length)) line(tx('Result', 'Resultado'), tx('nothing changed: this moment may not happen in the arena', 'no cambió nada: quizá este momento no ocurre en la arena'));
    }
    return box;
  },
  SAY: { 'it beat a person with bare hands': 'ganó a una persona sin armas', 'a person with bare hands beat it': 'una persona sin armas le ganó', 'nobody won': 'no ganó nadie', 'on itself': 'en sí mismo', 'on a friend': 'en un amigo', 'on an enemy': 'en un enemigo', 'on a place': 'en un lugar', 'it accepts no target here': 'aquí no acepta ningún objetivo', 'the first enemy is out of the fight': 'el primer enemigo quedó fuera de combate', 'it was not used': 'no se usó', "125 kills in its owner's hands": '125 muertes en manos de su dueño', 'a family tree and its button': 'un árbol de familia y su botón', 'it was never cast': 'nunca se lanzó',
    later: 'después', near: 'enemigo cerca', strike: 'al golpear', hurt: 'al ser herido', kill: 'al matar', last: 'a punto de morir', wounds: 'heridas', stunned: 'aturdido', mind: 'mente', state: 'estado', at: 'lugar', age: 'edad', side: 'bando', things: 'cosas que lleva', has: 'tiene', need: 'necesidad', thought: 'pensamiento', psyfocus: 'psicoenfoque',
    up: 'de pie', down: 'caído', dead: 'muerto', yes: 'sí', no: 'no', calm: 'en calma', PanicFlee: 'huye', Berserk: 'furioso' },
  // "strike: #1 state: up > down" -> its words in the language of the Studio
  say(s) {
    if (S.lang !== 'es' || !s) return s || ''; const w = (x) => GameTest.SAY[x] || x; if (GameTest.SAY[s]) return GameTest.SAY[s];
    const m = /^(?:(later|near|strike|hurt|kill|last): )?(#\d+ )?(.*)$/s.exec(s), v = /^(\w+)( [\w.]+)?: (\S+) > (\S+)$/.exec(m[3]);
    return (m[1] ? w(m[1]) + ': ' : '') + (m[2] || '') + (v ? `${w(v[1])}${v[2] || ''}: ${w(v[3])} > ${w(v[4])}` : m[3].replace(/^learns /, 'aprende ').replace(/^gets /, 'recibe '));
  },

  async ready() { if (!TestWS.wired) TestWS.wire(); if (!TestWS.saveDir) TestWS.saveDir = S.settings.testSaveDir || await api.testSaveDir(); },

  // req: { biome?, hills?, mutators?, show?, weather?, hour? }; def = the card that asked
  async run(def, req) {
    if (GameTest.now || TestWS.run) { $('stLibrary').textContent = t('test.alreadyOpen'); return null; }
    await GameTest.ready();
    const id = def.replace(/[^\w-]/g, '_') + '_' + Date.now().toString(36);
    const quit = S.settings.testQuit !== false;
    const lines = { id, ...req, quit: quit ? '1' : '' };
    const text = Object.entries(lines).filter(([, v]) => v !== '' && v != null).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
    const me = GameTest.now = { def, id, req, state: 'starting' };
    GameTest.results[def] = null; GameTest.show();
    const r = await TestWS.start({ request: text });
    if (!r || r.error || !r.game) {
      GameTest.now = null;
      GameTest.results[def] = { failed: $('tRunOut').textContent || t('test.alreadyOpen') };
      GameTest.show(); return null;
    }
    me.state = 'running'; GameTest.show();
    me.timer = setInterval(() => GameTest.look(), 1000);
    return new Promise(done => { me.done = done; });
  },
  async look() {
    const me = GameTest.now; if (!me || me.reading) return;
    const f = `${GameTest.dir()}\\${me.id}.json`;
    if (!await api.exists(f)) return;
    me.reading = true;
    let a = null; try { a = JSON.parse(await api.read(f)); } catch (e) { me.reading = false; return; }   // still being written
    a.images = []; for (const p of a.pictures || []) { try { a.images.push({ file: p, kind: /_(map|near|show)\.png$/.exec(p)?.[1] || (/_trial_/.test(p) ? 'trial' : ''), src: 'data:image/png;base64,' + await api.readBase64(p) }); } catch (e) { } }
    a.req = me.req;
    GameTest.finish(a);
  },
  finish(a) {
    const me = GameTest.now; if (!me) return;
    clearInterval(me.timer); GameTest.now = null;
    GameTest.results[me.def] = a; GameTest.show();
    me.done && me.done(a);
  },
  // the game closed: either the answer is there, or something went wrong
  async onExit() {
    const me = GameTest.now; if (!me) { GameTest.show(); return; }
    // (the game writes its answer and closes at once: it may be being read right now)
    for (let i = 0; i < 600 && me.reading && GameTest.now === me; i++) await new Promise(r => setTimeout(r, 100));
    await GameTest.look();
    if (GameTest.now === me) GameTest.finish({ failed: GameTest.tx('The game closed before the picture was taken. The log in "Test" says why.', 'El juego se cerró antes de hacer la foto. El registro en "Probar" dice por qué.') });
  },

  // redraws the box of the open card, when there is one
  show() { const b = document.querySelector('#ovSide .gtest'); if (b) GameTest.fill(b, b.dataset.def); },

  // the button + what came out. ask() gives the request when clicked
  box(card, def, ask, label, use) {
    const row = el('div', 'whrow');
    const go = el('button', 'primary', '📷 ' + (label || GameTest.tx('Try it in the game', 'Probar en el juego'))); go.dataset.key = 'gt#go';
    go.disabled = !!(GameTest.now || TestWS.run);
    go.onclick = () => GameTest.run(def, ask());
    const l = el('label', 'small'); const c = el('input'); c.type = 'checkbox'; c.dataset.key = 'gt#stay'; c.checked = S.settings.testQuit === false;
    c.onchange = async () => { S.settings = await api.setSettings({ testQuit: !c.checked }); };
    l.append(c, ' ' + GameTest.tx('leave the game open afterwards', 'dejar el juego abierto después'));
    row.append(go);
    if (use) { const u = el('button', '', '⚔ ' + GameTest.tx('Use it in the game', 'Usarlo en el juego')); u.dataset.key = 'gt#use'; u.title = GameTest.tx('a small arena with enemies and a friend: what it really does', 'una arena pequeña con enemigos y un amigo: lo que hace de verdad'); u.disabled = go.disabled; u.onclick = () => GameTest.run(def, { trial: use }); row.append(u); if (!ask) go.style.display = 'none'; }
    row.append(l);
    const out = el('div', 'gtest'); out.dataset.def = def;
    card.append(row, out);
    GameTest.fill(out, def);
    return out;
  },
  fill(out, def) {
    out.innerHTML = '';
    const go = document.querySelector('#ovSide [data-key="gt#go"]'); if (go) go.disabled = !!(GameTest.now || TestWS.run);
    if (GameTest.now?.def === def) { out.appendChild(el('div', 'small', GameTest.now.state === 'starting' ? GameTest.tx('Copying the mod and starting RimWorld…', 'Copiando el mod y arrancando RimWorld…') : GameTest.tx('RimWorld is loading. The pictures come here by themselves (a minute or two).', 'RimWorld está cargando. Las fotos llegan aquí solas (uno o dos minutos).'))); return; }
    const a = GameTest.results[def]; if (!a) return;
    if (a.failed) { out.appendChild(el('div', 'small bad', a.failed)); return; }
    const pics = el('div', 'gtpics');
    for (const im of a.images || []) {
      const i = el('img', 'gt' + im.kind); i.src = im.src; i.dataset.key = 'gt#pic#' + im.kind; i.title = GameTest.tx('click: open the folder', 'clic: abrir la carpeta'); i.onclick = () => api.showItem(im.file);
      const f = el('figure'); f.append(i, el('figcaption', 'small dim', { map: GameTest.tx('the whole map', 'el mapa entero'), near: GameTest.tx('from close', 'de cerca'), trial: GameTest.tx('being used', 'en uso'), show: GameTest.tx('in the game', 'en el juego') }[im.kind] || '')); pics.appendChild(f);
    }
    out.appendChild(pics);
    if (a.error) out.appendChild(el('div', 'small bad', a.error));
    if (a.req?.biome) out.appendChild(GameTest.facts(a));
    if (a.trials?.length) out.appendChild(GameTest.told(a));
  },
  // what the game really made, in words
  facts(a) {
    const box = el('div', 'small gtfacts'); box.dataset.key = 'gt#facts'; const total = a.size * a.size, pc = (n) => (n * 100 / total).toFixed(n * 100 / total < 1 ? 1 : 0) + '%';
    const line = (en, es, v) => { if (!v) return; const d = el('div'); d.append(el('b', '', GameTest.tx(en, es) + ': '), v); box.appendChild(d); };
    const list = (o, f, n = 8) => Object.entries(o || {}).slice(0, n).map(([k, v]) => k + ' ' + f(v)).join(', ');
    line('In the world', 'En el mundo', a.how === 'natural' ? GameTest.tx(`${a.share}% of the land of this world has it`, `el ${a.share}% de la tierra de este mundo lo tiene`) : GameTest.tx('this world has none: a tile was turned into it for the test. Look at "Where it appears".', 'este mundo no tiene ninguno: se convirtió una casilla para la prueba. Mira "Dónde aparece".'));
    line('Floors', 'Suelos', list(a.floors, pc)); line('Rock', 'Roca', pc(a.rock)); line('Caves (roofed and open)', 'Cuevas (con techo y abiertas)', pc(a.roofedOpen));
    line('Ore (blocks)', 'Mineral (bloques)', list(a.ores, String, 12)); line('Plants', 'Plantas', list(a.plants, (n) => '×' + n)); line('Animals', 'Animales', list(a.animals, (n) => '×' + n, 12));
    line('Buildings', 'Construcciones', list(a.buildings, (n) => '×' + n)); line('Weathers', 'Climas', (a.weathers || []).join(', ')); line('Features', 'Rasgos', (a.features || []).join(', '));
    return box;
  },
};
