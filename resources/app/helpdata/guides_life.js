// Guides library: things that change with time (weapons with a life, animals that evolve), taking a mod out of a save, the small DLL.
// Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'living-weapon', cat: 'make', icon: '🗡️', tags: 'weapon life name kills story bonus persona legend arma vida nombre muertes historia don leyenda',
    t: ['A weapon with a life of its own', 'Un arma con vida propia'],
    intro: ['After some kills it gets a name, then gifts, and it remembers what is worth telling: first blood, leaders, beasts, who fell with it in hand.', 'Tras algunas muertes recibe un nombre, luego dones, y recuerda lo que vale la pena contar: la primera sangre, líderes, bestias, quién cayó con ella en la mano.'],
    steps: [
      ['[＋ Add] > Weapons > **Weapon with a life (its kills give it a name and gifts)**. Or open any weapon of yours and add **A life of its own** from [＋ Add property].', '[＋ Añadir] > Armas > **Arma con vida propia (sus muertes le dan nombre y dones)**. O abre cualquier arma tuya y pon **Vida propia** desde [＋ Añadir propiedad].'],
      ['**It gets it after**: how many kills until it has a name. 0 = it never gets one.', '**Lo recibe tras**: cuántas muertes hasta que tiene nombre. 0 = nunca.'],
      ['[＋ my own list of names] makes a list of names for this weapon. Open it to change the words.', '[＋ mi propia lista de nombres] hace una lista de nombres para esta arma. Ábrela para cambiar las palabras.'],
      ['**Its gifts**: one more after each of the numbers you write (25, 60, 120). Each gift comes once, chosen by its weight. 0.12 = 12 %.', '**Sus dones**: uno más tras cada número que escribas (25, 60, 120). Cada don llega una vez, elegido por su peso. 0.12 = 12 %.'],
      ['Play: its story is in its information window, and its name on the label.', 'Juega: su historia está en su ventana de información, y su nombre en la etiqueta.'],
      ['To see its whole life without waiting: [Use it in the game] gives it 125 kills and shows every name and line.', 'Para ver toda su vida sin esperar: [Usarlo en el juego] le da 125 muertes y enseña cada nombre y línea.'],
    ], see: ['evolving-animals'] },
  { id: 'evolving-animals', cat: 'creatures', icon: '🧬', tags: 'animal evolve mutation breed colour horns inherit family herd evolucionar mutación criar color cuernos heredar familia rebaño',
    t: ['Animals that evolve', 'Animales que evolucionan'],
    intro: ['Now and then a baby is born with a change, and its own babies may keep it. You choose who, how often and which changes.', 'De vez en cuando nace una cría con un cambio, y sus crías pueden conservarlo. Tú eliges quiénes, cada cuánto y qué cambios.'],
    steps: [
      ['[＋ Add] > Creatures > **Animals that evolve**. It comes with 11 changes: coats, sizes, speed, a thick hide…', '[＋ Añadir] > Criaturas > **Animales que evolucionan**. Viene con 11 cambios: pelajes, tamaños, velocidad, piel gruesa…'],
      ['**Which animals**: all of them, or only the ones you write. For one animal of yours, add **Make it evolve** in its panel.', '**Qué animales**: todos, o solo los que escribas. Para un animal tuyo, pon **Hacer que evolucione** en su panel.'],
      ['[＋ horns, spikes, wings…] asks for the animal and the part, draws it from three sides and puts it in its place.', '[＋ cuernos, púas, alas…] pregunta el animal y la parte, la dibuja por tres lados y la pone en su sitio.'],
      ['If it is not quite right, open the change: sliders move it on each side. [Change its shapes…] draws it again your way.', 'Si no queda bien del todo, abre el cambio: unos deslizadores la mueven en cada lado. [Cambiar sus formas…] la dibuja a tu manera.'],
      ['**Of one kind**: an animal has only one change of each kind, so it is never two colours at once.', '**De un tipo**: un animal solo tiene un cambio de cada tipo, así nunca es de dos colores a la vez.'],
      ['[⏩ A herd, years later] rolls the dice with your numbers: 12 animals, 12 generations. If all of them end up the same, lower the chances.', '[⏩ Un rebaño, años después] tira los dados con tus números: 12 animales, 12 generaciones. Si todos acaban iguales, baja las probabilidades.'],
      ['In the game, each animal that has parents shows a [Family] button with its line.', 'En el juego, cada animal que tiene padres enseña un botón [Familia] con su línea.'],
    ], see: ['living-weapon'] },
  { id: 'save-without', cat: 'share', icon: '🩹', tags: 'save remove mod uninstall broken errors clean partida quitar mod desinstalar rota errores limpiar',
    t: ['Take a mod out of a saved game', 'Quitar un mod de una partida guardada'],
    intro: ['When a mod is removed in the middle of a game, people can be stuck in jobs that no longer exist. This writes a clean copy of the save. It works with any mod.', 'Cuando se quita un mod a mitad de partida, la gente puede quedarse atascada en trabajos que ya no existen. Esto escribe una copia limpia de la partida. Sirve para cualquier mod.'],
    steps: [
      ['[Test] > **Take a mod out of a saved game** > [Choose a save…].', '[Prueba] > **Quitar un mod de una partida guardada** > [Elegir una partida…].', 'ws:test #sdBox'],
      ['Tick the mods to take out. If one is no longer installed, show the Studio its folder: it needs it to know the names of its things.', 'Marca los mods que quieres quitar. Si uno ya no está instalado, enseña su carpeta al Studio: la necesita para saber los nombres de sus cosas.'],
      ['[Write a copy without them]. Your save stays as it was.', '[Escribir una copia sin ellos]. Tu partida queda como estaba.'],
      ['Turn the mod off in the game and open the copy. Things, buildings, creatures and conditions of the mod are gone; tiles of its biomes are temperate forest.', 'Desactiva el mod en el juego y abre la copia. Las cosas, edificios, criaturas y estados del mod ya no están; las casillas de sus biomas son bosque templado.'],
      ['Keep the old save until you have played a while.', 'Guarda la partida vieja hasta haber jugado un rato.'],
    ], see: ['small-dll'] },
  { id: 'small-dll', cat: 'share', icon: '🕊️', tags: 'dll engine size speed performance light motor tamaño velocidad rendimiento ligero',
    t: ['What the Studio puts in your mod, and how much it weighs', 'Qué pone el Studio en tu mod y cuánto pesa'],
    intro: ['Rules, vehicles, powers and other things XML cannot do need a little code. The Studio builds it for you, and only with the parts you use.', 'Las reglas, los vehículos, los poderes y otras cosas que el XML no puede hacer necesitan un poco de código. El Studio lo construye por ti, y solo con las partes que usas.'],
    steps: [
      ['You don\'t have to do anything: saving or starting a test builds `Assemblies/RMS_YourMod.dll`.', 'No tienes que hacer nada: al guardar o empezar una prueba se construye `Assemblies/RMS_TuMod.dll`.'],
      ['A mod with one rule carries about 70 KB; one with guns and powers about 140 KB; one that uses everything about 450 KB.', 'Un mod con una regla lleva unos 70 KB; uno con armas y poderes unos 140 KB; uno que usa todo unos 450 KB.'],
      ['If a mod uses only XML, no DLL is made.', 'Si un mod solo usa XML, no se hace ninguna DLL.'],
      ['Two mods of the Studio work together: each has its own names inside, so they never get mixed.', 'Dos mods del Studio funcionan juntos: cada uno tiene sus propios nombres por dentro, así nunca se mezclan.'],
    ], see: ['save-without'] },
);
