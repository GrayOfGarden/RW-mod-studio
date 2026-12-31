// Studio Events in the builder: "When <trigger> -> do <actions>" rules on any thing, hediff, gene, trait or
// ability. The rules are written into the def's XML for our own small DLL (brain/data/studioevents), which the
// Studio builds into the mod (one per game version, namespace RMS_<Prefix>) before an export or a test run.
'use strict';

const StudioEventsUI = {
  ns: null,
  // Where the rules live for each kind of def.
  host(kind) {
    if (kind === 'hediff') return { list: 'comps', cls: 'HediffCompProperties_Events' };
    if (kind === 'ability') return { list: 'comps', cls: 'CompProperties_AbilityEvents' };
    if (kind === 'gene') return { list: 'modExtensions', cls: 'ModExtension_Events', gene: true };
    if (kind === 'trait') return { list: 'modExtensions', cls: 'ModExtension_Events' };
    if (kind === 'inspectTab') return { list: 'modExtensions', cls: 'ModExtension_Events' };
    if (['bodyForAll', 'lesson', 'routine'].includes(kind)) return { list: 'modExtensions', cls: 'ModExtension_Events' };
    if (['keyBinding', 'scenPart', 'landing', 'ritualOutcome', 'precept'].includes(kind)) return { list: 'modExtensions', cls: 'ModExtension_Events' };
    return { list: 'comps', cls: 'CompProperties_Events', thing: true };
  },
  KINDS: ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant', 'animal', 'race', 'hediff', 'gene', 'trait', 'ability', 'inspectTab', 'bodyForAll', 'lesson', 'routine', 'keyBinding', 'scenPart', 'landing', 'ritualOutcome', 'precept'],
  pawnKinds: ['animal', 'race'],
  triggers(kind) {
    // things that become true (Runner.Levels): health or a hediff at X%, an event begins or ends…
    const LEVELS = ['HealthFalls', 'HealthRises', 'HediffReached', 'HediffGone'], EVENTS = ['EventStarts', 'EventEnds', 'IncidentHappens', 'NightFalls', 'MorningComes'];
    const EATS = [...(KITCH.have() ? KITCH.MOMENTS : []), ...(AMMO.have() ? AMMO.MOMENTS : []), ...(SCH.have() ? SCH.MOMENTS : []), ...(RTN.have() ? RTN.MOMENTS_R : [])];
    if (kind === 'hediff') return ['Added', 'Removed', 'EveryTicks', 'SeverityReached', 'SeverityFull', 'ImmunityFull', 'Damaged', 'Died', 'Downed', 'Fleeing', 'PawnNear', 'Killed', ...EATS, ...LEVELS, ...EVENTS];
    if (kind === 'gene') return ['Added', 'Removed', 'EveryTicks', 'Died', 'Eaten', 'Downed', 'Fleeing', 'PawnNear', 'Killed', 'HolderHit', ...EATS, ...LEVELS, ...EVENTS];
    if (kind === 'trait') return ['Added', 'EveryTicks', 'Died', 'Downed', 'Fleeing', 'PawnNear', 'Killed', 'HolderHit', ...EATS, ...LEVELS, ...EVENTS];
    if (kind === 'ability') return ['Cast'];
    if (kind === 'inspectTab') return ['TabButton'];
    if (kind === 'keyBinding') return ['KeyPressed'];
    // step 8 (Extras.cs)
    if (kind === 'scenPart') return ['GameStart', 'GameStartEach', 'EveryTicks', ...EVENTS];
    if (kind === 'landing') return ['Landed'];
    if (kind === 'ritualOutcome') return ['RitualGood', 'RitualBad', 'RitualBest', 'RitualWorst', 'RitualEach'];
    if (kind === 'precept') return ['DidDeed'];
    if (kind === 'lesson') return ['LessonDone']; if (kind === 'routine') return ['RoutineStarts', 'RoutineStep', 'RoutineDone'];
    if (kind === 'bodyForAll') return ['PartAdded', 'GrewUp', 'GaveBirth', 'EveryTicks', 'Collected'];
    const t = ['Spawned', 'Destroyed', 'Damaged', 'EveryTicks', 'PawnNear'];
    if (['meleeWeapon', 'rangedWeapon'].includes(kind)) t.push('Hit');
    // made by a pawn (crafted, or a building finished) - with its quality as a condition; the wearer / holder dies
    if (['item', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'food', 'drug', 'medicine'].includes(kind)) t.push('Made');
    if (['meleeWeapon', 'rangedWeapon', 'apparel'].includes(kind)) t.push('HolderDied');
    if (kind === 'building') t.push('Enjoyed'); if (kind === 'building' && Builder.desc && window.BUILD_SPECIALS?.portrait?.has()) t.push('Portrayed', 'PortrayedDied'); if (kind === 'building' && Builder.desc && window.BUILD_SPECIALS?.storage?.has()) t.push('Stored', 'TakenOut'); if (kind === 'building' && Builder.desc && window.BUILD_SPECIALS?.aging?.has()) t.push('AgeFilled', 'AgeReady', 'AgeTaken'); if (kind === 'plant') t.push('Sown', 'Harvested'); if (['food', 'drug', 'medicine'].includes(kind)) t.push('Eaten');
    if (['item', 'drug', 'medicine'].includes(kind) && MORE.part('CompTargetEffect_Rules', true)) t.push('UsedOn');
    if (['meleeWeapon', 'rangedWeapon', 'apparel'].includes(kind)) t.push('Equipped', 'Unequipped');
    if (StudioEventsUI.pawnKinds.includes(kind)) t.push('Died', 'Downed', 'Fleeing');
    // round V: the holder / the person killed someone (Other = the one killed)
    if (['meleeWeapon', 'rangedWeapon', 'apparel', 'animal', 'race'].includes(kind)) t.push('Killed');
    if (KITCH.have() && ['meleeWeapon', 'rangedWeapon', 'apparel', 'animal', 'race'].includes(kind)) t.push(...KITCH.MOMENTS);
    if (SCH.have() && ['meleeWeapon', 'rangedWeapon', 'apparel', 'race'].includes(kind)) t.push(...SCH.MOMENTS); if (kind === 'building' && Builder.desc && window.BUILD_SPECIALS?.school?.has()) t.push('ClassStarts', 'ClassEnds');
    if (RTN.have() && ['meleeWeapon', 'rangedWeapon', 'apparel', 'animal', 'race'].includes(kind)) t.push(...RTN.MOMENTS_R);
    if (AMMO.have() && ['rangedWeapon', 'apparel', 'animal', 'race'].includes(kind)) t.push(...AMMO.MOMENTS);
    t.push('HealthFalls', 'HealthRises'); if (['meleeWeapon', 'rangedWeapon', 'apparel'].includes(kind)) t.push('HolderHit'); if (['meleeWeapon', 'rangedWeapon', 'apparel', 'animal', 'race'].includes(kind)) t.push('HediffReached', 'HediffGone'); t.push(...EVENTS);
    if (kind === 'building' && typeof NEST !== 'undefined' && Builder.desc && NEST.get()) t.push(...NEST.MOMENTS);
    // a button of its tab (or of the unit) was pressed
    if (['building', 'item', 'animal', 'race'].includes(kind)) t.push('TabButton');
    return t;
  },
  TARGETS: ['Self', 'Holder', 'Other', 'NearbyPawns', 'NearbyEnemies', 'NearbyAllies'],
  // Every action: its class, plain name, and fields [name, kind, default]. "ask" = pick it when adding.
  ACTIONS: [
    { cls: 'Action_Message', g: 'tell', t: ['Show a message', 'Mostrar un mensaje'], f: [['text', 'text', '{PAWN}: something happened.']], target: false },
    { cls: 'Action_Letter', g: 'tell', t: ['Send a letter', 'Enviar una carta'], f: [['label', 'text', 'Something happened'], ['text', 'text', '{PAWN} ...'], ['letter', 'def:LetterDef', 'NeutralEvent']], target: false },
    { cls: 'Action_Sound', g: 'tell', t: ['Play a sound', 'Sonar un sonido'], f: [['sound', 'def:SoundDef', 'Explosion_Bomb']] },
    { cls: 'Action_Fleck', g: 'tell', t: ['Show a little effect', 'Mostrar un efecto pequeño'], f: [['fleck', 'def:FleckDef', 'PsycastPsychicEffect'], ['scale', 'float', '1']] },
    { cls: 'Action_GiveHediff', g: 'body', t: ['Give a hediff', 'Dar un hediff'], f: [['hediff', 'def:HediffDef', 'ask:hediff'], ['severity', 'float', ''], ['part', 'def:BodyPartDef', '']] },
    { cls: 'Action_RemoveHediff', g: 'body', t: ['Remove a hediff (empty = this one)', 'Quitar un hediff (vacío = este)'], f: [['hediff', 'def:HediffDef', '']] },
    { cls: 'Action_Grow', g: 'body', t: ['A condition that comes little by little (given, then stronger each time)', 'Una condición que llega poco a poco (se da, y crece cada vez)'], f: [['hediff', 'def:HediffDef', ''], ['amount', 'float', '0.05']] },
    { cls: 'Action_Severity', g: 'body', t: ['Change a hediff\'s severity', 'Cambiar la gravedad de un hediff'], f: [['hediff', 'def:HediffDef', ''], ['amount', 'float', '-0.1']] },
    { cls: 'Action_Heal', g: 'body', t: ['Heal wounds', 'Curar heridas'], f: [['diseasesToo', 'bool', '']] },
    { cls: 'Action_AddGene', g: 'body', t: ['Add a gene', 'Añadir un gen'], f: [['gene', 'def:GeneDef', 'ask:gene'], ['xenogene', 'bool', 'true']] },
    { cls: 'Action_Transform', g: 'body', t: ['Turn into another kind (werewolf, insect...)', 'Convertirse en otro tipo (lobo, insecto...)'], f: [['kind', 'def:PawnKindDef', 'Megaspider'], ['keepName', 'bool', 'true'], ['keepFaction', 'bool', 'true'], ['message', 'text', '{PAWN} has changed!'], ['angry', 'bool', ''], ['hours', 'float', ''], ['whileEvent', 'def:GameConditionDef', ''], ['untilMorning', 'bool', ''], ['diesWithIt', 'bool', 'true'], ['backMessage', 'text', '']] },
    { cls: 'Action_Kill', g: 'body', t: ['Kill / destroy', 'Matar / destruir'], f: [] },
    { cls: 'Action_Damage', g: 'body', t: ['Hurt (damage)', 'Herir (daño)'], f: [['damage', 'def:DamageDef', 'Blunt'], ['amount', 'float', '10']] },
    { cls: 'Action_Need', g: 'mind', t: ['Change a need', 'Cambiar una necesidad'], f: [['need', 'def:NeedDef', 'Rest'], ['amount', 'float', '0.2']] },
    { cls: 'Action_Fly', g: 'body', t: ['Take off or land (wings)', 'Despegar o aterrizar (alas)'], f: [['up', 'bool', 'true']] },
    { cls: 'Action_Dress', g: 'body', t: ['Dress for war, or daily clothes', 'Vestirse para la guerra, o de diario'], f: [['war', 'bool', 'true'], ['everybody', 'bool', '']] },
    { cls: 'Action_Routine', g: 'body', t: ['They start a routine now', 'Empiezan una rutina ahora'], f: [['routine', 'def:RMS_Template.StudioRoutineDef', '']] },
    { cls: 'Action_Lesson', g: 'body', t: ['Hours of a lesson (they learn it)', 'Horas de una lección (la aprende)'], f: [['lesson', 'def:RMS_Template.StudioLessonDef', ''], ['hours', 'float', '1000']] },
    { cls: 'Action_Rounds', g: 'body', t: ['Rounds into (or out of) their gun', 'Balas dentro (o fuera) de su arma'], f: [['amount', 'int', '1000']] },
    { cls: 'Action_Thought', g: 'mind', t: ['Give a thought (mood)', 'Dar un pensamiento (ánimo)'], f: [['thought', 'def:ThoughtDef', 'ask:thought']] },
    { cls: 'Action_MentalState', g: 'mind', t: ['Start a mental state (berserk...)', 'Empezar un estado mental (furia...)'], f: [['state', 'def:MentalStateDef', 'Berserk']] },
    { cls: 'Action_SetFaction', g: 'mind', t: ['Change side (join, turn traitor)', 'Cambiar de bando (unirse, traicionar)'], f: [['faction', 'enum:Player,Hostile,SameAsSource,Def', 'Player'], ['factionDef', 'def:FactionDef', '']] },
    { cls: 'Action_GiveAbility', g: 'mind', t: ['Give an ability', 'Dar una habilidad'], f: [['ability', 'def:AbilityDef', 'ask:ability']] },
    { cls: 'Action_CastAbility', g: 'mind', t: ['Cast an ability', 'Lanzar una habilidad'], f: [['ability', 'def:AbilityDef', 'ask:ability'], ['atOther', 'bool', 'true']] },
    { cls: 'Action_SpawnThing', g: 'world', t: ['Spawn items', 'Hacer aparecer objetos'], f: [['thing', 'def:ThingDef', 'Steel'], ['count', 'range', '1~3'], ['stuff', 'def:ThingDef', '']] },
    { cls: 'Action_MakeStatue', g: 'world', t: ['A statue of somebody appears, with their look', 'Aparece una estatua de alguien, con su aspecto'], f: [['thing', 'def:ThingDef', 'ask:statue'], ['stuff', 'def:ThingDef', ''], ['quality', 'enum:Good,Awful,Poor,Normal,Excellent,Masterwork,Legendary', 'Good']] },
    { cls: 'Action_ShowPerson', g: 'world', t: ['This statue takes the look of somebody', 'Esta estatua toma el aspecto de alguien'], f: [] },
    { cls: 'Action_SpawnPawn', g: 'world', t: ['Spawn creatures or people', 'Hacer aparecer criaturas o gente'], f: [['kind', 'def:PawnKindDef', 'Megascarab'], ['count', 'range', '1~2'], ['faction', 'enum:None,SameAsSource,Player,Hostile,Def', 'None'], ['factionDef', 'def:FactionDef', ''], ['manhunter', 'bool', '']] },
    { cls: 'Action_SpawnFilth', g: 'world', t: ['Leave filth', 'Dejar suciedad'], f: [['filth', 'def:ThingDef', 'Filth_Blood'], ['count', 'range', '1~3']] },
    { cls: 'Action_Explode', g: 'world', t: ['Explode', 'Explotar'], f: [['damage', 'def:DamageDef', 'Bomb'], ['explosionRadius', 'float', '2.9'], ['amount', 'int', '']] },
    { cls: 'Action_Incident', g: 'world', t: ['Start an event (raid, visitors...)', 'Empezar un evento (asalto, visitas...)'], f: [['incident', 'def:IncidentDef', 'RaidEnemy'], ['pointsFactor', 'float', '1']], target: false },
    { cls: 'Action_Nest', g: 'world', t: ['A living nest: make a creature, give, spread, grow, attack…', 'Un nido vivo: crear una criatura, dar, extenderse, crecer, atacar…'], f: [['what', 'enum:MakeCreature,Give,Spread,Grow,NeedCare,Care,Wake,Attack,KillCreatures', 'MakeCreature'], ['count', 'int', '1']] },
    { cls: 'Action_Gas', g: 'world', t: ['Gas cloud (smoke, toxic, rot, deadlife)', 'Nube de gas (humo, tóxico, podredumbre, polvo de muerte)'], f: [['gas', 'enum:BlindSmoke,Toxic,Rot,DeadlifeDust', 'BlindSmoke'], ['amount', 'int', '60']], target: false, radius: true },
    { cls: 'Action_DropPods', g: 'world', t: ['Drop pods (people, creatures, items)', 'Cápsulas (gente, criaturas, objetos)'], f: [['kind', 'def:PawnKindDef', 'SpaceRefugee'], ['count', 'range', '1'], ['join', 'enum:Own,Player,Hostile,Wild', 'Own'], ['manhunter', 'bool', ''], ['item', 'def:ThingDef', ''], ['itemCount', 'range', '']], target: false },
    { cls: 'Action_Skyfaller', g: 'world', t: ['Something crashes from the sky', 'Algo se estrella desde el cielo'], f: [['thing', 'def:ThingDef', 'ShipChunk'], ['skyfaller', 'def:ThingDef', ''], ['kind', 'def:PawnKindDef', ''], ['count', 'range', ''], ['join', 'enum:Hostile,Own,Player,Wild', 'Hostile'], ['manhunter', 'bool', 'true'], ['item', 'def:ThingDef', ''], ['itemCount', 'range', '']], target: false },
    { cls: 'Action_SpawnLayout', g: 'world', t: ['Build a painted place here (grid painter)', 'Construir aquí un lugar pintado (pintor de cuadrícula)'], f: [['layout', 'def:LayoutDef', '']] },
    { cls: 'Action_StartCondition', g: 'world', t: ['Start a world event (dark sky, smoke…)', 'Empezar un evento del mundo (cielo oscuro, humo…)'], f: [['condition', 'def:GameConditionDef', ''], ['days', 'range', '10~20']], target: false },
    { cls: 'Action_EndCondition', g: 'world', t: ['End a world event', 'Terminar un evento del mundo'], f: [['condition', 'def:GameConditionDef', '']], target: false },
    { cls: 'Action_ChangeColour', g: 'body', t: ['Change its colour for a while (skin, hair, or a thing)', 'Cambiar su color un tiempo (piel, pelo, o una cosa)'], f: [['color', 'color', '(0.247, 0.498, 0.851)'], ['strength', 'float', '0.7'], ['part', 'enum:Skin,Hair,Both', 'Skin'], ['hours', 'float', '6']] },
    { cls: 'Action_GunFx', g: 'tell', t: ['Show the flash, the smoke or the impact of a gun', 'Mostrar el fogonazo, el humo o el impacto de un arma'], f: [['gun', 'def:ThingDef', ''], ['moment', 'enum:Shot,Casing,Trail,Impact', 'Impact']] },
    { cls: 'Action_Film', g: 'body', t: ['Its picture moves (once, for some hours, or stands still)', 'Su imagen se mueve (una vez, unas horas, o se queda quieta)'], f: [['play', 'enum:Once,Moving,Still,Normal', 'Once'], ['hours', 'float', '1']] },
    { cls: 'Action_RotCorpse', g: 'body', t: ['The corpse rots at once (use on "dies")', 'El cadáver se pudre al momento (úsalo en "muere")'], f: [['toBones', 'bool', '']] },
    // from the psycast / gene mods (2026-12-23): summons that last, skips, pushes, resurrection, projectiles
    { cls: 'Action_Summon', g: 'world', t: ['Summon creatures for a while (they fight for you, then vanish)', 'Invocar criaturas un tiempo (luchan por ti y desaparecen)'], f: [['kind', 'def:PawnKindDef', 'Warg'], ['count', 'range', '1'], ['hours', 'float', '24'], ['forCaster', 'bool', 'true'], ['pool/entries/li[0]/source', 'enum:None,Animals,Creatures,Insects,Mechs,PeopleKinds', 'None'], ['pool/entries/li[0]/maxSize', 'text', ''], ['pool/entries/li[0]/mod', 'text', '']], target: false },
    { cls: 'Action_Teleport', g: 'world', t: ['Teleport (skip)', 'Teletransportar (salto)'], f: [['what', 'enum:SelfToTarget,TargetToSelf,TargetAway,SwapPlaces', 'SelfToTarget'], ['distance', 'float', '15']], target: false },
    { cls: 'Action_Push', g: 'body', t: ['Push away (or pull with a minus)', 'Empujar (o atraer con un menos)'], f: [['cells', 'int', '4']] },
    { cls: 'Action_Resurrect', g: 'body', t: ['Bring back to life', 'Resucitar'], f: [] },
    { cls: 'Action_Projectile', g: 'world', t: ['Launch a projectile at it', 'Lanzarle un proyectil'], f: [['projectile', 'def:ThingDef', 'Bullet_Revolver'], ['shots', 'int', '1']] },
    { cls: 'Action_Inspiration', g: 'mind', t: ['Give an inspiration', 'Dar una inspiración'], f: [['inspiration', 'def:InspirationDef', '']] },
    { cls: 'Action_Effecter', g: 'tell', t: ['Show a visual effect (effecter)', 'Mostrar un efecto visual (effecter)'], f: [['effecter', 'def:EffecterDef', 'Skip_Exit']] },
    { cls: 'Action_Replace', g: 'world', t: ['Turn into another thing', 'Convertirse en otra cosa'], f: [['thing', 'def:ThingDef', 'ChunkSlagSteel'], ['keepStack', 'bool', 'true'], ['message', 'text', '']] },
    // round V: pools, the stand helpers, any hit effect
    { cls: 'Action_Pool', g: 'world', t: ['Pick from a pool (a random hediff, gene, item, creature, power…)', 'Elegir de una bolsa (un hediff, gen, objeto, criatura, poder… al azar)'], f: [['poolDef', 'def:RMS_Template.StudioPoolDef', ''], ['picks', 'int', ''], ['severity', 'float', ''], ['equip', 'bool', 'true'], ['hours', 'float', ''], ['message', 'text', '{PAWN} got {PICK}.']] },
    { cls: 'Action_SummonWeapon', g: 'body', t: ['A weapon appears in the hands for a while', 'Aparece un arma en las manos un rato'], f: [['weapon', 'def:ThingDef', 'Gun_Revolver'], ['quality', 'enum:Normal,Awful,Poor,Good,Excellent,Masterwork,Legendary', 'Normal'], ['hours', 'float', '1']] },
    { cls: 'Action_HitEffect', g: 'body', t: ['Any hit effect (turn into gold, a delayed bomb, a field, chain lightning, repair…)', 'Cualquier efecto de golpe (convertir en oro, bomba retardada, campo, rayo en cadena, reparar…)'], f: [['effect/kind', 'enum:TurnInto,Delayed,Field,Chain,Repair,Explosion,Fire,Stun,Push,Pull,Teleport,Heal,Kill,Gas,Flash,Spawn,SpawnCreature,Hediff,Damage,Pool', 'TurnInto'], ['effect/thing', 'def:ThingDef', 'Gold'], ['effect/amount', 'float', '10'], ['effect/radius', 'float', '2'], ['effect/count', 'int', '5'], ['effect/damage', 'def:DamageDef', ''], ['effect/hediff', 'def:HediffDef', ''], ['effect/pool', 'def:RMS_Template.StudioPoolDef', '']] },
    { cls: 'Action_StartStory', g: 'world', t: ['Start a story (Stories tab)', 'Empezar una historia (pestaña Historias)'], f: [['story', 'def:RMS_Template.StoryDef', '']], target: false },
  ],
  GROUPS: { tell: ['Tell the player', 'Avisar al jugador'], body: ['Body and health', 'Cuerpo y salud'], mind: ['Mind and side', 'Mente y bando'], world: ['The world around', 'El mundo alrededor'] },

  async namespace() {
    if (StudioEventsUI.ns && StudioEventsUI.nsFor === S.project) return StudioEventsUI.ns;
    const r = await api.brain('studioEventsNs', { prefix: await Builder.prefix() });
    StudioEventsUI.ns = r.ns; StudioEventsUI.nsFor = S.project;
    return r.ns;
  },
  short(cls) { return String(cls || '').replace(/^.*\./, ''); },

  // The host element (<li Class="RMS_X.CompProperties_Events">) of the selected def, with its path.
  hostOf(kind) {
    const h = StudioEventsUI.host(kind);
    const def = BodyNodes.defElement();
    if (!def) return null;
    const list = [...def.children].find(c => c.tagName === h.list);
    if (!list) return null;
    const lis = [...list.children].filter(c => c.tagName === 'li');
    const k = lis.findIndex(li => StudioEventsUI.short(li.getAttribute('Class')) === h.cls && /^RMS_/.test(li.getAttribute('Class') || ''));
    if (k < 0) return null;
    return { el: lis[k], path: `${h.list}/li[${k}]` };
  },
  rulesOf(hostEl) {
    const rules = hostEl && [...hostEl.children].find(c => c.tagName === 'rules');
    if (!rules) return [];
    return [...rules.children].filter(c => c.tagName === 'li').map(li => {
      const get = (n) => [...li.children].find(c => c.tagName === n)?.textContent.trim();
      const acts = [...([...li.children].find(c => c.tagName === 'actions')?.children || [])].filter(c => c.tagName === 'li').map(a => {
        const vals = {};
        for (const c of a.children) vals[c.tagName] = c.textContent.trim();
        return { cls: StudioEventsUI.short(a.getAttribute('Class')), vals };
      });
      return { li, hediff: get('hediff'), condition: get('condition'), incident: get('incident'), ofHolder: get('ofHolder'), on: get('on') || 'EveryTicks', interval: get('interval'), value: get('value'), deed: get('deed'), nearWho: get('nearWho'), minQuality: get('minQuality'), maxQuality: get('maxQuality'), chance: get('chance'), cooldownTicks: get('cooldownTicks'), maxTimes: get('maxTimes'), onlyPlayer: get('onlyPlayer'), onlyHumanlike: get('onlyHumanlike'), gender: get('gender'), otherIs: get('otherIs'), otherBond: get('otherBond'), otherNeedsHediff: get('otherNeedsHediff'), otherNeedsGene: get('otherNeedsGene'), needsGene: get('needsGene'), healthBelow: get('healthBelow'), healthAbove: get('healthAbove'), setting: get('setting'), settingAtLeast: get('settingAtLeast'), button: get('button'), mode: get('mode'), actions: acts };
    });
  },

  // Adds the host (first rule) and one rule.
  async addRule(kind, d, trigger) {
    const ns = await StudioEventsUI.namespace();
    const h = StudioEventsUI.host(kind);
    const ops = [];
    let host = StudioEventsUI.hostOf(kind);
    let base = host?.path;
    if (!host) {
      ops.push({ op: 'addItem', path: h.list, cls: `${ns}.${h.cls}` });
      base = `${h.list}/li[last]`;
      if (h.gene) {
        // our gene class gives exact hooks (added, removed, died, ate); a gene with its own class is watched instead
        const gc = Builder.view.find(d.root, 'geneClass');
        const cur = gc ? (gc.present ? gc.value : gc.inherited) : null;
        if (!cur || cur === 'Gene') ops.push({ op: 'set', path: 'geneClass', value: `${ns}.Gene_Events` });
      }
    }
    ops.push({ op: 'addItem', path: `${base}/rules`, value: '' });
    ops.push({ op: 'set', path: `${base}/rules/li[last]/on`, value: trigger });
    if (trigger === 'EveryTicks') ops.push({ op: 'set', path: `${base}/rules/li[last]/interval`, value: kind === 'trait' ? '2500' : '2500' });
    if (trigger === 'SeverityReached') ops.push({ op: 'set', path: `${base}/rules/li[last]/value`, value: '0.5' });
    for (const [f, v] of StudioEventsUI.starts(trigger)) ops.push({ op: 'set', path: `${base}/rules/li[last]/${f}`, value: v });
    if (trigger === 'DidDeed') ops.push(...await BELIEF.ruleOps(ns, base));
    // the endings of a ritual (and a landing) run rules only with our worker
    const wk = { ritualOutcome: ['RitualOutcomeEffectWorker_FromQuality', 'RitualOutcomeEffectWorker_Rules'], landing: ['LandingOutcomeWorker', 'LandingOutcomeWorker_Rules'] }[kind];
    if (wk) { const cur = MORE.val(BodyNodes.defElement(), 'workerClass'); if (!cur || cur === wk[0]) ops.push({ op: 'set', path: 'workerClass', value: `${ns}.${wk[1]}` }); }
    ops.push(...StudioEventsUI.tickOps(kind, d, trigger));
    const r = await Builder.edit(ops);
    if (trigger === 'Hit') { await StudioEventsUI.hitHooks(kind, Builder.desc); await Builder.reload(); }
    await StudioEventsUI.build();
    return r;
  },
  // what a trigger needs to mean something: [field, value]
  starts(trigger) {
    if (/^Hediff(Reached|Gone)$/.test(trigger)) return [['hediff', 'BloodLoss'], ...(trigger === 'HediffReached' ? [['value', '0.5']] : [])];
    if (/^Event/.test(trigger)) return [['condition', (Overview.nodes || []).find(n => /GameConditionDef$/.test(n.kind || ''))?.defName || 'Eclipse']];
    if (trigger === 'IncidentHappens') return [['incident', 'RaidEnemy']];
    return /^Health/.test(trigger) ? [['value', '0.5']] : [];
  },
  // "When it hits": a gun's own bullet gets our bullet class; a melee weapon's attack types get twins whose
  // maneuver runs the weapon's rules after the game's normal damage (ToolCapacityDef + ManeuverDef per type).
  MANEUVER: { Cut: 'Slash', Blunt: 'Smash' },
  async hitHooks(kind, d) {
    const ns = await StudioEventsUI.namespace(), v = Builder.view, n = Builder.node;
    if (kind === 'rangedWeapon') {
      const vb = v.find(d.root, 'verbs');
      const proj = [...(vb?.children || []), ...(vb?.fromParent || [])].map(li => (li.children || []).find(x => x.name === 'defaultProjectile')?.value).find(Boolean);
      const node = proj && (Overview.nodes || []).find(m => m.defName === proj);
      if (!node) { $('stLibrary').textContent = t('se.gameBullet', { p: proj || '?' }); return false; }
      await FormView.applyToFile(node.file, proj, [{ op: 'set', path: 'thingClass', value: `${ns}.Bullet_Events` }]);
      return true;
    }
    if (kind !== 'meleeWeapon') return false;
    const P = await Builder.prefix();
    const tools = v.find(d.root, 'tools');
    const ops = [], defs = [], have = new Set((Overview.nodes || []).map(m => m.defName));
    (tools?.children || []).forEach((tool, k) => {
      const caps = (tool.children || []).find(x => x.name === 'capacities');
      for (const c of caps?.children || []) {
        const cap = c.value;
        if (!cap || cap.startsWith(P + '_Hit')) continue;
        const twin = `${P}_Hit${cap}`, man = StudioEventsUI.MANEUVER[cap] || cap;
        if (!have.has(twin)) {
          have.add(twin);
          defs.push(`  <ToolCapacityDef>\n    <defName>${twin}</defName>\n    <label>${cap.toLowerCase()}</label>\n  </ToolCapacityDef>`);
          defs.push(`  <!-- like the game's ${man}, and the weapon's "when it hits" rules run after the damage -->\n  <ManeuverDef>\n    <defName>${twin}Maneuver</defName>\n    <requiredCapacity>${twin}</requiredCapacity>\n    <verb>\n      <verbClass>${ns}.Verb_MeleeEvents</verbClass>\n      <meleeDamageDef>${cap === 'KickMaterialInEyes' ? 'Blunt' : cap}</meleeDamageDef>\n    </verb>\n    <logEntryDef>MeleeAttack</logEntryDef>\n    <combatLogRulesHit>Maneuver_${man}_MeleeHit</combatLogRulesHit>\n    <combatLogRulesDeflect>Maneuver_${man}_MeleeDeflect</combatLogRulesDeflect>\n    <combatLogRulesMiss>Maneuver_${man}_MeleeMiss</combatLogRulesMiss>\n    <combatLogRulesDodge>Maneuver_${man}_MeleeDodge</combatLogRulesDodge>\n  </ManeuverDef>`);
        }
        ops.push({ op: 'removeItem', path: `tools/li[${k}]/capacities`, value: cap }, { op: 'addItem', path: `tools/li[${k}]/capacities`, value: twin });
      }
    });
    if (defs.length) await Builder.addDefs('StudioEvents_Melee', defs);
    if (ops.length) await FormView.applyToFile(n.file, n.defName, ops);
    return true;
  },
  // Items and buildings only tick when told to: periodic and "became true" rules need tickerType.
  tickOps(kind, d, trigger) {
    if (!StudioEventsUI.host(kind).thing || StudioEventsUI.pawnKinds.includes(kind)) return [];
    if (!['EveryTicks', 'Downed', 'Fleeing', 'PawnNear', 'Enjoyed', 'HealthFalls', 'HealthRises', 'HediffReached', 'HediffGone', 'HolderHit', 'EventStarts', 'EventEnds', 'IncidentHappens', 'NightFalls', 'MorningComes'].includes(trigger)) return [];
    const tt = Builder.view.find(d.root, 'tickerType');
    const cur = tt ? (tt.present ? tt.value : tt.inherited) : null;
    return !cur || cur === 'Never' ? [{ op: 'set', path: 'tickerType', value: 'Rare' }] : [];
  },
  async build() {
    const job = Busy.start(t('busy.events'));
    try { StudioEventsUI.lastBuild = await api.brain('studioEvents', {}); }
    catch (e) { StudioEventsUI.lastBuild = { errors: [e.message] }; }
    finally { Busy.end(job); }
    return StudioEventsUI.lastBuild;
  },

  async addAction(kind, d, ruleIndex, a) {
    const ns = await StudioEventsUI.namespace();
    const host = StudioEventsUI.hostOf(kind);
    if (!host) return null;
    const base = `${host.path}/rules/li[${ruleIndex}]/actions`;
    const ops = [{ op: 'addItem', path: base, cls: `${ns}.${a.cls}` }];
    for (const [f, type, def] of a.f) {
      let v = def;
      if (String(def).startsWith('ask:')) { v = await Builder.pickDef(def.slice(4), def.slice(4)); if (!v) return null; }
      if (v !== '' && v != null) ops.push({ op: 'set', path: `${base}/li[last]/${f}`, value: v });
    }
    // sensible targets: "who ate it" for food, "the attacker" when hurt, "the target" for an ability
    const rule = StudioEventsUI.rulesOf(host.el)[ruleIndex];
    const tg = StudioEventsUI.defaultTarget(kind, rule?.on, a);
    if (tg !== 'Self' && a.target !== false) ops.push({ op: 'set', path: `${base}/li[last]/target`, value: tg });
    return Builder.edit(ops);
  },
  defaultTarget(kind, on, a) {
    if (a.target === false) return 'Self';
    if (on === 'Eaten' && kind !== 'gene') return 'Other';
    if (on === 'Cast') return a.cls === 'Action_CastAbility' ? 'Self' : 'Other';
    if (['Equipped', 'Unequipped'].includes(on)) return 'Other';
    if (['meleeWeapon', 'rangedWeapon', 'apparel'].includes(kind)) return 'Holder';
    return 'Self';
  },

  // Plain words for "Other" depending on the trigger.
  otherWord(on) {
    const k = { Damaged: 'attacker', Died: 'killer', Eaten: 'eater', Equipped: 'wearer', Unequipped: 'wearer', Cast: 'target', Added: 'giver', Hit: 'hitOne', PawnNear: 'comer', Enjoyed: 'comer', Portrayed: 'shown', PortrayedDied: 'shown', Stored: 'carrier', TakenOut: 'carrier', Sown: 'worker', Harvested: 'worker', AteLiked: 'dish', AteDisliked: 'dish', AteSame: 'dish', AteVaried: 'dish', MagazineEmpty: 'gun', OutOfAmmo: 'gun', Reloaded: 'gun', LessonDone: 'school', RoutineStarts: 'routineThing', RoutineStep: 'routineThing', RoutineDone: 'routineThing', ClassStarts: 'teacher', ClassEnds: 'teacher', AgeFilled: 'worker', AgeTaken: 'worker', Made: 'maker', Killed: 'victim', UsedOn: 'usedOn', RitualEach: 'leader', Landed: 'pilot', DidDeed: 'deedVictim' }[on] || 'other';
    return t('se.other.' + k);
  },

  render(card, d, kind) {
    const host = StudioEventsUI.hostOf(kind);
    const rules = StudioEventsUI.rulesOf(host?.el);
    const base = host?.path;
    const set = (path, v) => Builder.edit(v === '' || v == null ? [{ op: 'remove', path }] : [{ op: 'set', path, value: String(v) }]);
    rules.forEach((r, i) => {
      const rp = `${base}/rules/li[${i}]`;
      const box = el('div', 'serule'); box.dataset.rule = String(i);
      // When ...
      const head = el('div', 'sehead');
      head.appendChild(el('b', '', t('se.when')));
      const trig = el('select'); trig.dataset.key = `se#${i}#on`;
      for (const tr of StudioEventsUI.triggers(kind)) trig.appendChild(opt(tr, t('se.on.' + tr)));
      if (!StudioEventsUI.triggers(kind).includes(r.on)) trig.appendChild(opt(r.on, r.on));
      trig.value = r.on;
      trig.onchange = async () => { await Builder.edit([{ op: 'set', path: `${rp}/on`, value: trig.value }, ...StudioEventsUI.starts(trig.value).filter(([f]) => !r[f]).map(([f, v]) => ({ op: 'set', path: `${rp}/${f}`, value: v })), ...StudioEventsUI.tickOps(kind, d, trig.value)]); if (trig.value === 'Hit') { await StudioEventsUI.hitHooks(kind, Builder.desc); await Builder.reload(); } };
      head.appendChild(trig);
      const num = (val, key, ph, onCh, step) => { const x = el('input'); x.type = 'number'; x.step = step || 'any'; x.value = val ?? ''; x.placeholder = ph || ''; x.dataset.key = key; x.onchange = () => onCh(x.value.trim()); return x; };
      if (r.on === 'EveryTicks') {
        const hours = r.interval ? Math.round(+r.interval / 2500 * 100) / 100 : 1;
        head.append(el('span', 'small', t('se.every')), num(hours, `se#${i}#hours`, '1', (v) => set(`${rp}/interval`, Math.max(1, Math.round(+v * 2500))), '0.1'), el('span', 'small', t('se.hours')));
      }
      if (r.on === 'SeverityReached') head.append(el('span', 'small', t('se.reaches')), num(r.value ?? '0.5', `se#${i}#value`, '0.5', (v) => set(`${rp}/value`, v), '0.05'));
      if (r.on === 'PawnNear') {
        const who = el('select'); who.dataset.key = `se#${i}#nearWho`;
        for (const w of ['Enemy', 'Colonist', 'Person', 'Animal', 'Any']) who.appendChild(opt(w, t('se.near.' + w)));
        who.value = r.nearWho || 'Enemy'; who.onchange = () => set(`${rp}/nearWho`, who.value === 'Enemy' ? '' : who.value);
        head.append(who, el('span', 'small', t('se.within')), num(r.value ?? '5', `se#${i}#value`, '5', (v) => set(`${rp}/value`, v), '0.5'), el('span', 'small', t('se.cells')));
      }
      const pc = (def) => [num(Math.round((parseFloat(r.value) || def) * 1000) / 10, `se#${i}#percent`, '50', (v) => set(`${rp}/value`, v === '' ? '' : String(Math.round(+v * 10) / 1000)), '1'), el('span', 'small', '%')], dfi = (f, type) => { const w = StudioEventsUI.defInput(type, r[f] || '', (v) => set(`${rp}/${f}`, v)); w.dataset.key = `se#${i}#${f}`; return w; };
      if (/^Health(Falls|Rises)$/.test(r.on)) {
        if (['meleeWeapon', 'rangedWeapon', 'apparel'].includes(kind)) { const o = el('select'); o.dataset.key = `se#${i}#ofHolder`; o.append(opt('', t('se.hp.own')), opt('true', t('se.hp.holder'))); o.value = r.ofHolder === 'true' ? 'true' : ''; o.onchange = () => set(`${rp}/ofHolder`, o.value); head.append(o); }
        head.append(...pc(0.5));
      }
      if (/^Hediff(Reached|Gone)$/.test(r.on)) { head.append(dfi('hediff', 'HediffDef')); if (r.on === 'HediffReached') head.append(...pc(0.5)); }
      if (/^Event(Starts|Ends)$/.test(r.on)) head.append(dfi('condition', 'GameConditionDef'));
      if (r.on === 'IncidentHappens') head.append(dfi('incident', 'IncidentDef'));
      if (r.on === 'DidDeed') head.append(BELIEF.deedInput(r.deed, `se#${i}#deed`, (v) => set(`${rp}/deed`, v)));
      if (r.on === 'TabButton') { const bt = el('input'); bt.type = 'text'; bt.value = r.button || ''; bt.placeholder = 'Scan'; bt.title = t('se.buttonHelp'); bt.dataset.key = `se#${i}#button`; bt.style.width = '120px'; bt.onchange = () => set(`${rp}/button`, bt.value.trim()); head.append(el('span', 'small', t('se.button')), bt); }
      const rm = el('button', 'mini fdel', '×'); rm.title = t('se.removeRule'); rm.onclick = () => Builder.edit([{ op: 'remove', path: rp }]);
      head.appendChild(rm);
      box.appendChild(head);
      // conditions
      const cond = el('div', 'second small');
      const pct = r.chance != null && r.chance !== '' ? Math.round(+r.chance * 100) : 100;
      const grp = (...parts) => { const g = el('span', 'segrp'); g.append(...parts); return g; };
      cond.append(grp(t('se.chance') + ' ', num(pct, `se#${i}#chance`, '100', (v) => set(`${rp}/chance`, +v >= 100 ? '' : Math.max(0, +v) / 100), '1'), '%'));
      cond.append(grp(t('se.cooldown') + ' ', num(r.cooldownTicks ? Math.round(+r.cooldownTicks / 2500 * 100) / 100 : '', `se#${i}#cooldown`, '0', (v) => set(`${rp}/cooldownTicks`, +v > 0 ? Math.round(+v * 2500) : ''), '0.1'), ' ' + t('se.hours')));
      cond.append(grp(t('se.maxTimes') + ' ', num(r.maxTimes ?? '', `se#${i}#max`, '∞', (v) => set(`${rp}/maxTimes`, v === '' || +v < 0 ? '' : Math.round(+v)), '1')));
      const chk = (field, label) => { const l = el('label'); const c = el('input'); c.type = 'checkbox'; c.checked = /^true$/i.test(r[field] || ''); c.dataset.key = `se#${i}#${field}`; c.onchange = () => set(`${rp}/${field}`, c.checked ? 'true' : ''); l.append(c, ' ' + label); return l; };
      cond.append(chk('onlyPlayer', t('se.onlyPlayer')), chk('onlyHumanlike', t('se.onlyHumanlike')));
      // pawns: only men / women (males / females)
      if (['bodyForAll', 'animal', 'race', 'hediff', 'gene', 'trait', 'inspectTab'].includes(kind)) {
        const gs = el('select'); gs.dataset.key = `se#${i}#gender`;
        for (const g of ['', 'Male', 'Female']) gs.appendChild(opt(g, t('se.g.' + (g || 'any'))));
        gs.value = r.gender || ''; gs.onchange = () => set(`${rp}/gender`, gs.value);
        cond.append(grp(t('se.gender') + ' ', gs));
      }
      // only while a setting of the mod's settings page is on / at least a value
      {
        const sk = el('input'); sk.type = 'text'; sk.value = r.setting || ''; sk.placeholder = '—'; sk.style.width = '80px'; sk.dataset.key = `se#${i}#setting`; sk.title = t('se.settingHelp');
        sk.onchange = () => set(`${rp}/setting`, sk.value.trim());
        cond.append(grp(t('se.setting') + ' ', sk));
        if (r.setting) cond.append(grp(t('se.settingAtLeast') + ' ', num(r.settingAtLeast ?? '', `se#${i}#settingAtLeast`, '0.5', (v) => set(`${rp}/settingAtLeast`, v), '0.05')));
      }
      // units (robots): only while in a mode
      if (['building', 'item'].includes(kind)) { const md = el('input'); md.type = 'text'; md.value = r.mode || ''; md.placeholder = '—'; md.style.width = '80px'; md.dataset.key = `se#${i}#mode`; md.onchange = () => set(`${rp}/mode`, md.value.trim()); cond.append(grp(t('se.mode') + ' ', md)); }
      // quality range (things that have a quality): "made at awful or poor quality -> explode"
      if (['item', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building'].includes(kind)) {
        const Q = ['', 'Awful', 'Poor', 'Normal', 'Good', 'Excellent', 'Masterwork', 'Legendary'];
        const qs = (field) => { const s = el('select'); s.dataset.key = `se#${i}#${field}`; for (const q of Q) s.appendChild(opt(q, q ? t('se.q.' + q) : '—')); s.value = r[field] || ''; s.onchange = () => set(`${rp}/${field}`, s.value); return s; };
        cond.append(grp(t('se.quality') + ' ', qs('minQuality'), ' ' + t('se.qTo') + ' ', qs('maxQuality')));
      }
      // round V: conditions on the other one (the one killed, hit, near…) and on the holder's health
      const whole = ['hediff', 'gene', 'trait', 'race', 'animal', 'meleeWeapon', 'rangedWeapon', 'apparel', 'bodyForAll', 'ability', 'lesson'].includes(kind);
      if (whole || ['building', 'item', 'food', 'drug', 'medicine', 'plant'].includes(kind)) {
        const more = el('details', 'semore'); more.dataset.key = `se#${i}#more`;
        if (r.otherIs || r.otherBond || r.otherNeedsHediff || r.otherNeedsGene || r.needsGene || r.healthBelow || r.healthAbove) more.open = true;
        more.appendChild(el('summary', 'small', t('se.moreCond')));
        const oi = el('select'); oi.dataset.key = `se#${i}#otherIs`;
        for (const w of ['Any', 'Colonist', 'Enemy', 'Person', 'Animal']) oi.appendChild(opt(w, t('se.near.' + w)));
        oi.value = r.otherIs || 'Any'; oi.onchange = () => set(`${rp}/otherIs`, oi.value === 'Any' ? '' : oi.value);
        const bond = el('select'); bond.dataset.key = `se#${i}#otherBond`; for (const w of ['Any', 'Same', 'Lover', 'Family', 'Friend', 'Rival']) bond.appendChild(opt(w, t('se.bond.' + w))); bond.value = r.otherBond || 'Any'; bond.onchange = () => set(`${rp}/otherBond`, bond.value === 'Any' ? '' : bond.value);
        const dIn = (field, type) => { const w = StudioEventsUI.defInput(type, r[field] || '', (v) => set(`${rp}/${field}`, v)); w.dataset.key = `se#${i}#${field}`; return w; };
        const pctIn = (field) => num(r[field] ? Math.round(+r[field] * 100) : '', `se#${i}#${field}`, '—', (v) => set(`${rp}/${field}`, v === '' ? '' : Math.max(0, +v) / 100), '1');
        more.append(grp(StudioEventsUI.otherWord(r.on) + ' ' + t('se.otherIs') + ' ', oi), grp(t('se.otherHediff') + ' ', dIn('otherNeedsHediff', 'HediffDef')), grp(t('se.otherGene') + ' ', dIn('otherNeedsGene', 'GeneDef')), grp(t(kind === 'building' && window.BUILD_SPECIALS?.portrait?.has() ? 'se.bondShown' : 'se.bond') + ' ', bond));
        if (whole) more.append(          grp(t('se.needsGene') + ' ', dIn('needsGene', 'GeneDef')), grp(t('se.healthBelow') + ' ', pctIn('healthBelow'), '%'), grp(t('se.healthAbove') + ' ', pctIn('healthAbove'), '%'));
        cond.appendChild(more);
      }
      box.appendChild(cond);
      // about the thing itself (night, damaged, without power, how many live in its nest…)
      if (typeof TINT !== 'undefined' && !TINT.CREATURES.includes(kind) && StudioEventsUI.hostOf(kind) && ['item', 'food', 'drug', 'medicine', 'meleeWeapon', 'rangedWeapon', 'apparel', 'building', 'plant'].includes(kind)) { const w = el('div', 'second small'); w.append(el('span', '', TINT.tx(['and only if:', 'y solo si:']))); TINT.conds(w, WhenUI.child(r.li, 'when'), `${rp}/when`, `se#${i}#when`, kind, `${String(r.li.parentElement?.parentElement?.getAttribute('Class') || '').replace(/\.[^.]*$/, '')}.StudioThingWhen`); box.appendChild(w); }
      // about the person or animal (hour, mood, a gene, a world event…)
      if (['animal', 'race', 'hediff', 'gene', 'trait', 'ability'].includes(kind) && StudioEventsUI.hostOf(kind)) { const w = el('div', 'second small'); w.append(el('span', '', TINT.tx(['and only if:', 'y solo si:']))); WhenUI.editor(w, WhenUI.child(r.li, 'when'), `${rp}/when`, `se#${i}#when`, `${String(r.li.parentElement?.parentElement?.getAttribute('Class') || '').replace(/\.[^.]*$/, '')}.StudioWhen`); box.appendChild(w); }
      // ... do
      box.appendChild(el('div', 'sedo', t('se.do')));
      r.actions.forEach((a, j) => box.appendChild(StudioEventsUI.actionRow(kind, r, i, a, j, `${rp}/actions/li[${j}]`, set)));
      const addA = el('button', 'mini', t('se.addAction')); addA.dataset.key = `se#${i}#addAction`;
      addA.onclick = () => StudioEventsUI.actionMenu(addA, kind, d, i);
      box.appendChild(addA);
      card.appendChild(box);
    });
    // a new rule
    const add = el('div', 'seadd');
    const sel = el('select'); sel.dataset.key = 'se#newTrigger';
    for (const tr of StudioEventsUI.triggers(kind)) sel.appendChild(opt(tr, t('se.on.' + tr)));
    const b = el('button', 'mini', t('se.addRule')); b.dataset.key = 'se#addRule';
    b.onclick = () => StudioEventsUI.addRule(kind, d, sel.value);
    add.append(el('span', 'small', t('se.when')), sel, b);
    card.appendChild(add);
    // hediffs: the game's own death at 100%, and the immunity race the "immunity" trigger needs
    if (kind === 'hediff' && rules.some(r => r.on === 'SeverityFull')) {
      const ln = Builder.view.find(d.root, 'lethalSeverity');
      const eff = ln ? +(ln.present ? ln.value : ln.inherited ?? -1) : -1;
      const l = el('label', 'small selethal'); const c = el('input'); c.type = 'checkbox'; c.checked = eff > 0; c.dataset.key = 'se#lethal';
      c.onchange = () => Builder.edit([c.checked ? { op: 'set', path: 'lethalSeverity', value: '1' } : (ln?.inherited != null && +ln.inherited > 0 ? { op: 'set', path: 'lethalSeverity', value: '-1' } : { op: 'remove', path: 'lethalSeverity' })]);
      l.append(c, ' ' + t('se.lethal'));
      card.appendChild(l);
    }
    if (kind === 'hediff' && rules.some(r => r.on === 'ImmunityFull') && !Builder.compItem({ comp: 'HediffCompProperties_Immunizable' }, d)) {
      const w = el('div', 'small bad', t('se.needImmunity') + ' ');
      const ib = el('button', 'mini', t('se.addImmunity')); ib.dataset.key = 'se#addImmunity';
      ib.onclick = () => Builder.addCap(window.BUILD_CAPS.find(x => x.id === 'hImmunity'), d);
      w.appendChild(ib); card.appendChild(w);
    }
    const lb = StudioEventsUI.lastBuild;
    if (host && lb && (lb.errors || []).length) card.appendChild(el('div', 'small bad', t('se.buildFailed', { e: lb.errors.join(' | ').slice(0, 300) })));
    card.appendChild(el('div', 'small dim', t('se.help')));
  },

  actionRow(kind, r, i, a, j, ap, set) {
    const spec = StudioEventsUI.ACTIONS.find(x => x.cls === a.cls) || { cls: a.cls, t: [a.cls, a.cls], f: Object.keys(a.vals).filter(k => k !== 'target' && k !== 'radius' && k !== 'chance').map(k => [k, 'text', '']) };
    const row = el('div', 'seaction'); row.dataset.action = String(j);
    const top = el('div', 'seatop');
    top.appendChild(el('b', '', Builder.tx(spec.t)));
    if (spec.target !== false) {
      const tg = el('select'); tg.dataset.key = `se#${i}#${j}#target`;
      for (const x of StudioEventsUI.TARGETS) tg.appendChild(opt(x, x === 'Other' ? StudioEventsUI.otherWord(r.on) : t('se.target.' + x)));
      tg.value = a.vals.target || 'Self';
      tg.onchange = () => set(`${ap}/target`, tg.value === 'Self' ? '' : tg.value);
      top.append(el('span', 'small', ' ' + t('se.to') + ' '), tg);
    }
    const x = el('button', 'mini fdel', '×'); x.onclick = () => Builder.edit([{ op: 'remove', path: ap }]);
    top.appendChild(x);
    row.appendChild(top);
    for (const [f, type] of spec.f) row.appendChild(StudioEventsUI.fieldRow(f, type, a.vals[f], `${ap}/${f}`, set, `se#${i}#${j}#${f}`));
    // a pool written inside this action (not one of the mod's named pools): shown and changed right here
    if (a.cls === 'Action_Pool') {
      const own = BodyNodes.at(ap + '/pool'), key = `se#${i}#${j}#pool`;
      if (own && !a.vals.poolDef) {
        const box = el('div', 'bsub'); box.dataset.key = key;
        const hd = el('div', 'small', '🎲 ' + t('se.ownPool') + ' ');
        const rm = el('button', 'mini fdel', '×'); rm.dataset.key = key + '#del'; rm.onclick = () => Builder.edit([{ op: 'remove', path: ap + '/pool' }]);
        hd.appendChild(rm); box.appendChild(hd);
        POOLUI.editor(box, own, ap + '/pool/', key);
        row.appendChild(box);
      } else if (!a.vals.poolDef) {
        const mk = el('button', 'mini', t('se.addOwnPool')); mk.dataset.key = key + '#make';
        mk.onclick = () => Builder.edit([{ op: 'addItem', path: ap + '/pool/entries', value: '' }, { op: 'set', path: ap + '/pool/entries/li[last]/def', value: 'Steel' }]);
        row.appendChild(mk);
      }
    }
    // how far (nearby targets, gas clouds), and how much it grows every day since the thing appeared
    if (/^Nearby/.test(a.vals.target || '') || spec.radius) row.appendChild(StudioEventsUI.radiusRow(a, i, j, ap, set));
    // wait before this step (a rule can be a chain: "flash, then 2 seconds later explode")
    const wr = el('div', 'sefield');
    const wi = el('input'); wi.type = 'number'; wi.step = '0.5'; wi.min = '0'; wi.style.width = '64px'; wi.dataset.key = `se#${i}#${j}#delay`;
    wi.value = a.vals.delayTicks ? Math.round(+a.vals.delayTicks / 60 * 10) / 10 : '';
    wi.placeholder = '0';
    wi.onchange = () => set(`${ap}/delayTicks`, +wi.value > 0 ? Math.round(+wi.value * 60) : '');
    wr.append(el('span', 'small selab', t('se.wait')), wi, el('span', 'small', t('se.seconds')));
    row.appendChild(wr);
    return row;
  },
  radiusRow(a, i, j, ap, set) {
    const r = el('div', 'sefield');
    const num = (f, def, key) => { const x = el('input'); x.type = 'number'; x.step = '0.5'; x.value = a.vals[f] ?? def; x.dataset.key = `se#${i}#${j}#${key}`; x.style.width = '58px'; x.onchange = () => set(`${ap}/${f}`, x.value === '' || (f !== 'radius' && +x.value === 0) ? '' : x.value); return x; };
    r.append(el('span', 'small selab', t('se.radius')), num('radius', '6', 'radius'), el('span', 'small', t('se.growsPerDay')), num('radiusPerDay', '', 'perDay'), el('span', 'small', t('se.upTo')), num('maxRadius', '', 'max'));
    return r;
  },

  fieldRow(f, type, val, path, set, key) {
    const r = el('div', 'sefield');
    r.appendChild(el('span', 'small selab', t('se.f.' + f) !== 'se.f.' + f ? t('se.f.' + f) : f));
    let w;
    if (type === 'bool') {
      w = el('input'); w.type = 'checkbox'; w.checked = /^true$/i.test(val || '');
      w.onchange = () => set(path, w.checked ? 'true' : 'false');
    } else if (type.startsWith('enum:')) {
      w = el('select');
      for (const o of type.slice(5).split(',')) w.appendChild(opt(o, t('se.enum.' + o) !== 'se.enum.' + o ? t('se.enum.' + o) : o));
      w.value = val || type.slice(5).split(',')[0];
      w.onchange = () => set(path, w.value);
    } else if (type === 'color') {
      w = TINT.input(TINT.hex(val), key, (v) => set(path, TINT.out(v)));
    } else if (type.startsWith('def:')) {
      w = StudioEventsUI.defInput(type.slice(4), val, (v) => set(path, v));
    } else {
      w = el('input'); w.type = 'text'; w.value = val ?? '';
      if (type === 'text') w.className = 'setext';
      w.onchange = () => set(path, w.value.trim());
    }
    w.dataset.key = key;
    r.appendChild(w);
    return r;
  },
  // A def box with suggestions from the game, the mods and the project (and "+ New" for hediffs, thoughts, abilities).
  defInput(type, val, onCh) {
    const wrap = el('span', 'sedef');
    const x = el('input'); x.type = 'text'; x.value = val || '';
    const id = 'sedl' + Math.random().toString(36).slice(2, 8);
    const dl = el('datalist'); dl.id = id; x.setAttribute('list', id);
    let timer = null;
    const fill = async () => {
      try {
        const list = await api.brain('defOptions', { type, query: x.value.trim(), limit: 80 });
        dl.innerHTML = '';
        for (const o of list || []) dl.appendChild(opt(o.defName, o.label ? o.label + ' (' + o.defName + ')' : o.defName));
      } catch (e) { }
    };
    x.onfocus = fill; x.oninput = () => { clearTimeout(timer); timer = setTimeout(fill, 250); };
    x.onchange = () => onCh(x.value.trim());
    wrap.append(x, dl);
    const what = { HediffDef: 'hediff', ThoughtDef: 'thought', AbilityDef: 'ability' }[type];
    if (what) {
      const b = el('button', 'mini', '…'); b.title = t('se.pickOrNew');
      b.onclick = async () => { const v = await Builder.pickDef(what, what); if (v) onCh(v); };
      wrap.appendChild(b);
    }
    // make dataset.key land on the input (tests and the form's focus keeping)
    Object.defineProperty(wrap, 'dataset', { get: () => x.dataset });
    return wrap;
  },

  actionMenu(anchor, kind, d, ruleIndex) {
    Builder.closeMenus();
    const m = el('div', 'bmenu secmenu'); m.id = 'seMenu';
    const search = el('input', 'bmsearch'); search.type = 'text'; search.placeholder = t('bld.search');
    const list = el('div');
    m.append(search, list);
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      list.innerHTML = '';
      for (const [g, gt] of Object.entries(StudioEventsUI.GROUPS)) {
        const items = StudioEventsUI.ACTIONS.filter(a => a.g === g && (!q || (Builder.tx(a.t) + ' ' + a.cls).toLowerCase().includes(q)));
        if (!items.length) continue;
        list.appendChild(el('div', 'bpgroup', Builder.tx(gt)));
        for (const a of items) {
          const it = el('div', 'bmitem', Builder.tx(a.t)); it.dataset.action = a.cls;
          it.onclick = () => { m.remove(); StudioEventsUI.addAction(kind, d, ruleIndex, a); };
          list.appendChild(it);
        }
      }
    };
    search.oninput = draw; draw();
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.min(r.left, window.innerWidth - 330) + 'px'; m.style.top = Math.min(r.bottom + 2, window.innerHeight - 420) + 'px';
    setTimeout(() => { search.focus(); document.addEventListener('mousedown', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', close); } }); }, 0);
    return m;
  },
};
