// Guides library, part 2: "How to make…" (things, health, people). Format: see app/renderer/guides.js.
'use strict';
window.GUIDES = window.GUIDES || [];
window.GUIDES.push(
  { id: 'make-melee', cat: 'make', icon: '⚔', tags: 'sword axe spear club melee weapon espada hacha lanza maza arma cuerpo',
    t: ['A melee weapon (sword, axe, spear…)', 'Un arma cuerpo a cuerpo (espada, hacha, lanza…)'],
    intro: ['A weapon used in close combat. Its attacks are "tools" (the blade, the point, the handle).', 'Un arma para el combate cercano. Sus ataques son "herramientas" (la hoja, la punta, el mango).'],
    steps: [
      ['[＋ Add] → **Weapons** → **Melee weapon**. Name it.', '[＋ Añadir] → **Armas** → **Arma cuerpo a cuerpo**. Ponle nombre.', 'add:melee'],
      ['In **Melee attacks**, each line is one attack: what hits (capacities: Cut, Stab, Blunt…), damage (power) and time between hits (cooldown).', 'En **Ataques cuerpo a cuerpo**, cada línea es un ataque: qué golpea (capacidades: Cut, Stab, Blunt…), daño (potencia) y tiempo entre golpes (cooldown).', 'ws:overview #ovSide'],
      ['Is it made of a material (steel, wood…)? Then **stuffCategories** says which ones and **costStuffCount** how much. Otherwise use **costList**.', '¿Se hace de un material (acero, madera…)? Entonces **stuffCategories** dice cuáles y **costStuffCount** cuánto. Si no, usa **costList**.'],
      ['**Built from the menu / made at**: where it is crafted (a smithy…) and which research unlocks it.', '**Se fabrica en**: dónde se fabrica (una herrería…) y qué investigación lo desbloquea.'],
      ['Optional: **Has quality**, **Gives hediffs (poison, sleep…)** on hit, **Changes stats while held**, **Gives an ability while held**, **Gives a shield while held**.', 'Opcional: **Tiene calidad**, **Da hediffs (veneno, sueño…)** al golpear, **Cambia estadísticas mientras se sostiene**, **Da una habilidad mientras se sostiene**, **Da un escudo mientras se sostiene**.'],
      ['Check it in [Balance] → melee weapons: is its damage per second fair for its tech level?', 'Compruébalo en [Equilibrio] → armas cuerpo a cuerpo: ¿su daño por segundo es justo para su nivel tecnológico?', 'ws:balance'],
    ], see: ['make-ranged', 'rules', 'make-tool'] },

  { id: 'make-ranged', cat: 'make', icon: '🔫', tags: 'gun rifle bow pistol bullet projectile ranged arma fuego rifle arco pistola bala proyectil',
    t: ['A gun or bow (and its bullet)', 'Un arma de fuego o arco (y su bala)'],
    intro: ['A ranged weapon shoots a projectile (a ThingDef of its own: the bullet).', 'Un arma a distancia dispara un proyectil (una ThingDef propia: la bala).'],
    steps: [
      ['[＋ Add] → **Weapons** → **Ranged weapon**. The bullet is made with it.', '[＋ Añadir] → **Armas** → **Arma a distancia**. La bala se crea con ella.', 'add:ranged'],
      ['**Shoots**: range, warm-up, shots per burst, time between shots, accuracy at each distance.', '**Dispara**: alcance, preparación, disparos por ráfaga, tiempo entre disparos, precisión a cada distancia.', 'ws:overview #ovSide'],
      ['**Its bullet**: damage, damage kind (Bullet, Arrow, Bomb, Flame…), speed, armour penetration.', '**Su bala**: daño, tipo de daño (Bullet, Arrow, Bomb, Flame…), velocidad, penetración de armadura.'],
      ['Explosions: give the bullet an explosive damage kind and a radius (like a grenade launcher).', 'Explosiones: dale a la bala un tipo de daño explosivo y un radio (como un lanzagranadas).'],
      ['"When it hits" anything (a hediff, a teleport, summon a creature…): add a rule "When **it hits (bullet or blow)**" in **Studio Events**.', '"Cuando impacta" cualquier cosa (un hediff, teletransporte, invocar una criatura…): añade una regla "Cuando **impacta (bala o golpe)**" en **Studio Events**.'],
      ['Check [Balance] → guns.', 'Revisa [Equilibrio] → armas de fuego.', 'ws:balance'],
    ], see: ['rules', 'make-melee'] },

  { id: 'make-apparel', cat: 'make', icon: '👕', tags: 'apparel clothes armor hat helmet shield belt ropa armadura sombrero casco escudo',
    t: ['Clothes, armour and hats', 'Ropa, armaduras y sombreros'],
    intro: ['Apparel covers body parts on layers (skin, middle, shell, belt, overhead).', 'La ropa cubre partes del cuerpo en capas (piel, media, exterior, cinturón, cabeza).'],
    steps: [
      ['[＋ Add] → **Apparel** → **Clothing**, **Armor** or **Hat**.', '[＋ Añadir] → **Ropa** → **Prenda**, **Armadura** o **Sombrero**.', 'add:clothing'],
      ['**How it is worn**: which body parts it covers (groups) and on which layers.', '**Cómo se lleva**: qué partes del cuerpo cubre (grupos) y en qué capas.', 'ws:overview #ovSide'],
      ['**Armor** (sharp, blunt, heat) and **Keeps warm / cool** (insulation).', '**Armadura** (cortante, contundente, calor) y **Abriga / refresca** (aislamiento).'],
      ['Worn pictures need sides: draw them with [New] → [Draw 3 sides…] in [Art] (the program names the files _north, _east, _south).', 'Las imágenes puestas necesitan lados: dibújalas con [Nuevo] → [Dibujar 3 lados…] en [Arte] (el programa nombra los archivos _north, _east, _south).', 'ws:art [data-a=new]'],
      ['Extras: **Changes stats while worn**, **Gives a hediff while worn**, **Shield (like the shield belt)**.', 'Extras: **Cambia estadísticas mientras se lleva**, **Da un hediff mientras se lleva**, **Escudo (como el cinturón escudo)**.'],
      ['See it on a person in [Preview] (skin, hair, each side).', 'Míralo en una persona en [Vista previa] (piel, pelo, cada lado).', 'ws:preview'],
    ], see: ['art', 'rules'] },

  { id: 'make-building', cat: 'make', icon: '🏠', tags: 'building furniture workbench lamp chair table power edificio mueble mesa trabajo lámpara silla energía',
    t: ['Buildings: furniture, lamps and workbenches', 'Edificios: muebles, lámparas y mesas de trabajo'],
    intro: ['Buildings are placed from the Architect menu. A workbench has bills (recipes).', 'Los edificios se colocan desde el menú Arquitecto. Una mesa de trabajo tiene facturas (recetas).'],
    steps: [
      ['[＋ Add] → **Buildings** → **Furniture (seat)**, **Lamp** or **Workshop (workbench)**.', '[＋ Añadir] → **Edificios** → **Mueble (asiento)**, **Lámpara** o **Taller (mesa de trabajo)**.', 'add:workshop'],
      ['**Built from the menu**: the Architect section (designationCategory), cost, work to build, research needed.', '**Se construye desde el menú**: la sección del Arquitecto (designationCategory), coste, trabajo para construir, investigación necesaria.', 'ws:overview #ovSide'],
      ['**Size and walking**: how many cells, whether pawns can walk over it, the interaction spot.', '**Tamaño y paso**: cuántas celdas, si se puede caminar por encima, el punto de interacción.'],
      ['**Uses power** (power use, or makes power), **Gives light**, **Can be moved (uninstalled)**, **Has quality**.', '**Usa energía** (consumo, o genera energía), **Da luz**, **Se puede mover (desinstalar)**, **Tiene calidad**.'],
      ['A workbench: **Is a workbench (bills)**. Recipes say where they are made with recipeUsers (or the thing\'s "made at").', 'Una mesa de trabajo: **Es una mesa de trabajo (facturas)**. Las recetas dicen dónde se hacen con recipeUsers (o el "se fabrica en" de la cosa).'],
      ['Buildings that turn need sides in [Art]; check how they look in [Preview].', 'Los edificios que giran necesitan lados en [Arte]; mira cómo se ven en [Vista previa].', 'ws:preview'],
    ], see: ['make-recipe', 'layout'] },

  { id: 'make-food', cat: 'make', icon: '🌾', tags: 'food meal crop plant raw cook farm comida cultivo planta crudo cocinar granja',
    t: ['Food, meals and crops', 'Comida, platos y cultivos'],
    intro: ['A crop grows a raw food; a meal is cooked from ingredients at a stove.', 'Un cultivo da una comida cruda; un plato se cocina con ingredientes en una cocina.'],
    steps: [
      ['[＋ Add] → **Food and plants** → **Crop (and what it gives)**: the plant and its harvest are made together.', '[＋ Añadir] → **Comida y plantas** → **Cultivo (y lo que da)**: la planta y su cosecha se crean juntas.', 'add:crop'],
      ['Plant: growing days, where it grows (fertility, sowing research), how much it gives.', 'Planta: días de crecimiento, dónde crece (fertilidad, investigación para sembrar), cuánto da.', 'ws:overview #ovSide'],
      ['**Raw food (ingredient)** or **Cooked meal (and its recipe)**: nutrition, **Rots** (days), **Thought when eaten**.', '**Comida cruda (ingrediente)** o **Comida cocinada (y su receta)**: nutrición, **Se pudre** (días), **Pensamiento al comerla**.', 'add:meal'],
      ['Food with effects: **Gives a hediff**, **Changes a need**, **Gives joy (recreation)**.', 'Comida con efectos: **Da un hediff**, **Cambia una necesidad**, **Da diversión**.'],
    ], see: ['make-drug', 'make-recipe'] },

  { id: 'make-drug', cat: 'make', icon: '💊', tags: 'drug medicine serum addiction tolerance droga medicina suero adicción tolerancia',
    t: ['Drugs, medicine and serums', 'Drogas, medicinas y sueros'],
    intro: ['Drugs give a hediff when taken and can be addictive; medicine helps doctors tend wounds.', 'Las drogas dan un hediff al tomarlas y pueden crear adicción; la medicina ayuda a los médicos a curar heridas.'],
    steps: [
      ['[＋ Add] → **Items** → **Drug** or **Medicine**.', '[＋ Añadir] → **Objetos** → **Droga** o **Medicina**.', 'add:drug'],
      ['**Gives a hediff** (the high: its stages say what it does), **Is a drug (addiction)**: chance, tolerance, the addiction hediff and need.', '**Da un hediff** (el efecto: sus etapas dicen qué hace), **Es una droga (adicción)**: probabilidad, tolerancia, el hediff y la necesidad de adicción.', 'ws:overview #ovSide'],
      ['Medicine: its **potency** (MedicalPotency) and quality cap.', 'Medicina: su **potencia** (MedicalPotency) y su calidad máxima.'],
      ['A serum used from the inventory: **Used up to give a hediff (like a serum)**.', 'Un suero usado desde el inventario: **Se gasta para dar un hediff (como un suero)**.'],
    ], see: ['make-hediff'] },

  { id: 'make-material', cat: 'make', icon: '⛏', tags: 'material metal wood leather fabric stone mineral mine materiales metal madera cuero tela piedra mineral',
    t: ['Materials (metal, wood, leather, fabric)', 'Materiales (metal, madera, cuero, tela)'],
    intro: ['Materials are "stuff": other things are made of them and take their colour and stats.', 'Los materiales son "stuff": otras cosas se hacen de ellos y toman su color y estadísticas.'],
    steps: [
      ['[＋ Add] → **Materials** → **Metal (mined)**, **Wood**, **Leather**, **Fabric** or **Mineral**.', '[＋ Añadir] → **Materiales** → **Metal (minado)**, **Madera**, **Cuero**, **Tela** o **Mineral**.', 'add:metal'],
      ['Its stuff categories (Metallic, Woody, Leathery, Fabric, Stony) decide what can be made of it.', 'Sus categorías de material (Metallic, Woody, Leathery, Fabric, Stony) deciden qué se puede hacer con él.', 'ws:overview #ovSide'],
      ['Stat factors: how much more health, beauty, sharp damage… things made of it get.', 'Factores: cuánta más vida, belleza, daño cortante… tienen las cosas hechas de él.'],
      ['Mined materials come with the rock you dig them from; leather comes from an animal\'s butchering.', 'Los materiales minados vienen con la roca de donde se extraen; el cuero viene del despiece de un animal.'],
    ], see: ['make-melee', 'make-apparel'] },

  { id: 'make-hediff', cat: 'make', icon: '🦠', tags: 'hediff disease sickness immunity poison wound buff curse enfermedad inmunidad veneno herida mejora maldición',
    t: ['Hediffs and diseases (immunity race)', 'Hediffs y enfermedades (carrera de inmunidad)'],
    intro: ['A hediff is anything on a body: a disease, a buff, a curse, an implant. Its severity goes from 0 to 1 (or more) and its stages say what it does.', 'Un hediff es cualquier cosa en un cuerpo: una enfermedad, una mejora, una maldición, un implante. Su gravedad va de 0 a 1 (o más) y sus etapas dicen qué hace.'],
    steps: [
      ['[＋ Add] → **Health and mind** → **Hediff (health condition)**.', '[＋ Añadir] → **Salud y mente** → **Hediff (estado de salud)**.', 'add:hediff'],
      ['**Stages (what it does)**: from which severity each stage starts, and its effects (capacities, stats, pain, hunger…).', '**Etapas (qué hace)**: desde qué gravedad empieza cada etapa y sus efectos (capacidades, estadísticas, dolor, hambre…).', 'ws:overview #ovSide'],
      ['**Changes over time** (severity per day), **Goes away after a time**, **Can kill** (at a severity).', '**Cambia con el tiempo** (gravedad por día), **Desaparece tras un tiempo**, **Puede matar** (a una gravedad).'],
      ['A disease: **Immunity race (a disease: severity vs immunity)**. Whoever reaches 100% first wins.', 'Una enfermedad: **Carrera de inmunidad (gravedad contra inmunidad)**. Quien llega antes al 100% gana.'],
      ['Something special when severity reaches 100% or when immunity wins: add rules "When **severity reaches 100%**" / "When **immunity wins**" in **Studio Events** (explode, transform, a message, a story…).', 'Algo especial al llegar al 100% de gravedad o cuando gana la inmunidad: añade reglas "Cuando **la gravedad llega al 100%**" / "Cuando **gana la inmunidad**" en **Studio Events** (explotar, transformarse, un mensaje, una historia…).'],
      ['Spread it with **Gives a hediff to pawns nearby**, or a **Smoke maker** building.', 'Contágialo con **Da un hediff a personajes cercanos**, o con un edificio **Generador de humo**.'],
    ], see: ['rules', 'make-drug'] },

  { id: 'make-gene', cat: 'make', icon: '🧬', tags: 'gene xenotype biotech vampire blood gen xenotipo vampiro sangre',
    t: ['Genes and xenotypes (Biotech)', 'Genes y xenotipos (Biotech)'],
    intro: ['A gene changes a person (stats, looks, needs, abilities). A xenotype is a set of genes with a name.', 'Un gen cambia a una persona (estadísticas, aspecto, necesidades, habilidades). Un xenotipo es un conjunto de genes con nombre.'],
    steps: [
      ['[＋ Add] → **Factions and people** → **Gene (needs Biotech)**.', '[＋ Añadir] → **Facciones y gente** → **Gen (necesita Biotech)**.', 'add:gene'],
      ['**The gene**: icon, category, complexity and metabolism (cpx / met), archite cost.', '**El gen**: icono, categoría, complejidad y metabolismo (cpx / met), coste de arcotecnología.', 'ws:overview #ovSide'],
      ['Pick its effects in the groups: stats, capacities, immunities, environment, mind, abilities, looks, extra body parts drawn…', 'Elige sus efectos en los grupos: estadísticas, capacidades, inmunidades, entorno, mente, habilidades, aspecto, partes extra dibujadas…'],
      ['A vampire-like need: **Gives a need (thirst, blood…)** → a new need only this gene gives.', 'Una necesidad tipo vampiro: **Da una necesidad (sed, sangre…)** → una necesidad nueva que solo da este gen.'],
      ['Then [＋ Add] → **Xenotype (needs Biotech)** and list its genes.', 'Luego [＋ Añadir] → **Xenotipo (necesita Biotech)** y lista sus genes.', 'add:xenotype'],
    ], see: ['need', 'body-draw'] },

  { id: 'make-trait', cat: 'make', icon: '🎭', tags: 'trait personality level degree rasgo personalidad nivel grado',
    t: ['Traits (with levels)', 'Rasgos (con niveles)'],
    intro: ['A trait can have levels (like Industriousness: lazy … hard worker), each with its own effects.', 'Un rasgo puede tener niveles (como Laboriosidad: vago … trabajador), cada uno con sus efectos.'],
    steps: [
      ['[＋ Add] → **Factions and people** → **Trait**.', '[＋ Añadir] → **Facciones y gente** → **Rasgo**.', 'add:trait'],
      ['**Its levels**: each level\'s name, description and stats, mental break chances, thoughts.', '**Sus niveles**: nombre, descripción y estadísticas de cada nivel, probabilidad de crisis, pensamientos.', 'ws:overview #ovSide'],
      ['**Work and passions**, **Animals or factions that leave them alone**, conflicts with other traits.', '**Trabajo y pasiones**, **Animales o facciones que no les atacan**, conflictos con otros rasgos.'],
      ['Traits can give needs and draw things on the body too.', 'Los rasgos también pueden dar necesidades y dibujar cosas en el cuerpo.'],
    ], see: ['make-gene', 'need'] },

  { id: 'make-psycast', cat: 'make', icon: '✨', tags: 'psycast ability power spell summon teleport cost target psicohechizo habilidad poder hechizo invocar teletransporte coste objetivo',
    t: ['Abilities and psycasts (targets, costs, chains)', 'Habilidades y psicohechizos (objetivos, costes, cadenas)'],
    intro: ['An ability can target yourself, a pawn, a place or an area, cost almost anything, and do a chain of actions.', 'Una habilidad puede apuntar a uno mismo, a un personaje, a un lugar o a una zona, costar casi cualquier cosa y hacer una cadena de acciones.'],
    steps: [
      ['[＋ Add] → **Factions and people** → **Psycast (needs Royalty)**. (Genes, weapons and hediffs can also give abilities.)', '[＋ Añadir] → **Facciones y gente** → **Psicohechizo (necesita Royalty)**. (Genes, armas y hediffs también pueden dar habilidades.)', 'add:psycast'],
      ['**Who and where it targets**: self, a pawn (which kinds), a place; range, area radius, line of sight.', '**A quién y dónde apunta**: a sí mismo, a un personaje (de qué tipos), a un lugar; alcance, radio de área, línea de visión.', 'ws:overview #ovSide'],
      ['**What it costs**: hunger, rest, mood, hemogen or blood, a body part (sacrifice), the target pawn itself, items. It can\'t be used if the cost can\'t be paid.', '**Lo que cuesta**: hambre, descanso, ánimo, hemógeno o sangre, una parte del cuerpo (sacrificio), el propio personaje objetivo, objetos. No se puede usar si no se puede pagar.'],
      ['What it does: a rule "When **it is cast**" in **Studio Events**, with as many actions as you want: summon (for some hours), teleport, push, resurrect, shoot, give hediffs, start a story…', 'Lo que hace: una regla "Cuando **se lanza**" en **Studio Events**, con tantas acciones como quieras: invocar (por unas horas), teletransportar, empujar, resucitar, disparar, dar hediffs, empezar una historia…'],
      ['Chains: give an action **wait first (seconds)** to make steps happen one after another.', 'Cadenas: dale a una acción **esperar antes (segundos)** para que los pasos ocurran uno tras otro.'],
    ], see: ['rules', 'creature-combat'] },

  { id: 'make-recipe', cat: 'make', icon: '📜', tags: 'recipe bill craft workbench ingredients receta factura fabricar mesa ingredientes',
    t: ['Recipes (bills)', 'Recetas (facturas)'],
    intro: ['A recipe turns ingredients into products at a workbench.', 'Una receta convierte ingredientes en productos en una mesa de trabajo.'],
    steps: [
      ['[＋ Add] → **Knowledge and style** → **Recipe (bill)**.', '[＋ Añadir] → **Conocimiento y estilo** → **Receta (factura)**.', 'add:recipe'],
      ['**Steps**: ingredients (and how many), products, work amount, skill and research needed.', '**Pasos**: ingredientes (y cuántos), productos, cantidad de trabajo, habilidad e investigación necesarias.', 'ws:overview #ovSide'],
      ['**Where**: the workbenches (recipeUsers). Things made with a recipe can fire a rule "When **it is made**" (with the quality as a condition).', '**Dónde**: las mesas de trabajo (recipeUsers). Las cosas hechas con una receta pueden disparar una regla "Cuando **se fabrica**" (con la calidad como condición).'],
      ['Special recipes: **Harvest a part from a corpse (morgue table)** takes an organ from a fresh corpse that still has it.', 'Recetas especiales: **Extraer una parte de un cadáver (mesa de morgue)** saca un órgano de un cadáver fresco que todavía lo tiene.', 'add:harvestPart'],
    ], see: ['make-building'] },

  { id: 'make-tool', cat: 'make', icon: '🔧', tags: 'tool pickaxe shield held carried inventory herramienta pico escudo sostener llevar inventario',
    t: ['Tools: pickaxes, held shields, carried bonuses', 'Herramientas: picos, escudos en mano, bonus al llevar'],
    intro: ['Things that help while held or carried.', 'Cosas que ayudan mientras se sostienen o se llevan.'],
    steps: [
      ['[＋ Add] → **Weapons** → **Tool (a pickaxe: more mining speed and yield)**.', '[＋ Añadir] → **Armas** → **Herramienta (un pico: más velocidad y rendimiento de minería)**.', 'add:toolWeapon'],
      ['On any weapon: **Changes stats while held** (mining, construction, shooting…).', 'En cualquier arma: **Cambia estadísticas mientras se sostiene** (minería, construcción, disparo…).'],
      ['**Gives a shield while held**: an energy shield like the shield belt, but from the weapon.', '**Da un escudo mientras se sostiene**: un escudo de energía como el cinturón escudo, pero desde el arma.'],
      ['**Bonuses while carried (a tool in the inventory)**: a hediff with bonuses while it is in the pawn\'s inventory.', '**Bonus al llevarla (una herramienta en el inventario)**: un hediff con bonus mientras está en el inventario.'],
      ['"When the holder dies, it explodes": a rule "When **its wearer / holder dies**" → **Explode** in **Studio Events**.', '"Cuando muere quien la lleva, explota": una regla "Cuando **muere quien lo lleva**" → **Explotar** en **Studio Events**.'],
    ], see: ['rules', 'make-melee'] },

  { id: 'make-hair', cat: 'make', icon: '💇', tags: 'hair beard tattoo style pelo barba tatuaje estilo',
    t: ['Hair, beards and tattoos', 'Pelo, barbas y tatuajes'],
    intro: ['Styles are pictures drawn on the head or body, with sides.', 'Los estilos son imágenes dibujadas en la cabeza o el cuerpo, con lados.'],
    steps: [
      ['[＋ Add] → **Knowledge and style** → **Hair style**, **Beard** or **Tattoo (needs Ideology)**.', '[＋ Añadir] → **Conocimiento y estilo** → **Peinado**, **Barba** o **Tatuaje (necesita Ideology)**.', 'add:hair'],
      ['Draw the sides in [Art] ([New] → [Draw 3 sides…]): north, east, south.', 'Dibuja los lados en [Arte] ([Nuevo] → [Dibujar 3 lados…]): norte, este, sur.', 'ws:art [data-a=new]'],
      ['Style tags decide who uses it (Urban, Rural, Tribal, Punk…).', 'Las etiquetas de estilo deciden quién lo usa (Urban, Rural, Tribal, Punk…).'],
      ['Check it on a head in [Preview].', 'Míralo en una cabeza en [Vista previa].', 'ws:preview'],
    ], see: ['art'] },

  { id: 'make-faction', cat: 'make', icon: '🚩', tags: 'faction people pawn kind leader backstory facción gente líder trasfondo',
    t: ['Factions, people and backstories', 'Facciones, gente y trasfondos'],
    intro: ['A faction has kinds of people (pawn kinds) that come in raids, caravans and visits.', 'Una facción tiene tipos de gente (pawn kinds) que vienen en asaltos, caravanas y visitas.'],
    steps: [
      ['[＋ Add] → **Factions and people** → **Faction**: it comes with a leader and its people.', '[＋ Añadir] → **Facciones y gente** → **Facción**: viene con un líder y su gente.', 'add:faction'],
      ['**Person (pawn kind)**: their gear (weapons, apparel, money), xenotype, skills, and in which groups they come.', '**Persona (pawn kind)**: su equipo (armas, ropa, dinero), xenotipo, habilidades, y en qué grupos vienen.', 'add:person'],
      ['**Backstory**: childhood or adulthood, skills, work they refuse.', '**Trasfondo**: infancia o edad adulta, habilidades, trabajos que rechazan.', 'add:backstory'],
    ], see: ['story'] },
);
