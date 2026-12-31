// Guides library, part 4: menus and tabs, robots, Architect sections, the tech tree. Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'main-tab', cat: 'program', icon: '📋', tags: 'tab main button bottom bar menu window list table pestaña botón barra menú ventana lista tabla',
    t: ['Your own main tab (like Animals)', 'Tu propia pestaña principal (como Animales)'],
    intro: ['A new button in the bottom bar that opens your window: a list of anything with columns and buttons, or a table with the game\'s columns.', 'Un botón nuevo en la barra de abajo que abre tu ventana: una lista de cualquier cosa con columnas y botones, o una tabla con las columnas del juego.'],
    steps: [
      ['[＋ Add] → **Menus and tabs** → **Main tab: a list** (anything, with buttons and modes) or **Main tab: a table like Animals**.', '[＋ Añadir] → **Menús y pestañas** → **Pestaña principal: una lista** (cualquier cosa, con botones y modos) o **Pestaña principal: una tabla como Animales**.', 'add:mainTabList'],
      ['The button: its place in the bar (order), an icon, a key (F1…F12), small (icon only).', 'El botón: su lugar en la barra (orden), un icono, una tecla (F1…F12), pequeño (solo icono).', 'ws:overview #ovSide'],
      ['**What it lists**: things you choose (robots, buildings, items), colonists, the colony\'s animals or mechs, prisoners, slaves, guests, wild animals, enemies. Filter by race, kind or a hediff.', '**Qué lista**: cosas que eliges (robots, edificios, objetos), colonos, los animales o mecanoides de la colonia, prisioneros, esclavos, invitados, animales salvajes, enemigos. Filtra por raza, tipo o un hediff.'],
      ['A list: [＋ Column] (health, a stat, fuel, power, a need, a hediff, mode, quality, where), titles, widths, order.', 'Una lista: [＋ Columna] (salud, una estadística, combustible, energía, una necesidad, un hediff, modo, calidad, dónde), títulos, anchos, orden.'],
      ['Buttons on every row: each runs the rules "When a button of its tab is pressed" of that row\'s thing. [＋ Make the rule…] makes it for you on your thing.', 'Botones en cada fila: cada uno ejecuta las reglas "Cuando se pulsa un botón de su pestaña" de la cosa de esa fila. [＋ Crear la regla…] la crea por ti en tu cosa.'],
      ['A table: open its table and add any of the game\'s columns (name, gender, age, master, medical care, areas, bonds, needs, work…).', 'Una tabla: abre su tabla y añade cualquier columna del juego (nombre, sexo, edad, amo, cuidado médico, zonas, vínculos, necesidades, trabajo…).'],
    ], see: ['robot', 'rules'] },

  { id: 'robot', cat: 'creatures', icon: '🤖', tags: 'robot drone unit machine not pawn control modes move send robot dron unidad máquina controlar modos mover enviar',
    t: ['Robots and units that are not pawns', 'Robots y unidades que no son personajes'],
    intro: ['A unit you build (a drone, a turret, a golem, a totem) that is not a pawn or an animal: it has modes, buttons, can be sent somewhere, and has its own tab and Architect section.', 'Una unidad que construyes (un dron, una torreta, un gólem, un tótem) que no es un personaje ni un animal: tiene modos, botones, se puede enviar a un sitio, y tiene su propia pestaña y sección del Arquitecto.'],
    steps: [
      ['[＋ Add] → **Menus and tabs** → **Robot / unit**. You get the unit, its tab and its Architect section.', '[＋ Añadir] → **Menús y pestañas** → **Robot / unidad**. Recibes la unidad, su pestaña y su sección del Arquitecto.', 'add:robotUnit'],
      ['Its **modes** (Idle, Guard…), **buttons** (Scan, Self-destruct…) and how fast it moves (cells per second; 0 = it doesn\'t move).', 'Sus **modos** (Idle, Guard…), **botones** (Scan, Self-destruct…) y lo rápido que se mueve (celdas por segundo; 0 = no se mueve).', 'ws:overview #ovSide'],
      ['What a button does: its rule "When a button of its tab is pressed" with that button name, and any actions (explode, spawn, heal around, shoot, a message…).', 'Lo que hace un botón: su regla "Cuando se pulsa un botón de su pestaña" con ese nombre de botón, y cualquier acción (explotar, crear cosas, curar alrededor, disparar, un mensaje…).'],
      ['Modes: a rule can work **only in mode** Guard (for example "now and then, in Guard mode: shoot the nearest enemy"). Button "mode:Guard" runs when the mode changes; "arrived" when it gets where you sent it.', 'Modos: una regla puede funcionar **solo en el modo** Guard (por ejemplo "de vez en cuando, en modo Guard: disparar al enemigo más cercano"). El botón "mode:Guard" se ejecuta al cambiar de modo; "arrived" al llegar adonde lo enviaste.'],
      ['In the game: select the unit to see its buttons, mode and "Send to…", or use its tab at the bottom to see all of them.', 'En el juego: selecciona la unidad para ver sus botones, su modo y "Enviar a…", o usa su pestaña de abajo para verlas todas.'],
    ], see: ['main-tab', 'architect', 'rules'] },

  { id: 'architect', cat: 'program', icon: '🧰', tags: 'architect menu section designation category build arquitecto menú sección categoría construir',
    t: ['A new section in the Architect menu', 'Una sección nueva en el menú Arquitecto'],
    intro: ['Group your buildings in their own Architect section.', 'Agrupa tus edificios en su propia sección del Arquitecto.'],
    steps: [
      ['[＋ Add] → **Menus and tabs** → **Architect section**. Give it a name and an order (where it appears in the list).', '[＋ Añadir] → **Menús y pestañas** → **Sección del Arquitecto**. Dale un nombre y un orden (dónde aparece en la lista).', 'add:architectSection'],
      ['On each building: **Built from the menu** → the Architect section field → pick yours.', 'En cada edificio: **Se construye desde el menú** → el campo de sección del Arquitecto → elige la tuya.', 'ws:overview #ovSide'],
    ], see: ['make-building', 'robot'] },

  { id: 'tech-tree', cat: 'make', icon: '🔬', tags: 'research tech tree lock unlock prerequisite tab investigación árbol tecnológico bloquear desbloquear requisito pestaña',
    t: ['Tech tree: lock things behind research', 'Árbol tecnológico: bloquear cosas tras una investigación'],
    intro: ['Lock your things behind your own research or the game\'s, and lock the game\'s things behind yours.', 'Bloquea tus cosas tras tu propia investigación o la del juego, y bloquea cosas del juego tras la tuya.'],
    steps: [
      ['Your own research: [＋ Add] → **Knowledge and style** → **Research project** (cost, tech level, what it needs first). Place it in the tree in [Research].', 'Tu propia investigación: [＋ Añadir] → **Conocimiento y estilo** → **Proyecto de investigación** (coste, nivel tecnológico, lo que necesita antes). Colócalo en el árbol en [Investigación].', 'add:research'],
      ['Its panel shows **What it unlocks** (everything in the game and mods that needs it).', 'Su panel muestra **Lo que desbloquea** (todo lo del juego y los mods que lo necesita).', 'ws:overview #ovSide'],
      ['[＋ Lock one of my things behind it]: the right field is written for you (built buildings, crafted things, plants to sow, recipes, floors).', '[＋ Bloquear una de mis cosas tras ella]: se escribe el campo correcto por ti (edificios, cosas fabricadas, plantas para sembrar, recetas, suelos).'],
      ['[＋ Lock a thing of the game or a mod behind it]: a patch that adds your research to it (or replaces the one it had).', '[＋ Bloquear una cosa del juego o de un mod tras ella]: un parche que le añade tu investigación (o reemplaza la que tenía).'],
      ['Put your thing into an existing research: on the thing, **Locked behind research** → [＋ Needs a research…] → any research of the game, a DLC, a mod, or a new one.', 'Pon tu cosa en una investigación existente: en la cosa, **Bloqueado tras una investigación** → [＋ Necesita una investigación…] → cualquier investigación del juego, de un DLC, de un mod, o una nueva.'],
      ['Your own page in the research screen: [＋ Add] → **Research tab**, then set the **tab** field of your projects.', 'Tu propia página en la pantalla de investigación: [＋ Añadir] → **Pestaña de investigación**, y luego pon el campo **tab** de tus proyectos.', 'add:researchTab'],
    ], see: ['research-tab', 'patches'] },

  { id: 'inspect-tab', cat: 'creatures', icon: '🗒', tags: 'inspect tab pawn animal menu health needs bio itab pestaña personaje animal menú salud necesidades',
    t: ['A new tab on pawns and animals (like Health or Needs)', 'Una pestaña nueva en personajes y animales (como Salud o Necesidades)'],
    intro: ['When you select a pawn, an animal or a thing, the tabs at the bottom left (Health, Needs, Gear…). Mods add their own: now you can too.', 'Al seleccionar un personaje, un animal o una cosa, salen las pestañas de abajo a la izquierda (Salud, Necesidades, Equipo…). Los mods añaden las suyas: ahora tú también.'],
    steps: [
      ['[＋ Add] → **Menus and tabs** → **Tab on pawns / animals / things**.', '[＋ Añadir] → **Menús y pestañas** → **Pestaña en personajes / animales / cosas**.', 'add:inspectTab'],
      ['**Who gets this tab**: every person, every animal, every mech, and/or the races or things you list. Only the colony\'s, or only with a hediff, if you want.', '**Quién tiene esta pestaña**: todas las personas, todos los animales, todos los mecanoides, y/o las razas o cosas que listes. Solo los de la colonia, o solo con un hediff, si quieres.', 'ws:overview #ovSide'],
      ['**What it shows**: a text ({PAWN} = its name) and rows: health, a stat, a need, a hediff, mode, quality…', '**Qué muestra**: un texto ({PAWN} = su nombre) y filas: salud, una estadística, una necesidad, un hediff, modo, calidad…'],
      ['**Buttons**: write a name; its rule appears in **Studio Events** below ("When the button … is pressed"). Add the actions: they happen to the selected pawn or thing.', '**Botones**: escribe un nombre; su regla aparece en **Studio Events** abajo ("Cuando se pulsa el botón …"). Añade las acciones: le pasan al personaje o cosa seleccionada.'],
      ['Up to 12 tabs per mod.', 'Hasta 12 pestañas por mod.'],
    ], see: ['main-tab', 'rules'] },

  { id: 'transform-picture', cat: 'program', icon: '✨', tags: 'transform picture photo convert pixel art style outline colors palette resize transformar imagen foto convertir estilo contorno colores paleta',
    t: ['Turn any picture into a game picture', 'Convertir cualquier imagen en una imagen del juego'],
    intro: ['Start from a photo or a drawing you found and make it look like the game: smaller, fewer colours, more contrast, an outline.', 'Empieza desde una foto o un dibujo que encontraste y haz que parezca del juego: más pequeña, menos colores, más contraste, un contorno.'],
    steps: [
      ['In [Art], click [✨ Transform a picture].', 'En [Arte], haz clic en [✨ Transformar una imagen].', 'ws:art [data-a=fx]'],
      ['Pick the picture: [📂 From a file…], [📋 From the clipboard] or [🖼 The current picture].', 'Elige la imagen: [📂 Desde un archivo…], [📋 Desde el portapapeles] o [🖼 La imagen actual].'],
      ['Start from a preset (RimWorld item 64, Pixel art 32, Cartoon, Retro…) and change what you like: every change shows at once on the right.', 'Empieza desde un modelo (Objeto RimWorld 64, Pixel art 32, Dibujo animado, Retro…) y cambia lo que quieras: cada cambio se ve al momento a la derecha.'],
      ['Size and how it gets smaller (smooth, sharp, pixel art); background removal and trim; brightness, contrast, saturation, hue.', 'Tamaño y cómo se reduce (suave, nítido, pixel art); quitar el fondo y recortar; brillo, contraste, saturación, tono.'],
      ['Colours: automatic (how many) or a palette, with or without dithering; clean stray pixels; lines between colour areas; an outline (black, or a darker shade of the colour beside it).', 'Colores: automáticos (cuántos) o una paleta, con o sin tramado; limpiar píxeles sueltos; líneas entre zonas de color; un contorno (negro, o un tono más oscuro del color de al lado).'],
      ['[Open as a new picture] or [Add as a layer], then retouch it by hand and export it.', '[Abrir como imagen nueva] o [Añadir como capa], y luego retócala a mano y expórtala.'],
    ], see: ['art'] },

  { id: 'animal-genes', cat: 'creatures', icon: '🧬', tags: 'genes inherit breeding animal yield speed size percent compare herencia cría animal rendimiento velocidad tamaño porcentaje comparar',
    t: ['Animal genes: values that babies inherit', 'Genes de animales: valores que heredan las crías'],
    intro: ['Like the animal genetics mods: every animal gets values (butcher yield, milk and wool, speed, strength…) as percentages, babies inherit them from their parents, and a tab compares every animal on the map.', 'Como los mods de genética animal: cada animal recibe valores (rendimiento de carne, leche y lana, velocidad, fuerza…) en porcentaje, las crías los heredan de sus padres y una pestaña compara todos los animales del mapa.'],
    steps: [
      ['[＋ Add] → **Creatures** → **Animal genes**. You get the values, a genes tab on every animal and a main tab to compare them.', '[＋ Añadir] → **Criaturas** → **Genes de animales**. Recibes los valores, una pestaña de genes en cada animal y una pestaña principal para compararlos.', 'add:animalGenes'],
      ['**Who has these values**: every animal (or people, mechs, or only some races). No animal has to be edited: the game gets them when it starts.', '**Quién tiene estos valores**: todos los animales (o personas, mecanoides, o solo algunas razas). No hay que editar ningún animal: el juego los recibe al empezar.', 'ws:overview #ovSide'],
      ['Each value: a name, what it changes (any stat like MeatAmount or MoveSpeed, or milk / wool / eggs), its range (0.8 to 1.2 = 80% to 120%), inherited or not, and the mutation.', 'Cada valor: un nombre, qué cambia (cualquier estadística como MeatAmount o MoveSpeed, o leche / lana / huevos), su rango (0.8 a 1.2 = 80% a 120%), si se hereda o no, y la mutación.'],
      ['Animals already alive get a random value (the middle is common, the ends rare). Babies get the average of their parents plus a small mutation: breed the best ones!', 'Los animales que ya viven reciben un valor al azar (el centro es común, los extremos raros). Las crías reciben la media de sus padres más una pequeña mutación: ¡cría a los mejores!'],
      ['The comparing tab lists every animal on the map with its values; click a column to sort. Add more columns with the kind **an inherited value**.', 'La pestaña de comparar lista todos los animales del mapa con sus valores; haz clic en una columna para ordenar. Añade más columnas con el tipo **un valor heredado**.'],
    ], see: ['inspect-tab', 'main-tab', 'make-animal'] },

  { id: 'body-part-for-all', cat: 'creatures', icon: '❤️', tags: 'body part everyone all pawns animals mammals gland horn produce collect milk birth treatment parte cuerpo todos mamíferos glándula cuerno producir recoger leche parto tratamiento',
    t: ['A new body part for everyone (and what it produces)', 'Una parte del cuerpo nueva para todos (y lo que produce)'],
    intro: ['Some mods give every pawn or animal a new body part (a gland, horns, gills…) that changes with age or events and can produce something. Example: a milk gland that produces after giving birth.', 'Algunos mods dan a cada personaje o animal una parte nueva (una glándula, cuernos, branquias…) que cambia con la edad o los sucesos y puede producir algo. Ejemplo: una glándula de leche que produce tras dar a luz.'],
    steps: [
      ['[＋ Add] → **Creatures** → **A body part for everyone**. You get the part kind, the "producing" hediff, the collect job and the handlers\' work.', '[＋ Añadir] → **Criaturas** → **Una parte del cuerpo para todos**. Recibes el tipo de parte, el hediff "produciendo", el trabajo de recoger y el trabajo de los cuidadores.', 'add:bodyPartForAll'],
      ['**Who gets it**: people, animals that give birth (not birds, reptiles or egg layers), every animal, plus or minus races. Mechs and insects never.', '**Quién la recibe**: personas, animales que dan a luz (no aves, reptiles ni los que ponen huevos), todos los animales, más o menos razas. Nunca mecanoides ni insectos.', 'ws:overview #ovSide'],
      ['Its rules decide how it changes: **it gets the part**, **it grows up**, **it gives birth**, **now and then** — with **only men / women** — and actions like giving or removing a hediff on this part.', 'Sus reglas deciden cómo cambia: **recibe la parte**, **crece**, **da a luz**, **de vez en cuando** — con **solo hombres / mujeres** — y acciones como dar o quitar un hediff en esta parte.'],
      ['**What it produces**: the item, how much, days to fill, and which hediff it needs (e.g. "producing"). The pawn can collect its own, others can (right click on the pawn), and handlers collect from animals by themselves.', '**Qué produce**: el objeto, cuánto, días para llenarse y qué hediff necesita (p. ej. "produciendo"). El personaje puede recoger lo suyo, otros pueden (clic derecho sobre el personaje) y los cuidadores lo recogen solos de los animales.'],
      ['[＋ A treatment that starts it] makes a surgery that gives that hediff, for those who don\'t produce yet.', '[＋ Un tratamiento que lo empieza] crea una cirugía que da ese hediff, para quienes aún no producen.'],
    ], see: ['body-editor', 'animal-genes', 'rules'] },
);
