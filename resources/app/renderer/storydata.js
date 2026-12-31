// Ready-made stories for the Stories node editor. Each node: cls, id, x, y, f (fields), next (outputs in order),
// options (choice buttons), actions (Studio Events actions). tx([en, es]) picks the window's language.
'use strict';
(() => {
  const N = (cls, id, x, y, f, next, extra) => Object.assign({ cls, id, x, y, f: f || {}, next: next || [], options: [], actions: [] }, extra || {});
  const O = (text, silver) => ({ text, silver: silver || '', needsRole: '' });
  const A = (cls, vals) => ({ cls, vals });
  window.STORY_TEMPLATES = [
    { id: 'empty', t: ['Empty story', 'Historia vacía'], d: ['A letter and the end: start from here.', 'Una carta y el fin: empieza desde aquí.'], label: ['new story', 'historia nueva'],
      nodes: (tx) => [
        N('Node_Message', 'n1', 0, 0, { label: tx(['Something happens', 'Pasa algo']), text: tx(['Write what happens.', 'Escribe lo que pasa.']) }, ['n2']),
        N('Node_End', 'n2', 300, 0, { success: 'true' }),
      ] },
    // B4: like the game's creepjoiners - a stranger with a secret that shows up days later
    { id: 'stranger', t: ['A stranger with a secret', 'Un extraño con un secreto'], d: ['Someone arrives and asks to join. Days later their secret shows: a gift or a curse.', 'Alguien llega y pide unirse. Días después se ve su secreto: un don o una maldición.'], label: ['the stranger', 'el extraño'],
      nodes: (tx) => [
        N('Node_Person', 'n1', 0, 0, { role: 'stranger', kind: 'Villager', join: 'Visit', arrive: 'WalkIn', stayDays: '2' }, ['n2', 'n12']),
        N('Node_Message', 'n2', 260, 0, { label: tx(['A stranger', 'Un extraño']), text: tx(['{stranger} has come to the colony and wants to talk to someone. Right-click them with a colonist.', '{stranger} ha llegado a la colonia y quiere hablar con alguien. Haz clic derecho en esa persona con un colono.']), role: 'stranger' }, ['n3']),
        N('Node_Talk', 'n3', 520, 0, { role: 'stranger', title: '{stranger}', text: tx(['"Let me stay with you. I work hard... but please, never ask about my past."', '"Dejadme quedarme con vosotros. Trabajo duro... pero no preguntéis nunca por mi pasado."']), timeoutDays: '2' }, ['n4', 'n11', 'n11'],
          { options: [O(tx(['Welcome to the colony.', 'Bienvenido a la colonia.'])), O(tx(['Sorry, we cannot take you.', 'Lo siento, no podemos acogerte.']))] }),
        N('Node_Do', 'n4', 800, -80, { role: 'stranger' }, ['n5'], { actions: [A('Action_SetFaction', { faction: 'Player' })] }),
        N('Node_Wait', 'n5', 1060, -80, { hours: '120~240' }, ['n6']),
        N('Node_Check', 'n6', 1320, -80, { check: 'Chance', chance: '0.5' }, ['n7', 'n9']),
        N('Node_Do', 'n7', 1580, -200, { role: 'stranger' }, ['n8'], { actions: [A('Action_Transform', { kind: 'Warg', keepName: 'true', keepFaction: 'false', message: tx(['{PAWN} screams and turns into a beast!', '¡{PAWN} grita y se convierte en una bestia!']) })] }),
        N('Node_End', 'n8', 1840, -200, { success: 'false', label: tx(['The curse', 'La maldición']), text: tx(['That was the secret: a curse in the blood.', 'Ese era el secreto: una maldición en la sangre.']) }),
        N('Node_Do', 'n9', 1580, 40, { role: 'stranger' }, ['n10'], { actions: [A('Action_Heal', { diseasesToo: 'true' }), A('Action_Thought', { thought: 'AteFineMeal' })] }),
        N('Node_End', 'n10', 1840, 40, { success: 'true', label: tx(['The gift', 'El don']), text: tx(['{stranger} was a famous healer once. They will keep the colony healthy.', '{stranger} fue una curandera famosa. Mantendrá sana la colonia.']) }),
        N('Node_Leave', 'n11', 800, 140, { role: 'stranger' }, ['n12']),
        N('Node_End', 'n12', 1060, 140, { success: 'true' }),
      ] },
    // R1: a quest with a place on the world map, a monster, a reward, and a failure that is not the end
    { id: 'hunt', t: ['Monster hunt (a quest)', 'Caza del monstruo (una misión)'], d: ['A lair appears on the world map. Kill the monster: visitors bring thanks. Fail: it comes to the colony.', 'Aparece una guarida en el mapa del mundo. Mata al monstruo: llegan visitas a dar las gracias. Si fallas: viene a la colonia.'], label: ['monster hunt', 'caza del monstruo'],
      nodes: (tx) => [
        N('Node_Choice', 'n1', 0, 0, { title: tx(['Hunters ask for help', 'Unos cazadores piden ayuda']), text: tx(['A monster has made its lair a few days away. The hunters will pay you if you kill it.', 'Un monstruo ha hecho su guarida a pocos días de aquí. Los cazadores os pagarán si lo matáis.']) }, ['n2', 'n9'],
          { options: [O(tx(['We will hunt it.', 'Lo cazaremos.'])), O(tx(['Not our problem.', 'No es asunto nuestro.']))] }),
        N('Node_Place', 'n2', 280, -60, { place: 'lair', sitePart: 'Manhunters', label: tx(['Monster lair', 'Guarida del monstruo']), text: tx(['The lair is marked on the world map. Send a caravan.', 'La guarida está marcada en el mapa del mundo. Envía una caravana.']), minTiles: '2', maxTiles: '6', threatPoints: '200', monster: 'Megasloth', monsterRole: 'monster', item: 'Gold', itemCount: '40' }, ['n3', 'n9']),
        N('Node_Check', 'n3', 560, -60, { check: 'RoleDead', role: 'monster', wait: 'true', timeoutHours: '360' }, ['n4', 'n6']),
        N('Node_Message', 'n4', 840, -160, { label: tx(['The monster is dead', 'El monstruo ha muerto']), text: tx(['The hunters will come to thank you.', 'Los cazadores vendrán a daros las gracias.']) }, ['n5']),
        N('Node_Incident', 'n5', 1100, -160, { incident: 'VisitorGroup', pointsFactor: '1' }, ['n10', 'n10']),
        N('Node_Message', 'n6', 840, 40, { label: tx(['The monster lives', 'El monstruo vive']), text: tx(['You did not kill it in time. Now it is coming for you.', 'No lo matasteis a tiempo. Ahora viene a por vosotros.']) }, ['n7']),
        N('Node_Do', 'n7', 1100, 40, {}, ['n8'], { actions: [A('Action_SpawnPawn', { kind: 'Megasloth', count: '1~2', manhunter: 'true' })] }),
        N('Node_End', 'n8', 1360, 40, { success: 'false' }),
        N('Node_End', 'n9', 280, 160, { success: 'true' }),
        N('Node_End', 'n10', 1360, -160, { success: 'true', label: tx(['Quest done', 'Misión cumplida']), text: tx(['The hunters left gifts.', 'Los cazadores dejaron regalos.']) }),
      ] },
    // S5: crashes and drop pods in a story
    { id: 'skyfall', t: ['Something falls from the sky', 'Algo cae del cielo'], d: ['A ship chunk crashes with creatures inside. Kill them all and survivors arrive in drop pods asking to join.', 'Un trozo de nave se estrella con criaturas dentro. Mátalas a todas y llegan supervivientes en cápsulas pidiendo unirse.'], label: ['falling ship', 'nave que cae'],
      nodes: (tx) => [
        N('Node_Message', 'n1', 0, 0, { label: tx(['A ship is falling!', '¡Cae una nave!']), text: tx(['Something huge is falling from orbit, and something is moving inside it.', 'Algo enorme cae desde la órbita, y algo se mueve dentro.']), letter: 'ThreatBig' }, ['n2']),
        N('Node_Do', 'n2', 260, 0, {}, ['n3'], { actions: [A('Action_Skyfaller', { thing: 'ShipChunk', kind: 'Megaspider', count: '2~3', join: 'Hostile', manhunter: 'true', item: 'ComponentSpacer', itemCount: '2' })] }),
        N('Node_Wait', 'n3', 520, 0, { hours: '24~48' }, ['n4']),
        N('Node_Do', 'n4', 780, 0, {}, ['n5'], { actions: [A('Action_DropPods', { kind: 'SpaceRefugee', count: '1~2', join: 'Own', item: 'MedicineIndustrial', itemCount: '3' })] }),
        N('Node_Message', 'n5', 1040, 0, { label: tx(['Survivors', 'Supervivientes']), text: tx(['Survivors of the crash have landed in drop pods. Talk to them: they may want to join.', 'Los supervivientes del choque han aterrizado en cápsulas. Habla con ellos: quizá quieran unirse.']) }, ['n6']),
        N('Node_End', 'n6', 1300, 0, { success: 'true' }),
      ] },
    { id: 'outbreak', t: ['A strange illness', 'Una enfermedad extraña'], d: ['A colonist falls ill. If they survive the week, they come back stronger.', 'Un colono enferma. Si sobrevive una semana, vuelve más fuerte.'], label: ['strange illness', 'enfermedad extraña'],
      nodes: (tx) => [
        N('Node_SetRole', 'n1', 0, 0, { role: 'patient', pick: 'RandomColonist' }, ['n2', 'n7']),
        N('Node_Do', 'n2', 260, 0, { role: 'patient' }, ['n3'], { actions: [A('Action_GiveHediff', { hediff: 'Flu', severity: '0.3' })] }),
        N('Node_Message', 'n3', 520, 0, { label: tx(['A strange illness', 'Una enfermedad extraña']), text: tx(['{patient} is burning with fever.', '{patient} arde de fiebre.']), role: 'patient' }, ['n4']),
        N('Node_Check', 'n4', 780, 0, { check: 'RoleDead', role: 'patient', wait: 'true', timeoutHours: '168' }, ['n7', 'n5']),
        N('Node_Do', 'n5', 1040, 80, { role: 'patient' }, ['n6'], { actions: [A('Action_Need', { need: 'Mood', amount: '0.3' })] }),
        N('Node_End', 'n6', 1300, 80, { success: 'true', text: tx(['{patient} survived and feels stronger than ever.', '{patient} sobrevivió y se siente más fuerte que nunca.']) }),
        N('Node_End', 'n7', 1040, -80, { success: 'false' }),
      ] },
  ];
})();
