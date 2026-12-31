// Guides library, part 3: events and stories, creatures, addons and sharing, fixing problems. Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  // ======================================================== EVENTS, STORIES AND PLACES
  { id: 'rules', cat: 'events', icon: '⚡', tags: 'rule event trigger action when do studio events full moon werewolf transform health percent hit luna llena hombre lobo transformar salud porcentaje golpe regla evento disparador acción cuando',
    t: ['"When… do…" rules (Studio Events)', 'Reglas "Cuando… hacer…" (Studio Events)'],
    intro: ['Any thing, hediff, gene, trait or ability can react to something that happens: "when it hits, give a hediff", "when it is eaten, explode"… No code to write: the program builds a small DLL for your mod.', 'Cualquier cosa, hediff, gen, rasgo o habilidad puede reaccionar a algo que pasa: "cuando impacta, da un hediff", "cuando se come, explota"… Sin escribir código: el programa construye un pequeño DLL para tu mod.'],
    steps: [
      ['Select the thing in the [Overview]. In **Properties and events**, open **Studio Events** and add **When… do… (rules)**.', 'Selecciona la cosa en la [Vista general]. En **Propiedades y eventos**, abre **Studio Events** y añade **Cuando… hacer… (reglas)**.', 'ws:overview #ovSide'],
      ['**When**: pick what happens (it appears, it is eaten, it hits, now and then, someone comes near, severity reaches 100%, it is made, its holder dies…). The list only shows what makes sense for this kind.', '**Cuando**: elige qué pasa (aparece, se come, impacta, de vez en cuando, alguien se acerca, la gravedad llega al 100%, se fabrica, muere quien lo lleva…). La lista solo muestra lo que tiene sentido para este tipo.'],
      ['**When something becomes true**: its health falls to X% or is back over X%, a hediff reaches X% or goes away, who has it is hit, a world event begins or ends (eclipse, full moon…), something happens (a raid, visitors…), night falls, morning comes. Each one runs once every time it happens. Clothes and weapons can look at their own health or at that of who has them. An event counts when the storyteller or a rule starts it; one that a quest starts may not.', '**Cuando algo llega a pasar**: su salud baja a X% o vuelve a pasar de X%, un hediff llega a X% o desaparece, golpean a quien lo tiene, empieza o termina un evento del mundo (eclipse, luna llena…), ocurre algo (un asalto, visitas…), cae la noche, llega la mañana. Cada uno se cumple una vez cada vez que pasa. La ropa y las armas pueden mirar su propia salud o la de quien las lleva. Un evento cuenta cuando lo empieza el narrador o una regla; si lo empieza una misión puede que no.'],
      ['**and only if**: add as many conditions as you want: about the person or animal (hour, mood, a gene, a trait, a need, outdoors, a world event…) or about the thing (damaged, without power, night, cold, on fire…). Each can be **yes** or **not**.', '**y solo si**: añade todas las condiciones que quieras: sobre la persona o el animal (hora, ánimo, un gen, un rasgo, una necesidad, al aire libre, un evento del mundo…) o sobre la cosa (dañada, sin electricidad, noche, frío, ardiendo…). Cada una puede ser **sí** o **no**.'],
      ['**Turn into another kind** can be for a while: hours, while a world event lasts, or until morning. The person waits, safe, and comes back where the creature is; you choose if they die with it. Leave all three empty and it is for good.', '**Convertirse en otro tipo** puede ser por un tiempo: horas, mientras dura un evento del mundo, o hasta la mañana. La persona espera, a salvo, y vuelve donde está la criatura; tú eliges si muere con ella. Deja las tres cosas vacías y es para siempre.'],
      ['**The full moon**: [＋ Add] > Events > **Full moon and its werewolves**. It comes every 15 days at 20 h; who is outdoors when it rises may get the curse, and the curse turns them into a beast until the moon goes down. Change the days, the chance, or the beast for one of your own (the animal maker has a wolf man). Any world event of yours can have a date in the same way.', '**La luna llena**: [＋ Añadir] > Eventos > **Luna llena y sus hombres lobo**. Llega cada 15 días a las 20 h; quien esté fuera cuando sale puede recibir la maldición, y la maldición lo convierte en una bestia hasta que la luna se pone. Cambia los días, la probabilidad, o la bestia por una tuya (el creador de animales tiene un hombre lobo). Cualquier evento del mundo tuyo puede tener fecha de la misma forma.'],
      ['Conditions: chance, wait at least (cooldown), at most (times), only colonists, only people, needs a hediff, quality between…', 'Condiciones: probabilidad, esperar al menos (enfriamiento), como mucho (veces), solo colonos, solo personas, necesita un hediff, calidad entre…'],
      ['[＋ Action]: give or remove a hediff, damage, heal, explode, spawn things or creatures, summon, teleport, push, a message, a sound, an effect, start an incident or a story, build a painted place…', '[＋ Acción]: dar o quitar un hediff, dañar, curar, explotar, crear cosas o criaturas, invocar, teletransportar, empujar, un mensaje, un sonido, un efecto, lanzar un incidente o una historia, construir un lugar pintado…'],
      ['Each action has **to whom** (itself, the other one, pawns nearby…), a radius (it can grow every day, like a spreading cloud) and **wait first (seconds)** for chains.', 'Cada acción tiene **a quién** (a sí mismo, al otro, a personajes cercanos…), un radio (puede crecer cada día, como una nube que se extiende) y **esperar antes (segundos)** para cadenas.'],
      ['The DLL is built when you check, test or export. In a dev-mode game, the log shows "[Studio Events]" lines when your rules fire.', 'El DLL se construye al revisar, probar o exportar. En una partida en modo desarrollador, el registro muestra líneas "[Studio Events]" cuando se disparan tus reglas.', 'ws:test'],
    ], see: ['make-hediff', 'make-psycast', 'story'] },

  { id: 'story', cat: 'events', icon: '📖', tags: 'story quest node graph event conversation talk choice historia misión nodo grafo evento conversación hablar elección',
    t: ['Stories and quests (node editor)', 'Historias y misiones (editor de nodos)'],
    intro: ['A story is a graph: messages, choices, people who arrive, talks, checks, waits, places on the world map, game events… Each node leads to the next.', 'Una historia es un grafo: mensajes, elecciones, gente que llega, conversaciones, comprobaciones, esperas, lugares en el mapa del mundo, eventos del juego… Cada nodo lleva al siguiente.'],
    steps: [
      ['Open [Stories] and click [＋ New story]. Start from **empty** or a template (a stranger, a hunt, something falls from the sky, an outbreak).', 'Abre [Historias] y haz clic en [＋ Historia nueva]. Empieza en **vacío** o desde una plantilla (un desconocido, una caza, algo cae del cielo, un brote).', 'ws:stories #stNew'],
      ['**Starts**: when the storyteller picks it, at the start of a new game, from a rule ("start a story" action), or never.', '**Empieza**: cuando el narrador la elige, al empezar una partida nueva, desde una regla (acción "empezar una historia") o nunca.', 'ws:stories #stSide'],
      ['[＋ Node] adds a node. Drag from an exit (the dots on the right) to another node to link them.', '[＋ Nodo] añade un nodo. Arrastra desde una salida (los puntos de la derecha) hasta otro nodo para enlazarlos.', 'ws:stories #stAddNode'],
      ['A **Choice** or **Talk** node has buttons ([＋ Button]); each button is an exit. A Talk node makes a colonist walk to the person first.', 'Un nodo **Elección** o **Hablar** tiene botones ([＋ Botón]); cada botón es una salida. Un nodo Hablar hace que un colono vaya andando hasta la persona primero.'],
      ['**Person** brings someone (a visitor, a raider, a joiner) and gives them a role name; later nodes use the role (Check if alive, Leave, Do actions on them…).', '**Persona** trae a alguien (un visitante, un asaltante, alguien que se une) y le da un nombre de rol; los nodos siguientes usan el rol (Comprobar si vive, Irse, Hacer acciones con él…).'],
      ['**Place on the world map** makes a site to travel to (a monster lair, a ruin: your own painted place too). **Check** can wait until it is cleared.', '**Lugar en el mapa del mundo** crea un sitio al que viajar (una guarida, unas ruinas: también tu propio lugar pintado). **Comprobar** puede esperar a que se despeje.'],
      ['Every change is saved and checked. Undo/redo with the arrows; [Fit] shows the whole graph.', 'Cada cambio se guarda y se revisa. Deshacer/rehacer con las flechas; [Ajustar] muestra todo el grafo.', 'ws:stories #stUndo'],
    ], see: ['layout', 'rules'] },

  { id: 'layout', cat: 'events', icon: '🧱', tags: 'place map grid paint location ruin dungeon site structure lugar mapa cuadrícula pintar ruina mazmorra sitio estructura',
    t: ['Places painted on a grid', 'Lugares pintados en una cuadrícula'],
    intro: ['Paint a place letter by letter: walls, floors, furniture, loot, sleeping monsters, roofs. It becomes a place on the world map, and rules can build it anywhere.', 'Pinta un lugar letra a letra: muros, suelos, muebles, botín, monstruos dormidos, techos. Se convierte en un lugar del mapa del mundo, y las reglas pueden construirlo en cualquier sitio.'],
    steps: [
      ['[＋ Add] → **Events** → **Place on a grid (paint its map)**. It comes with a small shrine to start from.', '[＋ Añadir] → **Eventos** → **Lugar en cuadrícula (pinta su mapa)**. Viene con un pequeño santuario para empezar.', 'add:layout'],
      ['Set the **size**. Pick a letter in the palette, then paint with [✎ Brush], [■ Rectangle], [□ Box] or [🪣 Fill]. Right click paints empty (the map stays as it is there).', 'Elige el **tamaño**. Escoge una letra de la paleta y pinta con [✎ Pincel], [■ Rectángulo], [□ Caja] o [🪣 Rellenar]. El clic derecho pinta vacío (el mapa se queda como está ahí).', 'ws:overview #ovSide'],
      ['Click a letter to edit it: floor, building or item (made of, how many, facing), creature or person (how many, enemies, asleep), roof.', 'Haz clic en una letra para editarla: suelo, edificio u objeto (de qué material, cuántos, hacia dónde mira), criatura o persona (cuántos, enemigos, dormidos), techo.'],
      ['[＋ New letter] adds one. Renaming a letter renames it on the grid too.', '[＋ Letra nueva] añade una. Renombrar una letra la renombra también en la cuadrícula.'],
      ['Use it: a story **Place on the world map** node with its site part (`…Site`), or a rule action **Build a painted place here** (a crash leaves a ruin, a ritual raises a shrine).', 'Úsalo: un nodo de historia **Lugar en el mapa del mundo** con su parte de sitio (`…Site`), o una acción de regla **Construir aquí un lugar pintado** (un choque deja unas ruinas, un ritual levanta un santuario).'],
    ], see: ['story', 'rules'] },

  { id: 'crash', cat: 'events', icon: '☄', tags: 'crash ship part drop pod smoke skyfaller meteor choque nave cápsula humo meteorito',
    t: ['Crashes, drop pods and smoke', 'Choques, cápsulas y humo'],
    intro: ['Ship parts that crash with creatures inside, drop pods with loot or people, and clouds that give a hediff and grow.', 'Partes de nave que caen con criaturas dentro, cápsulas con botín o gente, y nubes que dan un hediff y crecen.'],
    steps: [
      ['[＋ Add] → **Buildings** → **Crashed ship part (creatures, smoke, explodes)**: its event (the incident) is made with it.', '[＋ Añadir] → **Edificios** → **Parte de nave estrellada (criaturas, humo, explota)**: su evento (el incidente) se crea con ella.', 'add:shipPart'],
      ['[＋ Add] → **Events** → **Drop pod crash (items, creatures or people)**: what falls (random or your own kinds), how many (or from the threat points).', '[＋ Añadir] → **Eventos** → **Caída de cápsulas (objetos, criaturas o gente)**: qué cae (al azar o tus propios tipos), cuántos (o según los puntos de amenaza).', 'add:podCrash'],
      ['[＋ Add] → **Buildings** → **Smoke maker (a cloud that gives a hediff)**: pick or make the hediff; the cloud radius can grow every day.', '[＋ Añadir] → **Edificios** → **Generador de humo (una nube que da un hediff)**: elige o crea el hediff; el radio de la nube puede crecer cada día.', 'add:smokeMaker'],
      ['Add more with rules: when someone comes near, explode; now and then, spawn creatures; when destroyed, leave loot…', 'Añade más con reglas: cuando alguien se acerca, explotar; de vez en cuando, crear criaturas; al destruirse, dejar botín…'],
    ], see: ['rules', 'make-hediff'] },

  // ======================================================== CREATURES, BODIES AND MINDS
  { id: 'make-animal', cat: 'creatures', icon: '🐺', tags: 'animal creature pet tame wild insect bird animal criatura mascota domar salvaje insecto ave',
    t: ['An animal or creature', 'Un animal o criatura'],
    intro: ['A creature is a race (its ThingDef) plus a kind (PawnKindDef) that makes it appear, with pictures for each life stage.', 'Una criatura es una raza (su ThingDef) más un tipo (PawnKindDef) que la hace aparecer, con imágenes para cada etapa de vida.'],
    steps: [
      ['[＋ Add] → **Creatures** → **Animal**. Race and kind are made together.', '[＋ Añadir] → **Criaturas** → **Animal**. Raza y tipo se crean juntos.', 'add:animal'],
      ['Basics: body size, speed, health scale, lifespan, diet, wildness and trainability, where it lives (biomes).', 'Básico: tamaño, velocidad, escala de vida, esperanza de vida, dieta, salvajismo y entrenabilidad, dónde vive (biomas).', 'ws:overview #ovSide'],
      ['**Melee attacks**: bite, claws, horns (each a body part group with damage).', '**Ataques cuerpo a cuerpo**: mordisco, garras, cuernos (cada uno un grupo de partes del cuerpo con daño).'],
      ['Pictures: one per life stage (baby, young, adult), with sides. Draw them in [Art] ([New] → [Draw 3 sides…]).', 'Imágenes: una por etapa de vida (cría, joven, adulto), con lados. Dibújalas en [Arte] ([Nuevo] → [Dibujar 3 lados…]).', 'ws:art [data-a=new]'],
      ['Its body: **Its body (the parts it has)** → use one of the game\'s, or make your own copy to change it.', 'Su cuerpo: **Su cuerpo (las partes que tiene)** → usa uno del juego, o haz tu propia copia para cambiarlo.'],
    ], see: ['creature-combat', 'body-editor'] },

  { id: 'creature-combat', cat: 'creatures', icon: '🐉', tags: 'dragon breath shoot ranged ability monster mechanoid weapon dragón aliento disparar habilidad monstruo mecanoide arma',
    t: ['Creatures that shoot, breathe fire or use weapons', 'Criaturas que disparan, echan fuego o usan armas'],
    intro: ['Animals don\'t use abilities on their own: the program also writes a small mind file so they use them in a fight, like a dragon or a mechanoid.', 'Los animales no usan habilidades solos: el programa escribe también un pequeño archivo de mente para que las usen en combate, como un dragón o un mecanoide.'],
    steps: [
      ['Select the creature and add **Fights at range: abilities, weapons, built-in attacks**.', 'Selecciona la criatura y añade **Lucha a distancia: habilidades, armas, ataques del cuerpo**.', 'ws:overview #ovSide'],
      ['[＋ Ability]: a new ranged ability from a preset (fire breath, acid spit, lightning…) or any ability of the game or mods.', '[＋ Habilidad]: una habilidad a distancia nueva desde un modelo (aliento de fuego, escupitajo ácido, rayo…) o cualquier habilidad del juego o mods.'],
      ['**Uses weapons, like mechanoids**: it gets a weapon when it appears (weapon tags like Gun or MechanoidGunMedium).', '**Usa armas, como los mecanoides**: recibe un arma al aparecer (etiquetas como Gun o MechanoidGunMedium).'],
      ['**An attack built into its body**: shoots without a weapon (like the centurion).', '**Un ataque incorporado al cuerpo**: dispara sin arma (como el centurión).'],
      ['Try it in a test run: spawn it as an enemy (dev mode) next to your colonists.', 'Pruébalo en una partida de prueba: créalo como enemigo (modo desarrollador) junto a tus colonos.', 'ws:test'],
    ], see: ['make-animal', 'make-psycast'] },

  { id: 'body-editor', cat: 'creatures', icon: '🦴', tags: 'body parts tree coverage limb wing tail organ cuerpo partes árbol cobertura extremidad ala cola órgano',
    t: ['Bodies: parts, wings, extra limbs', 'Cuerpos: partes, alas, extremidades extra'],
    intro: ['A body is a tree of parts: each part is attached to another, takes a share of its parent\'s hits, and sits at a height (top, middle, bottom), outside or inside.', 'Un cuerpo es un árbol de partes: cada parte está unida a otra, recibe una parte de los golpes de su padre y está a una altura (arriba, en medio, abajo), por fuera o por dentro.'],
    steps: [
      ['From a creature: **Its body** → [Make my own copy to change its parts]. Or [＋ Add] → **Creatures** → **Body (a copy of any body of the game or mods)** (searchable) or **Body (blank)**.', 'Desde una criatura: **Su cuerpo** → [Hacer mi propia copia para cambiar sus partes]. O [＋ Añadir] → **Criaturas** → **Cuerpo (copia de cualquier cuerpo del juego o mods)** (con buscador) o **Cuerpo (vacío)**.', 'add:bodyCopy'],
      ['The picture shows where hits land: a band per height, each part as wide as its share. Inside parts are dashed. Click a part to select it.', 'La imagen muestra dónde caen los golpes: una franja por altura, cada parte tan ancha como su parte. Las partes internas van con línea discontinua. Haz clic en una parte para seleccionarla.', 'ws:overview #ovSide'],
      ['The tree: drag a part onto another to attach it there (with everything attached to it).', 'El árbol: arrastra una parte sobre otra para unirla ahí (con todo lo que tiene unido).'],
      ['[＋ Part attached here] (a part of the game or a new kind: a wing, a horn, a gill), [Mirror (left / right)], [Remove].', '[＋ Parte unida aquí] (una parte del juego o un tipo nuevo: un ala, un cuerno, una branquia), [Espejo (izquierda / derecha)], [Quitar].'],
      ['Each part: its name here, coverage (share of hits), height, depth, groups (what apparel covers it, which attacks use it).', 'Cada parte: su nombre aquí, cobertura (parte de los golpes), altura, profundidad, grupos (qué ropa la cubre, qué ataques la usan).'],
      ['[＋ Born with a hediff here]: every creature with this body gets it on that part. [＋ A part given later]: an added part installed by surgery, and a gene can give it too.', '[＋ Nace con un hediff aquí]: cada criatura con este cuerpo lo recibe en esa parte. [＋ Una parte que se da después]: una parte añadida que se instala con cirugía, y un gen también puede darla.'],
    ], see: ['make-animal', 'body-draw'] },

  { id: 'body-draw', cat: 'creatures', icon: '🦄', tags: 'horns tail ears eyes marks draw body gene cuernos cola orejas ojos marcas dibujar cuerpo gen',
    t: ['Drawing horns, tails and marks on bodies', 'Dibujar cuernos, colas y marcas en cuerpos'],
    intro: ['Genes, hediffs, traits and apparel can draw extra pictures on a person (render nodes).', 'Genes, hediffs, rasgos y ropa pueden dibujar imágenes extra en una persona (render nodes).'],
    steps: [
      ['On a gene, hediff, trait or apparel, add **Draws on the body (horns, tail, eyes, marks)**.', 'En un gen, hediff, rasgo o ropa, añade **Dibuja en el cuerpo (cuernos, cola, ojos, marcas)**.', 'ws:overview #ovSide'],
      ['Pick where it goes (head, body, behind…), its picture (draw the sides in [Art]) and its offset per side.', 'Elige dónde va (cabeza, cuerpo, detrás…), su imagen (dibuja los lados en [Arte]) y su desplazamiento por lado.'],
      ['Look at it on a person in [Preview].', 'Míralo en una persona en [Vista previa].', 'ws:preview'],
    ], see: ['make-gene', 'art'] },

  { id: 'need', cat: 'creatures', icon: '💧', tags: 'need thirst bladder hygiene blood vampire fill necesidad sed vejiga higiene sangre vampiro llenar',
    t: ['Needs (thirst, hygiene, blood…)', 'Necesidades (sed, higiene, sangre…)'],
    intro: ['A need falls every day and pawns go and fill it. It can fill in six ways, and genes, traits or hediffs can give it.', 'Una necesidad baja cada día y los personajes van a llenarla. Puede llenarse de seis formas, y genes, rasgos o hediffs pueden darla.'],
    steps: [
      ['[＋ Add] → **Health and mind** → **Need (thirst, bladder, blood...)**. Its fill job and its place in the minds of people and animals come with it.', '[＋ Añadir] → **Salud y mente** → **Necesidad (sed, vejiga, sangre...)**. Su trabajo para llenarla y su sitio en la mente de personas y animales vienen con ella.', 'add:need'],
      ['**Who has it** (every person, animals too, only from a gene / trait / hediff), how fast it falls, below what they go and fill it.', '**Quién la tiene** (todas las personas, también animales, solo por un gen / rasgo / hediff), lo rápido que baja, por debajo de qué van a llenarla.', 'ws:overview #ovSide'],
      ['When low: a thought. When empty: a hediff that grows (thirst → dehydration).', 'Cuando está baja: un pensamiento. Cuando está vacía: un hediff que crece (sed → deshidratación).'],
      ['How it fills: 1 eating or drinking an item, 2 using a building, 3 taking it from a pawn (blood), 4 a place (outdoors, a room), 5 a job or joy, 6 sleeping.', 'Cómo se llena: 1 comer o beber un objeto, 2 usar un edificio, 3 tomarla de otro personaje (sangre), 4 un lugar (fuera, una habitación), 5 un trabajo o diversión, 6 dormir.'],
      ['On a gene, trait or hediff: **Gives a need (thirst, blood...)**.', 'En un gen, rasgo o hediff: **Da una necesidad (sed, sangre...)**.'],
    ], see: ['behavior', 'make-gene'] },

  { id: 'behavior', cat: 'creatures', icon: '🧭', tags: 'behavior ai think tree routine night flee wander comportamiento ia mente rutina noche huir pasear',
    t: ['Behaviors (things they do by themselves)', 'Comportamientos (cosas que hacen solos)'],
    intro: ['"At night they go outdoors", "when hurt they flee", "when a need is low they go to a building": a piece of mind added to every person or animal.', '"De noche salen fuera", "cuando están heridos huyen", "cuando una necesidad está baja van a un edificio": una pieza de mente añadida a cada persona o animal.'],
    steps: [
      ['[＋ Add] → **Health and mind** → **Behavior (when… they go and do…)**.', '[＋ Añadir] → **Salud y mente** → **Comportamiento (cuando… van y hacen…)**.', 'add:behavior'],
      ['**Who**: people or animals. **When**: sometimes (a chance), a need is low, they have a hediff, between hours, at night, hurt.', '**Quién**: personas o animales. **Cuándo**: a veces (una probabilidad), una necesidad está baja, tienen un hediff, entre unas horas, de noche, heridos.', 'ws:overview #ovSide'],
      ['**They**: go outdoors and stay, go to a building and use it, eat an item, attack the nearest enemy, flee, wander, stay still.', '**Ellos**: salen fuera y se quedan, van a un edificio y lo usan, comen un objeto, atacan al enemigo más cercano, huyen, pasean, se quedan quietos.'],
      ['It runs before their normal work, like the game\'s own behaviors.', 'Se ejecuta antes de su trabajo normal, como los comportamientos del propio juego.'],
    ], see: ['need'] },

  // ======================================================== ADDONS, PATCHES AND SHARING
  { id: 'addon', cat: 'share', icon: '🧩', tags: 'addon compatible optional needed mod expand patch dependency addon compatible opcional necesario ampliar dependencia',
    t: ['Addons and compatibility with other mods', 'Addons y compatibilidad con otros mods'],
    intro: ['Your mod can need another mod (an addon) or just expand it when it is there (optional).', 'Tu mod puede necesitar otro mod (un addon) o solo ampliarlo cuando está (opcional).'],
    steps: [
      ['New project: on the start screen, **Addon for a mod** → pick the mod.', 'Proyecto nuevo: en la pantalla de inicio, **Addon para un mod** → elige el mod.', 'ws:home'],
      ['In a project you already have: [＋ Addon for a mod].', 'En un proyecto que ya tienes: [＋ Addon para un mod].', 'ws:overview #ovAddon'],
      ['**Needed (an addon)**: players must have it (a dependency). **Optional (compatible, expands it when present)**: your things get MayRequire and patches a FindMod guard.', '**Necesario (un addon)**: los jugadores deben tenerlo (una dependencia). **Opcional (compatible, lo amplía cuando está)**: tus cosas llevan MayRequire y los parches FindMod.'],
      ['Its things appear as columns in the [Overview]: click one to change its fields; the program writes the patch for you (before / after).', 'Sus cosas aparecen como columnas en la [Vista general]: haz clic en una para cambiar sus campos; el programa escribe el parche por ti (antes / después).', 'ws:overview #ovCards'],
      ['Fields of your own things can point at its things (its materials, research, benches…).', 'Los campos de tus cosas pueden apuntar a sus cosas (sus materiales, investigaciones, mesas…).'],
    ], see: ['patches', 'branch', 'two-mods'] },

  { id: 'patches', cat: 'share', icon: '🩹', tags: 'patch xpath patchoperation test parche probar',
    t: ['Patches and the patch tester', 'Parches y el probador de parches'],
    intro: ['A patch changes defs of the game or other mods without copying them. The tester shows exactly what it touches.', 'Un parche cambia defs del juego o de otros mods sin copiarlas. El probador muestra exactamente qué toca.'],
    steps: [
      ['Make a file in Patches/ (or let the Addon Maker write it). Its top element is `<Patch>`.', 'Crea un archivo en Patches/ (o deja que el Creador de addons lo escriba). Su elemento principal es `<Patch>`.', 'ws:script #tree'],
      ['Write the xpath with help: the editor completes def types, defNames and fields.', 'Escribe el xpath con ayuda: el editor completa tipos de def, defNames y campos.', 'ws:script #editor'],
      ['Click [▶ Test this patch] over the editor: hits per operation, and each touched def **Before** and **After**.', 'Haz clic en [▶ Probar este parche] sobre el editor: aciertos por operación y cada def tocada **Antes** y **Después**.'],
      ['0 hits = the patch does nothing (the game says "Patch operation failed"): check every step of the path.', '0 aciertos = el parche no hace nada (el juego dice "Patch operation failed"): revisa cada paso de la ruta.'],
    ], xml: `<Patch>
  <Operation Class="PatchOperationReplace">
    <xpath>Defs/ThingDef[defName="MeleeWeapon_Knife"]/statBases/MarketValue</xpath>
    <value>
      <MarketValue>40</MarketValue>
    </value>
  </Operation>
</Patch>`, see: ['addon'] },

  { id: 'branch', cat: 'share', icon: '🌿', tags: 'branch edit mod copy fork rama editar copia',
    t: ['Editing an existing mod (a fork)', 'Editar un mod existente (una copia tuya)'],
    intro: ['Start from a copy of any installed mod, with your own name and packageId and credit to the original.', 'Empieza desde una copia de cualquier mod instalado, con tu propio nombre y packageId y crédito al original.'],
    steps: [
      ['[Home] → **Edit a mod (a fork)** → pick the mod.', '[Inicio] → **Editar un mod (una copia tuya)** → elige el mod.', 'ws:home'],
      ['The copy can\'t be on together with the original (incompatibleWith) and has no Workshop id.', 'La copia no puede estar activa a la vez que el original (incompatibleWith) y no tiene id del Workshop.'],
      ['Read its licence before sharing; with no licence, ask its author (for yourself it is fine).', 'Lee su licencia antes de compartir; sin licencia, pregunta a su autor (para ti está bien).'],
    ], see: ['addon'] },

  { id: 'export', cat: 'share', icon: '📦', tags: 'export share zip upload workshop publish exportar compartir subir publicar',
    t: ['Exporting and sharing your mod', 'Exportar y compartir tu mod'],
    intro: ['A clean copy without work files, ready to share or upload.', 'Una copia limpia sin archivos de trabajo, lista para compartir o subir.'],
    steps: [
      ['[Test] → **1. Check the whole mod** first.', '[Prueba] → **1. Revisar todo el mod** primero.', 'ws:test #tCheck'],
      ['**2. Export** → [Export as folder…] or [Export as .zip…]. The Art folder and work files (.rmsart, .psd, .aseprite…) are left out.', '**2. Exportar** → [Exportar como carpeta…] o [Exportar como .zip…]. La carpeta Art y los archivos de trabajo (.rmsart, .psd, .aseprite…) se quedan fuera.', 'ws:test #tExportFolder'],
      ['Add a Preview.png (640×360) in About/ for the mod list and the Workshop.', 'Añade un Preview.png (640×360) en About/ para la lista de mods y el Workshop.'],
    ], see: ['test-game'] },

  // ======================================================== WHEN SOMETHING GOES WRONG
  { id: 'errors-red', cat: 'fix', icon: '🔴', tags: 'error red problem checker fix error rojo problema arreglar',
    t: ['Pip is red: fixing errors', 'Pip está rojo: arreglar errores'],
    intro: ['The checker reads your files like the game does. Most errors have a quick fix.', 'El revisor lee tus archivos como el juego. Casi todos los errores tienen un arreglo rápido.'],
    steps: [
      ['[Check mod], then open the file with the ✖ in the [Overview] (or click the problem).', '[Revisar mod] y luego abre el archivo con la ✖ en la [Vista general] (o haz clic en el problema).', '#btnCheck'],
      ['Put the cursor on the red underline: Pip explains it and **how to fix it**.', 'Pon el cursor sobre el subrayado rojo: Pip lo explica y **cómo arreglarlo**.', 'ws:script #pipNow'],
      ['Common ones: a field that doesn\'t exist here (typo or wrong place), a defName that doesn\'t exist (typo, or a mod that isn\'t loaded), a value of the wrong kind (text where a number goes).', 'Comunes: un campo que no existe aquí (errata o lugar equivocado), un defName que no existe (errata, o un mod que no está cargado), un valor del tipo equivocado (texto donde va un número).'],
      ['The light bulb (Ctrl+.) offers fixes: the right spelling, the closest defName, move it to the right place.', 'La bombilla (Ctrl+.) ofrece arreglos: la ortografía correcta, el defName más parecido, moverlo al lugar correcto.'],
    ], see: ['pip', 'errors-game'] },

  { id: 'errors-game', cat: 'fix', icon: '🐞', tags: 'game log error red text exception player.log juego registro error excepción',
    t: ['The game shows errors (the log)', 'El juego muestra errores (el registro)'],
    intro: ['Some problems only show up in the game. The test run reads the game\'s log for you.', 'Algunos problemas solo aparecen en el juego. La prueba lee el registro del juego por ti.'],
    steps: [
      ['Run [▶ Start test run] in [Test] with **Only my mod and what it needs**: fewer mods, clearer log.', 'Usa [▶ Empezar la prueba] en [Prueba] con **Solo mi mod y lo que necesita**: menos mods, registro más claro.', 'ws:test #tStart'],
      ['The log part shows your mod\'s errors first (with the file and line when the game says it).', 'La parte del registro muestra primero los errores de tu mod (con el archivo y la línea cuando el juego lo dice).', 'ws:test #tLogSum'],
      ['"Could not resolve cross-reference": a defName that doesn\'t exist (or needs a mod). "XML error": a broken file. "Patch operation failed": an xpath with 0 hits (use the patch tester).', '"Could not resolve cross-reference": un defName que no existe (o necesita un mod). "XML error": un archivo roto. "Patch operation failed": un xpath con 0 aciertos (usa el probador de parches).'],
      ['If it only fails with your whole mod list, try **My whole mod list plus this mod** to find the clash.', 'Si solo falla con toda tu lista de mods, prueba **Toda mi lista de mods más este mod** para encontrar el choque.'],
    ], see: ['test-game', 'patches'] },

  { id: 'nothing-happens', cat: 'fix', icon: '🤔', tags: 'nothing happens rule not firing does not work no pasa nada regla no funciona',
    t: ['My rule or story does nothing in the game', 'Mi regla o historia no hace nada en el juego'],
    intro: ['Rules and stories run from your mod\'s Studio Events DLL. In dev mode they write what they do in the log.', 'Las reglas y las historias funcionan desde el DLL de Studio Events de tu mod. En modo desarrollador escriben en el registro lo que hacen.'],
    steps: [
      ['Make sure the DLL was built: [Check mod] or a test run builds it (look for 1.x/Assemblies/RMS_….dll).', 'Asegúrate de que el DLL se construyó: [Revisar mod] o una prueba lo construyen (busca 1.x/Assemblies/RMS_….dll).', '#btnCheck'],
      ['Run with **Dev mode on**. At load the log says "[Studio Events] … ready: rules on N things". 0 = the rule is not on anything.', 'Juega con **Modo desarrollador activado**. Al cargar, el registro dice "[Studio Events] … ready: rules on N things". 0 = la regla no está en nada.', 'ws:test #tDev'],
      ['Check the rule\'s conditions: chance, only colonists, at most (times), cooldown, needs a hediff, quality.', 'Revisa las condiciones de la regla: probabilidad, solo colonos, como mucho (veces), enfriamiento, necesita un hediff, calidad.'],
      ['Stories: "[Studio Stories] started …" and "n1 -> n2" lines show where it is. A story that starts "when the storyteller picks it" may take days: use dev mode\'s incident menu to start it.', 'Historias: las líneas "[Studio Stories] started …" y "n1 -> n2" muestran dónde va. Una historia que empieza "cuando el narrador la elige" puede tardar días: usa el menú de incidentes del modo desarrollador para lanzarla.'],
    ], see: ['rules', 'story'] },
);
