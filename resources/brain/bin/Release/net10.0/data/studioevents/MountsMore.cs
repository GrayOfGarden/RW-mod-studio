// Studio Events, part 24: VEHICLE PARTS AND REPAIR, MOUNTS FURTHER, PHASING THROUGH WALLS.
//  - Parts (vehicle-creatures, or any creature): a "Parts" tab next to its inventory with materials and amounts
//    (components, steel, plasteel...). Damage costs materials (one unit per damagePerPart), it moves slower step by step;
//    right-click it with a colonist -> Repair: they bring what it lost and work it back in (the machining table's labour
//    speed, learning Crafting), healing it. Haulers / crafters also repair parked ones by themselves.
//  - Mounts further: raiders arrive on mounts (chance per raider), a ridden animal joins the caravan with its rider, the
//    mount waits near its rider when they get off to work (and is taken again for the next long trip), mounts use the
//    "Vehicle parking" area like vehicles.
//  - Phasing: a creature with ModExtension_StudioPhasing walks straight through walls when told to ("Phase here"); with
//    the mod's Harmony part every trip it can't walk is phased (data/studioevents/harmony).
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
    // ======================================================= parts and repair =======================================================
    public class StudioPartLine { public ThingDef thing; public int count = 1; }
    public class CompProperties_StudioVehicleParts : CompProperties
    {
        public List<StudioPartLine> parts = new List<StudioPartLine>();
        public float damagePerPart = 10f;        // damage that costs one unit of material
        public float slowestSpeed = 0.35f;       // its speed factor with nothing left
        public float workPerPart = 400f;         // work (ticks at labour speed 1) to put one unit back
        public SkillDef skill;                   // learned while repairing (empty: Crafting)
        public StatDef speedStat;                // the repairer's speed (empty: GeneralLaborSpeed, like the machining table)
        public bool healOnRepair = true;         // repairing heals its wounds, part by part
        public bool autoRepair = true;           // colonists repair it by themselves when it is parked
        public CompProperties_StudioVehicleParts() { compClass = typeof(CompStudioVehicleParts); }
    }

    public class CompStudioVehicleParts : ThingComp
    {
        public Dictionary<ThingDef, int> missing = new Dictionary<ThingDef, int>();
        float dmg;
        List<ThingDef> tmpK; List<int> tmpV;
        public CompProperties_StudioVehicleParts Props => (CompProperties_StudioVehicleParts)props;
        public int Total => Props.parts.Sum(p => p.count);
        public int MissingCount => missing.Values.Sum();
        public int Missing(ThingDef d) => missing.TryGetValue(d, out int n) ? n : 0;
        public float Condition => Total == 0 ? 1f : 1f - (float)MissingCount / Total;
        public float SpeedFactor => Mathf.Lerp(Props.slowestSpeed, 1f, Condition);
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Collections.Look(ref missing, "studioMissing", LookMode.Def, LookMode.Value, ref tmpK, ref tmpV);
            Scribe_Values.Look(ref dmg, "studioPartDmg");
            if (Scribe.mode == LoadSaveMode.PostLoadInit && missing == null) missing = new Dictionary<ThingDef, int>();
        }
        public override void PostPostApplyDamage(DamageInfo dinfo, float totalDamageDealt)
        {
            base.PostPostApplyDamage(dinfo, totalDamageDealt);
            if (totalDamageDealt <= 0f || Total == 0) return;
            dmg += totalDamageDealt;
            float per = Mathf.Max(0.5f, Props.damagePerPart);
            while (dmg >= per && MissingCount < Total) { dmg -= per; LoseOne(); }
        }
        void LoseOne()
        {
            var left = Props.parts.Where(p => p.thing != null && p.count - Missing(p.thing) > 0).ToList();
            if (left.Count == 0) return;
            var pick = left.RandomElementByWeight(p => p.count - Missing(p.thing));
            missing[pick.thing] = Missing(pick.thing) + 1;
            if (Prefs.DevMode && SelfTest.On) StudioPartsTest.lost++;
        }
        /// <summary>n units of this material put back (heals that share of its wounds).</summary>
        public void Repair(ThingDef d, int n)
        {
            int before = MissingCount;
            int m = Missing(d); n = Mathf.Min(n, m);
            if (n <= 0) return;
            if (m - n <= 0) missing.Remove(d); else missing[d] = m - n;
            if (Props.healOnRepair && parent is Pawn p && before > 0)
            {
                float f = MissingCount == 0 ? 1f : (float)n / before;
                foreach (var inj in p.health.hediffSet.hediffs.OfType<Hediff_Injury>().ToList()) inj.Heal(inj.Severity * f + (MissingCount == 0 ? 1f : 0f));
            }
            if (Prefs.DevMode && SelfTest.On) StudioPartsTest.repaired += n;
        }
        public string MissingText() => string.Join(", ", missing.Where(kv => kv.Value > 0).Select(kv => kv.Value + " " + kv.Key.label));
        public override string CompInspectStringExtra() => Total == 0 ? null : "Parts: " + Condition.ToStringPercent() + (MissingCount > 0 ? " (missing " + MissingText() + ")" : "");
        /// <summary>The nearest material a pawn can bring for a missing part.</summary>
        public Thing FindMaterial(Pawn p, out ThingDef need)
        {
            need = null;
            foreach (var kv in missing.Where(kv => kv.Value > 0).OrderByDescending(kv => kv.Value))
            {
                var d = kv.Key;
                var t = GenClosest.ClosestThingReachable(p.Position, p.Map, ThingRequest.ForDef(d), PathEndMode.ClosestTouch, TraverseParms.For(p), 999f, x => !x.IsForbidden(p) && p.CanReserve(x));
                if (t != null) { need = d; return t; }
            }
            return null;
        }
    }

    /// <summary>The "Parts" tab: what it is made of, what it lost.</summary>
    public class ITab_StudioVehicleParts : ITab
    {
        public ITab_StudioVehicleParts() { size = new Vector2(380f, 330f); labelKey = "StudioTab_Parts"; }
        CompStudioVehicleParts C => SelThing?.TryGetComp<CompStudioVehicleParts>();
        public override bool IsVisible => C != null;
        protected override void FillTab()
        {
            var c = C; if (c == null) return;
            var r = new Rect(0f, 0f, size.x, size.y).ContractedBy(12f);
            Text.Font = GameFont.Medium;
            Widgets.Label(new Rect(r.x, r.y, r.width, 30f), "Parts: " + c.Condition.ToStringPercent());
            Text.Font = GameFont.Small;
            float y = r.y + 34f;
            Widgets.FillableBar(new Rect(r.x, y, r.width, 14f), c.Condition);
            y += 20f;
            Widgets.Label(new Rect(r.x, y, r.width, 24f), "Speed: " + c.SpeedFactor.ToStringPercent() + " (" + c.Props.slowestSpeed.ToStringPercent() + " with nothing left)");
            y += 28f;
            foreach (var line in c.Props.parts)
            {
                if (line.thing == null) continue;
                int miss = c.Missing(line.thing);
                var row = new Rect(r.x, y, r.width, 26f);
                Widgets.ThingIcon(new Rect(row.x, row.y, 24f, 24f), line.thing);
                GUI.color = miss > 0 ? new Color(1f, 0.6f, 0.5f) : Color.white;
                Widgets.Label(new Rect(row.x + 30f, row.y + 2f, row.width - 30f, 24f), line.thing.LabelCap + ": " + (line.count - miss) + " / " + line.count + (miss > 0 ? "   (missing " + miss + ")" : ""));
                GUI.color = Color.white;
                y += 28f;
                if (y > r.yMax - 40f) break;
            }
            GUI.color = Color.gray;
            Widgets.Label(new Rect(r.x, r.yMax - 36f, r.width, 36f), c.MissingCount > 0 ? "Select a colonist, right-click it -> Repair (they bring what it lost)." : "Nothing missing.");
            GUI.color = Color.white;
        }
    }

    /// <summary>Bring one missing material and work it back in: A = the vehicle, B = the material (count).</summary>
    public class JobDriver_StudioRepairVehicle : JobDriver
    {
        float done, need;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(TargetA, job, 1, -1, null, errorOnFailed) && pawn.Reserve(TargetB, job, 1, job.count, null, errorOnFailed);
        public override void ExposeData() { base.ExposeData(); Scribe_Values.Look(ref done, "studioDone"); Scribe_Values.Look(ref need, "studioNeed"); }
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.ClosestTouch).FailOnSomeonePhysicallyInteracting(TargetIndex.B);
            yield return Toils_Haul.StartCarryThing(TargetIndex.B, false, true);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var work = ToilMaker.MakeToil("RepairVehicle");
            work.initAction = () =>
            {
                var c = TargetA.Thing.TryGetComp<CompStudioVehicleParts>();
                var carried = pawn.carryTracker.CarriedThing;
                need = (c?.Props.workPerPart ?? 400f) * (carried?.stackCount ?? 1);
                done = 0f;
            };
            work.tickIntervalAction = (int delta) =>
            {
                var c = TargetA.Thing.TryGetComp<CompStudioVehicleParts>();
                float sp = pawn.GetStatValue(c?.Props.speedStat ?? StatDefOf.GeneralLaborSpeed);
                done += sp * delta;
                pawn.skills?.Learn(c?.Props.skill ?? SkillDefOf.Crafting, 0.08f * delta);
                pawn.rotationTracker.FaceTarget(TargetA);
                if (done >= need) ReadyForNextToil();
            };
            work.defaultCompleteMode = ToilCompleteMode.Never;
            work.WithProgressBar(TargetIndex.A, () => need <= 0f ? 0f : done / need);
            work.WithEffect(EffecterDefOf.ConstructMetal, TargetIndex.A);
            work.activeSkill = () => SkillDefOf.Crafting;
            yield return work;
            var put = ToilMaker.MakeToil("PutPartsBack");
            put.initAction = () =>
            {
                var c = TargetA.Thing.TryGetComp<CompStudioVehicleParts>();
                var t = pawn.carryTracker.CarriedThing;
                if (c == null || t == null) return;
                int n = Mathf.Min(t.stackCount, c.Missing(t.def));
                c.Repair(t.def, n);
                if (n >= t.stackCount) pawn.carryTracker.DestroyCarriedThing();
                else { t.SplitOff(n).Destroy(); pawn.carryTracker.TryDropCarriedThing(pawn.Position, ThingPlaceMode.Near, out _); }
            };
            put.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return put;
        }
    }
    public static class StudioRepair
    {
        public static JobDef Job => StudioVehicles.Job(typeof(JobDriver_StudioRepairVehicle));
        public static Job JobFor(Pawn p, Thing vehicle, out string why)
        {
            why = null;
            var c = vehicle.TryGetComp<CompStudioVehicleParts>();
            if (c == null || c.MissingCount == 0) { why = "nothing missing"; return null; }
            if (Job == null) { why = "no repair job"; return null; }
            if (!p.CanReserve(vehicle)) { why = "someone is using it"; return null; }
            var mat = c.FindMaterial(p, out var need);
            if (mat == null) { why = "no " + c.MissingText(); return null; }
            var j = JobMaker.MakeJob(Job, vehicle, mat);
            j.count = Mathf.Min(mat.stackCount, c.Missing(need));
            return j;
        }
    }
    public class FloatMenuOptionProvider_StudioRepair : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            var c = clicked.TryGetComp<CompStudioVehicleParts>();
            if (me == null || c == null || clicked == me || c.MissingCount == 0 || clicked.Faction != me.Faction) yield break;
            var j = StudioRepair.JobFor(me, clicked, out var why);
            yield return j == null ? new FloatMenuOption("Repair " + clicked.LabelShort + ": " + why, null)
                : new FloatMenuOption("Repair " + clicked.LabelShort + " (" + j.count + " " + j.targetB.Thing.def.label + ")", () => me.jobs.TryTakeOrderedJob(j, JobTag.Misc));
        }
    }
    public class WorkGiver_StudioRepairVehicle : WorkGiver_Scanner
    {
        public override ThingRequest PotentialWorkThingRequest => ThingRequest.ForGroup(ThingRequestGroup.Pawn);
        public override PathEndMode PathEndMode => PathEndMode.Touch;
        public override bool ShouldSkip(Pawn pawn, bool forced = false) => !pawn.Map.mapPawns.SpawnedPawnsInFaction(pawn.Faction).Any(x => x.TryGetComp<CompStudioVehicleParts>() is CompStudioVehicleParts c && c.MissingCount > 0);
        public override bool HasJobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            if (!(t is Pawn v) || v == pawn || v.Faction != pawn.Faction || StudioMounts.RiderOf(v) != null) return false;
            var c = v.TryGetComp<CompStudioVehicleParts>();
            if (c == null || c.MissingCount == 0 || (!forced && !c.Props.autoRepair) || v.IsBurning()) return false;
            return StudioRepair.JobFor(pawn, v, out _) != null;
        }
        public override Job JobOnThing(Pawn pawn, Thing t, bool forced = false) => StudioRepair.JobFor(pawn, t, out _);
    }

    // ===================================================== the mount waits for its rider =====================================================
    /// <summary>A = the rider: the mount stays near where they got off (grazing, wandering a little) until they come back.</summary>
    public class JobDriver_StudioWaitForRider : JobDriver
    {
        IntVec3 spot;
        public Pawn Rider => TargetA.Thing as Pawn;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        public override void ExposeData() { base.ExposeData(); Scribe_Values.Look(ref spot, "studioSpot"); }
        protected override IEnumerable<Toil> MakeNewToils()
        {
            var wait = ToilMaker.MakeToil("WaitForRider");
            wait.initAction = () => { spot = pawn.Position; };
            wait.tickIntervalAction = (int delta) =>
            {
                var r = Rider;
                if (!pawn.IsHashIntervalTick(60, delta)) return;
                bool hungry = pawn.needs?.food != null && pawn.needs.food.CurLevelPercentage < 0.3f;
                bool tired = pawn.needs?.rest != null && pawn.needs.rest.CurLevelPercentage < 0.25f;
                if (r == null || r.Dead || !r.Spawned || r.Map != pawn.Map || r.InBed() || StudioMounts.MountOf(r) != null || hungry || tired || r.Position.DistanceTo(pawn.Position) > 90f)
                { EndJobWith(JobCondition.Succeeded); return; }
                // wander a little around the spot
                if (!pawn.pather.Moving && Rand.Chance(0.15f))
                {
                    var c = CellFinder.RandomClosewalkCellNear(spot, pawn.Map, 5, x => pawn.CanReach(x, PathEndMode.OnCell, Danger.None));
                    if (c.IsValid) pawn.pather.StartPath(c, PathEndMode.OnCell);
                }
            };
            wait.defaultCompleteMode = ToilCompleteMode.Never;
            yield return wait;
        }
    }
    public static class StudioMountWait
    {
        public static JobDef Job => StudioVehicles.Job(typeof(JobDriver_StudioWaitForRider));
        public static bool IsWaitingFor(Pawn mount, Pawn rider) => mount?.CurJob != null && mount.CurJobDef == Job && mount.CurJob.targetA.Thing == rider;
        public static void Start(Pawn mount, Pawn rider)
        {
            if (Job == null || mount == null || mount.Dead || !mount.Spawned || mount.RaceProps.Humanlike) return;
            if (mount.def.race != null && mount.RaceProps.foodType == FoodTypeFlags.None && !mount.RaceProps.needsRest) return;   // a vehicle-creature just stays parked
            var j = JobMaker.MakeJob(Job, rider);
            j.expiryInterval = 7500;   // three hours at most
            mount.jobs.StartJob(j, JobCondition.InterruptForced);
            if (Prefs.DevMode && SelfTest.On) StudioMountTest.waited++;
        }
    }

    // =========================================================== phasing ===========================================================
    /// <summary>On a race: it walks straight through walls ("Phase here"; with Harmony every trip it can't walk).</summary>
    public class ModExtension_StudioPhasing : DefModExtension
    {
        public float speedFactor = 0.8f;         // its speed while phasing
        public bool onlyWhenBlocked = true;      // with Harmony: phase only trips it can't walk
    }
    public static class StudioPhasing
    {
        public static ModExtension_StudioPhasing Of(Pawn p) => p?.def.GetModExtension<ModExtension_StudioPhasing>();
        public static GameComponent_StudioPhasing C => Current.Game?.GetComponent<GameComponent_StudioPhasing>();
        public static bool Phasing(Pawn p) => C != null && C.trips.ContainsKey(p);
        /// <summary>Move in a straight line through anything to the cell; when there the current job is told it arrived.</summary>
        public static void Start(Pawn p, IntVec3 dest, bool tellJob)
        {
            var c = C; if (c == null || !dest.InBounds(p.Map)) return;
            p.pather?.StopDead();
            c.trips[p] = new PhaseTrip { dest = dest, job = p.CurJob, tellJob = tellJob, from = p.DrawPos };
            if (Prefs.DevMode && SelfTest.On) StudioPhasingTest.trips++;
        }
        /// <summary>For a job target: the cell to stand on (the cell itself, or one next to a thing).</summary>
        public static IntVec3 CellFor(Pawn p, LocalTargetInfo dest, PathEndMode pe)
        {
            if (!dest.HasThing || pe == PathEndMode.OnCell) return dest.Cell;
            if (pe == PathEndMode.InteractionCell && dest.Thing.def.hasInteractionCell) return dest.Thing.InteractionCell;
            if (dest.Cell.Standable(p.Map) && dest.Thing.def.passability != Traversability.Impassable) return dest.Cell;
            return GenAdj.CellsAdjacent8Way(dest.Thing).Where(c => c.InBounds(p.Map) && c.Standable(p.Map)).OrderBy(c => c.DistanceToSquared(p.Position)).DefaultIfEmpty(dest.Cell).First();
        }
    }
    public class PhaseTrip { public IntVec3 dest; public Job job; public bool tellJob; public Vector3 from; public float done; }
    public class GameComponent_StudioPhasing : GameComponent
    {
        public Dictionary<Pawn, PhaseTrip> trips = new Dictionary<Pawn, PhaseTrip>();
        public GameComponent_StudioPhasing(Game game) { }
        public override void GameComponentTick()
        {
            if (trips.Count == 0) return;
            foreach (var kv in trips.ToList())
            {
                var p = kv.Key; var t = kv.Value;
                if (p.Dead || !p.Spawned || p.Downed || (t.tellJob && p.CurJob != t.job)) { trips.Remove(p); continue; }
                var x = StudioPhasing.Of(p);
                float speed = p.GetStatValue(StatDefOf.MoveSpeed) * (x?.speedFactor ?? 0.8f) / 60f;   // cells per tick
                var target = t.dest.ToVector3Shifted();
                var now = p.Position.ToVector3Shifted();
                var dir = (target - now); dir.y = 0f;
                if (dir.magnitude <= 0.6f)
                {
                    trips.Remove(p);
                    if (p.Position != t.dest && t.dest.InBounds(p.Map)) { p.Position = t.dest; p.Notify_Teleported(false, false); }
                    if (t.tellJob && p.jobs?.curDriver != null) p.jobs.curDriver.Notify_PatherArrived();
                    if (Prefs.DevMode && SelfTest.On) StudioPhasingTest.arrived++;
                    continue;
                }
                t.done += speed;
                if (t.done < 1f) continue;
                t.done -= 1f;
                // one cell on, straight through walls
                var next = (now + dir.normalized * 1f).ToIntVec3();
                if (!next.InBounds(p.Map)) { trips.Remove(p); continue; }
                p.Rotation = Rot4.FromAngleFlat(dir.AngleFlat());
                p.Position = next;
                if (Rand.Chance(0.2f)) FleckMaker.ThrowMicroSparks(p.DrawPos, p.Map);
            }
        }
    }
    /// <summary>A = the place: phase there (ordered by the player).</summary>
    public class JobDriver_StudioPhaseTo : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            var go = ToilMaker.MakeToil("PhaseTo");
            go.initAction = () => StudioPhasing.Start(pawn, TargetA.Cell, true);
            go.defaultCompleteMode = ToilCompleteMode.PatherArrival;
            yield return go;
        }
    }
    public class FloatMenuOptionProvider_StudioPhase : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptions(FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            if (me == null || StudioPhasing.Of(me) == null || !me.Spawned) yield break;
            var c = context.ClickedCell;
            if (!c.InBounds(context.map) || !c.Standable(context.map) || c == me.Position) yield break;
            var jd = StudioVehicles.Job(typeof(JobDriver_StudioPhaseTo));
            if (jd == null) yield break;
            // a place it can't walk to: phase there (picked by a plain right-click when drafted)
            bool walk = me.CanReach(c, PathEndMode.OnCell, Danger.Deadly);
            yield return new FloatMenuOption("Phase here (through walls)", () => me.jobs.TryTakeOrderedJob(JobMaker.MakeJob(jd, c), JobTag.Misc)) { autoTakeable = !walk, autoTakeablePriority = 15f };
        }
    }

    // ===================================================== self tests =====================================================
    public class StudioPartsTest : GameComponent
    {
        public static int lost, repaired;
        public StudioPartsTest(Game game) { }
        int at = -1, step; Pawn veh, fixer; float speedFull;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasComp(typeof(CompStudioVehicleParts))) ? Find.TickManager.TicksGame + 3400 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: parts failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                var kind = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race != null && k.race.HasComp(typeof(CompStudioVehicleParts)));
                fixer = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(p => !p.Downed && p.GetLord() == null && StudioMounts.MountOf(p) == null && StudioVehicles.Of(p) == null && !p.WorkTypeIsDisabled(WorkTypeDefOf.Hauling));
                if (kind == null || fixer == null) { at = -1; return; }
                veh = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, Faction.OfPlayer));
                GenSpawn.Spawn(veh, CellFinder.RandomClosewalkCellNear(fixer.Position, map, 4), map);
                var c = veh.TryGetComp<CompStudioVehicleParts>();
                speedFull = c.SpeedFactor;
                for (int i = 0; i < 6; i++) veh.TakeDamage(new DamageInfo(DamageDefOf.Blunt, 9f));
                Log.Message("[Studio Events] self test: parts of " + kind.race.defName + ": " + c.Total + " units; after 6 hits: condition " + c.Condition.ToStringPercent() + ", missing " + c.MissingText() + ", speed " + speedFull.ToStringPercent() + " -> " + c.SpeedFactor.ToStringPercent());
                // materials near, a colonist repairs it
                foreach (var line in c.Props.parts) { int m = c.Missing(line.thing); if (m <= 0) continue; var t = ThingMaker.MakeThing(line.thing); t.stackCount = m; GenPlace.TryPlaceThing(t, fixer.Position, map, ThingPlaceMode.Near); }
                var j = StudioRepair.JobFor(fixer, veh, out var why);
                Log.Message("[Studio Events] self test: repair job: " + (j != null ? j.count + " " + j.targetB.Thing.def.defName : "none (" + why + ")"));
                if (j != null) { fixer.drafter.Drafted = false; fixer.jobs.TryTakeOrderedJob(j, JobTag.Misc); }
                step = 1; at = now + 3200; return;
            }
            var cc = veh.TryGetComp<CompStudioVehicleParts>();
            Log.Message("[Studio Events] self test: parts after repairing: condition " + cc.Condition.ToStringPercent() + ", missing " + (cc.MissingCount == 0 ? "nothing" : cc.MissingText()) + ", units lost " + lost + ", put back " + repaired + ", " + fixer.LabelShort + " crafting xp gained " + (fixer.skills?.GetSkill(SkillDefOf.Crafting)?.xpSinceLastLevel ?? 0f).ToString("F0"));
            at = -1;
        }
    }
    public class StudioPhasingTest : GameComponent
    {
        public static int trips, arrived;
        public StudioPhasingTest(Game game) { }
        int at = -1, step; Pawn ghost; IntVec3 outside, box;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioPhasing>()) ? Find.TickManager.TicksGame + 3800 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: phasing failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                var kind = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race?.GetModExtension<ModExtension_StudioPhasing>() != null);
                if (kind == null) { at = -1; return; }
                // a closed box of walls, the ghost inside
                var c = CellFinder.RandomClosewalkCellNear(map.Center, map, 25, x => GenRadial.RadialCellsAround(x, 3f, true).All(z => z.InBounds(map) && z.Standable(map) && z.GetFirstBuilding(map) == null));
                foreach (var z in GenRadial.RadialCellsAround(c, 2.9f, true).Where(z => z.DistanceTo(c) > 1.5f)) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.WoodLog), z, map);
                box = c;
                ghost = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, Faction.OfPlayer));
                GenSpawn.Spawn(ghost, c, map);
                outside = c + new IntVec3(6, 0, 0);
                if (!outside.InBounds(map) || !outside.Standable(map)) outside = CellFinder.RandomClosewalkCellNear(c + new IntVec3(6, 0, 0), map, 3);
                bool walk = false;   // a closed box (with Harmony, phasing creatures always count as able to reach)
                var jd = StudioVehicles.Job(typeof(JobDriver_StudioPhaseTo));
                ghost.jobs.TryTakeOrderedJob(JobMaker.MakeJob(jd, outside), JobTag.Misc);
                Log.Message("[Studio Events] self test: phasing " + kind.race.defName + " shut in a box of walls; it can walk out: " + walk + "; told to phase " + outside.DistanceTo(c).ToString("F0") + " cells out");
                step = 1; at = now + 600; return;
            }
            Log.Message("[Studio Events] self test: phasing: arrived " + arrived + " time(s); the ghost is " + (ghost.Position.DistanceTo(box) > 2.5f ? "OUTSIDE" : "still inside") + " the box of walls (trips " + trips + ", Harmony part on: " + StudioMounts.harmonyDraw + ")");
            at = -1;
        }
    }
}
