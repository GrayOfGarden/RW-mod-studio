// Guides library, part 7 (round R, 2026-12-25): vehicles, wearable helpers, missiles / pods / shuttles, jetpacks, machines,
// the stasis link, special hediffs with conditions, race gene pools, other languages for one def - and new steps on older
// guides (faction bases by chance and size, dragging on the mannequin, vampires and werewolves). Format: see guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'vehicles', cat: 'make', icon: '🚗', tags: 'vehicle car bike motorbike tank boat bicycle turret mortar fuel passenger driver vehículo coche moto tanque barca bicicleta torreta mortero combustible pasajero conductor',
    t: ['Vehicles: cars, bikes, tanks, boats', 'Vehículos: coches, motos, tanques, barcas'],
    intro: ['A vehicle is something its driver wears: it sets their speed, takes the hits meant for them, carries passengers and cargo inside and can have a turret. It works without any other mod.', 'Un vehículo es algo que su conductor lleva puesto: marca su velocidad, recibe los golpes dirigidos a él, lleva pasajeros y carga dentro y puede tener una torreta. Funciona sin ningún otro mod.'],
    steps: [
      ['[＋ Add] → **Vehicles and machines** → car, motorbike, bike with a turret, tank, boat or bicycle. Each comes with first pictures (redraw them in Art: _north / _east / _south, seen from above).', '[＋ Añadir] → **Vehículos y máquinas** → coche, moto, moto con torreta, tanque, barca o bicicleta. Cada uno trae dibujos iniciales (redibújalos en Arte: _north / _east / _south, vistos desde arriba).', 'add:vehicleCar'],
      ['**🚗 The vehicle** card: speed (people walk 4.6), seats for passengers, the rider shown on it or hidden by a roof, how often hits land on it and how much it ignores.', 'Tarjeta **🚗 El vehículo**: velocidad (la gente anda a 4.6), asientos para pasajeros, el conductor visible encima u oculto bajo un techo, cuántas veces le caen los golpes a él y cuánto ignora.'],
      ['**⛽ Its fuel**: which items fill it (any: chemfuel, wood, even extracted body parts), how much fuel each one gives, the tank size and how much it uses per cell. A bicycle has no fuel: it tires its rider instead.', '**⛽ Su combustible**: qué objetos lo llenan (cualquiera: quimiocombustible, madera, hasta órganos extraídos), cuánto da cada uno, el tamaño del depósito y cuánto gasta por casilla. La bicicleta no usa combustible: cansa al ciclista.'],
      ['**🎯 Its turret**: a gun (any weapon\'s shot) or mortar shells; how many people it needs to fire normally and how much slower it fires with fewer (0 = it can\'t). Mortar shells come from its own cargo or the crew\'s pockets; with several kinds, **Fire shells** asks which; **Autofire** picks at random.', '**🎯 Su torreta**: un arma (el disparo de cualquier arma) o proyectiles de mortero; cuánta gente necesita para disparar normal y cuánto más lento dispara con menos (0 = no puede). Los proyectiles vienen de su carga o de los bolsillos de la tripulación; con varios tipos, **Disparar proyectiles** pregunta cuál; **Disparo automático** elige al azar.'],
      ['In the game: right-click a parked vehicle → **Drive**, **Get in (passenger)**, **Refuel**, **Load shells**; right-click someone driving → **Ride with…**; buttons **Get out** and **Everyone out**. Haulers refuel parked vehicles by themselves.', 'En el juego: clic derecho en un vehículo aparcado → **Conducir**, **Subir (pasajero)**, **Repostar**, **Cargar proyectiles**; clic derecho en alguien conduciendo → **Ir con…**; botones **Bajar** y **Bajan todos**. Los porteadores repostan solos los vehículos aparcados.'],
      ['Boats: slow carried over land, fast on shallow water; right-click any water → **Sail here**: the boat goes afloat with its crew inside, sails over water nobody can walk and the driver wears it again at the shore.', 'Barcas: lentas llevadas por tierra, rápidas en agua poco profunda; clic derecho en cualquier agua → **Navegar aquí**: la barca flota con su tripulación dentro, navega por agua que nadie puede cruzar y el conductor la vuelve a llevar en la orilla.'],
    ], see: ['wearable-helpers', 'missiles-pods'] },
  { id: 'wearable-helpers', cat: 'make', icon: '♿', tags: 'wheelchair exoskeleton arms limbs prosthetic capacity moving manipulation comfort bed silla de ruedas exoesqueleto brazos capacidad movimiento manipulación comodidad cama',
    t: ['Wheelchairs, exoskeletons and extra arms', 'Sillas de ruedas, exoesqueletos y brazos extra'],
    intro: ['Things a pawn wears that raise a capacity by an amount but only up to a limit, like a wheelchair: moving +50 % but never above 80 % (79 % → 80 %, 5 % → 55 %, no legs → 50 %).', 'Cosas que un personaje lleva y que suben una capacidad una cantidad pero solo hasta un límite, como una silla de ruedas: movimiento +50 % pero nunca por encima del 80 % (79 % → 80 %, 5 % → 55 %, sin piernas → 50 %).'],
    steps: [
      ['[＋ Add] → **Vehicles and machines** → wheelchair, exoskeleton or extra arms.', '[＋ Añadir] → **Vehículos y máquinas** → silla de ruedas, exoesqueleto o brazos extra.', 'add:helperWheelchair'],
      ['**♿ Helps** card: each capacity (moving, manipulation, sight…) with how much it adds and up to where; comfort while worn ("feels like sitting"); taken off at bedtime and put on again on waking (it stays next to the bed: it is theirs).', 'Tarjeta **♿ Ayuda**: cada capacidad (movimiento, manipulación, vista…) con cuánto suma y hasta dónde; comodidad al llevarla ("se siente como estar sentado"); se quita al dormir y se vuelve a poner al despertar (se queda junto a la cama: es suya).'],
      ['Its boost hediff can carry more: melee blows (the extra arms have four), stats while worn (the exoskeleton carries 60 kg more).', 'Su hediff de ayuda puede llevar más: golpes cuerpo a cuerpo (los brazos extra tienen cuatro), estadísticas al llevarlo (el exoesqueleto carga 60 kg más).'],
      ['A downed patient can\'t put it on alone: select someone, right-click the patient → **Put … on**.', 'Un paciente en el suelo no puede ponérsela solo: selecciona a alguien, clic derecho en el paciente → **Poner … a**.'],
    ], see: ['vehicles'] },
  { id: 'missiles-pods', cat: 'make', icon: '🎯', tags: 'missile ballistic console launch pad transport pod shuttle world strike misil balístico consola plataforma cápsula transporte lanzadera mundo ataque',
    t: ['Missiles, transport pods and shuttles', 'Misiles, cápsulas de transporte y lanzaderas'],
    intro: ['Send things (or explosions) across the world map.', 'Envía cosas (o explosiones) por el mapa del mundo.'],
    steps: [
      ['**Ballistic missile**: [＋ Add] → **Vehicles and machines** → a console, a launch pad and the missile (made at the machining table). Haulers load the pad.', '**Misil balístico**: [＋ Añadir] → **Vehículos y máquinas** → una consola, una plataforma y el misil (se hace en la mesa de maquinaria). Los porteadores cargan la plataforma.', 'add:missileConsole'],
      ['In the game: **Launch a missile…** on the console → pick a place on the world map (and a cell when there is a map) → a colonist works the console → it flies there: a big explosion on a map, or on a settlement it may be destroyed and its faction gets angry. Its card: range, destroy chance, goodwill, launch time.', 'En el juego: **Lanzar un misil…** en la consola → elige un lugar en el mapa del mundo (y una casilla si hay mapa) → un colono usa la consola → vuela allí: una gran explosión en un mapa, o en un asentamiento puede quedar destruido y su facción se enfada. Su tarjeta: alcance, prob. de destruir, buena voluntad, tiempo de lanzamiento.'],
      ['**Transport pods** and the **pod launcher**: copies of the game\'s, ready to change. **Shuttle you fly**: a copy of Odyssey\'s passenger shuttle with its own ship def (needs Odyssey).', '**Cápsulas de transporte** y **lanzador**: copias de las del juego, listas para cambiar. **Lanzadera que pilotas**: copia de la lanzadera de pasajeros de Odyssey con su propia def de nave (necesita Odyssey).'],
    ], see: ['vehicles'] },
  { id: 'jetpack-powers', cat: 'make', icon: '🚀', tags: 'jetpack jump fly leap open sky roof power ability mochila cohete salto volar cielo abierto techo poder habilidad',
    t: ['Jetpacks and powers that move you', 'Mochilas cohete y poderes que te mueven'],
    intro: ['A jump that only works where the sky is open: no roof at the start, the landing or on the way. A template for any power that moves a pawn.', 'Un salto que solo funciona donde el cielo está abierto: sin techo al salir, al aterrizar ni en el camino. Una plantilla para cualquier poder que mueva a un personaje.'],
    steps: [
      ['[＋ Add] → **Vehicles and machines** → **Jetpack**. Worn on the belt; 5 charges of chemfuel.', '[＋ Añadir] → **Vehículos y máquinas** → **Mochila cohete**. Va en el cinturón; 5 cargas de quimiocombustible.', 'add:jetpack'],
      ['**🚀 The jump** card: range, open sky or not, warm-up, charges and what reloads them. Its flyer def (…Flyer) decides the landing: a blast, a stun on enemies around, a hediff on those near.', 'Tarjeta **🚀 El salto**: alcance, cielo abierto o no, preparación, cargas y con qué se recargan. Su def de vuelo (…Flyer) decide el aterrizaje: una explosión, aturdir a los enemigos cercanos, un hediff a los de alrededor.'],
    ], see: ['vehicles'] },
  { id: 'machines-operators', cat: 'make', icon: '⚙', tags: 'machine operator deep drill produce power work extractor máquina operario taladro producir electricidad trabajo extractor',
    t: ['Machines that make things with an operator', 'Máquinas que fabrican cosas con un operario'],
    intro: ['Like the deep drill: while it has power and someone works it, it makes your product.', 'Como el taladro profundo: mientras tiene electricidad y alguien la trabaja, fabrica tu producto.'],
    steps: [
      ['[＋ Add] → **Vehicles and machines** → **Machine that makes something**.', '[＋ Añadir] → **Vehículos y máquinas** → **Máquina que fabrica algo**.', 'add:machine'],
      ['**⚙ It makes** card: the product (any item), how many per batch, how much work, which skill the operator learns, power needed or not. Operators come from the mining work type.', 'Tarjeta **⚙ Fabrica**: el producto (cualquier objeto), cuántos por tanda, cuánto trabajo, qué habilidad aprende el operario, si necesita electricidad. Los operarios salen del trabajo de minería.'],
    ], see: ['vehicles'] },
  { id: 'stasis-link', cat: 'make', icon: '🛌', tags: 'stasis capsule remote robot link body mind skills drone estasis cápsula robot remoto enlace cuerpo mente habilidades dron',
    t: ['Stasis capsule and a remote robot', 'Cápsula de estasis y un robot remoto'],
    intro: ['A pawn sleeps in the capsule (time stops for them) and moves a robot that has no mind of its own: the same person in another body.', 'Un personaje duerme en la cápsula (el tiempo se para para él) y mueve un robot sin mente propia: la misma persona en otro cuerpo.'],
    steps: [
      ['[＋ Add] → **Vehicles and machines** → **Stasis capsule + remote robot**: the capsule, the robot race, its kind, robot bodies made at the machining table, "dormant" and "link shock".', '[＋ Añadir] → **Vehículos y máquinas** → **Cápsula de estasis + robot remoto**: la cápsula, la raza del robot, su tipo, cuerpos de robot hechos en la mesa de maquinaria, "latente" y "choque del enlace".', 'add:linkPod'],
      ['In the game: build a robot body (it stands up dormant), put a pawn in the capsule, **Link a robot…** and pick it. The robot gets the pawn\'s name, skills, backstories and traits; what the robot learns, the pawn learns. Without power, or with nobody inside, it lies dormant again.', 'En el juego: construye un cuerpo de robot (se levanta latente), mete a un personaje en la cápsula, **Enlazar un robot…** y elígelo. El robot recibe su nombre, habilidades, historias y rasgos; lo que aprende el robot lo aprende el personaje. Sin electricidad, o sin nadie dentro, vuelve a quedarse latente.'],
      ['Make the robot more robot-like with the species tools (no food, repair instead of healing…): the remote link only needs its "remote body" extension.', 'Haz el robot más robot con las herramientas de especies (sin comida, reparar en vez de curar…): el enlace solo necesita su extensión de "cuerpo remoto".'],
    ], see: ['species'] },
  { id: 'special-hediffs', cat: 'make', icon: '🕒', tags: 'special hediff conditions night day sunlight dark mood health pain gene trait combat condición noche día sol oscuridad ánimo salud dolor gen rasgo combate forma transformación',
    t: ['Special hediffs: on while… (any conditions)', 'Hediffs especiales: activos mientras… (cualquier condición)'],
    intro: ['A hediff that comes by itself while its conditions are true and goes after: a night form, a battle rage, a glow in the dark, a cold sleep…', 'Un hediff que llega solo mientras se cumplen sus condiciones y se va después: una forma nocturna, una furia de batalla, un brillo en la oscuridad, un sueño del frío…'],
    steps: [
      ['[＋ Add] → **Health and mind** → **Special hediff**.', '[＋ Añadir] → **Salud y mente** → **Hediff especial**.', 'add:specialHediff'],
      ['**🕒 When the pawn gets it**: who (people, animals, mechs, your colony, some races, xenotypes, genes, traits, with another hediff) and the conditions (all of them or any one; "not" turns one around): night, sunlight, dark, cold, mood, health, pain, a need, fighting, enemies near, alone, rain, season, age, asleep, in water, wears, carries, biome, a chance…', '**🕒 Cuándo lo recibe**: quién (gente, animales, mecanoides, tu colonia, unas razas, xenotipos, genes, rasgos, con otro hediff) y las condiciones (todas o cualquiera; "no" le da la vuelta a una): noche, sol, oscuridad, frío, ánimo, salud, dolor, una necesidad, luchando, enemigos cerca, solo, lluvia, estación, edad, dormido, en el agua, lleva puesto, lleva encima, bioma, una probabilidad…'],
      ['What it does is the hediff\'s own: stats and stages, a picture with **Draws on the body**, and **🎭 Hides parts of the pawn** (head, hair, beard, eyes, body) for a whole new look. Messages when it comes and goes, and how long it stays after.', 'Lo que hace es del propio hediff: estadísticas y etapas, una imagen con **Dibuja sobre el cuerpo**, y **🎭 Oculta partes del personaje** (cabeza, pelo, barba, ojos, cuerpo) para un aspecto nuevo. Mensajes al llegar y al irse, y cuánto se queda después.'],
      ['Behaviors use the same conditions: [＋ Add] → **Behavior** → when "these conditions…" → go indoors (or outdoors, flee…), and **they stop what they are doing for it**.', 'Los comportamientos usan las mismas condiciones: [＋ Añadir] → **Comportamiento** → cuando "estas condiciones…" → ir bajo techo (o fuera, huir…), y **dejan lo que están haciendo para ello**.'],
    ], see: ['species'] },
  { id: 'gene-pool', cat: 'make', icon: '🧬', tags: 'xenotype gene pool race babies inherit drift biotech xenotipo reserva genética raza bebés heredar biotech',
    t: ['A race gene pool (xenotypes)', 'Una reserva genética de raza (xenotipos)'],
    intro: ['Babies of your xenotype may be born with other genes of the race even when their parents don\'t carry them. Mixing with other races still drifts the genes away, as in Biotech.', 'Los bebés de tu xenotipo pueden nacer con otros genes de la raza aunque sus padres no los tengan. Mezclarse con otras razas sigue alejando los genes, como en Biotech.'],
    steps: [
      ['[＋ Add] → **Factions and people** → **Xenotype** (Biotech), then **🧬 Race gene pool** in its properties.', '[＋ Añadir] → **Facciones y gente** → **Xenotipo** (Biotech), luego **🧬 Reserva genética de la raza** en sus propiedades.', 'add:xenotype'],
      ['Add genes with a chance each, the most extra genes per baby, and whether they are germline (children inherit them) or xenogenes.', 'Añade genes con una probabilidad cada uno, el máximo de genes extra por bebé, y si son de línea germinal (los hijos los heredan) o xenogenes.'],
    ], see: ['species'] },
  { id: 'other-languages', cat: 'program', icon: '🌐', tags: 'language translation french german japanese russian chinese definjected idioma traducción francés alemán japonés ruso chino',
    t: ['One def in other languages', 'Una def en otros idiomas'],
    intro: ['Next to every def\'s name and description there is a 🌐 button: write its texts in any of the game\'s languages.', 'Junto al nombre y la descripción de cada def hay un botón 🌐: escribe sus textos en cualquiera de los idiomas del juego.'],
    steps: [
      ['Select a def, press **🌐**, pick a language: you see its English texts (name, description, job texts…) and a box for each.', 'Selecciona una def, pulsa **🌐**, elige un idioma: ves sus textos en inglés (nombre, descripción, textos de trabajo…) y una casilla para cada uno.'],
      ['**Save** writes Languages\\<language>\\DefInjected the game\'s way (the Translate tab shows the same files). The chips on top are the languages that already have some of its texts.', '**Guardar** escribe Languages\\<idioma>\\DefInjected como lo hace el juego (la pestaña Traducir muestra los mismos archivos). Las fichas de arriba son los idiomas que ya tienen alguno de sus textos.'],
    ], see: ['spanish-at-once'] },
);

// ---- new steps on older guides
(() => {
  const G = (id) => window.GUIDES.find(g => g.id === id);
  const add = (id, tags, steps) => { const g = G(id); if (!g) return; g.tags += ' ' + tags; g.steps.push(...steps); };
  add('procedural-places', 'chance size several random azar tamaño varios', [
    ['Give one faction to **several places**: each base picks one at random; the **chance** box (2 = twice as often) and the **size** box (30 or 30~40 cells, empty = the place\'s) are on the faction\'s chip.', 'Da una facción a **varios lugares**: cada base elige uno al azar; la casilla **prob.** (2 = el doble de veces) y la de **tamaño** (30 o 30~40 casillas, vacía = la del lugar) están en la ficha de la facción.'],
  ]);
  add('mannequin', 'drag move offset addon implant arrastrar mover desplazamiento añadido implante', [
    ['**Drag** a HAR addon or an implant on the big pawn to move it: its offset is saved for the side you see (front, back, side). Only your own species and your own hediffs can be moved.', '**Arrastra** un añadido HAR o un implante sobre el personaje grande para moverlo: su desplazamiento se guarda para el lado que ves (frente, espalda, lado). Solo se pueden mover tus especies y tus hediffs.'],
  ]);
  add('species', 'vampire shelter indoors werewolf wolf look vampiro refugio techo hombre lobo aspecto', [
    ['The **vampire** goes indoors by itself when the sun starts to burn it (a behavior with conditions that stops what it is doing); the **werewolf**\'s night form draws a wolf and hides the person.', 'El **vampiro** se mete bajo techo solo cuando el sol empieza a quemarlo (un comportamiento con condiciones que deja lo que está haciendo); la forma nocturna del **hombre lobo** dibuja un lobo y oculta a la persona.'],
  ]);
})();

// ---- activities together and more behavior actions (asked the same night)
window.GUIDES.push(
  { id: 'activities', cat: 'make', icon: '👫', tags: 'activity together date walk swim stargazing picnic dog lovers friends romance social actividad juntos cita paseo nadar estrellas pícnic perro pareja amigos romance social',
    t: ['Activities together: walks, swims, dates…', 'Actividades juntos: paseos, baños, citas…'],
    intro: ['Two pawns do something together - lovers, friends, family, any colonists, or a pawn and their animal - and both remember it.', 'Dos personajes hacen algo juntos - pareja, amigos, familia, cualquier colono, o un personaje y su animal - y los dos lo recuerdan.'],
    steps: [
      ['[＋ Add] → **Minds and society** → a walk together, a swim, stargazing (lovers), a picnic, walking an animal.', '[＋ Añadir] → **Mentes y sociedad** → un paseo juntos, un baño, mirar las estrellas (pareja), un pícnic, pasear un animal.', 'add:activityWalk'],
      ['**👫 The activity** card: who, only in free time or not, how often, whether the other can say no (more likely yes with a higher opinion), and the conditions (by day, not raining, warm…).', 'Tarjeta **👫 La actividad**: quién, solo en tiempo libre o no, cada cuánto, si el otro puede decir que no (más fácil que sí con más opinión), y las condiciones (de día, sin lluvia, con calor…).'],
      ['**The steps, in order**: walk together to a place (outdoors, the water, a building), wander, swim, sit together, talk, look at the sky, stay there - each with its time. ↑ moves a step up.', '**Los pasos, en orden**: caminar juntos hasta un sitio (fuera, el agua, un edificio), deambular, nadar, sentarse juntos, hablar, mirar el cielo, quedarse ahí - cada uno con su tiempo. ↑ sube un paso.'],
      ['**What it gives**: recreation while it lasts, a memory for both (mood and opinion of each other), a hediff, a chance of a romantic moment or a fight at the end.', '**Lo que da**: ocio mientras dura, un recuerdo para los dos (ánimo y opinión del otro), un hediff, una probabilidad de momento romántico o de pelea al final.'],
      ['In the game they invite each other by themselves; you can order it too: select a colonist, right-click the other → the activity.', 'En el juego se invitan solos; también puedes ordenarlo: selecciona un colono, clic derecho en el otro → la actividad.'],
    ], see: ['special-hediffs'] },
);
(() => {
  const g = window.GUIDES.find(x => x.id === 'special-hediffs');
  if (g) { g.tags += ' sleep sit chair talk swim dark home mental state pick up leave dormir sentarse silla hablar nadar oscuridad casa estado mental recoger irse'; g.steps.push(['Behavior actions: go outdoors / indoors, go to a building, eat an item, attack, flee, wander, stay still, sleep, sit on a chair, go to someone (lover, friend, family, any colonist, an animal) and stay, talk to someone, go to the water, hide in the dark, go back home, a mental state, pick up an item, leave the map.', 'Acciones de comportamiento: salir / entrar, ir a un edificio, comer un objeto, atacar, huir, deambular, quedarse quieto, dormir, sentarse en una silla, ir con alguien (pareja, amigo, familia, cualquier colono, un animal) y quedarse, hablar con alguien, ir al agua, esconderse en la oscuridad, volver a casa, un estado mental, recoger un objeto, irse del mapa.']); }
})();
