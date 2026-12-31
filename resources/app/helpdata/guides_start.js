// Guides library, part 1: "Start here" and "Using the program". Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  // ======================================================== START HERE
  { id: 'first-mod', cat: 'start', icon: '🚀', tags: 'start begin first new project mod empezar primero nuevo proyecto',
    t: ['Your first mod in 10 minutes', 'Tu primer mod en 10 minutos'],
    intro: ['You will make a mod with one new sword, give it a picture, check it and try it in RimWorld.', 'Vas a hacer un mod con una espada nueva, darle una imagen, revisarlo y probarlo en RimWorld.'],
    steps: [
      ['Go to [Home]. Write a **Mod name** and an **Author**. Leave **Game versions** as they are (1.6 and/or 1.7).', 'Ve a [Inicio]. Escribe un **Nombre del mod** y un **Autor**. Deja las **Versiones del juego** como están (1.6 y/o 1.7).', 'ws:home #hName'],
      ['Click the **Blank mod** card. The program makes the folders and About.xml and opens the [Overview].', 'Haz clic en la tarjeta **Mod en blanco**. El programa crea las carpetas y About.xml y abre la [Vista general].', 'ws:home #hTemplates'],
      ['Click [＋ Add] → **Weapons** → **Melee weapon**. Write its name (for example "bone sword") and click [Create].', 'Haz clic en [＋ Añadir] → **Armas** → **Arma cuerpo a cuerpo**. Escribe su nombre (por ejemplo "espada de hueso") y haz clic en [Crear].', 'ws:overview #ovAdd'],
      ['On the right you see its panel. Change the **damage** or the **cooldown** if you want. Every field has a "?" with an example.', 'A la derecha ves su panel. Cambia el **daño** o el **tiempo entre golpes** si quieres. Cada campo tiene un "?" con un ejemplo.', 'ws:overview #ovSide'],
      ['Under **Picture**, click [Choose a PNG…] for your own picture, or [Draw it in Art] to draw one. Without a picture it uses the game\'s.', 'En **Imagen**, haz clic en [Elegir un PNG…] para tu propia imagen, o en [Dibujarla en Arte] para dibujar una. Sin imagen usa la del juego.', 'ws:overview #ovSide'],
      ['Click [Check mod] at the top. Green = no problems. Red = read the Problems list (click a problem to go there).', 'Haz clic en [Revisar mod] arriba. Verde = sin problemas. Rojo = lee la lista de Problemas (haz clic en un problema para ir allí).', '#btnCheck'],
      ['Open the [Test] tab and click [▶ Start test run] in **3. Test run in RimWorld**. The game opens with its own saves and mod list: yours are not touched.', 'Abre la pestaña [Prueba] y haz clic en [▶ Empezar la prueba] en **3. Prueba en RimWorld**. El juego se abre con sus propias partidas y lista de mods: las tuyas no se tocan.', 'ws:test #tStart'],
      ['In the game, start a quick test map (dev mode is on): your sword can be spawned with the dev tools ("Spawn thing").', 'En el juego, empieza un mapa de prueba rápido (el modo desarrollador está activado): puedes crear tu espada con las herramientas de desarrollo ("Spawn thing").'],
      ['Close the game. In [Test], the log part shows the errors of your mod first ([Read again] reads it again).', 'Cierra el juego. En [Prueba], la parte del registro muestra primero los errores de tu mod ([Leer otra vez] lo vuelve a leer).', 'ws:test #tReadLog'],
    ], see: ['tour', 'test-game', 'make-melee'] },

  { id: 'tour', cat: 'start', icon: '🧭', tags: 'tabs window tour where pestañas ventana dónde',
    t: ['A tour of the window', 'Un paseo por la ventana'],
    intro: ['The tabs at the top are workspaces. They open when you start a mod or open one. You can use most of them without writing XML.', 'Las pestañas de arriba son espacios de trabajo. Se abren cuando empiezas un mod o abres uno. Puedes usar casi todas sin escribir XML.'],
    steps: [
      ['[Home]: make a project, open a recent one, or start from a copy of an installed mod.', '[Inicio]: crea un proyecto, abre uno reciente o empieza desde una copia de un mod instalado.', 'ws:home'],
      ['[Overview]: every thing of your mod as a card, with lines for what uses what. Click a card to edit it on the right; double click opens its XML.', '[Vista general]: cada cosa de tu mod como una tarjeta, con líneas de qué usa qué. Haz clic en una tarjeta para editarla a la derecha; doble clic abre su XML.', 'ws:overview #ovCards'],
      ['[Script]: the files, the XML editor (with a Form view), the Library of the game, the Problems list and Pip.', '[Código]: los archivos, el editor XML (con vista de Formulario), la Biblioteca del juego, la lista de Problemas y Pip.', 'ws:script'],
      ['[Art] and [Animation]: draw pictures and animations. [Textures]: make textures from steps (noise, colours, patterns).', '[Arte] y [Animación]: dibuja imágenes y animaciones. [Texturas]: crea texturas con pasos (ruido, colores, patrones).', 'ws:art'],
      ['[Formulas]: how the game calculates things (damage, prices, speed). [Balance]: your things next to the game\'s, to see if they are too strong.', '[Fórmulas]: cómo calcula el juego las cosas (daño, precios, velocidad). [Equilibrio]: tus cosas junto a las del juego, para ver si son demasiado fuertes.', 'ws:balance'],
      ['[Research]: the research tree, yours and the game\'s. [Stories]: events and quests as a graph of nodes.', '[Investigación]: el árbol de investigación, el tuyo y el del juego. [Historias]: eventos y misiones como un grafo de nodos.', 'ws:research'],
      ['[Preview]: how your things look in the game (turn them, change material and floor). [Test]: check, export and try in RimWorld.', '[Vista previa]: cómo se ven tus cosas en el juego (gíralas, cambia material y suelo). [Prueba]: revisar, exportar y probar en RimWorld.', 'ws:preview'],
      ['[📖 Guides]: this library. Search for anything you want to make.', '[📖 Guías]: esta biblioteca. Busca cualquier cosa que quieras hacer.', 'ws:guides #gdSearch'],
      ['Top right: [Save], [Check mod], [Copy to game], the **Game version** you are working on, and EN / ES.', 'Arriba a la derecha: [Guardar], [Revisar mod], [Copiar al juego], la **versión del juego** en la que trabajas, y EN / ES.', '#selVersion'],
    ], see: ['first-mod', 'pip'] },

  { id: 'pip', cat: 'start', icon: '💡', tags: 'pip help light errors problems questions ayuda luz errores problemas preguntas',
    t: ['Pip, the light and the problems', 'Pip, la luz y los problemas'],
    intro: ['Pip is the helper on the right of [Script]. It checks your files while you write.', 'Pip es el ayudante a la derecha de [Código]. Revisa tus archivos mientras escribes.'],
    steps: [
      ['The light: **green** = no problems, **yellow** = warnings (it works but something looks odd), **red** = errors (the game will complain).', 'La luz: **verde** = sin problemas, **amarillo** = avisos (funciona pero algo parece raro), **rojo** = errores (el juego se quejará).', 'ws:script #pipLight'],
      ['Put the cursor on an underlined word: Pip says what is wrong and **how to fix it**. Many have a quick fix (the light bulb, or Ctrl+.).', 'Pon el cursor sobre una palabra subrayada: Pip dice qué está mal y **cómo arreglarlo**. Muchos tienen un arreglo rápido (la bombilla, o Ctrl+.).', 'ws:script #pipNow'],
      ['The **Problems** list at the bottom has every problem of the open file. Click one to jump there.', 'La lista de **Problemas** de abajo tiene todos los problemas del archivo abierto. Haz clic en uno para saltar allí.', 'ws:script #problems'],
      ['Ask Pip: write a question in the box ("how do I make a gun?"). It answers from the guide and lists guides from this library.', 'Pregunta a Pip: escribe una pregunta en la caja ("¿cómo hago un arma de fuego?"). Responde desde la guía y lista guías de esta biblioteca.', 'ws:script #qaSearch'],
      ['[Check mod] checks every file of the mod at once.', '[Revisar mod] revisa todos los archivos del mod a la vez.', '#btnCheck'],
    ], see: ['errors-red', 'script'] },

  { id: 'versions', cat: 'start', icon: '🔢', tags: 'version 1.6 1.7 both folders versión ambas carpetas',
    t: ['Game versions: 1.6, 1.7 or both', 'Versiones del juego: 1.6, 1.7 o ambas'],
    intro: ['A mod can work in several versions of RimWorld. Each version can have its own folder of files.', 'Un mod puede funcionar en varias versiones de RimWorld. Cada versión puede tener su propia carpeta de archivos.'],
    steps: [
      ['When you make a project, tick the versions under **Game versions**. They go into About.xml (supportedVersions).', 'Al crear un proyecto, marca las versiones en **Versiones del juego**. Van a About.xml (supportedVersions).', 'ws:home #hV17'],
      ['The **Game version** list at the top says which version the checks use (fields and defs that exist in that version).', 'La lista de **versión del juego** de arriba dice qué versión usan las revisiones (campos y defs que existen en esa versión).', '#selVersion'],
      ['Files that are the same for every version go in the main folders (Defs, Textures…). Files only for one version go in its folder (1.6/, 1.7/), listed in LoadFolders.xml.', 'Los archivos iguales para todas las versiones van en las carpetas principales (Defs, Textures…). Los de una sola versión van en su carpeta (1.6/, 1.7/), listadas en LoadFolders.xml.'],
      ['Code (the Studio Events DLL) is built for each version on its own: 1.6/Assemblies and 1.7/Assemblies.', 'El código (el DLL de Studio Events) se construye para cada versión por separado: 1.6/Assemblies y 1.7/Assemblies.'],
    ], see: ['first-mod', 'update-mod'] },

  { id: 'test-game', cat: 'start', icon: '🎮', tags: 'test try game play log copy probar juego jugar registro copiar',
    t: ['Trying your mod in the real game', 'Probar tu mod en el juego real'],
    intro: ['Two ways: a safe test run (its own saves and mod list), or copy the mod into the game\'s Mods folder.', 'Dos formas: una prueba segura (sus propias partidas y lista de mods), o copiar el mod a la carpeta Mods del juego.'],
    steps: [
      ['[Test] → **1. Check the whole mod** → [Check now]. Fix the errors first.', '[Prueba] → **1. Revisar todo el mod** → [Revisar ahora]. Arregla los errores primero.', 'ws:test #tCheck'],
      ['**3. Test run in RimWorld**: choose **Only my mod and what it needs** (fast) or **My whole mod list plus this mod** (finds clashes), tick **Go straight to a small test map** and **Dev mode on**, then [▶ Start test run].', '**3. Prueba en RimWorld**: elige **Solo mi mod y lo que necesita** (rápido) o **Toda mi lista de mods más este mod** (encuentra choques), marca **Ir directo a un mapa de prueba pequeño** y **Modo desarrollador activado**, y luego [▶ Empezar la prueba].', 'ws:test #tStart'],
      ['Play a little. In dev mode the debug actions menu can spawn your things, give hediffs, start incidents…', 'Juega un poco. En modo desarrollador el menú de acciones de depuración puede crear tus cosas, dar hediffs, lanzar incidentes…'],
      ['Close the game ([■ Close the game] or normally). The log part lists the errors of your mod first; [Read again] reads it again.', 'Cierra el juego ([■ Cerrar el juego] o normalmente). La parte del registro lista primero los errores de tu mod; [Leer otra vez] lo vuelve a leer.', 'ws:test #tReadLog'],
      ['Or use [Copy to game] (top): it puts the mod in RimWorld/Mods (work files like Art/ stay behind) so you can play it normally.', 'O usa [Copiar al juego] (arriba): pone el mod en RimWorld/Mods (los archivos de trabajo como Art/ se quedan) para jugarlo normalmente.', '#btnCopyGame'],
    ], see: ['errors-game', 'export'] },

  // ======================================================== USING THE PROGRAM
  { id: 'overview', cat: 'program', icon: '🗂', tags: 'overview cards links folders vista general tarjetas enlaces carpetas',
    t: ['The Overview: cards, links and folders', 'La Vista general: tarjetas, enlaces y carpetas'],
    intro: ['Every def (thing) of your mod is a card. Lines show what points at what.', 'Cada def (cosa) de tu mod es una tarjeta. Las líneas muestran qué apunta a qué.'],
    steps: [
      ['Cards are grouped by kind (Weapons, Apparel, Health conditions…). A red ✖ means that def has errors.', 'Las tarjetas se agrupan por tipo (Armas, Ropa, Estados de salud…). Una ✖ roja significa que esa def tiene errores.', 'ws:overview #ovCards'],
      ['Move the mouse over a card: its links light up. **→** = what it uses, **←** = what uses it.', 'Pasa el ratón sobre una tarjeta: sus enlaces se iluminan. **→** = lo que usa, **←** = lo que la usa.', 'ws:overview #ovLines'],
      ['Click a card to edit it on the right. Double click opens its XML in [Script].', 'Haz clic en una tarjeta para editarla a la derecha. Doble clic abre su XML en [Código].'],
      ['[＋ Folder] makes your own folder. Drag cards into it; drag a card back onto a kind column to take it out.', '[＋ Carpeta] crea tu propia carpeta. Arrastra tarjetas dentro; arrastra una tarjeta a una columna de tipo para sacarla.', 'ws:overview #ovFolder'],
      ['Folder title: double click to rename, ◀ ▶ to move it, × to delete it (the cards go back to their kinds). Folders are only for you: they are not copied to the game.', 'Título de la carpeta: doble clic para renombrar, ◀ ▶ para moverla, × para borrarla (las tarjetas vuelven a sus tipos). Las carpetas son solo para ti: no se copian al juego.'],
    ], see: ['builder', 'undo-backups', 'find-things', 'addon'] },

  { id: 'builder', cat: 'program', icon: '➕', tags: 'add create panel properties events add caps añadir crear panel propiedades',
    t: ['"＋ Add" and the properties panel', '"＋ Añadir" y el panel de propiedades'],
    intro: ['You can make almost anything without writing XML: pick a kind, then add properties and events.', 'Puedes hacer casi cualquier cosa sin escribir XML: elige un tipo y luego añade propiedades y eventos.'],
    steps: [
      ['[＋ Add] opens the menu: Weapons, Apparel, Buildings, Items, Food and plants, Materials, Creatures, Health and mind, Knowledge and style, Factions, Events.', '[＋ Añadir] abre el menú: Armas, Ropa, Edificios, Objetos, Comida y plantas, Materiales, Criaturas, Salud y mente, Conocimiento y estilo, Facciones, Eventos.', 'ws:overview #ovAdd'],
      ['Pick a kind, write a name and a description. The defName (the id) is made for you, with your mod\'s prefix.', 'Elige un tipo, escribe un nombre y una descripción. El defName (el id) se crea solo, con el prefijo de tu mod.'],
      ['The panel on the right has the picture, the basic fields, and **Properties and events** in groups. Each group has a [+] with what you can add.', 'El panel de la derecha tiene la imagen, los campos básicos y **Propiedades y eventos** en grupos. Cada grupo tiene un [+] con lo que puedes añadir.', 'ws:overview #ovSide'],
      ['Every field has a **?** with what it does and an example. Empty grey values come from the parent (the game\'s default).', 'Cada campo tiene un **?** con lo que hace y un ejemplo. Los valores grises vacíos vienen del padre (el valor por defecto del juego).'],
      ['Fields that point at another def (a hediff, a research…) have a [...] button: pick one of the game\'s, or make a new one right there.', 'Los campos que apuntan a otra def (un hediff, una investigación…) tienen un botón [...]: elige una del juego o crea una nueva ahí mismo.'],
      ['Everything you do is written into the XML at once. Undo with Ctrl+Z in [Script] if you need.', 'Todo lo que haces se escribe en el XML al momento. Deshaz con Ctrl+Z en [Código] si lo necesitas.'],
    ], see: ['rules', 'script'] },

  { id: 'script', cat: 'program', icon: '📝', tags: 'xml editor script autocomplete hover form library biblioteca autocompletar formulario',
    t: ['Writing XML by hand (Script)', 'Escribir XML a mano (Código)'],
    intro: ['For everything the panels don\'t cover, the XML editor helps you a lot.', 'Para todo lo que no cubren los paneles, el editor XML te ayuda mucho.'],
    steps: [
      ['Open a file from the tree on the left (Defs, Patches, Languages…).', 'Abre un archivo del árbol de la izquierda (Defs, Patches, Languages…).', 'ws:script #tree'],
      ['Type `<` to get the fields that exist here, with their help. Values that are defs get a list of defNames (game, DLCs, your mods).', 'Escribe `<` para ver los campos que existen aquí, con su ayuda. Los valores que son defs muestran una lista de defNames (juego, DLCs, tus mods).', 'ws:script #editor'],
      ['Hover a field or value for its explanation. F12 (or Ctrl+click) on a defName goes to its definition, even in the game\'s files.', 'Pasa el ratón sobre un campo o valor para su explicación. F12 (o Ctrl+clic) en un defName va a su definición, incluso en los archivos del juego.'],
      ['[Form] shows the same def as a form, [Both] side by side.', '[Formulario] muestra la misma def como formulario, [Ambos] uno al lado del otro.', 'ws:script #viewSwitch'],
      ['The **Library** (left, below the files): search any def of the game or your mods and open it. [Insert into my file] copies it into your file to start from.', 'La **Biblioteca** (izquierda, bajo los archivos): busca cualquier def del juego o de tus mods y ábrela. [Insertar en mi archivo] la copia en tu archivo para empezar desde ella.', 'ws:script #libSearch'],
    ], see: ['pip', 'patches'] },

  { id: 'art', cat: 'program', icon: '🎨', tags: 'art draw picture texture brush tablet pen sides dibujar imagen pincel tableta lados',
    t: ['Drawing pictures (Art)', 'Dibujar imágenes (Arte)'],
    intro: ['Draw the picture of any thing right inside the program, with layers and the game\'s look.', 'Dibuja la imagen de cualquier cosa dentro del programa, con capas y el aspecto del juego.'],
    steps: [
      ['From a thing\'s panel, [Draw it in Art] opens Art with the right size and saves into Textures with the right path.', 'Desde el panel de una cosa, [Dibujarla en Arte] abre Arte con el tamaño correcto y guarda en Textures con la ruta correcta.', 'ws:overview #ovSide'],
      ['Tools on the left (brush, eraser, fill, line, shapes, pen…), colours and layers on the right.', 'Herramientas a la izquierda (pincel, goma, relleno, línea, formas, pluma…), colores y capas a la derecha.', 'ws:art #artTools'],
      ['With a pen tablet, turn on **Pen tablet** to use pressure. Without it, the brush paints like a normal brush.', 'Con una tableta, activa **Tableta** para usar la presión. Sin ella, el pincel pinta como un pincel normal.', 'ws:art #artOpts'],
      ['Things that turn (apparel, pawns, buildings) need sides: use [New] → [Draw 3 sides…] to draw north, east and south (west is east mirrored).', 'Las cosas que giran (ropa, personajes, edificios) necesitan lados: usa [Nuevo] → [Dibujar 3 lados…] para dibujar norte, este y sur (oeste es este en espejo).', 'ws:art [data-a=new]'],
      ['Your drawing is kept as a work file in Art/ (not copied to the game); the PNG goes into Textures.', 'Tu dibujo se guarda como archivo de trabajo en Art/ (no se copia al juego); el PNG va a Textures.'],
      ['[Preview] shows it as in the game.', '[Vista previa] lo muestra como en el juego.', 'ws:preview'],
    ], see: ['textures'] },

  { id: 'textures', cat: 'program', icon: '🧪', tags: 'textures procedural noise pattern texturas procedural ruido patrón',
    t: ['Textures from steps', 'Texturas con pasos'],
    intro: ['Make floors, stone, cloth and metal textures without drawing: stack steps like noise, colours and patterns.', 'Crea texturas de suelos, piedra, tela y metal sin dibujar: apila pasos como ruido, colores y patrones.'],
    steps: [
      ['Open [Textures]. [＋] adds a step: noise, cells, bricks, gradient, colour map, blur, edges…', 'Abre [Texturas]. [＋] añade un paso: ruido, celdas, ladrillos, degradado, mapa de colores, desenfoque, bordes…', 'ws:textures #procAdd'],
      ['Each step changes the picture of the step before. Drag the sliders and see it at once.', 'Cada paso cambia la imagen del paso anterior. Mueve los deslizadores y míralo al momento.', 'ws:textures #procSteps'],
      ['Save it as a PNG into your Textures folder and use it as the picture of a thing or a floor.', 'Guárdala como PNG en tu carpeta Textures y úsala como imagen de una cosa o un suelo.', 'ws:textures #procOut'],
    ], see: ['art'] },

  { id: 'balance', cat: 'program', icon: '⚖', tags: 'balance strong weak compare formulas equilibrio fuerte débil comparar fórmulas',
    t: ['Is it too strong? (Balance and Formulas)', '¿Es demasiado fuerte? (Equilibrio y Fórmulas)'],
    intro: ['Compare your things with the game\'s before players do.', 'Compara tus cosas con las del juego antes de que lo hagan los jugadores.'],
    steps: [
      ['Open [Balance] and pick a kind (melee weapons, guns, apparel, food…).', 'Abre [Equilibrio] y elige un tipo (armas cuerpo a cuerpo, armas de fuego, ropa, comida…).', 'ws:balance #balKinds'],
      ['Your things are highlighted among the game\'s. **compare with the same tech level** keeps it fair.', 'Tus cosas salen resaltadas entre las del juego. **comparar con el mismo nivel tecnológico** lo hace justo.', 'ws:balance #balTech'],
      ['**Look at these** lists things far stronger or weaker than most of the game\'s.', '**Mira estos** lista las cosas mucho más fuertes o débiles que casi todas las del juego.', 'ws:balance #balSummary'],
      ['[Formulas] explains how the game calculates a number (DPS, armour, market value…) with your values in it.', '[Fórmulas] explica cómo calcula el juego un número (DPS, armadura, valor de mercado…) con tus valores dentro.', 'ws:formulas'],
    ], see: ['make-melee', 'make-ranged'] },

  { id: 'research-tab', cat: 'program', icon: '🔬', tags: 'research tree tech project investigación árbol tecnología proyecto',
    t: ['The research tree', 'El árbol de investigación'],
    intro: ['See the whole tree (game, DLCs, mods) and place your own projects in it.', 'Mira el árbol entero (juego, DLCs, mods) y coloca tus propios proyectos en él.'],
    steps: [
      ['Open [Research]. Choose the research tab (Main, Anomaly…) and search a project.', 'Abre [Investigación]. Elige la pestaña de investigación (Principal, Anomaly…) y busca un proyecto.', 'ws:research #resTab'],
      ['Click any project to see its cost and what it needs. Your projects can be dragged to a new place.', 'Haz clic en cualquier proyecto para ver su coste y lo que necesita. Tus proyectos se pueden arrastrar a otro sitio.', 'ws:research #resNodes'],
      ['[+ Needs…] then click another project to link them (it must be researched first).', '[+ Necesita…] y luego haz clic en otro proyecto para enlazarlos (debe investigarse antes).', 'ws:research #resSide'],
      ['To make a new project: [＋ Add] → **Knowledge and style** → **Research project**. Things are locked behind it with their **research prerequisites** field.', 'Para un proyecto nuevo: [＋ Añadir] → **Conocimiento y estilo** → **Proyecto de investigación**. Las cosas se bloquean tras él con su campo de **requisitos de investigación**.', 'ws:overview #ovAdd'],
    ], see: ['builder'] },
);
