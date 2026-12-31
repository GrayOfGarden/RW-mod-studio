// Studio Events, part 18: WEARABLE HELPERS, JUMPS, MACHINES, THE STASIS LINK and MISSILES.
//  - Wearable helpers (ModExtension_StudioWearable on an apparel): a wheelchair, an exoskeleton, extra arms… raise a
//    capacity by an amount but only up to a limit (wheelchair: moving +50 % up to 80 %: 79 % -> 80 %, 5 % -> 55 %) through
//    a hediff of their own (Hediff_StudioBoost); comfort while worn and still ("feels like sitting"); taken off next to the
//    bed to sleep and put on again on waking (it is the owner's); another pawn can put it on a downed patient.
//  - Jumps (Verb_StudioJump + VerbProperties_StudioJump): a jetpack or any power: jumps only where the sky is open (no
//    roof along the way) and can do something on landing (PawnFlyer_StudioJump + ModExtension_StudioLanding).
//  - Machines (CompProperties_StudioMachine): a building that makes something while an operator works it and it has power
//    (like the deep drill): any product, how many, how much work, which skill learns.
//  - The stasis link (Building_StudioLinkPod): a pawn lies in the capsule in stasis and moves a designated robot that has
//    no mind of its own (ModExtension_StudioRemoteBody on its race): the robot gets the pawn's skills and name, and what the
//    robot learns the pawn learns. Unlinked, the robot lies dormant.
//  - Missiles (Building_StudioMissileConsole + a pad loaded with missiles + WorldObject_StudioMissile): a colonist uses the
//    console, a missile flies over the world map and hits a place: an explosion on a map, or a strike on a settlement
//    (it may be destroyed; its faction gets angry).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.AI.Group;
using Verse.Sound;

namespace __NS__
{
    // ===================================================== wearable helpers =====================================================
    public class StudioCapBoost { public PawnCapacityDef capacity; public float add = 0.5f; public float upTo = 0.8f; }

    public class ModExtension_StudioWearable : DefModExtension
    {
        public List<StudioCapBoost> boosts = new List<StudioCapBoost>();
        public HediffDef hediff;              // Hediff_StudioBoost: carries the boosts while worn
        public float comfort = 0f;            // feels like sitting (0.7 = an armchair) while worn and not walking
        public bool noChairs = false;         // with the mod's Harmony part: the wearer never takes a chair (a wheelchair)
        public bool offToSleep = false;       // left next to the bed to sleep, put on again on waking
        public HediffDef standIn;             // Hediff_StudioStandIn: a missing leg is held by it while worn (the game adds nothing to 0 %)
        public string drawTexPath; public float drawSize = 1.5f; public bool drawBehind = true;   // a picture with the pawn
    }

    /// <summary>A hediff whose capacity changes are worked out while it lasts (the wearable's boosts, capped).</summary>
    public class Hediff_StudioBoost : HediffWithComps
    {
        public bool suspended;
        HediffStage stage;
        public override HediffStage CurStage
        {
            get
            {
                if (stage == null) { stage = new HediffStage { becomeVisible = true, capMods = new List<PawnCapacityModifier>() }; Recalc(); }
                return suspended ? Empty : stage;
            }
        }
        static readonly HediffStage Empty = new HediffStage { capMods = new List<PawnCapacityModifier>() };
        public ModExtension_StudioWearable Source()
        {
            if (pawn?.apparel == null) return null;
            foreach (var a in pawn.apparel.WornApparel) { var x = a.def.GetModExtension<ModExtension_StudioWearable>(); if (x != null && x.hediff == def) return x; }
            return null;
        }
        /// <summary>For each boost: how much is missing up to the limit (never more than the boost), measured without this hediff.</summary>
        public void Recalc()
        {
            if (stage == null || pawn == null) return;
            var x = Source();
            var mods = new List<PawnCapacityModifier>();
            if (x != null)
            {
                suspended = true;
                try
                {
                    foreach (var b in x.boosts)
                    {
                        if (b.capacity == null) continue;
                        float now = PawnCapacityUtility.CalculateCapacityLevel(pawn.health.hediffSet, b.capacity);
                        float add = Mathf.Clamp(b.upTo - now, 0f, b.add);
                        if (add > 0.001f) mods.Add(new PawnCapacityModifier { capacity = b.capacity, offset = add });
                    }
                }
                finally { suspended = false; }
            }
            stage.capMods = mods;
            pawn.health.capacities?.Notify_CapacityLevelsDirty();
        }
        public override string LabelInBrackets => stage?.capMods?.Count > 0 ? string.Join(", ", stage.capMods.Select(m => m.capacity.label + " +" + m.offset.ToStringPercent())) : null;
    }

    /// <summary>A missing moving limb held up by a helper while it is worn (an added part that barely works: the boost does
    /// the rest). When the helper comes off the limb is missing again (not a fresh wound).</summary>
    public class Hediff_StudioStandIn : Hediff_AddedPart
    {
        public static void Ensure(Pawn p, HediffDef standIn)
        {
            var hs = p.health.hediffSet;
            foreach (var part in p.RaceProps.body.AllParts.Where(r => r.def.tags.Contains(BodyPartTagDefOf.MovingLimbCore) && hs.PartIsMissing(r) && (r.parent == null || !hs.PartIsMissing(r.parent))).ToList())
            {
                // the game won't add anything to a missing part: the part comes back first, then the stand-in takes it
                p.health.RestorePart(part, null, false);
                p.health.AddHediff(standIn, part);
            }
        }
        public static void RemoveAll(Pawn p)
        {
            foreach (var h in p.health.hediffSet.hediffs.OfType<Hediff_StudioStandIn>().ToList())
            {
                var part = h.Part;
                p.health.RemoveHediff(h);
                if (part == null) continue;
                var m = (Hediff_MissingPart)HediffMaker.MakeHediff(HediffDefOf.MissingBodyPart, p, part);
                m.IsFresh = false;
                p.health.AddHediff(m, part);
            }
        }
    }

    /// <summary>A wearable helper drawn with its picture (a wheelchair under the pawn, arms behind them).</summary>
    public class Apparel_StudioWearable : Apparel
    {
        Graphic g;
        public override void DrawWornExtras()
        {
            base.DrawWornExtras();
            var x = def.GetModExtension<ModExtension_StudioWearable>();
            var w = Wearer;
            if (x == null || x.drawTexPath.NullOrEmpty() || w == null || !w.Spawned) return;
            if (g == null) g = new GraphicData { texPath = x.drawTexPath, graphicClass = typeof(Graphic_Multi), drawSize = new Vector2(x.drawSize, x.drawSize) }.Graphic;
            var at = w.DrawPos; at.y += x.drawBehind ? -0.05f : 0.05f;
            g.Draw(at, w.Rotation, this);
        }
    }

    /// <summary>Every 60 ticks: boost hediffs on / off, comfort, off to sleep / back on waking (owners remembered).</summary>
    public class GameComponent_StudioWearables : GameComponent
    {
        public GameComponent_StudioWearables(Game game) { }
        Dictionary<Pawn, Thing> left = new Dictionary<Pawn, Thing>();   // a pawn's helper left next to the bed
        List<Pawn> tmpP; List<Thing> tmpT;
        bool any; int testAt = -1, testStep;
        Pawn testPawn; Thing testChair;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            any = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioWearable>());
            testAt = SelfTest.On && any ? Find.TickManager.TicksGame + 700 : -1;
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref left, "studioLeftHelpers", LookMode.Reference, LookMode.Reference, ref tmpP, ref tmpT);
            if (Scribe.mode == LoadSaveMode.PostLoadInit && left == null) left = new Dictionary<Pawn, Thing>();
        }
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame;
            if (testAt >= 0 && now >= testAt) SelfTestStep(now);
            if (!any || now % 60 != 0) return;
            using (Perf.Measure())
                foreach (var map in Find.Maps)
                    foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                        if (p.apparel != null && !p.Dead) Step(p, now);
        }
        public static bool NoChairs(Pawn p) => p?.apparel != null && Worn(p, out _) is ModExtension_StudioWearable x && x.noChairs;
        public static ModExtension_StudioWearable Worn(Pawn p, out Apparel a)
        {
            a = null;
            foreach (var x in p.apparel.WornApparel) { var e = x.def.GetModExtension<ModExtension_StudioWearable>(); if (e != null) { a = x; return e; } }
            return null;
        }
        void Step(Pawn p, int now)
        {
            var x = Worn(p, out var a);
            // boost hediffs: on while worn, off when not
            foreach (var h in p.health.hediffSet.hediffs.OfType<Hediff_StudioBoost>().ToList())
                if (x == null || h.def != x.hediff) p.health.RemoveHediff(h);
            // missing legs: held by a stand-in while worn, missing again when not
            if (x?.standIn != null) Hediff_StudioStandIn.Ensure(p, x.standIn);
            else if (p.health.hediffSet.hediffs.Any(h => h is Hediff_StudioStandIn)) Hediff_StudioStandIn.RemoveAll(p);
            if (x != null && x.hediff != null)
            {
                var h = p.health.hediffSet.GetFirstHediffOfDef(x.hediff) as Hediff_StudioBoost;
                if (h == null) { h = (Hediff_StudioBoost)HediffMaker.MakeHediff(x.hediff, p); p.health.AddHediff(h); }
                if (now % 250 < 60) h.Recalc();
            }
            if (x != null)
            {
                // feels like sitting
                if (x.comfort > 0f && p.Awake() && !(p.pather?.Moving ?? false)) p.needs?.comfort?.ComfortUsed(x.comfort);
                // asleep in bed: left next to the bed, forbidden so nobody hauls it away
                if (x.offToSleep && !p.Awake() && p.InBed())
                {
                    var bed = p.CurrentBed();
                    var cell = bed == null ? p.Position : GenAdj.CellsAdjacentCardinal(bed).Where(c => c.InBounds(p.Map) && c.Standable(p.Map)).DefaultIfEmpty(p.Position).First();
                    if (p.apparel.TryDrop(a, out var dropped, cell, true)) { left[p] = dropped; if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] wearable: " + p.LabelShort + " left " + dropped.LabelShort + " next to the bed"); }
                }
                return;
            }
            // awake again (or downed in bed): their helper, if it is still next to them, goes back on
            if (left.TryGetValue(p, out var t))
            {
                if (t == null || t.Destroyed) { left.Remove(p); return; }
                if (!p.Awake() || !t.Spawned || t.Map != p.Map) return;
                if (p.InBed() && !p.Downed) return;
                if (t.Position.DistanceTo(p.Position) > 3.5f) return;
                left.Remove(p);
                t.DeSpawn();
                p.apparel.Wear((Apparel)t, false);
                p.outfits?.forcedHandler?.SetForced((Apparel)t, true);
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] wearable: " + p.LabelShort + " took " + t.LabelShort + " again");
            }
        }
        // self test: a pawn loses both legs, gets the helper, its moving is shown before / after; then sleep and waking
        void SelfTestStep(int now)
        {
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { testAt = -1; return; }
            var d = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(z => z.GetModExtension<ModExtension_StudioWearable>() is ModExtension_StudioWearable e && e.boosts.Count > 0);
            if (d == null) { testAt = -1; return; }
            try
            {
                if (testStep == 0)
                {
                    testPawn = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer);
                    GenSpawn.Spawn(testPawn, CellFinder.RandomClosewalkCellNear(map.Center, map, 8), map);
                    foreach (var leg in testPawn.health.hediffSet.GetNotMissingParts().Where(r => r.def.defName == "Leg").ToList())
                        testPawn.health.AddHediff(HediffMaker.MakeHediff(HediffDefOf.MissingBodyPart, testPawn, leg), leg);
                    float before = testPawn.health.capacities.GetLevel(PawnCapacityDefOf.Moving);
                    testChair = ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
                    testPawn.apparel.Wear((Apparel)testChair, false);
                    Step(testPawn, 0);
                    var x = d.GetModExtension<ModExtension_StudioWearable>();
                    var h = testPawn.health.hediffSet.GetFirstHediffOfDef(x.hediff) as Hediff_StudioBoost; h?.Recalc();
                    testPawn.health.capacities.Notify_CapacityLevelsDirty();
                    float after = testPawn.health.capacities.GetLevel(PawnCapacityDefOf.Moving);
                    Log.Message("[Studio Events] self test: wearable " + d.defName + " on a pawn with no legs: moving " + before.ToStringPercent() + " -> " + after.ToStringPercent() + ", downed " + testPawn.Downed);
                    // a healthy pawn too (the limit)
                    var q = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(c => c != testPawn && !c.Downed && StudioVehicles.Of(c) == null && c.GetLord() == null);
                    if (q != null) try
                    {
                        float b2 = q.health.capacities.GetLevel(PawnCapacityDefOf.Moving);
                        var c2 = (Apparel)ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
                        q.apparel.Wear(c2, false); Step(q, 0);
                        (q.health.hediffSet.GetFirstHediffOfDef(x.hediff) as Hediff_StudioBoost)?.Recalc();
                        float a2 = q.health.capacities.GetLevel(PawnCapacityDefOf.Moving);
                        Log.Message("[Studio Events] self test: wearable " + d.defName + " on a healthy pawn: moving " + b2.ToStringPercent() + " -> " + a2.ToStringPercent());
                        q.apparel.Remove(c2); c2.Destroy(); Step(q, 0);
                    }
                    catch (Exception e2) { Log.Warning("[Studio Events] self test: wearable on a healthy pawn skipped: " + e2.Message); }
                    // to sleep: in a bed
                    if (x.offToSleep)
                    {
                        var bed = map.listerBuildings.allBuildingsColonist.OfType<Building_Bed>().FirstOrDefault();
                        if (bed == null) { bed = (Building_Bed)GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Bed, ThingDefOf.WoodLog), CellFinder.RandomClosewalkCellNear(map.Center, map, 6), map); bed.SetFaction(Faction.OfPlayer); }
                        testPawn.jobs.StartJob(JobMaker.MakeJob(JobDefOf.LayDown, bed), JobCondition.InterruptForced);
                        testPawn.Position = bed.Position;
                        testPawn.Notify_Teleported();
                        testPawn.jobs.StartJob(JobMaker.MakeJob(JobDefOf.LayDown, bed), JobCondition.InterruptForced);
                        testPawn.needs?.rest?.SetInitialLevel();
                        if (testPawn.needs?.rest != null) testPawn.needs.rest.CurLevel = 0.05f;
                    }
                    testStep = 1; testAt = now + 900;
                    return;
                }
                if (testPawn == null || testPawn.Dead || !testPawn.Spawned) { Log.Message("[Studio Events] self test: wearable: the test pawn is gone (another test took them)"); testAt = -1; return; }
                if (testStep == 1)
                {
                    Log.Message("[Studio Events] self test: wearable at bedtime: asleep " + !testPawn.Awake() + ", in bed " + testPawn.InBed() + ", still wearing it " + (Worn(testPawn, out _) != null) + ", left next to the bed " + left.ContainsKey(testPawn));
                    // wake up
                    RestUtility.WakeUp(testPawn);
                    if (testPawn.needs?.rest != null) testPawn.needs.rest.CurLevel = 1f;
                    testPawn.jobs.EndCurrentJob(JobCondition.InterruptForced);
                    testStep = 2; testAt = now + 300;
                    return;
                }
                Log.Message("[Studio Events] self test: wearable after waking: wearing it again " + (Worn(testPawn, out _) != null) + ", moving " + testPawn.health.capacities.GetLevel(PawnCapacityDefOf.Moving).ToStringPercent());
            }
            catch (Exception e) { Log.Error("[Studio Events] self test: wearable failed: " + e); }
            testAt = -1;
        }
    }

    /// <summary>Put a helper (wheelchair…) on a downed or bedridden patient: A = the helper, B = the patient.</summary>
    public class JobDriver_StudioDressOther : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(TargetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDestroyedOrNull(TargetIndex.A);
            this.FailOnDespawnedOrNull(TargetIndex.B);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.ClosestTouch);
            yield return Toils_Haul.StartCarryThing(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.Touch);
            yield return Toils_General.Wait(120).WithProgressBarToilDelay(TargetIndex.B);
            var put = ToilMaker.MakeToil("DressOther");
            put.initAction = () =>
            {
                var patient = TargetB.Thing as Pawn;
                var t = pawn.carryTracker.CarriedThing as Apparel;
                if (patient == null || t == null) return;
                pawn.carryTracker.innerContainer.Remove(t);
                patient.apparel.Wear(t, false);
                patient.outfits?.forcedHandler?.SetForced(t, true);
            };
            put.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return put;
        }
    }

    public class FloatMenuOptionProvider_StudioWearable : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn patient, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            if (me == null || patient == me || patient.Faction != me.Faction || patient.apparel == null) yield break;
            if (!patient.Downed && !patient.InBed()) yield break;
            if (GameComponent_StudioWearables.Worn(patient, out _) != null) yield break;
            var job = StudioVehicles.Job(typeof(JobDriver_StudioDressOther));
            if (job == null) yield break;
            var helper = GenClosest.ClosestThingReachable(me.Position, me.Map, ThingRequest.ForGroup(ThingRequestGroup.Apparel), PathEndMode.ClosestTouch, TraverseParms.For(me), 999f,
                t => t.def.HasModExtension<ModExtension_StudioWearable>() && !t.IsForbidden(me) && me.CanReserve(t));
            if (helper == null) yield break;
            yield return new FloatMenuOption("Put " + helper.LabelShort + " on " + patient.LabelShort, () => me.jobs.TryTakeOrderedJob(JobMaker.MakeJob(job, helper, patient), JobTag.Misc));
        }
    }

    // ========================================================= jumps =========================================================
    public class VerbProperties_StudioJump : VerbProperties
    {
        public bool openSky = true;           // only under the open sky: no roof at the start, the landing or along the way
        public ThingDef flyer;                // a PawnFlyer def with PawnFlyer_StudioJump (landing effects); empty = the game's
    }

    public class Verb_StudioJump : Verb_Jump
    {
        VerbProperties_StudioJump P => verbProps as VerbProperties_StudioJump;
        public override float EffectiveRange => verbProps.range > 0f ? verbProps.range : base.EffectiveRange;
        bool SkyOpen(IntVec3 from, IntVec3 to, Map map)
        {
            if (from.Roofed(map) || to.Roofed(map)) return false;
            foreach (var c in GenSight.PointsOnLineOfSight(from, to)) if (c.InBounds(map) && c.Roofed(map)) return false;
            return true;
        }
        public override bool CanHitTargetFrom(IntVec3 root, LocalTargetInfo targ)
        {
            if (P == null || !P.openSky) return base.CanHitTargetFrom(root, targ);
            // over walls is fine when nothing above is roofed
            return root.DistanceTo(targ.Cell) <= EffectiveRange && SkyOpen(root, targ.Cell, caster.Map);
        }
        public override bool ValidateTarget(LocalTargetInfo target, bool showMessages = true)
        {
            if (!base.ValidateTarget(target, showMessages)) return false;
            if (P != null && P.openSky && !SkyOpen(caster.Position, target.Cell, caster.Map))
            {
                if (showMessages) Messages.Message("It needs the open sky: there is a roof on the way.", MessageTypeDefOf.RejectInput, false);
                return false;
            }
            return true;
        }
        protected override bool TryCastShot() => JumpUtility.DoJump(CasterPawn, currentTarget, ReloadableCompSource, verbProps, null, default(LocalTargetInfo), P?.flyer);
    }

    public class ModExtension_StudioLanding : DefModExtension
    {
        public float radius = 0f; public DamageDef damage; public int amount = 10;
        public HediffDef hediff; public float hediffSeverity = 0.5f;   // on everyone else nearby
        public int stunTicks = 0;                                       // enemies nearby are stunned
        public bool fleck = true;
    }

    /// <summary>A jump that lands with a blast, a stun, a hediff on those around (ModExtension_StudioLanding on its def).</summary>
    public class PawnFlyer_StudioJump : PawnFlyer
    {
        protected override void RespawnPawn()
        {
            var p = FlyingPawn;
            base.RespawnPawn();
            var x = def.GetModExtension<ModExtension_StudioLanding>();
            if (x == null || p == null || !p.Spawned) return;
            var map = p.Map; var at = p.Position;
            if (x.fleck) FleckMaker.ThrowDustPuffThick(at.ToVector3Shifted(), map, 2.5f, Color.gray);
            if (x.damage != null && x.radius > 0f) GenExplosion.DoExplosion(at, map, x.radius, x.damage, p, x.amount, -1f, null, null, null, null, null, 0f, 1, null, null, 255, false, null, 0f, 1, 0f, false, null, new List<Thing> { p });
            if (x.radius > 0f && (x.hediff != null || x.stunTicks > 0))
                foreach (var o in map.mapPawns.AllPawnsSpawned.Where(o => o != p && o.Position.InHorDistOf(at, x.radius)).ToList())
                {
                    if (x.hediff != null) { var h = HediffMaker.MakeHediff(x.hediff, o); h.Severity = x.hediffSeverity; o.health.AddHediff(h); }
                    if (x.stunTicks > 0 && o.HostileTo(p)) o.stances?.stunner?.StunFor(x.stunTicks, p);
                }
        }
    }

    // ======================================================== machines ========================================================
    public class CompProperties_StudioMachine : CompProperties
    {
        public ThingDef product; public int count = 1;
        public float work = 1500f;            // work (ticks at normal skill) per batch
        public SkillDef skill;                // learns while working (empty: none)
        public StatDef speedStat;             // the operator's speed (empty: GeneralLaborSpeed)
        public bool needsPower = true;
        public CompProperties_StudioMachine() { compClass = typeof(CompStudioMachine); }
    }

    public class CompStudioMachine : ThingComp
    {
        public float progress;
        public CompProperties_StudioMachine Props => (CompProperties_StudioMachine)props;
        public bool CanWorkNow => (!Props.needsPower || (parent.TryGetComp<CompPowerTrader>()?.PowerOn ?? true) || StudioMachineTest.forcePower) && Props.product != null && !StudioFuel.NeedsFuelToWork(parent);
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref progress, "studioProgress"); }
        public void Work(Pawn p, int delta)
        {
            // a machine with a fuel list burns its tank while it works (fullHours of work = 100 %)
            if (!StudioFuel.BurnWhileWorking(parent, delta)) return;
            float speed = p.GetStatValue(Props.speedStat ?? StatDefOf.GeneralLaborSpeed);
            progress += speed * delta;
            if (Props.skill != null) p.skills?.Learn(Props.skill, 0.065f * delta);
            if (progress < Props.work) return;
            progress = 0f;
            var t = ThingMaker.MakeThing(Props.product, GenStuff.DefaultStuffFor(Props.product));
            int n = t.stackCount = Mathf.Max(1, Props.count);
            var at = parent.def.hasInteractionCell ? parent.InteractionCell : parent.Position;
            GenPlace.TryPlaceThing(t, at, parent.Map, ThingPlaceMode.Near);
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] machine " + parent.def.defName + " made " + n + " " + Props.product.defName + " (operator " + p.LabelShort + ")");
            StudioMachineTest.made++;
        }
        public override string CompInspectStringExtra() => Props.product == null ? null : "Making " + Props.product.label + ": " + (progress / Props.work).ToStringPercent() + (CanWorkNow ? "" : StudioFuel.NeedsFuelToWork(parent) ? " (needs fuel: " + StudioFuel.Describe(parent.def) + ")" : " (needs power)");
    }

    public class WorkGiver_StudioMachine : WorkGiver_Scanner
    {
        public override ThingRequest PotentialWorkThingRequest => ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial);
        public override PathEndMode PathEndMode => PathEndMode.InteractionCell;
        public override Danger MaxPathDanger(Pawn pawn) => Danger.Deadly;
        public override bool ShouldSkip(Pawn pawn, bool forced = false) => !pawn.Map.listerBuildings.allBuildingsColonist.Any(b => b.TryGetComp<CompStudioMachine>() is CompStudioMachine m && m.CanWorkNow);
        public override bool HasJobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            if (t.Faction != pawn.Faction || !(t is Building b)) return false;
            var m = b.TryGetComp<CompStudioMachine>();
            if (m == null || !m.CanWorkNow || b.IsForbidden(pawn) || b.IsBurning()) return false;
            if (b.Map.designationManager.DesignationOn(b, DesignationDefOf.Uninstall) != null) return false;
            return pawn.CanReserve(b, 1, -1, null, forced);
        }
        public override Job JobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            var j = StudioVehicles.Job(typeof(JobDriver_StudioOperateMachine));
            return j == null ? null : JobMaker.MakeJob(j, t, 1500, true);
        }
    }

    public class JobDriver_StudioOperateMachine : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            this.FailOnBurningImmobile(TargetIndex.A);
            this.FailOn(() => !(job.targetA.Thing.TryGetComp<CompStudioMachine>()?.CanWorkNow ?? false));
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.InteractionCell);
            var work = ToilMaker.MakeToil("OperateMachine");
            work.tickIntervalAction = (int delta) => job.targetA.Thing.TryGetComp<CompStudioMachine>()?.Work(work.actor, delta);
            work.defaultCompleteMode = ToilCompleteMode.Never;
            work.WithEffect(EffecterDefOf.Drill, TargetIndex.A);
            work.FailOnCannotTouch(TargetIndex.A, PathEndMode.InteractionCell);
            work.activeSkill = () => job.targetA.Thing.TryGetComp<CompStudioMachine>()?.Props.skill;
            yield return work;
        }
    }

    // ===================================================== the stasis link =====================================================
    public class ModExtension_StudioRemoteBody : DefModExtension
    {
        public HediffDef dormant;             // while nobody moves it (no consciousness: it lies still)
        public HediffDef linked;              // while someone moves it (no hunger, no tiredness)
    }
    public class ModExtension_StudioLinkPod : DefModExtension
    {
        public HediffDef shock;               // the pawn gets it when its robot dies while linked
        public bool copyName = true;
        public bool copyBio = true;           // the robot takes the sleeper's backstories and traits too (the same person)
        public bool shareMind = true;         // the robot starts with the sleeper's mood and memories; its new memories go to the sleeper
        public bool copyFamily = true;        // the sleeper's parents and children are the robot's too (not lovers: they'd have two)
    }

    /// <summary>A capsule: the pawn inside sleeps in stasis and moves its linked robot (gizmo "Link a robot").</summary>
    public class Building_StudioLinkPod : Building_CryptosleepCasket
    {
        public Pawn robot;
        Dictionary<SkillDef, float> lastRobotXp = new Dictionary<SkillDef, float>();
        List<SkillDef> tmpK; List<float> tmpV;
        bool linked;
        // the family the robot was given (removed when unlinked): A = the one who has the direct relation, B = the other
        List<Pawn> famA = new List<Pawn>(), famB = new List<Pawn>();
        List<PawnRelationDef> famDef = new List<PawnRelationDef>();
        // the robot's memories already given to the sleeper (not saved: after a load the robot's memories count as given)
        HashSet<Thought_Memory> passed = new HashSet<Thought_Memory>();
        public Pawn Sleeper => ContainedThing as Pawn;
        ModExtension_StudioLinkPod X => def.GetModExtension<ModExtension_StudioLinkPod>() ?? new ModExtension_StudioLinkPod();
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_References.Look(ref robot, "studioRobot");
            Scribe_Values.Look(ref linked, "studioLinked");
            Scribe_Collections.Look(ref lastRobotXp, "studioRobotXp", LookMode.Def, LookMode.Value, ref tmpK, ref tmpV);
            Scribe_Collections.Look(ref famA, "studioFamA", LookMode.Reference);
            Scribe_Collections.Look(ref famB, "studioFamB", LookMode.Reference);
            Scribe_Collections.Look(ref famDef, "studioFamDef", LookMode.Def);
            if (Scribe.mode == LoadSaveMode.PostLoadInit)
            {
                if (lastRobotXp == null) lastRobotXp = new Dictionary<SkillDef, float>();
                if (famA == null || famB == null || famDef == null || famA.Count != famDef.Count || famB.Count != famDef.Count) { famA = new List<Pawn>(); famB = new List<Pawn>(); famDef = new List<PawnRelationDef>(); }
                if (robot?.needs?.mood?.thoughts?.memories != null) foreach (var m in robot.needs.mood.thoughts.memories.Memories) passed.Add(m);
            }
        }
        public static bool IsRemote(Pawn p) => p?.def.GetModExtension<ModExtension_StudioRemoteBody>() != null;
        bool Powered => (this.TryGetComp<CompPowerTrader>()?.PowerOn ?? true) || StudioMachineTest.forcePower;
        public bool Linked => linked;
        public override IEnumerable<Gizmo> GetGizmos()
        {
            foreach (var g in base.GetGizmos()) yield return g;
            if (Faction != Faction.OfPlayer) yield break;
            yield return new Command_Target
            {
                defaultLabel = robot == null ? "Link a robot…" : "Linked: " + robot.LabelShort,
                defaultDesc = "Pick a robot without a mind (a remote body) for the pawn in this capsule to move.",
                icon = def.uiIcon ?? BaseContent.BadTex,
                targetingParams = new TargetingParameters { canTargetPawns = true, canTargetBuildings = false, canTargetLocations = false, validator = t => t.Thing is Pawn p && IsRemote(p) },
                action = (LocalTargetInfo t) => { Unlink(false); robot = t.Thing as Pawn; }
            };
            if (robot != null) yield return new Command_Action { defaultLabel = "Unlink", icon = def.uiIcon ?? BaseContent.BadTex, action = () => { Unlink(false); robot = null; } };
        }
        protected override void Tick()
        {
            base.Tick();
            if (!this.IsHashIntervalTick(60)) return;
            if (robot != null && (robot.Destroyed || robot.Dead))
            {
                if (linked && Sleeper != null && X.shock != null) { Sleeper.health.AddHediff(X.shock); Messages.Message(Sleeper.LabelShort + " felt their robot die.", this, MessageTypeDefOf.NegativeEvent); }
                // the family mourned a robot, not their child or parent (who still sleeps here): those memories go
                if (robot != null) { ForgetDeathOf(robot); RemoveFamily(); }
                linked = false; robot = null; return;
            }
            bool should = robot != null && Sleeper != null && Powered && robot.Spawned;
            if (should && !linked) Link();
            else if (!should && linked) Unlink(true);
            else if (linked && this.IsHashIntervalTick(240)) { SyncXp(); if (X.shareMind) SyncMind(false); }
            if (robot != null && !linked) Dormant(true);
        }
        void Dormant(bool on)
        {
            var rb = robot?.def.GetModExtension<ModExtension_StudioRemoteBody>();
            if (rb == null || robot.Dead) return;
            Toggle(rb.dormant, on);
            Toggle(rb.linked, !on);
        }
        void Toggle(HediffDef d, bool on)
        {
            if (d == null) return;
            var h = robot.health.hediffSet.GetFirstHediffOfDef(d);
            if (on && h == null) robot.health.AddHediff(d);
            if (!on && h != null) robot.health.RemoveHediff(h);
        }

        // ---- S5: one mind in two bodies ----
        static readonly HashSet<string> romance = new HashSet<string> { "Lover", "Spouse", "Fiance", "ExLover", "ExSpouse" };
        /// <summary>The robot is the sleeper's parents' child and the sleeper's children's parent.</summary>
        void AddFamily(Pawn s)
        {
            if (!X.copyFamily || s.relations == null || robot.relations == null) return;
            foreach (var r in s.relations.DirectRelations.ToList())
            {
                if (r.otherPawn == null || r.otherPawn == robot || romance.Contains(r.def.defName) || !r.def.familyByBloodRelation) continue;
                if (robot.relations.DirectRelationExists(r.def, r.otherPawn)) continue;
                robot.relations.AddDirectRelation(r.def, r.otherPawn);
                famA.Add(robot); famB.Add(r.otherPawn); famDef.Add(r.def);
            }
            // children (they hold the "parent" relation to the sleeper)
            foreach (var kid in s.relations.Children.ToList())
            {
                if (kid == robot || kid.relations == null || kid.relations.DirectRelationExists(PawnRelationDefOf.Parent, robot)) continue;
                kid.relations.AddDirectRelation(PawnRelationDefOf.Parent, robot);
                famA.Add(kid); famB.Add(robot); famDef.Add(PawnRelationDefOf.Parent);
            }
        }
        void RemoveFamily()
        {
            for (int i = 0; i < famDef.Count; i++)
            {
                var a = famA[i]; var b = famB[i];
                try { if (a?.relations != null && b != null && a.relations.DirectRelationExists(famDef[i], b)) a.relations.RemoveDirectRelation(famDef[i], b); } catch { }
            }
            famA.Clear(); famB.Clear(); famDef.Clear();
        }
        /// <summary>Death memories about the robot (my son died...) are taken back: the person still sleeps in the capsule.</summary>
        static void ForgetDeathOf(Pawn r)
        {
            foreach (var p in PawnsFinder.AllMapsCaravansAndTravellingTransporters_Alive)
            {
                var mem = p.needs?.mood?.thoughts?.memories;
                if (mem == null) continue;
                foreach (var m in mem.Memories.Where(m => m.otherPawn == r && (m.def.defName.Contains("Died") || m.def.defName.Contains("Lost") || m.def.defName.Contains("Death"))).ToList()) mem.RemoveMemory(m);
            }
        }
        static bool HasLike(MemoryThoughtHandler h, Thought_Memory m) => h.Memories.Any(o => o.def == m.def && o.otherPawn == m.otherPawn && o.CurStageIndex == m.CurStageIndex);
        static void CopyMemory(Thought_Memory m, MemoryThoughtHandler to, Pawn toPawn, Pawn fromPawn)
        {
            if (m.otherPawn == toPawn || m.otherPawn == fromPawn) return;   // about the body itself
            try
            {
                var c = (Thought_Memory)ThoughtMaker.MakeThought(m.def, m.CurStageIndex);
                c.age = m.age; c.moodPowerFactor = m.moodPowerFactor;
                if (c is Thought_MemorySocial cs && m is Thought_MemorySocial ms) cs.opinionOffset = ms.opinionOffset;
                to.TryGainMemory(c, m.otherPawn);
            }
            catch { }
        }
        /// <summary>first = at the link: the robot gets the sleeper's mood and memories; then the robot's new memories go to the sleeper.</summary>
        void SyncMind(bool first)
        {
            var s = Sleeper;
            var sm = s?.needs?.mood?.thoughts?.memories; var rm = robot?.needs?.mood?.thoughts?.memories;
            if (sm == null || rm == null) return;
            if (first)
            {
                foreach (var m in rm.Memories.ToList()) rm.RemoveMemory(m);
                foreach (var m in sm.Memories.ToList()) CopyMemory(m, rm, robot, s);
                robot.needs.mood.CurLevel = s.needs.mood.CurLevel;
                passed.Clear();
                foreach (var m in rm.Memories) passed.Add(m);
                return;
            }
            int n = 0;
            foreach (var m in rm.Memories.ToList())
            {
                if (passed.Contains(m)) continue;
                passed.Add(m);
                if (HasLike(sm, m)) continue;
                CopyMemory(m, sm, s, robot); n++;
            }
            passed.RemoveWhere(m => !rm.Memories.Contains(m));
            if (n > 0) StudioMachineTest.memoriesShared += n;
        }
        /// <summary>The robot wakes with the sleeper's skills (and name).</summary>
        void Link()
        {
            var s = Sleeper;
            linked = true;
            Dormant(false);
            // the same person: backstories (what they can't do, passions) and traits
            if (X.copyBio && s.story != null && robot.story != null)
            {
                try
                {
                    robot.story.Childhood = s.story.Childhood;
                    robot.story.Adulthood = s.story.Adulthood;
                    if (robot.story.traits != null && s.story.traits != null)
                    {
                        foreach (var t in robot.story.traits.allTraits.ToList()) robot.story.traits.RemoveTrait(t);
                        foreach (var t in s.story.traits.allTraits) robot.story.traits.GainTrait(new Trait(t.def, t.Degree, true));
                    }
                    robot.Notify_DisabledWorkTypesChanged();
                    robot.skills?.Notify_SkillDisablesChanged();
                }
                catch (Exception e) { Log.Warning("[Studio Events] link: could not copy the bio: " + e.Message); }
            }
            if (s.skills != null && robot.skills != null)
                foreach (var sk in s.skills.skills)
                {
                    var r = robot.skills.GetSkill(sk.def);
                    if (r == null) continue;
                    r.Level = sk.Level; r.xpSinceLastLevel = sk.xpSinceLastLevel; r.passion = sk.passion;
                    lastRobotXp[sk.def] = r.XpTotalEarned + r.xpSinceLastLevel;
                }
            if (X.copyName && s.Name is NameTriple n) robot.Name = new NameTriple(n.First, n.Nick + " (remote)", n.Last);
            AddFamily(s);
            if (X.shareMind) SyncMind(true);
            // no hunger, no tiredness while linked (the linked hediff stops them falling): start full
            if (robot.needs?.food != null) robot.needs.food.CurLevel = robot.needs.food.MaxLevel;
            if (robot.needs?.rest != null) robot.needs.rest.CurLevel = 1f;
            Messages.Message(s.LabelShort + " now moves " + robot.LabelShort + ".", robot, MessageTypeDefOf.PositiveEvent, false);
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] link: " + s.LabelShort + " -> " + robot.LabelShort + " (skills copied: " + string.Join(", ", robot.skills.skills.Where(z => z.Level > 0).Take(4).Select(z => z.def.label + " " + z.Level)) + ")");
        }
        /// <summary>What the robot learned since the last look goes to the sleeper (the same person).</summary>
        void SyncXp()
        {
            var s = Sleeper;
            if (s?.skills == null || robot?.skills == null) return;
            foreach (var r in robot.skills.skills)
            {
                float now = r.XpTotalEarned + r.xpSinceLastLevel;   // whole levels + the way into this one
                if (!lastRobotXp.TryGetValue(r.def, out float before)) before = now;
                float gained = now - before;
                lastRobotXp[r.def] = now;
                if (gained > 0f) s.skills.GetSkill(r.def)?.Learn(gained, true, true);
            }
        }
        void Unlink(bool keepRobot)
        {
            if (!linked) return;
            SyncXp();
            if (X.shareMind) SyncMind(false);
            RemoveFamily();
            linked = false;
            Dormant(true);
        }
        public override void EjectContents()
        {
            Unlink(true);
            base.EjectContents();
        }
    }

    // ======================================================== missiles ========================================================
    public class ModExtension_StudioMissile : DefModExtension
    {
        public ThingDef incoming;             // the skyfaller that explodes on a map (explosionRadius / explosionDamage)
        public WorldObjectDef flight;         // the missile flying over the world map
        public ThingDef missile;              // the item the pads are loaded with
        public float rangeTiles = 60f;
        public float destroyChance = 0.35f;   // a hit on a settlement (no map there) destroys it with this chance
        public int goodwill = -40;
        public int useTicks = 180;            // how long the colonist works the console
        public float tilesPerTick = 0.004f;
        public float missRadius = 3f;
    }

    /// <summary>The console: "Launch a missile" picks a place on the world (and a cell when there is a map), a colonist
    /// works the console, the nearest loaded pad fires.</summary>
    public class Building_StudioMissileConsole : Building
    {
        public PlanetTile? targetTile; public IntVec3 targetCell = IntVec3.Invalid;
        public ModExtension_StudioMissile X => def.GetModExtension<ModExtension_StudioMissile>() ?? new ModExtension_StudioMissile();
        public override void ExposeData()
        {
            base.ExposeData();
            int t = targetTile.HasValue ? targetTile.Value.tileId : -1;
            Scribe_Values.Look(ref t, "studioTargetTile", -1);
            Scribe_Values.Look(ref targetCell, "studioTargetCell", IntVec3.Invalid);
            if (Scribe.mode == LoadSaveMode.LoadingVars) targetTile = t >= 0 ? (PlanetTile?)new PlanetTile(t) : null;
        }
        public IEnumerable<Thing> LoadedPads() => Map.listerBuildings.allBuildingsColonist.Where(b => b.TryGetComp<CompRefuelable>() is CompRefuelable r && r.Props.fuelFilter != null && X.missile != null && r.Props.fuelFilter.Allows(X.missile) && r.Fuel >= 1f);
        bool Powered => (this.TryGetComp<CompPowerTrader>()?.PowerOn ?? true) || StudioMachineTest.forcePower;
        public override IEnumerable<Gizmo> GetGizmos()
        {
            foreach (var g in base.GetGizmos()) yield return g;
            if (Faction != Faction.OfPlayer) yield break;
            var launch = new Command_Action
            {
                defaultLabel = "Launch a missile…", defaultDesc = "Pick a place on the world map (up to " + X.rangeTiles.ToString("F0") + " tiles away). A colonist works this console, then a loaded pad fires.",
                icon = def.uiIcon ?? BaseContent.BadTex, action = () => PickTarget()
            };
            if (!Powered) launch.Disable("needs power");
            else if (!LoadedPads().Any()) launch.Disable("no pad with a missile");
            yield return launch;
        }
        void PickTarget()
        {
            CameraJumper.TryJump(CameraJumper.GetWorldTarget(this));
            Find.WorldSelector.ClearSelection();
            var from = Map.Tile;
            Find.WorldTargeter.BeginTargeting((GlobalTargetInfo t) =>
            {
                if (!t.IsValid) return false;
                if (Find.WorldGrid.ApproxDistanceInTiles(from, t.Tile) > X.rangeTiles) { Messages.Message("Too far.", MessageTypeDefOf.RejectInput, false); return false; }
                var mp = Find.WorldObjects.MapParentAt(t.Tile);
                if (mp != null && mp.HasMap)
                {
                    // a map there: pick the cell too
                    var map = mp.Map;
                    CameraJumper.TryJump(map.Center, map);
                    Find.Targeter.BeginTargeting(new TargetingParameters { canTargetLocations = true, canTargetPawns = true, canTargetBuildings = true }, (LocalTargetInfo c) => Order(t.Tile, c.Cell));
                    return true;
                }
                Order(t.Tile, IntVec3.Invalid);
                return true;
            }, true, null, false, null, (GlobalTargetInfo t) => "Missile target");
        }
        public void Order(PlanetTile tile, IntVec3 cell)
        {
            targetTile = tile; targetCell = cell;
            CameraJumper.TryJump(this);
            var job = StudioVehicles.Job(typeof(JobDriver_StudioUseConsole));
            var p = Map.mapPawns.FreeColonistsSpawned.Where(c => !c.Downed && c.CanReach(this, PathEndMode.InteractionCell, Danger.Deadly)).OrderBy(c => c.Position.DistanceToSquared(Position)).FirstOrDefault();
            if (job == null || p == null) { Messages.Message("Nobody can reach the console.", this, MessageTypeDefOf.RejectInput, false); return; }
            p.jobs.TryTakeOrderedJob(JobMaker.MakeJob(job, this), JobTag.Misc);
            Messages.Message(p.LabelShort + " goes to launch the missile.", p, MessageTypeDefOf.NeutralEvent, false);
        }
        /// <summary>The colonist has worked the console: the nearest loaded pad fires.</summary>
        public bool Fire()
        {
            if (!targetTile.HasValue) return false;
            var pad = LoadedPads().OrderBy(b => b.Position.DistanceToSquared(Position)).FirstOrDefault();
            if (pad == null) { Messages.Message("No pad with a missile.", this, MessageTypeDefOf.RejectInput, false); return false; }
            pad.TryGetComp<CompRefuelable>().ConsumeFuel(1f);
            var map = pad.Map;
            FleckMaker.ThrowSmoke(pad.DrawPos, map, 3f); FleckMaker.ThrowFireGlow(pad.DrawPos.ToIntVec3().ToVector3Shifted(), map, 2f);
            DefDatabase<SoundDef>.GetNamedSilentFail("Mortar_LaunchA")?.PlayOneShot(new TargetInfo(pad.Position, map));
            if (X.flight != null)
            {
                var w = (WorldObject_StudioMissile)WorldObjectMaker.MakeWorldObject(X.flight);
                w.Tile = map.Tile; w.from = map.Tile; w.to = targetTile.Value; w.cell = targetCell; w.console = def;
                Find.WorldObjects.Add(w);
            }
            Messages.Message("Missile launched.", new TargetInfo(pad.Position, map), MessageTypeDefOf.NeutralEvent);
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] missile launched from " + pad.def.defName + " to tile " + targetTile.Value + (targetCell.IsValid ? " cell " + targetCell : ""));
            targetTile = null; targetCell = IntVec3.Invalid;
            return true;
        }
    }

    public class JobDriver_StudioUseConsole : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.InteractionCell);
            var c = job.targetA.Thing as Building_StudioMissileConsole;
            yield return Toils_General.Wait(c?.X.useTicks ?? 180).WithProgressBarToilDelay(TargetIndex.A).FailOnCannotTouch(TargetIndex.A, PathEndMode.InteractionCell);
            yield return Toils_General.Do(() => (job.targetA.Thing as Building_StudioMissileConsole)?.Fire());
        }
    }

    /// <summary>The missile over the world map; on arrival it hits the map there or the settlement there.</summary>
    public class WorldObject_StudioMissile : WorldObject
    {
        public PlanetTile from, to; public IntVec3 cell = IntVec3.Invalid; public ThingDef console; float done;
        ModExtension_StudioMissile X => console?.GetModExtension<ModExtension_StudioMissile>() ?? new ModExtension_StudioMissile();
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Values.Look(ref from, "studioFrom"); Scribe_Values.Look(ref to, "studioTo");
            Scribe_Values.Look(ref cell, "studioCell", IntVec3.Invalid); Scribe_Defs.Look(ref console, "studioConsole"); Scribe_Values.Look(ref done, "studioDone");
        }
        public override Vector3 DrawPos
        {
            get
            {
                var a = Find.WorldGrid.GetTileCenter(from); var b = Find.WorldGrid.GetTileCenter(to);
                return Vector3.Slerp(a, b, done);
            }
        }
        protected override void Tick()
        {
            base.Tick();
            float dist = Mathf.Max(1f, Find.WorldGrid.ApproxDistanceInTiles(from, to));
            done += X.tilesPerTick * 10f / dist;
            if (done < 1f) return;
            Arrive();
        }
        void Arrive()
        {
            Find.WorldObjects.Remove(this);
            var mp = Find.WorldObjects.MapParentAt(to);
            if (mp != null && mp.HasMap && X.incoming != null)
            {
                var map = mp.Map;
                var c = cell.IsValid ? cell : map.Center;
                if (X.missRadius > 0f) c = c + GenRadial.RadialPattern[Rand.Range(0, GenRadial.NumCellsInRadius(X.missRadius))];
                if (!c.InBounds(map)) c = map.Center;
                SkyfallerMaker.SpawnSkyfaller(X.incoming, c, map);
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] missile arrives on " + map + " at " + c);
                return;
            }
            var s = Find.WorldObjects.SettlementAt(to);
            if (s != null && s.Faction != Faction.OfPlayer)
            {
                bool gone = Rand.Chance(X.destroyChance);
                s.Faction?.TryAffectGoodwillWith(Faction.OfPlayer, X.goodwill, true, true);
                if (gone)
                {
                    var ds = (DestroyedSettlement)WorldObjectMaker.MakeWorldObject(WorldObjectDefOf.DestroyedSettlement);
                    ds.Tile = s.Tile; ds.SetFaction(s.Faction);
                    Find.WorldObjects.Remove(s);
                    Find.WorldObjects.Add(ds);
                }
                Find.LetterStack.ReceiveLetter("Missile strike", "The missile hit " + s.LabelCap + (gone ? ": the settlement was destroyed." : ": heavy damage, but it stands.") + " " + (s.Faction?.Name ?? "") + " is angry.", gone ? LetterDefOf.PositiveEvent : LetterDefOf.NeutralEvent, new GlobalTargetInfo(to));
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] missile hits settlement " + s.Label + ": destroyed " + gone);
                return;
            }
            Messages.Message("The missile hit empty land.", MessageTypeDefOf.NeutralEvent, false);
        }
    }

    // ---- self tests: machines work, a link, a missile ----
    public class StudioMachineTest : GameComponent
    {
        public static int made, memoriesShared;
        public static bool forcePower;     // the self test only: its buildings count as powered (the test map's grid may be short)
        public StudioMachineTest(Game game) { }
        int at = -1, step;
        Building machine, pod, console; Pawn sleeper, robot, mom; float sleeperXp; SkillDef testSkill;
        /// <summary>S1: what one item of each fuel line gives (a sample of the line's category / material).</summary>
        public static void FuelSamples(Thing host)
        {
            var x = StudioFuel.Of(host.def);
            if (x == null) return;
            foreach (var s in x.sources)
            {
                var defs = s.thing != null ? new List<ThingDef> { s.thing } : DefDatabase<ThingDef>.AllDefsListForReading.Where(d => s.Matches(d) && d.category == ThingCategory.Item).OrderByDescending(d => d.BaseMarketValue).Take(2).ToList();
                foreach (var d in defs)
                {
                    var t = ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
                    Log.Message("[Studio Events] self test: fuel of " + host.def.defName + ": one " + d.defName + " (value " + t.MarketValue.ToString("F0") + ") gives " + StudioFuel.PerItem(host, t).ToString("F2") + " of " + host.TryGetComp<CompRefuelable>()?.Props.fuelCapacity + " [" + s.Describe() + "]");
                    t.Destroy();
                }
            }
        }
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            bool any = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasComp(typeof(CompStudioMachine)) || typeof(Building_StudioLinkPod).IsAssignableFrom(d.thingClass) || typeof(Building_StudioMissileConsole).IsAssignableFrom(d.thingClass));
            at = SelfTest.On && any ? Find.TickManager.TicksGame + 900 : -1;
            forcePower = at >= 0;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: machines failed: " + e); at = -1; }
        }
        Building Place(ThingDef d, Map map)
        {
            var c = CellFinder.RandomClosewalkCellNear(map.Center, map, 14, x => GenConstruct.CanPlaceBlueprintAt(d, x, Rot4.North, map).Accepted);
            var b = (Building)GenSpawn.Spawn(ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d)), c, map, Rot4.North);
            b.SetFaction(Faction.OfPlayer);
            return b;
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                var md = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.HasComp(typeof(CompStudioMachine))).OrderByDescending(d => d.HasModExtension<ModExtension_StudioFuel>()).FirstOrDefault();
                if (md != null)
                {
                    machine = Place(md, map);
                    var p = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(c => !c.Downed);
                    var j = StudioVehicles.Job(typeof(JobDriver_StudioOperateMachine));
                    var m = machine.TryGetComp<CompStudioMachine>();
                    Log.Message("[Studio Events] self test: machine " + md.defName + " placed: can work " + m.CanWorkNow + " (power " + (machine.TryGetComp<CompPowerTrader>() == null ? "not needed" : "needed") + "), makes " + m.Props.product?.defName);
                    if (machine.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                    FuelSamples(machine);
                    // a machine that burns fuel: empty it, a hauler fills it item by item
                    if (machine.TryGetComp<CompRefuelable>() is CompRefuelable rf && StudioFuel.Of(md) != null)
                    {
                        rf.ConsumeFuel(rf.Fuel * 0.9f);   // 10 % left: it still works, and is below its refuel level
                        var src = StudioFuel.Of(md).sources.FirstOrDefault();
                        var fd = src?.thing ?? DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => src != null && src.Matches(d) && d.category == ThingCategory.Item);
                        if (fd != null) { var f = ThingMaker.MakeThing(fd, GenStuff.DefaultStuffFor(fd)); f.stackCount = Mathf.Min(fd.stackLimit, 40); GenPlace.TryPlaceThing(f, machine.Position + IntVec3.South * 3, map, ThingPlaceMode.Near); }
                        var hauler = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(c => !c.Downed && c != p);
                        var wg = new WorkGiver_StudioRefuelVehicle();
                        bool has = hauler != null && wg.HasJobOnThing(hauler, machine, true);
                        Log.Message("[Studio Events] self test: machine fuel down to 10 %; " + fd?.defName + " put down; a hauler has the refuel job: " + has);
                        if (has) hauler.jobs.TryTakeOrderedJob(wg.JobOnThing(hauler, machine, true), JobTag.Misc);
                    }
                    m.progress = m.Props.work * 0.9f;
                    if (p != null && j != null) p.jobs.TryTakeOrderedJob(JobMaker.MakeJob(j, machine, 1500, true), JobTag.Misc);
                }
                var pd = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => typeof(Building_StudioLinkPod).IsAssignableFrom(d.thingClass));
                var rk = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race?.GetModExtension<ModExtension_StudioRemoteBody>() != null);
                if (pd != null && rk != null)
                {
                    pod = Place(pd, map);
                    if (pod.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                    robot = PawnGenerator.GeneratePawn(new PawnGenerationRequest(rk, Faction.OfPlayer));
                    GenSpawn.Spawn(robot, CellFinder.RandomClosewalkCellNear(map.Center, map, 6), map);
                    sleeper = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer);
                    testSkill = sleeper.skills.skills.Where(z => !z.TotallyDisabled).Select(z => z.def).FirstOrDefault() ?? SkillDefOf.Shooting;
                    sleeper.skills.GetSkill(testSkill).Level = 12;
                    // S5: the sleeper's mother lives in the colony; the robot should see her as its mother too
                    mom = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, fixedGender: Gender.Female));
                    GenSpawn.Spawn(mom, CellFinder.RandomClosewalkCellNear(map.Center, map, 8), map);
                    sleeper.relations.AddDirectRelation(PawnRelationDefOf.Parent, mom);
                    ((Building_StudioLinkPod)pod).TryAcceptThing(sleeper);
                    ((Building_StudioLinkPod)pod).robot = robot;
                    Log.Message("[Studio Events] self test: link pod " + pd.defName + ": sleeper " + sleeper.LabelShort + " (" + testSkill.label + " 12), robot " + robot.LabelShort + " (" + testSkill.label + " " + robot.skills.GetSkill(testSkill).Level + ")");
                }
                var cd = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => typeof(Building_StudioMissileConsole).IsAssignableFrom(d.thingClass));
                if (cd != null)
                {
                    console = Place(cd, map);
                    if (console.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                    var x = ((Building_StudioMissileConsole)console).X;
                    var padDef = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => d.comps.Any(c => c is CompProperties_Refuelable r && x.missile != null && r.fuelFilter != null && r.fuelFilter.Allows(x.missile)));
                    if (padDef != null)
                    {
                        var pad = Place(padDef, map);
                        pad.TryGetComp<CompRefuelable>().Refuel(1f);
                        // the target: a cell of this same map (a map hit)
                        var target = CellFinder.RandomClosewalkCellNear(map.Center, map, 30);
                        ((Building_StudioMissileConsole)console).Order(map.Tile, target);
                        Log.Message("[Studio Events] self test: missile console " + cd.defName + " with pad " + padDef.defName + ": ordered at " + target);
                    }
                }
                step = 1; at = now + 2400;
                return;
            }
            if (step == 1)
            {
                if (machine != null) Log.Message("[Studio Events] self test: machine made " + made + " batch(es)");
                if (pod != null && robot != null)
                {
                    int rs = robot.skills.GetSkill(testSkill).Level;
                    sleeperXp = sleeper.skills.GetSkill(testSkill).XpTotalEarned + sleeper.skills.GetSkill(testSkill).xpSinceLastLevel;
                    robot.skills.Learn(testSkill, 5000f, true);
                    var lp = (Building_StudioLinkPod)pod;
                    Log.Message("[Studio Events] self test: link: robot " + testSkill.label + " now " + rs + " (copied from the sleeper), linked " + lp.Linked + ", awake " + robot.health.capacities.CanBeAwake + ", sleeper inside " + (lp.Sleeper != null) + ", name " + robot.LabelShort + "; the robot trains 5000 xp...");
                    float food = robot.needs?.food?.CurLevel ?? -1f;
                    Log.Message("[Studio Events] self test: link mind: robot's mother = " + (robot.relations.GetFirstDirectRelationPawn(PawnRelationDefOf.Parent, z => z == mom) != null) + ", robot memories " + (robot.needs?.mood?.thoughts?.memories?.Memories.Count ?? -1) + ", sleeper memories " + (sleeper.needs?.mood?.thoughts?.memories?.Memories.Count ?? -1) + ", robot mood " + (robot.needs?.mood?.CurLevel ?? -1f).ToString("F2") + " / sleeper " + (sleeper.needs?.mood?.CurLevel ?? -1f).ToString("F2") + ", robot food " + food.ToString("F2") + "; the mother dies...");
                    if (!mom.Dead) mom.Kill(null);
                    step = 2; at = now + 600; return;
                }
                step = 2;
            }
            if (step == 2)
            {
                if (pod != null && sleeper != null) Log.Message("[Studio Events] self test: link: the sleeper's " + testSkill.label + " xp " + sleeperXp.ToString("F0") + " -> " + (sleeper.skills.GetSkill(testSkill).XpTotalEarned + sleeper.skills.GetSkill(testSkill).xpSinceLastLevel).ToString("F0") + " (level " + sleeper.skills.GetSkill(testSkill).Level + ", learned through the robot)");
                if (pod != null && sleeper != null && robot != null)
                {
                    var sm = sleeper.needs?.mood?.thoughts?.memories?.Memories;
                    Log.Message("[Studio Events] self test: link mind after the death: robot food " + (robot.needs?.food?.CurLevel ?? -1f).ToString("F2") + " (no hunger), memories shared " + memoriesShared + ", the sleeper remembers: " + (sm == null ? "-" : string.Join(", ", sm.Where(m => m.otherPawn == mom).Select(m => m.def.defName))));
                }
                if (machine != null && machine.TryGetComp<CompRefuelable>() is CompRefuelable mf) Log.Message("[Studio Events] self test: machine fuel now " + mf.Fuel.ToString("F1") + " / " + mf.Props.fuelCapacity + ", batches " + made);
                Log.Message("[Studio Events] self test: missiles in flight: " + Find.WorldObjects.AllWorldObjects.Count(w => w is WorldObject_StudioMissile));
                step = 3; at = now + 2500; return;
            }
            Log.Message("[Studio Events] self test: missiles still in flight after an hour: " + Find.WorldObjects.AllWorldObjects.Count(w => w is WorldObject_StudioMissile));
            at = -1;
        }
    }
}
