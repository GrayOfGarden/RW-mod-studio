// Studio Events: AGEING (plan 6, D5; makerfarm.js). A building where something is put in, waits, and comes out as another thing: cheese, wine, compost, dried
// meat… CompProperties_StudioAging on any building: ways = what goes in (a thing or a category), how many for how many, days, the temperature it likes.
// People fill it and empty it by themselves (hauling), as the barrel of the game. If it has power or fuel, it only works with them.
// Too cold or too hot: it goes on ten times slower (or it spoils: spoils = true, after a day of bad weather). best = left longer it becomes something better.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public class StudioAgingWay
    {
        public ThingDef from; public ThingCategoryDef fromCategory; public int need = 1;   // so many of these…
        public ThingDef to; public int give = 1;                                           // …make so many of these
        public float days = 6f; public FloatRange temperature = new FloatRange(-999f, 999f); public bool spoils;
        public ThingDef best; public float bestDays = 15f;                                 // left this many days more, it is this instead
        // of a category, not the meat of people, of insects or worse: for that, name the thing itself
        static bool Odd(ThingDef d) => d.IsIngestible && (d.defName == "Meat_Twisted" || FoodUtility.GetMeatSourceCategory(d) == MeatSourceCategory.Humanlike || FoodUtility.GetMeatSourceCategory(d) == MeatSourceCategory.Insect);
        public bool Takes(ThingDef d) => d == from || fromCategory != null && !Odd(d) && (d.thingCategories?.Any(c => c == fromCategory || c.Parents.Contains(fromCategory)) ?? false);
        public string FromLabel => from != null ? from.label : fromCategory?.label ?? "?";
    }
    public class CompProperties_StudioAging : CompProperties
    {
        public List<StudioAgingWay> ways = new List<StudioAgingWay>(); public int capacity = 25; public bool bar = true;
        public CompProperties_StudioAging() { compClass = typeof(CompStudioAging); }
        public override IEnumerable<string> ConfigErrors(ThingDef d) { foreach (var e in base.ConfigErrors(d)) yield return e; if (ways.Count == 0 || ways.Any(w => w.to == null || w.from == null && w.fromCategory == null)) yield return "its ageing comp needs what goes in and what comes out"; }
    }
    public class CompStudioAging : ThingComp
    {
        public int way, count; public float progress, extra, bad; public bool waitBest;
        public CompProperties_StudioAging Props => (CompProperties_StudioAging)props;
        public StudioAgingWay Way => Props.ways[Mathf.Clamp(way, 0, Props.ways.Count - 1)];
        public int Room => Ready ? 0 : Props.capacity - count;
        public bool Ready => count > 0 && progress >= 1f;
        public bool IsBest => Ready && Way.best != null && extra >= 1f;
        public bool TakeNow => Ready && (!waitBest || Way.best == null || IsBest) && Out() > 0;
        public bool Working => !(parent.GetComp<CompPowerTrader>() is CompPowerTrader p && !p.PowerOn) && !(parent.GetComp<CompRefuelable>() is CompRefuelable f && !f.HasFuel) && !(parent.GetComp<CompFlickable>() is CompFlickable s && !s.SwitchIsOn);
        public bool LikesIt => Way.temperature.Includes(parent.AmbientTemperature);
        int Out() => count / Mathf.Max(1, Way.need) * Way.give;
        void Tell(Trigger t, Thing other) => parent.GetComp<CompEvents>()?.FireExternal(t, other);
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref way, "agingWay"); Scribe_Values.Look(ref count, "agingCount"); Scribe_Values.Look(ref progress, "agingProgress"); Scribe_Values.Look(ref extra, "agingExtra"); Scribe_Values.Look(ref bad, "agingBad"); Scribe_Values.Look(ref waitBest, "agingWaitBest"); }
        public override void CompTick() { base.CompTick(); if (parent.IsHashIntervalTick(250)) Go(250); }
        public override void CompTickRare() { base.CompTickRare(); Go(250); }
        public override void CompTickLong() { base.CompTickLong(); Go(2000); }
        public void Go(int ticks)
        {
            if (count <= 0 || !parent.Spawned || !Working) return; float d = ticks / 60000f; bool ok = LikesIt;
            if (Ready) { if (Way.best != null && extra < 1f && ok) extra += d / Mathf.Max(0.01f, Way.bestDays); return; }
            if (!ok && Way.spoils) { bad += d; if (bad >= 1f) { Messages.Message(StudioSay.T("What was in this was lost to the temperature: ", "Lo que había dentro se echó a perder por la temperatura: ") + parent.LabelShort, parent, MessageTypeDefOf.NegativeEvent); Empty(); return; } } else if (ok && bad > 0f) bad = Mathf.Max(0f, bad - d);
            progress += d / Mathf.Max(0.01f, Way.days) * (ok ? 1f : 0.1f); if (progress >= 1f) { progress = 1f; Tell(Trigger.AgeReady, null); }
        }
        public void Empty() { count = 0; progress = extra = bad = 0f; }
        public int Put(Thing t, Pawn by) { int n = Mathf.Min(Room, t.stackCount); if (n <= 0 || !Way.Takes(t.def)) return 0; progress = progress * count / (count + n); count += n; t.SplitOff(n).Destroy(); Tell(Trigger.AgeFilled, by); return n; }
        /// <summary>What comes out, in piles. Empty when it is not ready.</summary>
        public List<Thing> Take(Pawn by)
        {
            var l = new List<Thing>(); if (!Ready) return l; var d = IsBest ? Way.best : Way.to; int n = Out(); while (n > 0) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); t.stackCount = Mathf.Min(n, d.stackLimit); n -= t.stackCount; if (t.TryGetComp<CompQuality>() is CompQuality q) q.SetQuality(QualityUtility.GenerateQualityCreatedByPawn(by?.skills?.GetSkill(SkillDefOf.Cooking).Level ?? 5, false), ArtGenerationContext.Colony); l.Add(t); }
            Empty(); Tell(Trigger.AgeTaken, by); return l;
        }
        // broken or taken down: what was ready is not lost
        public override void PostDestroy(DestroyMode mode, Map map) { base.PostDestroy(mode, map); if (map != null && mode != DestroyMode.Vanish && Ready) foreach (var t in Take(null)) GenPlace.TryPlaceThing(t, parent.Position, map, ThingPlaceMode.Near); }
        public override string CompInspectStringExtra()
        {
            var w = Way; string s = StudioSay.T("Inside: ", "Dentro: ") + count + " / " + Props.capacity + " " + w.FromLabel + " → " + w.to.label; if (count <= 0) return s;
            if (Ready) { s += "\n" + (IsBest ? StudioSay.T("The best it can be: ", "En su mejor punto: ") + w.best.label : StudioSay.T("Ready", "Listo") + (w.best != null ? StudioSay.T(". It will be ", ". Será ") + w.best.label + StudioSay.T(" in ", " en ") + ((1f - extra) * w.bestDays).ToString("0.#") + StudioSay.T(" days", " días") : "")); return s; }
            s += "\n" + progress.ToStringPercent() + ", " + ((1f - progress) * w.days).ToString("0.#") + StudioSay.T(" days left", " días más");
            if (!Working) s += "\n" + StudioSay.T("It is stopped: it needs power or fuel", "Está parado: necesita electricidad o combustible"); else if (!LikesIt) s += "\n" + StudioSay.T("Bad temperature (it likes ", "Mala temperatura (le gusta de ") + w.temperature.min.ToStringTemperature("F0") + " ~ " + w.temperature.max.ToStringTemperature("F0") + ")" + (w.spoils ? StudioSay.T(": it is spoiling", ": se está echando a perder") : StudioSay.T(": very slow", ": muy lento"));
            return s;
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g; if (parent.Faction != Faction.OfPlayer) yield break;
            if (Props.ways.Count > 1) yield return new Command_Action
            {
                defaultLabel = StudioSay.T("Make: ", "Hacer: ") + Way.to.label, defaultDesc = StudioSay.T("Choose what is put in it. It can only be changed while it is empty.", "Elige qué se mete dentro. Solo se puede cambiar cuando está vacío."), icon = Way.to.uiIcon, Disabled = count > 0, disabledReason = StudioSay.T("It is not empty.", "No está vacío."),
                action = () => Find.WindowStack.Add(new FloatMenu(Props.ways.Select((w, i) => new FloatMenuOption(w.FromLabel.CapitalizeFirst() + " → " + w.to.label + " (" + w.days.ToString("0.#") + StudioSay.T(" days)", " días)"), () => { if (count <= 0) way = i; })).ToList())),
            };
            if (Way.best != null) yield return new Command_Toggle { defaultLabel = StudioSay.T("Wait for the best", "Esperar a lo mejor"), defaultDesc = StudioSay.T("Nobody takes it out until it has become ", "Nadie lo saca hasta que se haya convertido en ") + Way.best.label + ".", icon = Way.best.uiIcon, isActive = () => waitBest, toggleAction = () => waitBest = !waitBest };
            if (DebugSettings.ShowDevGizmos && count > 0) yield return new Command_Action { defaultLabel = "DEV: ready", action = () => { if (!Ready) progress = 0.9999f; else extra = 1f; Go(250); } };
        }
        static readonly Material Dark = SolidColorMaterials.SimpleSolidColorMaterial(new Color(0.3f, 0.3f, 0.3f)); static readonly Material Raw = SolidColorMaterials.SimpleSolidColorMaterial(new Color(0.62f, 0.42f, 0.24f)), Done = SolidColorMaterials.SimpleSolidColorMaterial(new Color(0.9f, 0.85f, 0.2f));
        public override void PostDraw()
        {
            base.PostDraw(); if (!Props.bar || count <= 0) return; var at = parent.TrueCenter(); at.y = AltitudeLayer.BuildingOnTop.AltitudeFor(); at.z -= parent.RotatedSize.z * 0.5f - 0.12f;
            GenDraw.DrawFillableBar(new GenDraw.FillableBarRequest { center = at, size = new Vector2(0.55f, 0.09f), fillPercent = Mathf.Clamp01(progress), filledMat = Ready ? Done : Raw, unfilledMat = Dark, margin = 0.05f, rotation = Rot4.North });
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioAgingStartup { static StudioAgingStartup() { StudioThingWhen.Aged = t => t.TryGetComp<CompStudioAging>() is CompStudioAging c && c.count > 0 ? c.progress + Mathf.Clamp01(c.extra) : -1f; } }

    // ------------------------------------------------------------------------------------------------ filling it and emptying it
    public abstract class WorkGiver_StudioAging : WorkGiver_Scanner
    {
        public override ThingRequest PotentialWorkThingRequest => ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial); public override PathEndMode PathEndMode => PathEndMode.Touch;
        protected static IEnumerable<CompStudioAging> All(Pawn p) => p.Map.listerBuildings.allBuildingsColonist.Select(b => b.TryGetComp<CompStudioAging>()).Where(c => c != null);
        public override IEnumerable<Thing> PotentialWorkThingsGlobal(Pawn p) => All(p).Select(c => (Thing)c.parent);
        protected static CompStudioAging Of(Pawn p, Thing t, bool forced) { var c = t.TryGetComp<CompStudioAging>(); return c == null || t.Faction != p.Faction || t.IsForbidden(p) || t.IsBurning() || p.Map.designationManager.DesignationOn(t, DesignationDefOf.Deconstruct) != null || !p.CanReserve(t, 1, -1, null, forced) ? null : c; }
        protected static JobDef JobOf(Type driver) => DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == driver);
    }
    public class WorkGiver_StudioAgingFill : WorkGiver_StudioAging
    {
        public override bool ShouldSkip(Pawn p, bool forced = false) => !All(p).Any(c => c.Room > 0);
        static Thing Find(Pawn p, CompStudioAging c) { var w = c.Way; bool Good(Thing x) => w.Takes(x.def) && !x.IsForbidden(p) && p.CanReserve(x) && x.def != w.to && x.def != w.best; return GenClosest.ClosestThingReachable(p.Position, p.Map, w.from != null ? ThingRequest.ForDef(w.from) : ThingRequest.ForGroup(ThingRequestGroup.HaulableEver), PathEndMode.ClosestTouch, TraverseParms.For(p), 9999f, Good); }
        public override bool HasJobOnThing(Pawn p, Thing t, bool forced = false)
        {
            var c = Of(p, t, forced); if (c == null || c.Room <= 0 || !forced && c.progress > 0.5f) return false; if (!c.LikesIt) { JobFailReason.Is(StudioSay.T("bad temperature", "mala temperatura")); return false; }
            if (Find(p, c) != null) return true; JobFailReason.Is(StudioSay.T("no ", "no hay ") + c.Way.FromLabel); return false;
        }
        public override Job JobOnThing(Pawn p, Thing t, bool forced = false) { var c = Of(p, t, forced); var x = c == null ? null : Find(p, c); var d = JobOf(typeof(JobDriver_StudioAgingFill)); if (x == null || d == null) return null; var j = JobMaker.MakeJob(d, t, x); j.count = Mathf.Min(c.Room, x.def.stackLimit); return j; }
    }
    public class WorkGiver_StudioAgingTake : WorkGiver_StudioAging
    {
        public override bool ShouldSkip(Pawn p, bool forced = false) => !All(p).Any(c => c.Ready);
        public override bool HasJobOnThing(Pawn p, Thing t, bool forced = false) => Of(p, t, forced) is CompStudioAging c && (c.TakeNow || forced && c.Ready);
        public override Job JobOnThing(Pawn p, Thing t, bool forced = false) { var d = JobOf(typeof(JobDriver_StudioAgingTake)); return d == null ? null : JobMaker.MakeJob(d, t); }
    }
    public class JobDriver_StudioAgingFill : JobDriver
    {
        CompStudioAging C => job.targetA.Thing.TryGetComp<CompStudioAging>();
        public override bool TryMakePreToilReservations(bool e) => pawn.Reserve(job.targetA, job, 1, -1, null, e) && pawn.Reserve(job.targetB, job, 1, -1, null, e);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A); this.FailOnBurningImmobile(TargetIndex.A); AddEndCondition(() => C.Room > 0 ? JobCondition.Ongoing : JobCondition.Succeeded);
            var again = Toils_Reserve.Reserve(TargetIndex.B); yield return Toils_General.DoAtomic(() => job.count = C.Room); yield return again;
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.ClosestTouch).FailOnDespawnedNullOrForbidden(TargetIndex.B).FailOnSomeonePhysicallyInteracting(TargetIndex.B);
            yield return Toils_Haul.StartCarryThing(TargetIndex.B, false, true).FailOnDestroyedNullOrForbidden(TargetIndex.B); yield return Toils_Haul.CheckForGetOpportunityDuplicate(again, TargetIndex.B, TargetIndex.None, true);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch); yield return Toils_General.Wait(200).FailOnDestroyedNullOrForbidden(TargetIndex.B).FailOnCannotTouch(TargetIndex.A, PathEndMode.Touch).WithProgressBarToilDelay(TargetIndex.A);
            yield return Toils_General.Do(() => { if (pawn.carryTracker.CarriedThing is Thing t) C.Put(t, pawn); });
        }
    }
    public class JobDriver_StudioAgingTake : JobDriver
    {
        CompStudioAging C => job.targetA.Thing.TryGetComp<CompStudioAging>();
        public override bool TryMakePreToilReservations(bool e) => pawn.Reserve(job.targetA, job, 1, -1, null, e);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A); this.FailOnBurningImmobile(TargetIndex.A); yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            yield return Toils_General.Wait(200).FailOnCannotTouch(TargetIndex.A, PathEndMode.Touch).WithProgressBarToilDelay(TargetIndex.A);
            // put down next to it: the first pile goes to its place with whoever took it out, the rest is hauled as anything else
            yield return Toils_General.Do(() => { Thing first = null; foreach (var t in C.Take(pawn)) { GenPlace.TryPlaceThing(t, pawn.Position, Map, ThingPlaceMode.Near, out var put); first = first ?? put; } if (first != null && HaulAIUtility.HaulToStorageJob(pawn, first, false) is Job h) pawn.jobs.jobQueue.EnqueueFirst(h); });
        }
    }
}
