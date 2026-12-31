// Studio Events, part 21: VEHICLES ON THE ROAD - raiders arrive in them, caravans use them, colonists ride to far work.
//  - Enemies: each vehicle says the chance a raider arrives in it, the smallest raid strength, how many per raid and which
//    factions (empty = any hostile faction with the tech for it). Seats are filled with other raiders (a tank's mortar
//    crew), a mortar brings shells, the turret fires by itself. Whatever is left after the raid is yours.
//  - Caravans: a driver keeps the vehicle on the world map. The game's caravan speed bonus (CaravanBonusSpeedFactor) gets
//    the vehicle's speed while it has fuel; fuel is used per tile and refilled from the caravan's own fuel items;
//    passengers ride inside and eat from the caravan's food.
//  - Riding to far work: a colonist walking far takes a parked vehicle that is on the way (when riding is quicker),
//    rides there, parks it when they stop to work, and takes it again for the next long trip (home, for example).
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

namespace __NS__
{
    public class GameComponent_StudioVehicleRoads : GameComponent
    {
        List<int> seenLords = new List<int>();
        HashSet<Pawn> autoRiders = new HashSet<Pawn>();
        List<Pawn> tmpRiders;
        Dictionary<Pawn, int> still = new Dictionary<Pawn, int>();
        static List<ThingDef> enemyDefs, autoDefs;
        public static int raidersGiven, autoTaken, autoParked, caravanRefuels, caravanMeals, mountTaken;

        public GameComponent_StudioVehicleRoads(Game game) { }
        static ModExtension_StudioVehicle X(ThingDef d) => d.GetModExtension<ModExtension_StudioVehicle>();
        static void Defs()
        {
            if (enemyDefs != null) return;
            var all = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => X(d) != null && typeof(Apparel_StudioVehicle).IsAssignableFrom(d.thingClass)).ToList();
            enemyDefs = all.Where(d => X(d).enemyChance > 0f).ToList();
            autoDefs = all.Where(d => X(d).autoUse && !X(d).boat).ToList();
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref seenLords, "studioSeenLords", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.Saving) { autoRiders.RemoveWhere(p => p == null || p.Destroyed); tmpRiders = autoRiders.ToList(); }
            Scribe_Collections.Look(ref tmpRiders, "studioAutoRiders", LookMode.Reference);
            if (Scribe.mode == LoadSaveMode.PostLoadInit)
            {
                if (seenLords == null) seenLords = new List<int>();
                autoRiders = new HashSet<Pawn>((tmpRiders ?? new List<Pawn>()).Where(p => p != null));
            }
        }
        public override void GameComponentTick()
        {
            Defs();
            int now = Find.TickManager.TicksGame;
            try
            {
                if (now % 120 == 7 && enemyDefs.Count > 0) foreach (var m in Find.Maps) Raiders(m);
                if (now % 60 == 17 && autoDefs.Count > 0) foreach (var m in Find.Maps) AutoRide(m);
                if (now % 60 == 33) Caravans();
            }
            catch (Exception e) { Log.ErrorOnce("[Studio Events] vehicles on the road: " + e, 7714021); }
        }

        // ================================================= raiders in vehicles =================================================
        static bool IsRaid(LordJob j) => j is LordJob_AssaultColony || j is LordJob_AssaultThings || j is LordJob_StageThenAttack || j is LordJob_Siege;
        void Raiders(Map map)
        {
            foreach (var lord in map.lordManager.lords.ToList())
            {
                if (lord.faction == null || lord.faction.IsPlayer || !lord.faction.HostileTo(Faction.OfPlayer) || seenLords.Contains(lord.loadID)) continue;
                if (!lord.ownedPawns.Any(p => p.Spawned)) continue;   // drop pods still falling: look again later
                seenLords.Add(lord.loadID);
                if (seenLords.Count > 300) seenLords.RemoveAt(0);
                if (!IsRaid(lord.LordJob)) continue;
                var pool = lord.ownedPawns.Where(p => p.Spawned && !p.Downed && p.RaceProps.Humanlike && p.apparel != null && StudioVehicles.Of(p) == null).ToList();
                if (pool.Count == 0) continue;
                float points = StorytellerUtility.DefaultThreatPointsNow(map);
                foreach (var d in enemyDefs.InRandomOrder())
                {
                    var x = X(d);
                    if (points < x.enemyMinPoints) continue;
                    if (x.enemyFactions != null && x.enemyFactions.Count > 0) { if (!x.enemyFactions.Contains(lord.faction.def)) continue; }
                    else if (lord.faction.def.techLevel < x.enemyMinTech) continue;
                    int n = 0;
                    foreach (var p in pool.ToList())
                    {
                        if (n >= x.enemyMaxPerRaid || !pool.Contains(p)) continue;
                        if (!Rand.Chance(x.enemyChance)) continue;
                        if (Give(p, d, pool)) n++;
                    }
                    if (n > 0 && Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] raiders of " + lord.faction.Name + " arrive with " + n + " " + d.defName + " (raid strength " + points.ToString("F0") + ")");
                }
                GiveMounts(lord, pool, points, map, false);
            }
        }
        static List<PawnKindDef> mountKinds;
        /// <summary>Raiders arrive on mounts (a creature of the mount kinds, of their faction, under them).</summary>
        public static int GiveMounts(Lord lord, List<Pawn> pool, float points, Map map, bool forceOne)
        {
            mountKinds ??= DefDatabase<PawnKindDef>.AllDefsListForReading.Where(k => k.race?.GetCompProperties<CompProperties_StudioMount>() is CompProperties_StudioMount m && m.enemyChance > 0f).GroupBy(k => k.race).Select(g => g.First()).ToList();
            int given = 0;
            foreach (var kind in mountKinds.InRandomOrder())
            {
                var x = kind.race.GetCompProperties<CompProperties_StudioMount>();
                if (points < x.enemyMinPoints && !forceOne) continue;
                if (x.enemyFactions != null && x.enemyFactions.Count > 0) { if (!x.enemyFactions.Contains(lord.faction.def)) continue; }
                else if (lord.faction.def.techLevel < x.enemyMinTech) continue;
                int n = 0;
                foreach (var p in pool.Where(q => q.Spawned && !q.Downed && q.RaceProps.Humanlike && StudioVehicles.Of(q) == null && StudioMounts.MountOf(q) == null).ToList())
                {
                    if (n >= x.enemyMaxPerRaid || (!Rand.Chance(x.enemyChance) && !(forceOne && n == 0))) continue;
                    var m = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, lord.faction));
                    GenSpawn.Spawn(m, p.Position, map);
                    StudioMounts.Mount(p, m);
                    pool.Remove(p); n++; given++;
                }
                if (n > 0 && Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] raiders of " + lord.faction.Name + " arrive on " + n + " " + kind.race.defName);
            }
            return given;
        }
        /// <summary>The raider drives it; other raiders fill the seats it needs (crew), a mortar brings shells.</summary>
        public static bool Give(Pawn p, ThingDef d, List<Pawn> pool)
        {
            var x = X(d);
            if (!ApparelUtility.HasPartsToWear(p, d)) return false;
            var v = (Apparel_StudioVehicle)ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
            p.apparel.Wear(v, false, true);
            if (StudioVehicles.Of(p) != v) { if (!v.Destroyed) v.Destroy(); return false; }
            v.Fuel?.Refuel(v.Fuel.Props.fuelCapacity);
            v.autoFire = true;
            pool?.Remove(p);
            int fill = Mathf.Min(x.seats, Mathf.Max(x.crewToFire - 1, x.enemyPassengers));
            if (pool != null)
                foreach (var q in pool.Where(q => q.Spawned && !q.Downed).Take(fill).ToList())
                {
                    v.TakeCrew(q);
                    pool.Remove(q);
                }
            if (x.mortar && x.enemyShells > 0)
            {
                var shell = DefDatabase<ThingDef>.GetNamedSilentFail("Shell_HighExplosive");
                if (shell != null) { var s = ThingMaker.MakeThing(shell); s.stackCount = Mathf.Min(x.enemyShells, shell.stackLimit); v.cargo.TryAdd(s); }
            }
            raidersGiven++;
            return true;
        }

        // ================================================ riding to far work ================================================
        void AutoRide(Map map)
        {
            foreach (var p in map.mapPawns.FreeColonistsSpawned.ToList())
            {
                var worn = StudioVehicles.Of(p);
                if (worn != null) { ParkWhenThere(p, worn); continue; }
                var mount = StudioMounts.MountOf(p);
                if (mount != null) { GetOffWhenThere(p, mount); continue; }
                if (p.CurJobDef == JobDefOf.Wear || p.CurJobDef == StudioMounts.MountJob) continue;   // on the way to what they took
                autoRiders.Remove(p);
                if (p.Drafted || p.Downed || p.InMentalState || p.carryTracker?.CarriedThing != null || p.pather == null || !p.pather.Moving || p.GetLord() != null) continue;
                var job = p.CurJob;
                if (job == null || job.def == JobDefOf.Wear || job.def == JobDefOf.RemoveApparel || job.def.driverClass == typeof(JobDriver_StudioBoard) || job.def.driverClass == typeof(JobDriver_StudioLoadVehicle)) continue;
                if (!p.pather.Destination.IsValid) continue;
                var dest = p.pather.Destination.Cell;
                float far = p.Position.DistanceTo(dest);
                float walk = Mathf.Max(0.5f, p.GetStatValue(StatDefOf.MoveSpeed));
                Apparel_StudioVehicle best = null; float bestT = far / walk * 0.8f;
                foreach (var d in autoDefs)
                {
                    var x = X(d);
                    if (far < x.autoMinCells) continue;
                    foreach (var t in map.listerThings.ThingsOfDef(d))
                    {
                        if (!(t is Apparel_StudioVehicle v) || !v.Spawned || v.Afloat || !v.HasFuel || v.X.trailer || v.IsForbidden(p) || v.IsBurning()) continue;
                        if (v.def.useHitPoints && v.HitPoints < v.MaxHitPoints * 0.3f) continue;
                        float toV = p.Position.DistanceTo(v.Position);
                        if (toV > x.autoMaxWalk) continue;
                        // walking to it + riding from it must be clearly quicker than walking all the way
                        float tRide = toV / walk + v.Position.DistanceTo(dest) / Mathf.Max(0.5f, v.Speed(p, walk)) + 2f;
                        if (tRide < bestT && p.CanReserve(v) && p.CanReach(v, PathEndMode.Touch, Danger.Some)) { best = v; bestT = tRide; }
                    }
                }
                // mounts: a free rideable creature of theirs on the way
                Pawn bestMount = null;
                if (StudioMounts.MountJob != null)
                    foreach (var a in map.mapPawns.SpawnedPawnsInFaction(p.Faction))
                    {
                        var mc = StudioMounts.Comp(a);
                        bool mine = StudioMountWait.IsWaitingFor(a, p);   // the mount that waited for them
                        if (mc == null || !mc.Props.autoUse || far < mc.Props.autoMinCells || StudioMounts.RiderOf(a) != null || (!mine && !Free(a))) continue;
                        float toA = p.Position.DistanceTo(a.Position);
                        if (toA > mc.Props.autoMaxWalk || !StudioMounts.CanRide(p, a, out _)) continue;
                        float sp = mc.Props.speed > 0f ? mc.Props.speed : a.GetStatValue(StatDefOf.MoveSpeed) * mc.Props.speedFactor;
                        float tRide = (toA / walk + a.Position.DistanceTo(dest) / Mathf.Max(0.5f, sp) + 2f) * (mine ? 0.7f : 1f);
                        if (tRide < bestT && p.CanReserve(a) && p.CanReach(a, PathEndMode.Touch, Danger.Some)) { bestMount = a; bestT = tRide; }
                    }
                if (bestMount != null)
                {
                    p.jobs.StartJob(JobMaker.MakeJob(StudioMounts.MountJob, bestMount), JobCondition.InterruptForced, null, resumeCurJobAfterwards: true);
                    autoRiders.Add(p); still[p] = 0; mountTaken++;
                    if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] " + p.LabelShort + " rides " + bestMount.LabelShort + " to go " + far.ToString("F0") + " cells");
                    continue;
                }
                if (best == null) continue;
                var wear = JobMaker.MakeJob(JobDefOf.Wear, best);
                p.jobs.StartJob(wear, JobCondition.InterruptForced, null, resumeCurJobAfterwards: true);
                autoRiders.Add(p);
                still[p] = 0;
                autoTaken++;
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] " + p.LabelShort + " takes " + best.LabelShort + " to go " + far.ToString("F0") + " cells (riding " + bestT.ToString("F0") + " s instead of walking " + (far / walk).ToString("F0") + " s)");
            }
        }
        /// <summary>A creature that can be taken now (awake, fed, rested, not busy with something of its own).</summary>
        static bool Free(Pawn a)
        {
            if (a.Dead || a.Downed || !a.Awake() || a.InMentalState || a.IsBurning() || a.roping?.IsRopedByPawn == true) return false;
            if (a.needs?.food != null && a.needs.food.CurLevelPercentage < 0.25f) return false;
            if (a.needs?.rest != null && a.needs.rest.CurLevelPercentage < 0.2f) return false;
            var j = a.CurJobDef;
            return j == null || j == JobDefOf.Wait || j == JobDefOf.Wait_Wander || j == JobDefOf.GotoWander || j == JobDefOf.Wait_MaintainPosture || j.defName == "Idle" || j.casualInterruptible;
        }
        /// <summary>A colonist who took a mount by themselves gets off when they stop to work (except the jobs it keeps riding for).</summary>
        void GetOffWhenThere(Pawn p, Pawn mount)
        {
            if (!autoRiders.Contains(p)) return;
            if (p.Drafted) { autoRiders.Remove(p); return; }
            var mc = StudioMounts.Comp(mount);
            if (StudioRideRules.Keeps(p, mc?.Props.keepFor)) { still[p] = 0; return; }
            if (p.pather != null && p.pather.Moving)
            {
                still[p] = 0;
                // T2: not into "no vehicles or mounts"
                if (StudioRideRules.NoVehicles(p.pather.nextCell, p.Map) && !StudioRideRules.NoVehicles(p.Position, p.Map)) { StudioMounts.Dismount(p, "no mounts past here", true); autoRiders.Remove(p); if (Prefs.DevMode && SelfTest.On) StudioVehicleRoadTest.edgeParks++; return; }
                // the parking place near where they go
                var mc2 = StudioMounts.C;
                if (mc2 != null && !mc2.parkAt.ContainsKey(p) && p.pather.Destination.IsValid && p.Position.DistanceTo(p.pather.Destination.Cell) < 30f)
                {
                    var pk = StudioRideRules.ParkingNear(p.Map, p.pather.Destination.Cell, p);
                    if (pk.IsValid && pk != p.pather.Destination.Cell && pk.DistanceTo(p.Position) > 2f) { mc2.parkAt[p] = pk; mc2.resumeTo[p] = p.pather.Destination.Cell; p.pather.StartPath(pk, PathEndMode.OnCell); }
                }
                return;
            }
            int s = (still.TryGetValue(p, out int k) ? k : 0) + 60;
            still[p] = s;
            if (s < 120) return;
            StudioMounts.Dismount(p, "stopped to work", true);
            autoRiders.Remove(p);
            autoParked++;
        }
        /// <summary>A colonist who took a vehicle by themselves parks it once they stop to work.</summary>
        void ParkWhenThere(Pawn p, Apparel_StudioVehicle v)
        {
            if (!autoRiders.Contains(p)) return;
            if (p.Drafted) { autoRiders.Remove(p); return; }   // the player drives now
            if (StudioRideRules.Keeps(p, v.X.keepFor)) { still[p] = 0; return; }   // T3: battle, hunting, fleeing, hauling, penning
            // T2: a parking place near where they go: drive there first, leave it, walk on
            if (p.pather != null && p.pather.Moving && !v.parkAt.IsValid && p.pather.Destination.IsValid && p.Position.DistanceTo(p.pather.Destination.Cell) < 30f)
            {
                var pk = StudioRideRules.ParkingNear(p.Map, p.pather.Destination.Cell, p);
                if (pk.IsValid && pk != p.pather.Destination.Cell && pk.DistanceTo(p.Position) > 2f)
                {
                    v.parkAt = pk; v.resumeTo = p.pather.Destination.Cell;
                    p.pather.StartPath(pk, PathEndMode.OnCell);
                    if (Prefs.DevMode && SelfTest.On) StudioVehicleRoadTest.parkingUsed++;
                    return;
                }
            }
            if (p.pather != null && p.pather.Moving) { still[p] = 0; return; }
            if (p.CurJobDef == JobDefOf.Wear) return;
            int s = (still.TryGetValue(p, out int k) ? k : 0) + 60;
            still[p] = s;
            if (s < 120) return;
            v.Park(p);
            autoRiders.Remove(p);
            autoParked++;
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] " + p.LabelShort + " parks " + v.LabelShort + " to work at " + p.Position);
        }

        // ===================================================== caravans =====================================================
        void Caravans()
        {
            foreach (var c in Find.WorldObjects.Caravans)
            {
                if (c.Faction != Faction.OfPlayer) continue;
                bool moving = c.pather != null && c.pather.MovingNow;
                foreach (var p in c.PawnsListForReading.ToList())
                {
                    var v = StudioVehicles.Of(p);
                    if (v == null) continue;
                    foreach (var q in v.Passengers.ToList()) CareFor(c, q);
                    var f = v.Fuel;
                    if (f == null) continue;
                    if (moving) { f.ConsumeFuel(v.X.FuelPerTile * 60f / Mathf.Max(1, c.TicksPerMove)); StudioVehicleRoadTest.caravanFuelUsed += v.X.FuelPerTile * 60f / Mathf.Max(1, c.TicksPerMove); }
                    if (f.Fuel < f.Props.fuelCapacity * 0.3f) RefuelFrom(c, v);
                }
            }
        }
        static void RefuelFrom(Caravan c, Apparel_StudioVehicle v)
        {
            foreach (var t in CaravanInventoryUtility.AllInventoryItems(c).ToList())
            {
                if (v.Fuel.IsFull) return;
                if (t.Destroyed || !StudioFuel.Allows(v, t)) continue;
                int n = Mathf.Min(t.stackCount, StudioFuel.CountToFill(v, t));
                if (n <= 0) continue;
                StudioFuel.Refuel(v, t, n);
                caravanRefuels++;
            }
        }
        /// <summary>Passengers inside a vehicle are not caravan members: they eat from its food and sleep when it rests.</summary>
        static void CareFor(Caravan c, Pawn q)
        {
            if (q.Dead) return;
            var food = q.needs?.food;
            if (food != null && food.CurLevelPercentage < 0.3f && CaravanInventoryUtility.TryGetBestFood(c, q, out Thing meal, out Pawn _))
            {
                float got = meal.Ingested(q, food.NutritionWanted);
                food.CurLevel += got;
                caravanMeals++;
            }
            var rest = q.needs?.rest;
            if (rest != null && c.NightResting) rest.CurLevel = Mathf.Min(1f, rest.CurLevel + 0.0025f);
        }
    }

    /// <summary>The caravan speed bonus of a driver (the game averages the bonus of those who have one).</summary>
    public class StatPart_StudioVehicleCaravan : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (req.Thing is Pawn p && StudioVehicles.Of(p) is Apparel_StudioVehicle v && v.HasFuel) val = Mathf.Max(val, v.X.CaravanFactor);
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (req.Thing is Pawn p && StudioVehicles.Of(p) is Apparel_StudioVehicle v && v.HasFuel && v.X.CaravanFactor > 1f) return "driving " + v.LabelShort + ": x" + v.X.CaravanFactor.ToString("0.##");
            return null;
        }
    }

    // ---- self test (StudioSelfTest.txt): a raid arrives in vehicles, a colonist rides to far work, a caravan drives ----
    public class StudioVehicleRoadTest : GameComponent
    {
        public static float caravanFuelUsed;
        public static int edgeParks, parkingUsed, rams;
        public StudioVehicleRoadTest(Game game) { }
        int at = -1, step;
        int waits;
        Pawn walker; IntVec3 far; Caravan caravan; Apparel_StudioVehicle cv; float cvFuel; int cvTicksWalk, cvTicksRide;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioVehicle>()) ? Find.TickManager.TicksGame + 4000 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: vehicles on the road failed: " + e); at = -1; }
        }
        static ThingDef Pick(Func<ModExtension_StudioVehicle, bool> f) => DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => d.GetModExtension<ModExtension_StudioVehicle>() is ModExtension_StudioVehicle x && typeof(Apparel_StudioVehicle).IsAssignableFrom(d.thingClass) && f(x));
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                // 2. riding to far work: a parked vehicle next to a colonist, a far cell to go to
                var ad = Pick(x => x.autoUse && !x.boat);
                walker = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(p => !p.Downed && StudioVehicles.Of(p) == null && p.GetLord() == null && !p.apparel.WornApparel.Any(a => a is Apparel_StudioWearable) && p.health.capacities.CapableOf(PawnCapacityDefOf.Moving));
                if (ad != null && walker != null)
                {
                    var v = (Apparel_StudioVehicle)ThingMaker.MakeThing(ad, GenStuff.DefaultStuffFor(ad));
                    v.Fuel?.Refuel(v.Fuel.Props.fuelCapacity);
                    GenPlace.TryPlaceThing(v, walker.Position, map, ThingPlaceMode.Near);
                    far = CellFinder.RandomClosewalkCellNear(walker.Position, map, 70, c => c.DistanceTo(walker.Position) > 50 && walker.CanReach(c, PathEndMode.OnCell, Danger.Deadly));
                    walker.drafter.Drafted = false;
                    // T2: "no vehicles" all around the place (they walk the last cells) and a parking place near it
                    var nv = StudioAreas.NoVehicles(map); var pk = StudioAreas.Parking(map);
                    if (nv != null && pk != null)
                    {
                        foreach (var c in GenRadial.RadialCellsAround(far, 5f, true)) if (c.InBounds(map)) nv[c] = true;
                        var spot = GenRadial.RadialCellsAround(far, 11f, false).Where(c => c.InBounds(map) && c.DistanceTo(far) > 8f && c.Standable(map) && walker.CanReach(c, PathEndMode.OnCell, Danger.Deadly)).OrderBy(c => c.DistanceTo(walker.Position)).FirstOrDefault();
                        if (spot.IsValid) foreach (var c in GenRadial.RadialCellsAround(spot, 1.5f, true)) if (c.InBounds(map)) pk[c] = true;
                        Log.Message("[Studio Events] self test: areas: no vehicles " + nv.TrueCount + " cells around the place, parking " + pk.TrueCount + " cells at " + spot);
                    }
                    walker.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, far), JobTag.Misc);
                    Log.Message("[Studio Events] self test: " + walker.LabelShort + " is sent " + walker.Position.DistanceTo(far).ToString("F0") + " cells away; " + v.def.defName + " is parked next to them");
                }
                step = 1; at = now + 1500; return;
            }
            if (step == 1)
            {
                // caravans rest at night: wait for the day (a line now and then keeps the log going)
                if (RimWorld.Planet.CaravanNightRestUtility.RestingNowAt(map.Tile) && waits++ < 30) { Log.Message("[Studio Events] self test: caravan test waits for the day (" + GenLocalDate.HourOfDay(map) + " h)"); at = now + 800; return; }
                // 1. a raid: hostile pawns with an assault lord; the component gives them vehicles
                var enemy = Find.FactionManager.AllFactions.FirstOrDefault(f => !f.IsPlayer && f.HostileTo(Faction.OfPlayer) && f.def.humanlikeFaction && f.def.techLevel >= TechLevel.Industrial && !f.temporary && !f.Hidden);
                var ed = Pick(x => x.enemyChance > 0f);
                if (enemy != null && ed != null)
                {
                    // the game's own raid (walking in from the edge)
                    var before = new HashSet<Lord>(map.lordManager.lords);
                    var parms = new IncidentParms { target = map, faction = enemy, points = 800f, forced = true, raidStrategy = RaidStrategyDefOf.ImmediateAttack, raidArrivalMode = PawnsArrivalModeDefOf.EdgeWalkIn };
                    bool ok = IncidentDefOf.RaidEnemy.Worker.TryExecute(parms);
                    var lord = map.lordManager.lords.FirstOrDefault(l => !before.Contains(l) && l.faction == enemy);
                    var raiders = lord?.ownedPawns.ToList() ?? new List<Pawn>();
                    Log.Message("[Studio Events] self test: the game's raid of " + enemy.Name + " started " + ok + ", " + raiders.Count + " raiders");
                    // the test makes sure: every enemy vehicle gets one raider at least (the chance is the mod's own)
                    var pool = raiders.Where(r => r.RaceProps.Humanlike && r.Spawned && StudioVehicles.Of(r) == null).ToList();
                    foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.GetModExtension<ModExtension_StudioVehicle>()?.enemyChance > 0f && typeof(Apparel_StudioVehicle).IsAssignableFrom(d.thingClass)))
                        foreach (var r in pool.ToList()) if (pool.Contains(r) && GameComponent_StudioVehicleRoads.Give(r, d, pool)) break;
                    if (lord != null) GameComponent_StudioVehicleRoads.GiveMounts(lord, pool, 800f, map, true);
                    Log.Message("[Studio Events] self test: raid of " + enemy.Name + " (" + raiders.Count + " raiders): " + string.Join(", ", raiders.Select(r => r.LabelShort + (StudioVehicles.Of(r) is Apparel_StudioVehicle v ? " drives " + v.def.defName + " (crew " + v.Crew + ", shells " + v.ShellsHere().Values.Sum() + ")" : r.Spawned ? " walks" : " rides inside"))));
                }
                Log.Message("[Studio Events] self test: riding to far work: taken " + GameComponent_StudioVehicleRoads.autoTaken + ", parked " + GameComponent_StudioVehicleRoads.autoParked + (walker != null ? ", " + walker.LabelShort + " is " + walker.Position.DistanceTo(far).ToString("F0") + " cells from the place, driving " + (StudioVehicles.Of(walker)?.def.defName ?? "nothing") : ""));
                // 3. a caravan: a colonist with a fuelled vehicle and chemfuel in the bags
                var cd = Pick(x => !x.boat && x.CaravanFactor > 1f);
                var p = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(c => !c.Downed && c != walker && c.GetLord() == null && !c.apparel.WornApparel.Any(a => a is Apparel_StudioWearable) && c.health.capacities.CapableOf(PawnCapacityDefOf.Moving) && !c.health.hediffSet.hediffs.Any(h => h is Hediff_MissingPart));
                if (cd != null && p != null)
                {
                    p.jobs?.StopAll();
                    var old = StudioVehicles.Of(p); if (old != null) old.Exit(p);
                    cvTicksWalk = CaravanTicksPerMoveUtility.GetTicksPerMove(new List<Pawn> { p }, 30f, 100f);   // the same load both times
                    float bonusWalk = p.GetStatValue(StatDefOf.CaravanBonusSpeedFactor, true, -1);
                    if (p.needs?.rest != null) p.needs.rest.CurLevel = 1f;
                    cv = (Apparel_StudioVehicle)ThingMaker.MakeThing(cd, GenStuff.DefaultStuffFor(cd));
                    p.apparel.Wear(cv, false);
                    cv.Fuel?.Refuel(cv.Fuel.Props.fuelCapacity);
                    if (cv.Fuel != null) cv.Fuel.ConsumeFuel(cv.Fuel.Fuel * 0.75f);
                    cvFuel = cv.Fuel?.Fuel ?? 0f;
                    var fuelItem = StudioFuel.Of(cd)?.sources.FirstOrDefault()?.thing ?? ThingDefOf.Chemfuel;
                    var bag = ThingMaker.MakeThing(fuelItem); bag.stackCount = Mathf.Min(fuelItem.stackLimit, 30); p.inventory.innerContainer.TryAdd(bag);
                    p.DeSpawnOrDeselect();
                    caravan = CaravanMaker.MakeCaravan(new List<Pawn> { p }, Faction.OfPlayer, map.Tile, true);
                    float bonusRide = p.GetStatValue(StatDefOf.CaravanBonusSpeedFactor, true, -1);
                    cvTicksRide = CaravanTicksPerMoveUtility.GetTicksPerMove(new List<Pawn> { p }, 30f, 100f);
                    Log.Message("[Studio Events] self test: caravan speed bonus walking " + bonusWalk.ToString("F2") + ", driving " + bonusRide.ToString("F2") + " (" + cd.defName + " gives x" + cv.X.CaravanFactor.ToString("F2") + ", fuel " + (cv.Fuel?.Fuel ?? 0f).ToString("F1") + ")");
                    if (TileFinder.TryFindPassableTileWithTraversalDistance(map.Tile, 4, 10, out PlanetTile dest)) caravan.pather.StartPath(dest, null, true);
                    Log.Message("[Studio Events] self test: caravan with " + cd.defName + ": ticks per tile walking " + cvTicksWalk + ", driving " + cvTicksRide + ", fuel " + cvFuel.ToString("F1") + " (+" + bag.stackCount + " " + fuelItem.defName + " in the bags), mass " + caravan.MassUsage.ToString("F0") + "/" + caravan.MassCapacity.ToString("F0") + " kg, has a destination " + caravan.pather.Moving + ", moving now " + caravan.pather.MovingNow + ", resting for the night " + caravan.NightResting);
                }
                step = 2; at = now + 2500; return;
            }
            if (caravan != null && cv != null) Log.Message("[Studio Events] self test: caravan after 2 hours: fuel used " + caravanFuelUsed.ToString("F2") + ", refuels from the bags " + GameComponent_StudioVehicleRoads.caravanRefuels + ", fuel now " + (cv.Fuel?.Fuel ?? 0f).ToString("F1") + ", still driving " + (caravan.PawnsListForReading.Any(p => StudioVehicles.Of(p) == cv)));
            Log.Message("[Studio Events] self test: raiders given vehicles " + GameComponent_StudioVehicleRoads.raidersGiven + "; riding to far work: taken " + GameComponent_StudioVehicleRoads.autoTaken + ", parked " + GameComponent_StudioVehicleRoads.autoParked + ", mounts taken " + GameComponent_StudioVehicleRoads.mountTaken + " (waited for their riders " + StudioMountTest.waited + "); areas: parked at a no-vehicles edge " + edgeParks + ", used the parking " + parkingUsed + "; rams " + rams);
            at = -1;
        }
    }
}
