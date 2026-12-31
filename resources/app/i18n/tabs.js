// Texts: menus and tabs (tabsui.js), units, the tab-button trigger.
Object.assign(window.I18N_EN, {
  'ui.doctor': '🩺 Doctor', 'gd.tips': 'Good to know', 'gd.manual': '📖 All the guides on one page (to print or send)',
  'tb.styleList': 'A Studio list: any rows (things or pawns), your columns, a mode menu and buttons per row.', 'tb.stylePawns': 'The game\'s pawn table (like Animals): its columns are any of the game\'s PawnColumnDefs.',
  'tb.order': 'place in the bottom bar (order)', 'tb.icon': 'icon (path, optional)', 'tb.hotkey': 'key', 'tb.none': '(none)', 'tb.minimized': 'small button (icon only)',
  'tb.notStudio': 'This tab is not made with the Studio: edit it in the XML.', 'tb.lists': 'What it lists', 'tb.shows': 'shows',
  'tb.shows.Things': 'things you choose (robots, buildings, items…)', 'tb.shows.Colonists': 'colonists', 'tb.shows.ColonyAnimals': 'the colony\'s animals', 'tb.shows.ColonyMechs': 'the colony\'s mechs',
  'tb.shows.Prisoners': 'prisoners', 'tb.shows.Slaves': 'slaves', 'tb.shows.Guests': 'guests', 'tb.shows.WildAnimals': 'wild animals', 'tb.shows.Enemies': 'enemies on the map',
  'tb.things': 'things', 'tb.races': 'only these races (empty = all)', 'tb.kinds': 'only these kinds (empty = all)', 'tb.needsHediff': 'only with this hediff', 'tb.allMaps': 'all maps (not only the current one)',
  'tb.columns': 'Columns', 'tb.col.Health': 'health', 'tb.col.Stat': 'a stat', 'tb.col.Fuel': 'fuel', 'tb.col.Power': 'power on/off', 'tb.col.Need': 'a need', 'tb.col.Hediff': 'a hediff (severity)',
  'tb.col.Mode': 'mode (a menu)', 'tb.col.Quality': 'quality', 'tb.col.Where': 'where (cell)', 'tb.colLabel': 'title', 'tb.colWidth': 'width', 'tb.addColumn': '＋ Column', 'tb.left': 'move left',
  'tb.buttons': 'Buttons on every row', 'tb.buttonName': 'new button name…', 'tb.makeRule': '＋ Make the rule for "{b}" on {thing}', 'tb.ruleMade': 'Rule "When the button {b} is pressed" added to {thing}: add its actions there.',
  'tb.size': 'window size', 'tb.help': 'A button runs the rules "When a button of its tab is pressed" (with that button name) of the row\'s thing. Units (robots) add their own buttons and modes. Click a name to select it and jump there.',
  'tb.tableColumns': 'Its table', 'tb.noTable': 'The table (PawnTableDef) is not in your mod.', 'tb.openTable': 'Edit the columns of {t}', 'tb.tableHelp': 'Columns of the game\'s tables: LabelWithIcon, Gender, Age, Master, MedicalCare, AllowedArea, Needs (Mood, Food…), work, trainables… (any PawnColumnDef, also from mods).',
  'se.on.TabButton': 'a button of its tab is pressed', 'se.button': 'button', 'se.buttonHelp': 'The button name, as in the tab or the unit. "mode:Guard" = when its mode is set to Guard; "arrived" = a unit got where it was sent.',
  'se.mode': 'only in mode', 'tb.unitNote': 'Modes and buttons appear on the map when the unit is selected, and in its tab. "Send to…" moves it cell by cell (0 = it does not move).',
});
Object.assign(window.I18N_ES, {
  'ui.doctor': '🩺 Doctor', 'gd.tips': 'Está bien saberlo', 'gd.manual': '📖 Todas las guías en una página (para imprimir o enviar)',
  'tb.styleList': 'Una lista del Studio: cualquier fila (cosas o personajes), tus columnas, un menú de modo y botones en cada fila.', 'tb.stylePawns': 'La tabla de personajes del juego (como Animales): sus columnas son cualquier PawnColumnDef del juego.',
  'tb.order': 'lugar en la barra de abajo (orden)', 'tb.icon': 'icono (ruta, opcional)', 'tb.hotkey': 'tecla', 'tb.none': '(ninguna)', 'tb.minimized': 'botón pequeño (solo icono)',
  'tb.notStudio': 'Esta pestaña no está hecha con el Studio: edítala en el XML.', 'tb.lists': 'Qué lista', 'tb.shows': 'muestra',
  'tb.shows.Things': 'cosas que eliges (robots, edificios, objetos…)', 'tb.shows.Colonists': 'colonos', 'tb.shows.ColonyAnimals': 'los animales de la colonia', 'tb.shows.ColonyMechs': 'los mecanoides de la colonia',
  'tb.shows.Prisoners': 'prisioneros', 'tb.shows.Slaves': 'esclavos', 'tb.shows.Guests': 'invitados', 'tb.shows.WildAnimals': 'animales salvajes', 'tb.shows.Enemies': 'enemigos en el mapa',
  'tb.things': 'cosas', 'tb.races': 'solo estas razas (vacío = todas)', 'tb.kinds': 'solo estos tipos (vacío = todos)', 'tb.needsHediff': 'solo con este hediff', 'tb.allMaps': 'todos los mapas (no solo el actual)',
  'tb.columns': 'Columnas', 'tb.col.Health': 'salud', 'tb.col.Stat': 'una estadística', 'tb.col.Fuel': 'combustible', 'tb.col.Power': 'energía sí/no', 'tb.col.Need': 'una necesidad', 'tb.col.Hediff': 'un hediff (gravedad)',
  'tb.col.Mode': 'modo (un menú)', 'tb.col.Quality': 'calidad', 'tb.col.Where': 'dónde (celda)', 'tb.colLabel': 'título', 'tb.colWidth': 'ancho', 'tb.addColumn': '＋ Columna', 'tb.left': 'mover a la izquierda',
  'tb.buttons': 'Botones en cada fila', 'tb.buttonName': 'nombre del botón nuevo…', 'tb.makeRule': '＋ Crear la regla para "{b}" en {thing}', 'tb.ruleMade': 'Regla "Cuando se pulsa el botón {b}" añadida a {thing}: añade allí sus acciones.',
  'tb.size': 'tamaño de la ventana', 'tb.help': 'Un botón ejecuta las reglas "Cuando se pulsa un botón de su pestaña" (con ese nombre de botón) de la cosa de la fila. Las unidades (robots) añaden sus propios botones y modos. Haz clic en un nombre para seleccionarlo e ir allí.',
  'tb.tableColumns': 'Su tabla', 'tb.noTable': 'La tabla (PawnTableDef) no está en tu mod.', 'tb.openTable': 'Editar las columnas de {t}', 'tb.tableHelp': 'Columnas de las tablas del juego: LabelWithIcon, Gender, Age, Master, MedicalCare, AllowedArea, necesidades (Mood, Food…), trabajos, entrenamientos… (cualquier PawnColumnDef, también de mods).',
  'se.on.TabButton': 'se pulsa un botón de su pestaña', 'se.button': 'botón', 'se.buttonHelp': 'El nombre del botón, como en la pestaña o la unidad. "mode:Guard" = cuando su modo pasa a Guard; "arrived" = una unidad llegó adonde se la envió.',
  'se.mode': 'solo en el modo', 'tb.unitNote': 'Los modos y botones aparecen en el mapa al seleccionar la unidad, y en su pestaña. "Enviar a…" la mueve celda a celda (0 = no se mueve).',
});
// tech tree (techtree.js)
Object.assign(window.I18N_EN, {
  'tt.loading': 'Looking through the game and the mods…', 'tt.nothing': 'Nothing needs this research yet.', 'tt.yours': 'your mod', 'tt.unlock': 'Not locked behind it any more',
  'tt.lockMine': '＋ Lock one of my things behind it', 'tt.lockGame': '＋ Lock a thing of the game or a mod behind it (a patch)',
  'tt.help': 'Everything that needs this research: buildings, things made at benches, recipes, plants to sow, floors and other research. Yours can be clicked.',
  'tt.pickMine': 'Which of your things?', 'tt.pickGame': 'Which thing of the game or a mod?', 'tt.cantLock': '{d} has nothing research can lock (it is not built, crafted, sown or a recipe).',
  'tt.locked': '{d} now needs {r}.', 'tt.patched': '{d} now needs {r} (a patch in Patches/Research_{r}.xml).', 'tt.already': '{d} is already in the patch.',
  'tt.noField': 'This thing is not built, crafted or sown, so research can\'t lock it. Give it "Built from the menu" or "Made at" first.',
  'tt.pickResearch': '＋ Needs a research…', 'tt.change': 'Change the research…', 'tt.newResearch': '＋ A new research project',
  'tt.lockedHelp': 'Any research: the game\'s, a DLC\'s, another mod\'s or yours (field {f}).',
});
Object.assign(window.I18N_ES, {
  'tt.loading': 'Buscando en el juego y los mods…', 'tt.nothing': 'Nada necesita esta investigación todavía.', 'tt.yours': 'tu mod', 'tt.unlock': 'Ya no se bloquea tras ella',
  'tt.lockMine': '＋ Bloquear una de mis cosas tras ella', 'tt.lockGame': '＋ Bloquear una cosa del juego o de un mod tras ella (un parche)',
  'tt.help': 'Todo lo que necesita esta investigación: edificios, cosas hechas en mesas, recetas, plantas para sembrar, suelos y otras investigaciones. Las tuyas se pueden pulsar.',
  'tt.pickMine': '¿Cuál de tus cosas?', 'tt.pickGame': '¿Qué cosa del juego o de un mod?', 'tt.cantLock': '{d} no tiene nada que la investigación pueda bloquear (no se construye, fabrica, siembra ni es una receta).',
  'tt.locked': '{d} ahora necesita {r}.', 'tt.patched': '{d} ahora necesita {r} (un parche en Patches/Research_{r}.xml).', 'tt.already': '{d} ya está en el parche.',
  'tt.noField': 'Esta cosa no se construye, fabrica ni siembra, así que la investigación no puede bloquearla. Dale antes "Se construye desde el menú" o "Se fabrica en".',
  'tt.pickResearch': '＋ Necesita una investigación…', 'tt.change': 'Cambiar la investigación…', 'tt.newResearch': '＋ Un proyecto de investigación nuevo',
  'tt.lockedHelp': 'Cualquier investigación: del juego, de un DLC, de otro mod o tuya (campo {f}).',
});
Object.assign(window.I18N_EN, { 'tb.addRow': '＋ Row', 'it.who': 'Who gets this tab', 'it.allPeople': 'every person', 'it.allAnimals': 'every animal', 'it.allMechs': 'every mech', 'it.things': 'and these (races or things)',
  'it.onlyPlayer': 'only the colony\'s (colonists, its animals and things)', 'it.content': 'What it shows', 'it.text': 'text ({PAWN} = its name)', 'it.textPh': 'A few words at the top…', 'it.buttons': 'Buttons',
  'it.help': 'Each new button gets its rule here ("When the button … is pressed"): add its actions in Studio Events below. They run on the selected pawn or thing. Up to 12 tabs per mod.' });
Object.assign(window.I18N_ES, { 'tb.addRow': '＋ Fila', 'it.who': 'Quién tiene esta pestaña', 'it.allPeople': 'todas las personas', 'it.allAnimals': 'todos los animales', 'it.allMechs': 'todos los mecanoides', 'it.things': 'y estos (razas o cosas)',
  'it.onlyPlayer': 'solo los de la colonia (colonos, sus animales y cosas)', 'it.content': 'Qué muestra', 'it.text': 'texto ({PAWN} = su nombre)', 'it.textPh': 'Unas palabras arriba…', 'it.buttons': 'Botones',
  'it.help': 'Cada botón nuevo recibe aquí su regla ("Cuando se pulsa el botón …"): añade sus acciones en Studio Events, abajo. Se ejecutan sobre el personaje o la cosa seleccionada. Hasta 12 pestañas por mod.' });
// transform a picture (artfx.js)
Object.assign(window.I18N_EN, {
  'fx.button': '✨ Transform a picture', 'fx.tip': 'Turn any picture (a photo, a drawing from the internet) into a game-style picture: smaller, fewer colours, more contrast, outlines…',
  'fx.title': 'Transform a picture', 'fx.fromFile': '📂 From a file…', 'fx.fromClipboard': '📋 From the clipboard', 'fx.fromCurrent': '🖼 The current picture', 'fx.noClipboard': 'The clipboard has no picture.',
  'fx.pictures': 'Pictures', 'fx.before': 'Before', 'fx.after': 'After (zoom below)', 'fx.cancel': 'Cancel', 'fx.asLayer': 'Add as a layer', 'fx.asNew': 'Open as a new picture', 'fx.name': 'transformed',
  'fx.pick': 'Pick a picture: from a file, the clipboard or the current picture.', 'fx.info': '{w}×{h} · {n} colours · {ms} ms',
  'fx.presets': 'Start from', 'fx.p.rimItem': 'RimWorld item 64', 'fx.p.rimBig': 'RimWorld 128 (lines)', 'fx.p.pixel32': 'Pixel art 32', 'fx.p.pixel16': 'Pixel art 16', 'fx.p.cartoon': 'Cartoon', 'fx.p.retro': 'Retro (PICO-8)', 'fx.p.close': 'Keep it close',
  'fx.size': 'Size', 'fx.wh': 'width × height', 'fx.method': 'how it gets smaller', 'fx.m.smooth': 'smooth (keeps detail)', 'fx.m.nearest': 'sharp (nearest pixel)', 'fx.m.majority': 'pixel art (the main colour of each block)',
  'fx.exact': 'canvas exactly this size (centred)', 'fx.pad': 'empty border (pixels)',
  'fx.background': 'Background', 'fx.removeBg': 'remove the background (the colour of the corners)', 'fx.bgTol': 'how similar counts as background', 'fx.trim': 'trim the empty border first', 'fx.alphaCut': 'edge: from what opacity a pixel stays',
  'fx.color': 'Light and colour', 'fx.bright': 'brightness', 'fx.contrast': 'contrast', 'fx.sat': 'saturation', 'fx.hue': 'hue',
  'fx.colors': 'Colours', 'fx.palette': 'palette', 'fx.pal.auto': 'automatic (best colours for this picture)', 'fx.pal.rimworld': 'RimWorld-like earthy', 'fx.colorCount': 'how many colours (automatic)', 'fx.all': 'all',
  'fx.dither': 'dithering', 'fx.d.none': 'none (flat areas)', 'fx.d.ordered': 'pattern (retro)', 'fx.d.fs': 'diffused (smooth)', 'fx.ditherAmt': 'dithering strength', 'fx.despeckle': 'clean single stray pixels',
  'fx.lines': 'Lines', 'fx.outline': 'outline (pixels)', 'fx.outlineMode': 'outline colour', 'fx.om.solid': 'one colour (black…)', 'fx.om.selout': 'a darker shade of the colour beside it', 'fx.outlineColor': 'colour',
  'fx.corners': 'round the corners too (diagonals)', 'fx.inner': 'lines between colour areas', 'fx.innerTol': 'how different two areas must be', 'fx.innerDark': 'how dark those lines are',
});
Object.assign(window.I18N_ES, {
  'fx.button': '✨ Transformar una imagen', 'fx.tip': 'Convierte cualquier imagen (una foto, un dibujo de internet) en una imagen con estilo de juego: más pequeña, menos colores, más contraste, contornos…',
  'fx.title': 'Transformar una imagen', 'fx.fromFile': '📂 Desde un archivo…', 'fx.fromClipboard': '📋 Desde el portapapeles', 'fx.fromCurrent': '🖼 La imagen actual', 'fx.noClipboard': 'El portapapeles no tiene ninguna imagen.',
  'fx.pictures': 'Imágenes', 'fx.before': 'Antes', 'fx.after': 'Después (zoom abajo)', 'fx.cancel': 'Cancelar', 'fx.asLayer': 'Añadir como capa', 'fx.asNew': 'Abrir como imagen nueva', 'fx.name': 'transformada',
  'fx.pick': 'Elige una imagen: desde un archivo, el portapapeles o la imagen actual.', 'fx.info': '{w}×{h} · {n} colores · {ms} ms',
  'fx.presets': 'Empezar desde', 'fx.p.rimItem': 'Objeto RimWorld 64', 'fx.p.rimBig': 'RimWorld 128 (líneas)', 'fx.p.pixel32': 'Pixel art 32', 'fx.p.pixel16': 'Pixel art 16', 'fx.p.cartoon': 'Dibujo animado', 'fx.p.retro': 'Retro (PICO-8)', 'fx.p.close': 'Casi igual',
  'fx.size': 'Tamaño', 'fx.wh': 'ancho × alto', 'fx.method': 'cómo se reduce', 'fx.m.smooth': 'suave (conserva detalle)', 'fx.m.nearest': 'nítido (píxel más cercano)', 'fx.m.majority': 'pixel art (el color principal de cada bloque)',
  'fx.exact': 'lienzo exactamente de este tamaño (centrado)', 'fx.pad': 'borde vacío (píxeles)',
  'fx.background': 'Fondo', 'fx.removeBg': 'quitar el fondo (el color de las esquinas)', 'fx.bgTol': 'cuánto se parece para ser fondo', 'fx.trim': 'recortar antes el borde vacío', 'fx.alphaCut': 'borde: desde qué opacidad se queda un píxel',
  'fx.color': 'Luz y color', 'fx.bright': 'brillo', 'fx.contrast': 'contraste', 'fx.sat': 'saturación', 'fx.hue': 'tono',
  'fx.colors': 'Colores', 'fx.palette': 'paleta', 'fx.pal.auto': 'automática (los mejores colores para esta imagen)', 'fx.pal.rimworld': 'terrosa tipo RimWorld', 'fx.colorCount': 'cuántos colores (automática)', 'fx.all': 'todos',
  'fx.dither': 'tramado', 'fx.d.none': 'ninguno (zonas planas)', 'fx.d.ordered': 'patrón (retro)', 'fx.d.fs': 'difuminado (suave)', 'fx.ditherAmt': 'fuerza del tramado', 'fx.despeckle': 'limpiar píxeles sueltos',
  'fx.lines': 'Líneas', 'fx.outline': 'contorno (píxeles)', 'fx.outlineMode': 'color del contorno', 'fx.om.solid': 'un color (negro…)', 'fx.om.selout': 'un tono más oscuro del color de al lado', 'fx.outlineColor': 'color',
  'fx.corners': 'redondear también las esquinas (diagonales)', 'fx.inner': 'líneas entre zonas de color', 'fx.innerTol': 'cuánto deben diferir dos zonas', 'fx.innerDark': 'lo oscuras que son esas líneas',
});
// inherited values (valuesui.js)
Object.assign(window.I18N_EN, { 'tb.shows.Animals': 'every animal on the map (yours and wild)', 'tb.col.Value': 'an inherited value (%)',
  'gv.who': 'Who has these values', 'gv.values': 'The values', 'gv.label': 'name shown', 'gv.ef.Stat': 'multiplies a stat', 'gv.ef.Products': 'milk, wool and eggs (faster / slower)', 'gv.ef.None': 'only a number (for rules and tabs)',
  'gv.from': 'from', 'gv.to': 'to', 'gv.min': 'lowest (1 = like the game)', 'gv.max': 'highest', 'gv.inherit': 'inherited', 'gv.mutation': 'mutation ±', 'gv.add': '＋ Value',
  'gv.help': 'Each pawn gets a random value in its range (the middle is common, the ends rare). Children take the average of their parents plus the mutation. 1.2 = 120%: e.g. 20% more meat when butchered. Shown in tabs with the column or row kind "an inherited value".' });
Object.assign(window.I18N_ES, { 'tb.shows.Animals': 'todos los animales del mapa (tuyos y salvajes)', 'tb.col.Value': 'un valor heredado (%)',
  'gv.who': 'Quién tiene estos valores', 'gv.values': 'Los valores', 'gv.label': 'nombre que se ve', 'gv.ef.Stat': 'multiplica una estadística', 'gv.ef.Products': 'leche, lana y huevos (más rápido / lento)', 'gv.ef.None': 'solo un número (para reglas y pestañas)',
  'gv.from': 'de', 'gv.to': 'a', 'gv.min': 'el más bajo (1 = como el juego)', 'gv.max': 'el más alto', 'gv.inherit': 'se hereda', 'gv.mutation': 'mutación ±', 'gv.add': '＋ Valor',
  'gv.help': 'Cada personaje recibe un valor al azar en su rango (el centro es común, los extremos raros). Las crías toman la media de sus padres más la mutación. 1.2 = 120%: p. ej. un 20% más de carne al despiezar. Se ve en las pestañas con el tipo de columna o fila "un valor heredado".' });
// a body part for everyone (partsui.js)
Object.assign(window.I18N_EN, {
  'se.on.PartAdded': 'it gets the part (once)', 'se.on.GrewUp': 'it grows up (becomes an adult)', 'se.on.GaveBirth': 'it gives birth', 'se.on.Collected': 'its product is collected',
  'se.gender': 'only', 'se.g.any': 'anyone', 'se.g.Male': 'men / males', 'se.g.Female': 'women / females',
  'bp.part': 'The part', 'bp.kind': 'kind of part', 'bp.label': 'its name in the body', 'bp.labelPh': '(the kind\'s name)', 'bp.count': 'how many', 'bp.one': 'one', 'bp.two': 'two (left and right)', 'bp.coverage': 'share of the hits (0..1)',
  'bp.who': 'Who gets it', 'bp.people': 'people', 'bp.liveBirth': 'animals that give birth (not birds, reptiles or other egg layers)', 'bp.allAnimals': 'every animal', 'bp.races': 'and these races', 'bp.notRaces': 'never these races',
  'bp.whoHelp': 'Mechs, insects and other kinds of flesh never get it. The part goes on the body\'s core (torso), last, so saved games keep working. A body shared by several races gives it to all of them.',
  'bp.product': 'What it produces (optional)', 'bp.item': 'item', 'bp.amount': 'how many when full', 'bp.days': 'days to fill', 'bp.needsHediff': 'only fills while it has', 'bp.collectSelf': 'the pawn can collect its own (right click on itself)',
  'bp.collectOthers': 'others can collect it (right click on the pawn)', 'bp.handlers': 'handlers collect it from the colony\'s animals by themselves', 'bp.collectLabel': 'menu text', 'bp.treatment': '＋ A treatment that starts it (a surgery)',
  'bp.needBoth': 'Choose the part and the "only fills while it has" hediff first.', 'bp.treatmentDone': 'Surgery {r} made: it gives that hediff on the part.',
  'bp.help': 'The rules below decide when it changes: for example "when it gives birth (only females) → give the hediff that makes it produce". Collecting runs "its product is collected".',
});
Object.assign(window.I18N_ES, {
  'se.on.PartAdded': 'recibe la parte (una vez)', 'se.on.GrewUp': 'crece (se hace adulto)', 'se.on.GaveBirth': 'da a luz', 'se.on.Collected': 'se recoge lo que produce',
  'se.gender': 'solo', 'se.g.any': 'cualquiera', 'se.g.Male': 'hombres / machos', 'se.g.Female': 'mujeres / hembras',
  'bp.part': 'La parte', 'bp.kind': 'tipo de parte', 'bp.label': 'su nombre en el cuerpo', 'bp.labelPh': '(el nombre del tipo)', 'bp.count': 'cuántas', 'bp.one': 'una', 'bp.two': 'dos (izquierda y derecha)', 'bp.coverage': 'parte de los golpes (0..1)',
  'bp.who': 'Quién la recibe', 'bp.people': 'personas', 'bp.liveBirth': 'animales que dan a luz (no aves, reptiles ni otros que ponen huevos)', 'bp.allAnimals': 'todos los animales', 'bp.races': 'y estas razas', 'bp.notRaces': 'nunca estas razas',
  'bp.whoHelp': 'Los mecanoides, insectos y otros tipos de carne nunca la reciben. La parte va en el centro del cuerpo (torso), al final, para que las partidas guardadas sigan funcionando. Un cuerpo compartido por varias razas se la da a todas.',
  'bp.product': 'Qué produce (opcional)', 'bp.item': 'objeto', 'bp.amount': 'cuántos cuando está lleno', 'bp.days': 'días para llenarse', 'bp.needsHediff': 'solo se llena mientras tiene', 'bp.collectSelf': 'el personaje puede recoger lo suyo (clic derecho sobre sí mismo)',
  'bp.collectOthers': 'otros pueden recogerlo (clic derecho sobre el personaje)', 'bp.handlers': 'los cuidadores lo recogen solos de los animales de la colonia', 'bp.collectLabel': 'texto del menú', 'bp.treatment': '＋ Un tratamiento que lo empieza (una cirugía)',
  'bp.needBoth': 'Elige antes la parte y el hediff de "solo se llena mientras tiene".', 'bp.treatmentDone': 'Cirugía {r} creada: da ese hediff en la parte.',
  'bp.help': 'Las reglas de abajo deciden cuándo cambia: por ejemplo "cuando da a luz (solo hembras) → dar el hediff que la hace producir". Al recoger se ejecuta "se recoge lo que produce".',
});
// world events, skills past 20, hiding body parts, watch stories
Object.assign(window.I18N_EN, {
  'cd.notStudio': 'This world event is not made with the Studio: edit it in the XML.', 'cd.skyGlow': 'brightest daylight (0..1; under 0.5 outdoor plants stop; -1 = no change)', 'cd.skyColor': 'sky colour',
  'cd.skyStrength': 'how much it changes the sky (0..1)', 'cd.weather': 'weather while it lasts', 'cd.thought': 'thought for pawns outdoors', 'cd.every': 'every (hours)',
  'cd.help': 'Start or end it from a story or a rule ("Start a world event" / "End a world event"), or let the storyteller pick its event.',
  'cd.skillNote': 'While a pawn has this hediff, the skill counts as this level for every stat that uses it (accuracy, aiming, work speed…), even past the game\'s 20. The skill bar still shows 20.',
  'cd.hidesNote': 'Head, Hair, Beard, Eyes, Body, Tattoos are not drawn while it is worn. A hat that hides Head, Hair, Beard and Eyes looks like a hat floating over a headless body (the head is still there for the game).',
  'st.start.Watch': 'by itself, when something happens in the colony', 'st.watchWhen': 'when', 'st.watchValue': 'value', 'st.watchEvery': 'look every (hours)', 'st.watchChance': 'chance each time (0..1)', 'st.watchCooldown': 'wait between two (days)',
  'st.watch.ColonistsDownedShare': 'this share of colonists is downed (0.5 = half)', 'st.watch.ColonistsAtMost': 'colonists are at most', 'st.watch.ColonistsAtLeast': 'colonists are at least', 'st.watch.EnemiesAtLeast': 'enemies on the map at least',
  'st.watch.WealthAtLeast': 'colony wealth at least', 'st.watch.DaysPassed': 'days of play at least', 'st.watch.Night': 'it is night', 'st.watch.FactionHere': 'you have met a faction (at home, for the first time)', 'st.watchFaction': 'which faction',
});
Object.assign(window.I18N_ES, {
  'cd.notStudio': 'Este evento del mundo no está hecho con el Studio: edítalo en el XML.', 'cd.skyGlow': 'luz máxima del día (0..1; por debajo de 0.5 las plantas de fuera se paran; -1 = sin cambio)', 'cd.skyColor': 'color del cielo',
  'cd.skyStrength': 'cuánto cambia el cielo (0..1)', 'cd.weather': 'clima mientras dura', 'cd.thought': 'pensamiento para quien está fuera', 'cd.every': 'cada (horas)',
  'cd.help': 'Empiézalo o termínalo desde una historia o una regla ("Empezar un evento del mundo" / "Terminar un evento del mundo"), o deja que el narrador elija su evento.',
  'cd.skillNote': 'Mientras un personaje tiene este hediff, la habilidad cuenta como este nivel para todas las estadísticas que la usan (precisión, puntería, velocidad de trabajo…), incluso por encima del 20 del juego. La barra de habilidad sigue mostrando 20.',
  'cd.hidesNote': 'Head, Hair, Beard, Eyes, Body, Tattoos no se dibujan mientras se lleva. Un sombrero que oculta Head, Hair, Beard y Eyes parece un sombrero flotando sobre un cuerpo sin cabeza (para el juego la cabeza sigue ahí).',
  'st.start.Watch': 'sola, cuando pasa algo en la colonia', 'st.watchWhen': 'cuando', 'st.watchValue': 'valor', 'st.watchEvery': 'mirar cada (horas)', 'st.watchChance': 'probabilidad cada vez (0..1)', 'st.watchCooldown': 'esperar entre dos (días)',
  'st.watch.ColonistsDownedShare': 'esta parte de los colonos está caída (0.5 = la mitad)', 'st.watch.ColonistsAtMost': 'los colonos son como mucho', 'st.watch.ColonistsAtLeast': 'los colonos son al menos', 'st.watch.EnemiesAtLeast': 'enemigos en el mapa al menos',
  'st.watch.WealthAtLeast': 'riqueza de la colonia al menos', 'st.watch.DaysPassed': 'días de juego al menos', 'st.watch.Night': 'es de noche', 'st.watch.FactionHere': 'conoces a una facción (en casa, por primera vez)', 'st.watchFaction': 'qué facción',
});
Object.assign(window.I18N_EN, { 'cd.headlessNote': 'hideHead needs the invisible marker the "Headless" template writes (＋ Add → Health and mind → Headless). protectHead: hits on the head (and what is inside it) land on another part. alsoProtect: more parts that can\'t be hit (Neck…).' });
Object.assign(window.I18N_ES, { 'cd.headlessNote': 'hideHead necesita el marcador invisible que escribe la plantilla "Sin cabeza" (＋ Añadir → Salud y mente → Sin cabeza). protectHead: los golpes a la cabeza (y lo que hay dentro) caen en otra parte. alsoProtect: más partes que no se pueden golpear (Neck…).' });
// world and maps (worldui.js)
Object.assign(window.I18N_EN, { 'wd.where': 'Where it appears on the planet', 'wd.temperature': 'average temperature (°C, from~to)', 'wd.rainfall': 'rain (mm per year)', 'wd.elevation': 'elevation (m)', 'wd.swampiness': 'swampiness (0~1)',
  'wd.score': 'score (beats other biomes with less)', 'wd.prefer': 'prefers this temperature (optional)', 'wd.water': 'a sea biome (only water tiles)',
  'wd.whereHelp': 'Each planet tile goes to the biome with the highest score there. Game biomes score about 10-30: a higher score takes more tiles.', 'wd.gameWorker': 'This biome uses a game placement worker (workerClass): change it to the Studio one in the XML to set ranges here.',
  'wd.animals': 'Wild animals (how common)', 'wd.plants': 'Wild plants (how common)', 'wd.weathers': 'Weather (how common)', 'wd.inherited': 'Taken from the biome it starts from; what you add here joins that list.', 'wd.ownList': 'Make my own list',
  'wd.lifeHelp': 'Numbers are how common each one is compared with the others. "Make my own list" stops taking the parent\'s list.' });
Object.assign(window.I18N_ES, { 'wd.where': 'Dónde aparece en el planeta', 'wd.temperature': 'temperatura media (°C, de~a)', 'wd.rainfall': 'lluvia (mm al año)', 'wd.elevation': 'altitud (m)', 'wd.swampiness': 'pantanoso (0~1)',
  'wd.score': 'puntuación (gana a biomas con menos)', 'wd.prefer': 'prefiere esta temperatura (opcional)', 'wd.water': 'un bioma marino (solo casillas de agua)',
  'wd.whereHelp': 'Cada casilla del planeta va al bioma con más puntuación allí. Los biomas del juego puntúan unos 10-30: una puntuación más alta se queda más casillas.', 'wd.gameWorker': 'Este bioma usa un colocador del juego (workerClass): cámbialo por el del Studio en el XML para poner rangos aquí.',
  'wd.animals': 'Animales salvajes (lo comunes que son)', 'wd.plants': 'Plantas salvajes (lo comunes que son)', 'wd.weathers': 'Clima (lo común que es)', 'wd.inherited': 'Tomado del bioma desde el que empieza; lo que añadas aquí se suma a esa lista.', 'wd.ownList': 'Hacer mi propia lista',
  'wd.lifeHelp': 'Los números son lo común que es cada uno comparado con los demás. "Hacer mi propia lista" deja de tomar la lista del padre.' });
Object.assign(window.I18N_EN, { 'bd.pickAny': 'Which {type} do you start from?' });
Object.assign(window.I18N_ES, { 'bd.pickAny': '¿Desde qué {type} empiezas?' });
Object.assign(window.I18N_EN, { 'md.audio': 'Audio files', 'md.imported': 'Added {f}', 'md.addFile': '＋ Add an audio file (a variant)', 'md.play': 'Play', 'md.noFiles': 'No audio files yet in {p}: add one.',
  'md.help': 'Files in Sounds/{p}: the game plays one of them at random each time. .ogg is best (small, no gaps).', 'md.helpClip': 'This sound plays one file: Sounds/{p}.' });
Object.assign(window.I18N_ES, { 'md.audio': 'Archivos de audio', 'md.imported': 'Añadido {f}', 'md.addFile': '＋ Añadir un archivo de audio (una variante)', 'md.play': 'Reproducir', 'md.noFiles': 'Todavía no hay archivos de audio en {p}: añade uno.',
  'md.help': 'Archivos en Sounds/{p}: el juego reproduce uno al azar cada vez. Mejor .ogg (pequeño, sin cortes).', 'md.helpClip': 'Este sonido reproduce un archivo: Sounds/{p}.' });
Object.assign(window.I18N_EN, { 'bs.noBleed': 'no bleeding', 'bs.noPain': 'no pain', 'bs.noHunger': 'never hungry (no food need)', 'bs.noRest': 'never tired (no rest need)', 'bs.noJoy': 'never bored (no recreation need)',
  'bs.noComfort': 'no comfort need', 'bs.noBeauty': 'no beauty need', 'bs.noOutdoors': 'no outdoors need', 'bs.noSleep': 'can\'t sleep', 'bs.noBreaks': 'no mental breaks', 'bs.noInspire': 'no inspirations',
  'bs.noPoison': 'no food poisoning', 'bs.infertile': 'infertile', 'bs.fastHeal': 'heals 4x faster', 'bs.regrow': 'regenerates (100 HP a day)', 'bs.noDisease': 'immune to diseases',
  'bs.noFire': 'fire does nothing', 'bs.noToxic': 'toxic gas does nothing', 'bs.noVacuum': 'no vacuum burns (Odyssey)',
  'bs.help': 'These are the game\'s own settings on the hediff\'s first stage (totalBleedFactor, painFactor, disablesNeeds…): fine-tune them in the stages above or in Script.' });
Object.assign(window.I18N_ES, { 'bs.noBleed': 'no sangra', 'bs.noPain': 'no siente dolor', 'bs.noHunger': 'nunca tiene hambre (sin necesidad de comida)', 'bs.noRest': 'nunca se cansa (sin necesidad de descanso)', 'bs.noJoy': 'nunca se aburre (sin necesidad de diversión)',
  'bs.noComfort': 'sin necesidad de comodidad', 'bs.noBeauty': 'sin necesidad de belleza', 'bs.noOutdoors': 'sin necesidad de aire libre', 'bs.noSleep': 'no puede dormir', 'bs.noBreaks': 'sin crisis mentales', 'bs.noInspire': 'sin inspiraciones',
  'bs.noPoison': 'sin intoxicación alimentaria', 'bs.infertile': 'estéril', 'bs.fastHeal': 'se cura 4 veces más rápido', 'bs.regrow': 'se regenera (100 PV al día)', 'bs.noDisease': 'inmune a enfermedades',
  'bs.noFire': 'el fuego no le hace nada', 'bs.noToxic': 'el gas tóxico no le hace nada', 'bs.noVacuum': 'sin quemaduras de vacío (Odyssey)',
  'bs.help': 'Son los ajustes del propio juego en la primera etapa del hediff (totalBleedFactor, painFactor, disablesNeeds…): ajústalos en las etapas de arriba o en Código.' });
Object.assign(window.I18N_EN, { 'ws.translate': '🌐 Translate', 'tr.language': 'Language', 'tr.search': 'search…', 'tr.progress': '{ok} of {n} translated ({pct}%)', 'tr.copyEnglish': 'Fill the missing ones with English', 'tr.saved': 'Saved {n} translations for {lang}.',
  'tr.help': 'Every text of your mod (labels, descriptions, job and letter texts, messages of your rules…). Saved in Languages/<language>/DefInjected like the game\'s own translations. Orange = not translated yet.' });
Object.assign(window.I18N_ES, { 'ws.translate': '🌐 Traducir', 'tr.language': 'Idioma', 'tr.search': 'buscar…', 'tr.progress': '{ok} de {n} traducidos ({pct}%)', 'tr.copyEnglish': 'Rellenar los que faltan con el inglés', 'tr.saved': 'Guardadas {n} traducciones para {lang}.',
  'tr.help': 'Todos los textos de tu mod (nombres, descripciones, textos de trabajos y cartas, mensajes de tus reglas…). Se guardan en Languages/<idioma>/DefInjected como las traducciones del propio juego. Naranja = aún sin traducir.' });
// tools (toolsui.js)
Object.assign(window.I18N_EN, {
  'se.on.KeyPressed': 'its key is pressed', 'se.setting': 'only if setting', 'se.settingAtLeast': 'is at least', 'se.settingHelp': 'The key of a setting on your mod\'s settings page: the rule only runs while it is on (or at least the value).',
  'ms.label': 'name shown', 'ms.k.Switch': 'switch', 'ms.k.Slider': 'slider', 'ms.k.WholeNumber': 'whole number', 'ms.default': 'default', 'ms.add': '＋ Setting',
  'ms.help': 'Players see these in Options → Mod settings → your mod. Rules use them with "only if setting <key>". A switch is 1 (on) or 0 (off).',
  'tl.title': '5. More tools', 'tl.workshop': 'Prepare for the Steam Workshop', 'tl.version': 'Only add another game version', 'tl.update': 'Update this mod for this game', 'tl.behind': 'Which of my mods were left behind', 'tl.conflicts': 'Other mods touching the same things', 'tl.perf': 'Performance check (a test run)',
  'tl.wName': 'Name: {v}', 'tl.wAuthor': 'Author: {v}', 'tl.wPackage': 'packageId: {v}', 'tl.wDesc': 'Description ({n} letters; at least 40 is good)', 'tl.wVersions': 'Game versions listed in About.xml',
  'tl.wPreview': 'Preview.png ({s}; 640×360 is best)', 'tl.wNoPreview': 'No About/Preview.png yet (the picture on the Workshop)', 'tl.wId': 'Work files (Art, .rmsart…) are left out of the copy',
  'tl.makePreview': 'Make Preview.png from a picture…', 'tl.wHow': 'To upload: "Copy to game", open RimWorld with dev mode on, Mods → select your mod → "Upload to Steam Workshop" (the game uploads it with your Steam account). Updates: the same button again.',
  'tl.versionGo': 'Add this version', 'tl.vAbout': 'Added {v} to About.xml', 'tl.vCopied': 'Copied the {a} folder to {b}', 'tl.vLoadFolders': 'Added it to LoadFolders.xml', 'tl.vNothing': '{v} was already there.',
  'tl.vNext': 'Now choose {v} in "Game version" at the top and press "Check mod": the checker uses that version\'s fields and defs.',
  'tl.cWorking': 'Looking through your active mods…', 'tl.cSummary': '{defs} defs of yours · {same} also defined by another mod · {patches} patches of other mods touch them.', 'tl.cNone': 'No other active mod touches your things.',
  'tl.cSame': '{d} ({type}) is also defined by {mod}: the one loaded later replaces the other.', 'tl.cReplaces': '{d} ({type}) replaces the game\'s (or a DLC\'s) {d} - on purpose?', 'tl.cPatchYours': '{mod} patches your {d}.', 'tl.cPatchSame': '{mod} also patches {d}, like you.',
  'tl.perfStarted': 'The test run measures for a minute of game time; the result appears in the log on the right ("performance: … ticks per second; this mod\'s code: … ms per 1000 ticks").',
});
Object.assign(window.I18N_ES, {
  'se.on.KeyPressed': 'se pulsa su tecla', 'se.setting': 'solo si el ajuste', 'se.settingAtLeast': 'es al menos', 'se.settingHelp': 'La clave de un ajuste de la página de ajustes de tu mod: la regla solo se ejecuta mientras está activado (o al menos el valor).',
  'ms.label': 'nombre que se ve', 'ms.k.Switch': 'interruptor', 'ms.k.Slider': 'deslizador', 'ms.k.WholeNumber': 'número entero', 'ms.default': 'por defecto', 'ms.add': '＋ Ajuste',
  'ms.help': 'Los jugadores los ven en Opciones → Ajustes de mods → tu mod. Las reglas los usan con "solo si el ajuste <clave>". Un interruptor es 1 (activado) o 0 (desactivado).',
  'tl.title': '5. Más herramientas', 'tl.workshop': 'Preparar para el Steam Workshop', 'tl.version': 'Solo añadir otra versión del juego', 'tl.update': 'Actualizar este mod para este juego', 'tl.behind': 'Cuáles de mis mods se quedaron atrás', 'tl.conflicts': 'Otros mods que tocan lo mismo', 'tl.perf': 'Prueba de rendimiento (una partida de prueba)',
  'tl.wName': 'Nombre: {v}', 'tl.wAuthor': 'Autor: {v}', 'tl.wPackage': 'packageId: {v}', 'tl.wDesc': 'Descripción ({n} letras; al menos 40 está bien)', 'tl.wVersions': 'Versiones del juego en About.xml',
  'tl.wPreview': 'Preview.png ({s}; mejor 640×360)', 'tl.wNoPreview': 'Aún no hay About/Preview.png (la imagen del Workshop)', 'tl.wId': 'Los archivos de trabajo (Art, .rmsart…) se dejan fuera de la copia',
  'tl.makePreview': 'Crear Preview.png desde una imagen…', 'tl.wHow': 'Para subirlo: "Copiar al juego", abre RimWorld con el modo desarrollador, Mods → elige tu mod → "Upload to Steam Workshop" (el juego lo sube con tu cuenta de Steam). Actualizaciones: el mismo botón otra vez.',
  'tl.versionGo': 'Añadir esta versión', 'tl.vAbout': 'Añadida {v} a About.xml', 'tl.vCopied': 'Copiada la carpeta {a} a {b}', 'tl.vLoadFolders': 'Añadida a LoadFolders.xml', 'tl.vNothing': '{v} ya estaba.',
  'tl.vNext': 'Ahora elige {v} en "Versión del juego" arriba y pulsa "Revisar mod": el revisor usa los campos y defs de esa versión.',
  'tl.cWorking': 'Mirando tus mods activos…', 'tl.cSummary': '{defs} defs tuyas · {same} definidas también por otro mod · {patches} parches de otros mods las tocan.', 'tl.cNone': 'Ningún otro mod activo toca tus cosas.',
  'tl.cSame': '{d} ({type}) también la define {mod}: la que se carga después reemplaza a la otra.', 'tl.cReplaces': '{d} ({type}) reemplaza la del juego (o de un DLC) - ¿a propósito?', 'tl.cPatchYours': '{mod} parchea tu {d}.', 'tl.cPatchSame': '{mod} también parchea {d}, como tú.',
  'tl.perfStarted': 'La prueba mide durante un minuto de juego; el resultado sale en el registro de la derecha ("performance: … ticks per second; this mod\'s code: … ms per 1000 ticks").',
});
Object.assign(window.I18N_EN, { 'bd.noneOfType': 'None of your active mods has a {type}: turn on the mod that adds it (and restart the Studio), then try again.' });
Object.assign(window.I18N_ES, { 'bd.noneOfType': 'Ninguno de tus mods activos tiene un {type}: activa el mod que lo añade (y reinicia el Studio), y vuelve a probar.' });
Object.assign(window.I18N_EN, { 'wd.newAnimal': '＋ New animal here', 'wd.newPlant': '＋ New plant here', 'wd.lifeMade': '{d} made and added to this biome: open it to change it.' });
Object.assign(window.I18N_ES, { 'wd.newAnimal': '＋ Animal nuevo aquí', 'wd.newPlant': '＋ Planta nueva aquí', 'wd.lifeMade': '{d} creado y añadido a este bioma: ábrelo para cambiarlo.' });
Object.assign(window.I18N_EN, { 'ly.toPrefab': 'Export as a game prefab (PrefabDef)', 'ly.toKcsg': 'Export for KCSG (Vanilla Expanded)', 'ly.exportExists': '{d} is already there: delete it first to export again.',
  'ly.exportedPrefab': '{d} made: the game\'s own prefab (walls, things, floors; creatures are not part of prefabs).', 'ly.exportedKcsg': '{d} made for KCSG (needs Vanilla Expanded Framework; only loads when it is on).' });
Object.assign(window.I18N_ES, { 'ly.toPrefab': 'Exportar como prefab del juego (PrefabDef)', 'ly.toKcsg': 'Exportar para KCSG (Vanilla Expanded)', 'ly.exportExists': '{d} ya existe: bórralo antes de exportar otra vez.',
  'ly.exportedPrefab': '{d} creado: un prefab del propio juego (muros, cosas, suelos; las criaturas no van en los prefabs).', 'ly.exportedKcsg': '{d} creado para KCSG (necesita Vanilla Expanded Framework; solo se carga si está activo).' });
Object.assign(window.I18N_EN, { 'nm.patterns': 'Patterns (one per line)', 'nm.patternsHelp': 'How a name is built: [part] takes a random word of that list. People: "[first] [last]", nicknames in quotes: "[first] \'[nick]\' [last]". Factions: "the [adjective] [noun]".',
  'nm.parts': 'Lists of words (one per line)', 'nm.addPart': '＋ List', 'nm.previewTitle': 'Names it makes', 'nm.preview': '🎲 More names', 'nm.useFor': 'Use it for',
  'nm.noTargets': 'Your mod has no kind of people, xenotype, faction, culture or thing yet: you can still use these names for the game\'s own lists.', 'nm.use': 'Use', 'nm.used': '{d} now uses these names ({f}).',
  'nm.useHelp': 'Kinds of people and xenotypes can have different lists for men and women.',
  'nm.f.nameMaker': 'names (men, or everyone)', 'nm.f.nameMakerFemale': 'names for women', 'nm.f.factionNameMaker': 'the faction\'s name', 'nm.f.settlementNameMaker': 'its settlements\' names', 'nm.f.pawnNameMaker': 'people\'s names', 'nm.f.pawnNameMakerFemale': 'women\'s names' });
Object.assign(window.I18N_ES, { 'nm.patterns': 'Patrones (uno por línea)', 'nm.patternsHelp': 'Cómo se forma un nombre: [parte] toma una palabra al azar de esa lista. Personas: "[first] [last]", apodos entre comillas: "[first] \'[nick]\' [last]". Facciones: "the [adjective] [noun]".',
  'nm.parts': 'Listas de palabras (una por línea)', 'nm.addPart': '＋ Lista', 'nm.previewTitle': 'Nombres que crea', 'nm.preview': '🎲 Más nombres', 'nm.useFor': 'Usarlo para',
  'nm.noTargets': 'Tu mod aún no tiene tipo de gente, xenotipo, facción, cultura ni cosa: igual puedes usar estos nombres para las listas del propio juego.', 'nm.use': 'Usar', 'nm.used': '{d} ahora usa estos nombres ({f}).',
  'nm.useHelp': 'Los tipos de gente y los xenotipos pueden tener listas distintas para hombres y mujeres.',
  'nm.f.nameMaker': 'nombres (hombres, o todos)', 'nm.f.nameMakerFemale': 'nombres de mujeres', 'nm.f.factionNameMaker': 'el nombre de la facción', 'nm.f.settlementNameMaker': 'los nombres de sus poblados', 'nm.f.pawnNameMaker': 'nombres de personas', 'nm.f.pawnNameMakerFemale': 'nombres de mujeres' });
Object.assign(window.I18N_EN, { 'md.placeholder': 'No audio file chosen: a short silent placeholder was put in (placeholder.wav). Add your own file in the sound\'s panel.' });
Object.assign(window.I18N_ES, { 'md.placeholder': 'No se eligió archivo: se puso un marcador silencioso corto (placeholder.wav). Añade tu archivo en el panel del sonido.' });
Object.assign(window.I18N_EN, { 'nmk.title': '🎲 Procedural name maker', 'nmk.preset': 'start from a language', 'nmk.presetPick': '(pick one…)', 'nmk.learnTitle': 'Learn from names', 'nmk.learn': 'Learn the rules from these names',
  'nmk.learnHelp': 'Write a dozen names you like (commas or one per line): their vowels, consonants, syllables, shapes, lengths, first and last letters and weights become the rules below. Then tweak anything.',
  'nmk.letters': 'Letters and syllables (number = weight: how common)', 'nmk.weight': 'weight (how common)', 'nmk.vowels': 'vowels', 'nmk.consonants': 'consonants', 'nmk.clusters': 'pairs that start a syllable', 'nmk.codas': 'consonants that can close a syllable (empty = any)',
  'nmk.syllables': 'syllables', 'nmk.useSyllables': 'build names only from these syllables', 'nmk.shapeTitle': 'Shapes and length', 'nmk.shapes': 'syllable shapes (C consonant, V vowel, L capital, D digit, _ space)', 'nmk.lengths': 'syllables per name',
  'nmk.startShapes': 'first syllable shapes', 'nmk.endShapes': 'last', 'nmk.startLetters': 'names start with', 'nmk.endLetters': 'end with', 'nmk.cleanTitle': 'Clean-up rules', 'nmk.forbid': 'never these pairs', 'nmk.maxC': 'at most consonants in a row', 'nmk.maxV': 'vowels',
  'nmk.double': 'double letters allowed', 'nmk.sep': 'between syllables', 'nmk.chance': 'chance', 'nmk.affixTitle': 'Prefixes, suffixes, endings, titles', 'nmk.prefixes': 'prefixes', 'nmk.suffixes': 'suffixes (son:3:m = men only)', 'nmk.affixOn': 'prefixes / suffixes on',
  'nmk.on.both': 'first and last names', 'nmk.on.first': 'first names', 'nmk.on.last': 'last names', 'nmk.male': 'men\'s endings', 'nmk.female': 'women\'s endings', 'nmk.titles': 'titles / epithets', 'nmk.last': 'last names', 'nmk.lastNone': 'none', 'nmk.lastSame': 'the same rules',
  'nmk.capitalize': 'capital first letter', 'nmk.generateTitle': 'Generate names', 'nmk.howMany': 'how many', 'nmk.g.any': 'anyone', 'nmk.g.male': 'men', 'nmk.g.female': 'women', 'nmk.generate': '🎲 Generate',
  'nmk.toggleAll': 'tick / untick all', 'nmk.into': 'add the ticked ones to', 'nmk.keep': 'Add', 'nmk.kept': '{n} names added to [{p}].', 'nmk.useTitle': 'Use the rules', 'nmk.grammar': 'Write as the game\'s endless name grammar',
  'nmk.export': 'Export rules…', 'nmk.import': 'Import rules…', 'nmk.useHelp': 'A fixed list: generate, tick, add (every rule exact). Endless: the game invents names with these rules forever (some rules only approximate). Rules are saved with this name list (Art/names).',
  'nmk.grammarDone': 'Written as the game\'s grammar: the game invents new names with these rules.', 'nmk.approx': 'Only approximate in the game: {list}.', 'nmk.femaleMade': 'Also {d} for women (use it as "names for women").',
  'nmk.ap.forbid': 'never these pairs', 'nmk.ap.limits': 'letters in a row', 'nmk.ap.startEnd': 'first / last letters', 'nmk.ap.sep': '\' between syllables (all or none)', 'nmk.ap.double': 'double letters', 'nmk.ap.endingJoin': 'endings after a vowel', 'nmk.ap.last': 'last names (add a [last] part)' });
Object.assign(window.I18N_ES, { 'nmk.title': '🎲 Generador procedural de nombres', 'nmk.preset': 'empezar desde un idioma', 'nmk.presetPick': '(elige uno…)', 'nmk.learnTitle': 'Aprender de nombres', 'nmk.learn': 'Aprender las reglas de estos nombres',
  'nmk.learnHelp': 'Escribe una docena de nombres que te gusten (comas o uno por línea): sus vocales, consonantes, sílabas, formas, largos, primeras y últimas letras y pesos se convierten en las reglas de abajo. Luego ajusta lo que quieras.',
  'nmk.letters': 'Letras y sílabas (número = peso: lo común que es)', 'nmk.weight': 'peso (lo común que es)', 'nmk.vowels': 'vocales', 'nmk.consonants': 'consonantes', 'nmk.clusters': 'pares que empiezan una sílaba', 'nmk.codas': 'consonantes que pueden cerrar una sílaba (vacío = cualquiera)',
  'nmk.syllables': 'sílabas', 'nmk.useSyllables': 'formar nombres solo con estas sílabas', 'nmk.shapeTitle': 'Formas y largo', 'nmk.shapes': 'formas de sílaba (C consonante, V vocal, L mayúscula, D dígito, _ espacio)', 'nmk.lengths': 'sílabas por nombre',
  'nmk.startShapes': 'formas de la primera sílaba', 'nmk.endShapes': 'última', 'nmk.startLetters': 'los nombres empiezan con', 'nmk.endLetters': 'terminan con', 'nmk.cleanTitle': 'Reglas de limpieza', 'nmk.forbid': 'nunca estos pares', 'nmk.maxC': 'como mucho consonantes seguidas', 'nmk.maxV': 'vocales',
  'nmk.double': 'se permiten letras dobles', 'nmk.sep': 'entre sílabas', 'nmk.chance': 'probabilidad', 'nmk.affixTitle': 'Prefijos, sufijos, terminaciones, títulos', 'nmk.prefixes': 'prefijos', 'nmk.suffixes': 'sufijos (son:3:m = solo hombres)', 'nmk.affixOn': 'prefijos / sufijos en',
  'nmk.on.both': 'nombres y apellidos', 'nmk.on.first': 'nombres', 'nmk.on.last': 'apellidos', 'nmk.male': 'terminaciones de hombre', 'nmk.female': 'terminaciones de mujer', 'nmk.titles': 'títulos / epítetos', 'nmk.last': 'apellidos', 'nmk.lastNone': 'ninguno', 'nmk.lastSame': 'las mismas reglas',
  'nmk.capitalize': 'mayúscula inicial', 'nmk.generateTitle': 'Generar nombres', 'nmk.howMany': 'cuántos', 'nmk.g.any': 'cualquiera', 'nmk.g.male': 'hombres', 'nmk.g.female': 'mujeres', 'nmk.generate': '🎲 Generar',
  'nmk.toggleAll': 'marcar / desmarcar todos', 'nmk.into': 'añadir los marcados a', 'nmk.keep': 'Añadir', 'nmk.kept': '{n} nombres añadidos a [{p}].', 'nmk.useTitle': 'Usar las reglas', 'nmk.grammar': 'Escribir como gramática de nombres infinita del juego',
  'nmk.export': 'Exportar reglas…', 'nmk.import': 'Importar reglas…', 'nmk.useHelp': 'Lista fija: genera, marca, añade (cada regla exacta). Infinita: el juego inventa nombres con estas reglas para siempre (algunas reglas solo aproximadas). Las reglas se guardan con esta lista (Art/names).',
  'nmk.grammarDone': 'Escrito como gramática del juego: el juego inventa nombres nuevos con estas reglas.', 'nmk.approx': 'Solo aproximado en el juego: {list}.', 'nmk.femaleMade': 'También {d} para mujeres (úsalo como "nombres de mujeres").',
  'nmk.ap.forbid': 'nunca estos pares', 'nmk.ap.limits': 'letras seguidas', 'nmk.ap.startEnd': 'primeras / últimas letras', 'nmk.ap.sep': '\' entre sílabas (todas o ninguna)', 'nmk.ap.double': 'letras dobles', 'nmk.ap.endingJoin': 'terminaciones tras vocal', 'nmk.ap.last': 'apellidos (añade una parte [last])' });
Object.assign(window.I18N_EN, { 'sp.make': 'Make this race a species (repair, materials, sunlight, cold blood, no aging…)', 'sp.makeHelp': 'Adds the species settings to this race. Its nature (body switches) goes on a hediff it always has: see the species starts in ＋ New → Species.',
  'sp.f.noAging': 'never ages', 'sp.f.coldBlooded': 'cold-blooded (slower in the cold)', 'sp.f.warmFrom': 'full speed from (°C)', 'sp.f.sunFeedPerHour': 'sunlight feeds it (food per hour, 0 = no)', 'sp.f.selfRepairPerDay': 'self-repair (points per day)',
  'sp.f.regrowDays': 'lost parts grow back after (days, 0 = never)', 'sp.f.stationRepairPerHour': 'repair station: points per hour', 'sp.f.repairPerItem': 'repair job: points per item', 'sp.f.repairWith': 'others repair it with (items)', 'sp.f.materials': 'made of one of (materials: golems)',
  'sp.f.materialColor': 'takes the colour of its material', 'sp.f.repairPermanent': 'repair also fixes scars and old wounds',
  'sp.help': 'Repair instead of healing: set its natural healing to 0 on its nature hediff (body switches), then self-repair, a repair station (it goes by itself when hurt) and / or the repair job (doctors use the items).',
  'sp.lookMake': 'Add a look (colours, heads, HAR body)', 'sp.lookHelp': 'Skin and hair tones and own heads work with and without HAR; body pictures, sizes and addons need HAR (a patch that only runs when HAR is on).',
  'sp.skin': 'Skin tones (the game\'s bodies are greyscale: they take these colours)', 'sp.hair': 'Hair tones', 'sp.to': 'to', 'sp.range': 'a range: any tone between the two colours', 'sp.addTone': 'colour', 'sp.samples': 'other samples',
  'sp.heads': 'Heads (own heads work with and without HAR; ordinary humans never get them)', 'sp.gameHeads': 'the game\'s human heads', 'sp.addHead': 'own head (draw it)', 'sp.g.Male': 'for men', 'sp.g.Female': 'for women', 'sp.g.None': 'for anyone',
  'sp.harOnly': 'With HAR only', 'sp.body': 'own body pictures (folder; empty = the game\'s bodies)', 'sp.bodyPh': 'empty = human bodies', 'sp.draw': 'draw', 'sp.drawSize': 'body size', 'sp.headSize': 'head size', 'sp.headOffset': 'head offset x / y',
  'sp.addons': 'Body addons (tails, ears, horns, antennas…)', 'sp.addAddon': 'addon', 'sp.ch.skin': 'skin colour', 'sp.ch.hair': 'hair colour', 'sp.ch.none': 'own colours', 'sp.front': 'in front of the body', 'sp.inBed': 'shown in bed', 'sp.layer': 'layer (+ in front, - behind)',
  'sp.harHelp': 'Offsets are in cells (x right, y up) for each facing; west mirrors east. The same offset is used for every body type.' });
Object.assign(window.I18N_ES, { 'sp.make': 'Hacer de esta raza una especie (reparación, materiales, luz solar, sangre fría, sin envejecer…)', 'sp.makeHelp': 'Añade los ajustes de especie a esta raza. Su naturaleza (interruptores del cuerpo) va en un hediff que siempre tiene: mira los inicios de especies en ＋ Nuevo → Especies.',
  'sp.f.noAging': 'nunca envejece', 'sp.f.coldBlooded': 'sangre fría (más lento con frío)', 'sp.f.warmFrom': 'velocidad completa desde (°C)', 'sp.f.sunFeedPerHour': 'la luz solar lo alimenta (comida por hora, 0 = no)', 'sp.f.selfRepairPerDay': 'autorreparación (puntos por día)',
  'sp.f.regrowDays': 'las partes perdidas vuelven a crecer tras (días, 0 = nunca)', 'sp.f.stationRepairPerHour': 'estación de reparación: puntos por hora', 'sp.f.repairPerItem': 'trabajo de reparar: puntos por objeto', 'sp.f.repairWith': 'otros lo reparan con (objetos)', 'sp.f.materials': 'hecho de uno de (materiales: gólems)',
  'sp.f.materialColor': 'toma el color de su material', 'sp.f.repairPermanent': 'reparar también arregla cicatrices y heridas viejas',
  'sp.help': 'Reparar en vez de curar: pon su curación natural a 0 en su hediff de naturaleza (interruptores del cuerpo), luego autorreparación, una estación de reparación (va sola cuando está herido) y / o el trabajo de reparar (los médicos usan los objetos).',
  'sp.lookMake': 'Añadir un aspecto (colores, cabezas, cuerpo HAR)', 'sp.lookHelp': 'Los tonos de piel y pelo y las cabezas propias funcionan con y sin HAR; las imágenes del cuerpo, tamaños y añadidos necesitan HAR (un parche que solo se aplica con HAR activo).',
  'sp.skin': 'Tonos de piel (los cuerpos del juego son en escala de grises: toman estos colores)', 'sp.hair': 'Tonos de pelo', 'sp.to': 'a', 'sp.range': 'un rango: cualquier tono entre los dos colores', 'sp.addTone': 'color', 'sp.samples': 'otras muestras',
  'sp.heads': 'Cabezas (las propias funcionan con y sin HAR; los humanos normales nunca las tienen)', 'sp.gameHeads': 'las cabezas humanas del juego', 'sp.addHead': 'cabeza propia (dibújala)', 'sp.g.Male': 'para hombres', 'sp.g.Female': 'para mujeres', 'sp.g.None': 'para cualquiera',
  'sp.harOnly': 'Solo con HAR', 'sp.body': 'imágenes propias del cuerpo (carpeta; vacío = los cuerpos del juego)', 'sp.bodyPh': 'vacío = cuerpos humanos', 'sp.draw': 'dibujar', 'sp.drawSize': 'tamaño del cuerpo', 'sp.headSize': 'tamaño de la cabeza', 'sp.headOffset': 'desplazamiento de la cabeza x / y',
  'sp.addons': 'Añadidos del cuerpo (colas, orejas, cuernos, antenas…)', 'sp.addAddon': 'añadido', 'sp.ch.skin': 'color de piel', 'sp.ch.hair': 'color de pelo', 'sp.ch.none': 'colores propios', 'sp.front': 'delante del cuerpo', 'sp.inBed': 'se ve en la cama', 'sp.layer': 'capa (+ delante, - detrás)',
  'sp.harHelp': 'Los desplazamientos son en casillas (x derecha, y arriba) para cada lado; el oeste refleja el este. Se usa el mismo desplazamiento para cada tipo de cuerpo.' });
Object.assign(window.I18N_EN, { 'det.button': '⤢ Detail', 'det.tip': 'More or less pixels for the same size in the game (×2, ×4, ÷2)', 'det.title': 'Detail (resolution)', 'det.detail': 'detail', 'det.now': 'Now {w} × {h} pixels.',
  'det.help': 'The game draws a texture at the thing\'s size, whatever its pixels: a ×2 or ×4 picture fits the same pawn or item, with more detail. Paint layers, shapes, references and side guides grow with it.',
  'det.smooth': 'smooth (for painted art; off keeps pixel art sharp)', 'det.fit': 'fit', 'det.fitTip': 'Make the reference fill the picture' });
Object.assign(window.I18N_ES, { 'det.button': '⤢ Detalle', 'det.tip': 'Más o menos píxeles para el mismo tamaño en el juego (×2, ×4, ÷2)', 'det.title': 'Detalle (resolución)', 'det.detail': 'detalle', 'det.now': 'Ahora {w} × {h} píxeles.',
  'det.help': 'El juego dibuja una textura al tamaño de la cosa, tenga los píxeles que tenga: una imagen ×2 o ×4 encaja en el mismo personaje u objeto, con más detalle. Las capas de pintura, formas, referencias y guías de lados crecen con ella.',
  'det.smooth': 'suave (para arte pintado; sin marcar mantiene nítido el pixel art)', 'det.fit': 'ajustar', 'det.fitTip': 'Hacer que la referencia llene la imagen' });
Object.assign(window.I18N_EN, { 'det.any': 'or any:', 'det.orSize': 'or exact size:' });
Object.assign(window.I18N_ES, { 'det.any': 'o cualquiera:', 'det.orSize': 'o tamaño exacto:' });
Object.assign(window.I18N_EN, { 'mq.button': '🧍 Mannequin', 'mq.race': 'race', 'mq.human': 'Human', 'mq.body': 'body', 'mq.head': 'head', 'mq.defaultHead': 'normal head', 'mq.hair': 'hair', 'mq.bald': 'bald', 'mq.sample': 'race colours',
  'mq.wearing': 'wearing / holding', 'mq.addPh': '+ apparel or weapon…', 'mq.notFound': 'No apparel or weapon named {d}.', 'mq.aiming': 'aiming', 'mq.angle': 'aim angle' });
Object.assign(window.I18N_ES, { 'mq.button': '🧍 Maniquí', 'mq.race': 'raza', 'mq.human': 'Humano', 'mq.body': 'cuerpo', 'mq.head': 'cabeza', 'mq.defaultHead': 'cabeza normal', 'mq.hair': 'pelo', 'mq.bald': 'calvo', 'mq.sample': 'colores de la raza',
  'mq.wearing': 'lleva / sostiene', 'mq.addPh': '+ ropa o arma…', 'mq.notFound': 'No hay ropa ni arma llamada {d}.', 'mq.aiming': 'apuntando', 'mq.angle': 'ángulo de apuntado' });
Object.assign(window.I18N_EN, { 'sc.top': 'The start', 'sc.summary': 'summary (shown in the scenario list)', 'sc.faction': 'player faction', 'sc.people': 'starting people', 'sc.anyPeople': 'colonists picked from a list', 'sc.kindPeople': 'chosen kinds of people (a species…)',
  'sc.count': 'how many', 'sc.choices': 'picked from', 'sc.addKind': '＋ kind of people…', 'sc.arrive': 'they arrive', 'sc.arrive.Standing': 'standing (walking in)', 'sc.arrive.DropPods': 'in drop pods', 'sc.arrive.Gravship': 'in a gravship (Odyssey)',
  'sc.opening': 'opening text (shown when the game starts)', 'sc.openingPh': 'The three of you wake up to sirens…', 'sc.parts': 'Everything else (in order)', 'sc.addPart': 'part…', 'sc.g.items': 'Start with', 'sc.g.people': 'The people', 'sc.g.rules': 'Rules and world',
  'sc.p.StartingThing_Defined': 'start with items', 'sc.p.ScatterThingsNearPlayerStart': 'items near the start', 'sc.p.ScatterThingsAnywhere': 'things scattered on the map', 'sc.p.StartingAnimal': 'start with animals', 'sc.p.StartingResearch': 'start with research',
  'sc.p.StartingMech': 'start with a mechanoid (Biotech)', 'sc.p.ForcedHediff': 'health condition', 'sc.p.ForcedTrait': 'forced trait', 'sc.p.Naked': 'naked', 'sc.p.SetNeedLevel': 'need level (hungry, tired…)', 'sc.p.PawnFilter_Age': 'age range',
  'sc.p.OnPawnDeathExplode': 'explode when they die', 'sc.p.StatFactor': 'stat multiplier', 'sc.p.NoPossessions': 'no possessions', 'sc.p.DisableIncident': 'this event never happens', 'sc.p.CreateIncident': 'this event happens on day…',
  'sc.p.Rule_DisallowBuilding': 'can\'t build this', 'sc.p.Rule_DisallowDesignator_Mine': 'can\'t mine', 'sc.p.Rule_DisallowDesignator_Hunt': 'can\'t hunt', 'sc.p.Rule_DisallowDesignator_Tame': 'can\'t tame', 'sc.p.Rule_DisallowDesignator_ZoneAdd_Growing': 'can\'t sow',
  'sc.p.PermanentGameCondition': 'permanent condition (fallout, winter…)', 'sc.f.thingDef': 'item', 'sc.f.count': 'count', 'sc.f.animalKind': 'animal', 'sc.f.project': 'research', 'sc.f.hediff': 'condition', 'sc.f.trait': 'trait', 'sc.f.chance': 'chance',
  'sc.f.context': 'who', 'sc.f.need': 'need', 'sc.f.levelRange': 'level', 'sc.f.allowedAgeRange': 'ages', 'sc.f.stat': 'stat', 'sc.f.factor': '×', 'sc.f.incident': 'event', 'sc.f.minDays': 'from day', 'sc.f.maxDays': 'to day', 'sc.f.building': 'building',
  'sc.f.gameCondition': 'condition', 'sc.f.severityRange': 'severity', 'sc.f.radius': 'radius', 'sc.f.damage': 'damage', 'sc.f.mechKind': 'mech', 'sc.f.allowRoofed': 'under roofs too', 'sc.f.bondToRandomPlayerPawnChance': 'bond chance', 'sc.f.overseenByPlayerPawnChance': 'controlled chance', 'sc.f.stuff': 'material', 'sc.f.quality': 'quality',
  'sc.help': 'Names are checked by Check mod (items, research, events, conditions…). Your own defs work too: start with your species, your items, your research.' });
Object.assign(window.I18N_ES, { 'sc.top': 'El inicio', 'sc.summary': 'resumen (se ve en la lista de escenarios)', 'sc.faction': 'facción del jugador', 'sc.people': 'gente inicial', 'sc.anyPeople': 'colonos elegidos de una lista', 'sc.kindPeople': 'tipos de gente elegidos (una especie…)',
  'sc.count': 'cuántos', 'sc.choices': 'elegidos entre', 'sc.addKind': '＋ tipo de gente…', 'sc.arrive': 'llegan', 'sc.arrive.Standing': 'de pie (caminando)', 'sc.arrive.DropPods': 'en cápsulas', 'sc.arrive.Gravship': 'en una gravinave (Odyssey)',
  'sc.opening': 'texto inicial (se ve al empezar la partida)', 'sc.openingPh': 'Los tres despertáis con las sirenas…', 'sc.parts': 'Todo lo demás (en orden)', 'sc.addPart': 'parte…', 'sc.g.items': 'Empezar con', 'sc.g.people': 'La gente', 'sc.g.rules': 'Reglas y mundo',
  'sc.p.StartingThing_Defined': 'empezar con objetos', 'sc.p.ScatterThingsNearPlayerStart': 'objetos cerca del inicio', 'sc.p.ScatterThingsAnywhere': 'cosas repartidas por el mapa', 'sc.p.StartingAnimal': 'empezar con animales', 'sc.p.StartingResearch': 'empezar con investigación',
  'sc.p.StartingMech': 'empezar con un mecanoide (Biotech)', 'sc.p.ForcedHediff': 'estado de salud', 'sc.p.ForcedTrait': 'rasgo forzado', 'sc.p.Naked': 'desnudos', 'sc.p.SetNeedLevel': 'nivel de necesidad (hambre, cansancio…)', 'sc.p.PawnFilter_Age': 'rango de edad',
  'sc.p.OnPawnDeathExplode': 'explotan al morir', 'sc.p.StatFactor': 'multiplicador de estadística', 'sc.p.NoPossessions': 'sin pertenencias', 'sc.p.DisableIncident': 'este evento nunca pasa', 'sc.p.CreateIncident': 'este evento pasa el día…',
  'sc.p.Rule_DisallowBuilding': 'no se puede construir esto', 'sc.p.Rule_DisallowDesignator_Mine': 'no se puede minar', 'sc.p.Rule_DisallowDesignator_Hunt': 'no se puede cazar', 'sc.p.Rule_DisallowDesignator_Tame': 'no se puede domar', 'sc.p.Rule_DisallowDesignator_ZoneAdd_Growing': 'no se puede sembrar',
  'sc.p.PermanentGameCondition': 'condición permanente (lluvia tóxica, invierno…)', 'sc.f.thingDef': 'objeto', 'sc.f.count': 'cantidad', 'sc.f.animalKind': 'animal', 'sc.f.project': 'investigación', 'sc.f.hediff': 'estado', 'sc.f.trait': 'rasgo', 'sc.f.chance': 'probabilidad',
  'sc.f.context': 'quién', 'sc.f.need': 'necesidad', 'sc.f.levelRange': 'nivel', 'sc.f.allowedAgeRange': 'edades', 'sc.f.stat': 'estadística', 'sc.f.factor': '×', 'sc.f.incident': 'evento', 'sc.f.minDays': 'desde el día', 'sc.f.maxDays': 'hasta el día', 'sc.f.building': 'edificio',
  'sc.f.gameCondition': 'condición', 'sc.f.severityRange': 'gravedad', 'sc.f.radius': 'radio', 'sc.f.damage': 'daño', 'sc.f.mechKind': 'mecanoide', 'sc.f.allowRoofed': 'también bajo techo', 'sc.f.bondToRandomPlayerPawnChance': 'prob. de vínculo', 'sc.f.overseenByPlayerPawnChance': 'prob. de control', 'sc.f.stuff': 'material', 'sc.f.quality': 'calidad',
  'sc.help': 'Los nombres los revisa Revisar mod (objetos, investigación, eventos, condiciones…). Tus propias defs también sirven: empieza con tu especie, tus objetos, tu investigación.' });
Object.assign(window.I18N_EN, { 'pl.rooms': 'Room types (the game picks by weight, places, sizes and joins them)', 'pl.weight': 'weight', 'pl.open': 'open this room type', 'pl.addRoom': 'room type…', 'pl.newRoom': 'new room type',
  'pl.build': 'Walls, doors, corridors', 'pl.f.wallDef': 'wall', 'pl.f.wallStuffDef': 'wall material', 'pl.f.doorDef': 'door', 'pl.f.doorStuffDef': 'door material', 'pl.f.corridorDef': 'corridor room type', 'pl.f.minRoomWidth': 'smallest room width', 'pl.f.minRoomHeight': 'smallest room height',
  'pl.f.shouldDamage': 'ruined (broken walls)', 'pl.f.noRoof': 'no roof', 'pl.where': 'Where it appears', 'pl.onColony': 'on new colony maps', 'pl.asStart': 'as the start map of a scenario', 'pl.pickScenario': 'pick a scenario…', 'pl.onSite': 'on a quest site (site part)', 'pl.sitePh': 'a SitePartDef, e.g. your own',
  'pl.help': 'Like the game\'s ancient ruins: rooms are made by hand, the layout is new on every map. A scenario start uses its own map generator (like the player\'s + this place).',
  'pl.doneColony': 'Added to new colony maps (a patch on the player\'s map generator).', 'pl.doneScenario': 'The scenario {s} now starts on a map with this place.', 'pl.doneSite': 'Placed on maps of the site part {s}.',
  'pl.floors': 'Floor', 'pl.floorTypes': 'floors (one is picked)', 'pl.edge': 'floor along the walls', 'pl.prefabs': 'Furniture groups (prefabs)', 'pl.per100': 'per 100 cells', 'pl.perEdge': 'per 10 wall cells', 'pl.minMax': 'min~max',
  'pl.addPrefab': 'furniture group…', 'pl.myPrefabs': 'my prefabs', 'pl.fromLayout': 'from my painted layouts (made into a prefab)', 'pl.gamePrefabs': 'the game\'s', 'pl.scatter': 'Scattered things (items, filth, chunks)', 'pl.groups': 'groups per 100 cells', 'pl.items': 'per group', 'pl.scatterPh': '+ thing, e.g. Filth_Dirt, ComponentIndustrial',
  'pl.sizeFlags': 'Size and rules', 'pl.f.minSingleRectWidth': 'smallest width', 'pl.f.minSingleRectHeight': 'smallest height', 'pl.f.canMergeWithAdjacentRoom': 'can merge with the room next to it', 'pl.f.isValidPlayerSpawnRoom': 'colonists may start here', 'pl.f.spawnJunk': 'junk and filth' });
Object.assign(window.I18N_ES, { 'pl.rooms': 'Tipos de habitación (el juego elige por peso, coloca, dimensiona y une)', 'pl.weight': 'peso', 'pl.open': 'abrir este tipo de habitación', 'pl.addRoom': 'tipo de habitación…', 'pl.newRoom': 'tipo de habitación nuevo',
  'pl.build': 'Paredes, puertas, pasillos', 'pl.f.wallDef': 'pared', 'pl.f.wallStuffDef': 'material de pared', 'pl.f.doorDef': 'puerta', 'pl.f.doorStuffDef': 'material de puerta', 'pl.f.corridorDef': 'tipo de habitación de pasillo', 'pl.f.minRoomWidth': 'ancho mínimo de habitación', 'pl.f.minRoomHeight': 'alto mínimo de habitación',
  'pl.f.shouldDamage': 'en ruinas (paredes rotas)', 'pl.f.noRoof': 'sin techo', 'pl.where': 'Dónde aparece', 'pl.onColony': 'en mapas de colonia nuevos', 'pl.asStart': 'como mapa inicial de un escenario', 'pl.pickScenario': 'elige un escenario…', 'pl.onSite': 'en un sitio de misión (parte de sitio)', 'pl.sitePh': 'un SitePartDef, p. ej. el tuyo',
  'pl.help': 'Como las ruinas antiguas del juego: las habitaciones se hacen a mano, la distribución es nueva en cada mapa. Un inicio de escenario usa su propio generador de mapa (como el del jugador + este lugar).',
  'pl.doneColony': 'Añadido a los mapas de colonia nuevos (un parche en el generador de mapa del jugador).', 'pl.doneScenario': 'El escenario {s} ahora empieza en un mapa con este lugar.', 'pl.doneSite': 'Colocado en mapas de la parte de sitio {s}.',
  'pl.floors': 'Suelo', 'pl.floorTypes': 'suelos (se elige uno)', 'pl.edge': 'suelo junto a las paredes', 'pl.prefabs': 'Grupos de muebles (prefabs)', 'pl.per100': 'por 100 casillas', 'pl.perEdge': 'por 10 casillas de pared', 'pl.minMax': 'mín~máx',
  'pl.addPrefab': 'grupo de muebles…', 'pl.myPrefabs': 'mis prefabs', 'pl.fromLayout': 'de mis diseños pintados (convertidos en prefab)', 'pl.gamePrefabs': 'los del juego', 'pl.scatter': 'Cosas repartidas (objetos, suciedad, trozos)', 'pl.groups': 'grupos por 100 casillas', 'pl.items': 'por grupo', 'pl.scatterPh': '+ cosa, p. ej. Filth_Dirt, ComponentIndustrial',
  'pl.sizeFlags': 'Tamaño y reglas', 'pl.f.minSingleRectWidth': 'ancho mínimo', 'pl.f.minSingleRectHeight': 'alto mínimo', 'pl.f.canMergeWithAdjacentRoom': 'puede unirse con la habitación de al lado', 'pl.f.isValidPlayerSpawnRoom': 'los colonos pueden empezar aquí', 'pl.f.spawnJunk': 'basura y suciedad' });
Object.assign(window.I18N_EN, { 'pl.size': 'Size, how many, owner, defenders', 'pl.oldGen': 'This place uses the game\'s ruins step (fills 15-30 % of the map, needs Odyssey). New places use the Studio\'s step with a size you choose.',
  'pl.g.width': 'width (cells, from~to)', 'pl.g.height': 'height (cells, from~to)', 'pl.g.count': 'how many on a map', 'pl.g.nearCenter': 'near the middle of the map', 'pl.g.owner': 'owned by', 'pl.o.Nobody': 'nobody', 'pl.o.AncientsHostile': 'hostile ancients',
  'pl.o.Insects': 'insects', 'pl.o.Faction': 'a faction (write it)', 'pl.o.Player': 'the player', 'pl.defender': 'defenders', 'pl.addDefender': 'defenders inside (they guard it)…' });
Object.assign(window.I18N_ES, { 'pl.size': 'Tamaño, cuántos, dueño, defensores', 'pl.oldGen': 'Este lugar usa el paso de ruinas del juego (llena el 15-30 % del mapa, necesita Odyssey). Los lugares nuevos usan el paso del Studio con el tamaño que elijas.',
  'pl.g.width': 'ancho (casillas, de~a)', 'pl.g.height': 'alto (casillas, de~a)', 'pl.g.count': 'cuántos en un mapa', 'pl.g.nearCenter': 'cerca del centro del mapa', 'pl.g.owner': 'de', 'pl.o.Nobody': 'nadie', 'pl.o.AncientsHostile': 'antiguos hostiles',
  'pl.o.Insects': 'insectos', 'pl.o.Faction': 'una facción (escríbela)', 'pl.o.Player': 'el jugador', 'pl.defender': 'defensores', 'pl.addDefender': 'defensores dentro (lo vigilan)…' });
Object.assign(window.I18N_EN, { 'split.tip': 'Drag to resize (double-click: default width)' });
Object.assign(window.I18N_ES, { 'split.tip': 'Arrastra para cambiar el tamaño (doble clic: ancho por defecto)' });
Object.assign(window.I18N_EN, {
  'busy.game': 'Reading your game', 'busy.open': 'Opening the project', 'busy.openBrain': 'Opening the project: reading its defs',
  'busy.openFiles': 'Opening the project: listing its files', 'busy.ov': 'Drawing the overview', 'busy.ovDefs': 'Overview: checking the defs',
  'busy.ovPics': 'Overview: loading pictures',
  'll.button': 'This name and description in other languages (any of the game\'s languages)', 'll.title': 'Other languages: {def}', 'll.lang': 'Language',
  'll.help': 'Write this def\'s texts in the language you pick (empty = the game shows the English). They are saved like the Translate tab does: Languages\\<language>\\DefInjected. The chips are the languages that already have some of its texts.',
  'll.none': 'This def has no texts to translate yet (give it a name first).', 'll.saved': '{n} text(s) saved in {lang}',
  'mq.dragHelp': 'Drag a body addon or an implant on the pawn to move it (saved for the facing you see).', 'mq.dragSaved': '{what} moved ({side}): x {x}, height {z} - saved',
  'mq.dragGame': '{what} is the game\'s: make your own copy of it to move it', 'mq.dragNoRace': 'Pick one of your species to move its addons',
  'mq.face.south': 'front', 'mq.face.north': 'back', 'mq.face.east': 'side', 'mq.face.west': 'other side',
  'busy.check': 'Checking the mod', 'busy.events': 'Building the Studio Events DLL', 'busy.copy': 'Copying the mod to the game',
  'busy.testEvents': 'Test run: building the Studio Events DLL', 'busy.testCopy': 'Test run: copying the mod to the game',
  'busy.testPrepare': 'Test run: preparing the game', 'busy.testRunning': 'Test run: the game is open',
});
Object.assign(window.I18N_ES, {
  'busy.game': 'Leyendo tu juego', 'busy.open': 'Abriendo el proyecto', 'busy.openBrain': 'Abriendo el proyecto: leyendo sus defs',
  'busy.openFiles': 'Abriendo el proyecto: listando sus archivos', 'busy.ov': 'Dibujando la vista general', 'busy.ovDefs': 'Vista general: revisando las defs',
  'busy.ovPics': 'Vista general: cargando imágenes',
  'll.button': 'Este nombre y descripción en otros idiomas (cualquiera de los del juego)', 'll.title': 'Otros idiomas: {def}', 'll.lang': 'Idioma',
  'll.help': 'Escribe los textos de esta def en el idioma que elijas (vacío = el juego muestra el inglés). Se guardan como en la pestaña Traducir: Languages\\<idioma>\\DefInjected. Las fichas son los idiomas que ya tienen alguno de sus textos.',
  'll.none': 'Esta def aún no tiene textos que traducir (ponle un nombre primero).', 'll.saved': '{n} texto(s) guardado(s) en {lang}',
  'mq.dragHelp': 'Arrastra un añadido del cuerpo o un implante sobre el personaje para moverlo (se guarda para el lado que ves).', 'mq.dragSaved': '{what} movido ({side}): x {x}, altura {z} - guardado',
  'mq.dragGame': '{what} es del juego: haz tu propia copia para moverlo', 'mq.dragNoRace': 'Elige una de tus especies para mover sus añadidos',
  'mq.face.south': 'frente', 'mq.face.north': 'espalda', 'mq.face.east': 'lado', 'mq.face.west': 'otro lado',
  'busy.check': 'Revisando el mod', 'busy.events': 'Construyendo la DLL de Studio Events', 'busy.copy': 'Copiando el mod al juego',
  'busy.testEvents': 'Prueba: construyendo la DLL de Studio Events', 'busy.testCopy': 'Prueba: copiando el mod al juego',
  'busy.testPrepare': 'Prueba: preparando el juego', 'busy.testRunning': 'Prueba: el juego está abierto',
});
Object.assign(window.I18N_EN, {
  'mq.beard': 'beard', 'mq.none': '(none)', 'mq.faceTattoo': 'face tattoo', 'mq.bodyTattoo': 'body tattoo', 'mq.implants': 'implants', 'mq.addImplant': '+ implant / bionic…',
  'mq.side.left': 'left', 'mq.side.right': 'right', 'mq.addons': 'HAR addons', 'mq.save': 'Save picture', 'mq.saveTip': 'Saves what you see into Art\\mannequin (a work folder, not copied to the game).',
  'mq.workshop': 'Workshop picture', 'mq.workshopTip': 'The pawn from the front, the side and the back on a 640×360 picture, saved as About\\Preview.png (what the game\'s mod list and the Workshop show).',
  'mq.overwrite': 'About\\Preview.png already exists. Replace it with the mannequin picture?', 'mq.saved': 'Saved: {f}',
});
Object.assign(window.I18N_ES, {
  'mq.beard': 'barba', 'mq.none': '(ninguno)', 'mq.faceTattoo': 'tatuaje de cara', 'mq.bodyTattoo': 'tatuaje de cuerpo', 'mq.implants': 'implantes', 'mq.addImplant': '+ implante / biónico…',
  'mq.side.left': 'izquierdo', 'mq.side.right': 'derecho', 'mq.addons': 'añadidos HAR', 'mq.save': 'Guardar imagen', 'mq.saveTip': 'Guarda lo que ves en Art\\mannequin (carpeta de trabajo, no se copia al juego).',
  'mq.workshop': 'Imagen para Workshop', 'mq.workshopTip': 'El peón de frente, de lado y de espaldas en una imagen de 640×360, guardada como About\\Preview.png (la que muestran la lista de mods del juego y el Workshop).',
  'mq.overwrite': 'About\\Preview.png ya existe. ¿Cambiarla por la imagen del maniquí?', 'mq.saved': 'Guardada: {f}',
});
Object.assign(window.I18N_EN, {
  'nm.f.playerInitialSettlementNameMaker': 'the name of the first colony', 'nm.f.art': 'its art titles (sculptures, art weapons…)',
  'nm.gameLists': 'The game\'s own name lists', 'nm.how.add': 'add these names', 'nm.how.replace': 'only these names',
  'nm.game.NamerGravship': 'gravship names', 'nm.game.NamerInitialSettlementColony': 'your first colony\'s name', 'nm.game.NamerSettlementOutlander': 'outlander towns',
  'nm.game.NamerFactionOutlander': 'outlander factions', 'nm.game.NamerSettlementTribal': 'tribal villages', 'nm.game.NamerFactionTribal': 'tribal factions',
  'nm.game.NamerSettlementPirate': 'pirate bases', 'nm.game.NamerFactionPirate': 'pirate factions', 'nm.game.NamerArtSculpture': 'sculpture titles',
  'nm.game.NamerArtFurniture': 'furniture art titles', 'nm.game.NamerArtWeaponGun': 'art gun titles', 'nm.game.NamerArtWeaponMelee': 'art melee weapon titles',
  'nm.gameUsed': 'The game\'s {d} now uses this list ({how}): Patches\\Names_<list>.xml.',
  'nm.helpers': '+ {n} lists made by the 🎲 name maker\'s rules (not shown; written again when you press "Write as the game\'s endless grammar").',
  'nmk.wholeName': 'the whole name', 'nmk.intoPart': 'for', 'nmk.grammarPart': 'The rules now invent the words of [{p}]; your patterns and other lists stay.',
});
Object.assign(window.I18N_ES, {
  'nm.f.playerInitialSettlementNameMaker': 'el nombre de la primera colonia', 'nm.f.art': 'sus títulos de arte (esculturas, armas de arte…)',
  'nm.gameLists': 'Las listas de nombres del propio juego', 'nm.how.add': 'añadir estos nombres', 'nm.how.replace': 'solo estos nombres',
  'nm.game.NamerGravship': 'nombres de gravship', 'nm.game.NamerInitialSettlementColony': 'el nombre de tu primera colonia', 'nm.game.NamerSettlementOutlander': 'pueblos forasteros',
  'nm.game.NamerFactionOutlander': 'facciones forasteras', 'nm.game.NamerSettlementTribal': 'aldeas tribales', 'nm.game.NamerFactionTribal': 'facciones tribales',
  'nm.game.NamerSettlementPirate': 'bases piratas', 'nm.game.NamerFactionPirate': 'facciones piratas', 'nm.game.NamerArtSculpture': 'títulos de esculturas',
  'nm.game.NamerArtFurniture': 'títulos de arte de muebles', 'nm.game.NamerArtWeaponGun': 'títulos de armas de fuego de arte', 'nm.game.NamerArtWeaponMelee': 'títulos de armas cuerpo a cuerpo de arte',
  'nm.gameUsed': 'El {d} del juego ahora usa esta lista ({how}): Patches\\Names_<lista>.xml.',
  'nm.helpers': '+ {n} listas hechas por las reglas del 🎲 creador de nombres (no se muestran; se escriben de nuevo al pulsar "Escribir como gramática infinita del juego").',
  'nmk.wholeName': 'el nombre entero', 'nmk.intoPart': 'para', 'nmk.grammarPart': 'Las reglas ahora inventan las palabras de [{p}]; tus patrones y otras listas se quedan.',
});
Object.assign(window.I18N_EN, {
  'pl.outdoor': 'Outdoor pieces around it', 'pl.way.Ring': 'a ring around', 'pl.way.Scatter': 'scattered around', 'pl.way.CampSpot': 'camp spots (+ bedrolls)',
  'pl.o.piece': 'piece', 'pl.o.thing': 'what (a building: Sandbags, Fence, TorchLamp…, or yours)', 'pl.o.stuff': 'made of', 'pl.o.count': 'how many', 'pl.o.distance': 'cells away',
  'pl.o.gaps': 'gaps', 'pl.o.openings': 'a way in on each side', 'pl.o.beds': 'beds', 'pl.addOutdoor': 'outdoor piece…',
  'pl.od.sandbags': 'sandbag ring', 'pl.od.fence': 'wooden fence ring', 'pl.od.barricades': 'stone barricades', 'pl.od.torches': 'torches', 'pl.od.camp': 'camp spot (campfire + bedrolls, "tents")', 'pl.od.own': 'any building (write its name)',
  'pl.outdoorHelp': 'Placed outside the rooms after they are built. A ring leaves the middle of each side open (the way in) and random gaps; "cells away" counts from the outer wall. The game has no tents: a camp spot is a campfire with bedrolls around it (make your own tent building and use it as a piece).',
  'pl.loot': 'Loot', 'pl.addLoot': 'This room holds loot', 'pl.noLoot': 'No loot', 'pl.lootValue': 'worth in all (silver)', 'pl.lootCount': 'things',
  'pl.lootKinds': 'kinds', 'pl.lootThings': 'or exactly these things', 'pl.lootPile': 'in one pile (not spread over the room)',
  'pl.lk.Medicine': 'medicine', 'pl.lk.Weapons': 'weapons', 'pl.lk.Apparel': 'apparel', 'pl.lk.ResourcesRaw': 'raw resources', 'pl.lk.Manufactured': 'components and such',
  'pl.lk.Foods': 'food', 'pl.lk.Drugs': 'drugs', 'pl.lk.BodyParts': 'body parts', 'pl.lk.Textiles': 'textiles', 'pl.lk.Artifacts': 'artifacts', 'pl.lk.ItemsMisc': 'other items',
  'pl.lootHelp': 'The game\'s market-value maker picks things of these kinds worth that much in all. Filled by the Studio\'s placing step (your procedural places and faction bases); loot in someone else\'s place starts forbidden.',
});
Object.assign(window.I18N_ES, {
  'pl.outdoor': 'Piezas de fuera alrededor', 'pl.way.Ring': 'un anillo alrededor', 'pl.way.Scatter': 'repartidas alrededor', 'pl.way.CampSpot': 'lugares de acampada (+ sacos de dormir)',
  'pl.o.piece': 'pieza', 'pl.o.thing': 'qué (un edificio: Sandbags, Fence, TorchLamp…, o uno tuyo)', 'pl.o.stuff': 'hecho de', 'pl.o.count': 'cuántas', 'pl.o.distance': 'casillas de distancia',
  'pl.o.gaps': 'huecos', 'pl.o.openings': 'una entrada en cada lado', 'pl.o.beds': 'camas', 'pl.addOutdoor': 'pieza de fuera…',
  'pl.od.sandbags': 'anillo de sacos terreros', 'pl.od.fence': 'anillo de valla de madera', 'pl.od.barricades': 'barricadas de piedra', 'pl.od.torches': 'antorchas', 'pl.od.camp': 'acampada (fogata + sacos de dormir, "tiendas")', 'pl.od.own': 'cualquier edificio (escribe su nombre)',
  'pl.outdoorHelp': 'Se colocan fuera de las habitaciones después de construirlas. Un anillo deja abierto el centro de cada lado (la entrada) y huecos al azar; "casillas de distancia" se cuenta desde la pared exterior. El juego no tiene tiendas: una acampada es una fogata con sacos de dormir alrededor (haz tu propio edificio de tienda y úsalo como pieza).',
  'pl.loot': 'Botín', 'pl.addLoot': 'Esta habitación tiene botín', 'pl.noLoot': 'Sin botín', 'pl.lootValue': 'valor total (plata)', 'pl.lootCount': 'cosas',
  'pl.lootKinds': 'tipos', 'pl.lootThings': 'o exactamente estas cosas', 'pl.lootPile': 'en un montón (no repartido por la habitación)',
  'pl.lk.Medicine': 'medicina', 'pl.lk.Weapons': 'armas', 'pl.lk.Apparel': 'ropa', 'pl.lk.ResourcesRaw': 'recursos en bruto', 'pl.lk.Manufactured': 'componentes y similares',
  'pl.lk.Foods': 'comida', 'pl.lk.Drugs': 'drogas', 'pl.lk.BodyParts': 'partes del cuerpo', 'pl.lk.Textiles': 'telas', 'pl.lk.Artifacts': 'artefactos', 'pl.lk.ItemsMisc': 'otros objetos',
  'pl.lootHelp': 'El generador de valor de mercado del juego elige cosas de esos tipos que valgan eso en total. Lo rellena el paso de colocación del Studio (tus lugares procedurales y bases de facción); el botín en el lugar de otro empieza prohibido.',
});
Object.assign(window.I18N_EN, {
  'pl.asBase': 'as the bases of', 'pl.pickFaction': 'a faction…', 'pl.myFactions': 'Your factions', 'pl.gameFactions': 'The game\'s factions',
  'pl.baseHelp': 'Every base of these factions (the ones you attack or visit) is built from this place - its rooms, loot rooms and outdoor pieces, at its size - and their own people defend it (the base can be defeated as usual). Other factions keep the game\'s bases. Give a faction to several places and each base picks one of them at random ("chance": 2 = twice as often); "size" = this faction\'s size in cells (30 or 30~40; empty = the place\'s size).',
  'pl.baseChance': 'Chance when this faction has several places (2 = twice as often as a place with 1)', 'pl.baseChanceShort': 'chance', 'pl.baseSize': 'This faction\'s size in cells: 30 or 30~40 (empty = the place\'s own size)', 'pl.baseSizeShort': 'size', 'pl.baseSizePh': 'place\'s',
  'pl.doneBase': 'The bases of {f} are now built from this place (Patches\\FactionBases_…xml).', 'pl.noBase': 'No faction uses this place for its bases now.',
});
Object.assign(window.I18N_ES, {
  'pl.asBase': 'como las bases de', 'pl.pickFaction': 'una facción…', 'pl.myFactions': 'Tus facciones', 'pl.gameFactions': 'Las facciones del juego',
  'pl.baseHelp': 'Cada base de estas facciones (las que atacas o visitas) se construye con este lugar - sus habitaciones, habitaciones de botín y piezas de fuera, a su tamaño - y su propia gente la defiende (la base se puede derrotar como siempre). Las demás facciones mantienen las bases del juego. Da una facción a varios lugares y cada base elige uno al azar ("prob.": 2 = el doble de veces); "tamaño" = el tamaño para esta facción en casillas (30 o 30~40; vacío = el del lugar).',
  'pl.baseChance': 'Probabilidad cuando esta facción tiene varios lugares (2 = el doble que un lugar con 1)', 'pl.baseChanceShort': 'prob.', 'pl.baseSize': 'Tamaño para esta facción en casillas: 30 o 30~40 (vacío = el tamaño del lugar)', 'pl.baseSizeShort': 'tamaño', 'pl.baseSizePh': 'del lugar',
  'pl.doneBase': 'Las bases de {f} ahora se construyen con este lugar (Patches\\FactionBases_…xml).', 'pl.noBase': 'Ninguna facción usa ahora este lugar para sus bases.',
});
Object.assign(window.I18N_EN, {
  'sp.f.sunHediff': 'sunlight sickness (hediff)', 'sp.f.sunHediffPerHour': 'grows per hour in the sun', 'sp.f.nightHediff': 'night form (hediff)', 'sp.f.nightBelowLight': 'night when light below',
  'sp.mindNeedsSpecies': 'Make this race a species first (the card above).',
  'sp.never': 'Thoughts it never has', 'sp.neverPh': '+ a thought (AteRawFood…)', 'sp.neverHelp': 'Its nature cancels them (a patch adds it to each thought\'s "nullifyingHediffs"): a robot never minds raw food or darkness. Works with and without HAR.',
  'sp.swaps': 'Instead of a thought, another', 'sp.addSwap': 'Swap a thought', 'sp.swapsHelp': 'When it gets the first memory it gets the second instead (leave the second empty: nothing). Memories only (things that happened: ate, slept, saw); for feelings about the room or the weather use "never has".',
  'sp.feeling': 'A feeling of its own', 'sp.addFeeling': 'A feeling only it has (always on)', 'sp.feelingLabel': 'kin feeling', 'sp.feelingText': 'What it feels, being what it is.', 'sp.feelingName': 'name', 'sp.mood': 'mood',
  'sp.feelingHelp': 'A thought tied to its nature: every pawn of this species has it, nobody else does.',
  'sp.hybrids': 'Children with other races', 'sp.passNature': 'a child with another race also carries this species\' nature (a skin tone between both parents)',
  'sp.withRace': 'children with', 'sp.childKind': 'are born as', 'sp.addHybrid': 'A hybrid rule', 'sp.hybridsHelp': 'The game gives a baby its mother\'s race. A rule here makes a child of this species and that race be born as the kind you pick (your hybrid species); without a rule it keeps its mother\'s race and carries both natures.',
  'sp.r.apparel': 'Apparel', 'sp.r.weapon': 'Weapons', 'sp.r.building': 'Buildings', 'sp.r.recipe': 'Recipes', 'sp.r.plant': 'Plants (sowing)', 'sp.r.food': 'Food', 'sp.r.pet': 'Pets (taming)', 'sp.r.trait': 'Traits',
  'sp.r.only': 'only the ones listed for it', 'sp.r.list': 'only this species can use', 'sp.r.white': 'it may also use (even if made for others)', 'sp.r.black': 'it can never use',
  'sp.r.ph.apparel': 'Apparel_Parka, …', 'sp.r.ph.weapon': 'Gun_Revolver, …', 'sp.r.ph.building': 'Bed, …', 'sp.r.ph.recipe': 'Make_ComponentIndustrial, …', 'sp.r.ph.plant': 'Plant_Rice, …', 'sp.r.ph.food': 'MealSimple, …', 'sp.r.ph.pet': 'Husky, …', 'sp.r.ph.trait': 'Kind, …',
  'sp.r.research': 'Research', 'sp.r.researchOnly': 'projects only this species can research',
  'sp.r.help': 'Written into its HAR patch (Patches\\Look_<race>.xml, alienRace → raceRestriction): it works only when Humanoid Alien Races is on. Without HAR the game has no such limits.',
});
Object.assign(window.I18N_ES, {
  'sp.f.sunHediff': 'enfermedad del sol (hediff)', 'sp.f.sunHediffPerHour': 'crece por hora al sol', 'sp.f.nightHediff': 'forma nocturna (hediff)', 'sp.f.nightBelowLight': 'de noche con luz por debajo de',
  'sp.mindNeedsSpecies': 'Convierte antes esta raza en especie (la tarjeta de arriba).',
  'sp.never': 'Pensamientos que nunca tiene', 'sp.neverPh': '+ un pensamiento (AteRawFood…)', 'sp.neverHelp': 'Su naturaleza los anula (un parche la añade a los "nullifyingHediffs" de cada pensamiento): a un robot nunca le molesta la comida cruda ni la oscuridad. Funciona con y sin HAR.',
  'sp.swaps': 'En vez de un pensamiento, otro', 'sp.addSwap': 'Cambiar un pensamiento', 'sp.swapsHelp': 'Cuando recibe el primer recuerdo recibe el segundo en su lugar (deja el segundo vacío: nada). Solo recuerdos (cosas que pasaron: comió, durmió, vio); para sentimientos sobre la habitación o el tiempo usa "nunca tiene".',
  'sp.feeling': 'Un sentimiento propio', 'sp.addFeeling': 'Un sentimiento que solo tiene esta especie (siempre activo)', 'sp.feelingLabel': 'sentimiento de su gente', 'sp.feelingText': 'Lo que siente, siendo lo que es.', 'sp.feelingName': 'nombre', 'sp.mood': 'ánimo',
  'sp.feelingHelp': 'Un pensamiento unido a su naturaleza: lo tiene cada peón de esta especie y nadie más.',
  'sp.hybrids': 'Hijos con otras razas', 'sp.passNature': 'un hijo con otra raza también lleva la naturaleza de esta especie (un tono de piel entre los dos padres)',
  'sp.withRace': 'los hijos con', 'sp.childKind': 'nacen como', 'sp.addHybrid': 'Una regla de híbrido', 'sp.hybridsHelp': 'El juego da al bebé la raza de su madre. Una regla aquí hace que un hijo de esta especie y esa raza nazca como el tipo que elijas (tu especie híbrida); sin regla mantiene la raza de la madre y lleva las dos naturalezas.',
  'sp.r.apparel': 'Ropa', 'sp.r.weapon': 'Armas', 'sp.r.building': 'Edificios', 'sp.r.recipe': 'Recetas', 'sp.r.plant': 'Plantas (sembrar)', 'sp.r.food': 'Comida', 'sp.r.pet': 'Mascotas (domar)', 'sp.r.trait': 'Rasgos',
  'sp.r.only': 'solo las de su lista', 'sp.r.list': 'solo esta especie puede usar', 'sp.r.white': 'también puede usar (aunque sean de otros)', 'sp.r.black': 'nunca puede usar',
  'sp.r.ph.apparel': 'Apparel_Parka, …', 'sp.r.ph.weapon': 'Gun_Revolver, …', 'sp.r.ph.building': 'Bed, …', 'sp.r.ph.recipe': 'Make_ComponentIndustrial, …', 'sp.r.ph.plant': 'Plant_Rice, …', 'sp.r.ph.food': 'MealSimple, …', 'sp.r.ph.pet': 'Husky, …', 'sp.r.ph.trait': 'Kind, …',
  'sp.r.research': 'Investigación', 'sp.r.researchOnly': 'proyectos que solo esta especie puede investigar',
  'sp.r.help': 'Se escribe en su parche HAR (Patches\\Look_<raza>.xml, alienRace → raceRestriction): solo funciona con Humanoid Alien Races activo. Sin HAR el juego no tiene estos límites.',
});
