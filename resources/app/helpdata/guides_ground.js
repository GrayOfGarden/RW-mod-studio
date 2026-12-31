// Guides library: trying things in the real game, where a biome appears, caves, veins, ruins, weather (plan 3, step 2).
// Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'try-in-game', cat: 'program', icon: '📷', tags: 'test try real game picture photo see biome map gun animal xenotype hair building probar juego foto imagen ver bioma mapa arma animal xenotipo pelo edificio',
    t: ['See it in the real game, with a picture', 'Verlo en el juego real, con una foto'],
    intro: ['The program starts RimWorld, puts your thing in front of the camera, takes a picture and brings it here.', 'El programa arranca RimWorld, pone tu cosa delante de la cámara, hace una foto y la trae aquí.'],
    steps: [
      ['Click a card in the [Overview] and press [📷] at the top of the panel. It is there for weapons, clothes, items, buildings, plants, animals, people, xenotypes, genes and hair.', 'Haz clic en una tarjeta de la [Vista general] y pulsa [📷] arriba en el panel. Está en armas, ropa, objetos, edificios, plantas, animales, gente, xenotipos, genes y pelo.', 'ws:overview #ovSide'],
      ['Press [📷 Try it in the game]. RimWorld takes a minute or two to load; you can keep working here meanwhile.', 'Pulsa [📷 Probar en el juego]. RimWorld tarda uno o dos minutos en cargar; mientras tanto puedes seguir trabajando aquí.'],
      ['The picture appears in the panel. Click it to open its folder.', 'La foto aparece en el panel. Haz clic en ella para abrir su carpeta.'],
      ['The game closes by itself. Tick **leave the game open afterwards** to walk around and try things.', 'El juego se cierra solo. Marca **dejar el juego abierto después** para pasear y probar cosas.'],
      ['Your real saves and mod list are not touched: the test has its own folder. A small helper mod is in the game only while the test runs.', 'Tus partidas y tu lista de mods no se tocan: la prueba tiene su propia carpeta. Un pequeño mod de ayuda está en el juego solo mientras dura la prueba.', 'ws:test'],
    ], see: ['biome-world', 'overview'] },

  { id: 'biome-world', cat: 'make', icon: '🌍', tags: 'biome world map planet where appears temperature rain score painter chart bioma mundo mapa planeta dónde aparece temperatura lluvia puntuación gráfico',
    t: ['Where your biome appears on the planet', 'Dónde aparece tu bioma en el planeta'],
    intro: ['The planet in the card was made by the game itself. Pink is where your biome wins.', 'El planeta de la tarjeta lo hizo el propio juego. En rosa, donde gana tu bioma.'],
    steps: [
      ['Make a biome with [＋ Add] → **World and maps** → **Biome** and click its card.', 'Crea un bioma con [＋ Añadir] → **Mundo y mapas** → **Bioma** y haz clic en su tarjeta.', 'add:biome'],
      ['In the chart, temperature goes across and rain goes up. The colours behind are the game\'s biomes. Drag the pink box, or its edges.', 'En el gráfico, la temperatura va en horizontal y la lluvia hacia arriba. Los colores de detrás son los biomas del juego. Arrastra la caja rosa, o sus bordes.'],
      ['The planet changes while you drag, and says how much of the land you get and which biomes lose it.', 'El planeta cambia mientras arrastras, y dice cuánta tierra consigues y qué biomas la pierden.'],
      ['Pale pink = it fits there, but another biome is stronger. Move **strength against the others** up to win those places.', 'Rosa pálido = cabe ahí, pero otro bioma es más fuerte. Sube **fuerza contra los demás** para ganar esos sitios.'],
      ['The bars set the height and how swampy it is. Move the mouse over the planet to read any place.', 'Las barras ponen la altura y cuánto pantano. Pasa el ratón por el planeta para leer cualquier sitio.'],
      ['Under the map preview, [📷 Test this biome in the game] starts a colony on it and shows two pictures and what the map really has.', 'Bajo la vista previa del mapa, [📷 Probar este bioma en el juego] empieza una colonia en él y enseña dos fotos y lo que el mapa tiene de verdad.'],
    ], see: ['try-in-game', 'caves-ruins', 'world-maps'] },

  { id: 'caves-ruins', cat: 'make', icon: '🕳', tags: 'cave tunnel maze ore vein mineral ruin temple weather acid rain spores cueva túnel laberinto mineral veta ruina templo clima lluvia ácida esporas',
    t: ['Caves, ore veins, ruins and weather for a biome', 'Cuevas, vetas, ruinas y clima para un bioma'],
    intro: ['Each one is made once and given to all the biomes you want, yours or the game\'s.', 'Cada cosa se crea una vez y se da a todos los biomas que quieras, tuyos o del juego.'],
    steps: [
      ['**Caves with a shape**: rooms, tunnels, a maze, spirals or halls; how many, how wide, their floor and what is inside. The drawing shows an example; [🎲] draws another mountain.', '**Cuevas con forma**: salas, túneles, un laberinto, espirales o galerías; cuántas, cómo de anchas, su suelo y qué hay dentro. El dibujo es un ejemplo; [🎲] dibuja otra montaña.', 'add:cavesStudio'],
      ['Without **they can be entered from outside**, the caves are hidden until someone digs into them.', 'Sin **se puede entrar desde fuera**, las cuevas quedan escondidas hasta que alguien excave.'],
      ['**Ore veins**: add ores with the buttons and choose their shape. **The game\'s own ore that stays** at 0% leaves only yours.', '**Vetas de mineral**: añade minerales con los botones y elige su forma. **El mineral del juego que se queda** a 0% deja solo los tuyos.', 'add:veinsStudio'],
      ['**Ancient ruins**: houses, stone circles, temples or walls; how broken, what was left inside, and who lives there now.', '**Ruinas antiguas**: casas, círculos de piedra, templos o muros; cómo de rotas, qué quedó dentro y quién vive ahí ahora.', 'add:ruinsStudio'],
      ['**Weather of a biome**: rain, wind, the colour of the light, and what it does to whoever has no roof (a condition, wounds, dying plants). Something worn can protect.', '**Clima de un bioma**: lluvia, viento, el color de la luz y qué le hace a quien no tiene techo (un estado, heridas, plantas que mueren). Algo que se lleve puesto puede proteger.', 'add:weatherStudio'],
      ['In every one, **On which biomes** says where it happens. Until you choose one, it never appears in the game.', 'En todas, **En qué biomas** dice dónde pasa. Hasta que elijas uno, nunca aparece en el juego.'],
      ['Caves need mountains. If the biome is flat, raise **mountains x** in its **the map\'s shape**.', 'Las cuevas necesitan montañas. Si el bioma es plano, sube **montañas x** en **la forma del mapa**.'],
    ], see: ['biome-world', 'try-in-game', 'world-maps'] },
);
