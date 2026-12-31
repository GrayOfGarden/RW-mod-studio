// Studio Events: SEEDS (plan 6, D2; makerfarm.js). A seed (CompProperties_StudioSeed on an item) says which plant grows from it. For that plant:
//  - whoever sows takes seeds and carries them to the field, up to 12 squares each time; without seeds that plant is not sown (needed = true).
//  - every harvest gives some seeds back. Each plant has a strain (0, +1, +2…): it comes from its seed, now and then a little better or worse;
//    a better strain grows faster and gives more, and its seeds carry it. The best seeds are always sown first: so a field gets better by itself,
//    and faster if you mark the best plants ("Keep for seed": they are cut for their seeds, three times as many, and give no crop).
//  - traders who sell vegetables sell seeds; at the start of a game you get some (start).
// Any plant can be used, of the game or of another mod: nothing of it is changed in its file (the comp is added when the game starts).
// The game's sowing work is wrapped, not replaced: it decides where and when as always (also with other mods that change it).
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
    public class CompProperties_StudioSeed : CompProperties
    {
        public ThingDef plant;
        public bool needed = true;                     // this plant cannot be sown without it
        public FloatRange perHarvest = new FloatRange(1f, 2f);
        public int strains = 5;                        // the best strain there is; 0 = no strains
        public float better = 0.12f, worse = 0.06f;    // when it is sown: chance of one more, and of one less
        public float growth = 0.05f, yield = 0.08f;    // for each strain
        public int start = 0;                          // seeds at the start of a game
        public bool traders = true; public IntRange stock = new IntRange(15, 50);
        public CompProperties_StudioSeed() { compClass = typeof(CompStudioSeed); }
        public override IEnumerable<string> ConfigErrors(ThingDef d) { foreach (var e in base.ConfigErrors(d)) yield return e; if (plant?.plant == null) yield return "its seed comp has no plant"; }
    }
    public class CompStudioSeed : ThingComp
    {
        public int strain;
        public CompProperties_StudioSeed Props => (CompProperties_StudioSeed)props;
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref strain, "strain"); }
        public override bool AllowStackWith(Thing other) => base.AllowStackWith(other) && (other.TryGetComp<CompStudioSeed>()?.strain ?? 0) == strain;
        public override void PostSplitOff(Thing piece) { base.PostSplitOff(piece); if (piece.TryGetComp<CompStudioSeed>() is CompStudioSeed c) c.strain = strain; }
        public override string TransformLabel(string label) => strain > 0 ? label + " +" + strain : label;
        public override string CompInspectStringExtra() => Props.plant == null ? null : StudioSay.T("They grow into: ", "De ellas sale: ") + Props.plant.label + (strain > 0 ? "\n" + StudioFarm.Tell(Props, strain) : "");
    }

    /// <summary>On the plant (added when the game starts).</summary>
    public class CompProperties_StudioCrop : CompProperties { public ThingDef seed; public CompProperties_StudioSeed how; public CompProperties_StudioCrop() { compClass = typeof(CompStudioCrop); } }
    public class CompStudioCrop : ThingComp
    {
        public int strain; public bool keep; float last = -1f;
        public CompProperties_StudioCrop Props => (CompProperties_StudioCrop)props;
        Plant Plant => parent as Plant;
        public static readonly List<CompStudioCrop> Kept = new List<CompStudioCrop>();
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref strain, "studioStrain"); Scribe_Values.Look(ref keep, "studioKeep"); }
        public override void PostSpawnSetup(bool again) { base.PostSpawnSetup(again); last = -1f; if (keep) Mark(true); }
        public override void PostDeSpawn(Map map, DestroyMode mode = DestroyMode.Vanish) { base.PostDeSpawn(map, mode); Kept.Remove(this); }
        public void Mark(bool on) { keep = on; Kept.Remove(this); if (on && parent.Spawned) Kept.Add(this); }
        // what the plant grew since the last time, and a little more
        public override void CompTickLong()
        {
            base.CompTickLong(); var p = Plant; if (p == null) return; float now = p.Growth;
            if (strain > 0 && last >= 0f && now > last && now < 1f) { p.Growth = Mathf.Min(1f, now + (now - last) * Props.how.growth * strain); now = p.Growth; }
            last = now;
        }
        public override IEnumerable<ThingDefCountClass> GetAdditionalHarvestYield()
        {
            var by = StudioFarm.WorkingAt(parent); Seeds(1f, by);
            var d = parent.def.plant; if (strain > 0 && d.harvestedThingDef != null) { int more = GenMath.RoundRandom(d.harvestYield * strain * Props.how.yield); if (more > 0) yield return new ThingDefCountClass(d.harvestedThingDef, more); }
        }
        public Thing Seeds(float times, Pawn by)
        {
            int n = GenMath.RoundRandom(Props.how.perHarvest.RandomInRange * times); if (n <= 0 || parent.MapHeld == null) return null;
            var t = StudioFarm.Make(Props.seed, n, strain); if (by != null && by.Faction != Faction.OfPlayer) t.SetForbidden(true); GenPlace.TryPlaceThing(t, by?.Position ?? parent.PositionHeld, parent.MapHeld, ThingPlaceMode.Near); return t;
        }
        public override string CompInspectStringExtra() { string s = strain > 0 ? StudioFarm.Tell(Props.how, strain) : null; if (keep) s = (s == null ? "" : s + "\n") + StudioSay.T("Kept for its seeds", "Se guarda para semilla"); return s; }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            yield return new Command_Toggle { defaultLabel = StudioSay.T("Keep for seed", "Guardar para semilla"), defaultDesc = StudioSay.T("When it is ripe it is cut for its seeds: three times as many, and no crop. Mark the best plants (their strain is written below) and the next field will be better.", "Cuando madure se corta para sacar semillas: el triple, y nada de cosecha. Marca las mejores plantas (su casta está escrita abajo) y el próximo campo será mejor."), icon = Props.seed.uiIcon, isActive = () => keep, toggleAction = () => Mark(!keep) };
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioFarm
    {
        public static readonly Dictionary<ThingDef, CompProperties_StudioCrop> Crops = new Dictionary<ThingDef, CompProperties_StudioCrop>();
        static StudioFarm()
        {
            var seeds = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.GetCompProperties<CompProperties_StudioSeed>()?.plant?.plant != null).ToList(); if (seeds.Count == 0) return;
            foreach (var s in seeds)
            {
                var how = s.GetCompProperties<CompProperties_StudioSeed>(); if (Crops.ContainsKey(how.plant)) continue; var c = new CompProperties_StudioCrop { seed = s, how = how }; Crops[how.plant] = c;
                if (how.plant.comps == null) how.plant.comps = new List<CompProperties>(); how.plant.comps.Add(c); c.ResolveReferences(how.plant); if (how.plant.descriptionHyperlinks == null) how.plant.descriptionHyperlinks = new List<DefHyperlink>(); how.plant.descriptionHyperlinks.Add(new DefHyperlink(s));
            }
            StudioThingWhen.Strain = t => t.TryGetComp<CompStudioCrop>()?.strain ?? t.TryGetComp<CompStudioSeed>()?.strain ?? 0;
            // the work of sowing: the game's own (or what another mod left there), with ours around it
            var f = typeof(WorkGiverDef).GetField("workerInt", BindingFlags.Instance | BindingFlags.NonPublic);
            foreach (var d in DefDatabase<WorkGiverDef>.AllDefsListForReading.Where(d => d.giverClass != null && typeof(WorkGiver_GrowerSow).IsAssignableFrom(d.giverClass)).ToList()) if (d.Worker is WorkGiver_Scanner w && !(w is WorkGiver_StudioSow)) f.SetValue(d, new WorkGiver_StudioSow { def = d, inner = w });
            // whoever sells vegetables sells seeds
            var sold = seeds.Where(s => s.GetCompProperties<CompProperties_StudioSeed>().traders).ToList(); if (sold.Count == 0) return; var veg = ThingDef.Named("RawPotatoes");
            foreach (var k in DefDatabase<TraderKindDef>.AllDefsListForReading) if (k.stockGenerators != null && k.stockGenerators.Any(g => Sells(g, veg))) { var g = new StockGenerator_StudioSeeds { seeds = sold }; k.stockGenerators.Add(g); g.ResolveReferences(k); }
        }
        // some of them (books) cannot answer about a thing that is not theirs
        static bool Sells(StockGenerator g, ThingDef d) { if (g.GetType().Name.StartsWith("StockGenerator_Buy")) return false; try { return g.HandlesThingDef(d); } catch (Exception) { return false; } }
        public static Thing Make(ThingDef seed, int n, int strain) { var t = ThingMaker.MakeThing(seed); t.stackCount = Mathf.Clamp(n, 1, seed.stackLimit); if (t.TryGetComp<CompStudioSeed>() is CompStudioSeed c) c.strain = strain; return t; }
        public static Pawn WorkingAt(Thing t) => t.MapHeld?.mapPawns.AllPawnsSpawned.FirstOrDefault(p => p.CurJob != null && p.CurJob.targetA.Thing == t && p.Position.InHorDistOf(t.PositionHeld, 3f));
        public static string Tell(CompProperties_StudioSeed h, int n) => StudioSay.T("Strain", "Casta") + " +" + n + ": " + StudioSay.T("it grows ", "crece un ") + (h.growth * n).ToStringPercent() + StudioSay.T(" faster and gives ", " más rápido y da un ") + (h.yield * n).ToStringPercent() + StudioSay.T(" more", " más");
        public static int Next(CompProperties_StudioSeed h, int strain) { if (h.strains <= 0) return 0; float r = Rand.Value; return Mathf.Clamp(r < h.better ? strain + 1 : r < h.better + h.worse ? strain - 1 : strain, 0, h.strains); }
        public static JobDef JobOf(Type driver) => DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == driver);
        /// <summary>The seeds this person would take: the best strain first, then the nearest.</summary>
        public static Thing Seeds(Pawn p, ThingDef seed) => p.Map.listerThings.ThingsOfDef(seed).Where(t => !t.IsForbidden(p) && t.Spawned && p.Map.reservationManager.CanReserveStack(p, t, 10) > 0).OrderByDescending(t => t.TryGetComp<CompStudioSeed>()?.strain ?? 0).ThenBy(t => t.Position.DistanceToSquared(p.Position)).FirstOrDefault(t => p.CanReach(t, PathEndMode.ClosestTouch, p.NormalMaxDanger()));
        public static CompProperties_StudioCrop Needs(ThingDef plant) => plant != null && Crops.TryGetValue(plant, out var c) && c.how.needed ? c : null;
    }

    public class StockGenerator_StudioSeeds : StockGenerator
    {
        public List<ThingDef> seeds = new List<ThingDef>();
        public override IEnumerable<Thing> GenerateThings(RimWorld.Planet.PlanetTile forTile, Faction faction = null)
        {
            foreach (var s in seeds.InRandomOrder().Take(Rand.RangeInclusive(3, 6)).ToList()) foreach (var t in StockGeneratorUtility.TryMakeForStock(s, s.GetCompProperties<CompProperties_StudioSeed>().stock.RandomInRange, faction)) { if (t.TryGetComp<CompStudioSeed>() is CompStudioSeed c && Rand.Chance(0.25f)) c.strain = Math.Min(1, c.Props.strains); yield return t; }
        }
        public override bool HandlesThingDef(ThingDef d) => seeds.Contains(d);
    }

    /// <summary>Some seeds at the start of a game (or the first time the mod is on in one).</summary>
    public class GameComponent_StudioSeeds : GameComponent
    {
        bool given;
        public GameComponent_StudioSeeds(Game g) { }
        public override void ExposeData() { Scribe_Values.Look(ref given, "studioSeedsGiven"); }
        // when the first of them has landed, beside them
        public override void GameComponentTick() { if (!given && Find.TickManager.TicksGame % 60 == 0) Give(); }
        void Give()
        {
            var map = Find.AnyPlayerHomeMap; var first = map?.mapPawns.FreeColonistsSpawned.FirstOrDefault(); if (first == null) return; given = true; var at = first.Position;
            foreach (var c in StudioFarm.Crops.Values.Where(c => c.how.start > 0)) for (int n = c.how.start; n > 0; n -= c.seed.stackLimit) GenPlace.TryPlaceThing(StudioFarm.Make(c.seed, n, 0), at, map, ThingPlaceMode.Near);
        }
    }

    // ------------------------------------------------------------------------------------------------ sowing
    /// <summary>The game's work of sowing, that also looks for the seeds.</summary>
    public class WorkGiver_StudioSow : WorkGiver_Scanner
    {
        public WorkGiver_Scanner inner;
        public override ThingRequest PotentialWorkThingRequest => inner.PotentialWorkThingRequest; public override int MaxRegionsToScanBeforeGlobalSearch => inner.MaxRegionsToScanBeforeGlobalSearch; public override bool Prioritized => inner.Prioritized; public override bool AllowUnreachable => inner.AllowUnreachable; public override PathEndMode PathEndMode => inner.PathEndMode;
        public override bool ShouldSkip(Pawn p, bool forced = false) => inner.ShouldSkip(p, forced); public override Job NonScanJob(Pawn p) => inner.NonScanJob(p); public override Danger MaxPathDanger(Pawn p) => inner.MaxPathDanger(p); public override float GetPriority(Pawn p, TargetInfo t) => inner.GetPriority(p, t);
        public override IEnumerable<IntVec3> PotentialWorkCellsGlobal(Pawn p) => inner.PotentialWorkCellsGlobal(p); public override IEnumerable<Thing> PotentialWorkThingsGlobal(Pawn p) => inner.PotentialWorkThingsGlobal(p);
        public override bool HasJobOnThing(Pawn p, Thing t, bool forced = false) => inner.HasJobOnThing(p, t, forced); public override Job JobOnThing(Pawn p, Thing t, bool forced = false) => inner.JobOnThing(p, t, forced);
        public override string PostProcessedGerund(Job j) => inner.PostProcessedGerund(j); public override string JobInfo(Pawn p, Job j) => inner.JobInfo(p, j); public override ReservationLayerDef GetReservationLayer(Pawn p, LocalTargetInfo t) => inner.GetReservationLayer(p, t);
        // the last answer: a field asks for the same seeds many times in one go
        Pawn who; ThingDef what; int when = -1; Thing found;
        Thing Seeds(Pawn p, ThingDef seed) { int now = Find.TickManager.TicksGame; if (who != p || what != seed || when != now || found != null && !found.Spawned) { who = p; what = seed; when = now; found = StudioFarm.Seeds(p, seed); } return found; }
        static bool Sows(Job j) => j != null && j.def == JobDefOf.Sow && j.plantDefToSow != null;
        public override bool HasJobOnCell(Pawn p, IntVec3 c, bool forced = false)
        {
            var crop = StudioFarm.Needs(WorkGiver_Grower.CalculateWantedPlantDef(c, p.Map)); if (crop == null) return inner.HasJobOnCell(p, c, forced);
            var j = inner.JobOnCell(p, c, forced); if (!Sows(j)) return j != null; if (Seeds(p, crop.seed) != null) return true; JobFailReason.Is(StudioSay.T("no ", "no hay ") + crop.seed.label); return false;
        }
        public override Job JobOnCell(Pawn p, IntVec3 c, bool forced = false)
        {
            var j = inner.JobOnCell(p, c, forced); if (!Sows(j)) return j; var crop = StudioFarm.Needs(j.plantDefToSow); if (crop == null) return j;
            var seed = Seeds(p, crop.seed); if (seed == null) { JobFailReason.Is(StudioSay.T("no ", "no hay ") + crop.seed.label); return null; } var def = StudioFarm.JobOf(typeof(JobDriver_StudioSow)); if (def == null) return j;
            int most = Mathf.Min(12, p.Map.reservationManager.CanReserveStack(p, seed, 10), p.carryTracker.MaxStackSpaceEver(seed.def)); var r = JobMaker.MakeJob(def, c, seed); r.plantDefToSow = j.plantDefToSow; r.targetQueueA = new List<LocalTargetInfo>();
            var field = c.GetPlantToGrowSettable(p.Map); if (field != null) foreach (var x in field.Cells.Where(x => x != c && x.InHorDistOf(c, 6f)).OrderBy(x => x.DistanceToSquared(c)).Take(40)) { if (r.targetQueueA.Count + 1 >= most) break; var k = inner.JobOnCell(p, x, forced); if (Sows(k) && k.plantDefToSow == j.plantDefToSow) r.targetQueueA.Add(x); }
            r.count = r.targetQueueA.Count + 1; return r;
        }
    }

    /// <summary>Takes the seeds, and sows square after square with the game's own steps. A = the square, B = the seeds.</summary>
    public class JobDriver_StudioSow : JobDriver_PlantSow
    {
        static readonly FieldInfo Done = typeof(JobDriver_PlantSow).GetField("sowWorkDone", BindingFlags.Instance | BindingFlags.NonPublic);
        public override bool TryMakePreToilReservations(bool errorOnFailed)
        {
            if (!pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed) || !pawn.Reserve(job.targetB, job, 10, Mathf.Min(job.count, job.targetB.Thing.stackCount), null, errorOnFailed)) return false;
            if (job.targetQueueA != null) pawn.ReserveAsManyAsPossible(job.targetQueueA, job); return true;
        }
        IEnumerable<Toil> Sow() => base.MakeNewToils();
        Thing InHand => pawn.carryTracker.CarriedThing is Thing t && t.TryGetComp<CompStudioSeed>()?.Props.plant == job.plantDefToSow ? t : null;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.ClosestTouch).FailOnDespawnedNullOrForbidden(TargetIndex.B); yield return Toils_Haul.StartCarryThing(TargetIndex.B);
            var game = Sow().ToList(); game[0].FailOn(() => InHand == null); foreach (var t in game) yield return t;
            var next = ToilMaker.MakeToil("StudioSown"); next.defaultCompleteMode = ToilCompleteMode.Instant;
            next.initAction = () =>
            {
                var p = job.targetA.Thing as Plant; var seed = InHand; if (seed == null) { if (p != null && !p.Destroyed) p.Destroy(); EndJobWith(JobCondition.Incompletable); return; }
                var c = p?.TryGetComp<CompStudioCrop>(); if (c != null) c.strain = StudioFarm.Next(c.Props.how, seed.TryGetComp<CompStudioSeed>().strain); p?.TryGetComp<CompEvents>()?.WasSown(pawn); seed.SplitOff(1).Destroy();
                if (job.targetQueueA.NullOrEmpty() || InHand == null) return; job.targetA = job.targetQueueA[0]; job.targetQueueA.RemoveAt(0); Done.SetValue(this, 0f); JumpToToil(game[0]);
            };
            yield return next;
        }
    }

    // ------------------------------------------------------------------------------------------------ the plants kept for seed
    public class WorkGiver_StudioSeedPick : WorkGiver_Scanner
    {
        public override PathEndMode PathEndMode => PathEndMode.Touch;
        public override IEnumerable<Thing> PotentialWorkThingsGlobal(Pawn p) => CompStudioCrop.Kept.Where(c => c.parent.Map == p.Map).Select(c => (Thing)c.parent);
        public override bool ShouldSkip(Pawn p, bool forced = false) => !CompStudioCrop.Kept.Any(c => c.parent.Map == p.Map);
        public override bool HasJobOnThing(Pawn p, Thing t, bool forced = false) => t is Plant g && g.HarvestableNow && g.Growth >= 0.98f && !t.IsForbidden(p) && !t.IsBurning() && p.CanReserve(t, 1, -1, null, forced);
        public override Job JobOnThing(Pawn p, Thing t, bool forced = false) { var d = StudioFarm.JobOf(typeof(JobDriver_StudioSeedPick)); return d == null ? null : JobMaker.MakeJob(d, t); }
    }
    public class JobDriver_StudioSeedPick : JobDriver
    {
        public override bool TryMakePreToilReservations(bool e) => pawn.Reserve(job.targetA, job, 1, -1, null, e);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A); yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var w = Toils_General.Wait(300).WithProgressBarToilDelay(TargetIndex.A).WithEffect(EffecterDefOf.Harvest_Plant, TargetIndex.A); w.FailOnCannotTouch(TargetIndex.A, PathEndMode.Touch); w.activeSkill = () => SkillDefOf.Plants; w.tickIntervalAction = d => pawn.skills?.Learn(SkillDefOf.Plants, 0.085f * d); yield return w;
            yield return Toils_General.Do(() => { var p = job.targetA.Thing as Plant; p.TryGetComp<CompStudioCrop>()?.Seeds(3f, pawn); p.TryGetComp<CompEvents>()?.FireExternal(Trigger.Harvested, pawn); p.PlantCollected(pawn, PlantDestructionMode.Cut); });
        }
    }

    /// <summary>A field waits for seeds and there are none.</summary>
    public class Alert_StudioSeeds : Alert
    {
        string names = "";
        public Alert_StudioSeeds() { defaultLabel = StudioSay.T("Fields without seeds", "Campos sin semillas"); defaultPriority = AlertPriority.Medium; }
        public override TaggedString GetExplanation() => StudioSay.T("There are squares to sow and no seeds for them:\n", "Hay casillas por sembrar y no hay semillas:\n") + names + StudioSay.T("\n\nHarvest some of those plants, take seeds out of the crop at a crafting spot, or buy them from who sells vegetables.", "\n\nCosecha alguna de esas plantas, saca semillas de lo cosechado en un lugar de fabricación, o cómpralas a quien venda verduras.");
        public override AlertReport GetReport()
        {
            if (StudioFarm.Crops.Count == 0) return false; var need = new HashSet<ThingDef>();
            foreach (var m in Find.Maps) if (m.IsPlayerHome) foreach (var f in m.zoneManager.AllZones.OfType<Zone_Growing>().Where(z => z.allowSow).Cast<IPlantToGrowSettable>().Concat(m.listerBuildings.allBuildingsColonist.OfType<Building_PlantGrower>()))
            { var c = StudioFarm.Needs(f.GetPlantDefToGrow()); if (c != null && !need.Contains(c.seed) && m.listerThings.ThingsOfDef(c.seed).Count == 0 && f.Cells.Any(x => x.GetPlant(m)?.def != c.how.plant)) need.Add(c.seed); }
            if (need.Count == 0) return false; names = string.Join("\n", need.Select(d => " - " + d.label)); return true;
        }
    }
}
