// Studio Events, part 45: LIVING NESTS. The game's own hive only works for its own insects (they look after a thing called "Hive" and nothing else).
//  - CompProperties_StudioNest on any building: it makes creatures (any PawnKindDef), needs to be looked after by them (or it falls apart), gives things
//    (jelly...), makes other nests near, grows into a bigger nest (another ThingDef), covers the ground around, bursts when destroyed.
//  - StudioNestPlace: which ground it likes (shallow water, rock, mud, sand...), in a cave or in the open, which biomes. Used in nature, when it spreads, and
//    when one appears later.
//  - HediffCompProperties_StudioNestBond: whoever has this hediff looks after the nest and protects it (the nest can give it to its creatures: bond).
//  - Every step can wait for conditions (StudioThingWhen: how many are alive, night, cold, damaged...), and the moments of a nest start rules
//    (Trigger.NestBorn, NestAllDead...). Action_Nest: any rule makes a nest do something.
//  - Looking after it is the game's own job (Maintain) and part (CompMaintainable). No Harmony.
// Compiled with StudioEvents.cs into the mod (namespace __NS__). Licence: MIT (this file only).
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
    public enum NestGround { ShallowWater, DeepWater, Mud, Rock, Sand, Gravel, Soil, RichSoil, Ice, Floor }
    public enum NestRoof { Any, Cave, OpenAir, ByRock }
    public enum NestOwner { Insects, Wild, Enemy, Entities, Mechanoids, Player }

    /// <summary>Where a nest can be. Nothing written = anywhere one can stand.</summary>
    public class StudioNestPlace
    {
        public List<NestGround> ground;                            // any of these...
        public List<TerrainDef> terrains;                          // ...or one of these
        public NestRoof roof = NestRoof.Any;
        public List<BiomeDef> biomes;                              // empty = all
        public int farFromEdge = 4;

        public bool BiomeOk(Map map) => biomes.NullOrEmpty() || biomes.Contains(map.Biome);
        public bool Ok(IntVec3 c, Map map, ThingDef d, Thing but = null)
        {
            foreach (var x in GenAdj.OccupiedRect(c, Rot4.North, d.size))
            {
                if (!x.InBounds(map) || x.DistanceToEdge(map) < farFromEdge) return false;
                var e = x.GetEdifice(map); if (e != null && e != but) return false; var t = x.GetTerrain(map); if (!GroundOk(t) || !x.Walkable(map) && !StudioNests.Is(t, NestGround.DeepWater)) return false;
                if (x.GetFirstItem(map) != null) return false;
            }
            switch (roof)
            {
                case NestRoof.Cave: return c.GetRoof(map)?.isNatural == true;
                case NestRoof.OpenAir: return !c.Roofed(map);
                case NestRoof.ByRock: return GenAdj.CellsAdjacent8Way(new TargetInfo(c, map)).Any(x => x.InBounds(map) && x.GetEdifice(map)?.def.building?.isNaturalRock == true) || GenAdj.OccupiedRect(c, Rot4.North, d.size).ExpandedBy(1).Any(x => x.InBounds(map) && x.GetEdifice(map)?.def.building?.isNaturalRock == true);
            }
            return true;
        }
        public bool GroundOk(TerrainDef t) { if (ground.NullOrEmpty() && terrains.NullOrEmpty()) return !StudioNests.Is(t, NestGround.DeepWater); if (terrains != null && terrains.Contains(t)) return true; if (ground != null) foreach (var g in ground) if (StudioNests.Is(t, g)) return true; return false; }
    }
    public class StudioNestCreature { public PawnKindDef kind; public float weight = 1f; }
    public class StudioNestGift
    {
        public ThingDef thing; public IntRange count = new IntRange(10, 20);
        public FloatRange hours = new FloatRange(10f, 12f);        // one lot each time
        public int most = 40;                                      // stops when there are so many around it
        public List<StudioThingWhen> when;                         // and only while these are true
    }

    public class CompProperties_StudioNest : CompProperties
    {
        public NestOwner owner = NestOwner.Insects;
        // the creatures
        public List<StudioNestCreature> creatures = new List<StudioNestCreature>();
        public int start = 3, most = 6;                            // when it wakes up, and alive at the same time
        public FloatRange hours = new FloatRange(10f, 20f);        // one more
        public List<StudioThingWhen> creatureWhen;                 // and only while these are true
        public HediffDef bond;                                     // each of them gets it; then only who has it looks after the nest
        public int burst;                                          // so many come out when it is destroyed
        public float defends = 20f;                                // they attack what comes this near
        public bool chase = true;                                  // and go for whoever hurts it from further away
        public float wakesAt;                                      // 0 = awake; else it sleeps until a person comes this near (or hurts it)
        // care
        public float careDays;                                     // 0 = needs none; else it must be looked after this often
        public float careWait = 1f;                                // days it holds on without it
        public int careDamage = 10;                                // then, about 240 times a day
        public float healPerDay = 10f;
        // what it gives
        public List<StudioNestGift> gives = new List<StudioNestGift>();
        // more nests
        public FloatRange spreadDays = new FloatRange(0f, 0f);     // 0 = never
        public float spreadRadius = 10f; public int mostOnMap = 15; public ThingDef spreadsAs;
        public List<StudioThingWhen> spreadWhen, growWhen;         // when its time has come, it waits until these are true
        // growing
        public ThingDef growsInto; public FloatRange growDays = new FloatRange(5f, 8f);
        // the ground around
        public ThingDef filth; public TerrainDef creep; public float creepRadius = 3f, creepHours = 3f;
        // in nature
        public StudioNestPlace place = new StudioNestPlace();
        public IntRange onMap = new IntRange(0, 0);                // groups on a new map of 250 x 250 (others: in proportion)
        public float mapChance = 1f; public IntRange together = new IntRange(1, 1);
        public float laterDays;                                    // 0 = never; else about every so many days one appears on your maps
        public float farFromYou = 35f;
        // what is told (the words are written by the Studio, in the language of the mod)
        [MustTranslate] public string saysGrown, saysSpread, saysNew, saysNewText, saysGrows, saysCare;
        public CompProperties_StudioNest() { compClass = typeof(CompStudioNest); }
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (d.tickerType == TickerType.Never) yield return "CompProperties_StudioNest: the building needs a tickerType (Normal), or the nest never does anything";
            foreach (var c in creatures) if (c.kind == null) yield return "CompProperties_StudioNest: a creature without its kind";
            if (careDays > 0f && creatures.Count == 0) yield return "CompProperties_StudioNest: it needs care, but it makes no creatures to look after it";
            if (bond != null && !(bond.comps?.Any(c => c is HediffCompProperties_StudioNestBond) ?? false)) yield return "CompProperties_StudioNest: the hediff " + bond.defName + " has no HediffCompProperties_StudioNestBond, so nobody will look after the nest";
            if (growsInto == d) yield return "CompProperties_StudioNest: it grows into itself";
        }
    }

    public class CompStudioNest : ThingComp
    {
        public CompProperties_StudioNest Props => (CompProperties_StudioNest)props;
        public List<Pawn> pawns = new List<Pawn>(); Lord lord; List<int> nextGift = new List<int>();
        public bool awake, started; int nextPawn, nextSpread, nextGrow, nextCreep, born, hurt = -999999; float heal; int last; bool needed;
        static int Now => Find.TickManager.TicksGame;
        public int Alive => pawns.Count(p => p != null && !p.Dead && !p.Destroyed);
        public int Days => started ? (Now - born) / 60000 : 0; public int HurtAgo => Now - hurt; public bool Needs => Care != null && Care.CurStage != MaintainableStage.Healthy;
        public CompMaintainable Care => parent.GetComp<CompMaintainable>();
        public bool Mine => parent.Faction != null && parent.Faction.IsPlayer;

        public override void PostSpawnSetup(bool respawningAfterLoad)
        {
            base.PostSpawnSetup(respawningAfterLoad); if (respawningAfterLoad) return;
            if (parent.Faction == null && StudioNests.FactionOf(Props.owner) is Faction f) parent.SetFactionDirect(f);
            if (!started) { last = Now; awake = Props.wakesAt <= 0f; }
        }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Collections.Look(ref pawns, "nestPawns", LookMode.Reference); Scribe_References.Look(ref lord, "nestLord"); Scribe_Collections.Look(ref nextGift, "nestGifts", LookMode.Value);
            Scribe_Values.Look(ref awake, "nestAwake"); Scribe_Values.Look(ref started, "nestStarted"); Scribe_Values.Look(ref nextPawn, "nestNextPawn"); Scribe_Values.Look(ref nextSpread, "nestNextSpread"); Scribe_Values.Look(ref nextGrow, "nestNextGrow"); Scribe_Values.Look(ref nextCreep, "nestNextCreep"); Scribe_Values.Look(ref heal, "nestHeal"); Scribe_Values.Look(ref last, "nestLast"); Scribe_Values.Look(ref born, "nestBorn"); Scribe_Values.Look(ref hurt, "nestHurt", -999999); Scribe_Values.Look(ref needed, "nestNeeded");
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { if (pawns == null) pawns = new List<Pawn>(); pawns.RemoveAll(p => p == null); if (nextGift == null) nextGift = new List<int>(); }
        }
        public override void CompTick() { if (parent.IsHashIntervalTick(250)) Step(); }
        public override void CompTickRare() => Step();
        public override void CompTickLong() => Step();
        static int In(FloatRange r, float unit) => Now + Mathf.Max(60, Mathf.RoundToInt(r.RandomInRange * unit));

        // a moment of the nest starts the rules of the building (an action of a rule may start another moment: not without end)
        static int deep; public void Moment(Trigger on, Thing other = null) { if (deep > 2) return; deep++; try { parent.GetComp<CompEvents>()?.FireExternal(on, other); } finally { deep--; } }
        bool All(List<StudioThingWhen> l) { if (l != null) foreach (var w in l) if (!w.Check(parent)) return false; return true; }
        public void Wake() { if (awake) return; awake = true; Moment(Trigger.NestWoke); }

        public void Step()
        {
            if (!parent.Spawned) return; var map = parent.Map; float days = (Now - last) / 60000f; last = Now;
            if (!awake) { var m = Care; if (m != null) m.ticksSinceMaintain = 0; if (Near(map)) Wake(); else return; if (!parent.Spawned) return; }
            if (!started) Begin();
            var dead = pawns.Where(p => p != null && p.Dead).ToList(); pawns.RemoveAll(p => p == null || p.Dead || p.Destroyed || p.Spawned && p.Map != map || Props.bond != null && !p.health.hediffSet.HasHediff(Props.bond));
            foreach (var p in dead) Moment(Trigger.NestDied, p); if (dead.Count > 0 && pawns.Count == 0) Moment(Trigger.NestAllDead, dead[0]); if (!parent.Spawned) return;
            if (Props.creatures.Count > 0 && Now >= nextPawn && All(Props.creatureWhen)) { if (Alive < Props.most) Make(); nextPawn = In(Props.hours, 2500f); if (!parent.Spawned) return; }
            if (Needs != needed) { needed = Needs; Moment(needed ? Trigger.NestNeedsCare : Trigger.NestCared); if (!parent.Spawned) return; }
            LookAfter(map);
            for (int i = 0; i < Props.gives.Count; i++) if (Now >= nextGift[i] && All(Props.gives[i].when)) { Give(Props.gives[i]); nextGift[i] = In(Props.gives[i].hours, 2500f); if (!parent.Spawned) return; }
            if (Props.creepHours > 0f && Now >= nextCreep) { Creep(map); nextCreep = Now + Mathf.Max(250, Mathf.RoundToInt(Props.creepHours * 2500f)); }
            if (Healthy && Props.healPerDay > 0f && parent.HitPoints < parent.MaxHitPoints) { heal += Props.healPerDay * days; int n = Mathf.FloorToInt(heal); if (n > 0) { heal -= n; parent.HitPoints = Mathf.Min(parent.MaxHitPoints, parent.HitPoints + n); } }
            // a nest nobody looks after neither spreads nor grows
            if (Props.spreadDays.max > 0f && Now >= nextSpread && All(Props.spreadWhen)) { if (Healthy) Spread(); nextSpread = In(Props.spreadDays, 60000f); if (!parent.Spawned) return; }
            if (Props.growsInto != null && Now >= nextGrow && All(Props.growWhen)) { if (!Healthy || !Grow()) nextGrow = Now + 15000; }
        }
        bool Healthy => Care == null || Care.CurStage != MaintainableStage.Damaging;
        bool Near(Map map) { float r = Props.wakesAt; if (parent.Position.Fogged(map)) return false; foreach (var p in map.mapPawns.FreeColonistsAndPrisonersSpawned) if (p.Position.DistanceTo(parent.Position) <= r) return true; return false; }
        void Begin()
        {
            started = true; born = Now; nextPawn = In(Props.hours, 2500f); nextSpread = In(Props.spreadDays, 60000f); nextGrow = In(Props.growDays, 60000f); nextCreep = Now; nextGift.Clear(); foreach (var g in Props.gives) nextGift.Add(In(g.hours, 2500f));
            if (Alive == 0) for (int i = 0; i < Props.start; i++) Make();
        }

        // ------------------------------------------------------------ creatures
        public Pawn Make(bool free = false)
        {
            if (Props.creatures.Count == 0 || !Props.creatures.TryRandomElementByWeight(c => c.kind == null ? 0f : c.weight, out var k)) return null; var map = parent.MapHeld; var at = parent.PositionHeld; if (map == null) return null;
            var f = parent.Faction; var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k.kind, f, PawnGenerationContext.NonPlayer, map.Tile, true, canGeneratePawnRelations: false));
            GenSpawn.Spawn(p, Out(at, map), map); if (!free) pawns.Add(p); Bond(p); Join(p, at, map); Moment(Trigger.NestBorn, p); return p;
        }
        void Bond(Pawn p) { if (Props.bond == null) return; var h = p.health.hediffSet.GetFirstHediffOfDef(Props.bond) ?? p.health.AddHediff(Props.bond); if (h.TryGetComp<HediffComp_StudioNestBond>() is HediffComp_StudioNestBond b) b.nest = parent; }
        /// <summary>Somebody with the bond, who was not born here, is one of them now.</summary>
        public void Adopt(Pawn p) { if (!pawns.Contains(p)) pawns.Add(p); if (p.Faction != null && p.Faction == parent.Faction && p.GetLord() == null) Join(p, parent.Position, parent.Map); }
        // beside it; from deep water, the nearest shore
        IntVec3 Out(IntVec3 at, Map map) { if (at.Walkable(map)) return CellFinder.RandomClosewalkCellNear(at, map, 2 + Mathf.Max(parent.def.size.x, parent.def.size.z)); foreach (var c in GenRadial.RadialCellsAround(at, 25f, false)) if (c.InBounds(map) && c.Standable(map)) return c; return at; }
        void Join(Pawn p, IntVec3 at, Map map)
        {
            var f = p.Faction; if (f == null || f.IsPlayer) return;
            if (lord == null || !map.lordManager.lords.Contains(lord)) lord = LordMaker.MakeNewLord(f, new LordJob_DefendPoint(at, 6f, Props.defends, false, false), map);
            if (p.GetLord() == null && lord.faction == f) lord.AddPawn(p);
        }
        // the bond may be only for care, or only for defence
        static bool Will(Pawn p, bool care) { var b = HediffComp_StudioNestBond.Of(p); return b == null || (care ? b.Props.maintains : b.Props.protects); }
        /// <summary>One of its creatures that is free goes and looks after it, when it needs it.</summary>
        public void LookAfter(Map map)
        {
            var c = Care; if (c == null || c.CurStage == MaintainableStage.Healthy) return; if (!parent.Position.Walkable(map)) { if (Alive > 0) c.Maintained(); return; } foreach (var p in pawns) if (p.CurJob?.def == JobDefOf.Maintain && p.CurJob.targetA.Thing == parent) return;
            Pawn best = null; float d = 1e9f; foreach (var p in pawns)
            {
                if (!p.Spawned || p.Downed || p.InMentalState || p.Drafted || !Will(p, true) || p.mindState.enemyTarget != null || p.CurJob != null && p.CurJob.def == JobDefOf.AttackMelee) continue; float q = p.Position.DistanceTo(parent.Position);
                if (q < d && p.health.capacities.CapableOf(PawnCapacityDefOf.Moving) && p.CanReserveAndReach(parent, PathEndMode.Touch, Danger.Deadly)) { d = q; best = p; }
            }
            if (best != null) { if (!best.Awake()) RestUtility.WakeUp(best); best.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Maintain, parent), JobCondition.InterruptForced); }
        }
        public override void PostPostApplyDamage(DamageInfo dinfo, float totalDamageDealt)
        {
            if (!parent.Spawned || dinfo.Def == DamageDefOf.Deterioration) return; Wake(); hurt = Now; Anger(dinfo.Instigator);
        }
        /// <summary>All of them go for somebody.</summary>
        public void Anger(Thing by)
        {
            var who = by; if (who == null || !who.Spawned || who.Faction != null && who.Faction == parent.Faction) return;
            foreach (var p in pawns.ToList())
            {
                if (p == null || p == who || !p.Spawned || p.Downed || p.InMentalState || !Will(p, false)) continue;
                if (p.Faction == null) p.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Manhunter);
                else if (Props.chase && p.CurJob?.def != JobDefOf.AttackMelee && p.CanReach(who, PathEndMode.Touch, Danger.Deadly)) { p.mindState.enemyTarget = who; var j = JobMaker.MakeJob(JobDefOf.AttackMelee, who); j.expiryInterval = 2000; p.jobs.StartJob(j, JobCondition.InterruptForced); }
            }
        }
        public override void PostDestroy(DestroyMode mode, Map previousMap)
        {
            base.PostDestroy(mode, previousMap); if (mode != DestroyMode.KillFinalize || Props.burst <= 0 || previousMap == null) return;
            for (int i = 0; i < Props.burst; i++) if (Props.creatures.TryRandomElementByWeight(c => c.kind == null ? 0f : c.weight, out var k))
            { var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k.kind, parent.Faction, PawnGenerationContext.NonPlayer, previousMap.Tile, true, canGeneratePawnRelations: false)); GenSpawn.Spawn(p, Out(parent.Position, previousMap), previousMap); Join(p, parent.Position, previousMap); if (p.Faction == null) p.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Manhunter); }
        }

        // ------------------------------------------------------------ what it gives, the ground, more nests, a bigger one
        public int Give(StudioNestGift g)
        {
            if (g.thing == null) return 0; var map = parent.Map; int near = 0; foreach (var c in parent.OccupiedRect().ExpandedBy(4)) if (c.InBounds(map)) foreach (var t in c.GetThingList(map)) if (t.def == g.thing) near += t.stackCount;
            int n = Mathf.Min(g.count.RandomInRange, g.most - near), done = 0; while (n > 0)
            { var t = ThingMaker.MakeThing(g.thing, g.thing.MadeFromStuff ? GenStuff.DefaultStuffFor(g.thing) : null); t.stackCount = Mathf.Min(n, g.thing.stackLimit); n -= t.stackCount; int k = t.stackCount; if (g.thing.category == ThingCategory.Building || !GenPlace.TryPlaceThing(t, parent.OccupiedRect().ExpandedBy(1).EdgeCells.RandomElement(), map, ThingPlaceMode.Near, out var put)) { if (!Beside(t, map)) break; } else if (!Mine && put.def.EverHaulable) put.SetForbidden(true, false); done += k; }
            if (done > 0) Moment(Trigger.NestGave); return done;
        }
        bool Beside(Thing t, Map map) { if (t.Spawned) return true; if (CellFinder.TryFindRandomCellNear(parent.Position, map, 4, c => c.Standable(map) && c.GetEdifice(map) == null && c.GetFirstItem(map) == null, out var at)) { if (t.def.CanHaveFaction) t.SetFactionDirect(parent.Faction); GenSpawn.Spawn(t, at, map); return true; } return false; }
        public void Creep(Map map)
        {
            if (Props.filth == null && Props.creep == null) return; int n = GenRadial.NumCellsInRadius(Props.creepRadius + (parent.def.size.x - 1) / 2f);
            if (Props.filth != null) { var c = parent.Position + GenRadial.RadialPattern[Rand.Range(0, n)]; if (c.InBounds(map) && c.Walkable(map)) FilthMaker.TryMakeFilth(c, map, Props.filth); }
            // from the inside out, a few cells each time
            if (Props.creep != null) { int put = 0; for (int i = 0; i < n && put < 2; i++) { var c = parent.Position + GenRadial.RadialPattern[i]; if (!c.InBounds(map)) continue; var t = c.GetTerrain(map); if (t == Props.creep || t.IsWater || t.passability == Traversability.Impassable || c.GetEdifice(map) != null && c.GetEdifice(map) != parent) continue; map.terrainGrid.SetTerrain(c, Props.creep); put++; } }
        }
        public Thing Spread()
        {
            var d = Props.spreadsAs ?? parent.def; var map = parent.Map; if (StudioNests.Count(map, d) >= Props.mostOnMap) return null; var want = d.GetCompProperties<CompProperties_StudioNest>()?.place ?? Props.place; IntVec3 at = IntVec3.Invalid; float gap = Mathf.Max(d.size.x, parent.def.size.x) + 1f;
            bool Free(IntVec3 c) => c.DistanceTo(parent.Position) >= gap && want.Ok(c, map, d) && !GenRadial.RadialDistinctThingsAround(c, map, 2.9f, true).Any(t => t.def == d);
            if (!CellFinder.TryFindRandomReachableNearbyCell(parent.Position, map, Props.spreadRadius, TraverseParms.For(TraverseMode.NoPassClosedDoors), Free, null, out at) && !CellFinder.TryFindRandomCellNear(parent.Position, map, Mathf.CeilToInt(Props.spreadRadius), Free, out at)) return null;
            var n = StudioNests.Put(d, at, map, parent.Faction); if (n.TryGetComp<CompStudioNest>() is CompStudioNest q) q.awake = true; Tell(Props.saysSpread, n); Moment(Trigger.NestSpread, n); return n;
        }
        /// <summary>The bigger nest takes the place of this one, with its creatures. False = there is no room (it tries again later).</summary>
        public bool Grow()
        {
            var d = Props.growsInto; if (d == null) return false; var map = parent.Map; var any = new StudioNestPlace { farFromEdge = 1 }; IntVec3 at = IntVec3.Invalid;
            foreach (var c in GenRadial.RadialCellsAround(parent.Position, 1.9f, true)) { var r = GenAdj.OccupiedRect(c, Rot4.North, d.size); if (!r.Contains(parent.Position)) continue; if (r.All(x => x.InBounds(map) && (x.GetEdifice(map) == null || x.GetEdifice(map) == parent) && (x.Walkable(map) || x.GetTerrain(map) == parent.Position.GetTerrain(map)))) { at = c; break; } }
            if (!at.IsValid) return false; float hp = (float)parent.HitPoints / parent.MaxHitPoints; var f = parent.Faction; bool sel = Find.Selector.IsSelected(parent); var mine = pawns; var l = lord;
            parent.Destroy(); var n = ThingMaker.MakeThing(d); if (f != null) n.SetFactionDirect(f); if (n.TryGetComp<CompStudioNest>() is CompStudioNest q) { q.pawns = mine; q.lord = l; q.awake = true; q.last = Now; q.Begin(); }
            foreach (var x in GenAdj.OccupiedRect(at, Rot4.North, d.size)) foreach (var t in x.GetThingList(map).Where(t => t.def.category == ThingCategory.Item).ToList()) { t.DeSpawn(); GenPlace.TryPlaceThing(t, x, map, ThingPlaceMode.Near, null, c => !GenAdj.OccupiedRect(at, Rot4.North, d.size).Contains(c)); }
            GenSpawn.Spawn(n, at, map, WipeMode.Vanish); n.HitPoints = Mathf.Clamp(Mathf.RoundToInt(n.MaxHitPoints * hp), 1, n.MaxHitPoints); if (sel) Find.Selector.Select(n, false, false); Tell(Props.saysGrown, n); if (n.TryGetComp<CompStudioNest>() is CompStudioNest z) { foreach (var p in z.pawns) if (HediffComp_StudioNestBond.Of(p) is HediffComp_StudioNestBond b) b.nest = n; z.Moment(Trigger.NestGrown); } return true;
        }
        void Tell(string s, Thing t) { if (!s.NullOrEmpty() && !t.Position.Fogged(t.Map)) Messages.Message(s.Replace("{0}", t.LabelCap), t, Mine ? MessageTypeDefOf.PositiveEvent : MessageTypeDefOf.NegativeEvent); }

        public override string CompInspectStringExtra()
        {
            if (!awake || !started) return null; var l = new List<string>();
            if (Props.spreadDays.max > 0f && Healthy && StudioNests.Count(parent.Map, Props.spreadsAs ?? parent.def) < Props.mostOnMap) l.Add("HiveReproducesIn".Translate() + ": " + Mathf.Max(0, nextSpread - Now).ToStringTicksToPeriod());
            if (Props.growsInto != null && !Props.saysGrows.NullOrEmpty()) l.Add(Props.saysGrows.Replace("{0}", Mathf.Max(0, nextGrow - Now).ToStringTicksToPeriod())); return l.Count == 0 ? null : string.Join("\n", l);
        }
        // a nest of yours: people can look after it too
        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn who)
        {
            foreach (var o in base.CompFloatMenuOptions(who)) yield return o; var c = Care; if (c == null || !Mine || Props.saysCare.NullOrEmpty() || !who.CanReach(parent, PathEndMode.Touch, Danger.Deadly)) yield break;
            yield return FloatMenuUtility.DecoratePrioritizedTask(new FloatMenuOption(Props.saysCare.Replace("{0}", parent.Label), () => who.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Maintain, parent), JobTag.Misc)), who, parent);
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            if (!DebugSettings.ShowDevGizmos) yield break; Command_Action B(string s, Action a) => new Command_Action { defaultLabel = "DEV: " + s, action = a };
            yield return B("creature", () => Make()); yield return B("give", () => { foreach (var g in Props.gives) Give(g); }); yield return B("spread", () => Spread()); yield return B("grow", () => Grow()); if (Care != null) yield return B("needs care", () => Care.ticksSinceMaintain = Care.Props.ticksHealthy + 1);
        }
    }

    /// <summary>The hediff of who belongs to a nest: looks after it, protects it, does not go far from it. Its nest gives it (bond), or anything else does: then the nearest nest is theirs.</summary>
    public class HediffCompProperties_StudioNestBond : HediffCompProperties
    {
        public ThingDef nest;                                      // which kind of nest (empty = any)
        public bool maintains = true, protects = true;
        public float stays = 25f;                                  // cells from the nest; further away, they come back (0 = they go where they want)
        public float finds = 60f;                                  // how far they feel a nest
        public bool endsWithNest = true, diesWithNest;             // what happens to them when the nest is gone (and there is no other near)
        public HediffCompProperties_StudioNestBond() { compClass = typeof(HediffComp_StudioNestBond); }
    }
    public class HediffComp_StudioNestBond : HediffComp
    {
        public HediffCompProperties_StudioNestBond Props => (HediffCompProperties_StudioNestBond)props;
        public Thing nest; bool had;
        public static HediffComp_StudioNestBond Of(Pawn p) { if (p?.health == null) return null; var l = p.health.hediffSet.hediffs; for (int i = 0; i < l.Count; i++) if (l[i].TryGetComp<HediffComp_StudioNestBond>() is HediffComp_StudioNestBond b) return b; return null; }
        public override void CompExposeData() { base.CompExposeData(); Scribe_References.Look(ref nest, "bondNest"); Scribe_Values.Look(ref had, "bondHad"); }
        public override string CompLabelInBracketsExtra => nest != null && nest.Spawned ? nest.Label : null;
        public override void CompPostTickInterval(ref float severityAdjustment, int delta) { base.CompPostTickInterval(ref severityAdjustment, delta); if (Pawn.IsHashIntervalTick(250, delta) && Pawn.Spawned && !Pawn.Dead) Feel(); }
        public override void CompPostPostRemoved() { base.CompPostPostRemoved(); if (Pawn != null && !Pawn.Dead && Pawn.GetLord() is Lord l && l.LordJob is LordJob_DefendPoint) l.Notify_PawnLost(Pawn, PawnLostCondition.LeftVoluntarily); }
        public void Feel()
        {
            var map = Pawn.Map; if (nest != null && !nest.Destroyed && nest.Map != map) return; if (nest == null || !nest.Spawned || nest.Map != map)
            {
                nest = null; float best = Props.finds; foreach (var d in StudioNests.Defs) if (Props.nest == null || d == Props.nest || Same(Props.nest, d)) foreach (var t in map.listerThings.ThingsOfDef(d)) { float q = t.Position.DistanceTo(Pawn.Position); if (q < best) { best = q; nest = t; } }
                if (nest == null) { if (!had) return; if (Props.diesWithNest) Pawn.Kill(null, parent); else if (Props.endsWithNest) Pawn.health.RemoveHediff(parent); return; }
            }
            had = true; nest.TryGetComp<CompStudioNest>()?.Adopt(Pawn);
            if (Props.stays > 0f && !Pawn.Drafted && !Pawn.Downed && !Pawn.InMentalState && Pawn.GetLord() == null && Pawn.mindState.enemyTarget == null && Pawn.Position.DistanceTo(nest.Position) > Props.stays && Pawn.CurJobDef != JobDefOf.Goto && Pawn.CurJobDef != JobDefOf.Maintain && Pawn.CanReach(nest, PathEndMode.Touch, Danger.Deadly))
                Pawn.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Goto, CellFinder.RandomClosewalkCellNear(nest.Position, map, 5)), JobCondition.InterruptForced);
        }
        // the bigger sizes of a nest are the same nest
        static bool Same(ThingDef small, ThingDef d) { for (int i = 0; i < 9 && small != null; i++) { small = small.GetCompProperties<CompProperties_StudioNest>()?.growsInto; if (small == d) return true; } return false; }
    }

    public enum NestDo { MakeCreature, Give, Spread, Grow, NeedCare, Care, Wake, Attack, KillCreatures }
    /// <summary>A rule makes a nest do something: the building of the rule, or the nest of the pawn it is done to.</summary>
    public class Action_Nest : EventAction
    {
        public NestDo what = NestDo.MakeCreature; public int count = 1;
        public override void Do(EventContext c, Thing t)
        {
            var n = t?.TryGetComp<CompStudioNest>() ?? HediffComp_StudioNestBond.Of(t as Pawn)?.nest?.TryGetComp<CompStudioNest>() ?? c.self?.TryGetComp<CompStudioNest>(); if (n == null || !n.parent.Spawned) return; if (what != NestDo.Wake) n.Wake();
            for (int i = 0; i < Math.Max(1, count) && n.parent.Spawned; i++) switch (what)
            {
                case NestDo.MakeCreature: n.Make(); break; case NestDo.Give: foreach (var g in n.Props.gives) if (n.parent.Spawned) n.Give(g); break; case NestDo.Spread: n.Spread(); break; case NestDo.Grow: n.Grow(); return;
                case NestDo.NeedCare: if (n.Care != null) n.Care.ticksSinceMaintain = n.Care.Props.ticksHealthy + 1; return; case NestDo.Care: n.Care?.Maintained(); return; case NestDo.Wake: n.Wake(); return; case NestDo.Attack: n.Anger(c.other); return;
                case NestDo.KillCreatures: foreach (var p in n.pawns.ToList()) if (p != null && !p.Dead && p.Spawned) p.Kill(null); return;
            }
        }
    }

    /// <summary>The nests of a new map.</summary>
    public class GenStep_StudioNests : GenStep
    {
        public override int SeedPart => 7341902;
        public override void Generate(Map map, GenStepParams parms) { foreach (var d in StudioNests.Defs) StudioNests.Fill(d, map); }
    }

    public class GameComponent_StudioNests : GameComponent
    {
        public GameComponent_StudioNests(Game game) { StudioNests.Prepare(); }
        public override void GameComponentTick()
        {
            if (Find.TickManager.TicksGame % 2500 != 1207) return;
            foreach (var d in StudioNests.Defs) { var p = d.GetCompProperties<CompProperties_StudioNest>(); if (p.laterDays <= 0f) continue; foreach (var map in Find.Maps) if (map.IsPlayerHome && p.place.BiomeOk(map) && StudioNests.Count(map, d) < p.mostOnMap && Rand.MTBEventOccurs(p.laterDays, 60000f, 2500f)) StudioNests.Appear(d, map); }
        }
    }

    public static class StudioNests
    {
        public static List<ThingDef> Defs = new List<ThingDef>(); static bool ready;
        static Game keep; public static GameComponent_StudioNests Comp => (keep = Current.Game)?.GetComponent<GameComponent_StudioNests>();

        /// <summary>Once: the part of the game for being looked after, and the step that puts nests on new maps.</summary>
        public static void Prepare()
        {
            if (ready) return; ready = true; StudioThingWhen.Nest = Check;
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                var p = d.GetCompProperties<CompProperties_StudioNest>(); if (p == null) continue; Defs.Add(d);
                if (p.careDays > 0f && !d.comps.Any(c => c is CompProperties_Maintainable)) d.comps.Add(new CompProperties_Maintainable { ticksHealthy = Mathf.RoundToInt(p.careDays * 60000f), ticksNeedsMaintenance = Mathf.RoundToInt(p.careWait * 60000f), damagePerTickRare = p.careDamage });
            }
            if (!Defs.Any(d => d.GetCompProperties<CompProperties_StudioNest>().onMap.max > 0)) return;
            var s = new GenStepDef { defName = "StudioNests_" + typeof(StudioNests).Namespace.Replace('.', '_'), order = 1300f, genStep = new GenStep_StudioNests() }; s.genStep.def = s; DefDatabase<GenStepDef>.Add(s);
            // maps with plants are maps of the world's surface; the others (a cave, a ship) keep to themselves
            foreach (var g in DefDatabase<MapGeneratorDef>.AllDefsListForReading) if (g.genSteps != null && g.genSteps.Any(x => x.defName == "Plants")) g.genSteps.Add(s);
        }
        static bool Check(StudioThingWhen w, Thing t)
        {
            var n = t.TryGetComp<CompStudioNest>(); if (n == null) return false; float V(float d) => w.value >= 0f ? w.value : d;
            switch (w.kind)
            {
                case ThingWhen.NestAliveFrom: return n.Alive >= V(4f); case ThingWhen.NestCountFrom: return t.MapHeld != null && Count(t.MapHeld, t.def) >= V(3f); case ThingWhen.NestDaysFrom: return n.Days >= V(5f);
                case ThingWhen.NestNeedsCare: return n.Needs; case ThingWhen.NestHurtWithin: return n.HurtAgo <= V(6f) * 2500f;
            }
            return false;
        }
        public static Faction FactionOf(NestOwner o)
        {
            switch (o)
            {
                case NestOwner.Insects: return Faction.OfInsects; case NestOwner.Mechanoids: return Faction.OfMechanoids; case NestOwner.Player: return Faction.OfPlayer; case NestOwner.Entities: return ModsConfig.AnomalyActive ? Faction.OfEntities : Faction.OfInsects;
                case NestOwner.Enemy: return Find.FactionManager.AllFactions.Where(f => !f.IsPlayer && !f.defeated && f.HostileTo(Faction.OfPlayer) && f.def.humanlikeFaction && !f.Hidden).RandomElementWithFallback() ?? Faction.OfInsects;
            }
            return null;
        }
        public static int Count(Map map, ThingDef d) => map.listerThings.ThingsOfDef(d).Count;
        /// <summary>What kind of ground this is. Terrains of other mods are told by what they are, or by their name.</summary>
        public static bool Is(TerrainDef t, NestGround g)
        {
            var n = t.defName; bool stone = t.smoothedTerrain != null || n.EndsWith("_Rough") || n.EndsWith("_RoughHewn") || n.EndsWith("_Smooth"), mud = n.Contains("Mud") || n.Contains("Marsh") || n.Contains("Bog") || n.Contains("Swamp"), deep = t.IsWater && (t.passability == Traversability.Impassable || n.Contains("Deep")), sand = !t.IsWater && n.Contains("Sand") && !stone, ice = n.Contains("Ice") && !t.IsWater;
            switch (g)
            {
                case NestGround.ShallowWater: return t.IsWater && !deep && !mud; case NestGround.DeepWater: return deep;
                case NestGround.Mud: return mud; case NestGround.Rock: return stone; case NestGround.Sand: return sand; case NestGround.Gravel: return n.Contains("Gravel"); case NestGround.Ice: return ice;
                case NestGround.RichSoil: return !t.IsWater && t.natural && t.fertility > 1.15f; case NestGround.Soil: return !t.IsWater && t.natural && t.fertility > 0f && !mud && !sand && !stone && !ice; case NestGround.Floor: return t.BuildableByPlayer;
            }
            return false;
        }
        public static Thing Put(ThingDef d, IntVec3 at, Map map, Faction f) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); if (f != null) t.SetFactionDirect(f); foreach (var c in GenAdj.OccupiedRect(at, Rot4.North, d.size)) c.GetPlant(map)?.Destroy(); return GenSpawn.Spawn(t, at, map, WipeMode.Vanish); }
        /// <summary>A place it likes: some tries, and then every cell of the map (a stream is small).</summary>
        public static bool Find1(ThingDef d, Map map, out IntVec3 at)
        {
            var p = d.GetCompProperties<CompProperties_StudioNest>(); bool start = MapGenerator.mapBeingGenerated == map && MapGenerator.PlayerStartSpotValid; var spot = start ? MapGenerator.PlayerStartSpot : IntVec3.Invalid; var home = start ? null : map.areaManager?.Home;
            bool Ok(IntVec3 c) => p.place.Ok(c, map, d) && (!spot.IsValid || c.DistanceTo(spot) >= p.farFromYou) && (home == null || home.TrueCount == 0 || !home[c] && !GenRadial.RadialCellsAround(c, Mathf.Min(p.farFromYou, 25f), true).Any(x => x.InBounds(map) && home[x]));
            for (int i = 0; i < 800; i++) { at = new IntVec3(Rand.Range(1, map.Size.x - 1), 0, Rand.Range(1, map.Size.z - 1)); if (Ok(at)) return true; }
            foreach (var c in map.AllCells.InRandomOrder()) if (p.place.Ok(c, map, d) && Ok(c)) { at = c; return true; }
            at = IntVec3.Invalid; return false;
        }
        /// <summary>Its groups on a new map. Returns how many nests were put.</summary>
        public static int Fill(ThingDef d, Map map)
        {
            var p = d.GetCompProperties<CompProperties_StudioNest>(); if (p.onMap.max <= 0 || !p.place.BiomeOk(map) || !Rand.Chance(p.mapChance)) return 0; float k = map.Area / 62500f; int n = Mathf.Max(p.onMap.min > 0 ? 1 : 0, GenMath.RoundRandom(p.onMap.RandomInRange * k)), put = 0;
            for (int i = 0; i < n && put < p.mostOnMap; i++)
            {
                if (!Find1(d, map, out var at)) break; var f = FactionOf(p.owner); Put(d, at, map, f); put++; int more = p.together.RandomInRange - 1; for (int j = 0; j < more && put < p.mostOnMap; j++) if (CellFinder.TryFindRandomCellNear(at, map, 9, c => p.place.Ok(c, map, d) && !GenRadial.RadialDistinctThingsAround(c, map, 1.9f + d.size.x, true).Any(t => t.def == d), out var b)) { Put(d, b, map, f); put++; }
            }
            return put;
        }
        public static Thing Appear(ThingDef d, Map map)
        {
            if (!Find1(d, map, out var at)) return null; var p = d.GetCompProperties<CompProperties_StudioNest>(); var t = Put(d, at, map, FactionOf(p.owner));
            if (!p.saysNew.NullOrEmpty()) Verse.Find.LetterStack.ReceiveLetter(p.saysNew.Replace("{0}", t.LabelCap), (p.saysNewText ?? p.saysNew).Replace("{0}", t.Label), p.owner == NestOwner.Wild || p.owner == NestOwner.Player ? LetterDefOf.NeutralEvent : LetterDefOf.ThreatSmall, t); return t;
        }
    }
}
