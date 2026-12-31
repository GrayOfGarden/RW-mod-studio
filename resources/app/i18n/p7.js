// Texts of round V (2026-12-25): pools, rolled items, the stand helpers ("kills someone", the new hit effects, summoning a
// weapon), turrets / vehicles / mounts further, horse races (English and Spanish). The new cards write most of their own
// texts in both languages (poolsui.js); these are the ones shared with older cards.
Object.assign(window.I18N_EN, {
  'se.on.Killed': 'it kills someone (its holder / this person)', 'se.other.victim': 'the one killed',
  'se.moreCond': 'more conditions (the other one, genes, health)…', 'se.otherIs': 'is', 'se.otherHediff': 'the other one has the hediff',
  'se.otherGene': 'the other one has the gene', 'se.needsGene': 'this person has the gene', 'se.healthBelow': 'health below', 'se.healthAbove': 'health above',
  'se.f.poolDef': 'pool', 'se.f.picks': 'picks (empty: the pool\'s)', 'se.f.equip': 'weapons into the hands, apparel put on',
  'se.f.weapon': 'weapon', 'se.f.quality': 'quality',
  'se.f.effect/kind': 'effect', 'se.f.effect/thing': 'thing (turn into, spawn)', 'se.f.effect/amount': 'amount (seconds for delayed / field)', 'se.f.effect/radius': 'radius',
  'se.f.effect/count': 'count / power', 'se.f.effect/damage': 'damage kind', 'se.f.effect/hediff': 'hediff', 'se.f.effect/pool': 'pool',
  'se.f.pool/entries/li[0]/source': 'or a random kind: every…', 'se.f.pool/entries/li[0]/maxSize': '… up to body size', 'se.f.pool/entries/li[0]/mod': '… from the mod',
  'se.enum.None': '—', 'se.enum.Animals': 'every animal', 'se.enum.Creatures': 'every creature', 'se.enum.Insects': 'every insect', 'se.enum.Mechs': 'every mechanoid', 'se.enum.PeopleKinds': 'every kind of person',
  'se.enum.TurnInto': 'turn into (gold, a statue…)', 'se.enum.Delayed': 'a delayed bomb', 'se.enum.Field': 'a field on the ground', 'se.enum.Chain': 'chain lightning', 'se.enum.Repair': 'repair / heal',
  'pr.g.stand': 'Stand powers', 'pr.m.TurnInto': 'turns into a thing (gold, a statue - no corpse)', 'pr.m.Repair': 'repairs things around (and heals people)',
  'pr.m.Delayed': 'a mark that bursts later', 'pr.m.Field': 'leaves a field that hurts for a while (area denial)', 'pr.m.Chain': 'chain lightning to the next ones',
  'pr.m.Split': 'splits into more bullets where it lands', 'pr.m.Pool': 'rolls a pool and does the pick',
  'pr.k.TurnInto': 'Turn into', 'pr.k.Repair': 'Repair', 'pr.k.Delayed': 'Delayed', 'pr.k.Field': 'Field', 'pr.k.Chain': 'Chain', 'pr.k.Split': 'Split', 'pr.k.Pool': 'Pool',
  'pr.f.TurnInto.count': 'how many', 'pr.f.TurnInto.amount': '+ per body size', 'pr.f.Repair.amount': 'hp (0 = all)', 'pr.f.Delayed.amount': 'seconds', 'pr.f.Delayed.count': 'power',
  'pr.f.Field.amount': 'seconds', 'pr.f.Field.count': 'damage each second', 'pr.f.Chain.count': 'jumps', 'pr.f.Chain.amount': 'damage', 'pr.f.Split.count': 'pieces',
  'ac.step.Mount': 'both get on a mount', 'ac.step.Race': 'race to a far point', 'ac.step.GetOff': 'both get off',
});
Object.assign(window.I18N_ES, {
  'se.on.Killed': 'mata a alguien (quien lo lleva / esta persona)', 'se.other.victim': 'el muerto',
  'se.moreCond': 'más condiciones (el otro, genes, salud)…', 'se.otherIs': 'es', 'se.otherHediff': 'el otro tiene el hediff',
  'se.otherGene': 'el otro tiene el gen', 'se.needsGene': 'esta persona tiene el gen', 'se.healthBelow': 'salud por debajo de', 'se.healthAbove': 'salud por encima de',
  'se.f.poolDef': 'bolsa', 'se.f.picks': 'elecciones (vacío: las de la bolsa)', 'se.f.equip': 'armas a las manos, ropa puesta',
  'se.f.weapon': 'arma', 'se.f.quality': 'calidad',
  'se.f.effect/kind': 'efecto', 'se.f.effect/thing': 'cosa (convertir en, aparecer)', 'se.f.effect/amount': 'cantidad (segundos en retardada / campo)', 'se.f.effect/radius': 'radio',
  'se.f.effect/count': 'cantidad / potencia', 'se.f.effect/damage': 'tipo de daño', 'se.f.effect/hediff': 'hediff', 'se.f.effect/pool': 'bolsa',
  'se.f.pool/entries/li[0]/source': 'o un tipo al azar: todo…', 'se.f.pool/entries/li[0]/maxSize': '… hasta tamaño', 'se.f.pool/entries/li[0]/mod': '… del mod',
  'se.enum.None': '—', 'se.enum.Animals': 'todo animal', 'se.enum.Creatures': 'toda criatura', 'se.enum.Insects': 'todo insecto', 'se.enum.Mechs': 'todo mecanoide', 'se.enum.PeopleKinds': 'todo tipo de persona',
  'se.enum.TurnInto': 'convertir en (oro, una estatua…)', 'se.enum.Delayed': 'una bomba retardada', 'se.enum.Field': 'un campo en el suelo', 'se.enum.Chain': 'rayo en cadena', 'se.enum.Repair': 'reparar / curar',
  'pr.g.stand': 'Poderes de stand', 'pr.m.TurnInto': 'lo convierte en una cosa (oro, una estatua - sin cadáver)', 'pr.m.Repair': 'repara las cosas de alrededor (y cura a la gente)',
  'pr.m.Delayed': 'una marca que estalla después', 'pr.m.Field': 'deja un campo que hiere un rato (negación de área)', 'pr.m.Chain': 'rayo en cadena a los siguientes',
  'pr.m.Split': 'se divide en más balas donde cae', 'pr.m.Pool': 'tira una bolsa y hace lo que salga',
  'pr.k.TurnInto': 'Convertir en', 'pr.k.Repair': 'Reparar', 'pr.k.Delayed': 'Retardada', 'pr.k.Field': 'Campo', 'pr.k.Chain': 'Cadena', 'pr.k.Split': 'Dividir', 'pr.k.Pool': 'Bolsa',
  'pr.f.TurnInto.count': 'cuántos', 'pr.f.TurnInto.amount': '+ por tamaño', 'pr.f.Repair.amount': 'pv (0 = todos)', 'pr.f.Delayed.amount': 'segundos', 'pr.f.Delayed.count': 'potencia',
  'pr.f.Field.amount': 'segundos', 'pr.f.Field.count': 'daño cada segundo', 'pr.f.Chain.count': 'saltos', 'pr.f.Chain.amount': 'daño', 'pr.f.Split.count': 'trozos',
  'ac.step.Mount': 'los dos suben a una montura', 'ac.step.Race': 'carrera a un punto lejano', 'ac.step.GetOff': 'los dos bajan',
});
// Y1: ground and generation (biomegen.js)
Object.assign(window.I18N_EN, {
  'bg.h.Flat': 'flat tile', 'bg.h.SmallHills': 'small hills', 'bg.h.LargeHills': 'large hills', 'bg.h.Mountainous': 'mountainous', 'bg.h.Impassable': 'impassable mountains',
  'bg.s.None': 'none', 'bg.s.Basin': 'a basin (mountains round the edge)', 'bg.s.Plateau': 'a plateau (a raised middle)', 'bg.s.Ridge': 'a ridge (mountains across)', 'bg.s.Ring': 'a ring of mountains', 'bg.s.Island': 'an island (low edges)',
  'bg.l.Crater': 'crater', 'bg.l.CraterLake': 'crater lake', 'bg.l.Ring': 'ring of rock', 'bg.l.Plateau': 'plateau', 'bg.l.Patch': 'patch of floor', 'bg.l.Spring': 'spring',
});
Object.assign(window.I18N_ES, {
  'bg.h.Flat': 'casilla llana', 'bg.h.SmallHills': 'colinas pequeñas', 'bg.h.LargeHills': 'colinas grandes', 'bg.h.Mountainous': 'montañosa', 'bg.h.Impassable': 'montañas infranqueables',
  'bg.s.None': 'ninguna', 'bg.s.Basin': 'una cuenca (montañas alrededor)', 'bg.s.Plateau': 'una meseta (el centro elevado)', 'bg.s.Ridge': 'una cresta (montañas de lado a lado)', 'bg.s.Ring': 'un anillo de montañas', 'bg.s.Island': 'una isla (bordes bajos)',
  'bg.l.Crater': 'cráter', 'bg.l.CraterLake': 'lago en cráter', 'bg.l.Ring': 'anillo de roca', 'bg.l.Plateau': 'meseta', 'bg.l.Patch': 'parche de suelo', 'bg.l.Spring': 'manantial',
});
// balance: turrets and vehicles
Object.assign(window.I18N_EN, {
  'form.kind.turret': 'Turrets', 'form.kind.vehicle': 'Vehicles', 'bal.col.power': 'Power (W)', 'bal.col.vspeed': 'Speed (cells/s)', 'bal.col.carry': 'Carries (kg)', 'bal.col.seats': 'Seats',
  'bal.col.fuelCell': 'Fuel per cell', 'bal.col.protect': 'Shields the driver', 'bal.col.ram': 'Ram damage',
  'bal.tip.vspeed': 'A person walks about 4.6 cells a second. Vehicles are compared with the game\'s pack animals (their walking speed and what they carry: body size x 35 kg).',
  'bal.tip.carry': 'Vehicles: their trunk (counts in caravans with "Use Harmony"); pack animals: body size x 35 kg.',
});
Object.assign(window.I18N_ES, {
  'form.kind.turret': 'Torretas', 'form.kind.vehicle': 'Vehículos', 'bal.col.power': 'Electricidad (W)', 'bal.col.vspeed': 'Velocidad (casillas/s)', 'bal.col.carry': 'Carga (kg)', 'bal.col.seats': 'Asientos',
  'bal.col.fuelCell': 'Combustible por casilla', 'bal.col.protect': 'Protege al conductor', 'bal.col.ram': 'Daño al embestir',
  'bal.tip.vspeed': 'Una persona camina unas 4,6 casillas por segundo. Los vehículos se comparan con los animales de carga del juego (su velocidad y lo que cargan: tamaño x 35 kg).',
  'bal.tip.carry': 'Vehículos: su maletero (cuenta en caravanas con "Usar Harmony"); animales de carga: tamaño x 35 kg.',
});
