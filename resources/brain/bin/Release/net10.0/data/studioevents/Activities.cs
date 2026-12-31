// Studio Events, part 19: ACTIVITIES TOGETHER - two pawns (lovers, friends, family, any colonists, or a pawn and their
// animal) do something together: go for a walk, swim, look at the stars, have a picnic, walk the dog…
//  - StudioActivityDef: who, when (free time, the conditions of When.cs, how often), the steps in order (walk together to a
//    kind of place, wander, swim, sit together, talk, look at the sky, wait), and what it gives (joy while it lasts, a
//    memory for both that raises their opinion of each other, a hediff, a chance of romance or of a fight).
//  - One pawn invites, the other can say no (by opinion); the player can order it: right-click someone -> "<activity> with…".
//  - Both run JobDriver_StudioActivity (its own JobDef per activity): the one who invited leads the steps, the other follows.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public enum ActivityWho { Lovers, Friends, Family, AnyColonist, OwnAnimal }
    public enum ActivityStepKind { WalkTogether, Wander, Swim, SitTogether, Talk, LookAtSky, Wait, Mount, Race, GetOff }   // round V: Mount / Race / GetOff (horse races)
    public enum ActivityPlace { Here, Outdoors, Water, Building, Anywhere }

    public class StudioActivityStep
    {
        public ActivityStepKind kind = ActivityStepKind.WalkTogether;
        public int ticks = 900;                 // how long (walking: until they arrive)
        public ActivityPlace place = ActivityPlace.Outdoors;   // WalkTogether: where to
        public ThingDef building;               // place Building: near one of these
    }

    public class StudioActivityDef : Def
    {
        public ActivityWho who = ActivityWho.Friends;
        public float minOpinion = 15f;          // friends: at least this opinion of each other
        public List<StudioWhen> conditions = new List<StudioWhen>();
        public bool any = false;
        public bool onlyFreeTime = true;        // only in recreation (or "anything") hours and while idle or relaxing
        public float mtbDays = 4f;              // on average every this many days per pawn
        public bool canRefuse = true;
        public float acceptChance = 0.7f;       // the base chance the other says yes
        public float acceptPerOpinion = 0.01f;  // plus this per opinion point above minOpinion
        public List<StudioActivityStep> steps = new List<StudioActivityStep>();
        public float joyPerHour = 0.25f;
        public ThoughtDef memory;               // Thought_MemorySocial: mood + opinion of the other
        public HediffDef hediff;
        public float romanceChance = 0f;        // at the end: a romance attempt
        public float fightChance = 0f;          // at the end: a social fight
        public ThoughtDef winnerMemory;         // a race: the winner remembers it (empty: nothing extra)
        public ThoughtDef loserMemory;
        public JobDef job;                      // its JobDef (driver JobDriver_StudioActivity)
        [MustTranslate] public string reportString = "spending time with {0}.";
        [MustTranslate] public string orderLabel = "{0} with {1}";   // right-click: "Go for a walk with Anna"

        public static StudioActivityDef Of(JobDef j) => DefDatabase<StudioActivityDef>.AllDefsListForReading.FirstOrDefault(a => a.job == j);
        public bool Allows(Pawn a, Pawn b)
        {
            if (a == b || b.Dead || b.Downed || !b.Spawned || b.Map != a.Map) return false;
            switch (who)
            {
                case ActivityWho.Lovers: return LovePartnerRelationUtility.LovePartnerRelationExists(a, b);
                case ActivityWho.Family: return b.RaceProps.Humanlike && a.relations != null && a.relations.FamilyByBlood.Contains(b);
                case ActivityWho.AnyColonist: return b.RaceProps.Humanlike && b.Faction == a.Faction;
                case ActivityWho.OwnAnimal: return b.RaceProps.Animal && b.Faction == a.Faction && (a.relations == null || a.relations.DirectRelationExists(PawnRelationDefOf.Bond, b) || b.playerSettings?.Master == a || b.playerSettings?.Master == null);
                default: return b.RaceProps.Humanlike && a.relations != null && b.relations != null && a.relations.OpinionOf(b) >= minOpinion && b.relations.OpinionOf(a) >= minOpinion;
            }
        }
        public float Accept(Pawn asker, Pawn other)
        {
            if (!canRefuse || who == ActivityWho.OwnAnimal || other.relations == null) return 1f;
            return Mathf.Clamp01(acceptChance + (other.relations.OpinionOf(asker) - minOpinion) * acceptPerOpinion);
        }
    }

    public static class StudioActivities
    {
        public static bool Free(Pawn p, bool onlyFreeTime)
        {
            if (!p.Spawned || p.Dead || p.Downed || p.Drafted || !p.Awake() || p.InMentalState || p.jobs == null) return false;
            if (p.CurJob != null && StudioActivityDef.Of(p.CurJob.def) != null) return false;
            if (!p.RaceProps.Humanlike) return p.CurJob == null || p.CurJob.def.casualInterruptible;
            if (!onlyFreeTime) return p.CurJob == null || p.CurJob.def.casualInterruptible;
            var ta = p.timetable?.CurrentAssignment;
            if (ta != null && ta != TimeAssignmentDefOf.Joy && ta != TimeAssignmentDefOf.Anything) return false;
            var cj = p.CurJob?.def;
            return cj == null || cj.joyKind != null || cj == JobDefOf.Wait_Wander || cj == JobDefOf.GotoWander || cj == JobDefOf.Wait;
        }
        /// <summary>Both start: the asker leads (count 1), the other follows (count 2).</summary>
        public static bool Start(StudioActivityDef a, Pawn leader, Pawn other, bool ordered)
        {
            if (a.job == null) return false;
            var jl = JobMaker.MakeJob(a.job, other); jl.count = 1; jl.playerForced = ordered;
            var jf = JobMaker.MakeJob(a.job, leader); jf.count = 2; jf.playerForced = ordered;
            // the leader first: the other's job looks for the leader's as soon as it starts
            leader.jobs.StartJob(jl, JobCondition.InterruptForced);
            other.jobs.StartJob(jf, JobCondition.InterruptForced);
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] activity " + a.defName + ": " + leader.LabelShort + " and " + other.LabelShort + (ordered ? " (ordered)" : ""));
            return true;
        }
    }

    /// <summary>One side of an activity. The leader (job.count 1) walks the steps; the other (2) stays close to the leader.</summary>
    public class JobDriver_StudioActivity : JobDriver
    {
        public int step, left, walked; bool begun; public IntVec3 dest = IntVec3.Invalid; bool finished;
        public Pawn winner;
        StudioActivityDef A => StudioActivityDef.Of(job.def);
        bool Leader => job.count != 2;
        Pawn Other => TargetA.Thing as Pawn;
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Values.Look(ref step, "studioStep"); Scribe_Values.Look(ref left, "studioLeft"); Scribe_Values.Look(ref walked, "studioWalked"); Scribe_Values.Look(ref begun, "studioBegun");
            Scribe_Values.Look(ref dest, "studioDest", IntVec3.Invalid); Scribe_Values.Look(ref finished, "studioFinished");
            Scribe_References.Look(ref winner, "studioWinner");
        }
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        public override string GetReport() => (A?.reportString ?? "spending time with {0}.").Replace("{0}", Other?.LabelShort ?? "someone").CapitalizeFirst();
        // the other side's driver (for the follower: the leader's; for the leader: the follower's)
        JobDriver_StudioActivity LeaderDriver => Other?.jobs?.curDriver as JobDriver_StudioActivity;
        public StudioActivityStep Step => A != null && step < A.steps.Count ? A.steps[step] : null;

        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOn(() => A == null || Other == null || Other.Dead || Other.Downed || !Other.Spawned || Other.Map != pawn.Map);
            // each stops when the other is no longer doing it with them (after a moment, while both start)
            this.FailOn(() => Find.TickManager.TicksGame - startTick > 30 && (LeaderDriver == null || LeaderDriver.Other != pawn));
            var t = ToilMaker.MakeToil("StudioActivity");
            t.defaultCompleteMode = ToilCompleteMode.Never;
            t.handlingFacing = true;
            t.tickIntervalAction = (int delta) =>
            {
                var a = A; if (a == null) return;
                if (pawn.needs?.joy != null && a.joyPerHour > 0f) pawn.needs.joy.GainJoy(a.joyPerHour * delta / 2500f, JoyKindDefOf.Social);
                if (Leader) LeadTick(a, delta); else FollowTick(delta);
            };
            t.AddFinishAction(() => { if (Leader && finished) End(); });
            yield return t;
        }

        // ---- the leader walks through the steps ----
        void LeadTick(StudioActivityDef a, int delta)
        {
            var s = Step;
            if (s == null) { finished = true; EndJobWith(JobCondition.Succeeded); return; }
            if (!begun) { begun = true; left = s.ticks; walked = 0; dest = IntVec3.Invalid; }
            switch (s.kind)
            {
                case ActivityStepKind.WalkTogether:
                    if (!dest.IsValid) { dest = FindPlace(s); if (!dest.IsValid) { Next(); return; } pawn.pather.StartPath(dest, PathEndMode.OnCell); }
                    // wait for the other when they fall behind
                    if (Other.Position.DistanceTo(pawn.Position) > 6f && pawn.pather.Moving) { pawn.pather.StopDead(); }
                    else if (!pawn.pather.Moving && pawn.Position != dest && Other.Position.DistanceTo(pawn.Position) <= 3f) pawn.pather.StartPath(dest, PathEndMode.OnCell);
                    // there (or the way takes too long: on with the next step)
                    if (pawn.Position == dest || (walked += delta) > 6000) Next();
                    return;
                case ActivityStepKind.Wander:
                    if (!pawn.pather.Moving && pawn.IsHashIntervalTick(90, delta) && CellFinder.TryFindRandomReachableNearbyCell(pawn.Position, pawn.Map, 6f, TraverseParms.For(pawn), c => c.Standable(pawn.Map), null, out var w)) pawn.pather.StartPath(w, PathEndMode.OnCell);
                    break;
                case ActivityStepKind.Swim:
                    if (!dest.IsValid) { dest = FindPlace(new StudioActivityStep { place = ActivityPlace.Water }); if (dest.IsValid) pawn.pather.StartPath(dest, PathEndMode.OnCell); }
                    break;
                case ActivityStepKind.SitTogether:
                    if (!dest.IsValid)
                    {
                        var chair = GenClosest.ClosestThingReachable(pawn.Position, pawn.Map, ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial), PathEndMode.OnCell, TraverseParms.For(pawn), 12f, x => x.def.building != null && x.def.building.isSittable && !x.IsForbidden(pawn));
                        dest = chair?.Position ?? pawn.Position;
                        pawn.pather.StartPath(dest, PathEndMode.OnCell);
                    }
                    if (pawn.Position == dest) pawn.GainComfortFromCellIfPossible(delta);
                    pawn.rotationTracker.FaceTarget(Other);
                    break;
                case ActivityStepKind.Talk:
                    pawn.rotationTracker.FaceTarget(Other);
                    if (pawn.IsHashIntervalTick(400, delta) && pawn.interactions != null && Other.RaceProps.Humanlike && Other.Position.InHorDistOf(pawn.Position, 4f)) pawn.interactions.TryInteractWith(Other, InteractionDefOf.Chitchat);
                    break;
                case ActivityStepKind.Mount:
                    // both get on a mount (the other one too: it waits for both, a little while at most)
                    if (GetMount(pawn, delta) && (StudioMounts.MountOf(Other) != null || (walked += delta) > 2500)) Next();
                    return;
                case ActivityStepKind.Race:
                    if (!dest.IsValid)
                    {
                        dest = FindFar(); if (!dest.IsValid) { Next(); return; }
                        pawn.pather.StartPath(dest, PathEndMode.OnCell); winner = null;
                    }
                    if (!pawn.pather.Moving && pawn.Position != dest) pawn.pather.StartPath(dest, PathEndMode.OnCell);
                    if (winner == null && pawn.Position.DistanceTo(dest) <= 1.5f) winner = pawn;
                    if (winner == null && Other.Position.DistanceTo(dest) <= 1.5f) winner = Other;
                    if (winner != null || (walked += delta) > 5000)
                    {
                        if (winner != null && Prefs.DevMode) Log.Message("[Studio Events] " + winner.LabelShort + " won the race");
                        if (winner != null && pawn.Faction == Faction.OfPlayer) Messages.Message(winner.LabelShort + " won the race against " + (winner == pawn ? Other : pawn).LabelShort + ".", winner, MessageTypeDefOf.NeutralEvent, false);
                        if (winner != null) StudioActivityTest.races++;
                        Next();
                    }
                    return;
                case ActivityStepKind.GetOff:
                    if (StudioMounts.MountOf(pawn) != null) StudioMounts.Dismount(pawn, "the activity ended");
                    Next();
                    return;
                case ActivityStepKind.LookAtSky:
                    if (pawn.Position.Roofed(pawn.Map) && !dest.IsValid) { dest = FindPlace(new StudioActivityStep { place = ActivityPlace.Outdoors }); if (dest.IsValid) pawn.pather.StartPath(dest, PathEndMode.OnCell); }
                    break;
            }
            // the timed steps count once they are there (or after a long walk)
            if (pawn.pather.Moving && s.kind != ActivityStepKind.Wander) return;
            if ((left -= delta) <= 0) Next();
        }
        void Next() { step++; begun = false; dest = IntVec3.Invalid; walked = 0; }
        /// <summary>Walks to the nearest free mount and gets on; true once riding (or when there is none).</summary>
        bool GetMount(Pawn p, int delta)
        {
            if (StudioMounts.MountOf(p) != null) return true;
            var m = p.Map.mapPawns.SpawnedPawnsInFaction(p.Faction).Where(a => StudioMounts.Comp(a) != null && StudioMounts.RiderOf(a) == null && !a.Downed && StudioMounts.CanRide(p, a, out _) && !(Other != null && StudioMounts.MountOf(Other) == a)).OrderBy(a => a.Position.DistanceToSquared(p.Position)).FirstOrDefault();
            if (m == null) return true;
            if (p.Position.DistanceTo(m.Position) <= 1.9f) { p.pather.StopDead(); StudioMounts.Mount(p, m); return true; }
            if (!p.pather.Moving || p.IsHashIntervalTick(120, delta)) p.pather.StartPath(m, PathEndMode.Touch);
            return false;
        }
        IntVec3 FindFar()
        {
            var map = pawn.Map;
            for (int i = 0; i < 30; i++) { var c = CellFinder.RandomCell(map); if (c.Standable(map) && !c.Roofed(map) && c.DistanceTo(pawn.Position) > 25f && c.DistanceTo(pawn.Position) < 60f && pawn.CanReach(c, PathEndMode.OnCell, Danger.Some)) return c; }
            return FindPlace(new StudioActivityStep { place = ActivityPlace.Outdoors });
        }

        // ---- the other stays close to the leader and faces them when still ----
        void FollowTick(int delta)
        {
            var l = Other;
            float d = l.Position.DistanceTo(pawn.Position);
            var ls = LeaderDriver?.Step;
            // a horse race: the other gets their own mount and races to the same place
            if (ls?.kind == ActivityStepKind.Mount) { GetMount(pawn, delta); return; }
            if (ls?.kind == ActivityStepKind.Race) { var to = LeaderDriver.dest; if (to.IsValid && pawn.Position != to && (!pawn.pather.Moving || pawn.pather.Destination.Cell != to)) pawn.pather.StartPath(to, PathEndMode.OnCell); return; }
            if (ls?.kind == ActivityStepKind.GetOff) { if (StudioMounts.MountOf(pawn) != null) StudioMounts.Dismount(pawn, "the activity ended"); return; }
            if (d > 2.5f && (!pawn.pather.Moving || pawn.IsHashIntervalTick(60, delta)))
            {
                // swimming / sitting: a cell next to the leader of the same kind
                IntVec3 near = IntVec3.Invalid;
                foreach (var c in GenAdjFast.AdjacentCells8Way(l.Position).InRandomOrder())
                    if (c.InBounds(pawn.Map) && c.Walkable(pawn.Map) && (ls?.kind != ActivityStepKind.Swim || c.GetTerrain(pawn.Map).IsWater)) { near = c; break; }
                if (near.IsValid) pawn.pather.StartPath(near, PathEndMode.OnCell); else pawn.pather.StartPath(l, PathEndMode.Touch);
            }
            else if (!pawn.pather.Moving)
            {
                pawn.rotationTracker.FaceTarget(l);
                if (ls?.kind == ActivityStepKind.SitTogether) pawn.GainComfortFromCellIfPossible(delta);
            }
        }

        IntVec3 FindPlace(StudioActivityStep s)
        {
            var map = pawn.Map;
            Predicate<IntVec3> ok;
            switch (s.place)
            {
                case ActivityPlace.Here: return pawn.Position;
                case ActivityPlace.Water: ok = c => c.GetTerrain(map) is TerrainDef t && t.IsWater && c.Walkable(map); break;
                case ActivityPlace.Building:
                {
                    var b = s.building == null ? null : GenClosest.ClosestThingReachable(pawn.Position, map, ThingRequest.ForDef(s.building), PathEndMode.Touch, TraverseParms.For(pawn), 80f);
                    if (b == null) return IntVec3.Invalid;
                    return GenAdjFast.AdjacentCells8Way(b.Position).Where(c => c.Standable(map) && pawn.CanReach(c, PathEndMode.OnCell, Danger.Some)).DefaultIfEmpty(IntVec3.Invalid).First();
                }
                case ActivityPlace.Outdoors: ok = c => c.Standable(map) && !c.Roofed(map); break;
                default: ok = c => c.Standable(map); break;
            }
            // somewhere a little way off (not the cell they stand on)
            if (CellFinder.TryFindRandomReachableNearbyCell(pawn.Position, map, 30f, TraverseParms.For(pawn), c => ok(c) && c.DistanceTo(pawn.Position) > 8f, null, out var r)) return r;
            IntVec3 found = IntVec3.Invalid;
            map.floodFiller.FloodFill(pawn.Position, c => c.Walkable(map), (c, dist) => { if (ok(c) && dist > 4) { found = c; return true; } return dist > 60; }, 8000);
            return found;
        }

        /// <summary>At the end: memories for both, a hediff, maybe romance or a fight.</summary>
        void End()
        {
            var a = A; var o = Other;
            if (a == null || o == null) return;
            foreach (var (p, q) in new[] { (pawn, o), (o, pawn) })
            {
                if (a.memory != null && p.needs?.mood != null) p.needs.mood.thoughts.memories.TryGainMemory(a.memory, q);
                if (a.hediff != null && p.RaceProps.Humanlike) p.health.AddHediff(a.hediff);
                if (winner != null && p.needs?.mood != null) { var mem = p == winner ? a.winnerMemory : a.loserMemory; if (mem != null) p.needs.mood.thoughts.memories.TryGainMemory(mem, q); }
            }
            foreach (var p in new[] { pawn, o }) if (StudioMounts.MountOf(p) != null) StudioMounts.Dismount(p, "the activity ended");
            if (o.RaceProps.Humanlike && pawn.interactions != null)
            {
                if (a.romanceChance > 0f && Rand.Chance(a.romanceChance)) pawn.interactions.TryInteractWith(o, InteractionDefOf.RomanceAttempt);
                else if (a.fightChance > 0f && Rand.Chance(a.fightChance)) pawn.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.SocialFighting, null, false, false, false, o);
            }
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] activity " + a.defName + " done: " + pawn.LabelShort + " and " + o.LabelShort + (a.memory != null ? ", both remember it (" + a.memory.defName + ")" : ""));
            StudioActivityTest.done++;
        }
    }

    /// <summary>Every 250 ticks: free pawns may invite someone (each activity on average every mtbDays).</summary>
    public class GameComponent_StudioActivities : GameComponent
    {
        public GameComponent_StudioActivities(Game game) { }
        List<StudioActivityDef> defs = new List<StudioActivityDef>();
        public override void FinalizeInit() { base.FinalizeInit(); defs = DefDatabase<StudioActivityDef>.AllDefsListForReading.Where(a => a.job != null && a.steps.Count > 0).ToList(); }
        public override void GameComponentTick()
        {
            if (defs.Count == 0 || Find.TickManager.TicksGame % 250 != 0) return;
            using (Perf.Measure())
                foreach (var map in Find.Maps)
                    foreach (var p in map.mapPawns.FreeColonistsSpawned.ToList())
                        foreach (var a in defs)
                        {
                            if (!Rand.MTBEventOccurs(a.mtbDays, 60000f, 250f)) continue;
                            if (!StudioActivities.Free(p, a.onlyFreeTime) || !StudioWhens.Check(a.conditions, p, a.any)) continue;
                            var other = map.mapPawns.AllPawnsSpawned.Where(o => a.Allows(p, o) && StudioActivities.Free(o, a.onlyFreeTime)).OrderBy(o => o.Position.DistanceToSquared(p.Position)).FirstOrDefault();
                            if (other == null) continue;
                            if (!Rand.Chance(a.Accept(p, other)))
                            {
                                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] activity " + a.defName + ": " + other.LabelShort + " said no to " + p.LabelShort);
                                continue;
                            }
                            StudioActivities.Start(a, p, other, false);
                            break;
                        }
        }
    }

    /// <summary>Right-click someone with a colonist selected: "<activity> with <them>" for every activity that fits.</summary>
    public class FloatMenuOptionProvider_StudioActivity : FloatMenuOptionProvider
    {
        protected override bool Drafted => false;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            if (me == null || clicked == me || !me.RaceProps.Humanlike) yield break;
            foreach (var a in DefDatabase<StudioActivityDef>.AllDefsListForReading)
            {
                if (a.job == null || a.steps.Count == 0 || !a.Allows(me, clicked)) continue;
                var aa = a;
                string label = (a.orderLabel ?? "{0} with {1}").Replace("{0}", a.LabelCap).Replace("{1}", clicked.LabelShort);
                if (clicked.Downed || clicked.InMentalState || clicked.Drafted) { yield return new FloatMenuOption(label + " (busy)", null); continue; }
                yield return new FloatMenuOption(label, () => StudioActivities.Start(aa, me, clicked, true));
            }
        }
    }

    // ---- self test: two colonists do the first activity; an hour later the log tells how far they got ----
    public class StudioActivityTest : GameComponent
    {
        public static int done, races;
        public StudioActivityTest(Game game) { }
        int at = -1, step; Pawn a, b; StudioActivityDef def;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<StudioActivityDef>.AllDefsListForReading.Any() ? Find.TickManager.TicksGame + 1100 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try
            {
                if (step == 0)
                {
                    foreach (var d in DefDatabase<StudioActivityDef>.AllDefsListForReading)
                    {
                        var free = map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed && !p.Drafted).ToList();
                        Pawn x = null, y = null;
                        foreach (var p in free) { y = map.mapPawns.AllPawnsSpawned.FirstOrDefault(o => o != p && d.Allows(p, o)); if (y != null) { x = p; break; } }
                        Log.Message("[Studio Events] self test: activity " + d.defName + " (" + d.who + ", " + d.steps.Count + " steps): " + (x == null ? "no pair here" : x.LabelShort + " + " + y.LabelShort + ", yes-chance " + d.Accept(x, y).ToStringPercent()));
                        if (x != null && def == null) { def = d; a = x; b = y; }
                    }
                    if (def != null) StudioActivities.Start(def, a, b, true);
                    step = 1; at = Find.TickManager.TicksGame + 600;
                    return;
                }
                if (step == 1 && def != null)
                {
                    var drv = a.jobs?.curDriver as JobDriver_StudioActivity;
                    Log.Message("[Studio Events] self test: activity " + def.defName + " after 10 s: " + a.LabelShort + " " + (drv != null ? "on step " + (drv.step + 1) + " (" + drv.Step?.kind + ")" : "not in it (" + a.CurJobDef?.defName + ")") + ", " + b.LabelShort + " " + (b.CurJob != null && b.CurJob.def == def.job ? "follows, " + b.Position.DistanceTo(a.Position).ToString("F0") + " cells away" : "not in it (" + b.CurJobDef?.defName + ")"));
                    step = 2; at = Find.TickManager.TicksGame + 5000;
                    return;
                }
                if (def != null) Log.Message("[Studio Events] self test: activities finished so far: " + done + " (" + a.LabelShort + " now: " + a.CurJobDef?.defName + ")" + (def.memory != null && a.needs?.mood != null ? ", " + a.LabelShort + " remembers it: " + (a.needs.mood.thoughts.memories.GetFirstMemoryOfDef(def.memory) != null) + ", opinion of " + b.LabelShort + " " + a.relations?.OpinionOf(b) : ""));
            }
            catch (Exception e) { Log.Error("[Studio Events] self test: activities failed: " + e); }
            at = -1;
        }
    }
}
