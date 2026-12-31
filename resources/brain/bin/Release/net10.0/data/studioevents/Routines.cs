// Studio Events: ROUTINES (plan 6, C3; makerroutine.js). Several steps in a row, done by people, animals or machines, alone or as a group.
//  - StudioRoutineDef: who does it, when (the conditions of When.cs, how often), how many together, and its steps: go somewhere, take something, put it down, give it, eat it,
//    work a while (and turn what they carry into something else), clean, repair, put out fires, harvest, tend, fight, dance, talk, say something, leave the map…
//  - GameComponent_StudioRoutines looks for whoever is free and starts it. A group shares each place: they stand around it, and "together" steps wait for everybody.
//  - by hand: right click on somebody who can do it. From any rule: Action_Routine. Its moments (RoutineStarts, RoutineStep, RoutineDone) run the rules written in it.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.AI.Group;

namespace __NS__
{
    public enum RoutineWho { Colonists, Children, Slaves, Prisoners, Animals, WildAnimals, Mechs, Visitors, Enemies, Anyone }
    public enum RoutineWhen { FreeTime, Idle, Stop }   // only in their free time, when they do nothing important, or they stop what they are doing
    public enum RoutineDo { Go, Take, PutDown, Give, Eat, Work, Say, Talk, Dance, Sit, Wait, Clean, Repair, PutOut, Harvest, Tend, Attack, Leave }
    public enum RoutinePlace { Here, Thing, Outdoors, Indoors, Water, Dark, Home, Start, Person, Storage, Far, Bed }
    public enum RoutinePerson { Colonist, Friend, Lover, Family, Child, Animal, Prisoner, Patient, Enemy, WildAnimal, Group, Anyone }

    public class StudioRoutineStep
    {
        public RoutineDo kind = RoutineDo.Go; public RoutinePlace place = RoutinePlace.Here; public RoutinePerson person = RoutinePerson.Colonist;
        public List<ThingDef> things = new List<ThingDef>(); public ThingCategoryDef category;   // what is taken / harvested, or the building they go to (empty: whatever should be put away)
        public int count = 1;                        // how many are taken, or how many times (clean, repair…)
        public int ticks = 300; public float radius = 45f;
        public SkillDef skill; public EffecterDef effect; public bool uses; public ThingDef makes; public int makesCount = 1;   // Work: practises this, spends what they carry, and has this in their hands
        [TranslationHandle] public string id; [MustTranslate] public string text;
        public bool optional, together;              // go on when it cannot be done; wait here for everybody
        public bool Wants(ThingDef d) => things.Contains(d) || category != null && category.ContainedInThisOrDescendant(d);
        public bool AnyThing => things.NullOrEmpty() && category == null;
    }

    public class StudioRoutineDef : Def
    {
        public RoutineWho who = RoutineWho.Colonists; public List<ThingDef> races = new List<ThingDef>();   // only these kinds (empty: all of them)
        public List<StudioWhen> conditions = new List<StudioWhen>(); public bool any;
        public RoutineWhen when = RoutineWhen.FreeTime; public bool auto = true, button = true;
        public float everyHours = 24f, restHours = 6f;   // on average, each one; and never sooner than this after the last time
        public IntRange people = new IntRange(1, 1); public int times = 1;   // the whole list, this many times in a row
        public List<StudioRoutineStep> steps = new List<StudioRoutineStep>();
        public float joyPerHour; public ThoughtDef memory;
        [MustTranslate] public string report;
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; if (steps.NullOrEmpty()) yield return "a routine without steps"; }
    }

    /// <summary>Those who do it together, and the place of each step (the same for all).</summary>
    public class StudioRoutineGroup : IExposable
    {
        public int id; public StudioRoutineDef def; public List<Pawn> who = new List<Pawn>(); public List<IntVec3> cells = new List<IntVec3>();
        public void ExposeData()
        {
            Scribe_Values.Look(ref id, "id"); Scribe_Defs.Look(ref def, "def"); Scribe_Collections.Look(ref who, "who", LookMode.Reference); Scribe_Collections.Look(ref cells, "cells", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { who = who ?? new List<Pawn>(); who.RemoveAll(p => p == null); cells = cells ?? new List<IntVec3>(); }
        }
        public JobDriver_StudioRoutine Of(Pawn p) => p?.jobs?.curDriver as JobDriver_StudioRoutine is JobDriver_StudioRoutine d && d.job.count == id ? d : null;
        public bool Ready(int turn) => who.All(p => Of(p) is not JobDriver_StudioRoutine d || d.Turn > turn || d.Turn == turn && d.done);
        public IntVec3 Cell(int turn) => turn < cells.Count ? cells[turn] : IntVec3.Invalid;
        public void SetCell(int turn, IntVec3 c) { while (cells.Count <= turn) cells.Add(IntVec3.Invalid); cells[turn] = c; }
    }

    [StaticConstructorOnStartup]
    public static class StudioRoutines
    {
        public static JobDef Job;
        static StudioRoutines()
        {
            Job = DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == typeof(JobDriver_StudioRoutine));
            RoutineHook.at = (p, n, k) => p.jobs?.curDriver is JobDriver_StudioRoutine d && d.Def != null && (n.NullOrEmpty() || d.Def.defName == n) && (k < 1 || d.step + 1 == k);
        }
        public static bool Fits(Pawn p, StudioRoutineDef d)
        {
            if (!p.Spawned || p.Dead || !d.races.NullOrEmpty() && !d.races.Contains(p.def)) return false; bool man = p.RaceProps.Humanlike, mine = p.Faction == Faction.OfPlayer;
            switch (d.who)
            {
                case RoutineWho.Colonists: return p.IsFreeColonist && !p.DevelopmentalStage.Baby(); case RoutineWho.Children: return p.IsFreeColonist && p.DevelopmentalStage.Child(); case RoutineWho.Slaves: return p.IsSlaveOfColony; case RoutineWho.Prisoners: return p.IsPrisonerOfColony;
                case RoutineWho.Animals: return p.RaceProps.Animal && mine; case RoutineWho.WildAnimals: return p.RaceProps.Animal && p.Faction == null; case RoutineWho.Mechs: return p.RaceProps.IsMechanoid && mine;
                case RoutineWho.Visitors: return man && !mine && p.Faction != null && !p.HostileTo(Faction.OfPlayer) && !p.IsPrisoner; case RoutineWho.Enemies: return p.HostileTo(Faction.OfPlayer) && !p.IsPrisoner; default: return !p.DevelopmentalStage.Baby();
            }
        }
        public static bool Free(Pawn p, RoutineWhen w, bool byHand)
        {
            if (p.jobs == null || p.Downed || p.Drafted || p.InMentalState || p.IsBurning() || !p.health.capacities.CapableOf(PawnCapacityDefOf.Moving) || p.jobs.curDriver is JobDriver_StudioRoutine) return false; if (byHand) return true;
            bool ours = p.Faction == Faction.OfPlayer; if (ours && p.GetLord() != null) return false; var j = p.CurJob; if (j != null && (j.playerForced || j.def == JobDefOf.MechCharge || j.def == JobDefOf.SelfShutdown)) return false; if (w == RoutineWhen.Stop) return true;
            if (!p.Awake() || p.needs != null && PawnUtility.WillSoonHaveBasicNeed(p, 0f)) return false; bool idle = j == null || j.def.joyKind != null || j.def == JobDefOf.Wait_Wander || j.def == JobDefOf.GotoWander || j.def == JobDefOf.Wait || j.def == JobDefOf.Wait_MaintainPosture;
            var hour = p.timetable?.CurrentAssignment; if (hour == TimeAssignmentDefOf.Sleep) return false; if (w == RoutineWhen.Idle || !p.RaceProps.Humanlike) return idle || !ours; return idle && (hour == null || hour == TimeAssignmentDefOf.Joy || hour == TimeAssignmentDefOf.Anything);
        }
        /// <summary>Is there anything to do? The first step that needs a thing must find it, or nobody starts for nothing.</summary>
        public static bool Worth(Pawn p, StudioRoutineDef d)
        {
            bool has = false;   // they have something in their hands by then
            for (int i = 0; i < d.steps.Count; i++)
            {
                var s = d.steps[i]; if (s.optional) continue;
                if (s.kind == RoutineDo.Take) { if (!has && Item(p, d, i, null) == null) return false; has = true; } else if (s.kind == RoutineDo.Go && s.place == RoutinePlace.Thing && Building(p, s) == null) return false; else if (s.kind == RoutineDo.Go && s.place == RoutinePlace.Person && Person(p, s, null) == null) return false;
                else if (IsWork(s.kind)) { if (Work(p, s, null) == null) return false; } else if (s.kind == RoutineDo.Work && s.makes != null) has = true;
            }
            return true;
        }
        public static bool IsWork(RoutineDo k) => k == RoutineDo.Clean || k == RoutineDo.Repair || k == RoutineDo.PutOut || k == RoutineDo.Harvest || k == RoutineDo.Tend || k == RoutineDo.Attack;
        static bool Can(Pawn p, Thing t, float radius) => t.Spawned && t.Position.InHorDistOf(p.Position, radius) && !t.Position.Fogged(p.Map) && (p.Faction != Faction.OfPlayer || !t.IsForbidden(p)) && p.CanReserveAndReach(t, PathEndMode.Touch, Danger.Some);
        static Thing Near(Pawn p, IEnumerable<Thing> l, float radius, Predicate<Thing> ok = null) => l.OrderBy(t => t.Position.DistanceToSquared(p.Position)).Take(400).FirstOrDefault(t => (ok == null || ok(t)) && Can(p, t, radius));

        /// <summary>What they take in this step. Not what is already in the place where they are going to put it.</summary>
        public static Thing Item(Pawn p, StudioRoutineDef d, int step, ThingDef same)
        {
            var s = d.steps[step]; var map = p.Map; Thing to = null; IntVec3 at = IntVec3.Invalid; for (int i = step + 1; i < d.steps.Count; i++) if (d.steps[i].kind == RoutineDo.PutDown) { if (d.steps[i].place == RoutinePlace.Thing) to = Building(p, d.steps[i]); else if (d.steps[i].place == RoutinePlace.Start) at = p.Position; break; } if (to != null) at = to.Position;
            bool ok(Thing t) => t.def.EverHaulable && (same == null || t.def == same) && !(at.IsValid && t.Position.InHorDistOf(at, 2.9f + (to == null ? 0f : to.def.size.x * 0.5f)));
            if (same != null) return Near(p, map.listerThings.ThingsOfDef(same), 12f, ok); if (s.AnyThing) return Near(p, map.listerHaulables.ThingsPotentiallyNeedingHauling().ToList(), s.radius, t => ok(t) && !t.IsInValidBestStorage() && StoreUtility.TryFindBestBetterStoreCellFor(t, p, map, StoreUtility.CurrentStoragePriorityOf(t), Faction.OfPlayer, out _));
            return Near(p, s.things.Concat(s.category?.DescendantThingDefs ?? Enumerable.Empty<ThingDef>()).Distinct().SelectMany(x => map.listerThings.ThingsOfDef(x)), s.radius, ok);
        }
        public static Thing Building(Pawn p, StudioRoutineStep s) => Near2(p, s.things.SelectMany(x => p.Map.listerThings.ThingsOfDef(x)), s.radius * 2f);
        static Thing Near2(Pawn p, IEnumerable<Thing> l, float radius) => l.Where(t => t.Spawned && t.Position.InHorDistOf(p.Position, radius) && !t.Position.Fogged(p.Map)).OrderBy(t => t.Position.DistanceToSquared(p.Position)).FirstOrDefault(t => p.CanReach(t, PathEndMode.Touch, Danger.Some));
        public static Pawn Person(Pawn me, StudioRoutineStep s, StudioRoutineGroup g)
        {
            if (s.person == RoutinePerson.Lover) { var l = LovePartnerRelationUtility.ExistingLovePartner(me, false); return l != null && l.Spawned && l.Map == me.Map && me.CanReach(l, PathEndMode.Touch, Danger.Some) ? l : null; } bool Is(Pawn o)
            {
                switch (s.person)
                {
                    case RoutinePerson.Friend: return o.RaceProps.Humanlike && me.relations != null && o.relations != null && me.RaceProps.Humanlike && me.relations.OpinionOf(o) >= 20; case RoutinePerson.Family: return me.relations != null && me.relations.FamilyByBlood.Contains(o); case RoutinePerson.Child: return o.RaceProps.Humanlike && o.DevelopmentalStage.Child() && !o.HostileTo(me);
                    case RoutinePerson.Animal: return o.RaceProps.Animal && o.Faction == Faction.OfPlayer; case RoutinePerson.WildAnimal: return o.RaceProps.Animal && o.Faction == null; case RoutinePerson.Prisoner: return o.IsPrisonerOfColony; case RoutinePerson.Patient: return !o.HostileTo(me) && (o.Downed || o.InBed() && HealthAIUtility.ShouldSeekMedicalRest(o));
                    case RoutinePerson.Enemy: return o.HostileTo(me) && !o.Downed; case RoutinePerson.Group: return g != null && g.who.Contains(o); case RoutinePerson.Anyone: return o.RaceProps.Humanlike && !o.HostileTo(me); default: return o.IsColonist;
                }
            }
            return me.Map.mapPawns.AllPawnsSpawned.Where(o => o != me && !o.Dead && o.Position.InHorDistOf(me.Position, s.radius) && Is(o)).OrderBy(o => o.Position.DistanceToSquared(me.Position)).FirstOrDefault(o => me.CanReach(o, PathEndMode.Touch, Danger.Some));
        }
        /// <summary>The next thing to clean, repair, put out, harvest, tend or fight.</summary>
        public static Thing Work(Pawn p, StudioRoutineStep s, StudioRoutineGroup g)
        {
            var map = p.Map; var L = map.listerThings; var f = p.Faction ?? Faction.OfPlayer;
            switch (s.kind)
            {
                case RoutineDo.Clean: return Near(p, L.ThingsInGroup(ThingRequestGroup.Filth), s.radius, t => t is Filth && map.areaManager.Home[t.Position]);
                case RoutineDo.Repair: return Near(p, map.listerBuildingsRepairable.RepairableBuildings(f).Cast<Thing>().ToList(), s.radius, t => t.HitPoints < t.MaxHitPoints);
                case RoutineDo.PutOut: return Near2(p, L.ThingsOfDef(ThingDefOf.Fire).Where(t => !(((Fire)t).parent is Pawn) && map.areaManager.Home[t.Position]), s.radius);
                case RoutineDo.Harvest: return Near(p, s.AnyThing ? map.zoneManager.AllZones.OfType<Zone_Growing>().SelectMany(z => z.AllContainedThings).OfType<Plant>().Cast<Thing>() : L.ThingsInGroup(ThingRequestGroup.HarvestablePlant).Where(t => s.Wants(t.def) || s.Wants(t.def.plant.harvestedThingDef)), s.radius, t => t is Plant q && q.HarvestableNow && q.def.plant.harvestedThingDef != null);
                case RoutineDo.Tend: return Near(p, map.mapPawns.AllPawnsSpawned.Where(o => o != p && !o.HostileTo(p) && (o.Faction == f || o.HostFaction == f) && o.health.HasHediffsNeedingTend()).Cast<Thing>().ToList(), s.radius);
                default: { var one = s.person == RoutinePerson.WildAnimal ? s : new StudioRoutineStep { person = RoutinePerson.Enemy, radius = s.radius }; return Person(p, one, g); }
            }
        }
        public static IntVec3 Place(Pawn p, StudioRoutineStep s, IntVec3 start)
        {
            var map = p.Map; Predicate<IntVec3> ok;
            switch (s.place)
            {
                case RoutinePlace.Here: return p.Position; case RoutinePlace.Start: return start; case RoutinePlace.Bed: { var b = p.ownership?.OwnedBed ?? (p.RaceProps.Animal ? RestUtility.FindBedFor(p) : null); return b != null && b.Spawned && b.Map == map ? b.Position : IntVec3.Invalid; }
                case RoutinePlace.Outdoors: ok = c => !c.Roofed(map) && c.Standable(map); break; case RoutinePlace.Indoors: ok = c => c.Roofed(map) && c.Standable(map) && (c.GetRoom(map)?.ProperRoom ?? false); break; case RoutinePlace.Water: ok = c => c.GetTerrain(map).IsWater; break;
                case RoutinePlace.Dark: ok = c => c.Standable(map) && map.glowGrid.PsychGlowAt(c) == PsychGlow.Dark; break; case RoutinePlace.Home: ok = c => c.Standable(map) && map.areaManager.Home[c]; break;
                default: { for (int i = 0; i < 40; i++) { var c = CellFinder.RandomCell(map); float d = c.DistanceTo(p.Position); if (d > 18f && d < 70f && c.Standable(map) && !c.Fogged(map) && p.CanReach(c, PathEndMode.OnCell, Danger.Some)) return c; } return IntVec3.Invalid; }
            }
            // outdoors: not the first square after the door, somewhere around
            if (s.place == RoutinePlace.Outdoors || s.place == RoutinePlace.Home) for (int i = 0; i < 15; i++) if (CellFinder.TryFindRandomReachableNearbyCell(p.Position, map, Mathf.Min(20f, s.radius), TraverseParms.For(p), ok, null, out var r)) return r;
            if (ok(p.Position)) return p.Position; var to = IntVec3.Invalid; map.floodFiller.FloodFill(p.Position, c => c.WalkableBy(map, p), (c, dist) => { if (ok(c) && p.CanReach(c, PathEndMode.OnCell, Danger.Some)) { to = c; return true; } return false; }, 9000);
            if (!to.IsValid && s.place == RoutinePlace.Dark) return Place(p, new StudioRoutineStep { place = RoutinePlace.Indoors }, start) is IntVec3 i2 && i2.IsValid ? i2 : Place(p, new StudioRoutineStep { place = RoutinePlace.Far }, start); return to;
        }

        /// <summary>Somebody starts it, with whoever joins. False when there is nothing to do, or not enough of them.</summary>
        public static bool Begin(StudioRoutineDef d, Pawn p, bool byHand)
        {
            var G = GameComponent_StudioRoutines.It; if (G == null || Job == null || d == null || !p.Spawned || !Free(p, d.when, byHand) || !Worth(p, d)) return false; var g = new StudioRoutineGroup { id = ++G.last, def = d }; g.who.Add(p); int n = d.people.RandomInRange;
            if (n > 1) g.who.AddRange(p.Map.mapPawns.AllPawnsSpawned.Where(o => o != p && o.Faction == p.Faction && Fits(o, d) && o.Position.InHorDistOf(p.Position, 70f) && Free(o, d.when, false) && Worth(o, d) && StudioWhens.Check(d.conditions, o, d.any) && G.Rested(o, d)).OrderBy(o => o.Position.DistanceToSquared(p.Position)).Where(o => o.CanReach(p, PathEndMode.Touch, Danger.Some)).Take(n - 1).ToList());
            if (g.who.Count < d.people.min) return false; G.groups.Add(g); foreach (var o in g.who.ToList()) { G.Did(o, d); var j = JobMaker.MakeJob(Job, o.Position); j.count = g.id; j.playerForced = byHand && o == p; o.jobs.StartJob(j, JobCondition.InterruptForced, null, false, true); } Tell(d, p, Trigger.RoutineStarts, null); return true;
        }
        public static void Tell(StudioRoutineDef d, Pawn p, Trigger on, Thing other)
        {
            var rules = d.GetModExtension<ModExtension_Events>()?.rules; if (rules != null) Runner.Fire(rules, new RuleState(), on, new EventContext { self = p, holder = p, other = other, map = p.MapHeld, cell = p.PositionHeld }); if (on != Trigger.RoutineStep) StudioPeople.Tell(p, on, other);
        }
    }

    public class JobDriver_StudioRoutine : JobDriver
    {
        public int step, round, left, walked, count; public bool begun, done, told; public IntVec3 start = IntVec3.Invalid, dest = IntVec3.Invalid; Thing on; Effecter fx; float work; bool ended;
        public StudioRoutineGroup Group => GameComponent_StudioRoutines.It?.Get(job.count); public StudioRoutineDef Def => Group?.def; public int Turn => round * 1000 + step; int Slot => round * (Def?.steps.Count ?? 1) + step;
        StudioRoutineStep S => step < Def.steps.Count ? Def.steps[step] : null; Thing Held => pawn.carryTracker?.CarriedThing;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        public override void ExposeData()
        {
            base.ExposeData(); Scribe_Values.Look(ref step, "sStep"); Scribe_Values.Look(ref round, "sRound"); Scribe_Values.Look(ref left, "sLeft"); Scribe_Values.Look(ref walked, "sWalked"); Scribe_Values.Look(ref count, "sCount"); Scribe_Values.Look(ref begun, "sBegun"); Scribe_Values.Look(ref done, "sDone"); Scribe_Values.Look(ref work, "sWork");
            Scribe_Values.Look(ref start, "sStart", IntVec3.Invalid); Scribe_Values.Look(ref dest, "sDest", IntVec3.Invalid); Scribe_References.Look(ref on, "sOn");
        }
        public override string GetReport() { var d = Def; if (d == null) return base.GetReport(); return (d.report.NullOrEmpty() ? d.label : d.report).CapitalizeFirst() + "."; }
        protected override IEnumerable<Toil> MakeNewToils()
        {
            var t = ToilMaker.MakeToil("StudioRoutine"); t.defaultCompleteMode = ToilCompleteMode.Never; t.handlingFacing = true; t.activeSkill = () => S?.skill; t.initAction = () => { if (!start.IsValid) start = pawn.Position; }; t.tickIntervalAction = Step; t.AddFinishAction(() => { fx?.Cleanup(); if (!ended) Group?.who.Remove(pawn); }); yield return t;
        }
        void End(bool good) { ended = good; if (good) { var d = Def; if (d.memory != null) pawn.needs?.mood?.thoughts?.memories?.TryGainMemory(d.memory); StudioRoutines.Tell(d, pawn, Trigger.RoutineDone, on != null && !on.Destroyed ? on : null); } if (pawn.CurJob == job) EndJobWith(good ? JobCondition.Succeeded : JobCondition.Incompletable); }
        void Fail() { if (S.optional) done = true; else End(false); }
        void Next()
        {
            var d = Def; StudioRoutines.Tell(d, pawn, Trigger.RoutineStep, on != null && !on.Destroyed ? on : null); if (pawn.CurJob != job || !pawn.Spawned) return; fx?.Cleanup(); fx = null; if (++step >= d.steps.Count && ++round < d.times) step = 0; begun = done = false; walked = count = 0; work = 0f; dest = IntVec3.Invalid; if (step >= d.steps.Count) End(true);
        }
        /// <summary>One moment of walking. True when they are there.</summary>
        bool To(LocalTargetInfo t, PathEndMode m, int dt)
        {
            if (pawn.CanReachImmediate(t, m)) { if (pawn.pather.Moving) pawn.pather.StopDead(); return true; } walked += dt; if (walked > (t.HasThing && t.Thing is Pawn && S.kind != RoutineDo.Attack ? 2500 : 7500)) { Fail(); return false; }
            bool runs = t.HasThing && t.Thing is Pawn; if (!pawn.pather.Moving || runs && pawn.IsHashIntervalTick(90, dt)) { if (!pawn.CanReach(t, m, Danger.Deadly)) { Fail(); return false; } pawn.pather.StartPath(t, m); } return false;
        }
        /// <summary>Their own square around the place of the group.</summary>
        IntVec3 Around(IntVec3 c, bool solid)
        {
            var g = Group; int i = g.who.IndexOf(pawn); if (g.who.Count < 2 || i < 0) return c; int n = g.who.Count; float r = Mathf.Max(solid ? 2.2f : 1.6f, n * 0.42f); var v = new Vector3(Mathf.Cos(i * 6.2832f / n), 0f, Mathf.Sin(i * 6.2832f / n)) * r; var map = pawn.Map; var at = (c.ToVector3Shifted() + v).ToIntVec3();
            foreach (var q in GenRadial.RadialCellsAround(at, 3f, true)) if (q.InBounds(map) && q.Standable(map) && q != c && !g.who.Any(o => o != pawn && g.Of(o)?.dest == q) && pawn.CanReach(q, PathEndMode.OnCell, Danger.Some)) return q; return c;
        }
        IntVec3 Shared(StudioRoutineStep s) { var g = Group; var c = g.Cell(Slot); if (c.IsValid) return c; c = StudioRoutines.Place(pawn, s, start); if (c.IsValid && s.place != RoutinePlace.Start && s.place != RoutinePlace.Here && s.place != RoutinePlace.Bed) g.SetCell(Slot, c); return c; }

        void Step(int dt)
        {
            var g = Group; var d = Def; if (d == null || S == null) { EndJobWith(JobCondition.Incompletable); return; } var s = S; if (d.joyPerHour > 0f && pawn.needs?.joy != null) pawn.needs.joy.GainJoy(d.joyPerHour * dt / 2500f, JoyKindDefOf.Social);
            if (done) { if (!s.together || g.Ready(Turn)) Next(); return; } if (!begun) { begun = true; left = s.ticks; on = null; }
            switch (s.kind)
            {
                case RoutineDo.Go: Go(s, dt); return;
                case RoutineDo.Take: Take(s, dt); return;
                case RoutineDo.PutDown: PutDown(s, dt); return;
                case RoutineDo.Give: { if (Held == null) { Fail(); return; } if (!(on is Pawn o) || !o.Spawned) { on = StudioRoutines.Person(pawn, s, g); if (on == null) Fail(); return; } if (!To(o, PathEndMode.Touch, dt)) return; pawn.rotationTracker.FaceTarget(o); int n = Mathf.Min(Held.stackCount, Mathf.Max(1, s.count)); if (o.inventory == null || !o.RaceProps.Humanlike || pawn.carryTracker.innerContainer.TryTransferToContainer(Held, o.inventory.innerContainer, n) < 1) pawn.carryTracker.TryDropCarriedThing(o.Position, ThingPlaceMode.Near, out _); done = true; return; }
                case RoutineDo.Eat: { var f = Held; if (f == null || !f.IngestibleNow) { Fail(); return; } on = f; if ((left -= dt) > 0) return; float got = f.Ingested(pawn, pawn.needs?.food != null ? Mathf.Max(0.05f, pawn.needs.food.NutritionWanted) : 0.05f); if (pawn.needs?.food != null) pawn.needs.food.CurLevel += got; done = true; return; }
                case RoutineDo.Work: Job(s, dt); return;
                case RoutineDo.Say: if (left == s.ticks && !s.text.NullOrEmpty()) { MoteMaker.ThrowText(pawn.DrawPos + new Vector3(0f, 0f, 0.7f), pawn.Map, s.text, Mathf.Clamp(s.text.Length * 0.12f, 2.5f, 7f)); left--; } Wait(s, dt); return;
                case RoutineDo.Talk: { if (!(on is Pawn o) || !o.Spawned || s.person == RoutinePerson.Group && !g.who.Contains(o)) { on = StudioRoutines.Person(pawn, s, g); if (on == null) { if (s.person == RoutinePerson.Group) done = true; else Fail(); } return; } if (!To(o, PathEndMode.Touch, dt) && !o.Position.InHorDistOf(pawn.Position, 2.9f)) return; pawn.pather.StopDead(); pawn.rotationTracker.FaceTarget(o); if (pawn.IsHashIntervalTick(200, dt) && pawn.interactions != null && pawn.RaceProps.Humanlike && o.RaceProps.Humanlike) pawn.interactions.TryInteractWith(o, InteractionDefOf.Chitchat); if ((left -= dt) <= 0) done = true; return; }
                case RoutineDo.Dance: if (pawn.IsHashIntervalTick(18, dt)) pawn.Rotation = new Rot4(pawn.Rotation.AsInt + 1); Wait(s, dt); return;
                case RoutineDo.Sit: { if (!dest.IsValid) dest = Chair(); if (!To(dest, PathEndMode.OnCell, dt)) return; pawn.GainComfortFromCellIfPossible(dt); Face(); Wait(s, dt); return; }
                case RoutineDo.Wait: Face(); Wait(s, dt); return;
                case RoutineDo.Leave: { if (!dest.IsValid && !RCellFinder.TryFindBestExitSpot(pawn, out dest)) { dest = IntVec3.Invalid; Fail(); return; } if (!To(dest, PathEndMode.OnCell, dt)) return; var map = pawn.Map; StudioRoutines.Tell(d, pawn, Trigger.RoutineDone, Held); if (Held != null && !(Held is Pawn) && pawn.inventory != null) pawn.carryTracker.innerContainer.TryTransferToContainer(Held, pawn.inventory.innerContainer, Held.stackCount); if (pawn.Spawned) pawn.ExitMap(false, CellRect.WholeMap(map).GetClosestEdge(pawn.Position)); return; }
                default: Tasks(s, dt); return;
            }
        }
        void Wait(StudioRoutineStep s, int dt) { if ((left -= dt) <= 0) done = true; }
        void Face() { var g = Group; if (g == null) return; for (int i = Slot; i >= 0; i--) { var c = g.Cell(i); if (c.IsValid) { if (c != pawn.Position) pawn.rotationTracker.FaceCell(c); return; } } }
        IntVec3 Chair() { var c = GenClosest.ClosestThingReachable(pawn.Position, pawn.Map, ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial), PathEndMode.OnCell, TraverseParms.For(pawn), 9f, x => x.def.building != null && x.def.building.isSittable && pawn.CanReserveSittableOrSpot(x.Position)); if (c == null || !pawn.RaceProps.Humanlike) return pawn.Position; pawn.ReserveSittableOrSpot(c.Position, job, false); return c.Position; }
        void Go(StudioRoutineStep s, int dt)
        {
            if (s.place == RoutinePlace.Person) { if (!(on is Pawn o) || !o.Spawned) { on = StudioRoutines.Person(pawn, s, Group); if (on == null) Fail(); return; } if (To(o, PathEndMode.Touch, dt)) { pawn.rotationTracker.FaceTarget(o); done = true; } return; }
            if (s.place == RoutinePlace.Thing)
            {
                if (on == null || !on.Spawned) { var c0 = Group.Cell(Slot); on = c0.IsValid ? c0.GetThingList(pawn.Map).FirstOrDefault(t => s.things.Contains(t.def)) : null; on = on ?? StudioRoutines.Building(pawn, s); if (on == null) { Fail(); return; } if (!c0.IsValid) Group.SetCell(Slot, on.Position); if (Group.who.Count > 1) dest = Around(on.Position, true); }
                if (dest.IsValid && dest != on.Position ? To(dest, PathEndMode.OnCell, dt) : To(on, on.def.hasInteractionCell && pawn.CanReach(on, PathEndMode.InteractionCell, Danger.Some) ? PathEndMode.InteractionCell : PathEndMode.Touch, dt)) { pawn.rotationTracker.FaceTarget(on); done = true; } return;
            }
            if (!dest.IsValid) { var c = Shared(s); if (!c.IsValid) { Fail(); return; } dest = s.place == RoutinePlace.Start || s.place == RoutinePlace.Here || s.place == RoutinePlace.Bed ? c : Around(c, false); } if (To(dest, PathEndMode.OnCell, dt)) { Face(); done = true; }
        }
        void Take(StudioRoutineStep s, int dt)
        {
            if (Held != null && count == 0) pawn.carryTracker.TryDropCarriedThing(pawn.Position, ThingPlaceMode.Near, out _); if (on == null || !on.Spawned) { on = StudioRoutines.Item(pawn, Def, step, Held?.def); if (on == null) { if (Held != null) done = true; else Fail(); return; } if (!pawn.Reserve(on, job, 1, -1, null, false)) { on = null; Fail(); return; } }
            if (!To(on, PathEndMode.ClosestTouch, dt)) return; int n = Mathf.Min(s.count - count, on.stackCount, pawn.carryTracker.AvailableStackSpace(on.def)); if (n > 0) { n = pawn.carryTracker.TryStartCarry(on, n); count += n; } if (n < 1 || count >= s.count) { if (Held == null) Fail(); else { on = Held; done = true; } } else on = null;
        }
        void PutDown(StudioRoutineStep s, int dt)
        {
            var h = Held; if (h == null) { Fail(); return; } if (!dest.IsValid)
            {
                if (s.place == RoutinePlace.Storage) { if (!StoreUtility.TryFindBestBetterStoreCellFor(h, pawn, pawn.Map, StoragePriority.Unstored, Faction.OfPlayer, out dest)) { dest = IntVec3.Invalid; Fail(); return; } }
                else if (s.place == RoutinePlace.Thing) { var b = StudioRoutines.Building(pawn, s); dest = b?.Position ?? IntVec3.Invalid; } else if (s.place == RoutinePlace.Person) dest = StudioRoutines.Person(pawn, s, Group)?.Position ?? IntVec3.Invalid; else dest = Shared(s); if (!dest.IsValid) { Fail(); return; }
            }
            if (!To(dest, PathEndMode.Touch, dt)) return; bool store = s.place == RoutinePlace.Storage; if (!(store && pawn.carryTracker.TryDropCarriedThing(dest, ThingPlaceMode.Direct, out var t)) && !pawn.carryTracker.TryDropCarriedThing(dest.Standable(pawn.Map) ? dest : pawn.Position, ThingPlaceMode.Near, out t)) { Fail(); return; } on = t; done = true;
        }
        /// <summary>Work a while: what they carry is spent, and something new is in their hands.</summary>
        void Job(StudioRoutineStep s, int dt)
        {
            if (s.uses && Held == null) { Fail(); return; } if (s.effect != null) { fx = fx ?? s.effect.Spawn(); fx.EffectTick(pawn, new TargetInfo(Look(), pawn.Map)); } if (s.skill != null) pawn.skills?.Learn(s.skill, 0.08f * dt); Face(); if ((left -= dt) > 0) return;
            var of = Held?.def; if (s.uses) { var h = Held; if (s.count <= 0 || h.stackCount <= s.count) pawn.carryTracker.DestroyCarriedThing(); else h.SplitOff(s.count).Destroy(); } if (s.makes != null) { var t = ThingMaker.MakeThing(s.makes, !s.makes.MadeFromStuff ? null : of != null && of.IsStuff && of.stuffProps.CanMake(s.makes) ? of : GenStuff.DefaultStuffFor(s.makes)); t.stackCount = Mathf.Clamp(s.makesCount, 1, s.makes.stackLimit); t.TryGetComp<CompQuality>()?.SetQuality(pawn.skills != null && s.skill != null ? QualityUtility.GenerateQualityCreatedByPawn(pawn, s.skill) : QualityCategory.Normal, ArtGenerationContext.Colony); on = t; if (Held != null || !s.makes.EverHaulable || !pawn.carryTracker.TryStartCarry(t)) GenPlace.TryPlaceThing(t, pawn.Position, pawn.Map, ThingPlaceMode.Near); } done = true;
        }
        IntVec3 Look() { for (int i = Slot; i >= 0; i--) { var c = Group.Cell(i); if (c.IsValid) return c; } return pawn.Position + pawn.Rotation.FacingCell; }
        /// <summary>One after another: clean, repair, put out, harvest, tend, fight.</summary>
        void Tasks(StudioRoutineStep s, int dt)
        {
            if (on == null || !on.Spawned || s.kind == RoutineDo.Attack && ((Pawn)on).Downed || s.kind == RoutineDo.Repair && on.HitPoints >= on.MaxHitPoints)
            {
                if (on != null) count++; on = null; if (count >= Mathf.Max(1, s.count)) { done = true; return; } on = StudioRoutines.Work(pawn, s, Group); work = 0f; walked = 0; if (on == null) { if (count > 0) done = true; else Fail(); return; }
                if (s.kind != RoutineDo.Attack && s.kind != RoutineDo.PutOut && !pawn.Reserve(on, job, 1, -1, null, false)) { on = null; if (count > 0) done = true; else Fail(); return; }
            }
            if (s.kind == RoutineDo.Attack)
            {
                if ((left -= dt) < -9000) { done = true; return; } var v = pawn.TryGetAttackVerb(on); if (pawn.stances.FullBodyBusy) return; if (v != null && !v.IsMeleeAttack && v.CanHitTarget(on)) { pawn.pather.StopDead(); pawn.TryStartAttack(on); return; }
                if (To(on, PathEndMode.Touch, dt)) pawn.meleeVerbs.TryMeleeAttack(on); return;
            }
            if (!To(on, PathEndMode.Touch, dt)) return; pawn.rotationTracker.FaceTarget(on); var e = s.effect ?? (s.kind == RoutineDo.Clean ? EffecterDefOf.Clean : s.kind == RoutineDo.Repair ? on.def.repairEffect : null); if (e != null) { fx = fx ?? e.Spawn(); fx.EffectTick(pawn, on); }
            work += dt; switch (s.kind)
            {
                case RoutineDo.Clean: { var f = (Filth)on; if (work < f.def.filth.cleaningWorkToReduceThickness / Mathf.Max(0.3f, pawn.GetStatValue(StatDefOf.CleaningSpeed))) return; work = 0f; f.ThinFilth(); return; }
                case RoutineDo.Repair: if (work < 14f) return; { int n = Mathf.FloorToInt(work / 14f); work -= n * 14f; on.HitPoints = Mathf.Min(on.MaxHitPoints, on.HitPoints + n); pawn.skills?.Learn(SkillDefOf.Construction, 0.05f * n * 14f); if (on is Building b) pawn.Map.listerBuildingsRepairable.Notify_BuildingRepaired(b); } return;
                case RoutineDo.PutOut: if (work < 40f) return; work = 0f; on.TakeDamage(new DamageInfo(DamageDefOf.Extinguish, 40f, 0f, -1f, pawn)); return;
                case RoutineDo.Harvest: { if (work < 180f) return; var p = (Plant)on; int n = p.YieldNow(); if (n > 0) { var t = ThingMaker.MakeThing(p.def.plant.harvestedThingDef); t.stackCount = n; GenPlace.TryPlaceThing(t, pawn.Position, pawn.Map, ThingPlaceMode.Near); } pawn.skills?.Learn(SkillDefOf.Plants, 15f); p.PlantCollected(pawn, PlantDestructionMode.Cut); count++; on = null; if (count >= Mathf.Max(1, s.count)) done = true; return; }
                case RoutineDo.Tend: { if (work < 300f) return; TendUtility.DoTend(pawn, (Pawn)on, null); if (((Pawn)on).health.HasHediffsNeedingTend()) { work = 0f; return; } count++; var o = on; on = null; if (count >= Mathf.Max(1, s.count)) { on = o; done = true; } return; }
            }
        }
    }

    public class FloatMenuOptionProvider_StudioRoutine : FloatMenuOptionProvider
    {
        protected override bool Drafted => false; protected override bool Undrafted => true; protected override bool Multiselect => false; protected override bool CanSelfTarget => true;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            if (clicked.Faction != Faction.OfPlayer && !clicked.IsPrisonerOfColony) yield break; foreach (var d in DefDatabase<StudioRoutineDef>.AllDefsListForReading.Where(x => x.button && StudioRoutines.Fits(clicked, x)))
            {
                string t = clicked.LabelShortCap + ": " + d.label; var d2 = d; if (!StudioRoutines.Free(clicked, d.when, true)) yield return new FloatMenuOption(t + StudioSay.T(" (cannot now)", " (ahora no puede)"), null); else if (!StudioRoutines.Worth(clicked, d)) yield return new FloatMenuOption(t + StudioSay.T(" (there is nothing for it now)", " (ahora no hay nada que hacer)"), null);
                else yield return new FloatMenuOption(t, () => { if (!StudioRoutines.Begin(d2, clicked, true)) Messages.Message(StudioSay.T("Not enough of them are free: it needs ", "No hay bastantes libres: hacen falta ") + d2.people.min, clicked, MessageTypeDefOf.RejectInput, false); });
            }
        }
    }

    /// <summary>Action: somebody starts a routine now.</summary>
    public class Action_Routine : EventAction
    {
        public StudioRoutineDef routine;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && routine != null && p.Spawned && !p.Dead) StudioRoutines.Begin(routine, p, true); }
    }

    /// <summary>Who is doing what together, and when each one did it last.</summary>
    public class GameComponent_StudioRoutines : GameComponent
    {
        public static GameComponent_StudioRoutines It => Current.Game?.GetComponent<GameComponent_StudioRoutines>(); public int last; public List<StudioRoutineGroup> groups = new List<StudioRoutineGroup>(); Dictionary<string, int> when = new Dictionary<string, int>(); List<StudioRoutineDef> defs;
        public GameComponent_StudioRoutines(Game game) { }
        public StudioRoutineGroup Get(int id) { for (int i = groups.Count - 1; i >= 0; i--) if (groups[i].id == id) return groups[i]; return null; }
        public bool Rested(Pawn p, StudioRoutineDef d) => !when.TryGetValue(p.ThingID + "|" + d.defName, out int t) || Find.TickManager.TicksGame - t >= d.restHours * 2500f; public void Did(Pawn p, StudioRoutineDef d) => when[p.ThingID + "|" + d.defName] = Find.TickManager.TicksGame;
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame; if (now % 60 != 0) return; if (defs == null) defs = DefDatabase<StudioRoutineDef>.AllDefsListForReading.Where(d => d.auto).ToList(); if (now % 600 == 0) groups.RemoveAll(g => g.def == null || !g.who.Any(p => g.Of(p) != null));
            if (now % 60000 == 0) foreach (var k in when.Where(x => now - x.Value > 900000).Select(x => x.Key).ToList()) when.Remove(k); if (defs.Count == 0) return;
            foreach (var map in Find.Maps) foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
            {
                if (p.HashOffsetTicks() % 240 >= 60 || !p.Spawned) continue; foreach (var d in defs.InRandomOrder()) if (StudioRoutines.Fits(p, d) && Rested(p, d) && (d.everyHours <= 0f || Rand.MTBEventOccurs(d.everyHours, 2500f, 240f)) && StudioRoutines.Free(p, d.when, false) && StudioWhens.Check(d.conditions, p, d.any) && StudioRoutines.Begin(d, p, false)) break;
            }
        }
        public override void ExposeData() { base.ExposeData(); Scribe_Values.Look(ref last, "studioRoutineLast"); Scribe_Collections.Look(ref groups, "studioRoutineGroups", LookMode.Deep); Scribe_Collections.Look(ref when, "studioRoutineWhen", LookMode.Value, LookMode.Value); if (Scribe.mode == LoadSaveMode.PostLoadInit) { groups = groups ?? new List<StudioRoutineGroup>(); groups.RemoveAll(g => g == null || g.def == null); when = when ?? new Dictionary<string, int>(); } }
    }
}
