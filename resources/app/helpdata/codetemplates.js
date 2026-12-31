// The templates of the C# tab: small whole classes that work as they are, with a note on almost every line.
// «English¦Español» in the code becomes the person's language. {N} = the name of the class, {NS} = the namespace, {P} = the prefix of the defs.
// attach: what kind of thing the class is put on ("thing", "building", "hediff", "gene", "ability"); xml: the defs it needs; steps: how it works, in order.
'use strict';

window.CODE_TEMPLATES = [
  {
    id: 'comp', icon: '🧩', t: ['A part for a thing (comp)', 'Una parte para una cosa (comp)'], ex: ['Warmer', 'Calentador'],
    d: ['Something a thing does by itself: every so often, with a button, with a text in its panel. It can be put on any item, weapon, building or animal.', 'Algo que una cosa hace sola: cada cierto tiempo, con un botón, con un texto en su panel. Se puede poner en cualquier objeto, arma, edificio o animal.'],
    attach: 'thing', cls: 'CompProperties_{N}', main: 'Comp{N}', tick: true,
    code: `using System.Collections.Generic;   // «lists, and IEnumerable (several answers one after another)¦listas, e IEnumerable (varias respuestas una detrás de otra)»
using RimWorld;                     // «most of the game: factions, needs, messages...¦casi todo el juego: facciones, necesidades, mensajes...»
using UnityEngine;                  // «colours, pictures, sizes¦colores, imágenes, tamaños»
using Verse;                        // «the base of the game: things, maps, people, defs¦la base del juego: cosas, mapas, personas, defs»

namespace {NS}                      // «the "surname" of all your classes, so they never mix with those of other mods¦el "apellido" de todas tus clases, para que no se mezclen con las de otros mods»
{
    // «1) THE NUMBERS. This class is what the XML fills in. Each public field here is a tag you can write in the def.¦1) LOS NÚMEROS. Esta clase es la que rellena el XML. Cada campo público de aquí es una etiqueta que puedes escribir en el def.»
    public class CompProperties_{N} : CompProperties
    {
        public int everyTicks = 2500;       // «how often, in ticks. 60 = a second at normal speed, 2500 = an hour, 60000 = a day¦cada cuánto, en ticks. 60 = un segundo a velocidad normal, 2500 = una hora, 60000 = un día»
        public float radius = 5f;           // «how far it reaches, in cells. The f means "a number with decimals"¦hasta dónde llega, en casillas. La f significa "número con decimales"»
        public float amount = 0.05f;        // «how much it gives each time (0.05 = 5% of the bar)¦cuánto da cada vez (0.05 = 5% de la barra)»

        public CompProperties_{N}()         // «this runs when the game reads the XML of the def¦esto se ejecuta cuando el juego lee el XML del def»
        {
            compClass = typeof(Comp{N});    // «"the class that does the work is that one, below". Without this line nothing happens¦"la clase que hace el trabajo es esa, la de abajo". Sin esta línea no pasa nada»
        }
    }

    // «2) THE WORK. The game makes one of these for every thing of this kind that exists.¦2) EL TRABAJO. El juego crea una de estas por cada cosa de este tipo que exista.»
    public class Comp{N} : ThingComp
    {
        private int nextAt;                 // «the moment (in ticks) of the next time. Private = only this class sees it¦el momento (en ticks) de la próxima vez. Private = solo la ve esta clase»
        private int timesDone;              // «how many times it has worked, to show it in the panel¦cuántas veces ha funcionado, para enseñarlo en el panel»
        private bool on = true;             // «is it working? The button changes it¦¿está funcionando? El botón lo cambia»

        // «a shortcut to the numbers of the XML: "Props.radius" instead of a long line each time¦un atajo a los números del XML: "Props.radius" en vez de una línea larga cada vez»
        public CompProperties_{N} Props => (CompProperties_{N})props;

        // «the game calls one of these two again and again, depending on the <tickerType> of the def (Normal: every tick, Rare: every 250)¦el juego llama a uno de estos dos una y otra vez, según el <tickerType> del def (Normal: cada tick, Rare: cada 250)»
        public override void CompTick() { base.CompTick(); Check(); }
        public override void CompTickRare() { base.CompTickRare(); Check(); }

        private void Check()
        {
            if (!on || !parent.Spawned) return;                 // «"parent" is the thing. Off, or not on a map (carried, in a pod): stop here¦"parent" es la cosa. Apagado, o fuera del mapa (lo llevan, va en una cápsula): se acaba aquí»
            int now = Find.TickManager.TicksGame;               // «the clock of the game¦el reloj del juego»
            if (now < nextAt) return;                           // «not yet¦todavía no»
            nextAt = now + Props.everyTicks;                    // «write down when the next one is¦apunta cuándo es la siguiente»
            DoIt();
        }

        private void DoIt()
        {
            // «everybody of the colony on this map, one by one¦toda la gente de la colonia en este mapa, de uno en uno»
            foreach (Pawn person in parent.Map.mapPawns.FreeColonistsSpawned)
            {
                if (person.Position.DistanceTo(parent.Position) > Props.radius) continue;   // «too far: go on with the next one¦demasiado lejos: sigue con el siguiente»
                Need rest = person.needs?.rest;                                             // «their rest bar. The ? means "if there is one" (some have none)¦su barra de descanso. El ? significa "si la tiene" (algunos no tienen)»
                if (rest == null) continue;                                                 // «null = nothing there¦null = no hay nada»
                rest.CurLevel += Props.amount;                                              // «CurLevel goes from 0 (empty) to 1 (full); the game does not let it go over¦CurLevel va de 0 (vacía) a 1 (llena); el juego no deja que se pase»
            }
            timesDone++;                                                                    // «++ = one more¦++ = uno más»
            FleckMaker.ThrowMicroSparks(parent.DrawPos, parent.Map);                        // «a little spark, so you see that it works¦una chispita, para que veas que funciona»
        }

        // «the text in the panel, when the thing is selected¦el texto del panel, cuando la cosa está seleccionada»
        public override string CompInspectStringExtra()
        {
            if (!on) return "«Off¦Apagado»";
            return "«Times: ¦Veces: »" + timesDone;             // «+ joins texts and numbers¦+ une textos y números»
        }

        // «the buttons at the bottom of the screen, when the thing is selected¦los botones de abajo de la pantalla, cuando la cosa está seleccionada»
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (Gizmo g in base.CompGetGizmosExtra()) yield return g;      // «first, the ones it had. "yield return" = "and also this one"¦primero, los que ya tenía. "yield return" = "y también este"»
            if (parent.Faction != Faction.OfPlayer && parent.def.category == ThingCategory.Building) yield break;   // «a building of somebody else has no buttons¦un edificio de otros no tiene botones»
            yield return new Command_Toggle
            {
                defaultLabel = "«Working¦En marcha»",           // «the name under the button¦el nombre debajo del botón»
                defaultDesc = "«Turn it on or off.¦Encender o apagar.»",
                icon = TexCommand.DesirePower,                  // «a picture of the game¦una imagen del juego»
                isActive = () => on,                            // «is the tick green? "() =>" is a tiny method without a name¦¿la marca está en verde? "() =>" es un método pequeñito sin nombre»
                toggleAction = () => on = !on,                  // «what the click does: ! turns true into false and false into true¦lo que hace el clic: ! cambia true por false y false por true»
            };
        }

        // «what must be in the saved game. What is not here is forgotten when loading¦lo que tiene que estar en la partida guardada. Lo que no está aquí se olvida al cargar»
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref nextAt, "nextAt");           // «the same line saves AND loads. "nextAt" is its name in the file: never change it later¦la misma línea guarda Y carga. "nextAt" es su nombre en el archivo: no lo cambies nunca»
            Scribe_Values.Look(ref timesDone, "timesDone");
            Scribe_Values.Look(ref on, "on", true);             // «the last value is the one it has when nothing was saved¦el último valor es el que tiene si no había nada guardado»
        }
    }
}
`,
    steps: [['The game reads the def in the XML, finds <li Class="{NS}.CompProperties_{N}"> and fills its numbers in.', 'El juego lee el def en el XML, encuentra <li Class="{NS}.CompProperties_{N}"> y rellena sus números.'], ['When a thing of that def appears, the game makes a Comp{N} for it (that is what compClass says).', 'Cuando aparece una cosa de ese def, el juego crea un Comp{N} para ella (eso es lo que dice compClass).'], ['The game calls CompTick or CompTickRare again and again; Check looks at the clock and mostly does nothing.', 'El juego llama a CompTick o CompTickRare una y otra vez; Check mira el reloj y casi siempre no hace nada.'], ['When the time comes, DoIt looks for the people who are near and fills their rest a bit.', 'Cuando llega la hora, DoIt busca a la gente que está cerca y les llena un poco el descanso.'], ['PostExposeData writes three values in the saved game, so after loading it goes on where it was.', 'PostExposeData escribe tres valores en la partida guardada, así al cargar sigue donde estaba.']],
    try: [['Change needs?.rest to needs?.food or needs?.joy.', 'Cambia needs?.rest por needs?.food o needs?.joy.'], ['Add <everyTicks>600</everyTicks> in the XML to see it work faster.', 'Añade <everyTicks>600</everyTicks> en el XML para verlo ir más deprisa.']],
  },
  {
    id: 'hediffComp', icon: '🩺', t: ['A part for a condition (hediff comp)', 'Una parte para una condición (hediff comp)'], ex: ['Whisper', 'Susurro'],
    d: ['Something an illness, an implant or an effect does to the person who has it, every hour. It can write next to its name in the health tab.', 'Algo que una enfermedad, un implante o un efecto le hace cada hora a quien lo tiene. Puede escribir junto a su nombre en la pestaña de salud.'],
    attach: 'hediff', cls: 'HediffCompProperties_{N}', main: 'HediffComp_{N}',
    code: `using RimWorld;
using Verse;

namespace {NS}
{
    // «1) THE NUMBERS that the XML of the hediff can change¦1) LOS NÚMEROS que puede cambiar el XML del hediff»
    public class HediffCompProperties_{N} : HediffCompProperties
    {
        public float chancePerHour = 0.25f;         // «0.25 = one time in four, each hour¦0.25 = una de cada cuatro veces, cada hora»
        public float severityStep = 0.02f;          // «how much stronger the condition gets when it happens (with a minus it heals)¦cuánto crece la condición cuando pasa (con un menos, se cura)»

        public HediffCompProperties_{N}()
        {
            compClass = typeof(HediffComp_{N});     // «which class does the work¦qué clase hace el trabajo»
        }
    }

    // «2) THE WORK: one of these for every person who has the condition¦2) EL TRABAJO: una de estas por cada persona que tiene la condición»
    public class HediffComp_{N} : HediffComp
    {
        private int times;                          // «how many times it has happened to this person¦cuántas veces le ha pasado a esta persona»

        public HediffCompProperties_{N} Props => (HediffCompProperties_{N})props;

        // «the game calls this all the time while the person is alive. "ref severityAdjustment" is a box where you can leave a change of the severity¦el juego llama a esto todo el rato mientras la persona vive. "ref severityAdjustment" es una caja donde puedes dejar un cambio de la gravedad»
        public override void CompPostTick(ref float severityAdjustment)
        {
            base.CompPostTick(ref severityAdjustment);
            if (!Pawn.IsHashIntervalTick(GenDate.TicksPerHour)) return;     // «once an hour, each person at a different moment, so the game does not stop¦una vez por hora, cada persona en un momento distinto, para que el juego no se atasque»
            if (!Rand.Chance(Props.chancePerHour)) return;                  // «roll the dice¦tira el dado»

            times++;
            severityAdjustment += Props.severityStep;                       // «the hediff adds it to itself¦el hediff se lo suma él mismo»

            if (Pawn.Spawned && Pawn.needs?.mood != null)                   // «on the map, and with feelings (&& = and)¦en el mapa, y con sentimientos (&& = y)»
            {
                MoteMaker.ThrowText(Pawn.DrawPos, Pawn.Map, "...");         // «a little text that rises over the head¦un textito que sube sobre la cabeza»
            }
        }

        // «the text in brackets next to its name, in the health tab¦el texto entre paréntesis junto a su nombre, en la pestaña de salud»
        public override string CompLabelInBracketsExtra => times > 0 ? "x" + times : null;      // «condition ? if yes : if no¦condición ? si sí : si no»

        // «the lines of the box that appears over it with the mouse¦las líneas del cuadro que sale al pasar el ratón»
        public override string CompTipStringExtra => "«It has happened ¦Ha pasado »" + times + "« times.¦ veces.»";

        // «what the saved game must remember¦lo que la partida guardada tiene que recordar»
        public override void CompExposeData()
        {
            base.CompExposeData();
            Scribe_Values.Look(ref times, "times");
        }
    }
}
`,
    steps: [['The game reads the HediffDef, and its <comps> say HediffCompProperties_{N}.', 'El juego lee el HediffDef, y sus <comps> dicen HediffCompProperties_{N}.'], ['When somebody gets the condition, a HediffComp_{N} is made for that person.', 'Cuando alguien coge la condición, se crea un HediffComp_{N} para esa persona.'], ['Once an hour it rolls the dice; when it comes out, the condition grows and "..." rises over the head.', 'Una vez por hora tira el dado; cuando sale, la condición crece y sube un "..." sobre la cabeza.'], ['The health tab asks for the two texts whenever it draws them.', 'La pestaña de salud pide los dos textos cada vez que los dibuja.']],
    try: [['Write Pawn.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Wander_Sad); after times++.', 'Escribe Pawn.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Wander_Sad); después de times++.']],
  },
  {
    id: 'job', icon: '🔨', t: ['Something people go and do (job)', 'Algo que la gente va y hace (job)'], ex: ['Study stone', 'Estudiar piedra'],
    d: ['A right click on a building offers it: the person walks there, works a while with a progress bar, and gets something. Two classes and one JobDef.', 'Un clic derecho en un edificio lo ofrece: la persona va, trabaja un rato con una barra de progreso, y consigue algo. Dos clases y un JobDef.'],
    attach: 'building', cls: 'CompProperties_{N}', main: 'JobDriver_{N}',
    xml: ['JobDef', `  <JobDef>
    <defName>{P}_{N}</defName>
    <driverClass>{NS}.JobDriver_{N}</driverClass>
    <reportString>{LOW} (TargetA).</reportString>
    <allowOpportunisticPrefix>true</allowOpportunisticPrefix>
  </JobDef>`],
    code: `using System.Collections.Generic;
using RimWorld;
using Verse;
using Verse.AI;                     // «jobs, orders, paths¦trabajos, órdenes, caminos»

namespace {NS}
{
    // «1) THE LIST OF YOUR DEFS. The game fills each field with the def that has the same defName.¦1) LA LISTA DE TUS DEFS. El juego rellena cada campo con el def que tiene el mismo defName.»
    [DefOf]
    public static class {N}DefOf
    {
        public static JobDef {P}_{N};                                               // «the JobDef of the XML¦el JobDef del XML»
        static {N}DefOf() { DefOfHelper.EnsureInitializedInCtor(typeof({N}DefOf)); }    // «warns you if somebody asks for it too early¦te avisa si alguien lo pide demasiado pronto»
    }

    // «2) THE NUMBERS¦2) LOS NÚMEROS»
    public class CompProperties_{N} : CompProperties
    {
        public int workTicks = 600;                 // «how long it takes (600 = ten seconds)¦cuánto tarda (600 = diez segundos)»
        public float xp = 200f;                     // «how much the person learns¦cuánto aprende la persona»
        public CompProperties_{N}() { compClass = typeof(Comp{N}); }
    }

    // «3) THE MENU: the building offers the job on a right click¦3) EL MENÚ: el edificio ofrece el trabajo con un clic derecho»
    public class Comp{N} : ThingComp
    {
        public CompProperties_{N} Props => (CompProperties_{N})props;

        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn person)
        {
            foreach (FloatMenuOption o in base.CompFloatMenuOptions(person)) yield return o;    // «the ones there were¦las que ya había»
            if (!person.CanReach(parent, PathEndMode.InteractionCell, Danger.Deadly))           // «is there a way to walk there?¦¿hay camino para llegar?»
            {
                yield return new FloatMenuOption("«{L}: no way to get there¦{L}: no hay camino»", null);     // «null = the line is grey, it does nothing¦null = la línea sale gris, no hace nada»
                yield break;                                                                    // «no more options¦no hay más opciones»
            }
            yield return new FloatMenuOption("{L}", () =>                                       // «what the click does¦lo que hace el clic»
            {
                Job job = JobMaker.MakeJob({N}DefOf.{P}_{N}, parent);                           // «a job, with this building as its "target A"¦un trabajo, con este edificio como su "objetivo A"»
                person.jobs.TryTakeOrderedJob(job, JobTag.Misc);                                // «"do it now", like any order of the player¦"hazlo ya", como cualquier orden del jugador»
            });
        }
    }

    // «4) THE STEPS of the job. The game makes one for the person each time they start it.¦4) LOS PASOS del trabajo. El juego crea uno para la persona cada vez que lo empieza.»
    public class JobDriver_{N} : JobDriver
    {
        private Thing Place => job.targetA.Thing;                       // «the building¦el edificio»

        // «before starting: keep the place, so two people do not go at the same time¦antes de empezar: reserva el sitio, para que no vayan dos a la vez»
        public override bool TryMakePreToilReservations(bool errorOnFailed)
        {
            return pawn.Reserve(Place, job, 1, -1, null, errorOnFailed);
        }

        // «each "toil" is one step; the game does them in order¦cada "toil" es un paso; el juego los hace en orden»
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);         // «if the building disappears or is forbidden, the job ends¦si el edificio desaparece o se prohíbe, el trabajo se acaba»

            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.InteractionCell);      // «step 1: walk there¦paso 1: ir hasta allí»

            int ticks = Place.TryGetComp<Comp{N}>()?.Props.workTicks ?? 600;                    // «?? = "and if there is none, this"¦?? = "y si no hay, esto"»
            Toil work = Toils_General.Wait(ticks, TargetIndex.A);                               // «step 2: stay looking at it¦paso 2: quedarse mirándolo»
            work.WithProgressBarToilDelay(TargetIndex.A);                                       // «with a bar that fills up¦con una barra que se llena»
            work.tickAction = () => pawn.skills?.Learn(SkillDefOf.Intellectual, 0.1f);          // «every tick of this step¦en cada tick de este paso»
            yield return work;

            yield return Toils_General.Do(Finish);                                              // «step 3: the end, once¦paso 3: el final, una vez»
        }

        private void Finish()
        {
            float xp = Place.TryGetComp<Comp{N}>()?.Props.xp ?? 200f;
            pawn.skills?.Learn(SkillDefOf.Intellectual, xp);
            Messages.Message(pawn.LabelShortCap + "«: finished.¦: ha terminado.»", pawn, MessageTypeDefOf.PositiveEvent);    // «a line at the top left; a click on it goes to the person¦una línea arriba a la izquierda; un clic en ella va a la persona»
        }
    }
}
`,
    steps: [['The building has a Comp{N}, so a right click with somebody selected asks it for menu lines.', 'El edificio tiene un Comp{N}, así que un clic derecho con alguien seleccionado le pide líneas de menú.'], ['The click makes a Job out of your JobDef and gives it to the person.', 'El clic hace un Job con tu JobDef y se lo da a la persona.'], ['The JobDef says driverClass = JobDriver_{N}: the game makes one and asks for its steps.', 'El JobDef dice driverClass = JobDriver_{N}: el juego crea uno y le pide sus pasos.'], ['Walk, wait with a bar, finish. If the building is destroyed on the way, it all ends well.', 'Ir, esperar con una barra, terminar. Si el edificio se destruye por el camino, todo acaba bien.']],
    try: [['In Finish, give a thing: GenPlace.TryPlaceThing(ThingMaker.MakeThing(ThingDefOf.Silver), pawn.Position, pawn.Map, ThingPlaceMode.Near);', 'En Finish, da una cosa: GenPlace.TryPlaceThing(ThingMaker.MakeThing(ThingDefOf.Silver), pawn.Position, pawn.Map, ThingPlaceMode.Near);']],
  },
  {
    id: 'building', icon: '🏠', t: ['A building with a class of its own', 'Un edificio con su propia clase'], ex: ['Beacon', 'Faro'],
    d: ['When a comp is not enough: the class IS the building. It keeps a number, shows a circle when selected, and calls everybody with a button.', 'Cuando un comp no basta: la clase ES el edificio. Guarda un número, enseña un círculo al seleccionarlo, y llama a todos con un botón.'],
    make: 'lamp', main: 'Building_{N}',
    code: `using System.Collections.Generic;
using System.Text;                  // «StringBuilder, to join texts¦StringBuilder, para juntar textos»
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace {NS}
{
    // «the ThingDef in the XML says <thingClass>{NS}.Building_{N}</thingClass>¦el ThingDef del XML dice <thingClass>{NS}.Building_{N}</thingClass>»
    public class Building_{N} : Building
    {
        private int calls;                          // «how many times it has called¦cuántas veces ha llamado»
        private const float Radius = 12f;           // «const = a number that never changes¦const = un número que no cambia nunca»

        // «when it is placed on the map, and also when a game is loaded (then respawningAfterLoad is true)¦cuando se pone en el mapa, y también al cargar una partida (entonces respawningAfterLoad es true)»
        public override void SpawnSetup(Map map, bool respawningAfterLoad)
        {
            base.SpawnSetup(map, respawningAfterLoad);          // «always first: the game does its own part here¦siempre primero: el juego hace aquí su parte»
            if (!respawningAfterLoad) Messages.Message(LabelCap + "«: ready.¦: lista.»", this, MessageTypeDefOf.PositiveEvent);
        }

        // «the buttons¦los botones»
        public override IEnumerable<Gizmo> GetGizmos()
        {
            foreach (Gizmo g in base.GetGizmos()) yield return g;       // «the normal ones: take apart, forbid...¦los normales: desmontar, prohibir...»
            if (Faction != Faction.OfPlayer) yield break;
            yield return new Command_Action
            {
                defaultLabel = "«Call everybody¦Llamar a todos»",
                defaultDesc = "«Everybody of the colony comes here.¦Toda la colonia viene aquí.»",
                icon = TexCommand.GatherSpotActive,
                action = CallEverybody,                                 // «the method below, without () : it is not run now, only when clicked¦el método de abajo, sin () : no se ejecuta ahora, solo al hacer clic»
            };
        }

        private void CallEverybody()
        {
            calls++;
            foreach (Pawn person in Map.mapPawns.FreeColonistsSpawned.ToArray())        // «a copy of the list: it is safer when something can change it meanwhile¦una copia de la lista: es más seguro cuando algo puede cambiarla mientras tanto»
            {
                if (person.Downed || person.InMentalState) continue;                    // «they cannot come (|| = or)¦no pueden venir (|| = o)»
                IntVec3 cell = CellFinder.RandomClosewalkCellNear(Position, Map, 4);    // «a free cell near the building¦una casilla libre cerca del edificio»
                person.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, cell), JobTag.Misc);
            }
        }

        // «the text of the panel¦el texto del panel»
        public override string GetInspectString()
        {
            StringBuilder text = new StringBuilder(base.GetInspectString());            // «what it said already (power, etc.)¦lo que ya decía (energía, etc.)»
            if (text.Length > 0) text.AppendLine();                                     // «a new line; an empty line here would be an error of the game¦una línea nueva; una línea vacía aquí sería un error del juego»
            text.Append("«Calls: ¦Llamadas: »" + calls);
            return text.ToString();
        }

        // «only while it is selected¦solo mientras está seleccionado»
        public override void DrawExtraSelectionOverlays()
        {
            base.DrawExtraSelectionOverlays();
            GenDraw.DrawRadiusRing(Position, Radius);                                   // «the white circle¦el círculo blanco»
        }

        public override void ExposeData()                                               // «in the saved game¦en la partida guardada»
        {
            base.ExposeData();
            Scribe_Values.Look(ref calls, "calls");
        }
    }
}
`,
    steps: [['A new building is made for you in Defs, and its <thingClass> names this class.', 'Se crea un edificio nuevo en Defs, y su <thingClass> nombra esta clase.'], ['When it is built, the game makes a Building_{N} and calls SpawnSetup.', 'Cuando se construye, el juego crea un Building_{N} y llama a SpawnSetup.'], ['Selecting it asks for its buttons, its text and its circle, many times a second: these methods must be quick.', 'Al seleccionarlo se le piden sus botones, su texto y su círculo, muchas veces por segundo: estos métodos tienen que ser rápidos.'], ['Each method first calls base.: that is the building doing what every building does.', 'Cada método llama primero a base.: es el edificio haciendo lo que hacen todos.']],
    try: [['Change the circle: only the people inside Radius come (use person.Position.DistanceTo(Position)).', 'Cambia el círculo: que solo venga la gente dentro de Radius (usa person.Position.DistanceTo(Position)).']],
  },
  {
    id: 'window', icon: '🪟', t: ['A window of your own', 'Una ventana tuya'], ex: ['Notebook', 'Cuaderno'],
    d: ['A window with a text to write, a slider, a tick box and buttons, opened with a button of a thing. What is written there is saved.', 'Una ventana con un texto para escribir, un deslizador, una casilla y botones, que se abre con un botón de una cosa. Lo que se escribe se guarda.'],
    attach: 'thing', cls: 'CompProperties_{N}', main: 'Dialog_{N}',
    code: `using System.Collections.Generic;
using RimWorld;
using UnityEngine;                  // «Rect (a box on the screen), Mathf, Color¦Rect (un cuadro en la pantalla), Mathf, Color»
using Verse;

namespace {NS}
{
    // «1) THE THING that opens the window and keeps what is written in it¦1) LA COSA que abre la ventana y guarda lo que se escribe en ella»
    public class CompProperties_{N} : CompProperties
    {
        public CompProperties_{N}() { compClass = typeof(Comp{N}); }
    }

    public class Comp{N} : ThingComp
    {
        public string text = "";            // «public: the window reads and changes them¦public: la ventana los lee y los cambia»
        public float size = 0.5f;
        public bool important;

        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (Gizmo g in base.CompGetGizmosExtra()) yield return g;
            yield return new Command_Action
            {
                defaultLabel = "{L}",
                icon = TexButton.Info,                                          // «the "i" of the game¦la "i" del juego»
                action = () => Find.WindowStack.Add(new Dialog_{N}(this)),      // «open it. "this" is this comp: the window will write in it¦ábrela. "this" es este comp: la ventana escribirá en él»
            };
        }

        public override string CompInspectStringExtra() => text.NullOrEmpty() ? null : (important ? "! " : "") + text.Truncate(260f);

        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref text, "text", "");
            Scribe_Values.Look(ref size, "size", 0.5f);
            Scribe_Values.Look(ref important, "important");
        }
    }

    // «2) THE WINDOW¦2) LA VENTANA»
    public class Dialog_{N} : Window
    {
        private readonly Comp{N} owner;                             // «readonly: it is set once, below, and never again¦readonly: se pone una vez, abajo, y nunca más»

        public override Vector2 InitialSize => new Vector2(460f, 360f);     // «width and height, in pixels¦ancho y alto, en píxeles»

        public Dialog_{N}(Comp{N} owner)                            // «what "new Dialog_{N}(...)" does¦lo que hace "new Dialog_{N}(...)"»
        {
            this.owner = owner;
            doCloseX = true;                                        // «the X in the corner¦la X de la esquina»
            absorbInputAroundWindow = false;                        // «false: the game can still be clicked behind¦false: se puede seguir haciendo clic en el juego de detrás»
            closeOnClickedOutside = false;
            draggable = true;                                       // «it can be moved¦se puede mover»
        }

        // «the game calls this several times each time it paints the screen: draw, and look at the clicks, at the same time¦el juego llama a esto varias veces cada vez que pinta la pantalla: dibuja, y mira los clics, a la vez»
        public override void DoWindowContents(Rect inRect)          // «inRect = the space inside the window¦inRect = el espacio dentro de la ventana»
        {
            Text.Font = GameFont.Medium;                            // «big letters...¦letras grandes...»
            Widgets.Label(new Rect(inRect.x, inRect.y, inRect.width - 30f, 34f), "{L}");       // «x, y, width, height¦x, y, ancho, alto»
            Text.Font = GameFont.Small;                             // «...and back to the normal ones¦...y de vuelta a las normales»

            Listing_Standard list = new Listing_Standard();         // «it puts one thing below another, so you do not count pixels¦pone una cosa debajo de otra, para no contar píxeles»
            list.Begin(new Rect(inRect.x, inRect.y + 40f, inRect.width, inRect.height - 90f));
            list.Label("«Text:¦Texto:»");
            owner.text = list.TextEntry(owner.text, 5);             // «a box of 5 lines: it gives back what is written now¦un cuadro de 5 líneas: devuelve lo que hay escrito ahora»
            list.Gap();                                             // «a bit of air¦un poco de aire»
            list.Label("«Size: ¦Tamaño: »" + owner.size.ToStringPercent());     // «0.5 -> 50%¦0.5 -> 50%»
            owner.size = list.Slider(owner.size, 0f, 1f);
            list.CheckboxLabeled("«Important¦Importante»", ref owner.important);    // «ref: the box itself changes the value¦ref: la propia casilla cambia el valor»
            list.End();

            Rect button = new Rect(inRect.width / 2f - 70f, inRect.yMax - 36f, 140f, 34f);     // «in the middle, at the bottom¦en el centro, abajo»
            if (Widgets.ButtonText(button, "«Close¦Cerrar»")) Close();     // «ButtonText draws it and is true in the moment of the click¦ButtonText lo dibuja y es true en el momento del clic»
        }
    }
}
`,
    steps: [['Selecting the thing shows the button; the click puts a Dialog_{N} in the list of open windows.', 'Al seleccionar la cosa sale el botón; el clic pone un Dialog_{N} en la lista de ventanas abiertas.'], ['The game calls DoWindowContents again and again while it is open.', 'El juego llama a DoWindowContents una y otra vez mientras está abierta.'], ['Each control draws itself AND answers: the text box gives back the text, the button says "I was clicked".', 'Cada control se dibuja Y contesta: el cuadro de texto devuelve el texto, el botón dice "me han hecho clic".'], ['The values live in the comp, not in the window: that is why they are saved.', 'Los valores viven en el comp, no en la ventana: por eso se guardan.']],
    try: [['Add another line: list.Label("Hello");', 'Añade otra línea: list.Label("Hola");']],
  },
  {
    id: 'settings', icon: '⚙', t: ['Options for your mod (Mod settings)', 'Opciones para tu mod (Mod settings)'], ex: ['Settings', 'Ajustes'], once: true, fixed: '{ASM}Settings',
    d: ['Your mod gets its place in Options > Mod settings, with a tick box, a slider and a "reset" button. Any other class can read the values.', 'Tu mod tiene su sitio en Opciones > Ajustes de mods, con una casilla, un deslizador y un botón de "volver a lo normal". Cualquier otra clase puede leer los valores.'],
    main: '{ASM}Mod',
    code: `using UnityEngine;
using Verse;

namespace {NS}
{
    // «1) THE VALUES. They are saved in the settings folder of the game, not in the saved games.¦1) LOS VALORES. Se guardan en la carpeta de ajustes del juego, no en las partidas.»
    public class {ASM}Settings : ModSettings
    {
        public bool showMessages = true;        // «what they are the first time¦lo que valen la primera vez»
        public float strength = 1f;

        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Values.Look(ref showMessages, "showMessages", true);     // «keep here the same first value as above¦pon aquí el mismo primer valor que arriba»
            Scribe_Values.Look(ref strength, "strength", 1f);
        }
    }

    // «2) THE MOD. The game makes one when it starts, before the defs are read.¦2) EL MOD. El juego crea uno al arrancar, antes de leer los defs.»
    public class {ASM}Mod : Mod
    {
        // «static = there is only one for everybody. From any class: {ASM}Mod.Settings.strength¦static = solo hay uno para todos. Desde cualquier clase: {ASM}Mod.Settings.strength»
        public static {ASM}Settings Settings;

        public {ASM}Mod(ModContentPack content) : base(content)
        {
            Settings = GetSettings<{ASM}Settings>();        // «read the file (or the first values if there is none)¦lee el archivo (o los primeros valores si no hay)»
        }

        public override string SettingsCategory() => "{MOD}";       // «the name in the list of Options¦el nombre en la lista de Opciones»

        public override void DoSettingsWindowContents(Rect inRect)
        {
            Listing_Standard list = new Listing_Standard();
            list.Begin(inRect);
            list.CheckboxLabeled("«Show messages¦Mostrar mensajes»", ref Settings.showMessages, "«What it says when you leave the mouse on it.¦Lo que dice al dejar el ratón encima.»");
            list.GapLine();                                                 // «a line between two parts¦una raya entre dos partes»
            list.Label("«Strength: ¦Fuerza: »" + Settings.strength.ToStringPercent());
            Settings.strength = list.Slider(Settings.strength, 0.1f, 3f);   // «from 10% to 300%¦de 10% a 300%»
            if (list.ButtonText("«Back to normal¦Volver a lo normal»"))
            {
                Settings.showMessages = true;
                Settings.strength = 1f;
            }
            list.End();
            // «the game saves them by itself when the window closes¦el juego los guarda solo al cerrar la ventana»
        }
    }
}
`,
    steps: [['When the game starts it looks for every class that is a Mod and makes one of each.', 'Al arrancar, el juego busca todas las clases que son un Mod y crea una de cada.'], ['It reads the settings file and keeps the values in {ASM}Mod.Settings.', 'Lee el archivo de ajustes y guarda los valores en {ASM}Mod.Settings.'], ['Options shows the name of SettingsCategory; opening it calls DoSettingsWindowContents.', 'Opciones enseña el nombre de SettingsCategory; al abrirlo llama a DoSettingsWindowContents.'], ['In your other classes, multiply by {ASM}Mod.Settings.strength.', 'En tus otras clases, multiplica por {ASM}Mod.Settings.strength.']],
  },
  {
    id: 'incident', icon: '⚡', t: ['An event of the storyteller (incident)', 'Un evento del narrador (incidente)'], ex: ['Silver rain', 'Lluvia de plata'],
    d: ['Something the storyteller can make happen: things fall from the sky, with a letter. How often it comes is in the XML.', 'Algo que el narrador puede hacer que pase: caen cosas del cielo, con una carta. Cada cuánto sale está en el XML.'],
    main: 'IncidentWorker_{N}',
    xml: ['IncidentDef', `  <IncidentDef>
    <defName>{P}_{N}</defName>
    <label>{LOW}</label>
    <category>Misc</category>
    <targetTags>
      <li>Map_PlayerHome</li>
    </targetTags>
    <workerClass>{NS}.IncidentWorker_{N}</workerClass>
    <letterLabel>{L}</letterLabel>
    <letterText>«Something is falling from the sky over the colony.¦Algo está cayendo del cielo sobre la colonia.»</letterText>
    <letterDef>PositiveEvent</letterDef>
    <baseChance>1.5</baseChance>
    <minRefireDays>10</minRefireDays>
  </IncidentDef>`],
    code: `using System.Collections.Generic;
using RimWorld;
using Verse;

namespace {NS}
{
    // «the IncidentDef in the XML says <workerClass>{NS}.IncidentWorker_{N}</workerClass>¦el IncidentDef del XML dice <workerClass>{NS}.IncidentWorker_{N}</workerClass>»
    public class IncidentWorker_{N} : IncidentWorker
    {
        // «"can it happen now?" The storyteller asks before choosing it. Do not change anything here.¦"¿puede pasar ahora?" El narrador lo pregunta antes de elegirlo. No cambies nada aquí.»
        protected override bool CanFireNowSub(IncidentParms parms)
        {
            if (!base.CanFireNowSub(parms)) return false;
            Map map = (Map)parms.target;                            // «where: a map. (Map) = "take it as a Map"¦dónde: un mapa. (Map) = "tómalo como un Map"»
            return map.mapPawns.FreeColonistsSpawnedCount > 0;      // «only if there is somebody to see it¦solo si hay alguien para verlo»
        }

        // «"make it happen". Give back true if it worked.¦"haz que pase". Devuelve true si ha funcionado.»
        protected override bool TryExecuteWorker(IncidentParms parms)
        {
            Map map = (Map)parms.target;
            IntVec3 cell = DropCellFinder.RandomDropSpot(map);      // «a good place to fall: not in the mountain¦un buen sitio para caer: no en la montaña»

            List<Thing> things = new List<Thing>();                 // «an empty list¦una lista vacía»
            for (int i = 0; i < 3; i++)                             // «three times¦tres veces»
            {
                Thing silver = ThingMaker.MakeThing(ThingDefOf.Silver);     // «make a thing (it is nowhere yet)¦crea una cosa (todavía no está en ningún sitio)»
                silver.stackCount = Rand.RangeInclusive(20, 60);            // «how many in the pile¦cuántas en el montón»
                things.Add(silver);
            }
            DropPodUtility.DropThingsNear(cell, map, things);       // «they come in pods¦vienen en cápsulas»

            SendStandardLetter(parms, new TargetInfo(cell, map));   // «the letter of the XML, that goes to the place with a click¦la carta del XML, que con un clic va al sitio»
            return true;
        }
    }
}
`,
    steps: [['The IncidentDef says how often (baseChance), on what maps, and which class does it.', 'El IncidentDef dice cada cuánto (baseChance), en qué mapas, y qué clase lo hace.'], ['The storyteller, when it wants an event of the kind Misc, asks each one "can you now?".', 'El narrador, cuando quiere un evento del tipo Misc, pregunta a cada uno "¿puedes ahora?".'], ['When yours is chosen, TryExecuteWorker makes it happen and sends the letter.', 'Cuando sale el tuyo, TryExecuteWorker hace que pase y manda la carta.']],
    try: [['In the game, with dev mode: the lightning button > Do incident (Map) > {P}_{N}.', 'En el juego, con el modo desarrollador: el botón del rayo > Do incident (Map) > {P}_{N}.']],
  },
  {
    id: 'gene', icon: '🧬', t: ['A gene that does something', 'Un gen que hace algo'], ex: ['Night blood', 'Sangre de noche'], dlc: 'Ludeon.RimWorld.Biotech',
    d: ['The class of a gene: what happens when it is given, taken away, and while the person lives. This one heals a wound at night.', 'La clase de un gen: qué pasa al darlo, al quitarlo, y mientras la persona vive. Este cura una herida por la noche.'],
    attach: 'gene', main: 'Gene_{N}',
    code: `using System.Linq;                 // «searches in lists: Where, FirstOrDefault, Any...¦búsquedas en listas: Where, FirstOrDefault, Any...»
using RimWorld;
using Verse;

namespace {NS}
{
    // «the GeneDef says <geneClass>{NS}.Gene_{N}</geneClass>¦el GeneDef dice <geneClass>{NS}.Gene_{N}</geneClass>»
    public class Gene_{N} : Gene
    {
        public override void PostAdd()              // «the person has just got the gene (also when they are born with it)¦la persona acaba de recibir el gen (también si nace con él)»
        {
            base.PostAdd();
        }

        public override void PostRemove()           // «the gene is taken away: undo here what PostAdd did¦se quita el gen: deshaz aquí lo que hizo PostAdd»
        {
            base.PostRemove();
        }

        public override void Tick()
        {
            base.Tick();
            if (!Active || !pawn.Spawned) return;                               // «another gene can turn it off¦otro gen puede apagarlo»
            if (!pawn.IsHashIntervalTick(GenDate.TicksPerHour)) return;         // «once an hour¦una vez por hora»

            float light = pawn.Map.glowGrid.GroundGlowAt(pawn.Position);        // «0 = dark, 1 = full light¦0 = oscuro, 1 = plena luz»
            if (light > 0.3f) return;                                           // «only in the dark¦solo a oscuras»

            // «the first wound that is not a scar¦la primera herida que no es una cicatriz»
            Hediff_Injury wound = pawn.health.hediffSet.hediffs.OfType<Hediff_Injury>().FirstOrDefault(h => !h.IsPermanent());
            if (wound == null) return;                                          // «healthy: nothing to do¦sana: nada que hacer»
            wound.Heal(1f);                                                     // «one point less¦un punto menos»
        }
    }
}
`,
    steps: [['The GeneDef names this class in <geneClass>.', 'El GeneDef nombra esta clase en <geneClass>.'], ['Each person with the gene has one Gene_{N} inside; "pawn" is that person.', 'Cada persona con el gen tiene un Gene_{N} dentro; "pawn" es esa persona.'], ['Once an hour, in the dark, it heals one point of the first wound it finds.', 'Una vez por hora, a oscuras, cura un punto de la primera herida que encuentra.']],
    try: [['Add an else that hurts in full light: pawn.TakeDamage(new DamageInfo(DamageDefOf.Burn, 1f));', 'Añade un else que haga daño a plena luz: pawn.TakeDamage(new DamageInfo(DamageDefOf.Burn, 1f));']],
  },
  {
    id: 'thought', icon: '💭', t: ['A thought that comes and goes by itself', 'Un pensamiento que va y viene solo'], ex: ['Among friends', 'Entre amigos'],
    d: ['The mood changes while something is true: here, while there are several friends near. The texts and the numbers are in the XML.', 'El ánimo cambia mientras algo es verdad: aquí, mientras hay varios amigos cerca. Los textos y los números están en el XML.'],
    main: 'ThoughtWorker_{N}',
    xml: ['ThoughtDef', `  <ThoughtDef>
    <defName>{P}_{N}</defName>
    <workerClass>{NS}.ThoughtWorker_{N}</workerClass>
    <validWhileDespawned>false</validWhileDespawned>
    <stages>
      <li>
        <label>{LOW}</label>
        <description>«It is good not to be alone.¦Es bueno no estar a solas.»</description>
        <baseMoodEffect>3</baseMoodEffect>
      </li>
      <li>
        <label>{LOW} «(many)¦(muchos)»</label>
        <description>«Everybody is here. I would not change this for anything.¦Están todos. No cambiaría esto por nada.»</description>
        <baseMoodEffect>7</baseMoodEffect>
      </li>
    </stages>
  </ThoughtDef>`],
    code: `using RimWorld;
using Verse;

namespace {NS}
{
    // «a "situational" thought: nobody gives it, the game asks from time to time "is it true now?"¦un pensamiento "de situación": nadie lo da, el juego pregunta de vez en cuando "¿es verdad ahora?"»
    public class ThoughtWorker_{N} : ThoughtWorker
    {
        protected override ThoughtState CurrentStateInternal(Pawn p)
        {
            if (!p.Spawned || p.Faction == null) return ThoughtState.Inactive;      // «no thought now¦ahora no hay pensamiento»

            int friends = 0;
            foreach (Pawn other in p.Map.mapPawns.SpawnedPawnsInFaction(p.Faction))
            {
                if (other == p || !other.RaceProps.Humanlike) continue;             // «not themselves, not the animals¦ni ella misma, ni los animales»
                if (other.Position.DistanceTo(p.Position) > 8f) continue;           // «too far¦demasiado lejos»
                if (p.relations.OpinionOf(other) >= 20) friends++;                  // «from -100 to 100¦de -100 a 100»
            }

            if (friends >= 4) return ThoughtState.ActiveAtStage(1);                 // «the second <li> of <stages> (they count from 0)¦el segundo <li> de <stages> (se cuentan desde 0)»
            if (friends >= 2) return ThoughtState.ActiveAtStage(0);                 // «the first one¦el primero»
            return ThoughtState.Inactive;
        }
    }
}
`,
    steps: [['The game asks every so often, for each person: CurrentStateInternal.', 'El juego pregunta cada poco, por cada persona: CurrentStateInternal.'], ['The class counts the friends who are near and answers with a stage, or with "no".', 'La clase cuenta los amigos que hay cerca y contesta con una etapa, o con "no".'], ['The mood changes by the <baseMoodEffect> of that stage, as long as the answer is the same.', 'El ánimo cambia según el <baseMoodEffect> de esa etapa, mientras la respuesta sea la misma.']],
  },
  {
    id: 'ability', icon: '✨', t: ['What an ability does', 'Lo que hace una habilidad'], ex: ['Gust', 'Ráfaga'], dlc: null,
    d: ['One more effect for an ability: what happens to the target when it is cast, and to whom it can be cast.', 'Un efecto más para una habilidad: qué le pasa al objetivo al lanzarla, y a quién se le puede lanzar.'],
    attach: 'ability', cls: 'CompProperties_Ability{N}', main: 'CompAbilityEffect_{N}',
    code: `using RimWorld;
using Verse;

namespace {NS}
{
    public class CompProperties_Ability{N} : CompProperties_AbilityEffect
    {
        public int stunTicks = 180;                                 // «three seconds¦tres segundos»
        public CompProperties_Ability{N}() { compClass = typeof(CompAbilityEffect_{N}); }
    }

    public class CompAbilityEffect_{N} : CompAbilityEffect
    {
        // «"new" here: the parent has a Props too, and this one takes its place¦"new" aquí: el padre también tiene un Props, y este ocupa su lugar»
        public new CompProperties_Ability{N} Props => (CompProperties_Ability{N})props;

        // «the moment of the cast¦el momento de lanzarla»
        public override void Apply(LocalTargetInfo target, LocalTargetInfo dest)
        {
            base.Apply(target, dest);
            Pawn caster = parent.pawn;                              // «parent = the ability; parent.pawn = who casts it¦parent = la habilidad; parent.pawn = quien la lanza»
            Pawn victim = target.Pawn;                              // «null when it was cast on the ground¦null si se lanzó al suelo»
            if (victim == null || victim.Dead) return;
            victim.stances.stunner.StunFor(Props.stunTicks, caster);        // «it cannot move for a while¦no se puede mover un rato»
            FleckMaker.ThrowDustPuff(victim.Position, victim.Map, 2f);      // «a cloud of dust¦una nube de polvo»
        }

        // «can it be cast on that one? throwMessages: tell the player why not¦¿se le puede lanzar a ese? throwMessages: dile al jugador por qué no»
        public override bool Valid(LocalTargetInfo target, bool throwMessages = false)
        {
            if (target.Pawn != null && target.Pawn.Downed)
            {
                if (throwMessages) Messages.Message("«They are already on the ground.¦Ya está en el suelo.»", target.Pawn, MessageTypeDefOf.RejectInput, false);
                return false;
            }
            return base.Valid(target, throwMessages);
        }
    }
}
`,
    steps: [['The AbilityDef has CompProperties_Ability{N} in its <comps>.', 'El AbilityDef tiene CompProperties_Ability{N} en sus <comps>.'], ['While the player chooses a target, Valid says which ones can be chosen.', 'Mientras el jugador elige objetivo, Valid dice cuáles se pueden elegir.'], ['When the cast ends, Apply runs once for each target.', 'Cuando termina de lanzarse, Apply se ejecuta una vez por objetivo.']],
  },
  {
    id: 'map', icon: '🗺', t: ['Something that watches the whole map', 'Algo que vigila todo el mapa'], ex: ['Wolf watch', 'Vigía de lobos'],
    d: ['A class that is on every map by itself, without any XML: it can look at everything once in a while and act.', 'Una clase que está en todos los mapas sola, sin XML: puede mirarlo todo de vez en cuando y actuar.'],
    main: 'MapComponent_{N}',
    code: `using System.Linq;
using RimWorld;
using Verse;

namespace {NS}
{
    // «the game finds it by itself: every class that is a MapComponent gets one copy in each map¦el juego la encuentra sola: de cada clase que es un MapComponent hay una copia en cada mapa»
    public class MapComponent_{N} : MapComponent
    {
        private int warnedAt = -999999;                             // «when it last gave a warning (long ago)¦cuándo avisó la última vez (hace mucho)»

        public MapComponent_{N}(Map map) : base(map) { }            // «this line is needed exactly like this¦esta línea hace falta exactamente así»

        public override void MapComponentTick()
        {
            if (Find.TickManager.TicksGame % 250 != 0) return;      // «% = what is left of a division: this is true once every 250 ticks¦% = lo que sobra de una división: esto pasa una vez cada 250 ticks»
            if (!map.IsPlayerHome) return;                          // «only at home¦solo en casa»
            if (Find.TickManager.TicksGame < warnedAt + GenDate.TicksPerDay) return;        // «at most once a day¦como mucho una vez al día»

            // «an animal that hunts people, anywhere on the map¦un animal que caza personas, en cualquier parte del mapa»
            Pawn beast = map.mapPawns.AllPawnsSpawned.FirstOrDefault(p => p.RaceProps.Animal && p.InAggroMentalState);
            if (beast == null) return;

            warnedAt = Find.TickManager.TicksGame;
            Messages.Message("«Careful: ¦Cuidado: »" + beast.LabelShort, beast, MessageTypeDefOf.ThreatSmall);
        }

        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Values.Look(ref warnedAt, "warnedAt", -999999);
        }
    }
}
`,
    steps: [['When a map is made or loaded, the game adds one of each MapComponent.', 'Cuando se crea o se carga un mapa, el juego añade uno de cada MapComponent.'], ['It is called on every tick, so the first line throws away 249 of each 250.', 'Se le llama en cada tick, por eso la primera línea descarta 249 de cada 250.'], ['Once it has warned, it is quiet for a day.', 'Cuando ha avisado, se calla un día.']],
  },
  {
    id: 'def', icon: '📋', t: ['A kind of def of your own', 'Un tipo de def tuyo'], ex: ['Song', 'Canción'],
    d: ['Your own tag for Defs: a list of things that only your mod knows (songs, spells, recipes of a potion…), read from anywhere in the code.', 'Tu propia etiqueta para Defs: una lista de cosas que solo conoce tu mod (canciones, hechizos, recetas de una poción…), que se lee desde cualquier parte del código.'],
    main: '{N}Def',
    xml: ['{NS}.{N}Def', `  <{NS}.{N}Def>
    <defName>{P}_{N}One</defName>
    <label>«the first one¦la primera»</label>
    <description>«A def of your own kind.¦Un def de tu propio tipo.»</description>
    <color>(0.6, 0.8, 1)</color>
    <power>2</power>
    <likedBy>
      <li>Cooking</li>
    </likedBy>
  </{NS}.{N}Def>`],
    code: `using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace {NS}
{
    // «each public field is a tag. defName, label and description are already in Def.¦cada campo público es una etiqueta. defName, label y description ya están en Def.»
    public class {N}Def : Def
    {
        public Color color = Color.white;                           // «<color>(0.6, 0.8, 1)</color>¦<color>(0.6, 0.8, 1)</color>»
        public float power = 1f;                                    // «<power>2</power>¦<power>2</power>»
        public List<SkillDef> likedBy = new List<SkillDef>();       // «a list of other defs: <li>Cooking</li>¦una lista de otros defs: <li>Cooking</li>»

        // «what is wrong in the XML, in red when the game starts¦lo que está mal en el XML, en rojo al arrancar el juego»
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (string e in base.ConfigErrors()) yield return e;
            if (power < 0f) yield return "power < 0";
        }
    }

    // «how to use them from any class¦cómo usarlos desde cualquier clase»
    public static class {N}Utility
    {
        // «all of them, of all mods¦todos, de todos los mods»
        public static List<{N}Def> All => DefDatabase<{N}Def>.AllDefsListForReading;

        // «one by chance: the stronger, the more often¦uno al azar: cuanto más fuerte, más sale»
        public static {N}Def RandomFor(Pawn person)
        {
            return All.Where(d => d.likedBy.NullOrEmpty() || d.likedBy.Any(s => (person.skills?.GetSkill(s).Level ?? 0) >= 5))     // «those they can like¦los que le pueden gustar»
                      .TryRandomElementByWeight(d => d.power, out {N}Def found) ? found : null;                                    // «out: a second answer, in a box called found¦out: una segunda respuesta, en una caja llamada found»
        }
    }
}
`,
    steps: [['The tag in the XML is the whole name of the class: <{NS}.{N}Def>.', 'La etiqueta del XML es el nombre entero de la clase: <{NS}.{N}Def>.'], ['The game makes one {N}Def for each and puts it in DefDatabase<{N}Def>.', 'El juego crea un {N}Def por cada uno y lo pone en DefDatabase<{N}Def>.'], ['The Studio knows your class too: its fields appear in the form of the Script tab.', 'El Studio también conoce tu clase: sus campos salen en el formulario de la pestaña Código.']],
  },
  {
    id: 'defof', icon: '📎', t: ['A list of the defs of your mod (DefOf)', 'Una lista de los defs de tu mod (DefOf)'], ex: ['Defs', 'Defs'], fixed: '{ASM}DefOf', main: '{ASM}DefOf', once: true, gen: 'defof',
    d: ['Write {ASM}DefOf.MyThing in your code instead of searching for its name. It is filled with the defs your mod has now.', 'Escribe {ASM}DefOf.MiCosa en tu código en vez de buscar su nombre. Se rellena con los defs que tiene ahora tu mod.'],
    code: `using RimWorld;
using Verse;

namespace {NS}
{
    [DefOf]                                                 // «this mark tells the game: fill my fields when the defs are ready¦esta marca le dice al juego: rellena mis campos cuando los defs estén listos»
    public static class {ASM}DefOf
    {
{FIELDS}
        // «the name of each field must be exactly the defName¦el nombre de cada campo tiene que ser exactamente el defName»
        static {ASM}DefOf() { DefOfHelper.EnsureInitializedInCtor(typeof({ASM}DefOf)); }
    }
}
`,
    steps: [['When the defs are loaded, the game looks for the classes marked [DefOf].', 'Cuando los defs están cargados, el juego busca las clases marcadas con [DefOf].'], ['For each field it looks for a def of that type with that defName.', 'Para cada campo busca un def de ese tipo con ese defName.'], ['If you take a def out of the mod, take its line out too (the game would say it in red).', 'Si quitas un def del mod, quita también su línea (el juego lo diría en rojo).']],
  },
  {
    id: 'empty', icon: '📄', t: ['An empty class', 'Una clase vacía'], ex: ['Helper', 'Ayuda'], main: '{N}',
    d: ['Only the frame, to write from nothing.', 'Solo el marco, para escribir desde cero.'],
    code: `using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace {NS}
{
    public static class {N}             // «static: there is only one, and it is used by its name: {N}.Hello()¦static: solo hay una, y se usa por su nombre: {N}.Hello()»
    {
        public static void Hello()
        {
            Log.Message("{N}");         // «it appears in the log of the game (dev mode)¦sale en el registro del juego (modo desarrollador)»
        }
    }
}
`,
    steps: [],
  },
];

// Words of C# in plain words: what the box says when the mouse is on them.
window.CODE_WORDS = {
  using: ['Brings the names of a "family" of classes, so you can write Pawn and not Verse.Pawn.', 'Trae los nombres de una "familia" de clases, para poder escribir Pawn y no Verse.Pawn.'],
  namespace: ['The family name of your classes. In the XML it goes before the class: {NS}.MyClass.', 'El apellido de tus clases. En el XML va delante de la clase: {NS}.MiClase.'],
  class: ['A kind of thing: what it knows (its fields) and what it can do (its methods). After : comes the class it grows from.', 'Un tipo de cosa: lo que sabe (sus campos) y lo que sabe hacer (sus métodos). Después de : va la clase de la que nace.'],
  struct: ['Like a class, but small and copied each time it is handed over (IntVec3, Color…).', 'Como una clase, pero pequeña, y se copia cada vez que se pasa (IntVec3, Color…).'],
  enum: ['A list of names to choose from.', 'Una lista de nombres para elegir.'], interface: ['A promise: "whoever has me knows how to do these methods".', 'Una promesa: "quien me tiene sabe hacer estos métodos".'],
  public: ['Everybody can see and use it. The fields the XML fills in must be public (or have [LoadAlias]).', 'Todos lo pueden ver y usar. Los campos que rellena el XML tienen que ser public.'], private: ['Only this class sees it.', 'Solo lo ve esta clase.'], protected: ['Only this class and the ones that grow from it see it.', 'Solo lo ven esta clase y las que nacen de ella.'], internal: ['Only the classes of this DLL see it.', 'Solo lo ven las clases de esta DLL.'],
  static: ['There is only one for everybody; it is used by the name of the class. It is NOT saved, and it stays when another game is loaded.', 'Solo hay uno para todos; se usa por el nombre de la clase. NO se guarda, y sigue ahí al cargar otra partida.'],
  readonly: ['It gets its value once and never changes.', 'Recibe su valor una vez y no cambia nunca.'], const: ['A value that never changes, written in the code itself.', 'Un valor que no cambia nunca, escrito en el propio código.'],
  virtual: ['The classes that grow from this one can change this method (with override).', 'Las clases que nacen de esta pueden cambiar este método (con override).'], override: ['Takes the place of the method of its parent. base.Name(...) still does what the parent did.', 'Ocupa el lugar del método de su padre. base.Nombre(...) sigue haciendo lo que hacía el padre.'], abstract: ['Not finished: the classes that grow from it must write it.', 'Sin terminar: las clases que nacen de ella tienen que escribirlo.'], sealed: ['Nothing can grow from it.', 'De ella no puede nacer nada.'],
  void: ['This method gives nothing back.', 'Este método no devuelve nada.'], return: ['The method ends here (and gives back what comes after).', 'El método termina aquí (y devuelve lo que va detrás).'], base: ['The class it grows from: base.CompTick() = "do what my parent does".', 'La clase de la que nace: base.CompTick() = "haz lo que hace mi padre".'], this: ['This very thing.', 'Esta misma cosa.'], new: ['Makes one: new List<Thing>() is a new empty list. (Before a member: it hides the one of the parent.)', 'Crea uno: new List<Thing>() es una lista nueva vacía. (Delante de un miembro: tapa el del padre.)'], null: ['Nothing. Asking something of "nothing" is the most common red error (NullReferenceException).', 'Nada. Pedirle algo a "nada" es el error rojo más común (NullReferenceException).'],
  if: ['Only when what is in brackets is true.', 'Solo cuando lo de los paréntesis es verdad.'], else: ['And if not…', 'Y si no…'], foreach: ['One by one, all of a list. Do not add or take out things of that same list inside (make a copy with .ToList()).', 'De uno en uno, todo lo de una lista. No añadas ni quites cosas de esa misma lista dentro (haz una copia con .ToList()).'], for: ['Repeat while counting: from; while; step.', 'Repetir contando: desde; mientras; paso.'], while: ['Repeat while it is true. If it never stops being true, the game freezes.', 'Repetir mientras sea verdad. Si nunca deja de serlo, el juego se congela.'], continue: ['Leave this one and go on with the next.', 'Deja este y sigue con el siguiente.'], break: ['Leave the loop.', 'Sal del bucle.'], switch: ['Choose between several cases.', 'Elegir entre varios casos.'], yield: ['"And also this one": the method gives several answers, one after another.', '"Y también este": el método da varias respuestas, una detrás de otra.'],
  int: ['A whole number.', 'Un número entero.'], float: ['A number with decimals; written with f: 1.5f', 'Un número con decimales; se escribe con f: 1.5f'], bool: ['true or false.', 'true (verdad) o false (mentira).'], string: ['A text, between "".', 'Un texto, entre "".'], var: ['"Guess the type from what comes after the =".', '"Adivina el tipo por lo que va detrás del =".'], true: ['Yes.', 'Sí.'], false: ['No.', 'No.'],
  is: ['Is it one of those? "thing is Pawn p" also gives it to you as p.', '¿Es uno de esos? "thing is Pawn p" además te lo da como p.'], as: ['Take it as one of those, or null when it is not.', 'Tómalo como uno de esos, o null si no lo es.'], typeof: ['The class itself, not one of its things.', 'La clase misma, no una de sus cosas.'], ref: ['The box itself, not a copy of what is inside: the method can change it.', 'La caja misma, no una copia de lo que hay dentro: el método puede cambiarla.'], out: ['A box where the method leaves another answer.', 'Una caja donde el método deja otra respuesta.'], try: ['Try this; if it breaks, go to catch.', 'Prueba esto; si se rompe, ve a catch.'], catch: ['What to do when what is in try breaks.', 'Qué hacer cuando se rompe lo de try.'], params: ['As many as you want, separated by commas.', 'Tantos como quieras, separados por comas.'], in: ['… of that list.', '… de esa lista.'],
};
