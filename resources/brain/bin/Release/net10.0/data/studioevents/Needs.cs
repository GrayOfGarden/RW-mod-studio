// Studio Events, part 6: needs and behaviors.
//  - Need_Studio: a need that falls per day (NeedDef fallPerDay) and fills in any of six ways: eating / drinking an item,
//    using a building for a while, taking it from a pawn (blood...), being in a place (outdoors, a room), doing a job or a
//    joy activity, sleeping. When low: a thought; when empty: a hediff that grows. Genes, trait levels and hediff stages
//    turn it on (enablesNeeds), like the game's own needs.
//  - JobGiver_StudioNeed: put into the mind (ThinkTreeDef at Humanlike_PreMain / Animal_PreMain): below the threshold the
//    pawn goes and fills it with the active ways (item, building, pawn, place).
//  - JobGiver_StudioBehavior: "when <condition> do <action>" for whoever: a behavior maker.
//  - JobDriver_StudioGo: go to the target (an item, a building, a pawn or a place), stay a while, then the effect.
// Compiled with the other Studio Events files into the mod (namespace __NS__). Licence: MIT (this file only).
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public class ModExtension_StudioNeed : DefModExtension
    {
        public float seekBelow = 0.3f;              // below this the pawn goes and fills it
        public float lowAt = 0.25f;                 // below this: the "low" thought
        public ThoughtDef lowThought;
        public HediffDef emptyHediff;                // at 0: this hediff, growing
        public float emptyHediffPerDay = 0.3f;
        public JobDef fillJob;                       // the job the pawn uses (written by the Studio with the need)
        // passive ways: filled over time
        public float risePerHourAsleep = 0f;
        public float risePerHourOutdoors = 0f;
        public List<RoomRoleDef> rooms; public float risePerHourInRoom = 0f;
        public List<WorkTypeDef> workTypes; public float risePerHourWorking = 0f;
        public List<JoyKindDef> joyKinds; public float risePerHourJoy = 0f;
        // active ways: the pawn goes and does it
        public List<ThingDef> items; public float itemFill = 0.5f;
        public List<ThingDef> buildings; public int useTicks = 600; public float buildingFill = 0.6f;
        public bool fromPawns = false; public float pawnFill = 0.5f; public HediffDef victimHediff; public float victimSeverity = 0.15f;
        public bool goOutdoors = false; public bool goToRoom = false;
    }

    public class Need_Studio : Need
    {
        public ModExtension_StudioNeed X => def?.GetModExtension<ModExtension_StudioNeed>();
        public Need_Studio(Pawn newPawn) : base(newPawn) { }
        // the game makes the need before it sets its def (to ask if a pawn should have it): no def yet = a neutral level
        public override void SetInitialLevel() { CurLevelPercentage = def != null ? def.baseLevel : 0.5f; }
        public override void NeedInterval()
        {
            var x = X;
            if (x != null && threshPercents == null) threshPercents = new List<float> { x.lowAt, x.seekBelow };
            if (def == null || IsFrozen) return;
            float hours = 150f / 2500f;
            float level = CurLevel - def.fallPerDay * 150f / 60000f;
            if (x != null)
            {
                if (x.risePerHourAsleep > 0 && !pawn.Awake()) level += x.risePerHourAsleep * hours;
                var room = pawn.Spawned ? pawn.GetRoom() : null;
                if (x.risePerHourOutdoors > 0 && room != null && room.PsychologicallyOutdoors) level += x.risePerHourOutdoors * hours;
                if (x.risePerHourInRoom > 0 && room != null && x.rooms != null && x.rooms.Contains(room.Role)) level += x.risePerHourInRoom * hours;
                var job = pawn.CurJob;
                if (x.risePerHourWorking > 0 && job?.workGiverDef != null && x.workTypes != null && x.workTypes.Contains(job.workGiverDef.workType)) level += x.risePerHourWorking * hours;
                if (x.risePerHourJoy > 0 && job?.def?.joyKind != null && x.joyKinds != null && x.joyKinds.Contains(job.def.joyKind)) level += x.risePerHourJoy * hours;
            }
            CurLevel = Mathf.Clamp(level, 0f, MaxLevel);
            if (x == null) return;
            if (x.lowThought != null && CurLevelPercentage < x.lowAt && pawn.needs?.mood?.thoughts?.memories != null && pawn.needs.mood.thoughts.memories.GetFirstMemoryOfDef(x.lowThought) == null)
                pawn.needs.mood.thoughts.memories.TryGainMemory(x.lowThought);
            if (x.emptyHediff != null && CurLevel <= 0.0001f)
            {
                var h = pawn.health.hediffSet.GetFirstHediffOfDef(x.emptyHediff) ?? pawn.health.AddHediff(x.emptyHediff);
                if (h != null) h.Severity += x.emptyHediffPerDay * 150f / 60000f;
            }
        }
        public void Fill(float amount) { CurLevel = Mathf.Min(MaxLevel, CurLevel + amount); }
    }

    public enum GoEffect { FillNeed, Behavior }

    /// <summary>Go to the target, stay a while, then: fill the need that uses this job (eat the item, use the building,
    /// take from the pawn, be in the place), or a behavior's end.</summary>
    public class JobDriver_StudioGo : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed)
        {
            if (job.targetA.HasThing && !(job.targetA.Thing is Pawn)) return pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed);
            return true;
        }
        int StayTicks
        {
            get
            {
                var x = NeedOf()?.X;
                if (x != null && job.targetA.Thing != null && x.buildings != null && x.buildings.Contains(job.targetA.Thing.def)) return x.useTicks;
                if (job.count > 0) return job.count;   // "go indoors": the stay counts from arriving
                return job.expiryInterval > 0 ? job.expiryInterval : 240;
            }
        }
        public Need_Studio NeedOf() => pawn.needs?.AllNeeds.OfType<Need_Studio>().FirstOrDefault(n => n.X?.fillJob == job.def);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            if (job.targetA.HasThing) { this.FailOnDespawnedOrNull(TargetIndex.A); yield return Toils_Goto.GotoThing(TargetIndex.A, job.targetA.Thing is Building b && b.def.hasInteractionCell ? PathEndMode.InteractionCell : PathEndMode.Touch); }
            else yield return Toils_Goto.GotoCell(TargetIndex.A, PathEndMode.OnCell);
            var wait = Toils_General.Wait(StayTicks, TargetIndex.None);
            wait.WithProgressBarToilDelay(TargetIndex.A);
            if (job.targetA.HasThing) wait.FailOnDespawnedOrNull(TargetIndex.A);
            yield return wait;
            var done = ToilMaker.MakeToil("StudioGoDone");
            done.initAction = () => Finish();
            done.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return done;
        }
        void Finish()
        {
            var n = NeedOf(); var x = n?.X; var t = job.targetA.Thing;
            if (n == null || x == null) return;
            if (t is Pawn victim)
            {
                n.Fill(x.pawnFill);
                if (x.victimHediff != null && !victim.Dead) { var h = HediffMaker.MakeHediff(x.victimHediff, victim); h.Severity = x.victimSeverity; victim.health.AddHediff(h); }
            }
            else if (t != null && x.items != null && x.items.Contains(t.def)) { n.Fill(x.itemFill); t.SplitOff(1).Destroy(); }
            else if (t != null && x.buildings != null && x.buildings.Contains(t.def)) n.Fill(x.buildingFill);
            else n.Fill(0.1f);   // a place: most of it came while staying there (the passive ways)
        }
    }

    /// <summary>In the mind: below the need's threshold, go and fill it (items, buildings, pawns, places).</summary>
    public class JobGiver_StudioNeed : ThinkNode_JobGiver
    {
        public NeedDef need;
        public override ThinkNode DeepCopy(bool resolve = true) { var c = (JobGiver_StudioNeed)base.DeepCopy(resolve); c.need = need; return c; }
        public override float GetPriority(Pawn pawn) => Find(pawn) is Need_Studio n && n.CurLevelPercentage < (n.X?.seekBelow ?? 0.3f) ? 9.5f : 0f;
        Need Find(Pawn p) => need == null ? null : p.needs?.TryGetNeed(need);
        protected override Job TryGiveJob(Pawn pawn)
        {
            if (!(Find(pawn) is Need_Studio n)) return null;
            var x = n.X;
            if (x?.fillJob == null || n.CurLevelPercentage >= x.seekBelow || !pawn.Spawned) return null;
            var map = pawn.Map;
            Thing best = null;
            bool Ok(Thing t) => !t.IsForbidden(pawn) && pawn.CanReserveAndReach(t, PathEndMode.Touch, Danger.Some);
            if (x.items != null && x.items.Count > 0)
                best = GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForGroup(ThingRequestGroup.HaulableEver), PathEndMode.Touch, TraverseParms.For(pawn), 60f, t => x.items.Contains(t.def) && Ok(t));
            if (best == null && x.buildings != null && x.buildings.Count > 0)
                best = GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial), PathEndMode.Touch, TraverseParms.For(pawn), 80f, t => x.buildings.Contains(t.def) && Ok(t));
            if (best == null && x.fromPawns)
                best = map.mapPawns.AllPawnsSpawned.Where(p => p != pawn && !p.Dead && p.RaceProps.IsFlesh && (p.IsPrisonerOfColony || p.Downed || p.HostFaction == pawn.Faction) && pawn.CanReach(p, PathEndMode.Touch, Danger.Some)).OrderBy(p => p.Position.DistanceToSquared(pawn.Position)).FirstOrDefault();
            if (best != null) return JobMaker.MakeJob(x.fillJob, best);
            if (x.goOutdoors || x.goToRoom)
            {
                IntVec3 cell;
                if (CellFinder.TryFindRandomReachableNearbyCell(pawn.Position, map, 25f, TraverseParms.For(pawn), c => c.Standable(map) && (x.goOutdoors ? !c.Roofed(map) : (x.rooms != null && c.GetRoom(map) is Room r && x.rooms.Contains(r.Role))), null, out cell))
                { var j = JobMaker.MakeJob(x.fillJob, cell); j.expiryInterval = 1200; return j; }
            }
            return null;
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // The behavior maker: when <condition> do <action>
    // ---------------------------------------------------------------------------------------------------------

    public enum BehaviorWhen { Always, NeedBelow, HasHediff, Hours, Night, Hurt, Conditions }
    public enum BehaviorDo { GoOutdoors, GoToBuilding, EatItem, AttackNearestEnemy, FleeFromEnemies, Wander, StayStill, GoIndoors,
        Sleep, SitOnChair, GoToPawn, TalkTo, GoToWater, GoToDark, GoHome, StartMentalState, PickUpItem, LeaveMap }
    public enum BehaviorWho { Colonist, Friend, Lover, Family, Animal, Anyone }

    /// <summary>Sit on a chair (or next to a pawn) for a while, getting comfort: A = the chair or the pawn, job.count = ticks.</summary>
    public class JobDriver_StudioSit : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => TargetA.Thing is Pawn || pawn.Reserve(TargetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedOrNull(TargetIndex.A);
            if (TargetA.Thing is Pawn) yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            else yield return Toils_Goto.GotoCell(TargetA.Cell, PathEndMode.OnCell);
            var w = Toils_General.Wait(job.count > 0 ? job.count : 600, TargetIndex.None);
            w.tickIntervalAction = (int delta) => { pawn.GainComfortFromCellIfPossible(delta); if (TargetA.Thing is Pawn o) pawn.rotationTracker.FaceTarget(o); };
            w.handlingFacing = true;
            yield return w;
        }
    }

    /// <summary>Go to someone and talk (a chat now and then while together): A = the pawn, job.count = ticks.</summary>
    public class JobDriver_StudioTalk : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedOrNull(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var w = Toils_General.Wait(job.count > 0 ? job.count : 600, TargetIndex.None);
            w.handlingFacing = true;
            w.tickIntervalAction = (int delta) =>
            {
                if (!(TargetA.Thing is Pawn o)) return;
                pawn.rotationTracker.FaceTarget(o);
                if (pawn.IsHashIntervalTick(300, delta) && pawn.interactions != null && o.RaceProps.Humanlike) pawn.interactions.TryInteractWith(o, InteractionDefOf.Chitchat);
            };
            yield return w;
        }
    }

    public class JobGiver_StudioBehavior : ThinkNode_JobGiver
    {
        public BehaviorWhen when = BehaviorWhen.Always; public float chance = 0.1f;
        public NeedDef need; public float below = 0.3f;
        public HediffDef hediff;
        public FloatRange hours = new FloatRange(20, 24);
        public BehaviorDo what = BehaviorDo.Wander;
        public ThingDef thing;                     // the building or item
        public JobDef goJob;                       // JobDriver_StudioGo (written with the behavior)
        public int stayTicks = 600;
        public List<StudioWhen> conditions = new List<StudioWhen>();   // when = Conditions: these (When.cs), all true (any: one)
        public bool any = false;
        public bool interrupt = false;   // they stop what they are doing for it (checked every 4 s, GameComponent_StudioWhen)
        public BehaviorWho who = BehaviorWho.Colonist;   // GoToPawn / TalkTo: who they look for
        public float friendOpinion = 20f;                 // Friend: at least this opinion
        public MentalStateDef mentalState;                // StartMentalState
        public TerrainDef terrain;                        // GoToWater: this terrain (empty: any water)
        public int count = 1;                             // PickUpItem: how many
        public float radius = 40f;                        // how far they look
        public override ThinkNode DeepCopy(bool resolve = true)
        {
            var c = (JobGiver_StudioBehavior)base.DeepCopy(resolve);
            c.when = when; c.chance = chance; c.need = need; c.below = below; c.hediff = hediff; c.hours = hours; c.what = what; c.thing = thing; c.goJob = goJob; c.stayTicks = stayTicks; c.conditions = conditions; c.any = any; c.interrupt = interrupt; c.who = who; c.friendOpinion = friendOpinion; c.mentalState = mentalState; c.terrain = terrain; c.count = count; c.radius = radius;
            return c;
        }
        /// <summary>Someone to go to: their lover, a friend, family, any colonist or a colony animal, the nearest one.</summary>
        Pawn FindPawn(Pawn me, Map map)
        {
            if (who == BehaviorWho.Lover) { var l = LovePartnerRelationUtility.ExistingLovePartner(me, false); return l != null && l.Spawned && l.Map == map && !l.Downed && me.CanReach(l, PathEndMode.Touch, Danger.Some) ? l : null; }
            return map.mapPawns.AllPawnsSpawned.Where(o => o != me && !o.Downed && !o.Dead && o.Position.InHorDistOf(me.Position, radius) && me.CanReach(o, PathEndMode.Touch, Danger.Some) && (
                who == BehaviorWho.Anyone ? !o.HostileTo(me) :
                who == BehaviorWho.Animal ? o.RaceProps.Animal && o.Faction == me.Faction :
                who == BehaviorWho.Family ? o.RaceProps.Humanlike && me.relations != null && me.relations.FamilyByBlood.Contains(o) :
                who == BehaviorWho.Friend ? o.RaceProps.Humanlike && me.relations != null && o.relations != null && me.relations.OpinionOf(o) >= friendOpinion :
                o.RaceProps.Humanlike && o.Faction == me.Faction)).OrderBy(o => o.Position.DistanceToSquared(me.Position)).FirstOrDefault();
        }
        bool When(Pawn p)
        {
            switch (when)
            {
                case BehaviorWhen.NeedBelow: { var n = need == null ? null : p.needs?.TryGetNeed(need); return n != null && n.CurLevelPercentage < below; }
                case BehaviorWhen.HasHediff: return hediff != null && p.health.hediffSet.GetFirstHediffOfDef(hediff) != null;
                case BehaviorWhen.Hours: { float h = GenLocalDate.HourFloat(p); return hours.min <= hours.max ? h >= hours.min && h < hours.max : h >= hours.min || h < hours.max; }
                case BehaviorWhen.Night: { int h = GenLocalDate.HourInteger(p); return h >= 22 || h < 6; }
                case BehaviorWhen.Hurt: return p.health.summaryHealth.SummaryHealthPercent < 0.6f;
                case BehaviorWhen.Conditions: return StudioWhens.Check(conditions, p, any);   // a "Chance" condition gives randomness
                default: return Rand.Chance(chance);
            }
        }
        protected override Job TryGiveJob(Pawn pawn)
        {
            if (!pawn.Spawned || !When(pawn)) return null;
            var map = pawn.Map;
            switch (what)
            {
                case BehaviorDo.GoOutdoors:
                    if (goJob != null && CellFinder.TryFindRandomReachableNearbyCell(pawn.Position, map, 25f, TraverseParms.For(pawn), c => c.Standable(map) && !c.Roofed(map), null, out var cell))
                    { var j = JobMaker.MakeJob(goJob, cell); j.expiryInterval = stayTicks; return j; }
                    return null;
                case BehaviorDo.GoIndoors:
                {
                    // the nearest roofed place it can reach (a vampire out of the sun)
                    if (pawn.Position.Roofed(map)) return null;
                    IntVec3 room = IntVec3.Invalid;
                    map.floodFiller.FloodFill(pawn.Position, c => c.Walkable(map), (c, dist) => { if (c.Roofed(map) && c.Standable(map) && pawn.CanReach(c, PathEndMode.OnCell, Danger.Some)) { room = c; return true; } return dist > 60; }, 6000);
                    if (!room.IsValid) return null;
                    // they stay there a while (counted from arriving), so they don't walk straight back out
                    var go = goJob ?? StudioVehicles.Job(typeof(JobDriver_StudioGo));
                    var j = JobMaker.MakeJob(go ?? JobDefOf.Goto, room); j.locomotionUrgency = LocomotionUrgency.Jog;
                    if (go != null) j.count = stayTicks; else j.expiryInterval = stayTicks;
                    return j;
                }
                case BehaviorDo.GoToBuilding: case BehaviorDo.EatItem:
                {
                    if (goJob == null || thing == null) return null;
                    var t = GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForDef(thing), PathEndMode.Touch, TraverseParms.For(pawn), 80f, x => !x.IsForbidden(pawn) && pawn.CanReserve(x));
                    if (t == null) return null;
                    if (what == BehaviorDo.EatItem && t.def.IsIngestible) return JobMaker.MakeJob(JobDefOf.Ingest, t);
                    var j = JobMaker.MakeJob(goJob, t); j.expiryInterval = stayTicks; return j;
                }
                case BehaviorDo.AttackNearestEnemy:
                {
                    var e = (Thing)AttackTargetFinder.BestAttackTarget(pawn, TargetScanFlags.NeedReachable, null, 0f, 40f);
                    return e == null ? null : JobMaker.MakeJob(JobDefOf.AttackMelee, e);
                }
                case BehaviorDo.FleeFromEnemies:
                {
                    var threats = map.mapPawns.AllPawnsSpawned.Where(x => x.HostileTo(pawn) && !x.Downed && x.Position.DistanceTo(pawn.Position) < 20f).Cast<Thing>().ToList();
                    if (threats.Count == 0) return null;
                    var to = CellFinderLoose.GetFleeDest(pawn, threats, 23f);
                    return to.IsValid ? JobMaker.MakeJob(JobDefOf.Flee, to, threats[0]) : null;
                }
                case BehaviorDo.StayStill: { var j = JobMaker.MakeJob(JobDefOf.Wait); j.expiryInterval = stayTicks; return j; }
                case BehaviorDo.Sleep:
                {
                    // their bed (or one free), else on the ground where they are
                    var bed = RestUtility.FindBedFor(pawn);
                    return bed != null ? JobMaker.MakeJob(JobDefOf.LayDown, bed) : JobMaker.MakeJob(JobDefOf.LayDown, pawn.Position);
                }
                case BehaviorDo.SitOnChair:
                {
                    var sit = StudioVehicles.Job(typeof(JobDriver_StudioSit));
                    var chair = GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial), PathEndMode.OnCell, TraverseParms.For(pawn), radius,
                        t => t.def.building != null && t.def.building.isSittable && !t.IsForbidden(pawn) && pawn.CanReserve(t) && (thing == null || t.def == thing));
                    if (sit == null || chair == null) return null;
                    var j = JobMaker.MakeJob(sit, chair); j.count = stayTicks; return j;
                }
                case BehaviorDo.GoToPawn: case BehaviorDo.TalkTo:
                {
                    var other = FindPawn(pawn, map);
                    if (other == null) return null;
                    var d = StudioVehicles.Job(what == BehaviorDo.TalkTo ? typeof(JobDriver_StudioTalk) : typeof(JobDriver_StudioSit));
                    if (d == null) return null;
                    var j = JobMaker.MakeJob(d, other); j.count = stayTicks; return j;
                }
                case BehaviorDo.GoToWater: case BehaviorDo.GoToDark: case BehaviorDo.GoHome:
                {
                    // the nearest cell of that kind they can reach (water: swim there; dark: hide; home: inside the home area)
                    IntVec3 to = IntVec3.Invalid;
                    Predicate<IntVec3> ok = what == BehaviorDo.GoToWater ? (c => c.GetTerrain(map) is TerrainDef td && (terrain != null ? td == terrain : td.IsWater) && c.Walkable(map))
                        : what == BehaviorDo.GoToDark ? (c => c.Standable(map) && map.glowGrid.PsychGlowAt(c) == PsychGlow.Dark)
                        : (Predicate<IntVec3>)(c => c.Standable(map) && map.areaManager.Home[c]);
                    if (ok(pawn.Position)) return null;
                    map.floodFiller.FloodFill(pawn.Position, c => c.Walkable(map), (c, dist) => { if (ok(c) && pawn.CanReach(c, PathEndMode.OnCell, Danger.Some)) { to = c; return true; } return dist > radius; }, 8000);
                    if (!to.IsValid) return null;
                    var go = goJob ?? StudioVehicles.Job(typeof(JobDriver_StudioGo));
                    var j = JobMaker.MakeJob(go ?? JobDefOf.Goto, to);
                    if (go != null) j.count = stayTicks; else j.expiryInterval = stayTicks;
                    return j;
                }
                case BehaviorDo.StartMentalState:
                    // not a job: the mental state starts (berserk, wander, sad, a party…)
                    if (mentalState != null && !pawn.InMentalState) pawn.mindState.mentalStateHandler.TryStartMentalState(mentalState, null, true);
                    return null;
                case BehaviorDo.PickUpItem:
                {
                    if (thing == null || pawn.inventory == null) return null;
                    var t = GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForDef(thing), PathEndMode.ClosestTouch, TraverseParms.For(pawn), radius, x => !x.IsForbidden(pawn) && pawn.CanReserve(x));
                    if (t == null) return null;
                    var j = JobMaker.MakeJob(JobDefOf.TakeInventory, t); j.count = Mathf.Min(t.stackCount, Mathf.Max(1, count)); return j;
                }
                case BehaviorDo.LeaveMap:
                {
                    if (!RCellFinder.TryFindBestExitSpot(pawn, out var spot)) return null;
                    var j = JobMaker.MakeJob(JobDefOf.Goto, spot); j.exitMapOnArrival = true; return j;
                }
                default:
                {
                    if (!CellFinder.TryFindRandomReachableNearbyCell(pawn.Position, map, 12f, TraverseParms.For(pawn), c => c.Standable(map), null, out var w)) return null;
                    return JobMaker.MakeJob(JobDefOf.GotoWander, w);
                }
            }
        }
    }
}
