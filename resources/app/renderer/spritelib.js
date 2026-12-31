// THE SPRITE LIBRARY: ready-made drawings to start from, and every piece of every skeleton as a part you can put on any drawing.
//   SLIB.open({ kit, target })     templates: click one and it opens in the sprite maker, where everything can be changed
//   SLIB.open({ kit, take })       parts: take(part) gets the shapes of the chosen one (the shape editor uses it)
//   SLIB.tiles(kit, place, c, set) the kinds of one piece as pictures, each on your own drawing (sprite maker, ✎)
// Your own templates and parts are kept for all your mods in Documents\<the Studio>\Library\sprites.json.
'use strict';

const SLIB = {
  tx: (a) => Builder.tx(a),
  // ------------------------------------------------------------------------------------------------ the templates
  // [id, English, Spanish, colours (number of the palette), pieces]. A piece not named is "none" (or the usual one); a slider not
  // named stands in its middle.
  T: {
    gun: [
      ['revolver', 'revolver', 'revólver', 1, 'body:wheel barrel:heavy,len=.15,r=.02 grip:curved sight:iron'],
      ['pistol', 'pistol', 'pistola', 0, 'body:slide barrel:plain,len=.06,r=.011 grip:pistol,a=-14 sight:iron,h=.018'],
      ['quietPistol', 'pistol with a silencer', 'pistola con silenciador', 0, 'body:slide barrel:plain,len=.07,r=.011 muzzle:quiet,len=.12 grip:pistol,a=-14 sight:dot'],
      ['smg', 'machine pistol', 'subfusil', 0, 'body:block,len=.2 barrel:plain,len=.1 stock:folded grip:pistol mag:straight,h=.13,w=.034 sight:iron'],
      ['drumGun', 'submachine gun with a drum', 'subfusil de tambor', 1, 'body:tube,len=.24 barrel:shroud,len=.18 stock:wood grip:curved mag:drum fore:post sight:iron'],
      ['assault', 'assault rifle', 'fusil de asalto', 3, 'body:block,len=.24 barrel:plain,len=.24 muzzle:hider stock:solid grip:pistol mag:curved fore:guard sight:iron'],
      ['carryRifle', 'rifle with a handle', 'fusil con asa', 0, 'body:block,len=.24,h=.065 barrel:plain,len=.26,r=.011 muzzle:hider stock:solid grip:pistol mag:straight,h=.09 fore:guard sight:handle'],
      ['bullpup', 'short rifle, magazine behind', 'fusil corto, cargador detrás', 4, 'body:bull barrel:plain,len=.13 muzzle:hider grip:hole mag:straight,h=.09 sight:dot'],
      ['bolt', 'hunting rifle', 'rifle de caza', 1, 'body:slim,len=.28 barrel:plain,len=.32,r=.011 stock:wood,len=.21 grip:curved,h=.05 sight:iron'],
      ['sniper', 'sniper rifle', 'rifle de francotirador', 3, 'body:slim,len=.3,h=.06 barrel:heavy,len=.3,r=.02 muzzle:brake stock:cheek grip:pistol mag:straight,h=.07 fore:legs sight:scope,len=.2'],
      ['lever', 'lever rifle', 'rifle de palanca', 1, 'body:slim,len=.24 barrel:plain,len=.3,r=.013 stock:wood grip:curved,h=.06 mag:tubeMag,len=.85 sight:iron'],
      ['pump', 'pump shotgun', 'escopeta de corredera', 0, 'body:block,len=.2 barrel:plain,len=.32,r=.017 stock:solid grip:pistol mag:tubeMag,len=.8 fore:guard,len=.45'],
      ['double', 'double-barrelled shotgun', 'escopeta de dos cañones', 1, 'body:slim,len=.2 barrel:twin,len=.3 stock:wood grip:curved,h=.05'],
      ['musket', 'musket with a bayonet', 'mosquete con bayoneta', 1, 'body:slim,len=.3 barrel:plain,len=.34,r=.013 muzzle:bayonet stock:wood,len=.22 grip:curved,h=.05 extra:wrap'],
      ['trumpetGun', 'blunderbuss', 'trabuco', 7, 'body:slim,len=.22 barrel:trumpet stock:wood grip:curved'],
      ['lmg', 'machine gun', 'ametralladora', 3, 'body:block,len=.3,h=.08 barrel:shroud,len=.3 muzzle:hider stock:solid grip:pistol mag:belt fore:legs sight:iron'],
      ['minigun', 'minigun', 'minigun', 0, 'body:tube,len=.24,h=.08 barrel:many,len=.32,n=4 grip:two mag:belt,w=.11 extra:rivets'],
      ['grenadeL', 'grenade launcher', 'lanzagranadas', 3, 'body:wheel,len=.2,h=.095,r=.046 barrel:heavy,len=.16,r=.032 stock:frame grip:pistol fore:post sight:iron'],
      ['rocketL', 'rocket launcher', 'lanzacohetes', 3, 'body:tube,len=.32,h=.08 barrel:trumpet,len=.2,r=.02,bell=.045 grip:two sight:dot extra:wrap'],
      ['flamer', 'flamethrower', 'lanzallamas', 12, 'body:tube,len=.24 barrel:shroud,len=.26,r=.024 muzzle:ring grip:two extra:tank'],
      ['chargeRifle', 'charge rifle', 'rifle de carga', 5, 'body:wedge,len=.3 barrel:charge stock:solid grip:hole mag:cell sight:dot'],
      ['chargeLance', 'charge lance', 'lanza de carga', 6, 'body:wedge,len=.3 barrel:rails,len=.34 stock:solid grip:pistol mag:cell sight:scope'],
      ['lightning', 'lightning gun', 'arma de rayos', 8, 'body:tube,len=.24 barrel:coils muzzle:prongs stock:frame grip:pistol mag:cell extra:hose'],
      ['crystalGun', 'crystal gun', 'arma de cristal', 8, 'body:crystal barrel:coils,n=4 stock:frame grip:hole extra:gem'],
      ['boneGun', 'bone gun', 'arma de hueso', 9, 'body:skullBody barrel:horn stock:bone grip:claw extra:spikes'],
      ['livingGun', 'living gun', 'arma viva', 10, 'body:eyeBody barrel:horn,bend=.2 stock:tentacle grip:claw mag:sac'],
      ['branchGun', 'gun of a branch', 'arma de rama', 11, 'body:slim barrel:branch stock:wood grip:curved extra:mushrooms'],
      ['scrapGun', 'scrap gun', 'arma de chatarra', 2, 'body:block barrel:shroud stock:frame grip:pistol mag:top extra:rivets'],
      ['toyGun', 'toy gun', 'arma de juguete', 13, 'body:block,h=.09 barrel:heavy,len=.14,r=.032 muzzle:ring stock:solid grip:pistol mag:drum'],
    ],
    melee: [
      ['katana', 'curved long sword', 'espada larga curva', 6, 'head:saber,len=.6,w=.045 grip:wrapped guard:disc'],
      ['knife', 'kitchen knife', 'cuchillo de cocina', 1, 'head:cleaver,len=.3 grip:short'],
      ['mooncut', 'war scythe', 'guadaña de guerra', 2, 'head:scythe grip:pole extra:ribbon'],
      ['royalSword', 'sword of a king', 'espada de rey', 3, 'head:sword,len=.6 grip:wrapped guard:wings pommel:gemP extra:runes'],
      ['skullMace', 'skull staff', 'bastón de calavera', 5, 'head:club grip:boneGrip pommel:skullP extra:moss'],
      ['plasmaSword', 'plasma sword', 'espada de plasma', 9, 'head:sword,len=.62 grip:wrapped guard:collar'],
    ],
    turret: [
      ['mini', 'small turret', 'torreta pequeña', 0, 'mount:box gun:single base:legs'],
      ['twin', 'twin turret', 'torreta doble', 1, 'mount:step gun:shoulders feed:box1 base:legs'],
      ['auto', 'autocannon', 'autocañón', 0, 'mount:wedge gun:cannon feed:drum shield:front base:plate'],
      ['sniper', 'long turret', 'torreta de largo alcance', 3, 'mount:slim gun:long sight:scope base:claws'],
      ['gatling', 'gatling turret', 'torreta gatling', 1, 'mount:round gun:gatling feed:drums2 base:hexb'],
      ['rockets', 'rocket turret', 'lanzacohetes', 3, 'mount:pods gun:rockets sight:radar base:plate'],
      ['mortar', 'mortar pit', 'mortero entre sacos', 4, 'mount:round gun:mortar base:sandbags'],
      ['rail', 'rail turret', 'torreta de raíles', 5, 'mount:hex gun:rails feed:cells base:hexb'],
      ['laser', 'laser turret', 'torreta láser', 5, 'mount:egg gun:laser sight:camera base:shell'],
      ['tesla', 'storm turret', 'torreta de relámpagos', 13, 'mount:round gun:tesla feed:cells base:claws'],
      ['flame', 'flame turret', 'torreta de fuego', 7, 'mount:box gun:flame feed:tanks base:plate marks:hazard'],
      ['ballista', 'ballista', 'balista', 11, 'mount:frame gun:bow base:beams'],
      ['harpoon', 'harpoon gun', 'arpón', 8, 'mount:seat gun:harpoon base:round'],
      ['crewed', 'manned machine gun', 'ametralladora con asiento', 3, 'mount:seat gun:multi feed:box1 shield:front base:sandbags'],
      ['bunker', 'bunker gun', 'cañón de búnker', 4, 'mount:wedge gun:cannon shield:roof base:bunker marks:kills'],
      ['searchlight', 'searchlight', 'reflector', 1, 'mount:frame gun:lamp base:round'],
      ['dish', 'pulse dish', 'antena de pulsos', 5, 'mount:hex gun:dish sight:antenna base:hexb'],
      ['wheels', 'field gun', 'cañón de campaña', 11, 'mount:frame gun:cannon shield:front base:carriage'],
      ['scrap', 'scrap turret', 'torreta de chatarra', 12, 'mount:box gun:trumpet feed:box1 shield:front base:crates wear:rust'],
      ['spitter', 'acid spitter', 'escupeácido', 17, 'mount:pod gun:spitter feed:sack base:roots'],
      ['eye', 'watching eye', 'ojo vigilante', 18, 'mount:eye gun:laser base:roots wear:veins'],
      ['skull', 'skull turret', 'torreta calavera', 19, 'mount:skull gun:jaws base:spikesB'],
      ['crystal', 'crystal turret', 'torreta de cristal', 16, 'mount:crystal gun:rails base:crystalsB'],
      ['howler', 'howler', 'aullador', 13, 'mount:round gun:horn base:shell'],
      ['mechT', 'mechanoid turret', 'torreta mecanoide', 14, 'mount:slim gun:coils sight:eyeS base:claws'],
      ['candy', 'candy turret', 'torreta de caramelo', 20, 'mount:egg gun:trumpet base:petals marks:heart'],
      ['frost', 'frost turret', 'torreta de escarcha', 8, 'mount:round gun:coils feed:tanks base:hatch'],
      ['taxi', 'yellow turret', 'torreta amarilla', 9, 'mount:step gun:multi feed:shells base:plate marks:stripe'],
    ],
    ammo: [
      ['tracers', 'tracer bullets', 'balas trazadoras', 5, 'thing:rounds,h=0.44,a=8'], ['silver', 'silver bullets', 'balas de plata', 1, 'thing:rounds,w=0.12,h=0.34 detail:sparkle'], ['ammobox', 'a box of pistol bullets', 'una caja de balas de pistola', 0, 'thing:boxed,n=6'], ['curvedMag', 'curved magazines', 'cargadores curvos', 5, 'thing:magazines,c=0.14,h=0.5'], ['longBelt', 'a machine gun belt', 'una cinta de ametralladora', 0, 'thing:belt,wave=0.12'],
      ['redShells', 'red shells', 'cartuchos rojos', 0, 'thing:shells,h=0.34'], ['stoneArrows', 'stone arrows', 'flechas de piedra', 2, 'thing:arrows,head=0.13'], ['boneArrows', 'bone arrows', 'flechas de hueso', 6, 'thing:arrows,len=0.86'], ['plasmaCells', 'plasma cells', 'celdas de plasma', 3, 'thing:cells,bars=4'], ['toxicCells', 'toxic cells', 'celdas tóxicas', 4, 'thing:cells,bars=2'], ['smallRockets', 'small rockets', 'cohetes pequeños', 5, 'thing:rockets,fin=0.09'], ['poisonNeedles', 'poisoned needles', 'agujas envenenadas', 4, 'thing:needles,n=8'],
    ],
    nest: [
      ['hive', 'insect hive', 'colmena de insectos', 0, 'grown:grown form:sacks,n=3,w=.3 hole:arch,x=.2 skin:stains base:lumps'],
      ['greathive', 'great hive with eggs', 'gran colmena con huevos', 0, 'grown:great form:sacks,n=4,w=.34 hole:arch,x=-.2 on:eggs base:slime'],
      ['termites', 'termite mound', 'termitero', 7, 'grown:great form:mound,n=5 hole:many base:stones'],
      ['beehive', 'honeycomb', 'panal de miel', 4, 'grown:grown form:comb,n=3,full=.7 skin:drips'],
      ['wasps', 'wasp nest', 'avispero', 5, 'grown:grown form:paper hole:arch,x=0,w=.05,h=.06'],
      ['fleshmass', 'flesh growth', 'masa de carne', 1, 'grown:great form:mass,n=6 skin:veins base:roots'],
      ['fleshmouth', 'flesh with a mouth', 'carne con boca', 1, 'grown:grown form:mass hole:jaw skin:veins on:arms base:roots'],
      ['heart', 'beating heart', 'corazón que late', 1, 'grown:grown form:heartF skin:veins base:roots'],
      ['nerves', 'knot of nerves', 'nudo de nervios', 2, 'grown:grown form:nerves on:glow base:roots'],
      ['tumour', 'pale tumour with eyes', 'tumor pálido con ojos', 2, 'grown:grown form:mass on:eyes,n=4 skin:warts base:lumps'],
      ['bulb', 'glowing bulb', 'bulbo luminoso', 10, 'grown:grown form:bulb base:roots'],
      ['poison', 'poison bulb', 'bulbo venenoso', 8, 'grown:great form:bulb skin:drips base:slime'],
      ['cocoon', 'silk cocoon', 'capullo de seda', 6, 'grown:young form:cocoon on:web'],
      ['cocoons', 'two cocoons', 'dos capullos', 6, 'grown:grown form:cocoon hole:slit,h=.13 base:eggsB'],
      ['eggs', 'pile of eggs', 'montón de huevos', 6, 'grown:grown form:clutch,n=8 base:slime'],
      ['queeneggs', 'eggs of the queen', 'huevos de la reina', 0, 'grown:great form:clutch skin:none base:lumps on:web'],
      ['maw', 'mouth in the ground', 'boca en el suelo', 1, 'grown:grown form:maw base:roots'],
      ['pitmaw', 'black maw', 'fauces negras', 3, 'grown:great form:maw,l=.09 on:arms base:bones'],
      ['spires', 'living spires', 'agujas vivas', 12, 'grown:grown form:spires hole:slit on:glow base:lumps'],
      ['chitin', 'chitin tower', 'torre de quitina', 11, 'grown:great form:spires,h=.42 skin:thorns base:bones'],
      ['brain', 'thinking brain', 'cerebro pensante', 2, 'grown:grown form:brain on:glow,n=3 base:roots'],
      ['fungus', 'fungus colony', 'colonia de hongos', 9, 'grown:grown form:caps base:stones'],
      ['glowfungus', 'cave fungus', 'hongo de cueva', 10, 'grown:great form:caps on:glow base:lumps'],
      ['coral', 'coral nest', 'nido de coral', 13, 'grown:grown form:coral hole:none base:water'],
      ['reef', 'nest in the shallows', 'nido en la orilla', 8, 'grown:grown form:sacks hole:many skin:drips base:water'],
      ['ribs', 'rib cage', 'caja de costillas', 16, 'grown:grown form:ribs on:none base:bones'],
      ['ribheart', 'heart in the ribs', 'corazón entre costillas', 1, 'grown:great form:ribs hole:jaw base:roots'],
      ['shell', 'rolled shell', 'concha enroscada', 13, 'grown:grown form:snail hole:arch,x=.1 base:water'],
      ['ember', 'ember nest', 'nido de brasas', 14, 'grown:grown form:mound hole:many base:stones'],
      ['ice', 'frozen nest', 'nido helado', 15, 'grown:grown form:spires on:eggs base:stones'],
      ['candy', 'sweet nest', 'nido dulce', 17, 'grown:grown form:paper on:eyes,n=2,r=.05 base:eggsB'],
      ['bones', 'bone nest', 'nido de hueso', 16, 'grown:grown form:clutch on:horns base:bones'],
    ],
    vehicle: [
      ['sedan', 'family car', 'coche familiar', 8, 'hull:sedan moves:w4 cabin:car front:lamps gun:none'],
      ['taxi', 'taxi', 'taxi', 9, 'hull:sedan moves:w4 cabin:car front:grille roof:lights marks:band gun:none'],
      ['police', 'patrol car', 'coche patrulla', 10, 'hull:sedan moves:w4 cabin:car front:bars roof:siren marks:star gun:none'],
      ['ambulance', 'ambulance', 'ambulancia', 15, 'hull:van moves:w4 cabin:box roof:siren marks:cross gun:none'],
      ['pickup', 'pickup', 'camioneta', 7, 'hull:pickup moves:w4 cabin:car front:bars rear:crates gun:none'],
      ['technical', 'pickup with a machine gun', 'camioneta con ametralladora', 4, 'hull:pickup moves:w4 cabin:car front:bars gun:multi feed:box1 mount:frame wear:dirt'],
      ['truck', 'supply truck', 'camión de suministros', 3, 'hull:truck moves:w6 cabin:box rear:canvas front:grille gun:none'],
      ['tanker', 'fuel truck', 'camión cisterna', 7, 'hull:truck moves:w6 cabin:box rear:cistern marks:hazard gun:none'],
      ['jeep', 'army jeep', 'todoterreno militar', 3, 'hull:jeep moves:w4 cabin:open rear:spare front:lamps gun:none'],
      ['jeepgun', 'armed jeep', 'todoterreno armado', 4, 'hull:jeep moves:w4 cabin:cage gun:gatling mount:frame'],
      ['racer', 'racing car', 'coche de carreras', 7, 'hull:racer moves:w4 cabin:open rear:pipes marks:number gun:none'],
      ['buggy', 'desert buggy', 'buggy del desierto', 4, 'hull:buggy moves:big cabin:cage roof:lights gun:none wear:dirt'],
      ['wasteland', 'wasteland buggy', 'buggy del páramo', 12, 'hull:buggy moves:big cabin:cage front:spikes rear:barrels gun:harpoon mount:frame armour:trophies wear:rust'],
      ['apc', 'troop carrier', 'transporte de tropas', 3, 'hull:apc moves:w6 cabin:slit armour:plates gun:single mount:wedge'],
      ['tank', 'tank', 'tanque', 3, 'hull:tank moves:tracks cabin:hatch gun:cannon mount:wedge'],
      ['heavytank', 'desert tank', 'tanque del desierto', 4, 'hull:tank moves:tracks cabin:hatch gun:cannon mount:step armour:reactive roof:antenna'],
      ['cart', 'wooden cart', 'carro de madera', 11, 'hull:cart moves:wood cabin:open rear:crates gun:none'],
      ['wagon', 'covered wagon', 'carromato', 11, 'hull:cart moves:wood cabin:wagon gun:none'],
      ['moto', 'motorbike', 'moto', 10, 'hull:moto moves:two cabin:none front:lamps gun:none'],
      ['chopper', 'chopper', 'moto chopper', 13, 'hull:chopper moves:fat cabin:none rear:pipes marks:flames gun:none'],
      ['sidecar', 'motorbike with a sidecar', 'moto con sidecar', 3, 'hull:moto moves:two cabin:sidecar rear:bags gun:none'],
      ['scooter', 'scooter', 'escúter', 8, 'hull:scooter moves:two cabin:wind gun:none'],
      ['bicycle', 'bicycle', 'bicicleta', 7, 'hull:bicycle moves:two cabin:none front:basket gun:none'],
      ['hoverbike', 'hover bike', 'moto flotante', 5, 'hull:moto moves:hoverbike cabin:fairing rear:jets gun:none'],
      ['pod', 'hover pod', 'cápsula flotante', 5, 'hull:pod moves:hover cabin:bubble rear:jets gun:none'],
      ['snow', 'snow car', 'coche de nieve', 8, 'hull:van moves:tracks cabin:long front:plough roof:rack gun:none'],
      ['strider', 'walking machine', 'máquina que anda', 14, 'hull:beast moves:legs cabin:slit gun:coils mount:slim'],
      ['tentacles', 'crawling thing', 'cosa que se arrastra', 18, 'hull:pod moves:tent cabin:none front:face roof:eyes gun:none wear:veins'],
      ['coffin', 'hearse of the night', 'ataúd de la noche', 10, 'hull:coffin moves:w4 cabin:none marks:skull rear:pipes gun:none'],
      ['pumpkin', 'pumpkin coach', 'carroza de calabaza', 7, 'hull:pumpkin moves:wood cabin:none roof:horns gun:none'],
      ['bone', 'bone bike', 'moto de huesos', 19, 'hull:bonebike moves:two cabin:none marks:none gun:none'],
      ['rowboat', 'rowing boat', 'barca de remos', 11, 'hull:boat moves:oars cabin:open gun:none'],
      ['sail', 'sailing boat', 'velero', 11, 'hull:boat moves:sail cabin:open gun:none'],
      ['steamer', 'paddle steamer', 'vapor de ruedas', 13, 'hull:ship moves:paddle cabin:hut rear:stacks gun:none'],
      ['gunboat', 'gunboat', 'lancha cañonera', 1, 'hull:ship moves:motor cabin:slit gun:cannon mount:step'],
      ['raft', 'raft', 'balsa', 11, 'hull:raft moves:oars cabin:hut rear:barrels gun:none'],
      ['shell', 'shell boat', 'barca de concha', 16, 'hull:shellboat moves:fins cabin:open gun:none'],
    ],
    machine: [
      ['genset', 'generator', 'generador', 9, 'foot:2x2 body:engine front:gauges top:chimney sides:pipes under:plate'],
      ['boiler', 'steam boiler', 'caldera de vapor', 13, 'foot:2x1 body:boiler front:gauges top:chimney sides:pipes under:feet'],
      ['reactor', 'little reactor', 'reactor pequeño', 5, 'foot:3x3 body:reactor front:panel top:coil sides:cables under:hazard marks:glowM'],
      ['furnace', 'brick furnace', 'horno de ladrillo', 7, 'foot:2x1 body:furnace front:mouth top:chimney sides:boxes under:concrete'],
      ['press', 'press', 'prensa', 1, 'foot:1x1 body:press front:lever top:tankT under:plate marks:hazardM'],
      ['bench', 'workbench', 'mesa de trabajo', 11, 'foot:3x1 body:bench front:panel top:lampT sides:boxes'],
      ['lab', 'chemistry bench', 'mesa de química', 15, 'foot:3x1 body:bench front:screen top:jar sides:bottles'],
      ['still', 'copper still', 'alambique de cobre', 13, 'foot:2x1 body:still front:valves sides:bottles under:feet'],
      ['vat', 'growing vat', 'tanque de crecimiento', 17, 'foot:1x1 body:vat front:screen top:tankT sides:cables marks:glowM'],
      ['oil', 'extractor', 'extractora', 12, 'foot:2x2 body:drill front:lever top:gears sides:pipes under:plate wear:rust'],
      ['crusher', 'rock crusher', 'trituradora de rocas', 9, 'foot:2x2 body:crusher front:chute top:hopper sides:gearS under:hazard'],
      ['belt', 'assembly line', 'cadena de montaje', 1, 'foot:3x1 body:belt front:panel top:lampT sides:arms'],
      ['mill', 'mill', 'molino', 11, 'foot:2x2 body:mill front:chute top:hopper under:concrete'],
      ['servers', 'computers', 'ordenadores', 10, 'foot:2x1 body:racks front:screen top:antenna sides:cables'],
      ['dome', 'dome machine', 'máquina con cúpula', 5, 'foot:2x2 body:dome front:door top:antenna under:plate'],
      ['heater', 'heater', 'calefactor', 7, 'foot:1x1 body:cabinet front:vents top:none under:feet marks:glowM'],
      ['cooler', 'cooler', 'enfriador', 8, 'foot:1x1 body:cabinet front:vents top:fan sides:pipes'],
      ['towers', 'distillery', 'destilería', 6, 'foot:3x2 body:towers front:valves top:chimney sides:pipes under:concrete'],
      ['tesla', 'coil', 'bobina', 13, 'foot:1x1 body:coilM front:gauges sides:cables under:plate marks:glowM'],
      ['repair', 'repair station', 'estación de reparación', 3, 'foot:2x2 body:cabinet front:door top:lampT sides:arms under:hazard'],
      ['organ', 'breathing machine', 'máquina que respira', 18, 'foot:2x2 body:organ front:eyeM sides:tentM under:rootsM wear:veins'],
      ['skull', 'skull altar machine', 'máquina calavera', 19, 'foot:2x2 body:skullM front:mouth top:crystals sides:spikesM'],
      ['crystal', 'crystal engine', 'motor de cristal', 16, 'foot:1x1 body:dome front:none top:crystals under:rootsM marks:glowM'],
      ['snack', 'snack machine', 'máquina de dulces', 20, 'foot:1x1 body:cabinet front:screen top:none under:feet marks:bandM'],
      ['pump', 'water pump', 'bomba de agua', 8, 'foot:1x1 body:engine front:valves top:gears sides:pipes under:concrete'],
      ['smelter', 'smelter', 'fundición', 7, 'foot:3x2 body:furnace front:mouth top:hopper sides:pipes under:concrete marks:hazardM'],
    ],
    insect: [
      ['scarab', 'giant scarab', 'escarabajo gigante', 0, 'body:hunch,len=.3 rear:round,s=1.25 head:scarab jaws:small eyes:pair'],
      ['spelo', 'cave crawler', 'reptador de cueva', 0, 'body:rings,len=.34,n=3 rear:drop head:shield jaws:pincers eyes:pair'],
      ['bigspider', 'giant hive spider', 'araña gigante de colmena', 0, 'body:hunch,len=.36,h=.32 rear:hook head:crest jaws:updown eyes:cluster'],
      ['queen', 'hive queen', 'reina de la colmena', 1, 'body:raised rear:sac head:crescent jaws:pincers eyes:cluster arms:hooks,n=2 glow:heart'],
      ['larva', 'larva', 'larva', 15, 'body:rings,len=.3,n=4 rear:ringed,n=4 head:round,r=.1 jaws:small legs:grub eyes:pair'],
      ['worker', 'hive worker', 'obrera de la colmena', 1, 'body:waist rear:round head:ant jaws:pincers feelers:elbow eyes:pair legs:six'],
      ['soldier', 'hive soldier', 'soldado de la colmena', 3, 'body:waist,h=.24 rear:drop head:ant,r=.11 jaws:stag feelers:elbow eyes:angry legs:six shell:spikes'],
      ['locust', 'locust', 'langosta', 2, 'body:wedge rear:thin head:wedge feelers:short eyes:pair legs:jump wings:folded'],
      ['cricket', 'cricket', 'grillo', 1, 'body:low rear:drop head:round feelers:long eyes:big legs:jump'],
      ['mantis', 'mantis', 'mantis', 10, 'body:raised,up=.3 rear:thin head:mantis arms:scythes eyes:big legs:six feelers:short'],
      ['orchid', 'flower mantis', 'mantis flor', 15, 'body:raised,up=.28 rear:drop head:mantis arms:scythes eyes:glow legs:stilts,n=2 wings:moth'],
      ['wasp', 'giant wasp', 'avispa gigante', 6, 'body:waist rear:wasp head:fly jaws:small feelers:elbow eyes:angry wings:open,w=.11 legs:six'],
      ['bee', 'fat bee', 'abeja gorda', 6, 'body:hunch,h=.3 rear:ringed,len=1.2,s=1.3 head:round feelers:elbow eyes:big wings:open,len=.26 coat:fur'],
      ['fly', 'giant fly', 'mosca gigante', 3, 'body:low rear:round head:fly jaws:needle eyes:pair wings:folded legs:six'],
      ['mosquito', 'giant mosquito', 'mosquito gigante', 8, 'body:hunch,len=.26 rear:thin head:round,r=.085 jaws:needle,j=.2 feelers:feather eyes:big wings:folded,w=.05 legs:stilts,n=3'],
      ['moth', 'giant moth', 'polilla gigante', 5, 'body:low rear:ringed head:round feelers:feather eyes:big wings:moth coat:fur'],
      ['dragonfly', 'dragonfly', 'libélula', 9, 'body:low,len=.24 rear:thin,len=.4 head:fly eyes:pair wings:dragonfly legs:six'],
      ['scorpion', 'scorpion', 'escorpión', 11, 'body:low rear:scorp head:shield,r=.095 jaws:small eyes:row arms:claws legs:six'],
      ['blackscorp', 'emperor scorpion', 'escorpión emperador', 3, 'body:flat rear:scorp,len=.42 head:hood,r=.11 jaws:fangs eyes:row arms:claws,size=.09 legs:eight'],
      ['tarantula', 'tarantula', 'tarántula', 1, 'body:low rear:spider,s=1.5 head:spider jaws:fangs eyes:row legs:eight,r=.02 coat:fur'],
      ['widow', 'black widow', 'viuda negra', 8, 'body:low,len=.24 rear:spider,s=1.6 head:spider,r=.09 jaws:fangs eyes:glow legs:eight,h=.16,r=.013 glow:spots'],
      ['longlegs', 'long-legged spider', 'araña de patas largas', 12, 'body:low,len=.22,h=.18 rear:round head:spider,r=.085 eyes:row legs:eight,h=.16,out=.26,knee=.12'],
      ['tick', 'exploding tick', 'garrapata explosiva', 7, 'body:low,len=.24 rear:bulb,s=1.8 head:scarab,r=.09 jaws:needle eyes:glow legs:stubs glow:seams'],
      ['spitter', 'acid spitter', 'escupidor de ácido', 4, 'body:hunch rear:bulb head:crest jaws:spit eyes:angry legs:stubs glow:lumps'],
      ['titan', 'titan beetle', 'escarabajo titán', 16, 'body:boulder,n=2 rear:cases head:shield,r=.12 jaws:stag horns:hercules eyes:pair legs:crab'],
      ['stag', 'stag beetle', 'ciervo volante', 3, 'body:low rear:cases head:shovel jaws:stag,j=.24 feelers:elbow eyes:pair legs:six'],
      ['rhinobeetle', 'rhinoceros beetle', 'escarabajo rinoceronte', 8, 'body:hunch rear:cases head:scarab jaws:small horns:rhino,h=.2 eyes:pair legs:crab'],
      ['ladybird', 'ladybird', 'mariquita', 8, 'body:low,len=.24 rear:cases,s=1.5 head:round,r=.085 feelers:short eyes:big legs:stubs glow:spots'],
      ['weevil', 'weevil', 'gorgojo', 2, 'body:low rear:cases head:weevil feelers:elbow eyes:pair legs:six'],
      ['roach', 'tank roach', 'cucaracha tanque', 1, 'body:flat rear:cases head:shovel jaws:small feelers:long eyes:pair legs:six shell:plates'],
      ['ironclad', 'ironclad beetle', 'escarabajo acorazado', 12, 'body:boulder rear:round head:hood jaws:small eyes:pair legs:stubs shell:rock coat:rocky'],
      ['megapede', 'megapede', 'megaciempiés', 0, 'body:pede rear:none head:hood jaws:pincers eyes:cluster legs:pegs'],
      ['centipede', 'red centipede', 'ciempiés rojo', 8, 'body:long,n=10 rear:hook head:round,r=.09 jaws:pincers feelers:long eyes:pair legs:pegs,n=10'],
      ['silver', 'silverfish', 'pececillo de plata', 12, 'body:long,n=8,h=.13 rear:thin head:shield,r=.09 feelers:long eyes:pair legs:pegs,n=6'],
      ['caterpillar', 'caterpillar', 'oruga', 10, 'body:long,n=8,wave=.05,h=.14 rear:round head:round eyes:big legs:grub horns:back,h=.1 shell:thorns'],
      ['crab', 'cave crab', 'cangrejo de cueva', 8, 'body:flat rear:none head:none arms:claws,size=.09 legs:crab shell:dome'],
      ['shrimp', 'striking shrimp', 'camarón pegador', 9, 'body:rings,n=4 rear:fan head:mantis arms:clubs feelers:whips eyes:big legs:grub'],
      ['ice', 'ice beast', 'bestia de hielo', 13, 'body:hunch rear:drop head:crest jaws:fangs eyes:glow legs:stubs shell:sails arms:raised'],
      ['lava', 'ember beetle', 'escarabajo de brasas', 7, 'body:boulder rear:round head:wedge jaws:updown eyes:glow legs:crab glow:seams coat:rocky'],
      ['crystal', 'crystal beetle', 'escarabajo de cristal', 13, 'body:low rear:round head:scarab jaws:small eyes:glow legs:six shell:crystals'],
      ['mushroom', 'mushroom beetle', 'escarabajo hongo', 14, 'body:low rear:round,s=1.4 head:round feelers:club eyes:pair legs:stubs shell:mush'],
      ['mother', 'mother with her eggs', 'madre con sus huevos', 5, 'body:hunch rear:sac head:crescent jaws:fangs eyes:cluster legs:eight shell:eggs'],
      ['worm', 'burrowing worm', 'gusano excavador', 15, 'body:long,n=11,h=.14,w=.18 rear:none head:maw legs:none shell:spikes,h=.05'],
      ['watcher', 'one-eyed hive', 'colmena de un ojo', 14, 'body:hunch rear:hive head:eye legs:tent feelers:whips'],
      ['bonebug', 'bone bug', 'bicho de hueso', 17, 'body:rings rear:spiny head:skull jaws:pincers legs:eight arms:needles'],
      ['patriarch', 'patriarch', 'patriarca', 3, 'body:raised rear:hook head:crest jaws:saws horns:crown eyes:angry arms:shields legs:crab'],
      ['mole', 'mole cricket', 'grillo topo', 1, 'body:wedge rear:ringed head:round jaws:small feelers:short eyes:none arms:dig legs:jump,knee=.08 coat:fur'],
    ],
    mech: [
      ['centipede', 'war centipede', 'ciempiés de guerra', 1, 'base:tread trunk:rings,n=6 head:face eyes:sensors arms:hooks'],
      ['gunner', 'gun centipede', 'ciempiés artillero', 1, 'base:tread trunk:rings,n=6 head:face eyes:sensors shoulders:collar arms:guns,n=1'],
      ['burner', 'fire centipede', 'ciempiés de fuego', 0, 'base:tread trunk:rings,n=7 head:face eyes:red arms:guns,n=1 marks:screens back:tanks'],
      ['lancer', 'marksman with a skirt', 'tirador con falda', 1, 'base:skirt trunk:chest head:helm eyes:lens weapon:rifle,len=.3'],
      ['scyther', 'blade dancer', 'danzante de cuchillas', 1, 'base:skirt,drop=.1 trunk:chest head:swept eyes:two arms:blades,n=1,len=.34'],
      ['reaper', 'reaper with four blades', 'segador de cuatro cuchillas', 2, 'base:legs2 trunk:chevron head:swept,back=2.2 eyes:visor arms:blades,n=2 shoulders:spikes'],
      ['pikeman', 'four-footed sniper', 'francotirador de cuatro pies', 1, 'base:feet4 trunk:low,n=1 head:face eyes:sensors weapon:cannon,len=.4,r=.026,a=12'],
      ['militor', 'small soldier', 'soldado pequeño', 0, 'base:ball trunk:chevron,n=1 head:vmask eyes:sensors arms:guns,n=2,len=.18'],
      ['legionary', 'shield bearer', 'portador de escudo', 0, 'base:sled trunk:torso head:ridges eyes:red shoulders:plates'],
      ['tesseron', 'beaked beamer', 'pico con rayo', 0, 'base:ball trunk:chevron,n=1 head:beak,len=2.2 eyes:lens shoulders:collar weapon:rifle back:pack'],
      ['knight', 'steel knight', 'caballero de acero', 0, 'base:legs2 trunk:chevron,n=3 head:cyl eyes:visor shoulders:wedge arms:lances'],
      ['scorcher', 'flame walker', 'caminante de llamas', 0, 'base:legs2 trunk:egg head:gunhead eyes:none arms:none marks:bands back:tanks'],
      ['urchin', 'rolling bomb', 'bomba rodante', 0, 'base:none trunk:sphere,n=1 head:face,r=.08 eyes:red shoulders:spikes'],
      ['termite', 'wall breaker', 'rompemuros', 1, 'base:treads2 trunk:wedge,n=3 head:snout eyes:lens weapon:cannon,r=.05,a=24'],
      ['tunneler', 'tunneler', 'tunelador', 0, 'base:legs4 trunk:boulder,s=.6 head:face eyes:sensors arms:claws,len=.28,w=.1'],
      ['driller', 'driller', 'perforador', 5, 'base:treads2 trunk:boulder head:boxhead eyes:visor arms:drill marks:bands'],
      ['centurion', 'hooded centurion', 'centurión encapuchado', 0, 'base:treads2 trunk:hood head:face eyes:sensors weapon:turret,n=2'],
      ['diabolus', 'horned siege engine', 'máquina de asedio con cuernos', 0, 'base:feet4 trunk:fins,n=2 head:horned eyes:red weapon:coils'],
      ['warqueen', 'mother of machines', 'madre de máquinas', 0, 'base:queen trunk:chevron head:horned eyes:visor arms:hooks shoulders:plates'],
      ['apocriton', 'crooked lord', 'señor torcido', 2, 'base:prongs trunk:spine head:crest,n=3 eyes:red arms:cables back:tail'],
      ['cyclops', 'cyclops', 'cíclope', 0, 'base:claws4 trunk:dome head:lensball eyes:lens weapon:masts'],
      ['carrier', 'drone carrier', 'portador de drones', 2, 'base:spider,n=3 trunk:sphere head:lensball eyes:red marks:vents'],
      ['hound', 'steel hound', 'sabueso de acero', 1, 'base:legs4 trunk:low,len=.42,w=.24 head:snout eyes:two back:spikes'],
      ['tankbot', 'siege tank', 'tanque de asedio', 9, 'base:treads2 trunk:tank head:none eyes:none weapon:cannon,len=.4,r=.05,a=6 marks:rivets'],
      ['mortarbot', 'rocket wagon', 'carro de cohetes', 9, 'base:wheels4,n=4 trunk:tank head:boxhead,r=.06 eyes:visor weapon:pods,a=25'],
      ['organ', 'organ of war', 'órgano de guerra', 12, 'base:tread trunk:tank head:skull eyes:two weapon:pipes,n=6'],
      ['buggy', 'gatling buggy', 'buggy con ametralladora', 5, 'base:wheels4,n=2 trunk:wedge head:none eyes:none weapon:gatling'],
      ['unicycle', 'one-wheeled scout', 'explorador de una rueda', 8, 'base:wheel1 trunk:chest head:screen eyes:tri weapon:masts'],
      ['agrihand', 'farm hand', 'peón de granja', 3, 'base:tread trunk:box,n=1 head:snout eyes:lens back:boxes'],
      ['cleaner', 'sweeper', 'barrendero', 0, 'base:wheels2 trunk:dome,len=.26,h=.26 head:none eyes:none marks:bands'],
      ['builder', 'builder', 'constructor', 0, 'base:wheels2 trunk:dome head:face,r=.09 eyes:slits arms:tools'],
      ['fabricor', 'maker with a big eye', 'fabricante de gran ojo', 0, 'base:tread trunk:box,n=2 head:lensball,lens=.85 eyes:lens arms:tools,n=2 back:chimneys'],
      ['lifter', 'lifter', 'elevador', 5, 'base:prongs trunk:box,n=1 head:boxhead eyes:slits arms:fork'],
      ['medic', 'field medic', 'médico de campo', 4, 'base:skirt trunk:egg head:gunhead eyes:none shoulders:balls marks:cross'],
      ['nurse', 'floating nurse', 'enfermera flotante', 4, 'base:hover trunk:egg head:screen eyes:two arms:tools,n=1 marks:cross'],
      ['librarian', 'reader with a lamp', 'lector con lámpara', 13, 'base:tread trunk:box,n=3 head:lensball eyes:lens weapon:lamp'],
      ['cook', 'cook with chimneys', 'cocinero con chimeneas', 13, 'base:wheels4 trunk:box,n=1 head:cyl eyes:visor arms:pincers back:chimneys'],
      ['logger', 'logger', 'leñador', 7, 'base:legs4 trunk:box,n=1 head:boxhead eyes:slits arms:saws wear:worn'],
      ['aura', 'winged light', 'luz alada', 6, 'base:hover trunk:chevron head:cyl eyes:visor back:wings,n=5'],
      ['herald', 'herald with a halo', 'heraldo con halo', 6, 'base:hover,n=3 trunk:torso head:helm eyes:visor shoulders:plates back:halo'],
      ['vespa', 'steel wasp', 'avispa de acero', 1, 'base:hover trunk:low,len=.32,w=.24 head:face,r=.08 eyes:two back:flywings arms:hooks'],
      ['kraken', 'steel kraken', 'kraken de acero', 8, 'base:hover trunk:dome head:face eyes:cluster arms:cables,n=4'],
      ['steelcrab', 'steel crab', 'cangrejo de acero', 7, 'base:spider trunk:low,w=.36 head:none eyes:none arms:pincers,s=.075 weapon:turret'],
      ['steelscorp', 'gun scorpion', 'escorpión con cañón', 1, 'base:legs4 trunk:low,n=2 head:face eyes:sensors arms:pincers back:stinger'],
      ['blob', 'crystal guardian', 'guardián de cristal', 10, 'base:claws4 trunk:hood head:face eyes:tri weapon:prism wear:cracked'],
      ['ancient', 'forgotten sentinel', 'centinela olvidado', 1, 'base:feet4 trunk:dome head:lensball eyes:lens arms:fists wear:moss'],
      ['wreck', 'rusted hulk', 'mole oxidada', 7, 'base:legs2 trunk:boulder head:boxhead eyes:red arms:fists marks:panel wear:rust'],
      ['android', 'android soldier', 'soldado androide', 8, 'base:legs2,h=.3 trunk:chevron,n=2 head:helm eyes:visor arms:fists,s=.045'],
      ['skeleton', 'steel skeleton', 'esqueleto de acero', 12, 'base:legs2,r=.026 trunk:spine head:skull eyes:two arms:claws,w=.06'],
      ['toy', 'wind-up toy', 'juguete de cuerda', 14, 'base:wheels2 trunk:egg head:screen eyes:two arms:pincers'],
    ],
    animal: [
      ['wolf', 'wolf', 'lobo', 2, 'body:slim legs:paws,h=.15 neck:short head:wolf ears:pointed tail:bushy coat:fur eyes:dot'],
      ['fox', 'fox', 'zorro', 4, 'body:slim,len=.42,h=.17 legs:paws,h=.11,r=.036 neck:short head:wolf,r=.07,sn=1.2 ears:pointed,h=.1 tail:bushy,len=.3,r=.06 coat:fur eyes:dot', 'none'],
      ['ninetail', 'fox with nine tails', 'zorro de nueve colas', 13, 'body:slim,len=.44 legs:paws neck:short head:wolf,sn=1.2 ears:pointed,h=.1 tail:tails,n=7,len=.3 coat:fur eyes:glow'],
      ['bear', 'bear', 'oso', 1, 'body:barrel,len=.58,h=.36 legs:paws,h=.12,r=.056 neck:short head:round,r=.105,sn=.5 ears:roundE tail:short coat:fur,amount=.012 eyes:dot'],
      ['tiger', 'tiger', 'tigre', 4, 'body:slim,len=.56,h=.22 legs:paws,h=.13,r=.046 neck:short head:round,r=.09 ears:roundE,r=.03 tail:cat coat:smooth eyes:dot mouth:fangs'],
      ['cat', 'cat', 'gato', 5, 'body:slim,len=.42,h=.17 legs:paws,h=.1,r=.036 neck:short head:round,r=.09,sn=.25 ears:pointed,h=.07 tail:cat,len=.28,r=.016 eyes:round mouth:whiskers'],
      ['rabbit', 'rabbit', 'conejo', 2, 'body:round,len=.36,h=.3 legs:stubs neck:short,len=.02 head:round,r=.085 ears:rabbit tail:short coat:fur eyes:dot'],
      ['rat', 'rat', 'rata', 2, 'body:round,len=.42,h=.24 legs:splayed neck:short,len=.02 head:wolf,r=.075,sn=1.4,drop=8 ears:roundE,r=.044 tail:thin,len=.26 eyes:dot mouth:whiskers'],
      ['boar', 'wild boar', 'jabalí', 1, 'body:barrel,len=.52,h=.34 legs:thin,h=.15,r=.026 neck:short head:pig ears:pointed,h=.06 tail:thin,len=.14 back:mane coat:fur eyes:dot mouth:tusks'],
      ['cow', 'cow', 'vaca', 3, 'body:barrel,len=.6,h=.32 legs:thin,h=.19,r=.034 neck:medium,len=.08 head:muzzle ears:floppy,h=.07 horns:curved tail:thin eyes:dot'],
      ['deer', 'deer', 'ciervo', 1, 'body:slim,len=.48,h=.22 legs:thin,h=.26,r=.02 neck:medium,len=.14 head:muzzle,r=.075 ears:pointed horns:antlers tail:short eyes:dot'],
      ['horse', 'horse', 'caballo', 1, 'body:barrel,len=.56,h=.28 legs:thin,h=.26,r=.028 neck:medium,len=.15,a=58 head:muzzle,sn=1.3 ears:pointed,h=.06 tail:bushy,len=.24 back:mane eyes:dot'],
      ['unicorn', 'unicorn', 'unicornio', 13, 'body:barrel,len=.54,h=.27 legs:thin,h=.26,r=.026 neck:medium,len=.15,a=58 head:muzzle,sn=1.3 ears:pointed,h=.06 horns:one,h=.2 tail:bushy,len=.26 back:mane eyes:dot'],
      ['ram', 'ram', 'carnero', 0, 'body:round,len=.46,h=.36 legs:thin,h=.16,r=.026 neck:short head:muzzle ears:floppy,h=.07 horns:ram tail:short coat:fur,amount=.022 eyes:dot'],
      ['camel', 'camel', 'camello', 3, 'body:barrel,len=.52,h=.28 legs:thin,h=.26,r=.028 neck:long,len=.2,a=55 head:muzzle,r=.08 ears:roundE,r=.028 tail:thin back:humps,n=2 eyes:closed'],
      ['elephant', 'elephant', 'elefante', 7, 'body:hump,len=.6,h=.42 legs:stubs,h=.1,r=.07 neck:short head:trunk,r=.12 ears:fan,r=.13 tail:thin eyes:dot mouth:tusks,h=.12'],
      ['rhino', 'rhinoceros', 'rinoceronte', 2, 'body:barrel,len=.6,h=.36 legs:stubs,h=.1,r=.065 neck:low head:muzzle,r=.105,drop=30 ears:roundE,r=.03 horns:one,h=.18,a=55,bend=.3 tail:thin coat:smooth eyes:dot'],
      ['giraffe', 'long-necked grazer', 'pastador de cuello largo', 3, 'body:hump,len=.5,h=.32 legs:thin,h=.26 neck:long,len=.32,a=76 head:muzzle,r=.075 ears:pointed,h=.06 horns:straight,h=.08 tail:thin eyes:dot'],
      ['hen', 'hen', 'gallina', 0, 'body:bird,len=.4,h=.32 legs:bird2,h=.09 neck:medium,len=.08,a=66 head:beak,r=.06,sn=.7 tail:feathers,len=.14 eyes:dot'],
      ['ostrich', 'giant running bird', 'ave corredora gigante', 5, 'body:bird,len=.42,h=.32 legs:bird2,h=.24,r=.018 neck:long,len=.28,a=78 head:beak,r=.06,sn=1 tail:feathers eyes:dot'],
      ['eagle', 'bird of prey', 'ave de presa', 1, 'body:bird,len=.42,h=.26 legs:bird2,h=.09 neck:short head:beak,r=.075,sn=1,hook=.35 tail:feathers,len=.22 back:wings eyes:angry'],
      ['tortoise', 'tortoise', 'tortuga', 6, 'body:round,len=.44,h=.3 legs:stubs,h=.07 neck:short,len=.06 head:lizard,r=.07,sn=.8 tail:short back:shell eyes:dot'],
      ['lizard', 'lizard', 'lagarto', 6, 'body:long legs:splayed neck:short head:lizard tail:lizard coat:scaly eyes:dot'],
      ['croc', 'crocodile', 'cocodrilo', 6, 'body:long,len=.7,h=.19 legs:splayed neck:low head:jaws,r=.1,open=20 tail:lizard,len=.42,r=.08 back:spikes,h=.04 coat:scaly eyes:angry'],
      ['dragon', 'dragon', 'dragón', 9, 'body:barrel,len=.52,h=.3 legs:paws,h=.13 neck:long,len=.22,a=60 head:lizard,r=.09,sn=1.2 horns:curved tail:lizard,len=.42 back:wings,len=.4,h=.26 coat:scaly eyes:angry mouth:fangs'],
      // the ones that stand
      ['human', 'person', 'persona', 1, 'body:person legs:man arms:arms neck:short head:human hair:shortH wear:skirt eyes:dot', 'none'],
      ['elf', 'elf with a spear', 'elfo con lanza', 3, 'body:person,w=.23 legs:man,h=.3 arms:arms neck:short,len=.05 head:human,r=.09,jaw=.5 ears:pointed,h=.09 hair:longH,len=.24 wear:robe held:spear eyes:round', 'none'],
      ['goblin', 'goblin', 'duende verde', 6, 'body:hunch legs:man,h=.14 arms:clawed neck:low head:human,r=.12,nose=.3,jaw=.6 ears:pointed,h=.12,w=.034 wear:loin held:club eyes:angry mouth:fangs', 'none'],
      ['ogre', 'ogre', 'ogro', 6, 'body:brute,belly=.7 legs:pillar arms:strongA neck:short,len=.02 head:human,r=.1,jaw=.85 ears:roundE wear:loin held:club,len=.34,r=.046 eyes:dot mouth:tusks', 'none'],
      ['ape', 'ape', 'simio', 5, 'body:hunch,w=.3,h=.28 legs:pillar,h=.13,r=.05 arms:longA,len=.42,r=.04 neck:low head:human,r=.1,jaw=.85,nose=.12 ears:roundE coat:fur eyes:dot', 'none'],
      ['yeti', 'snow giant', 'gigante de las nieves', 0, 'body:brute legs:pillar arms:strongA,len=.4 neck:short,len=.02 head:round,r=.1,sn=.25 horns:curved coat:fur eyes:angry mouth:fangs'],
      ['werewolf', 'wolf man', 'hombre lobo', 2, 'body:brute,w=.38,h=.33,len=.2,belly=.1 legs:beastL arms:clawed,len=.34,r=.036 neck:low head:wolf,r=.09 ears:pointed tail:bushy back:mane coat:fur eyes:angry mouth:fangs', 'none'],
      ['lizardman', 'lizard man', 'hombre lagarto', 6, 'body:person,lean=.04 legs:beastL arms:clawed neck:short head:lizard,r=.09 tail:lizard,len=.32 back:spikes,h=.04 coat:scaly wear:loin held:spear eyes:dot'],
      ['minotaur', 'bull man', 'hombre toro', 1, 'body:brute,w=.42 legs:hoofL,r=.042 arms:strongA neck:low head:muzzle,r=.095 ears:pointed,h=.06 horns:curved,h=.14 tail:thin wear:loin held:axe eyes:angry', 'none'],
      ['faun', 'faun', 'fauno', 1, 'body:person legs:hoofL arms:arms neck:short head:human ears:floppy,h=.07 hair:wildH beard:shortB horns:ram tail:short eyes:round', 'none'],
      ['demon', 'winged demon', 'demonio con alas', 9, 'body:person,w=.3 legs:beastL arms:clawed neck:short head:human ears:pointed horns:curved,h=.14 tail:sting back:wings,len=.36 eyes:glow mouth:fangs'],
      ['skeleton', 'skeleton', 'esqueleto', 0, 'body:bones legs:boneL arms:boneA neck:short head:skull,r=.09,sn=.8 held:sword eyes:glow', 'none'],
      ['robot', 'robot', 'robot', 7, 'body:robot legs:metalL arms:metalA neck:short head:helm eyes:none'],
      ['stoneman', 'man of stone', 'hombre de piedra', 12, 'body:brute legs:pillar,h=.13,r=.07 arms:strongA,r=.06 neck:short,len=.02 head:round,r=.085,sn=.25 back:crystals coat:rocky eyes:glow'],
      ['wizard', 'old wizard', 'viejo mago', 7, 'body:person legs:man arms:arms,bend=50 neck:short head:human hair:longH beard:longB wear:robe,h=.95 held:staff eyes:dot', 'none'],
      ['guard', 'armoured guard', 'guardia con armadura', 2, 'body:person,w=.3 legs:man arms:arms neck:short head:helm wear:plate held:sword eyes:none', 'none'],
      ['harpy', 'harpy', 'arpía', 4, 'body:person,w=.22,h=.26 legs:bird2,h=.18,r=.02 arms:wingA neck:short head:human hair:wildH tail:feathers eyes:round', 'none'],
      ['mantis', 'insect man', 'hombre insecto', 6, 'body:person,w=.22 legs:beastL,r=.03 arms:fourA neck:medium,len=.08 head:bug ears:antennae eyes:round', 'none'],
      ['crabman', 'crab man', 'hombre cangrejo', 9, 'body:hunch,w=.3 legs:pillar arms:pincers,size=.085 neck:short,len=.02 head:bug back:shell eyes:round', 'none'],
      ['twoheads', 'giant with two heads', 'gigante de dos cabezas', 8, 'body:brute legs:pillar arms:strongA neck:short head:human,r=.09 heads:more,n=1,apart=.13 ears:roundE wear:loin eyes:angry mouth:tusks', 'none'],
      ['centaur', 'centaur', 'centauro', 1, 'body:centaur legs:thin,h=.2 arms:arms neck:short head:human,r=.09 hair:longH tail:bushy held:spear eyes:dot', 'none'],
      ['naga', 'snake woman', 'mujer serpiente', 6, 'body:naga arms:arms neck:short,len=.05 head:human,r=.09,jaw=.5 hair:longH,len=.24 coat:smooth eyes:angry', 'none'],
      ['mindfolk', 'thinker with tentacles', 'pensador con tentáculos', 10, 'body:person,w=.22 legs:tent,h=.14 arms:tentA neck:medium,len=.08 head:round,r=.11,sn=.25 wear:robe,h=.7 eyes:cyclops', 'none'],
      ['snake', 'snake', 'serpiente', 6, 'body:snake neck:short head:lizard,r=.08 coat:scaly eyes:dot mouth:fangs'],
      ['hydra', 'snake with three heads', 'serpiente de tres cabezas', 10, 'body:snake neck:medium head:lizard,r=.075 heads:more,n=2 coat:scaly eyes:angry mouth:fangs'],
      ['spider', 'spider', 'araña', 5, 'body:insect,n=2 legs:six,h=.13,out=.16 neck:short,len=.02 head:bug eyes:four'],
      ['beetle', 'beetle', 'escarabajo', 7, 'body:round,len=.44 legs:six neck:short,len=.02 head:bug horns:one,h=.16,a=45 back:shell,h=1.15 eyes:round'],
      ['ant', 'giant ant', 'hormiga gigante', 9, 'body:insect,n=3 legs:six neck:short head:bug,j=.11 ears:antennae eyes:dot'],
      ['scorpion', 'scorpion', 'escorpión', 3, 'body:insect,n=4,h=.24 legs:six,h=.07 neck:short head:bug,j=.11 tail:sting,len=.36 back:plates,h=.07 eyes:four'],
      ['fish', 'fish that walks', 'pez que anda', 7, 'body:fish legs:stubs,h=.05 neck:short,len=.02 head:jaws,r=.1,open=20 tail:fishT back:mane coat:scaly eyes:round'],
      ['kraken', 'tentacle beast', 'bestia de tentáculos', 8, 'body:blob,h=.4 legs:tent,n=5,h=.2 neck:short,len=.02 head:jaws tail:none eyes:four'],
      ['slime', 'slime', 'baba', 10, 'body:blob,n=5 legs:none neck:short,len=.02 head:round,r=.1,sn=.25 back:sacs eyes:cyclops'],
      ['golem', 'stone golem', 'gólem de piedra', 12, 'body:hump legs:stubs,h=.1,r=.07 neck:short,len=.02 head:round,r=.1,sn=.25 back:crystals coat:rocky eyes:glow'],
      ['fungal', 'mushroom beast', 'bestia de setas', 11, 'body:hump,len=.52 legs:paws,r=.056 neck:low head:jaws back:mushrooms coat:smooth eyes:none'],
      ['skullbeast', 'beast of bones', 'bestia de huesos', 13, 'body:slim legs:thin neck:medium head:skull horns:antlers tail:thin back:spikes coat:smooth eyes:glow'],
    ],
    hair: [
      ['short', 'short', 'corto', 0, 'top:smooth line:high'],
      ['messy', 'messy', 'despeinado', 0, 'top:messy front:fringe'],
      ['bob', 'to the shoulders', 'hasta los hombros', 0, 'top:smooth front:fringe back:long,len=0'],
      ['longStraight', 'long and straight', 'largo y liso', 0, 'top:smooth front:curtain back:long'],
      ['pony', 'ponytail', 'coleta', 0, 'top:slick front:swept tail:high,len=0.34'],
      ['ponySpiky', 'spiky ponytail', 'coleta de pinchos', 0, 'top:messy front:spikesF tail:high,len=0.34,tufts=4,spike=1.4,ends=3,r=0.045'],
      ['ponyRound', 'round ponytail', 'coleta redonda', 0, 'top:smooth front:bangs tail:high,len=0.24,r=0.07,tip=0.045,where=0.55'],
      ['ponyLong', 'very long ponytail', 'coleta muy larga', 0, 'top:slick front:arcs tail:high,len=0.55,r=0.045,wave=0.02'],
      ['ponyLow', 'low ponytail', 'coleta baja', 0, 'top:smooth front:curtain tail:low,len=0.3'],
      ['ponySide', 'ponytail on one side', 'coleta a un lado', 0, 'top:smooth front:swept tail:side,len=0.3 extra:flower'],
      ['braid', 'braid', 'trenza', 0, 'top:smooth front:swept tail:low,form=braid,len=0.38,r=0.034,tie=bow'],
      ['braidSide', 'braid over the shoulder', 'trenza sobre el hombro', 0, 'top:smooth front:swept back:shoulder,form=braid,r=0.04,len=0.34'],
      ['braids2', 'two braids', 'dos trenzas', 0, 'top:smooth front:bangs tail:twin,form=braid,len=0.36,r=0.032,el=-15'],
      ['braidCrown', 'braid round the head', 'trenza alrededor', 0, 'top:smooth front:curtain tail:crownB back:loose,len=0.3'],
      ['pigtails', 'two pigtails', 'dos coletas', 0, 'top:smooth front:fringe tail:twin'],
      ['pigLong', 'two very long pigtails', 'dos coletas muy largas', 0, 'top:smooth front:bangs tail:twin,len=0.52,el=35,wave=0.015'],
      ['drills', 'corkscrew curls', 'tirabuzones', 0, 'top:smooth front:bangs tail:twin,form=ringlet,len=0.32,r=0.05,el=0,tie=bow'],
      ['ballsTail', 'balls in a row', 'bolas en fila', 0, 'top:slick front:none tail:high,form=balls,len=0.36,r=0.045 extra:band'],
      ['bun', 'bun', 'moño', 0, 'top:slick front:swept tail:bun,el=55'],
      ['bunLow', 'low bun with sticks', 'moño bajo con palillos', 0, 'top:smooth front:curtain tail:bun,el=-5,r=0.07,tie=sticks'],
      ['twoBuns', 'two buns', 'dos moños', 0, 'top:smooth front:fringe tail:buns'],
      ['bunsTails', 'buns with pigtails', 'moños con coletas', 0, 'top:smooth front:bangs tail:buns,el=45 tail2:twin,len=0.42,el=40,r=0.03'],
      ['samurai', 'samurai knot', 'moño de samurái', 0, 'top:slick front:none tail:fan,n=4,open=25,len=0.13'],
      ['palm', 'palm on top', 'palmera arriba', 0, 'top:smooth front:bangs tail:fan,n=7,open=55,len=0.18,droop=0.4'],
      ['knots', 'row of knots', 'fila de nudos', 0, 'top:rows tail:knots'],
      ['manyBraids', 'many small braids', 'muchas trencitas', 0, 'top:rows tail:many,form=braid,n=8,len=0.24'],
      ['cornrows', 'rows of braids', 'trenzas pegadas', 0, 'top:rows,tail=0.1'],
      ['buzz', 'cut very short', 'rapado al uno', 0, 'top:buzz'],
      ['under', 'shaved at the sides', 'rapado a los lados', 0, 'top:under,h=0.05 front:quiff'],
      ['quiff', 'quiff', 'tupé', 0, 'top:slick front:quiff,h=0.1'],
      ['pompadour', 'big roll in front', 'gran tupé enrollado', 0, 'top:slick front:pomp,r=0.08 side:roll'],
      ['flatTop', 'flat on top', 'plano por arriba', 0, 'top:flatT'],
      ['bowl', 'bowl cut', 'corte de tazón', 0, 'top:bowl'],
      ['oneSide', 'all to one side', 'todo hacia un lado', 0, 'top:lean,out=0.1,drop=0.12 front:one'],
      ['wavyLong', 'long and wavy', 'largo y ondulado', 0, 'top:wavyT front:curtain back:wavy,len=0.4'],
      ['curlyLong', 'long curls', 'rizos largos', 0, 'top:curly front:curlsF back:curlyB,len=0.32'],
      ['flipped', 'ends turned out', 'puntas hacia fuera', 0, 'top:smooth front:swept back:flip extra:wideband'],
      ['princess', 'cut straight', 'cortado recto', 0, 'top:smooth front:blunt back:straight,len=0.38 side:locks,n=1,len=0.2,az=62'],
      ['wildMane', 'wild mane', 'melena salvaje', 0, 'top:messy front:spikesF back:maneB'],
      ['catHair', 'points like ears', 'puntas como orejas', 0, 'top:smooth front:bangs side:ears back:loose,len=0.24'],
      ['antenna', 'one hair that stands up', 'un pelo levantado', 0, 'top:messy front:ahoge'],
      ['highDo', 'piled up high', 'recogido en alto', 0, 'top:high,h=0.18,rolls=3 side:locks,form=ringlet,n=1,len=0.2 extra:gem'],
      ['queen', 'queen', 'reina', 0, 'top:slick front:curtain back:loose,len=0.4 extra:crownX extra2:earring'],
      ['tiaraHair', 'with a tiara', 'con tiara', 0, 'top:wavyT front:curtain back:wavy extra:tiara'],
      ['wreathHair', 'with a wreath of flowers', 'con corona de flores', 0, 'top:smooth front:curtain back:loose,len=0.36 extra:wreath'],
      ['bandanaHair', 'with a bandana', 'con pañuelo', 0, 'top:messy front:one extra:bandana'],
      ['gogglesHair', 'with goggles', 'con gafas de mecánico', 0, 'top:spiky front:none extra:goggles'],
      ['music', 'with headphones', 'con auriculares', 0, 'top:lean front:swept extra:phones'],
      ['scholar', 'with glasses', 'con gafas', 0, 'top:slick tail:bun,el=20 front:swept extra:specs extra2:sticks'],
      ['stagHair', 'with antlers', 'con astas', 0, 'top:smooth front:curtain back:loose,len=0.34 extra:hornsX,tines=2,len=0.2 extra2:wreath,of=leaves'],
      ['bunny', 'with rabbit ears', 'con orejas de conejo', 0, 'top:smooth front:bangs back:loose,len=0.2 extra:wideband,on=bunny'],
      ['coins', 'with coins', 'con monedas', 0, 'top:smooth front:curtain back:curlyB extra:coins extra2:earring,shape=hoop'],
      ['curls', 'curls', 'rizos', 0, 'top:curly front:one'],
      ['afro', 'afro', 'afro', 0, 'top:afro extra:band'],
      ['mohawk', 'mohawk', 'cresta', 0, 'top:mohawk'],
      ['mohawkTail', 'mohawk with a tail', 'cresta con coleta', 0, 'top:mohawk tail:low,len=0.3'],
      ['spikes', 'spikes', 'de punta', 0, 'top:spiky front:one'],
      ['dreads', 'dreadlocks', 'rastas', 0, 'top:messy back:dread extra:beads'],
      ['monk', 'ring of a monk', 'corona de monje', 0, 'top:ring'],
      ['octopus', 'tentacles', 'tentáculos', 0, 'top:smooth back:tent'],
      ['flowers', 'long with flowers', 'largo con flores', 0, 'top:curly front:curtain back:long extra:flower'],
      ['chief', 'braid and feathers', 'trenza y plumas', 0, 'top:smooth back:braid extra:feathers'],
    ],
    beard: [
      ['full', 'full beard', 'barba entera', 0, 'chin:full lip:thick'],
      ['long', 'long beard', 'barba larga', 0, 'chin:long lip:hang'],
      ['braids', 'beard with braids', 'barba con trenzas', 0, 'chin:braids lip:thick'],
      ['goatee', 'goatee', 'perilla', 0, 'chin:goatee lip:none'],
      ['musketeer', 'goatee and curled moustache', 'perilla y bigote rizado', 0, 'chin:goatee lip:curled'],
      ['stubble', 'stubble', 'barba de dos días', 0, 'chin:stubble lip:none'],
      ['moustache', 'moustache', 'bigote', 0, 'chin:none lip:thick'],
      ['walrus', 'hanging moustache', 'bigote caído', 0, 'chin:none lip:hang'],
      ['kraken', 'tentacles', 'tentáculos', 0, 'chin:tentB lip:none'],
    ],
    head: [
      ['human', 'like the game', 'como el juego', 0, 'skull:human jaw:normal eyes:game'],
      ['elf', 'elf', 'elfo', 0, 'skull:human jaw:thin eyes:game ears:elf'],
      ['orc', 'orc', 'orco', 0, 'skull:wide jaw:strong eyes:angryE mouth:tusksM ears:elf'],
      ['catfolk', 'cat folk', 'gente gato', 0, 'skull:human jaw:thin face:snout eyes:big ears:catE'],
      ['bearfolk', 'bear folk', 'gente oso', 0, 'skull:wide jaw:strong face:snout eyes:game ears:roundE'],
      ['lizardfolk', 'lizard folk', 'gente lagarto', 0, 'skull:back jaw:thin face:snout eyes:whites mouth:teethM horns:crest'],
      ['pigfolk', 'pig folk', 'gente cerdo', 0, 'skull:wide face:pigN eyes:game ears:catE mouth:tusksM'],
      ['birdfolk', 'bird folk', 'gente pájaro', 0, 'skull:back jaw:thin face:beakN eyes:big horns:crest'],
      ['elephantfolk', 'elephant folk', 'gente elefante', 0, 'skull:wide face:trunkN eyes:game ears:fin'],
      ['fishfolk', 'fish folk', 'gente pez', 0, 'skull:tall jaw:thin eyes:big mouth:line ears:fin marks:dotsM'],
      ['demon', 'demon', 'demonio', 0, 'skull:human jaw:strong eyes:angryE mouth:teethM horns:hornsH ears:elf'],
      ['antfolk', 'insect folk', 'gente insecto', 0, 'skull:back jaw:thin eyes:big mouth:jawsM horns:antH'],
      ['grey', 'visitor from space', 'visitante del espacio', 0, 'skull:tall jaw:thin eyes:big'],
      ['cyclops', 'cyclops', 'cíclope', 0, 'skull:square jaw:strong eyes:one mouth:line'],
      ['threeEyes', 'three eyes and a gem', 'tres ojos y una gema', 0, 'skull:tall eyes:three horns:gemH marks:stripeM'],
    ],
    bodypart: [
      ['angel', 'feathered wings', 'alas de plumas', 0, 'wings:feather'],
      ['batwings', 'bat wings', 'alas de murciélago', 0, 'wings:bat'],
      ['dragonW', 'dragon wings with a claw', 'alas de dragón con garra', 0, 'wings:dragonW'],
      ['tornW', 'torn dragon wings', 'alas de dragón rotas', 0, 'wings:dragonW,rag=.18,web=.5'],
      ['butterflyW', 'butterfly wings', 'alas de mariposa', 0, 'wings:butter'],
      ['lunaW', 'moon moth wings with long points', 'alas de polilla luna, con puntas largas', 0, 'wings:butter,tail=.8,spots=1,scal=0,low=1.1'],
      ['mothW', 'moth wings', 'alas de polilla', 0, 'wings:butter,up=-20,scal=.07,rim=0,tail=0,low=.8 chest:fluff'],
      ['fairy', 'insect wings', 'alas de insecto', 0, 'wings:four'],
      ['dragonflyW', 'dragonfly wings', 'alas de libélula', 0, 'wings:four,l=.55,r=.05,up=22,gap=30,low=.95'],
      ['beetleW', 'beetle covers', 'cubiertas de escarabajo', 0, 'wings:beetle'],
      ['beetleO', 'beetle covers, open', 'cubiertas de escarabajo abiertas', 0, 'wings:beetle,open=70,under=.2'],
      ['boneW', 'wings of bones', 'alas de huesos', 0, 'wings:boneW'],
      ['leafW', 'wings of leaves', 'alas de hojas', 0, 'wings:leafW'],
      ['mechW', 'metal wings', 'alas de metal', 0, 'wings:mechW'],
      ['tinyW', 'tiny wings', 'alitas', 0, 'wings:stubW'],
      ['devilSet', 'bat wings and a pointed tail', 'alas de murciélago y cola con punta', 0, 'wings:bat tailP:tailM,tipK=arrow,len=.5,curl=80'],
      ['dragonSet', 'dragon: wings, tail and spikes', 'dragón: alas, cola y púas', 0, 'wings:dragonW tailP:lizardT spine:spikesB'],
      ['fluffyTail', 'fluffy tail', 'cola peluda', 0, 'tailP:fluffy'],
      ['foxTail', 'fox tail with a tip', 'cola de zorro con punta', 0, 'tailP:tailM,r=.075,neck=.35,where=.55,tipK=tuft,end=.09,len=.44,curl=70,rag=.008'],
      ['catTail', 'cat tail', 'cola de gato', 0, 'tailP:tailM,r=.026,neck=1,len=.5,curl=110,tip=.02'],
      ['monkeyTail', 'curled tail', 'cola enroscada', 0, 'tailP:curlT'],
      ['ratTail', 'rat tail', 'cola de rata', 0, 'tailP:tailM,r=.022,neck=1.2,len=.6,form=dread,curl=20,wave=.02'],
      ['lizardTail', 'lizard tail', 'cola de lagarto', 0, 'tailP:lizardT'],
      ['maceTail', 'tail with a spiked ball', 'cola con bola de pinchos', 0, 'tailP:tailM,r=.05,neck=1.4,len=.4,tipK=mace,end=.11'],
      ['spikyTail', 'spiky tail', 'cola con púas', 0, 'tailP:tailM,r=.05,neck=1.3,tufts=6,spike=1.4'],
      ['flameTail', 'tail with a flame', 'cola con una llama', 0, 'tailP:tailM,r=.04,neck=1.1,tipK=flame,end=.13,curl=70'],
      ['snakeTail', 'tail that is a snake', 'cola que es una serpiente', 0, 'tailP:tailM,r=.03,neck=.9,tipK=head,end=.1,curl=120,wave=.03'],
      ['scorpionTail', 'scorpion tail', 'cola de escorpión', 0, 'tailP:scorpT'],
      ['fishTail', 'fish tail', 'cola de pez', 0, 'tailP:tailM,r=.06,neck=1.2,tipK=fin,end=.16,up=-10'],
      ['bunnyTail', 'bunny tail', 'cola de conejo', 0, 'tailP:pomT'],
      ['birdTail', 'fan of feathers', 'abanico de plumas', 0, 'tailP:fanT'],
      ['peacockTail', 'peacock tail', 'cola de pavo real', 0, 'tailP:fanT,n=11,l=.6,open=170,eye=.035,up=50'],
      ['manyTails', 'nine tails', 'nueve colas', 0, 'tailP:nineT,n=9'],
      ['twoTails', 'two tails', 'dos colas', 0, 'tailP:twinT'],
      ['shellBack', 'shell', 'caparazón', 0, 'spine:shellB tailP:lizardT'],
      ['tentacles', 'tentacles on the back', 'tentáculos en la espalda', 0, 'spine:tentS'],
      ['sailBack', 'sail on the back', 'vela en la espalda', 0, 'spine:sail tailP:tailM'],
      ['crystalBack', 'crystals on the back', 'cristales en la espalda', 0, 'spine:cryst'],
      ['mushroomBack', 'mushrooms on the back', 'setas en la espalda', 0, 'spine:mushB'],
      ['honeySac', 'honey sac', 'saco de miel', 0, 'spine:sacsB,n=1,y=-.1'],
      ['jetpack', 'engine on the back', 'motor en la espalda', 0, 'spine:pack'],
      ['armadillo', 'plates on the back', 'placas en la espalda', 0, 'spine:coverB'],
      ['waspAbdomen', 'wasp abdomen', 'abdomen de avispa', 0, 'low:wasp'],
      ['beeAbdomen', 'round bee abdomen', 'abdomen redondo de abeja', 0, 'low:wasp,r=.16,l=.28,sting=.03,n=3'],
      ['antAbdomen', 'ant abdomen', 'abdomen de hormiga', 0, 'low:honey'],
      ['centaur', 'centaur', 'centauro', 0, 'low:taur'],
      ['liontaur', 'lion taur', 'tauro león', 0, 'low:taur,tk=lion,foot=paw,fur=.008'],
      ['deertaur', 'deer taur', 'tauro ciervo', 0, 'low:taur,leg=.24,lr=.026,foot=cloven,tk=pom,r=.1'],
      ['dragontaur', 'dragon taur', 'tauro dragón', 0, 'low:taur,tk=lizard,foot=claw,out=.08,on=spikes,leg=.1'],
      ['foxtaur', 'fox taur', 'tauro zorro', 0, 'low:taur,tk=bush,foot=paw,fur=.012,leg=.12'],
      ['longtaur', 'taur with many legs', 'tauro de muchas patas', 0, 'low:taur,pairs=5,l=.5,foot=round,lr=.022,out=.05'],
      ['siren', 'siren', 'sirena', 0, 'low:merm'],
      ['dolphinSiren', 'dolphin tail', 'cola de delfín', 0, 'low:merm,fin=moon,sc=0,curl=-.2,fl=.17,hip=0'],
      ['sharkSiren', 'shark tail', 'cola de tiburón', 0, 'low:merm,fin=shark,sc=0,back=.35,fl=.2,hip=0'],
      ['veilSiren', 'siren with veils', 'sirena con velos', 0, 'low:merm,fin=veil,fl=.2,hip=.13'],
      ['eelSiren', 'eel', 'anguila', 0, 'low:merm,fin=eel,l=.62,sc=0,hip=0'],
      ['snakeBody', 'snake body', 'cuerpo de serpiente', 0, 'low:snake'],
      ['spiderBody', 'spider body', 'cuerpo de araña', 0, 'low:spider'],
      ['scorpionBody', 'scorpion body', 'cuerpo de escorpión', 0, 'low:scorpA'],
      ['centipedeBody', 'centipede body', 'cuerpo de ciempiés', 0, 'low:pede'],
      ['crabBody', 'crab body', 'cuerpo de cangrejo', 0, 'low:crab'],
      ['octopusBody', 'octopus arms', 'brazos de pulpo', 0, 'low:octo'],
      ['jellyBody', 'jellyfish', 'medusa', 0, 'low:jelly'],
      ['snailBody', 'snail body', 'cuerpo de caracol', 0, 'low:slug'],
      ['slugBody', 'slug body', 'cuerpo de babosa', 0, 'low:slug,sh=0'],
      ['satyr', 'satyr legs', 'patas de sátiro', 0, 'low:legsU,foot=cloven,fur=.014'],
      ['harpyLegs', 'harpy legs', 'patas de arpía', 0, 'low:legsU,foot=bird,thin=.018,fur=.012'],
      ['harpySet', 'harpy: wings, legs and tail', 'arpía: alas, patas y cola', 0, 'wings:feather low:legsU,foot=bird,thin=.018,fur=.012 tailP:fanT'],
      ['lizardLegs', 'lizard legs', 'patas de lagarto', 0, 'low:legsU,foot=claw,knee=.1,fur=0'],
      ['ghostBody', 'ghost', 'fantasma', 0, 'low:ghost'],
      ['flowerBody', 'flower', 'flor', 0, 'low:petals'],
      ['rootsBody', 'roots', 'raíces', 0, 'low:roots'],
      ['tracksBody', 'tracks', 'orugas', 0, 'low:wheels,l=.14'],
      ['hoverBody', 'floating base', 'base flotante', 0, 'low:hover'],
      ['mechSpider', 'machine legs', 'patas de máquina', 0, 'low:mlegs'],
      ['crabArms', 'pincers', 'pinzas', 0, 'arms:pincer,n=1,s=.12'],
      ['mantisArms', 'mantis blades', 'cuchillas de mantis', 0, 'arms:blade,n=1'],
      ['insectArms', 'insect arms', 'brazos de insecto', 0, 'arms:thin,n=2'],
      ['fourArms', 'two more arms', 'dos brazos más', 0, 'arms:human,n=1,bend=-60,up=-10'],
      ['beastArms', 'big claws', 'garras grandes', 0, 'arms:clawA,n=1,up=-20'],
      ['mechArms', 'machine arms', 'brazos de máquina', 0, 'arms:mechA'],
      ['tentacleArms', 'tentacles at the sides', 'tentáculos a los lados', 0, 'arms:tentA,n=3'],
      ['neckFluff', 'fluff round the neck', 'pelusa en el cuello', 0, 'chest:fluff'],
      ['maneChest', 'mane on the chest', 'melena en el pecho', 0, 'chest:fluff,r=.1,low=.2,rag=.02'],
      ['bellyPlates', 'plates on the belly', 'placas en el vientre', 0, 'chest:scalesC'],
      ['crystalChest', 'crystal in the chest', 'cristal en el pecho', 0, 'chest:core'],
      ['mouthBelly', 'mouth in the belly', 'boca en la barriga', 0, 'chest:mouthC'],
    ],
    // pal: 0 black 1 blue 2 red 3 white 4 green 5 gold 6 violet 7 dark skin with yellow 8 machine light 9 henna 10 lava 11 pink
    tattoo: [
      ['darkMarked', 'dark people with lights', 'pueblo oscuro con luces', 7, 'all:muscle,base=dark chest:dots,ink=accent,n=5,size=.07 belly:swirl,ink=accent,size=.045'], ['darkEye', 'dark skin, an eye on the belly', 'piel oscura, un ojo en el vientre', 7, 'all:muscle,base=dark belly:eye,ink=accent,size=.055 back:spine,ink=accent'], ['skeleton', 'skeleton', 'esqueleto', 3, 'all:bones,base=dark'], ['skeletonInk', 'bones in black ink', 'huesos en tinta negra', 0, 'all:bones'], ['lavaSkin', 'cracked by fire', 'agrietado por el fuego', 10, 'all:cracksA,base=dark'], ['circuitSkin', 'circuits that shine', 'circuitos que brillan', 8, 'all:board,base=dark'], ['circuitInk', 'circuits', 'circuitos', 0, 'all:board,n=7'],
      ['tigerB', 'tiger', 'tigre', 2, 'all:tiger'], ['zebraB', 'zebra', 'cebra', 0, 'all:tiger,size=.06,much=.45'], ['leopardB', 'leopard', 'leopardo', 9, 'all:spotsA,size=.05'], ['snakeB', 'scales', 'escamas', 4, 'all:scalesA'], ['veinB', 'poisoned veins', 'venas envenenadas', 6, 'all:veinsA'], ['starsB', 'night sky', 'cielo de noche', 6, 'all:starsA,base=dark'], ['patchB', 'two colours in patches', 'dos colores a parches', 9, 'all:camoA'], ['halfB', 'one half painted', 'media piel pintada', 0, 'all:half'], ['burnB', 'flames that climb', 'llamas que suben', 2, 'all:flamesA'], ['bloodB', 'dipped in blood', 'mojado en sangre', 2, 'all:dip,at=-.1,much=.6'],
      ['wordB', 'covered in writing', 'cubierto de escritura', 1, 'all:writing'], ['curlB', 'curls all over', 'volutas por todas partes', 9, 'all:curlsA'], ['animaB', 'curls of light', 'volutas de luz', 4, 'all:curlsA,n=5,curl=1.8'], ['stripeB', 'painted stripes', 'rayas pintadas', 1, 'all:stripes'], ['zigB', 'zigzag', 'zigzag', 0, 'all:zig'],
      ['tribalB', 'tribal, chest and arms', 'tribal, pecho y brazos', 0, 'chest:tribal arms:tribal back:tribal'], ['wavesB', 'tribal waves', 'ondas tribales', 1, 'chest:wave,size=.12 arms:wave back:wave,size=.15'], ['dragonB', 'waves of fire', 'ondas de fuego', 2, 'chest:wave,n=2,curl=.8,size=.13 arms:wave,n=2 back:wave,n=4,size=.16'], ['wingsB', 'wings on the back', 'alas en la espalda', 0, 'back:wings,size=.17'], ['angelB', 'big wings of an angel', 'alas grandes de ángel', 5, 'back:wings,size=.17,n=8,curl=.7'], ['spineB', 'backbone', 'columna', 0, 'back:spine,size=.17'], ['skullB', 'skull on the chest', 'calavera en el pecho', 0, 'chest:skull'], ['sunB', 'sun on the back', 'sol en la espalda', 5, 'back:sun,size=.14'], ['moonB', 'moon and stars', 'luna y estrellas', 6, 'back:moon,size=.14,n=3'], ['heartB', 'heart', 'corazón', 2, 'chest:heart,size=.05,on=l'], ['snakeBack', 'serpent on the back', 'serpiente en la espalda', 4, 'back:snake,size=.17 arms:vine'],
      ['vineArms', 'vines on the arms', 'enredaderas en los brazos', 4, 'arms:vine,size=.11 chest:flower'], ['clawB', 'claw marks', 'marcas de garra', 2, 'chest:claw,size=.1'], ['runeArms', 'signs down the arms', 'signos por los brazos', 1, 'arms:runes,way=y,n=6,size=.11 chest:runes,way=o,n=8,size=.09'], ['bandsB', 'bands on the arms', 'bandas en los brazos', 0, 'arms:line,n=3'], ['spiderB', 'spider on its web', 'araña en su tela', 0, 'back:web,size=.15 belly:bug'], ['handB', 'handprints', 'huellas de manos', 2, 'chest:hand arms:hand'], ['gearB', 'cogwheel', 'engranaje', 8, 'back:gear chest:circuit'], ['helixB', 'double helix', 'doble hélice', 8, 'back:helix,size=.16'], ['swordB', 'sword on the back', 'espada en la espalda', 0, 'back:blade,size=.18'], ['lotusB', 'lotus and dots', 'loto y puntos', 9, 'back:flower,how=line,size=.12 belly:dots'], ['geoB', 'geometry', 'geometría', 0, 'back:shape,n=6,in=3,size=.14 chest:shape'], ['featherArm', 'feathers', 'plumas', 1, 'arms:feather,size=.1 chest:feather,size=.09,on=both'], ['rayB', 'lightning', 'rayo', 5, 'chest:bolt arms:bolt'],
    ],
    tattooface: [
      ['darkFace', 'dark face with lights', 'cara oscura con luces', 7, 'all:muscleF,base=dark brow:shape,ink=accent,n=4,in=1 eyes:dots,ink=accent,n=3'], ['skullFace', 'skull', 'calavera', 0, 'all:skullF'], ['skullWhite', 'white skull on black', 'calavera blanca sobre negro', 3, 'all:skullF,base=dark'], ['bandit', 'band over the eyes', 'banda sobre los ojos', 0, 'all:band'], ['warBand', 'war paint', 'pintura de guerra', 2, 'all:band,h=.03 cheeks:line,n=2 chin:line,n=1'], ['halfFace', 'half a face', 'media cara', 0, 'all:half'], ['jawFace', 'painted jaw', 'mandíbula pintada', 2, 'all:dip,at=-.05'], ['maskUp', 'painted from above', 'pintada desde arriba', 1, 'all:dip,from=up,at=.03'], ['tigerFace', 'tiger', 'tigre', 9, 'all:tiger,size=.06'], ['leopardFace', 'leopard', 'leopardo', 9, 'all:spotsA,size=.04'], ['scaleFace', 'scales', 'escamas', 4, 'all:scalesA,size=.03'], ['crackFace', 'cracks', 'grietas', 10, 'all:cracksA,base=dark'], ['veinFace', 'veins', 'venas', 6, 'all:veinsA'], ['speckFace', 'freckles', 'pecas', 9, 'all:speckA,much=.2'], ['flameFace', 'flames', 'llamas', 2, 'all:flamesA'],
      ['tears1', 'a tear', 'una lágrima', 0, 'eyes:tears,on=l,n=1,size=.07,fat=.3'], ['tears2', 'tears of blood', 'lágrimas de sangre', 2, 'eyes:tears,n=3,size=.06,fat=.28'], ['clawFace', 'claw over an eye', 'garra sobre un ojo', 2, 'eyes:claw,on=l,size=.06,up=.04'], ['thirdEye', 'third eye', 'tercer ojo', 6, 'brow:eye,size=.045'], ['moonBrow', 'moon on the brow', 'luna en la frente', 6, 'brow:moon,n=0,size=.05'], ['dotsBrow', 'dots over the brows', 'puntos sobre las cejas', 2, 'brow:dots,arc=.3,n=7,size=.07 chin:dots,n=3'], ['oracle', 'oracle', 'oráculo', 5, 'brow:sun chin:line,n=2'], ['cheekLines', 'lines on the cheeks', 'líneas en las mejillas', 0, 'cheeks:line,n=3 eyes:line,n=2,size=.03'], ['tribalFace', 'tribal', 'tribal', 0, 'eyes:tribal,size=.045 cheeks:tribal brow:tribal'], ['webFace', 'cobweb', 'telaraña', 0, 'cheeks:web,size=.06 brow:web,on=l'], ['circuitFace', 'circuits', 'circuitos', 8, 'cheeks:circuit,size=.07 brow:circuit'], ['runeFace', 'signs on the brow', 'signos en la frente', 1, 'brow:runes,n=5,size=.055'], ['chinLines', 'lines on the chin', 'líneas en la barbilla', 1, 'chin:vee,n=3'], ['flowerCheek', 'flower on the cheek', 'flor en la mejilla', 11, 'cheeks:flower,size=.07'], ['snakeNape', 'serpent at the nape', 'serpiente en la nuca', 4, 'nape:snake cheeks:snake'], ['boltFace', 'lightning', 'rayo', 5, 'eyes:bolt,on=l,size=.05,up=.03'], ['crownFace', 'crown', 'corona', 5, 'brow:crown,size=.05'],
    ],
    joined: [
      ['wall-smooth', 'Smooth wall', 'Muro liso', 0, 'form:plain'], ['wall-brick', 'Brick wall', 'Muro de ladrillo', 1, 'form:brick'],
      ['wall-castle', 'Castle wall', 'Muralla de castillo', 2, 'form:brick top:merlon post:pillar'], ['wall-stone', 'Rough stone wall', 'Muro de piedra tosca', 2, 'form:rubble mark:ivy'],
      ['wall-logs', 'Log wall', 'Muro de troncos', 3, 'form:logs'], ['wall-stakes', 'Palisade', 'Empalizada', 3, 'form:stakes'],
      ['wall-plates', 'Riveted plates', 'Planchas remachadas', 5, 'form:plates mark:stripe'], ['wall-glass', 'Glass wall', 'Pared de cristal', 6, 'form:glass'],
      ['wall-hedge', 'Hedge', 'Seto', 4, 'form:hedge'], ['wall-crystal', 'Crystal wall', 'Muro de cristales', 9, 'form:crystal'], ['wall-flesh', 'Living wall', 'Muro vivo', 11, 'form:flesh'],
      ['fence-rails', 'Rail fence', 'Valla de travesaños', 3, 'form:rails'], ['fence-pickets', 'White picket fence', 'Valla blanca de tablillas', 0, 'form:pickets'],
      ['fence-iron', 'Iron railing', 'Verja de hierro', 7, 'form:iron post:ball'], ['fence-rope', 'Rope fence', 'Valla de cuerda', 3, 'form:rope'],
      ['fence-wire', 'Barbed wire', 'Alambre de espino', 8, 'form:wire'], ['fence-bones', 'Bone fence', 'Valla de huesos', 10, 'form:bones post:skull'],
      ['low-sacks', 'Sandbags', 'Sacos terreros', 10, 'form:sacks'], ['low-planks', 'Plank barricade', 'Barricada de tablones', 3, 'form:planks'],
      ['line-pipe', 'Pipe', 'Tubería', 5, 'form:pipe'], ['line-valve', 'Pipe with a valve', 'Tubería con llave', 5, 'form:pipe post:valve'],
      ['line-cable', 'Cables', 'Cables', 5, 'form:cable'], ['line-gutter', 'Stone channel', 'Canal de piedra', 2, 'form:gutter'],
    ],
    headpart: [
      ['catEars', 'cat ears', 'orejas de gato', 0, 'ears:catE'], ['foxEars', 'fox ears', 'orejas de zorro', 0, 'ears:catE,l=.19,r=.055,rag=.004'], ['wolfEars', 'wolf ears', 'orejas de lobo', 0, 'ears:wolfE'], ['rabbitEars', 'rabbit ears', 'orejas de conejo', 0, 'ears:rabbitE'], ['rabbitBent', 'rabbit ears, one bent', 'orejas de conejo dobladas', 0, 'ears:rabbitE,bend=-100'], ['lopEars', 'fallen rabbit ears', 'orejas de conejo caídas', 0, 'ears:lopE'], ['elfEars', 'elf ears', 'orejas de elfo', 0, 'ears:elfE'], ['longElf', 'long elf ears', 'orejas de elfo largas', 0, 'ears:elfE,l=.34,a=8'], ['goblinEars', 'goblin ears', 'orejas de duende', 0, 'ears:goblinE'], ['cowSet', 'cow ears and horns', 'orejas y cuernos de vaca', 0, 'ears:cowE horns:bullH,l=.14,el=45'], ['dogEars', 'dog ears', 'orejas de perro', 0, 'ears:dogE'], ['mouseEars', 'mouse ears', 'orejas de ratón', 0, 'ears:roundE,r=.1'], ['bearEars', 'bear ears', 'orejas de oso', 0, 'ears:roundE,r=.055'], ['finEars', 'fins', 'aletas', 0, 'ears:finE'], ['robotEars', 'machine ears', 'orejas de máquina', 0, 'ears:plugE'],
      ['demonHorns', 'demon horns', 'cuernos de demonio', 0, 'horns:goatH'], ['bullHorns', 'bull horns', 'cuernos de toro', 0, 'horns:bullH'], ['ramHorns', 'ram horns', 'cuernos de carnero', 0, 'horns:ramH'], ['deerSet', 'antlers and deer ears', 'astas y orejas de ciervo', 0, 'ears:cowE horns:antlerH'], ['antelope', 'twisted horns', 'cuernos retorcidos', 0, 'horns:twistH'], ['unicorn', 'unicorn', 'unicornio', 0, 'horns:oneH,rings=.6,l=.26'], ['rhinoBeetle', 'rhinoceros beetle', 'escarabajo rinoceronte', 0, 'horns:oneH,fork=.09,l=.24,rings=0'], ['fourHorns', 'four horns', 'cuatro cuernos', 0, 'horns:hornM,pairs=2'], ['hornCrown', 'crown of horns', 'corona de cuernos', 0, 'horns:crownH'], ['browPlate', 'horned plate on the brow', 'placa con cuernos en la frente', 0, 'horns:plateH'], ['littleHorns', 'little horns', 'cuernitos', 0, 'horns:nubH'], ['brokenHorn', 'a broken horn', 'un cuerno roto', 0, 'horns:brokenH'],
      ['antennae', 'antennae', 'antenas', 0, 'ant:antM'], ['antAntennae', 'ant antennae', 'antenas de hormiga', 0, 'ant:elbowA'], ['mothAntennae', 'moth antennae', 'antenas de polilla', 0, 'ant:featherA'], ['butterflyAnt', 'curled antennae', 'antenas enroscadas', 0, 'ant:curlA'], ['ballAntennae', 'antennae with a ball', 'antenas con bola', 0, 'ant:antM,tipK=ball'], ['snailEyes', 'eyes on stalks', 'ojos con tallo', 0, 'ant:stalkA,tipK=eye'], ['angler', 'deep fish lure', 'señuelo de pez abisal', 0, 'ant:lure'],
      ['antFace', 'ant: mandibles, eyes, antennae', 'hormiga: mandíbulas, ojos, antenas', 0, 'ant:elbowA face:mandib'], ['spiderFace', 'spider eyes', 'ojos de araña', 0, 'face:manyE,n=4'], ['spiderMouth', 'spider mouth', 'boca de araña', 0, 'face:pedip'], ['flyEyes', 'big insect eyes', 'ojos grandes de insecto', 0, 'face:bugeye'], ['boarTusks', 'tusks', 'colmillos', 0, 'face:tusk'], ['walrus', 'long tusks down', 'colmillos largos abajo', 0, 'face:tusk,up=-1,l=.2,r=.024'], ['beakF', 'beak', 'pico', 0, 'face:beak'], ['wolfSet', 'wolf ears and muzzle', 'orejas y hocico de lobo', 0, 'ears:wolfE face:muzzle'], ['pigSnout', 'pig snout and ears', 'hocico y orejas de cerdo', 0, 'ears:catE,bend=-60 face:muzzle,l=.04,nk=pig'], ['elephant', 'elephant', 'elefante', 0, 'ears:goblinE,r=.13,tip=.05,l=.2,a=0 face:trunk'], ['tentacleBeard', 'beard of tentacles', 'barba de tentáculos', 0, 'face:beardT'], ['boneMask', 'mask of bone', 'máscara de hueso', 0, 'face:boneM'], ['whiskers', 'cat ears and whiskers', 'orejas y bigotes de gato', 0, 'ears:catE face:whisk'],
      ['finCrest', 'fin crest', 'cresta de aleta', 0, 'crest:finC'], ['mohawkSpikes', 'crest of spikes', 'cresta de púas', 0, 'crest:finC,dip=.9,n=7,h=.16'], ['lizardFrill', 'lizard frill', 'gorguera de lagarto', 0, 'crest:frill'], ['featherCrest', 'feather crest', 'cresta de plumas', 0, 'crest:feathC'], ['crystalHead', 'crystals', 'cristales', 0, 'crest:crystC'], ['mushroomHead', 'mushrooms', 'setas', 0, 'crest:mushC'], ['mushroomCap', 'one great mushroom cap', 'un gran sombrero de seta', 0, 'crest:mushC,n=1,r=.24,h=.01'], ['flameHair', 'head of flames', 'cabeza de llamas', 0, 'crest:flameC'], ['tentacleHair', 'tentacles for hair', 'tentáculos por pelo', 0, 'crest:tendC'], ['triceratops', 'shield behind the head', 'escudo detrás de la cabeza', 0, 'crest:shellC'],
      ['halo', 'halo', 'aureola', 0, 'halo:ring'], ['spikyHalo', 'halo with spikes', 'aureola con pinchos', 0, 'halo:ring,n=10'], ['brokenHalo', 'broken halo', 'aureola rota', 0, 'halo:ring,gap=.25'], ['sunDisc', 'ring behind the head', 'aro detrás de la cabeza', 0, 'halo:disc'], ['openDisc', 'open ring', 'aro abierto', 0, 'halo:disc,gap=110,n=0'], ['shardHalo', 'floating shards', 'esquirlas flotantes', 0, 'halo:float'], ['flameHalo', 'floating flames', 'llamas flotantes', 0, 'halo:float,of=flame'], ['orbHalo', 'floating orbs', 'orbes flotantes', 0, 'halo:float,of=orb,n=6'], ['moonHalo', 'crescent moon', 'luna creciente', 0, 'halo:moonH,cut=.12'],
    ],

  },
  // sculptures: [id, English, Spanish, colours, base and the rest, maker, its ready-made one, changes, a second maker, its one, changes]
  // changes = sliders (turn, h, lean, x, z...) and only: the pieces of it that stay (a bust) or gone: the ones that are left out
  HEADONLY: ['neck', 'head', 'hair', 'beard', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'horns', 'marks'],
  WALLART: [
    ['firstOnes', 'the first ones of the colony', 'la primera gente de la colonia', 1, 'form:wide back:hills frame:wood', 'person', 'colonist', { h: 0.62, x: -0.05 }, null, null, null, [['person', 'thinker', { h: 0.58, x: 0.28 }], ['animal', 'wolf', { h: 0.3, turn: 30, x: -0.36 }]]],
    ['portrait', 'portrait of a leader', 'retrato de un líder', 8, 'form:oval back:plain frame:carved', 'person', 'leader', { h: 0.95, up: -0.12 }],
    ['wildBull', 'the beast under the sun', 'la bestia bajo el sol', 2, 'form:wide back:sun frame:thin', 'animal', 'bear', { h: 0.55, turn: 20 }],
    ['calmHills', 'hills on a clear day', 'colinas en un día claro', 1, 'form:wide back:hills frame:wood', 'tree', 0, { h: 0.7, x: 0.36 }],
    ['nightWatch', 'the night watch', 'la guardia de la noche', 3, 'form:tall back:night frame:wood', 'person', 'soldier', { h: 0.7 }],
    ['hangingWolf', 'tapestry with a wolf', 'tapiz con un lobo', 8, 'make:tapestry form:tall back:pattern frame:rod', 'animal', 'wolf', { h: 0.4, turn: 10, up: 0.18 }],
    ['holySword', 'tapestry of the sword', 'tapiz de la espada', 8, 'make:tapestry form:tall back:rays frame:rod', 'melee', 'royalSword', { lean: 90, h: 0.78 }],
    ['stoneBattle', 'relief of the last stand', 'relieve de la última defensa', 0, 'make:relief form:wide back:fields frame:thin paint:one', 'person', 'soldier', { h: 0.7, x: -0.27 }, null, null, null, [['person', 'warrior', { h: 0.7, x: 0.27 }]]],
    ['stoneQueen', 'relief of the queen', 'relieve de la reina', 0, 'make:relief form:arched back:rays paint:one', 'insect', 'queen', { turn: 40, h: 0.6 }],
    ['wantYou', 'poster with a rifle', 'cartel con un fusil', 12, 'make:poster form:tall back:rays frame:none', 'gun', 'assault', { h: 0.3, up: 0.25 }],
    ['fishMosaic', 'mosaic of the sea', 'mosaico del mar', 10, 'make:mosaic form:round back:sea frame:metal', 'animal', 'tortoise', { h: 0.34, turn: 15 }],
    ['saintGlass', 'window of the guardian', 'vidriera de quien guarda', 9, 'make:glass form:arched back:rays frame:metal', 'person', 'warrior', { h: 0.76 }],
    ['voidPlanet', 'the planet we left', 'el planeta que dejamos', 3, 'form:square back:stars frame:metal figure:none', null],
  ],
  STATUES: [
    ['founder', 'the founder of the colony', 'quien fundó la colonia', 0, 'base:plinth,h=.18 detail:plaque', 'person', 'colonist', { h: 0.62 }],
    ['settlers', 'a person, their beast, a tree and a flower', 'una persona, su animal, un árbol y una flor', 0, 'base:plinth,h=.14 detail:plaque', 'person', 'colonist', { h: 0.6, x: -0.02, z: 0.06 }, null, null, null, [['animal', 'wolf', { h: 0.32, turn: 40, x: 0.34, z: 0.1 }], ['tree', 0, { h: 0.7, x: -0.32, z: -0.12 }], ['plant', 2, { h: 0.2, x: -0.24, z: 0.14 }]]],
    ['settlersPaint', 'the same ones, painted', 'lo mismo, pintado', 2, 'base:plinth,h=.14 paint:painted', 'person', 'hunter', { h: 0.6, x: -0.02, z: 0.06 }, null, null, null, [['animal', 'bear', { h: 0.4, turn: 40, x: 0.38, z: 0.04 }], ['tree', 1, { h: 0.7, x: -0.32, z: -0.12 }], ['plant', 4, { h: 0.2, x: -0.24, z: 0.14 }]]],
    ['lastStand', 'the last stand', 'la última defensa', 6, 'base:rock,h=.14 detail:rubble', 'person', 'soldier', { h: 0.58, x: -0.18 }, null, null, null, [['person', 'warrior', { h: 0.58, x: 0.2, z: 0.05 }]]],
    ['bust', 'bust of a person', 'busto de una persona', 0, 'base:plinth,h=.2 detail:plaque', 'animal', 'human', { only: 'head', h: 0.42, turn: 65 }],
    ['wiseBust', 'bust of an old wizard', 'busto de un mago anciano', 1, 'base:drum detail:plaque', 'animal', 'wizard', { only: 'head', h: 0.46, turn: 60 }],
    ['hero', 'armoured hero', 'héroe con armadura', 0, 'base:plinth,h=.22 detail:plaque', 'animal', 'guard', { turn: 62, h: 0.7 }],
    ['elfHunter', 'elf with a spear', 'elfo con lanza', 7, 'base:rock', 'animal', 'elf', { turn: 60, h: 0.7 }],
    ['wolfHowl', 'wolf on a rock', 'lobo sobre una roca', 0, 'base:rock,h=.2', 'animal', 'wolf', { turn: 30 }],
    ['horse', 'horse on a pedestal', 'caballo en un pedestal', 6, 'base:plinth,h=.24 detail:plaque', 'animal', 'horse', { turn: 25 }],
    ['unicorn', 'marble unicorn', 'unicornio de mármol', 1, 'base:drum state:veins', 'animal', 'unicorn', { turn: 35 }],
    ['lionTiger', 'tiger that guards the door', 'tigre que guarda la puerta', 2, 'base:cube', 'animal', 'tiger', { turn: 45, h: 0.46 }],
    ['elephant', 'elephant of jade', 'elefante de jade', 7, 'base:disc', 'animal', 'elephant', { turn: 35, h: 0.5 }],
    ['catGod', 'golden cat', 'gato de oro', 5, 'base:steps', 'animal', 'cat', { turn: 50, h: 0.44 }],
    ['eagle', 'eagle on a column', 'águila sobre una columna', 6, 'base:column', 'animal', 'eagle', { turn: 45, h: 0.42 }],
    ['dragon', 'stone dragon', 'dragón de piedra', 2, 'base:rock state:moss', 'animal', 'dragon', { turn: 40, h: 0.66 }],
    ['demonIdol', 'idol of a demon', 'ídolo de un demonio', 8, 'base:steps detail:candles', 'animal', 'demon', { turn: 70, h: 0.66 }],
    ['harpy', 'harpy on a pole', 'arpía en un poste', 3, 'base:post', 'animal', 'harpy', { turn: 50, h: 0.5 }],
    ['kraken', 'beast of the deep', 'bestia de las profundidades', 6, 'base:dome', 'animal', 'kraken', { turn: 40, h: 0.5 }],
    ['skeleton', 'memory of death', 'recuerdo de la muerte', 0, 'base:cube state:cracks', 'animal', 'skeleton', { turn: 62, h: 0.62 }],
    ['oldTortoise', 'tortoise with moss', 'tortuga con musgo', 2, 'base:rock,h=.12 state:moss detail:flowers', 'animal', 'tortoise', { turn: 35, h: 0.36 }],
    ['person2', 'two friends', 'dos amistades', 0, 'base:plinth,h=.16 detail:flowers', 'animal', 'human', { turn: 55, h: 0.6, x: 0 }, 'animal', 'elf', { turn: 70, h: 0.52, x: 0.24, z: -0.02 }],
    ['masterDog', 'a person and their wolf', 'una persona y su lobo', 6, 'base:plinth,h=.16 detail:plaque', 'animal', 'human', { turn: 60, h: 0.62 }, 'animal', 'wolf', { turn: 50, h: 0.3, x: 0.27, z: 0.06 }],
    ['scarab', 'golden scarab', 'escarabajo de oro', 5, 'base:pyramid', 'insect', 'scarab', { turn: 45, h: 0.32 }],
    ['hiveQueen', 'the queen of the hive', 'la reina de la colmena', 8, 'base:rock', 'insect', 'queen', { turn: 40, h: 0.5 }],
    ['mantis', 'mantis of jade', 'mantis de jade', 7, 'base:cylinder', 'insect', 'mantis', { turn: 40, h: 0.56 }],
    ['oldMech', 'fallen machine', 'máquina caída', 9, 'base:cube state:worn', 'mech', 'lancer', { turn: 60, h: 0.64 }],
    ['scyther', 'dancer with blades', 'bailarina de cuchillas', 9, 'base:disc', 'mech', 'scyther', { turn: 50, h: 0.64 }],
    ['warQueen', 'mother of machines', 'madre de máquinas', 8, 'base:steps detail:halo', 'mech', 'warqueen', { turn: 60, h: 0.6 }],
    ['swordStone', 'sword in the stone', 'espada en la piedra', 0, 'base:rock,h=.2', 'melee', 'royalSword', { lean: -90, h: 0.62, up: -0.12 }],
    ['threatBlade', 'blade on a pedestal', 'hoja en un pedestal', 1, 'base:plinth detail:plaque paint:two', 'melee', 'katana', { lean: 90, h: 0.66 }],
    ['oldRifle', 'the rifle of the first ones', 'el fusil de los primeros', 6, 'base:cube,w=.24 detail:plaque', 'gun', 'musket', { h: 0.22 }],
    ['minigun', 'monument to the minigun', 'monumento a la minigun', 9, 'base:cylinder,w=.24 detail:rubble', 'gun', 'minigun', { h: 0.28 }],
    ['tank', 'the tank that won', 'el tanque que ganó', 2, 'base:steps detail:flowers', 'vehicle', 'heavytank', { turn: 30, h: 0.32 }],
    ['ship', 'ship on a wave', 'barco sobre una ola', 6, 'base:dome', 'vehicle', 'sail', { turn: 15, h: 0.56 }],
    ['wings', 'only the wings', 'solo las alas', 1, 'base:column,h=.28', 'bodypart', 'angel', { turn: 90, h: 0.4 }],
    ['alienHead', 'head of a visitor', 'cabeza de alguien de fuera', 7, 'base:disc', 'head', 'grey', { turn: 62, h: 0.52 }],
    ['cyclopsHead', 'head of the cyclops', 'cabeza de cíclope', 3, 'base:none detail:rubble state:cracks', 'head', 'cyclops', { turn: 62, h: 0.6 }],
    ['paintedGoblin', 'painted garden goblin', 'duende de jardín pintado', 2, 'base:disc paint:painted detail:flowers', 'animal', 'goblin', { turn: 65, h: 0.5 }],
    ['paintedSaint', 'painted angel of fire', 'ángel de fuego pintado', 1, 'base:drum paint:painted detail:halo', 'animal', 'demon', { turn: 75, h: 0.62 }],
  ],
  // people like the ones of the game: what they are, wear and hold, with ready-made ones of each maker (or its first dice)
  PEOPLE: {
    colonist: ['a colonist with a rifle', 'colono con fusil', { body: 'Male', hair: 'quiff', skin: 0, under: 0, hand: ['gun', 'assault'] }], hunter: ['a hunter', 'alguien que caza', { body: 'Female', hair: 'braidSide', skin: 2, under: 0, over: 5, hat: 0, hand: ['gun', 'bolt'] }], soldier: ['a soldier with a helmet', 'soldado con casco', { body: 'Male', hair: 'buzz', skin: 4, under: 0, over: 4, hat: 1, hand: ['gun', 'lmg'] }],
    warrior: ['somebody with a sword', 'alguien con espada', { body: 'Hulk', hair: 'mohawk', skin: 3, under: 3, hand: ['melee', 'royalSword'] }], leader: ['a leader', 'líder', { body: 'Fat', hair: 'short', skin: 5, under: 1, beard: 'full' }], thinker: ['somebody who thinks', 'alguien que piensa', { body: 'Thin', hair: 'bun', skin: 1, under: 2, look: 'side', hand: ['gadget', 'thing_book'] }],
  },
  person(name) {
    const gk = KIT.get('person'), o = SLIB.PEOPLE[name][2], sub = { colour: SLIB.colour(gk, o.skin) }, one = (place, id, n) => { const k = gk.places.find(p => p.id === place).kinds.find(q => q.id === id), l = SLIB.of(KIT.get(id)), x = typeof n === 'string' ? l.find(q => q.id === n) : l[n % (l.length || 1)], s = {}; for (const p of KIT.get(id).places) if (x?.res[p.id]) s[p.id] = MAKER.copy(x.res[p.id]); s.colour = x?.res.colour; sub[place] = { k: id, p: SLIB.mid(k), sub: s }; };
    for (const p of gk.places) sub[p.id] = { k: 'none', p: {} }; sub.look = { k: o.look || 'front', p: {} }; sub.body = { k: o.body, p: {} }; one('head', 'head', 'human'); one('hair', 'hair', o.hair); for (const [f, id] of [['beard', 'beard'], ['under', 'clothes'], ['over', 'clothes'], ['hat', 'hat']]) if (o[f] !== undefined) one(f, id, o[f]); if (o.hand) one('hand', ...o.hand); return sub;
  },
  readStatue(kit, [, , , pal, spec, gid, tid, o, gid2, tid2, o2, more]) {
    const res = SLIB.read(kit, ['', '', '', pal, spec]), put = (place, id, t, ch) => {
      const gk = KIT.get(id), k = kit.places.find(p => p.id === KIT.baseId(place)).kinds.find(q => q.id === id); if (id === 'person') { const p = SLIB.mid(k); for (const f in ch) if (f in p || f === 'how') p[f] = ch[f]; res[place] = { k: id, p, sub: SLIB.person(t) }; return; } const l = typeof t === 'number' ? SLIB.of(gk) : null, x = l ? l[t] : (SLIB.T[id] || []).find(q => q[0] === t); if (!x || !k) throw new Error(`statue: there is no ${id} ${t}`); const r = l ? MAKER.copy(x.res) : SLIB.read(gk, x), sub = { colour: r.colour }, only = ch.only === 'head' ? SLIB.HEADONLY : ch.only, p = SLIB.mid(k);
      for (const q of gk.places) { if (!r[q.id]) continue; sub[q.id] = r[q.id]; if ((only && !only.includes(q.id)) || ch.gone?.includes(q.id)) sub[q.id].gone = 'x'; } for (const f in ch) if (f in p) p[f] = ch[f]; res[place] = { k: id, p, sub };
    };
    if (gid) put('figure', gid, tid, o); if (gid2) put('second', gid2, tid2, o2); for (const [i, m] of (more || []).entries()) put('figure~' + (i + 2), ...m); return res;
  },
  // for these, one for every kind of the main piece, in its usual colours: a well-behaved throw of the dice that never changes
  EACH: { ammo: 'thing', nest: 'form', turret: 'gun', vehicle: 'hull', machine: 'body', melee: 'head', material: 'thing', plant: 'form', tree: 'crown', hat: 'form', clothes: 'form', building: 'form', rock: 'form', icon: 'sym', projectile: 'head', food: 'thing', gadget: 'thing', animalpart: 'part' },
  // drawings made while the Studio was built (the Special Guns mod), just as they came out
  MADE: [
    { id: 'sgBloodhoundSeeker', kit: 'gun', t: ["Special Guns: Bloodhound","Special Guns: Sabueso"], res: {"body":{"k":"block","p":{"len":0.201,"h":0.071,"up":0.417}},"barrel":{"k":"twin","p":{"len":0.22,"r":0.016}},"muzzle":{"k":"brake","p":{"len":0.045,"r":0.025}},"stock":{"k":"wood","p":{"len":0.163,"h":0.09,"drop":0.014}},"grip":{"k":"curved","p":{"h":0.092,"w":0.042}},"mag":{"k":"cell","p":{"h":0.076,"w":0.04}},"fore":{"k":"legs","p":{"h":0.084,"x":0.627}},"sight":{"k":"dot","p":{"len":0.055,"h":0.039}},"extra":{"k":"wrap","p":{"n":4,"x":0.243}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgBouncerShotgun', kit: 'gun', t: ["Special Guns: Bouncer","Special Guns: Portero de discoteca"], res: {"body":{"k":"block","p":{"len":0.234,"h":0.076,"up":0.305}},"barrel":{"k":"trumpet","p":{"len":0.189,"r":0.018,"bell":0.043}},"muzzle":{"k":"none","p":{}},"stock":{"k":"solid","p":{"len":0.152,"h":0.063}},"grip":{"k":"curved","p":{"h":0.093,"w":0.04}},"mag":{"k":"tubeMag","p":{"len":0.774,"r":0.012}},"fore":{"k":"none","p":{}},"sight":{"k":"scope","p":{"len":0.167,"r":0.017}},"extra":{"k":"wrap","p":{"n":4,"x":0.243}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgDoormanThumper', kit: 'gun', t: ["Special Guns: Doorman","Special Guns: Portero"], res: {"body":{"k":"tube","p":{"len":0.224,"h":0.068,"up":0.079}},"barrel":{"k":"heavy","p":{"len":0.174,"r":0.024,"step":0.47}},"muzzle":{"k":"none","p":{}},"stock":{"k":"wood","p":{"len":0.175,"h":0.08,"drop":0.028}},"grip":{"k":"curved","p":{"h":0.093,"w":0.04}},"mag":{"k":"straight","p":{"h":0.096,"w":0.042,"a":0}},"fore":{"k":"legs","p":{"h":0.102,"x":0.567}},"sight":{"k":"iron","p":{"h":0.019}},"extra":{"k":"wrap","p":{"n":4,"x":0.243}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgGossipLightningGun', kit: 'gun', t: ["Special Guns: Gossip","Special Guns: Chismosa"], res: {"body":{"k":"wedge","p":{"len":0.278,"h":0.091,"up":0.136}},"barrel":{"k":"coils","p":{"len":0.196,"r":0.016,"n":5,"ring":0.03}},"muzzle":{"k":"prongs","p":{"len":0.081,"open":0.045}},"stock":{"k":"none","p":{}},"grip":{"k":"curved","p":{"h":0.093,"w":0.042}},"mag":{"k":"none","p":{}},"fore":{"k":"none","p":{}},"sight":{"k":"none","p":{}},"extra":{"k":"wrap","p":{"n":4,"x":0.243}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgMosquitoPistol', kit: 'gun', t: ["Special Guns: Mosquito","Special Guns: Mosquito"], res: {"body":{"k":"slide","p":{"len":0.22,"h":0.064,"up":0.216}},"barrel":{"k":"plain","p":{"len":0.1,"r":0.012}},"muzzle":{"k":"none","p":{}},"stock":{"k":"none","p":{}},"grip":{"k":"curved","p":{"h":0.11,"w":0.04}},"mag":{"k":"none","p":{}},"fore":{"k":"none","p":{}},"sight":{"k":"none","p":{}},"extra":{"k":"wrap","p":{"n":4,"x":0.243}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgOldWinterFrostGun', kit: 'gun', t: ["Special Guns: Old Winter","Special Guns: Viejo Invierno"], res: {"body":{"k":"wedge","p":{"len":0.309,"h":0.099,"up":0.138}},"barrel":{"k":"shroud","p":{"len":0.212,"r":0.025,"n":4}},"muzzle":{"k":"none","p":{}},"stock":{"k":"wood","p":{"len":0.174,"h":0.089,"drop":0.041}},"grip":{"k":"curved","p":{"h":0.098,"w":0.039}},"mag":{"k":"top","p":{"h":0.064,"w":0.039}},"fore":{"k":"guard","p":{"len":0.576,"h":0.043}},"sight":{"k":"none","p":{}},"extra":{"k":"tank","p":{"len":0.131,"r":0.032}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgWaspNestHiveGun', kit: 'gun', t: ["Special Guns: Wasp Nest","Special Guns: Nido de avispas"], res: {"body":{"k":"tube","p":{"len":0.278,"h":0.067,"up":0.137}},"barrel":{"k":"heavy","p":{"len":0.174,"r":0.027,"step":0.395}},"muzzle":{"k":"bayonet","p":{"len":0.127,"w":0.013}},"stock":{"k":"none","p":{}},"grip":{"k":"curved","p":{"h":0.103,"w":0.043}},"mag":{"k":"drum","p":{"r":0.053}},"fore":{"k":"post","p":{"h":0.072,"x":0.348}},"sight":{"k":"dot","p":{"len":0.047,"h":0.034}},"extra":{"k":"none","p":{}},"colour":{"name":["black and steel","negro y acero"],"c":{"metal":"#6d6f73","dark":"#36383b","light":"#a8abaf","grip":"#2e3033","accent":"#c84a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
    { id: 'sgThreshold', kit: 'melee', t: ["Special Guns: Threshold","Special Guns: Umbral"], res: {"head":{"k":"saber","p":{"len":0.493,"w":0.055,"curve":0.204,"tip":0.246}},"grip":{"k":"pole","p":{"len":0.551,"r":0.015}},"guard":{"k":"curvedG","p":{"w":0.059,"c":-0.009}},"pommel":{"k":"ringP","p":{"r":0.023}},"extra":{"k":"ribbon","p":{"len":0.09}},"colour":{"name":["white metal, dark handle (the game's)","metal blanco, mango oscuro (el del juego)"],"c":{"blade":"#ffffff","dark":"#5a5a5c","metal":"#77787a","accent":"#c94a3a"},"pat":"none","patAmount":0.5,"patScale":0.05,"patColor":""}} },
  ],

  // ------------------------------------------------------------------------------------------------ from text to a result
  usual(pl) { const k = pl.kinds.find(x => x.id === 'none') || pl.kinds.find(x => !x.odd) || pl.kinds[0]; return { k: k.id, p: SLIB.mid(k) }; },
  mid(k) { const p = {}; for (const f in k.s || {}) p[f] = k.s[f].v[0][0]; for (const f in k.p || {}) { const [lo, hi, , , , , use] = k.p[f], v = use ?? (lo + hi) / 2; p[f] = Number.isInteger(lo) && Number.isInteger(hi) ? Math.round(v) : Math.round(v * 1000) / 1000; } return p; },
  colour(kit, i, pat) { const p = kit.palettes[i] || kit.palettes[0], q = pat === 'none' ? null : p.pat; return { name: p.t, c: Object.assign({}, p.c), pat: q ? q[0] : 'none', patAmount: q?.[1] ?? 0.5, patScale: q?.[2] ?? 0.05, patColor: q?.[3] || '' }; },
  read(kit, [, , , pal, spec, pat]) {
    const res = {}; for (const pl of kit.places) res[pl.id] = SLIB.usual(pl);
    for (const w of spec.split(' ').filter(Boolean)) {
      const [head, ...sl] = w.split(','), [place, kind] = head.split(':'), k = kit.places.find(p => p.id === place)?.kinds.find(x => x.id === kind); if (!k) throw new Error(`${kit.id}: there is no ${head}`);
      const p = SLIB.mid(k); for (const s of sl) { const [f, v] = s.split('='); if (k.s?.[f]) { if (!k.s[f].v.some(o => o[0] === v)) throw new Error(`${kit.id}: ${head} has no ${f} ${v}`); p[f] = v; continue; } if (!(f in (k.p || {}))) throw new Error(`${kit.id}: ${head} has no ${f}`); p[f] = +v; } res[place] = { k: kind, p };
    }
    res.colour = SLIB.colour(kit, pal, pat); return res;
  },
  each(kit, place, k) {
    const r = MAKER.recipes.find(x => x.id === 'spr_' + kit.id), st = Object.assign(MAKER.blank(r), { seed: MAKER.hash(kit.id + k.id) % 1e6, strange: 0.05 });
    MAKER.roll(r, st); st.res[place] = { k: k.id, p: SLIB.mid(k) }; st.lock[place] = true; MAKER.roll(r, st); return st.res;
  },
  cap: (s) => s.charAt(0).toUpperCase() + s.slice(1),
  lists: new Map(),
  /** The ready-made ones of a skeleton: [{ id, t, kit, res }]. */
  of(kit) {
    if (SLIB.lists.has(kit.id)) return SLIB.lists.get(kit.id);
    const out = (SLIB.T[kit.id] || []).map(x => ({ id: x[0], t: [SLIB.cap(x[1]), SLIB.cap(x[2])], kit: kit.id, res: SLIB.read(kit, x) })), main = SLIB.EACH[kit.id];
    if (kit.scene) for (const x of SLIB[kit.id === 'wallart' ? 'WALLART' : 'STATUES']) out.push({ id: x[0], t: [SLIB.cap(x[1]), SLIB.cap(x[2])], kit: kit.id, res: SLIB.readStatue(kit, x) });
    if (main) for (const k of kit.places.find(p => p.id === main).kinds) if (k.id !== 'none' && !k.old) out.push({ id: main + '_' + k.id, t: k.t.map(SLIB.cap), kit: kit.id, res: SLIB.each(kit, main, k) });
    for (const m of SLIB.MADE) if (m.kit === kit.id) out.push({ id: m.id, t: m.t, kit: kit.id, res: m.res, special: true });
    SLIB.lists.set(kit.id, out); return out;
  },
  state(x) { const r = MAKER.recipes.find(q => q.id === 'spr_' + x.kit), st = Object.assign(MAKER.blank(r), { theme: '', strange: 0.15 }); st.opt = Object.assign(st.opt, x.opt); st.res = MAKER.copy(x.res); return st; },

  // ------------------------------------------------------------------------------------------------ one picture of a result, quickly
  // which document and which side a small picture shows
  spot(kit, res) { const l = KIT.docsOf(kit).flatMap((d, i) => d.views.map(view => ({ i, id: d.id, view }))), q = l[SPR.shown(kit)[0][0]] || l[0], v = res && kit.onSkin && SLIB.skinView(res); return v ? { ...q, view: v } : q; },
  /** A tattoo is shown from where its biggest drawing is seen. */
  skinView(res) { const n = { front: 0, side: 0, back: 0 }, V = { back: 'back', nape: 'back', arms: 'side', cheeks: 'side' }; for (const k of ['all', 'chest', 'belly', 'brow', 'eyes', 'chin', 'arms', 'cheeks', 'back', 'nape']) if (res[k] && res[k].k !== 'none') { const v = V[k] || 'front'; n[v] = Math.max(n[v], k === 'all' ? 9 : res[k].p?.size || 0.05); } return n.back > n.front * 1.15 && n.back >= n.side ? 'back' : n.side > n.front * 1.15 ? 'side' : ''; },
  one(kit, res, opt = {}, at) {
    if (res._docs) { const p = SPR.pics(kit, res, opt); return p[SPR.shown(kit)[0][0]] || p[0]; }
    const q = at || SLIB.spot(kit, res), ds = KIT.docsOf(kit), set = SPR.set(kit, opt), doc = KIT.build(kit, ds.length > 1 ? kit.variant(res, q.i) : res, Object.assign({ views: ds[q.i].views }, set));
    return { doc: Object.assign(doc, { look: opt.look || kit.look || 'game' }), view: q.view, under: kit.under ? kit.under(q.id, q.view, res) : null };
  },
  tile(px, draw) { const c = SPR.canvas(px * (window.devicePixelRatio > 1.4 ? 2 : 1), px); SPR.later(c, () => draw(c)); return c; },

  // ------------------------------------------------------------------------------------------------ the kinds of one piece, on your own drawing
  tiles(kit, pl, c, set) {
    const g = el('div', 'slkinds'), opt = c.opt || {}, now = c.res[pl.id];
    for (const k of pl.kinds) {
      if ((k.when && !k.when(c.res)) || (k.old && now?.k !== k.id)) continue;
      const res = Object.assign({}, c.res, { _docs: undefined, [pl.id]: now?.k === k.id && !now.own ? now : { k: k.id, p: SLIB.mid(k), ...(now?.m ? { m: now.m } : {}), ...(now?.on ? { on: now.on } : {}), ...(k.guest ? { sub: kit.scene ? SLIB.guestFor(k.guest, now, pl, k) : now?.sub } : {}) } }), d = el('div', 'slkind' + (now?.k === k.id && !now.own ? ' sel' : ''));
      d.dataset.key = `spr#${pl.id}#is#${k.id}`; d.title = SLIB.tx(k.t); d.style.background = SPR.ground;
      const cv = DRAW.keep(`${kit.id}#${pl.id}#${k.id}`, SPR.canvas(62 * (window.devicePixelRatio > 1.4 ? 2 : 1), 62)), at = SLIB.sideFor(kit, pl); DRAW.put(cv, { kit, res, opt, i: at.i, view: at.view, under: kit.under ? kit.under(at.id, at.view, res) : null }, { ss: 1 }); d.append(cv, el('span', '', SLIB.tx(k.t)));
      d.onclick = () => set(MAKER.copy(res[pl.id])); g.appendChild(d);
    }
    return g;
  },
  /** What a figure of a sculpture starts from: its own pieces if it is that kind already, or a ready-made one of that maker. */
  guestFor(id, now, pl, k) { if (now?.k === k.id && now.sub) return now.sub; if (id === 'person') return SLIB.person('colonist'); const l = SLIB.of(KIT.get(id)), x = l[MAKER.hash(id) % Math.min(6, l.length || 1)]; if (!x) return undefined; const s = {}; if (x.sub) return MAKER.copy(x.sub); for (const p of KIT.get(id).places) if (x.res[p.id]) s[p.id] = x.res[p.id]; s.colour = x.res.colour; return s; },
  // what hangs behind is looked at from behind
  BACK: { insect: ['wings'], mech: ['back'], hair: ['back', 'tail', 'tail2'], bodypart: ['wings', 'tailP', 'spine', 'low'], tattoo: ['back'], tattooface: ['nape'] }, FRONT: { animal: ['nose', 'marks'] },
  sideFor(kit, pl0) { const q = SLIB.spot(kit), pl = pl0.of ? { id: pl0.of } : pl0; return (SLIB.BACK[kit.id] || []).includes(pl.id) ? { ...q, view: 'back' } : (SLIB.FRONT[kit.id] || []).includes(pl.id) ? { ...q, view: 'front' } : kit.onSkin && ['arms', 'cheeks'].includes(pl.id) ? { ...q, view: 'side' } : q; },

  // ------------------------------------------------------------------------------------------------ a piece alone
  bases: new Map(),
  /** A result where this kind of piece can be there (some only fit certain bodies). */
  baseFor(kit, pl, k) {
    const fits = (r) => (!pl.when || k.id === 'none' || pl.when(r)) && (!k.when || k.when(r)); for (const x of SLIB.of(kit)) { const r = MAKER.copy(x.res); if (r.coat) r.coat = { k: 'smooth', p: {} }; r[pl.id] = { k: k.id, p: SLIB.mid(k) }; if (fits(r)) return r; } return null;
  },
  /** The shapes of a piece without the rest: { doc, view } ready to draw, or null when there is nothing to see. */
  partOf(kit, pl, k) {
    const id = `${kit.id}#${pl.id}#${k.id}`; if (SLIB.bases.has(id)) return SLIB.bases.get(id);
    const res = SLIB.baseFor(kit, pl, k), at = SLIB.sideFor(kit, pl); let out = null;
    if (res) {
      const { doc } = SLIB.one(kit, res, {}, at), parts = doc.parts.filter(p => p.place === pl.id && !p.ghost);
      // what is only paint on the skin (stripes on a face) is nothing by itself
      if (parts.some(p => !p.cut && !p.paint)) { const views = doc.views || ['side'], seen = (v) => parts.some(p => !p.cut && (!p.views || p.views.includes(v))), view = seen(at.view) ? at.view : views.find(seen) || at.view; out = { kit: kit.id, id, zoom: doc.zoom || 1, tilt: doc.tilt || 0, parts, view, look: doc.look, name: k.t }; }
    }
    SLIB.bases.set(id, out); return out;
  },
  /** Draws loose shapes so that they fill the picture. */
  drawParts(cv, q) {
    const doc = { v: 1, kind: 'part', size: 128, look: q.look || 'game', line: 1, shade: 1, tint: false, tilt: q.tilt || 0, sideTilt: 0, views: [q.view], parts: SHED.copy(q.parts) }; let box = null; SLIB.level(doc, 1);
    // drawn alone: eyes and mouths have no head to sit on,
    const shown = doc.parts.some(p => !p.cut && (!p.views || p.views.includes(q.view)));
    for (const p of doc.parts) { if (p.shape === 'stamp') { p.over = true; if (!shown && p.views && !p.views.includes(q.view)) p.views = undefined; } }
    const prev = SHED.e; try { SHED.e = { docs: [doc], i: 0, sel: null, group: false }; for (const p of doc.parts) { if (p.cut || (p.views && !p.views.includes(q.view))) continue; const b = SHED.box(p, q.view); if (b && p.mirror && q.view !== 'side') { const m = Math.max(Math.abs(b[0]), Math.abs(b[2])); b[0] = -m; b[2] = m; } if (b && b.every(isFinite)) box = box ? [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])] : b; } } finally { SHED.e = prev; }
    if (!box) return false; const z = 0.8 / Math.max(box[2] - box[0], box[3] - box[1], 1e-4); doc.zoom = z; const x = -(box[0] + box[2]) / 2 * z, y = -(box[1] + box[3]) / 2 * z; doc.ox = q.view === 'side' ? x : 0; doc.oy = doc.fy = doc.by = y;
    // the front and the back have no "left / right" of their own: the shapes are moved instead
    if (q.view !== 'side' && Math.abs(x) > 0.02) { const mv = (q.view === 'front' ? -x : x) / z; for (const p of doc.parts) if (!p.mirror) p.at = [p.at[0], p.at[1], (p.at[2] || 0) + mv]; }
    SPR.show(cv, { doc, view: q.view }, { ss: 1 }); return true;
  },
  level(doc, z) { doc.zoom = z; doc.ox = doc.oy = doc.fy = doc.by = 0; return doc; },

  /** Puts a part into the drawing of the shape editor, with new names, at the size it has in its own picture. */
  put(q) {
    const e = SHED.e, d = SHED.doc, tag = 'L' + Date.now().toString(36).slice(-5), parts = SHED.copy(q.parts), sel = SHED.part, same = e.kit?.id === q.kit, ids = new Set(parts.map(p => p.id)), views = d.views || ['side'];
    const f = same ? 1 : (q.zoom || 1) / (d.zoom || 1);
    // the same skeleton: it goes where that piece goes, and takes the colours of this drawing. Another one: on the chosen shape, or in the middle
    const solid = parts.filter(p => !p.cut), c = [0, 1, 2].map(i => solid.reduce((a, p) => a + (p.at[i] || 0), 0) / (solid.length || 1)), to = same ? c : sel ? [sel.at[0], sel.at[1], (sel.at[2] || 0) + (sel.size[2] || 0) * 0.5 + 0.02] : [-(d.ox || 0) / (d.zoom || 1), -(d.oy || 0) / (d.zoom || 1), 0.05];
    // on the surface, in front of what is there (not buried in the middle of the body)
    const deep = (p) => p.shape === 'tube' ? Math.max(...p.pts.map(a => Math.abs(a[2] || 0))) + Math.max(...p.size) : p.shape === 'stamp' || p.shape === 'pic' ? 0 : p.size[2] ?? 0.02, half = Math.max(0, ...solid.map(p => Math.abs((p.at[2] || 0) - c[2]) + deep(p))) * f;
    if (!same) to[2] = Math.max(...(sel ? [sel] : d.parts.filter(p => !p.cut && !p.ghost && p.shape !== 'stamp')).map(p => Math.abs(p.at[2] || 0) + deep(p)), 0) + half * 0.6;
    const mine = {}; if (same) for (const p of d.parts) if (p.ck && !p.dim && !mine[p.ck]) mine[p.ck] = p.color;
    for (const p of parts) {
      const s = SHED.copy(p); SHED.scale(p, s, f, c); p.at = [0, 1, 2].map(i => p.at[i] + to[i] - c[i]);
      p.id = tag + p.id; if (p.body && p.body !== '*') p.body = ids.has(p.body) || parts.some(o => o.body === s.body && o !== p) ? tag + p.body : p.id; if (p.cut && p.body === '*') p.body = tag + (solid[0]?.body || '');
      const k = SH.ink(s); delete p.inkP; delete p.fuse; if (k.w !== 1 || k.c || k.in !== 1) p.ink = k; p.place = tag; p.name = SLIB.tx(q.name) + (parts.length > 1 ? ' ' + (parts.indexOf(p) + 1) : ''); if (p.views) { const v = p.views.filter(x => views.includes(x)); p.views = v.length && v.length < views.length ? v : undefined; }
      if (mine[p.ck]) p.color = p.dim ? SH.hex(SH.rgb(mine[p.ck]).map(x => x * p.dim)) : mine[p.ck];
    }
    // a hole belongs to the body it was made for
    for (const p of parts) if (p.cut && !parts.some(o => !o.cut && o.body === p.body)) p.body = parts.find(o => !o.cut)?.body || p.body;
    SHED.mark(); d.parts.push(...parts); e.sel = (parts.find(p => !p.cut) || parts[0]).id; e.point = -1; e.group = parts.length > 1; SHED.names(d); SHED.draw(); return parts;
  },

  // ------------------------------------------------------------------------------------------------ yours, for all your mods
  mine: { templates: [], parts: [] }, file: null,
  async load() { try { SLIB.file = (await api.libraryDir()) + '\\sprites.json'; if (await api.exists(SLIB.file)) { const o = JSON.parse(await api.read(SLIB.file)); SLIB.mine = { templates: (o.templates || []).filter(x => KIT.get(x.kit)), parts: o.parts || [] }; } else SLIB.mine = { templates: [], parts: [] }; } catch (e) { console.error(e); } return SLIB.mine; },
  async save() { await api.write(SLIB.file, JSON.stringify({ format: 'studio-sprites', v: 1, ...SLIB.mine })); },
  // your own PNGs travel with it
  async pack(srcs) { const o = {}; for (const s of new Set(srcs)) if (s && !s.startsWith('mix:')) try { o[s] = await api.readBase64(S.project + '\\' + s.replace(/\//g, '\\')); } catch (e) { } return Object.keys(o).length ? o : undefined; },
  async unpack(pics) { for (const s in pics || {}) { const f = S.project + '\\' + s.replace(/\//g, '\\'); if (!(await api.exists(f))) await api.writeBase64(f, pics[s]); await SPR.loadPic(s); } },
  async askName(title, was) { const i = el('input'); i.type = 'text'; i.value = was || ''; i.style.width = '300px'; i.dataset.key = 'sl#name'; const r = await Builder.modal(title, i, [[t('bld.create'), () => i.value.trim() || was, 'primary'], [t('bld.cancel'), null]]); return r || null; },
  async keepTemplate(kit, st) {
    const name = await SLIB.askName(PX.tx('Name of the template', 'Nombre de la plantilla'), MAKER.cur ? MAKER.cur.title(st.res) : SLIB.tx(kit.t)); if (!name) return null; await SLIB.load();
    const res = MAKER.copy(st.res), srcs = [...Object.values(res).map(x => x?.own), ...(res._docs || []).flatMap(d => d.parts.map(p => p.src))], x = { id: 'm' + Date.now().toString(36), kit: kit.id, name, res, opt: MAKER.copy(st.opt), pics: await SLIB.pack(srcs) };
    SLIB.mine.templates.push(x); await SLIB.save(); MAKER.note(PX.tx(`Kept as "${name}": it is in the 📚 library, in all your mods.`, `Guardado como «${name}»: está en la 📚 biblioteca, en todos tus mods.`)); return x;
  },
  async keepPart() {
    const p = SHED.part; if (!p) return null; let ps = SHED.mates(); const all = p.place ? SHED.doc.parts.filter(o => o.place === p.place) : [p];
    if (ps.length < all.length) { const r = await Builder.modal(PX.tx('What do you want to keep?', '¿Qué quieres guardar?'), el('div'), [[PX.tx(`The whole piece (${all.length} shapes)`, `La pieza entera (${all.length} formas)`), 'all', 'primary'], [PX.tx('Only this shape', 'Solo esta forma'), 'one'], [t('bld.cancel'), null]]); if (!r) return null; if (r === 'all') ps = all; }
    const name = await SLIB.askName(PX.tx('Name of the part', 'Nombre de la parte'), p.name); if (!name) return null; await SLIB.load();
    const d = SHED.doc, x = { id: 'p' + Date.now().toString(36), kit: SHED.e.kit?.id, name, zoom: d.zoom || 1, tilt: d.tilt || 0, view: (d.views || ['side']).find(v => ps.some(q => !q.views || q.views.includes(v))) || 'side', look: d.look, parts: SHED.copy(ps), pics: await SLIB.pack(ps.map(q => q.src)) };
    SLIB.mine.parts.push(x); await SLIB.save(); return x;
  },
  async forget(list, x) { SLIB.mine[list] = SLIB.mine[list].filter(q => q.id !== x.id); await SLIB.save(); },

  // ------------------------------------------------------------------------------------------------ the window
  async open(o = {}) {
    if (!S.project) { $('stLibrary').textContent = t('ov.noProject'); return null; }
    document.getElementById('slWin')?.remove(); Builder.closeMenus(); await SLIB.load();
    const back = el('div', 'mkback'); back.id = 'slWin'; back.tabIndex = -1; back.append(el('div', 'mkwin slwin')); back.onmousedown = (e) => { if (e.target === back) back.remove(); }; back.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape') back.remove(); };
    SLIB.w = { ...o, kit: o.kit || SLIB.last || 'gun', find: '' }; document.body.appendChild(back); back.focus(); SLIB.draw(); return back;
  },
  close() { document.getElementById('slWin')?.remove(); },
  words: (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  draw() {
    const w = SLIB.w, win = document.querySelector('#slWin .slwin'); if (!win) return; const at = win.querySelector('.slkits')?.scrollTop || 0; win.innerHTML = '';
    const h = el('div', 'mkhead'), x = el('button', 'mini', '✕'); x.dataset.key = 'sl#close'; x.onclick = () => SLIB.close();
    const f = el('input'); f.type = 'text'; f.placeholder = PX.tx('search in all…', 'buscar en todo…'); f.value = w.find; f.dataset.key = 'sl#find'; f.style.width = '190px'; f.oninput = () => { w.find = f.value; SLIB.grid(); };
    h.append(el('b', '', '📚 ' + (w.take ? PX.tx('Which part do you want to put in?', '¿Qué parte quieres poner?') : PX.tx('Ready-made drawings: click one and change what you want', 'Dibujos ya hechos: haz clic en uno y cambia lo que quieras'))), el('span', 'spacer'), f, x);
    const main = el('div', 'slmain'), kits = el('div', 'slkits'), host = el('div', 'slgrid'); main.append(kits, host); win.append(h, main);
    const row = (id, icon, name, n) => { const b = el('div', 'slkit' + (w.kit === id && !w.find ? ' sel' : '')); b.dataset.key = 'sl#kit#' + id; b.append(el('span', '', icon), el('span', 'slname', name), el('span', 'small dim', String(n))); b.onclick = () => { w.kit = id; w.find = ''; if (id !== '@mine') SLIB.last = id; SLIB.draw(); }; kits.appendChild(b); };
    row('@mine', '⭐', PX.tx('My own', 'Los míos'), SLIB.mine[w.take ? 'parts' : 'templates'].length);
    for (const k of KIT.kinds) row(k.id, k.icon, SLIB.tx(k.t), w.take ? k.places.reduce((a, p) => a + p.kinds.filter(q => q.b).length, 0) : SLIB.of(k).length);
    win.appendChild(el('div', 'small dim', w.take ? PX.tx('It goes into your drawing as loose shapes: move it, turn it, make it bigger, change each shape.', 'Entra en tu dibujo como formas sueltas: muévela, gírala, hazla más grande, cambia cada forma.') : PX.tx('It opens in the sprite maker: every piece, slider, colour and shape can be changed. To keep one of yours here: 📚 in the maker.', 'Se abre en el creador de sprites: se puede cambiar cada pieza, control, color y forma. Para guardar aquí uno tuyo: 📚 en el creador.')));
    kits.scrollTop = at; SLIB.grid();
  },
  grid() {
    const w = SLIB.w, host = document.querySelector('#slWin .slgrid'); if (!host) return; host.innerHTML = ''; host.scrollTop = 0; const q = SLIB.words(w.find).trim().split(/\s+/).filter(Boolean), hit = (...s) => { const l = SLIB.words(s.join(' ')); return q.every(x => l.includes(x)); };
    const kits = q.length ? KIT.kinds : KIT.kinds.filter(k => k.id === w.kit); let n = 0;
    const sec = (title) => { host.appendChild(el('div', 'slsec', title)); const g = el('div', 'slcards'); host.appendChild(g); return g; };
    const card = (g, key, name, px, draw, pick, forget) => { const c = el('div', 'slcard'); c.dataset.key = key; const p = el('div', 'slpic'); p.style.background = SPR.ground; p.appendChild(SLIB.tile(px, draw)); c.append(p, el('span', 'slname', name)); c.title = name; c.onclick = pick; if (forget) { const b = el('button', 'mini slout', '🗑'); b.dataset.key = key + '#del'; b.title = PX.tx('take it out of my own', 'quitarlo de los míos'); b.onclick = (e) => { e.stopPropagation(); forget(); }; c.appendChild(b); } g.appendChild(c); n++; };
    const list = w.take ? 'parts' : 'templates', own = SLIB.mine[list].filter(x => q.length ? hit(x.name) : w.kit === '@mine');
    if (own.length) { const g = sec('⭐ ' + PX.tx('My own', 'Los míos')); for (const x of own) card(g, 'sl#mine#' + x.id, x.name, w.take ? 72 : 104, async (cv) => { await SLIB.unpack(x.pics); if (w.take) SLIB.drawParts(cv, x); else SPR.show(cv, SLIB.one(KIT.get(x.kit), x.res, x.opt), { ss: 1 }); }, () => SLIB.pick(x, true), async () => { await SLIB.forget(list, x); SLIB.draw(); }); }
    else if (w.kit === '@mine' && !q.length) host.appendChild(el('div', 'small dim slsec', w.take ? PX.tx('Nothing yet. In the shape editor choose a shape and press ⭐ to keep it (or its whole piece) here.', 'Todavía nada. En el editor de formas elige una forma y pulsa ⭐ para guardarla aquí (a ella o a su pieza entera).') : PX.tx('Nothing yet. In the sprite maker press "📚 Keep as my template".', 'Todavía nada. En el creador de sprites pulsa «📚 Guardar como plantilla mía».')));
    for (const kit of kits) {
      const K = SLIB.tx(kit.t);
      if (!w.take) { const l = SLIB.of(kit).filter(x => !q.length || hit(...x.t, ...kit.t)); if (!l.length) continue; const g = sec(kit.icon + ' ' + K); for (const x of l) card(g, `sl#t#${kit.id}#${x.id}`, SLIB.tx(x.t), 104, (cv) => DRAW.put(cv, { kit, res: x.res, opt: {}, ...SLIB.spot(kit, x.res), under: kit.under ? kit.under(SLIB.spot(kit).id, SLIB.spot(kit, x.res).view, x.res) : null }, { ss: kit.onSkin ? 3 : 1 }), () => SLIB.pick(x)); continue; }
      for (const pl of kit.places) { const l = pl.kinds.filter(k => k.b && !k.old && (!q.length || hit(...k.t, ...pl.t, ...kit.t))); if (!l.length) continue; const g = sec((q.length ? kit.icon + ' ' + K + ' · ' : '') + SLIB.tx(pl.t)); for (const k of l) { const p = SLIB.partOf(kit, pl, k); if (p) card(g, `sl#p#${p.id}`, SLIB.tx(k.t), 72, (cv) => SLIB.drawParts(cv, p), () => SLIB.pick(p)); } }
    }
    if (!n && q.length) host.appendChild(el('div', 'small dim slsec', PX.tx('Nothing with that name.', 'Nada con ese nombre.')));
  },
  async pick(x, mine) {
    const w = SLIB.w; if (mine) await SLIB.unpack(x.pics); SLIB.close(); if (w.take) return w.take(mine ? { ...x, name: [x.name, x.name] } : x);
    document.getElementById('sprChoose')?.remove(); return MAKER.open('spr_' + x.kit, { state: SLIB.state(x), target: w.target });
  },
};
