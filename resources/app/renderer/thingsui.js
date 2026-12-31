// COMMON THINGS in the builder: turrets, doors, beds, walls, storage, power, temperature, art, books, traps, recreation…
// Each starts as a copy of the game's own (copyOf + copyDef: no picking), renamed, so it works at once and you change
// what you want. Plus kinds made from scratch (stats, item categories, apparel layers, body part groups, stuff kinds)
// and property groups for the components most mods use (on/off, fuel, breakdowns, heat, facilities, art, use effects…).
'use strict';

{
  const P = (id, cat, icon, type, def, en, es, label, file) => ({ id, cat, icon, copyOf: type, copyDef: def,
    t: [en, es], d: [`Starts as a copy of the game's ${def}; change what you like.`, `Empieza como copia de ${def} del juego; cambia lo que quieras.`], label, file, xml: [''] });
  window.BUILD_TEMPLATES.push(
    // security
    P('turret', 'buildings', '🔫', 'ThingDef', 'Turret_MiniTurret', 'Turret (starts like the mini-turret)', 'Torreta (empieza como la mini-torreta)', ['amber turret', 'torreta ámbar'], 'Security'),
    P('turretBig', 'buildings', '💥', 'ThingDef', 'Turret_Autocannon', 'Heavy turret (starts like the autocannon)', 'Torreta pesada (empieza como el autocañón)', ['amber cannon', 'cañón ámbar'], 'Security'),
    P('trap', 'buildings', '⚙', 'ThingDef', 'TrapSpike', 'Trap (starts like the spike trap)', 'Trampa (empieza como la trampa de pinchos)', ['amber trap', 'trampa ámbar'], 'Security'),
    // structure
    P('door', 'buildings', '🚪', 'ThingDef', 'Door', 'Door', 'Puerta', ['amber door', 'puerta ámbar'], 'Structure'),
    P('autodoor', 'buildings', '🚪', 'ThingDef', 'Autodoor', 'Powered door (autodoor)', 'Puerta eléctrica (autopuerta)', ['amber autodoor', 'autopuerta ámbar'], 'Structure'),
    P('wall', 'buildings', '🧱', 'ThingDef', 'Wall', 'Wall', 'Muro', ['amber wall', 'muro ámbar'], 'Structure'),
    // furniture
    P('bed', 'buildings', '🛏', 'ThingDef', 'Bed', 'Bed', 'Cama', ['amber bed', 'cama ámbar'], 'Furniture'),
    P('doubleBed', 'buildings', '🛏', 'ThingDef', 'DoubleBed', 'Double bed', 'Cama doble', ['amber double bed', 'cama doble ámbar'], 'Furniture'),
    P('animalBed', 'buildings', '🐾', 'ThingDef', 'AnimalBed', 'Animal bed', 'Cama para animales', ['amber pet bed', 'cama de mascota ámbar'], 'Furniture'),
    P('shelf', 'buildings', '🗄', 'ThingDef', 'Shelf', 'Storage shelf', 'Estantería', ['amber shelf', 'estantería ámbar'], 'Furniture'),
    P('bookcase', 'buildings', '📚', 'ThingDef', 'Bookcase', 'Bookcase', 'Librería', ['amber bookcase', 'librería ámbar'], 'Furniture'),
    P('grave', 'buildings', '⚰', 'ThingDef', 'Sarcophagus', 'Grave / sarcophagus', 'Tumba / sarcófago', ['amber tomb', 'tumba ámbar'], 'Furniture'),
    P('facility', 'buildings', '🧰', 'ThingDef', 'ToolCabinet', 'Facility that helps benches (like the tool cabinet)', 'Instalación que ayuda a mesas (como el armario de herramientas)', ['amber toolbox', 'caja ámbar'], 'Furniture'),
    P('joyBuilding', 'buildings', '♟', 'ThingDef', 'ChessTable', 'Recreation building (starts like the chess table)', 'Edificio de diversión (empieza como la mesa de ajedrez)', ['amber game table', 'mesa de juego ámbar'], 'Joy'),
    P('sculpture', 'buildings', '🗿', 'ThingDef', 'SculptureSmall', 'Sculpture (art made by crafters)', 'Escultura (arte hecho por artesanos)', ['amber statue', 'estatua ámbar'], 'Art'),
    // power and temperature
    P('solar', 'buildings', '☀', 'ThingDef', 'SolarGenerator', 'Power generator (starts like the solar panel)', 'Generador (empieza como el panel solar)', ['amber panel', 'panel ámbar'], 'Power'),
    P('fuelGenerator', 'buildings', '🔥', 'ThingDef', 'WoodFiredGenerator', 'Fuel generator (starts like the wood-fired one)', 'Generador de combustible (empieza como el de leña)', ['amber generator', 'generador ámbar'], 'Power'),
    P('windTurbine', 'buildings', '🌬', 'ThingDef', 'WindTurbine', 'Wind turbine', 'Aerogenerador', ['amber turbine', 'turbina ámbar'], 'Power'),
    P('battery', 'buildings', '🔋', 'ThingDef', 'Battery', 'Battery', 'Batería', ['amber battery', 'batería ámbar'], 'Power'),
    P('conduit', 'buildings', '🔌', 'ThingDef', 'PowerConduit', 'Power conduit', 'Conducto eléctrico', ['amber conduit', 'conducto ámbar'], 'Power'),
    P('heater', 'buildings', '♨', 'ThingDef', 'Heater', 'Heater', 'Calefactor', ['amber heater', 'calefactor ámbar'], 'Temperature'),
    P('cooler', 'buildings', '❄', 'ThingDef', 'Cooler', 'Cooler', 'Enfriador', ['amber cooler', 'enfriador ámbar'], 'Temperature'),
    P('sunLamp', 'buildings', '💡', 'ThingDef', 'SunLamp', 'Grow lamp (sun lamp)', 'Lámpara de cultivo (sol artificial)', ['amber sun lamp', 'lámpara solar ámbar'], 'Power'),
    // items
    P('book', 'items', '📕', 'ThingDef', 'Novel', 'Book (starts like a novel)', 'Libro (empieza como una novela)', ['amber tales', 'cuentos ámbar'], 'Books'),
    P('textbook', 'items', '📗', 'ThingDef', 'TextBook', 'Textbook (teaches a skill)', 'Libro de texto (enseña una habilidad)', ['amber manual', 'manual ámbar'], 'Books'),
    P('egg', 'food', '🥚', 'ThingDef', 'EggChickenFertilized', 'Egg that hatches', 'Huevo que eclosiona', ['amber egg', 'huevo ámbar'], 'Food'),
    P('chemical', 'items', '⚗', 'ChemicalDef', 'Psychite', 'Addiction chemical (starts like psychite)', 'Químico adictivo (empieza como la psicita)', ['amber dust', 'polvo ámbar'], 'Drugs'),
    STUDIO_COPY('anyBuildingCopy', 'buildings', '🏗', 'ThingDef', 'Any building or item', 'Cualquier edificio u objeto', ['my thing', 'mi cosa'], 'Things'),
    STUDIO_COPY('weaponTraitCopy', 'weapons', '✴', 'WeaponTraitDef', 'Unique weapon trait', 'Rasgo de arma única', ['amber edge', 'filo ámbar'], 'Weapons'),
    STUDIO_COPY('fleshCopy', 'creatures', '🩸', 'FleshTypeDef', 'Flesh type', 'Tipo de carne', ['amber flesh', 'carne ámbar'], 'Creatures'),
  );
  // made from scratch
  window.BUILD_TEMPLATES.push(
    { id: 'stat', cat: 'knowledge', icon: '📊', t: ['Your own stat (a number on the info card)', 'Tu propia estadística (un número en la ficha)'],
      d: ['A new number things or pawns have (luck, mana, cuteness…): shown in the info card, changed by hediffs, genes, apparel and used by your rules and tabs.', 'Un número nuevo que tienen cosas o personajes (suerte, maná, ternura…): se ve en la ficha, lo cambian hediffs, genes, ropa y lo usan tus reglas y pestañas.'],
      label: ['luck', 'suerte'], file: 'Stats', xml: [`  <StatDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <description>{D}</description>
    <category>BasicsPawn</category>
    <defaultBaseValue>1</defaultBaseValue>
    <minValue>0</minValue>
    <toStringStyle>PercentZero</toStringStyle>
    <showOnAnimals>true</showOnAnimals>
    <displayPriorityInCategory>3000</displayPriorityInCategory>
  </StatDef>`] },
    { id: 'statCategory', cat: 'knowledge', icon: '🗂', t: ['Stat category (a section of the info card)', 'Categoría de estadísticas (una sección de la ficha)'], d: ['A section that groups stats in the info card.', 'Una sección que agrupa estadísticas en la ficha.'],
      label: ['magic', 'magia'], file: 'Stats', xml: [`  <StatCategoryDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <displayOrder>200</displayOrder>
  </StatCategoryDef>`] },
    { id: 'thingCategory', cat: 'items', icon: '🗃', t: ['Item category (a folder in storage filters)', 'Categoría de objetos (una carpeta en los filtros)'], d: ['A folder in stockpile and bill filters; your items can go in it.', 'Una carpeta en los filtros de almacenes y encargos; tus objetos pueden ir en ella.'],
      label: ['amber goods', 'bienes ámbar'], file: 'Categories', xml: [`  <ThingCategoryDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <parent>Manufactured</parent>
  </ThingCategoryDef>`] },
    { id: 'stuffCategory', cat: 'materials', icon: '🧪', t: ['Material kind (stuff category)', 'Tipo de material (categoría)'], d: ['A new kind of material (like metallic or woody): things say which kinds they can be made of.', 'Un tipo de material nuevo (como metálico o leñoso): las cosas dicen de qué tipos pueden hacerse.'],
      label: ['crystalline', 'cristalino'], file: 'Materials', xml: [`  <StuffCategoryDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
  </StuffCategoryDef>`] },
    { id: 'apparelLayer', cat: 'apparel', icon: '🧥', t: ['Apparel layer', 'Capa de ropa'], d: ['A new layer clothes can be on (things on different layers can be worn together).', 'Una capa nueva para la ropa (cosas en capas distintas se pueden llevar juntas).'],
      label: ['cloak', 'capa'], file: 'Apparel', xml: [`  <ApparelLayerDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <drawOrder>250</drawOrder>
  </ApparelLayerDef>`] },
    { id: 'bodyPartGroup', cat: 'creatures', icon: '🦴', t: ['Body part group (what apparel covers, what attacks use)', 'Grupo de partes (lo que cubre la ropa, lo que usan los ataques)'], d: ['A group of parts: apparel covers groups and melee attacks hit with groups (claws, tail…).', 'Un grupo de partes: la ropa cubre grupos y los ataques golpean con grupos (garras, cola…).'],
      label: ['tail', 'cola'], file: 'BodyParts', xml: [`  <BodyPartGroupDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
    <listOrder>50</listOrder>
  </BodyPartGroupDef>`] },
  );
}
