// Studio Events, part 10: a body part for everyone (people, live-birth animals, the races you list) and what it produces.
//  - StudioBodyPartDef: the part (any BodyPartDef, yours or the game's), how many (1, or 2 = left / right), its coverage,
//    and who gets it. At start-up the part is added as the LAST part of those bodies' core part, so saved games keep the
//    index of every other part.
//  - Its own rules (ModExtension_Events on the def): "When it is added / grows up / gives birth / now and then / it was
//    collected" -> any action (a hediff on this part, removing one…), with a man / woman condition (rule field gender).
//  - Product (optional): fills over time while the pawn has a hediff (e.g. "producing"); collected by the pawn itself or
//    by others (right click on the pawn), and handlers collect it from animals by themselves (WorkGiver).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public class StudioBodyPartDef : Def
    {
        public BodyPartDef part;
        [MustTranslate] public string customLabel;           // empty: the part's own label; with count 2: "left …" / "right …"
        public int count = 1;
        public float coverage = 0.02f;
        public BodyPartDepth depth = BodyPartDepth.Outside;
        public BodyPartHeight height = BodyPartHeight.Middle;
        public List<BodyPartGroupDef> groups = new List<BodyPartGroupDef>();
        // who gets it
        public bool people = true, liveBirthAnimals = false, allAnimals = false;
        public List<ThingDef> races = new List<ThingDef>();     // and these
        public List<ThingDef> notRaces = new List<ThingDef>();  // never these
        // product
        public ThingDef product; public int productAmount = 10; public float daysToFull = 1f;
        public HediffDef needsHediff;                           // only fills while the pawn has this hediff
        public bool collectSelf = true, collectOthers = true, handlersCollectAnimals = true;
        public JobDef collectJob;                               // written by the Studio with the def
        [MustTranslate] public string collectLabel;            // "Collect {ITEM} from {PAWN}"

        public bool Gives(ThingDef d)
        {
            var r = d.race;
            if (r == null || notRaces.Contains(d)) return false;
            if (races.Contains(d)) return true;
            if (r.IsMechanoid || r.FleshType != FleshTypeDefOf.Normal) return false;   // mechs, insects, other flesh
            if (people && r.Humanlike) return true;
            if (r.Animal && allAnimals) return true;
            if (r.Animal && liveBirthAnimals) return d.comps == null || !d.comps.Any(c => c is CompProperties_EggLayer);
            return false;
        }
        public string LabelFor(int i) => count < 2 ? customLabel : ((i == 0 ? "left " : "right ") + (customLabel ?? part?.label));
        public bool HasPart(Pawn p) => p?.health?.hediffSet?.GetNotMissingParts().Any(x => x.def == part) ?? false;
        public bool Producing(Pawn p) => product != null && HasPart(p) && (needsHediff == null || p.health.hediffSet.HasHediff(needsHediff));
        public void Fire(Pawn p, Trigger on, Thing other = null)
        {
            var x = GetModExtension<ModExtension_Events>();
            var c = p.TryGetComp<CompStudioPart>();
            if (x == null || c == null) return;
            if (!c.states.TryGetValue(defName, out var st)) c.states[defName] = st = new RuleState();
            Runner.Fire(x.rules, st, on, new EventContext { self = p, holder = p, other = other, map = p.MapHeld, cell = p.PositionHeld });
        }
    }

    public class CompProperties_StudioPart : CompProperties { public CompProperties_StudioPart() { compClass = typeof(CompStudioPart); } }

    /// <summary>Per pawn: which parts were already "added" (their rule ran), how full each product is, its life stage.</summary>
    public class CompStudioPart : ThingComp
    {
        public Dictionary<string, float> full = new Dictionary<string, float>();
        public List<string> added = new List<string>();
        public int stage = -1;
        [Unsaved] public Dictionary<string, RuleState> states = new Dictionary<string, RuleState>();
        Pawn P => parent as Pawn;
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Collections.Look(ref full, "studioFull", LookMode.Value, LookMode.Value);
            Scribe_Collections.Look(ref added, "studioPartsAdded", LookMode.Value);
            Scribe_Values.Look(ref stage, "studioStage", -1);
            if (full == null) full = new Dictionary<string, float>();
            if (added == null) added = new List<string>();
        }
        public float Full(StudioBodyPartDef d) => full.TryGetValue(d.defName, out var f) ? f : 0f;
        public IEnumerable<StudioBodyPartDef> Defs => DefDatabase<StudioBodyPartDef>.AllDefsListForReading.Where(d => d.Gives(parent.def));
        public bool CanCollect(StudioBodyPartDef d) => d.product != null && Full(d) >= 0.5f && d.HasPart(P);
        string Label(StudioBodyPartDef d, Pawn from) => (d.collectLabel ?? "Collect {ITEM} from {PAWN}").Replace("{ITEM}", d.product.label).Replace("{PAWN}", from.LabelShort);

        // right click on this pawn (also on yourself)
        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn selPawn)
        {
            foreach (var o in base.CompFloatMenuOptions(selPawn)) yield return o;
            foreach (var d in Defs)
            {
                if (d.collectJob == null || !CanCollect(d)) continue;
                bool self = selPawn == parent;
                if (self ? !d.collectSelf : !d.collectOthers) continue;
                if (!self && !selPawn.CanReach(parent, PathEndMode.Touch, Danger.Deadly)) { yield return new FloatMenuOption(Label(d, P) + " (" + "NoPath".Translate() + ")", null); continue; }
                var dd = d;
                yield return new FloatMenuOption(Label(d, P), () => selPawn.jobs.TryTakeOrderedJob(StudioParts.MakeJob(dd, P), JobTag.Misc));
            }
        }
        public override string CompInspectStringExtra()
        {
            var lines = Defs.Where(d => d.product != null && d.Producing(P)).Select(d => d.product.LabelCap + ": " + Full(d).ToStringPercent()).ToList();
            return lines.Count == 0 ? null : string.Join("\n", lines);
        }
    }

    public static class StudioParts
    {
        static readonly FieldInfo AllPartsField = typeof(BodyDef).GetField("cachedAllParts", BindingFlags.Instance | BindingFlags.NonPublic);
        public static Job MakeJob(StudioBodyPartDef d, Pawn from) { var j = JobMaker.MakeJob(d.collectJob, from); j.count = d.productAmount; return j; }
        public static StudioBodyPartDef DefOfJob(JobDef j) => DefDatabase<StudioBodyPartDef>.AllDefsListForReading.FirstOrDefault(d => d.collectJob == j);
        /// <summary>The part on a body: the last children of its core part (keeps saved games' part indexes).</summary>
        public static bool AddTo(BodyDef body, StudioBodyPartDef d)
        {
            if (body?.corePart == null || d.part == null) return false;
            if (body.corePart.parts.Any(p => p.def == d.part)) return false;
            for (int i = 0; i < Math.Max(1, Math.Min(2, d.count)); i++)
            {
                var r = new BodyPartRecord { def = d.part, coverage = d.coverage, depth = d.depth, height = d.height, customLabel = d.LabelFor(i) };
                if (d.groups != null) r.groups.AddRange(d.groups);
                body.corePart.parts.Add(r);
            }
            // the body's lists again (they were built at load)
            (AllPartsField?.GetValue(body) as List<BodyPartRecord>)?.Clear();
            body.cachedPartsByTag.Clear(); body.cachedPartsByDef.Clear();
            body.ResolveReferences();
            return true;
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioPartsStartup
    {
        static StudioPartsStartup()
        {
            var defs = DefDatabase<StudioBodyPartDef>.AllDefsListForReading;
            if (defs.Count == 0) return;
            int bodies = 0, races = 0;
            foreach (var d in defs)
            {
                var raceDefs = DefDatabase<ThingDef>.AllDefsListForReading.Where(d.Gives).ToList();
                foreach (var body in raceDefs.Select(r => r.race.body).Where(b => b != null).Distinct()) if (StudioParts.AddTo(body, d)) bodies++;
                foreach (var r in raceDefs)
                {
                    if (r.comps == null) r.comps = new List<CompProperties>();
                    if (!r.comps.Any(c => c is CompProperties_StudioPart)) { r.comps.Add(new CompProperties_StudioPart()); races++; }
                }
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] body parts (" + string.Join(", ", defs.Select(d => d.defName)) + ") added to " + bodies + " bodies, " + races + " races");
        }
    }

    /// <summary>Rules over time (added, grows up, gives birth, now and then) and the products filling up.</summary>
    public class GameComponent_StudioParts : GameComponent
    {
        readonly HashSet<int> babiesSeen = new HashSet<int>();
        int selfTestAt = -1;
        public GameComponent_StudioParts(Game game) { }
        public override void FinalizeInit() { base.FinalizeInit(); selfTestAt = SelfTest.On && DefDatabase<StudioBodyPartDef>.DefCount > 0 ? Find.TickManager.TicksGame + 300 : -1; }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            int now = Find.TickManager.TicksGame;
            if (now % 250 != 0 || DefDatabase<StudioBodyPartDef>.DefCount == 0) return;
            if (selfTestAt > 0 && now >= selfTestAt) { selfTestAt = -1; SelfTestRun(); }
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    var c = p.TryGetComp<CompStudioPart>();
                    if (c == null || p.Dead) continue;
                    // grows up: its life stage goes up to the last (adult)
                    int st = p.ageTracker.CurLifeStageIndex;
                    bool grew = c.stage >= 0 && st > c.stage && st == p.RaceProps.lifeStageAges.Count - 1;
                    c.stage = st;
                    // a newborn: its mother "gives birth"
                    Pawn mother = null;
                    if (p.ageTracker.AgeBiologicalTicks < 2500 && babiesSeen.Add(p.thingIDNumber)) mother = p.GetMother();
                    foreach (var d in c.Defs)
                    {
                        if (!c.added.Contains(d.defName) && d.HasPart(p)) { c.added.Add(d.defName); d.Fire(p, Trigger.PartAdded); }
                        if (grew) d.Fire(p, Trigger.GrewUp);
                        if (mother != null && mother.TryGetComp<CompStudioPart>() != null) d.Fire(mother, Trigger.GaveBirth, p);
                        var x = d.GetModExtension<ModExtension_Events>();
                        if (x != null) foreach (var r in x.rules) if (r.on == Trigger.EveryTicks && r.interval > 0 && (now + p.thingIDNumber) % Math.Max(250, r.interval) < 250) { d.Fire(p, Trigger.EveryTicks); break; }
                        if (d.product != null && d.Producing(p)) c.full[d.defName] = Mathf.Min(1f, c.Full(d) + 250f / (Mathf.Max(0.05f, d.daysToFull) * 60000f));
                    }
                }
        }
        // self test: a woman and a man of the colony, rules "added" ran, the product is filled and collected by a job
        void SelfTestRun()
        {
            var d = DefDatabase<StudioBodyPartDef>.AllDefsListForReading.First();
            var map = Find.CurrentMap; if (map == null) return;
            var pawns = map.mapPawns.FreeColonistsSpawned.Where(d.HasPart).ToList();
            var withPart = map.mapPawns.AllPawnsSpawned.Count(d.HasPart);
            var noPart = map.mapPawns.AllPawnsSpawned.Where(p => !d.HasPart(p)).Select(p => p.def.label).Distinct().Take(6);
            Log.Message("[Studio Events] self test: " + withPart + " pawns have " + d.defName + "; without it: " + string.Join(", ", noPart));
            var a = pawns.FirstOrDefault(); var b = pawns.Skip(1).FirstOrDefault();
            if (a == null || b == null || d.product == null || d.collectJob == null) return;
            if (d.needsHediff != null && !a.health.hediffSet.HasHediff(d.needsHediff)) a.health.AddHediff(d.needsHediff, a.health.hediffSet.GetNotMissingParts().First(x => x.def == d.part));
            var c = a.TryGetComp<CompStudioPart>(); c.full[d.defName] = 1f;
            var opts = c.CompFloatMenuOptions(b).ToList();
            Log.Message("[Studio Events] self test: right-click options on " + a.LabelShort + " for " + b.LabelShort + ": " + string.Join(" | ", opts.Select(o => o.Label)));
            b.jobs.StartJob(StudioParts.MakeJob(d, a), JobCondition.InterruptForced);
        }
    }

    /// <summary>Go to the pawn (or stay, if it is yourself), collect for a while, the product appears, the rules "collected" run.</summary>
    public class JobDriver_StudioCollect : JobDriver
    {
        Pawn From => (Pawn)job.targetA.Thing;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => From == pawn || pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            if (From != pawn) yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var wait = Toils_General.Wait(300, TargetIndex.A);
            wait.initAction = () => { if (From != pawn && !From.Downed) PawnUtility.ForceWait(From, 320, pawn); };
            wait.WithProgressBarToilDelay(TargetIndex.A);
            yield return wait;
            var done = ToilMaker.MakeToil("StudioCollectDone");
            done.initAction = () =>
            {
                var d = StudioParts.DefOfJob(job.def); var c = From.TryGetComp<CompStudioPart>();
                if (d == null || c == null || d.product == null) return;
                int n = GenMath.RoundRandom(d.productAmount * c.Full(d));
                c.full[d.defName] = 0f;
                if (n > 0) { var t = ThingMaker.MakeThing(d.product); t.stackCount = Math.Min(n, d.product.stackLimit); GenPlace.TryPlaceThing(t, pawn.Position, pawn.Map, ThingPlaceMode.Near); }
                if (Prefs.DevMode) Log.Message("[Studio Events] " + pawn.LabelShort + " collected " + n + " " + d.product.label + " from " + From.LabelShort);
                d.Fire(From, Trigger.Collected, pawn);
            };
            done.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return done;
        }
    }

    /// <summary>Handlers collect the product from the colony's animals by themselves (like milking).</summary>
    public class WorkGiver_StudioCollect : WorkGiver_Scanner
    {
        public override PathEndMode PathEndMode => PathEndMode.Touch;
        public override IEnumerable<Thing> PotentialWorkThingsGlobal(Pawn pawn) => pawn.Map.mapPawns.SpawnedColonyAnimals.Where(a => a.TryGetComp<CompStudioPart>() is CompStudioPart c && c.Defs.Any(d => d.handlersCollectAnimals && d.collectJob != null && c.Full(d) >= 1f));
        public override bool ShouldSkip(Pawn pawn, bool forced = false) => DefDatabase<StudioBodyPartDef>.DefCount == 0;
        public override Job JobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            if (!(t is Pawn a) || !(a.TryGetComp<CompStudioPart>() is CompStudioPart c) || a.Downed || !pawn.CanReserve(a, 1, -1, null, forced)) return null;
            var d = c.Defs.FirstOrDefault(x => x.handlersCollectAnimals && x.collectJob != null && c.Full(x) >= (forced ? 0.5f : 1f) && x.HasPart(a));
            return d == null ? null : StudioParts.MakeJob(d, a);
        }
    }
}
