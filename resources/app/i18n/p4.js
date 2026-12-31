// Texts of P4: "Test this patch" and the Addon Maker (English and Spanish).
Object.assign(window.I18N_EN, {
  'pt.test': '▶ Test this patch', 'pt.testTip': 'Runs the patch on the game\'s XML (game, DLCs, your active mods and your mod) and shows what it hits.',
  'pt.title': 'Test this patch', 'pt.full': 'apply the other mods\' patches first, like the game (about a minute the first time)', 'pt.run': 'Run again',
  'pt.working': 'Building the game\'s XML and running the patch…', 'pt.workingFull': 'Building the game\'s XML with every other mod\'s patches (about a minute the first time)…',
  'pt.notPatch': 'This file is not a patch (its top element must be <Patch>).', 'pt.summary': '{defs} defs in the game\'s XML · {ms} ms',
  'pt.hit': '{n} hit', 'pt.hits': '{n} hits', 'pt.zeroHelp': '0 hits: nothing matched this xpath, so the patch does nothing (the game reports "Patch operation failed"). Check the def type, the defName and every step of the path.',
  'pt.noDefs': 'No def was touched.', 'pt.before': 'Before', 'pt.after': 'After', 'pt.childOf': 'used in {n} nodes',
  'br.button': '📥 From another project',
  'sm.button': '🔗 One for several mods', 'rp.button': '🖼 Replace a picture of the game',
  'ad.button': '＋ Addon for a mod', 'ad.title': 'Make an addon for which mod?', 'ad.search': 'search mods…', 'ad.onlyActive': 'only mods active in your game',
  'ad.inactive': 'not active in your game', 'ad.already': 'already added', 'ad.none': 'No mod found.',
  'ad.added': '"{mod}" added: your mod now needs it and loads after it. Its things are in the Overview, and you can use them in yours.',
  'ad.addedInactive': '"{mod}" added, but it is not active in your game: turn it on in RimWorld to test your addon.',
  'ad.hasLicense': 'has a licence file', 'ad.colNote': 'Click one of its things to change it (patch), give it a new picture or make something for it.',
  'ad.colInactive': 'Not active in your game: its things are listed from its files.', 'ad.searchDefs': 'search its things…', 'ad.allTypes': 'all ({n})', 'ad.more': '…and {n} more (search to narrow)',
  'ad.openXml': 'Open their XML', 'ad.testPatch': '▶ Test the addon\'s patch', 'ad.noPatchYet': 'No patch yet: change a value first.',
  'ad.licenseNote': 'Patches and new pictures of your own are fine to share. Copying their pictures or code into your mod needs the author\'s permission.',
  'ad.makeFor': 'Make something for it', 'ad.makeRecipe': '＋ A recipe made at this workbench', 'ad.makeFromMaterial': '＋ An item made of this material', 'ad.makeApparel': '＋ Apparel for this race',
  'ad.makePerson': '＋ A person for this faction', 'ad.makeGene': '＋ A gene', 'ad.picture': 'New picture',
  'ad.pictureHelp': 'Your picture goes into your mod at the same path ({path}); your mod loads after theirs, so yours is used.',
  'ad.pictureSet': 'Picture saved: {path}.', 'ad.values': 'Change its values', 'ad.valuesHelp': 'Every change is written as a patch in {file} (with a FindMod guard: nothing happens when that mod is missing). The form shows the def with your patch applied.',
  'ad.patched': '{n} patch operation(s) written in {file}.', 'ad.cannotPatch': 'This kind of change ({op}) cannot be written as a patch here; open their XML to see it.',
});
Object.assign(window.I18N_ES, {
  'pt.test': '▶ Probar este parche', 'pt.testTip': 'Aplica el parche al XML del juego (juego, DLCs, tus mods activos y tu mod) y muestra a qué afecta.',
  'pt.title': 'Probar este parche', 'pt.full': 'aplicar antes los parches de los demás mods, como el juego (un minuto la primera vez)', 'pt.run': 'Probar otra vez',
  'pt.working': 'Montando el XML del juego y aplicando el parche…', 'pt.workingFull': 'Montando el XML del juego con los parches de todos los demás mods (un minuto la primera vez)…',
  'pt.notPatch': 'Este archivo no es un parche (su elemento principal debe ser <Patch>).', 'pt.summary': '{defs} defs en el XML del juego · {ms} ms',
  'pt.hit': '{n} acierto', 'pt.hits': '{n} aciertos', 'pt.zeroHelp': '0 aciertos: nada coincide con este xpath, así que el parche no hace nada (el juego avisa "Patch operation failed"). Revisa el tipo de def, el defName y cada paso de la ruta.',
  'pt.noDefs': 'No se tocó ningún def.', 'pt.before': 'Antes', 'pt.after': 'Después', 'pt.childOf': 'aparece en {n} nodos',
  'br.button': '📥 De otro proyecto',
  'sm.button': '🔗 Uno para varios mods', 'rp.button': '🖼 Sustituir una imagen del juego',
  'ad.button': '＋ Addon para un mod', 'ad.title': '¿Para qué mod quieres hacer un addon?', 'ad.search': 'buscar mods…', 'ad.onlyActive': 'solo mods activos en tu juego',
  'ad.inactive': 'no activo en tu juego', 'ad.already': 'ya añadido', 'ad.none': 'No se encontró ningún mod.',
  'ad.added': '"{mod}" añadido: tu mod lo necesita y carga después. Sus cosas están en la Vista general y puedes usarlas en las tuyas.',
  'ad.addedInactive': '"{mod}" añadido, pero no está activo en tu juego: actívalo en RimWorld para probar tu addon.',
  'ad.hasLicense': 'tiene archivo de licencia', 'ad.colNote': 'Haz clic en una de sus cosas para cambiarla (parche), darle un dibujo nuevo o hacer algo para ella.',
  'ad.colInactive': 'No está activo en tu juego: sus cosas se leen de sus archivos.', 'ad.searchDefs': 'buscar sus cosas…', 'ad.allTypes': 'todas ({n})', 'ad.more': '…y {n} más (busca para filtrar)',
  'ad.openXml': 'Abrir su XML', 'ad.testPatch': '▶ Probar el parche del addon', 'ad.noPatchYet': 'Todavía no hay parche: cambia antes un valor.',
  'ad.licenseNote': 'Los parches y los dibujos tuyos se pueden compartir. Copiar sus dibujos o su código en tu mod necesita permiso del autor.',
  'ad.makeFor': 'Hacer algo para él', 'ad.makeRecipe': '＋ Una receta en este banco de trabajo', 'ad.makeFromMaterial': '＋ Un objeto hecho de este material', 'ad.makeApparel': '＋ Ropa para esta raza',
  'ad.makePerson': '＋ Una persona para esta facción', 'ad.makeGene': '＋ Un gen', 'ad.picture': 'Dibujo nuevo',
  'ad.pictureHelp': 'Tu dibujo va en tu mod con la misma ruta ({path}); tu mod carga después del suyo, así que se usa el tuyo.',
  'ad.pictureSet': 'Dibujo guardado: {path}.', 'ad.values': 'Cambiar sus valores', 'ad.valuesHelp': 'Cada cambio se escribe como parche en {file} (con FindMod: no pasa nada si falta ese mod). El formulario muestra el def con tu parche aplicado.',
  'ad.patched': '{n} operación(es) de parche escritas en {file}.', 'ad.cannotPatch': 'Este tipo de cambio ({op}) no se puede escribir como parche aquí; abre su XML para verlo.',
});
// needed or optional (a compatible mod that only adds to the other one when it is there)
Object.assign(window.I18N_EN, {
  'ad.howTitle': 'How does your mod use "{mod}"?', 'ad.howText': 'Needed: your mod is an addon and cannot work without it (players must have it). Optional: your mod works alone and adds things for it only when it is there (its things get MayRequire, patches have a FindMod guard).',
  'ad.needed': 'Needed (an addon)', 'ad.optional': 'Optional (compatible, expands it when present)', 'ad.neededShort': 'needed (addon)', 'ad.optionalShort': 'optional (compatible)',
  'ad.addedOptional': '"{mod}" added as optional: your mod loads after it when it is there and still works without it. Things you make with its stuff only appear when it is active.',
});
Object.assign(window.I18N_ES, {
  'ad.howTitle': '¿Cómo usa tu mod "{mod}"?', 'ad.howText': 'Necesario: tu mod es un addon y no funciona sin él (los jugadores deben tenerlo). Opcional: tu mod funciona solo y añade cosas para él solo cuando está (sus cosas llevan MayRequire, los parches tienen FindMod).',
  'ad.needed': 'Necesario (un addon)', 'ad.optional': 'Opcional (compatible, lo amplía si está)', 'ad.neededShort': 'necesario (addon)', 'ad.optionalShort': 'opcional (compatible)',
  'ad.addedOptional': '"{mod}" añadido como opcional: tu mod carga después de él cuando está y funciona sin él. Lo que hagas con sus cosas solo aparece cuando está activo.',
});
// Home: "Edit a mod" (a branch of an installed mod)
Object.assign(window.I18N_EN, {
  'home.behind': 'Update an old mod', 'home.behindText': 'Which of your installed mods were made for an older game, and what each one needs to work in this one.',
  'home.branch': 'Edit a mod (a fork)', 'home.branchText': 'Start from a copy of any installed mod and change it: your own name and packageId, credit to the original.',
  'home.branchPick': 'Which mod do you want to edit? (you get a copy)', 'home.branchWord': 'branch', 'home.branchCredit': 'Based on "{mod}" by {author}.',
  'home.branchDone': '"{name}" made from a copy ({files} files). It cannot be on together with the original (incompatibleWith), and it has no Workshop id yet.',
  'home.branchLicense': 'The original has a licence file: read it before you share your branch.', 'home.branchNoLicense': 'The original has no licence file: ask its author before you share your branch (for yourself it is fine).',
});
Object.assign(window.I18N_ES, {
  'home.behind': 'Actualizar un mod viejo', 'home.behindText': 'Cuáles de tus mods instalados se hicieron para un juego anterior, y qué necesita cada uno para funcionar en este.',
  'home.branch': 'Editar un mod (una copia tuya)', 'home.branchText': 'Empieza desde una copia de cualquier mod instalado y cámbialo: tu propio nombre y packageId, con crédito al original.',
  'home.branchPick': '¿Qué mod quieres editar? (tendrás una copia)', 'home.branchWord': 'rama', 'home.branchCredit': 'Basado en "{mod}" de {author}.',
  'home.branchDone': '"{name}" hecho desde una copia ({files} archivos). No puede estar activo a la vez que el original (incompatibleWith) y todavía no tiene id del Workshop.',
  'home.branchLicense': 'El original tiene archivo de licencia: léelo antes de compartir tu rama.', 'home.branchNoLicense': 'El original no tiene archivo de licencia: pregunta a su autor antes de compartir tu rama (para ti está bien).',
});
// creatures that fight at range
Object.assign(window.I18N_EN, {
  'cr.noKind': 'This creature has no kind yet (the PawnKindDef that makes it appear): add one first ("Kind that makes it appear").',
  'cr.abilitiesOf': 'Abilities of {kind} (like moves)', 'cr.noAbilities': 'No abilities yet.', 'cr.addAbility': '＋ Ability',
  'cr.newAbility': 'A new ranged ability', 'cr.existing': 'Any ability of the game or mods', 'cr.pickAbility': 'Pick one (or make a psycast)…',
  'cr.weapons': 'Uses weapons, like mechanoids (gets one when it appears)', 'cr.tags': 'weapon tags', 'cr.tagsHelp': 'Which weapons it can get (weaponTags, like MechanoidGunMedium or Gun), separated by commas.',
  'cr.bodyShot': 'An attack built into its body (shoots without a weapon, like the centurion)',
  'cr.help': 'Animals do not use these on their own, so the Studio also writes a small AI file for each kind (Defs/CreatureAI_<kind>.xml, used by the game\'s animal mind) and a patch so angry animals use them too (Patches/CreatureAI_<kind>.xml).',
});
Object.assign(window.I18N_ES, {
  'cr.noKind': 'Esta criatura aún no tiene tipo (el PawnKindDef que la hace aparecer): añádelo primero ("Tipo que la hace aparecer").',
  'cr.abilitiesOf': 'Habilidades de {kind} (como movimientos)', 'cr.noAbilities': 'Todavía no tiene habilidades.', 'cr.addAbility': '＋ Habilidad',
  'cr.newAbility': 'Una habilidad a distancia nueva', 'cr.existing': 'Cualquier habilidad del juego o de mods', 'cr.pickAbility': 'Elegir una (o crear un psicast)…',
  'cr.weapons': 'Usa armas, como los mecanoides (recibe una al aparecer)', 'cr.tags': 'etiquetas de armas', 'cr.tagsHelp': 'Qué armas puede recibir (weaponTags, como MechanoidGunMedium o Gun), separadas por comas.',
  'cr.bodyShot': 'Un ataque del propio cuerpo (dispara sin arma, como el centurión)',
  'cr.help': 'Los animales no usan esto solos, así que el Studio también escribe un pequeño archivo de IA por cada tipo (Defs/CreatureAI_<tipo>.xml, que usa la mente animal del juego) y un parche para que los animales furiosos también lo usen (Patches/CreatureAI_<tipo>.xml).',
});
// crafting and tools
Object.assign(window.I18N_EN, {
  'se.on.Made': 'it is made (crafted / built)', 'se.on.HolderDied': 'its wearer / holder dies', 'se.other.maker': 'who made it',
  'se.quality': 'quality', 'se.qTo': 'to', 'se.q.Awful': 'awful', 'se.q.Poor': 'poor', 'se.q.Normal': 'normal', 'se.q.Good': 'good', 'se.q.Excellent': 'excellent', 'se.q.Masterwork': 'masterwork', 'se.q.Legendary': 'legendary',
  'se.f.keepStack': 'keep the stack size',
  'tl.shieldNote': 'Bullets and explosions hit this energy first while the pawn holds it (energy 1.1 = the shield belt). The pawn can still shoot.',
  'tl.carriedNote': 'While a pawn carries it in the inventory (or holds it), the pawn has this hediff: put the bonuses (mining speed, yield, anything) in its stage.',
  'tl.useHarvestTemplate': 'Make it with "＋ Add" → Knowledge → "Harvest a part from a corpse": it comes with its ingredient filter.',
  'tl.part': 'body part', 'tl.product': 'gives', 'tl.count': 'how many', 'tl.fresh': 'fresh corpses only',
  'tl.noFilter': 'Its ingredient filter (<recipe>Filter) is missing: make the recipe again from the template.',
  'tl.harvestHelp': 'Only corpses that still have this part can be used; after the recipe the corpse loses it (and what is attached to it) and keeps the rest for other recipes.',
});
Object.assign(window.I18N_ES, {
  'se.on.Made': 'se fabrica (o se construye)', 'se.on.HolderDied': 'muere quien lo lleva', 'se.other.maker': 'quien lo hizo',
  'se.quality': 'calidad', 'se.qTo': 'a', 'se.q.Awful': 'horrible', 'se.q.Poor': 'mala', 'se.q.Normal': 'normal', 'se.q.Good': 'buena', 'se.q.Excellent': 'excelente', 'se.q.Masterwork': 'obra maestra', 'se.q.Legendary': 'legendaria',
  'se.f.keepStack': 'mantener la cantidad',
  'tl.shieldNote': 'Las balas y explosiones golpean primero esta energía mientras el personaje la empuña (energía 1.1 = el cinturón escudo). Puede seguir disparando.',
  'tl.carriedNote': 'Mientras un personaje la lleva en el inventario (o la empuña), tiene este hediff: pon los bonus (velocidad de minería, rendimiento, lo que sea) en su etapa.',
  'tl.useHarvestTemplate': 'Créala con "＋ Añadir" → Conocimiento → "Sacar una parte de un cadáver": viene con su filtro de ingredientes.',
  'tl.part': 'parte del cuerpo', 'tl.product': 'da', 'tl.count': 'cuántos', 'tl.fresh': 'solo cadáveres frescos',
  'tl.noFilter': 'Falta su filtro de ingredientes (<receta>Filter): vuelve a crear la receta desde la plantilla.',
  'tl.harvestHelp': 'Solo valen los cadáveres que aún tienen esta parte; tras la receta el cadáver la pierde (y lo que va unido a ella) y conserva el resto para otras recetas.',
});
// psycasts and abilities
Object.assign(window.I18N_EN, {
  'se.wait': 'wait first', 'se.seconds': 'seconds (a chain of steps)',
  'se.f.hours': 'hours it stays', 'se.f.forCaster': 'fights for the caster', 'se.f.what': 'what moves', 'se.f.distance': 'how far', 'se.f.cells': 'cells (minus = pull)',
  'se.f.projectile': 'projectile', 'se.f.shots': 'shots', 'se.f.inspiration': 'inspiration (empty = any)', 'se.f.effecter': 'effect',
  'se.enum.SelfToTarget': 'the caster jumps to the target', 'se.enum.TargetToSelf': 'the target comes to the caster', 'se.enum.TargetAway': 'the target is thrown far away', 'se.enum.SwapPlaces': 'swap places',
  'ab.targets': 'targets', 'ab.target.self': 'the caster (and around them)', 'ab.target.pawn': 'someone at range', 'ab.target.place': 'a place (an area)',
  'ab.which': 'can target', 'ab.k.humans': 'people', 'ab.k.animals': 'animals', 'ab.k.mechs': 'mechanoids', 'ab.k.buildings': 'buildings', 'ab.k.items': 'items', 'ab.k.corpses': 'corpses',
  'ab.range': 'how far (cells)', 'ab.radius': 'area radius (cells)', 'ab.los': 'needs to see the target (line of sight)',
  'ab.targetHelp': 'What it does when cast is in "When… do…" (trigger "it is cast"): any actions, in order, with waits between them; the target is "the target", the caster is "itself".',
  'ab.costNote': 'Paid each time it is cast, alongside (or instead of) the psycast\'s psyfocus and heat. The button is greyed out when the pawn cannot pay. "Consume the target": the pawn targeted is sacrificed.',
  'se.f.hunger': 'hunger (0..1)', 'se.f.rest': 'rest (0..1)', 'se.f.mood': 'mood (0..1)', 'se.f.hemogen': 'hemogen / blood (0..1)', 'se.f.bloodLoss': 'blood loss', 'se.f.sacrificePart': 'body part sacrificed', 'se.f.consumeTarget': 'consume the target pawn',
});
Object.assign(window.I18N_ES, {
  'se.wait': 'esperar antes', 'se.seconds': 'segundos (una cadena de pasos)',
  'se.f.hours': 'horas que se queda', 'se.f.forCaster': 'lucha por el lanzador', 'se.f.what': 'qué se mueve', 'se.f.distance': 'a qué distancia', 'se.f.cells': 'casillas (menos = atraer)',
  'se.f.projectile': 'proyectil', 'se.f.shots': 'disparos', 'se.f.inspiration': 'inspiración (vacío = cualquiera)', 'se.f.effecter': 'efecto',
  'se.enum.SelfToTarget': 'el lanzador salta al objetivo', 'se.enum.TargetToSelf': 'el objetivo viene al lanzador', 'se.enum.TargetAway': 'el objetivo sale despedido lejos', 'se.enum.SwapPlaces': 'intercambiar sitios',
  'ab.targets': 'apunta a', 'ab.target.self': 'el lanzador (y a su alrededor)', 'ab.target.pawn': 'alguien a distancia', 'ab.target.place': 'un lugar (una zona)',
  'ab.which': 'puede apuntar a', 'ab.k.humans': 'personas', 'ab.k.animals': 'animales', 'ab.k.mechs': 'mecanoides', 'ab.k.buildings': 'edificios', 'ab.k.items': 'objetos', 'ab.k.corpses': 'cadáveres',
  'ab.range': 'alcance (casillas)', 'ab.radius': 'radio de la zona (casillas)', 'ab.los': 'necesita ver al objetivo (línea de visión)',
  'ab.targetHelp': 'Lo que hace al lanzarse está en "Cuando… hacer…" (disparador "se lanza"): cualquier acción, en orden, con esperas entre ellas; el objetivo es "el objetivo", el lanzador es "a sí mismo".',
  'ab.costNote': 'Se paga cada vez que se lanza, además (o en vez) del psicoenfoque y el calor del psicast. El botón sale gris si el personaje no puede pagar. "Consumir al objetivo": el personaje elegido se sacrifica.',
  'se.f.hunger': 'hambre (0..1)', 'se.f.rest': 'descanso (0..1)', 'se.f.mood': 'ánimo (0..1)', 'se.f.hemogen': 'hemógeno / sangre (0..1)', 'se.f.bloodLoss': 'pérdida de sangre', 'se.f.sacrificePart': 'parte del cuerpo sacrificada', 'se.f.consumeTarget': 'consumir al personaje objetivo',
});
// body editor
Object.assign(window.I18N_EN, {
  'bd.pickBody': 'Which body do you start from?', 'bd.noCore': 'This body has no core part.', 'bd.count': '{n} parts. Drag a part onto another to attach it there.',
  'bd.h.Top': 'top', 'bd.h.Middle': 'middle', 'bd.h.Bottom': 'bottom', 'bd.h.Undefined': 'like its parent',
  'bd.d.Outside': 'outside', 'bd.d.Inside': 'inside', 'bd.d.Undefined': 'like its parent',
  'bd.cantMove': 'A part cannot go inside itself or one of its own parts.', 'bd.pickPart': 'Which kind of part?', 'bd.newPartKind': '＋ A new kind of part',
  'bd.ofHits': 'of the hits', 'bd.kind': 'kind of part', 'bd.editKind': 'edit this kind', 'bd.label': 'its name here (left eye...)', 'bd.coverage': 'share of its parent\'s hits (0..1)',
  'bd.height': 'height', 'bd.depth': 'depth', 'bd.groups': 'groups (apparel, attacks)', 'bd.addChild': '＋ Part attached here', 'bd.mirror': 'Mirror (left / right)', 'bd.remove': 'Remove (with its parts)',
  'bd.hediffs': 'Hediffs on this part', 'bd.bornWith': '＋ Born with a hediff here', 'bd.addedPart': '＋ A part given later (surgery / gene)',
  'bd.hediffHelp': 'Born with: every creature with this body gets it on this exact part when it appears. Given later: an added part (wings, a tail, an implant) installed by surgery, and a gene can give it too.',
  'bd.noRace': 'No creature of your mod uses this body yet: set it as a creature\'s body first.', 'bd.bornDone': '{h} added on this part for {n} creature(s) (a rule "when it appears").',
  'bd.geneTitle': 'Also given by a gene?', 'bd.geneAsk': 'Should a gene give this part too (when the gene is added, the part is added)?', 'bd.geneYes': 'Yes, pick or make a gene', 'bd.geneNo': 'No, only surgery',
  'bd.addedDone': 'Added part {h} made: its item and its surgery on this part.',
  'bd.help': 'Coverage: each part takes that share of the hits its parent gets; the rest hits the parent. Inside parts are only hit through the outside ones. Groups decide what apparel covers it and which attacks use it.',
  'bd.openBody': 'Open its body', 'bd.copyBody': 'Make my own copy to change its parts', 'bd.raceHelp': 'A creature uses a body (its parts). Bodies of the game are shared by many creatures: make your own copy to change it.',
});
Object.assign(window.I18N_ES, {
  'bd.pickBody': '¿Desde qué cuerpo empiezas?', 'bd.noCore': 'Este cuerpo no tiene parte central.', 'bd.count': '{n} partes. Arrastra una parte sobre otra para unirla ahí.',
  'bd.h.Top': 'arriba', 'bd.h.Middle': 'en medio', 'bd.h.Bottom': 'abajo', 'bd.h.Undefined': 'como su padre',
  'bd.d.Outside': 'por fuera', 'bd.d.Inside': 'por dentro', 'bd.d.Undefined': 'como su padre',
  'bd.cantMove': 'Una parte no puede ir dentro de sí misma ni de una de sus partes.', 'bd.pickPart': '¿Qué tipo de parte?', 'bd.newPartKind': '＋ Un tipo de parte nuevo',
  'bd.ofHits': 'de los golpes', 'bd.kind': 'tipo de parte', 'bd.editKind': 'editar este tipo', 'bd.label': 'su nombre aquí (ojo izquierdo...)', 'bd.coverage': 'parte de los golpes de su padre (0..1)',
  'bd.height': 'altura', 'bd.depth': 'profundidad', 'bd.groups': 'grupos (ropa, ataques)', 'bd.addChild': '＋ Parte unida aquí', 'bd.mirror': 'Espejo (izquierda / derecha)', 'bd.remove': 'Quitar (con sus partes)',
  'bd.hediffs': 'Hediffs en esta parte', 'bd.bornWith': '＋ Nace con un hediff aquí', 'bd.addedPart': '＋ Una parte que se da después (cirugía / gen)',
  'bd.hediffHelp': 'Nace con: cada criatura con este cuerpo lo recibe en esta parte exacta al aparecer. Se da después: una parte añadida (alas, cola, un implante) que se instala con cirugía, y un gen también puede darla.',
  'bd.noRace': 'Ninguna criatura de tu mod usa este cuerpo todavía: ponlo antes como cuerpo de una criatura.', 'bd.bornDone': '{h} añadido en esta parte para {n} criatura(s) (una regla "al aparecer").',
  'bd.geneTitle': '¿También lo da un gen?', 'bd.geneAsk': '¿Debe un gen dar también esta parte (al añadir el gen, se añade la parte)?', 'bd.geneYes': 'Sí, elegir o crear un gen', 'bd.geneNo': 'No, solo cirugía',
  'bd.addedDone': 'Parte añadida {h} creada: su objeto y su cirugía en esta parte.',
  'bd.help': 'Cobertura: cada parte recibe esa parte de los golpes que recibe su padre; el resto golpea al padre. Las partes internas solo se golpean a través de las externas. Los grupos deciden qué ropa la cubre y qué ataques la usan.',
  'bd.openBody': 'Abrir su cuerpo', 'bd.copyBody': 'Hacer mi propia copia para cambiar sus partes', 'bd.raceHelp': 'Una criatura usa un cuerpo (sus partes). Los cuerpos del juego los comparten muchas criaturas: haz tu propia copia para cambiarlo.',
  'bld.pick_gene': 'Elige un gen', 'bld.new_gene': '＋ Gen nuevo',
});
Object.assign(window.I18N_EN, { 'bld.pick_gene': 'Pick a gene', 'bld.new_gene': '＋ New gene' });
// needs and behaviors
Object.assign(window.I18N_EN, {
  'nd.notStudio': 'This need is not made with the Studio (no fill settings): edit it in the XML.', 'nd.whoHas': 'who has it',
  'nd.who.everyone': 'every person', 'nd.who.animalsToo': 'people and animals', 'nd.who.gene': 'only from a gene', 'nd.who.trait': 'only from a trait', 'nd.who.hediff': 'only from a hediff',
  'nd.fall': 'falls per day (0..1)', 'nd.seek': 'they go and fill it below', 'nd.low': '"low" below', 'nd.lowThought': 'thought when low', 'nd.emptyHediff': 'hediff when empty (grows)',
  'nd.fills': 'How it fills (use any of them)', 'nd.w.item': '1 · Eating or drinking an item', 'nd.w.building': '2 · Using a building a while', 'nd.w.pawn': '3 · Taking it from a pawn (blood...)',
  'nd.w.place': '4 · Being in a place (outdoors, a room)', 'nd.w.job': '5 · Doing a job or a joy activity', 'nd.w.sleep': '6 · Sleeping',
  'nd.items': 'items', 'nd.fillEach': 'fills each time', 'nd.buildings': 'buildings', 'nd.useSeconds': 'time using it (ticks, 60 = 1 s)', 'nd.fromPawns': 'from prisoners, downed or guests',
  'nd.victimHediff': 'what the other pawn gets', 'nd.goOutdoors': 'goes outdoors to fill it', 'nd.perHourOutdoors': 'fills per hour outdoors', 'nd.rooms': 'rooms', 'nd.perHourRoom': 'fills per hour in those rooms',
  'nd.workTypes': 'work types', 'nd.perHourWork': 'fills per hour working', 'nd.joyKinds': 'joy kinds', 'nd.perHourJoy': 'fills per hour of that joy', 'nd.perHourSleep': 'fills per hour asleep',
  'nd.help': 'Below "go and fill it" the pawn walks to the closest item, building or pawn on the list (or outdoors / to the room). Places, jobs, joy and sleep fill it while they happen.',
  'nd.addNeed': '＋ Gives a need', 'nd.pickNeed': 'Which need?', 'nd.newNeed': '＋ A new need (only this gives it)', 'nd.givesHelp': 'While a pawn has this, it has these needs too (like vampires and hemogen).',
  'bh.notStudio': 'This mind piece is not made with the Studio: edit it in the XML.', 'bh.who': 'who', 'bh.who.people': 'people', 'bh.who.animals': 'animals',
  'bh.when': 'when', 'bh.when.Always': 'sometimes (a chance)', 'bh.when.NeedBelow': 'a need is low', 'bh.when.HasHediff': 'they have a hediff', 'bh.when.Hours': 'between hours', 'bh.when.Night': 'at night', 'bh.when.Hurt': 'hurt',
  'bh.chance': 'chance each time they think (0..1)', 'bh.need': 'need', 'bh.below': 'below', 'bh.hediff': 'hediff', 'bh.hours': 'hours (from~to, 0-24)',
  'bh.what': 'they', 'bh.what.GoOutdoors': 'go outdoors and stay', 'bh.what.GoToBuilding': 'go to a building and use it', 'bh.what.EatItem': 'go and eat an item', 'bh.what.AttackNearestEnemy': 'attack the nearest enemy',
  'bh.what.FleeFromEnemies': 'flee from enemies', 'bh.what.Wander': 'wander around', 'bh.what.StayStill': 'stay still',
  'bh.thing': 'which building or item', 'bh.stay': 'how long (ticks, 60 = 1 s)', 'bh.help': 'This goes into the mind of every person (or animal) before their normal work, like the game\'s own behaviors.',
});
Object.assign(window.I18N_ES, {
  'nd.notStudio': 'Esta necesidad no está hecha con el Studio (sin ajustes de llenado): edítala en el XML.', 'nd.whoHas': 'quién la tiene',
  'nd.who.everyone': 'todas las personas', 'nd.who.animalsToo': 'personas y animales', 'nd.who.gene': 'solo por un gen', 'nd.who.trait': 'solo por un rasgo', 'nd.who.hediff': 'solo por un hediff',
  'nd.fall': 'baja por día (0..1)', 'nd.seek': 'van a llenarla por debajo de', 'nd.low': '"baja" por debajo de', 'nd.lowThought': 'pensamiento cuando está baja', 'nd.emptyHediff': 'hediff cuando está vacía (crece)',
  'nd.fills': 'Cómo se llena (usa las que quieras)', 'nd.w.item': '1 · Comer o beber un objeto', 'nd.w.building': '2 · Usar un edificio un rato', 'nd.w.pawn': '3 · Tomarla de otro personaje (sangre...)',
  'nd.w.place': '4 · Estar en un lugar (fuera, una habitación)', 'nd.w.job': '5 · Hacer un trabajo o una diversión', 'nd.w.sleep': '6 · Dormir',
  'nd.items': 'objetos', 'nd.fillEach': 'llena cada vez', 'nd.buildings': 'edificios', 'nd.useSeconds': 'tiempo usándolo (ticks, 60 = 1 s)', 'nd.fromPawns': 'de prisioneros, caídos o invitados',
  'nd.victimHediff': 'lo que recibe el otro personaje', 'nd.goOutdoors': 'sale fuera para llenarla', 'nd.perHourOutdoors': 'llena por hora fuera', 'nd.rooms': 'habitaciones', 'nd.perHourRoom': 'llena por hora en esas habitaciones',
  'nd.workTypes': 'tipos de trabajo', 'nd.perHourWork': 'llena por hora trabajando', 'nd.joyKinds': 'tipos de diversión', 'nd.perHourJoy': 'llena por hora de esa diversión', 'nd.perHourSleep': 'llena por hora durmiendo',
  'nd.help': 'Por debajo de "van a llenarla" el personaje va al objeto, edificio o personaje más cercano de la lista (o fuera / a la habitación). Lugares, trabajos, diversión y sueño la llenan mientras pasan.',
  'nd.addNeed': '＋ Da una necesidad', 'nd.pickNeed': '¿Qué necesidad?', 'nd.newNeed': '＋ Una necesidad nueva (solo esto la da)', 'nd.givesHelp': 'Mientras un personaje tiene esto, tiene también estas necesidades (como los vampiros y el hemógeno).',
  'bh.notStudio': 'Esta pieza de la mente no está hecha con el Studio: edítala en el XML.', 'bh.who': 'quién', 'bh.who.people': 'personas', 'bh.who.animals': 'animales',
  'bh.when': 'cuándo', 'bh.when.Always': 'a veces (una probabilidad)', 'bh.when.NeedBelow': 'una necesidad está baja', 'bh.when.HasHediff': 'tienen un hediff', 'bh.when.Hours': 'entre unas horas', 'bh.when.Night': 'de noche', 'bh.when.Hurt': 'heridos',
  'bh.chance': 'probabilidad cada vez que piensan (0..1)', 'bh.need': 'necesidad', 'bh.below': 'por debajo de', 'bh.hediff': 'hediff', 'bh.hours': 'horas (desde~hasta, 0-24)',
  'bh.what': 'ellos', 'bh.what.GoOutdoors': 'salen fuera y se quedan', 'bh.what.GoToBuilding': 'van a un edificio y lo usan', 'bh.what.EatItem': 'van a comer un objeto', 'bh.what.AttackNearestEnemy': 'atacan al enemigo más cercano',
  'bh.what.FleeFromEnemies': 'huyen de los enemigos', 'bh.what.Wander': 'pasean', 'bh.what.StayStill': 'se quedan quietos',
  'bh.thing': 'qué edificio u objeto', 'bh.stay': 'cuánto tiempo (ticks, 60 = 1 s)', 'bh.help': 'Esto entra en la mente de cada persona (o animal) antes de su trabajo normal, como los comportamientos del propio juego.',
});
// overview folders
Object.assign(window.I18N_EN, { 'ov.folder': '＋ Folder', 'ov.folderNew': 'my folder', 'ov.folderName': 'Folder name', 'ov.folderMake': 'Make folder', 'ov.folderRename': 'Rename',
  'ov.folderHelp': 'Drag cards here. Double click the name to rename it. ◀ ▶ move the folder, × deletes it (its things go back to their kinds). Folders are only for you: they are not copied to the game.' });
Object.assign(window.I18N_ES, { 'ov.folder': '＋ Carpeta', 'ov.folderNew': 'mi carpeta', 'ov.folderName': 'Nombre de la carpeta', 'ov.folderMake': 'Crear carpeta', 'ov.folderRename': 'Renombrar',
  'ov.folderHelp': 'Arrastra tarjetas aquí. Doble clic en el nombre para renombrarla. ◀ ▶ mueven la carpeta, × la borra (sus cosas vuelven a sus tipos). Las carpetas son solo para ti: no se copian al juego.' });
// grid painter
Object.assign(window.I18N_EN, {
  'ly.size': 'size', 'ly.tool.paint': '✎ Brush', 'ly.tool.rect': '■ Rectangle', 'ly.tool.box': '□ Box', 'ly.tool.fill': '🪣 Fill', 'ly.empty': 'empty (leave the map as it is)',
  'ly.newKey': '＋ New letter', 'ly.nothing': 'nothing yet', 'ly.letter': 'Letter "{k}"', 'ly.key': 'letter', 'ly.terrain': 'floor', 'ly.thing': 'building or item', 'ly.stuff': 'made of',
  'ly.count': 'how many (items)', 'ly.rotation': 'facing', 'ly.rot.North': 'north', 'ly.rot.East': 'east', 'ly.rot.South': 'south', 'ly.rot.West': 'west',
  'ly.pawn': 'creature or person', 'ly.pawnCount': 'how many', 'ly.hostile': 'enemies (animals hunt you)', 'ly.asleep': 'asleep at first', 'ly.roof': 'roof over it', 'ly.removeKey': 'Remove this letter',
  'ly.help': 'Pick a letter, then paint. Right click paints empty. Each letter can be a floor + a building or item + creatures + a roof. The place is built in the middle of its world map place, or wherever a rule builds it.',
});
Object.assign(window.I18N_ES, {
  'ly.size': 'tamaño', 'ly.tool.paint': '✎ Pincel', 'ly.tool.rect': '■ Rectángulo', 'ly.tool.box': '□ Caja', 'ly.tool.fill': '🪣 Rellenar', 'ly.empty': 'vacío (deja el mapa como está)',
  'ly.newKey': '＋ Letra nueva', 'ly.nothing': 'nada todavía', 'ly.letter': 'Letra "{k}"', 'ly.key': 'letra', 'ly.terrain': 'suelo', 'ly.thing': 'edificio u objeto', 'ly.stuff': 'hecho de',
  'ly.count': 'cuántos (objetos)', 'ly.rotation': 'mirando a', 'ly.rot.North': 'norte', 'ly.rot.East': 'este', 'ly.rot.South': 'sur', 'ly.rot.West': 'oeste',
  'ly.pawn': 'criatura o persona', 'ly.pawnCount': 'cuántos', 'ly.hostile': 'enemigos (los animales te cazan)', 'ly.asleep': 'dormidos al principio', 'ly.roof': 'techo encima', 'ly.removeKey': 'Quitar esta letra',
  'ly.help': 'Elige una letra y pinta. El clic derecho pinta vacío. Cada letra puede ser un suelo + un edificio u objeto + criaturas + un techo. El lugar se construye en el centro de su lugar del mapa del mundo, o donde lo construya una regla.',
});
// guides library
Object.assign(window.I18N_EN, { 'ws.guides': '📖 Guides', 'gd.title': 'Guides', 'gd.search': 'Search: "sword", "disease", "addon"…', 'gd.none': 'No guide found. Try another word.',
  'gd.welcome': 'Guides: how to make anything, step by step', 'gd.welcomeText': 'Pick a guide on the left or search for what you want to make. Each step has a tick box (it remembers your progress) and many have a "Show me" button that takes you to the right place in the program.',
  'gd.tick': 'Done', 'gd.show': '👉 Show me', 'gd.example': 'Example (XML)', 'gd.copy': 'Copy', 'gd.copied': 'Copied', 'gd.see': 'See also', 'gd.needProject': 'Open or make a project first (Home).',
  'gd.pipFound': 'Guides:' });
Object.assign(window.I18N_ES, { 'ws.guides': '📖 Guías', 'gd.title': 'Guías', 'gd.search': 'Buscar: "espada", "enfermedad", "addon"…', 'gd.none': 'No hay guía. Prueba otra palabra.',
  'gd.welcome': 'Guías: cómo hacer cualquier cosa, paso a paso', 'gd.welcomeText': 'Elige una guía a la izquierda o busca lo que quieres hacer. Cada paso tiene una casilla (recuerda tu progreso) y muchos tienen un botón "Muéstrame" que te lleva al sitio correcto del programa.',
  'gd.tick': 'Hecho', 'gd.show': '👉 Muéstrame', 'gd.example': 'Ejemplo (XML)', 'gd.copy': 'Copiar', 'gd.copied': 'Copiado', 'gd.see': 'Ver también', 'gd.needProject': 'Abre o crea un proyecto primero (Inicio).',
  'gd.pipFound': 'Guías:' });
