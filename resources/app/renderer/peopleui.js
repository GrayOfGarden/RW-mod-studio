    { id: 'names', cat: 'story', icon: '🔤', t: ['Name generator (for people, factions, places)', 'Generador de nombres (personas, facciones, lugares)'],
      d: ['Makes names from parts: "[first] of [place]" with lists for each part. Factions, people kinds and places can use it.', 'Crea nombres a partir de partes: "[first] de [place]" con listas para cada parte. Facciones, tipos de personas y lugares pueden usarlo.'],
      label: ['amber names', 'nombres ámbar'], file: 'Names', xml: [`  <RulePackDef>
    <defName>{P}_{N}</defName>
    <rulePack>
      <rulesStrings>
        <li>r_name->[first] of [place]</li>
        <li>r_name->[first] [last]</li>
        <li>first->Amber</li>
        <li>first->Ash</li>
        <li>first->Cinder</li>
        <li>last->Vale</li>
        <li>last->Stone</li>
        <li>place->the Dunes</li>
        <li>place->the Long Road</li>
      </rulesStrings>
    </rulePack>
  </RulePackDef>`] },
    // ---- people ----
    P('humanRace', 'people', '🧑', 'ThingDef', 'Human', 'Humanlike race (starts like Human, no extra mod)', 'Raza humanoide (empieza como Humano, sin mod extra)', ['amberfolk', 'gente ámbar'], 'Races'),
    C('mentalBreakCopy', 'people', '😡', 'MentalBreakDef', 'Mental break', 'Crisis mental', ['amber rage', 'furia ámbar'], 'Minds'),
    C('mentalStateCopy', 'people', '🌀', 'MentalStateDef', 'Mental state (what the pawn does in it)', 'Estado mental (lo que hace el personaje)', ['amber daze', 'aturdimiento ámbar'], 'Minds'),
    C('inspirationCopy', 'people', '💡', 'InspirationDef', 'Inspiration', 'Inspiración', ['amber idea', 'idea ámbar'], 'Minds'),
    C('interactionCopy', 'people', '💬', 'InteractionDef', 'Social interaction', 'Interacción social', ['amber talk', 'charla ámbar'], 'Minds'),
    C('relationCopy', 'people', '❤', 'PawnRelationDef', 'Relation between pawns', 'Relación entre personajes', ['amber bond', 'vínculo ámbar'], 'Minds'),
    { id: 'joyKind', cat: 'people', icon: '🎲', t: ['Recreation kind (a new kind of joy)', 'Tipo de diversión (una nueva)'], d: ['A kind of recreation (like social or meditative): joy buildings and activities give it; pawns need variety.', 'Un tipo de diversión (como social o meditativa): la dan edificios y actividades; los personajes necesitan variedad.'],
      label: ['tinkering', 'cacharreo'], file: 'Joy', xml: [`  <JoyKindDef>
    <defName>{P}_{N}</defName>
    <label>{L}</label>
  </JoyKindDef>`] },
    C('joyGiverCopy', 'people', '🎳', 'JoyGiverDef', 'Recreation activity (how pawns get joy)', 'Actividad de diversión (cómo se divierten)', ['amber game', 'juego ámbar'], 'Joy'),
    { id: 'workType', cat: 'people', icon: '🛠', t: ['Work type (a new column in the Work tab)', 'Tipo de trabajo (una columna nueva en Trabajo)'], d: ['A new kind of work pawns can be set to do, with its skill; bills of a bench are done under it.', 'Un nuevo tipo de trabajo que se puede asignar, con su habilidad; los encargos de una mesa se hacen con él.'],
      label: ['tinkering', 'cacharreo'], file: 'Work', xml: [`  <WorkTypeDef>
    <defName>{P}_{N}</defName>
    <labelShort>{L}</labelShort>
    <pawnLabel>tinkerer</pawnLabel>
    <gerundLabel>{L}</gerundLabel>
    <description>{D}</description>
    <verb>Tinker</verb>
    <naturalPriority>480</naturalPriority>
    <relevantSkills>
      <li>Crafting</li>
    </relevantSkills>
    <workTags>
      <li>ManualSkilled</li>
      <li>Crafting</li>
    </workTags>
  </WorkTypeDef>`, `  <WorkGiverDef>
    <defName>{P}_{N}Bills</defName>
    <label>do bills ({L})</label>
    <giverClass>WorkGiver_DoBill</giverClass>
    <workType>{P}_{N}</workType>
    <priorityInType>50</priorityInType>
    <fixedBillGiverDefs>
      <li>CraftingSpot</li>
    </fixedBillGiverDefs>
    <verb>work</verb>
    <gerund>working at</gerund>
    <requiredCapacities>
      <li>Manipulation</li>
    </requiredCapacities>
    <prioritizeSustains>true</prioritizeSustains>
  </WorkGiverDef>`] },
    C('workGiverCopy', 'people', '🧹', 'WorkGiverDef', 'Work giver (a job of a work type)', 'Dador de trabajo (una tarea de un tipo de trabajo)', ['amber chore', 'tarea ámbar'], 'Work'),
    C('headTypeCopy', 'people', '🙂', 'HeadTypeDef', 'Head type (head shape)', 'Tipo de cabeza (forma)', ['amber head', 'cabeza ámbar'], 'Looks'),
    C('bodyTypeCopy', 'people', '🧍', 'BodyTypeDef', 'Body type (thin, fat, hulk…)', 'Tipo de cuerpo (delgado, gordo, fornido…)', ['amber body', 'cuerpo ámbar'], 'Looks'),
    C('furCopy', 'people', '🐻', 'FurDef', 'Fur (Biotech)', 'Pelaje (Biotech)', ['amber fur', 'pelaje ámbar'], 'Looks'),
    C('lifeStageCopy', 'people', '🐣', 'LifeStageDef', 'Life stage (baby, adult…)', 'Etapa de vida (cría, adulto…)', ['amber stage', 'etapa ámbar'], 'Looks'),
    C('trainableCopy', 'people', '🐕', 'TrainableDef', 'Animal training', 'Entrenamiento de animales', ['amber trick', 'truco ámbar'], 'Animals'),
    C('roomRoleCopy', 'people', '🏠', 'RoomRoleDef', 'Room type (bedroom, hospital…)', 'Tipo de habitación (dormitorio, hospital…)', ['amber hall', 'salón ámbar'], 'Rooms'),
    C('xenotypeCopy', 'people', '🧬', 'XenotypeDef', 'Xenotype', 'Xenotipo', ['my xenotype', 'mi xenotipo'], 'Genes'),
    C('geneCopy', 'people', '🧬', 'GeneDef', 'Gene', 'Gen', ['my gene', 'mi gen'], 'Genes'),
    C('memeCopy', 'people', '☯', 'MemeDef', 'Meme (Ideology)', 'Meme (Ideology)', ['amber meme', 'meme ámbar'], 'Ideology'),
    C('preceptCopy', 'people', '📏', 'PreceptDef', 'Precept (Ideology)', 'Precepto (Ideology)', ['amber precept', 'precepto ámbar'], 'Ideology'),
    C('ritualCopy', 'people', '🕯', 'RitualPatternDef', 'Ritual (Ideology)', 'Ritual (Ideology)', ['amber rite', 'rito ámbar'], 'Ideology'),
    C('styleCopy', 'people', '🎨', 'StyleCategoryDef', 'Style (Ideology)', 'Estilo (Ideology)', ['amber style', 'estilo ámbar'], 'Ideology'),
    C('royalTitleCopy', 'people', '👑', 'RoyalTitleDef', 'Royal title (Royalty)', 'Título noble (Royalty)', ['amber knight', 'caballero ámbar'], 'Royalty'),
    C('permitCopy', 'people', '📯', 'RoyalTitlePermitDef', 'Royal permit (Royalty)', 'Permiso real (Royalty)', ['amber permit', 'permiso ámbar'], 'Royalty'),
    C('bossgroupCopy', 'people', '🤖', 'BossgroupDef', 'Boss group (Biotech)', 'Grupo jefe (Biotech)', ['amber boss', 'jefe ámbar'], 'Biotech'),
    C('creepFormCopy', 'people', '🕴', 'CreepJoinerFormKindDef', 'Creepjoiner form (Anomaly)', 'Forma de creepjoiner (Anomaly)', ['amber stranger', 'extraño ámbar'], 'Anomaly'),
    C('creepBenefitCopy', 'people', '🎁', 'CreepJoinerBenefitDef', 'Creepjoiner benefit (Anomaly)', 'Ventaja de creepjoiner (Anomaly)', ['amber gift', 'don ámbar'], 'Anomaly'),
    C('creepDownsideCopy', 'people', '⚠', 'CreepJoinerDownsideDef', 'Creepjoiner downside (Anomaly)', 'Desventaja de creepjoiner (Anomaly)', ['amber curse', 'maldición ámbar'], 'Anomaly'),
    Object.assign(C('codexCopy', 'people', '📔', 'EntityCodexEntryDef', 'Entity codex entry (Anomaly)', 'Entrada del códice (Anomaly)', ['amber entity', 'entidad ámbar'], 'Anomaly'),
      { clean: (x) => x.replace(/\s*<(linkedThings|linkedIncidents|discoveredResearchProjects)>[\s\S]*?<\/\1>/g, '') }),   // one entry per creature: links start empty
  );
}

