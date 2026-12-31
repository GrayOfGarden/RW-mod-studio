// Studio Events: the real-game self tests of round V (StudioSelfTest.txt in the mod folder): pools and rolled items, the
// stand helpers and the new hit effects, turrets further, vehicles further, saddles and horse races.
// Each writes "[Studio Events] self test: ..." lines into the game's log. Compiled with the other files (namespace __NS__). MIT.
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
    static class VT
    {
        public static void Log(string s) => Verse.Log.Message("[Studio Events] self test: " + s);
        public static Map Map => Find.CurrentMap ?? Find.Maps.FirstOrDefault();
        public static Faction Enemy => Find.FactionManager.AllFactions.FirstOrDefault(f => !f.IsPlayer && f.HostileTo(Faction.OfPlayer) && f.def.humanlikeFaction && !f.temporary && !f.Hidden);
        public static IntVec3 Open(Map map, IntVec3 near, int r = 10) => CellFinder.RandomClosewalkCellNear(near, map, r, c => c.Standable(map) && c.GetFirstBuilding(map) == null);
        public static Pawn Dummy(Map map, IntVec3 at, int stun = 3000)
        {
            var f = Enemy; if (f == null) return null;
            var t = PawnGenerator.GeneratePawn(new PawnGenerationRequest(f.RandomPawnKind(), f));
            GenSpawn.Spawn(t, Open(map, at, 3), map);
            t.equipment?.DestroyAllEquipment();
            t.GetLord()?.RemovePawn(t);
            t.stances.stunner.StunFor(stun, null, false);
            return t;
        }
        /// <summary>A new colonist of its own for a test (so tests don't borrow each other's people).</summary>
        public static Pawn NewColonist(Map map, IntVec3 near)
        {
            var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, forceGenerateNewPawn: true, mustBeCapableOfViolence: true));
            GenSpawn.Spawn(p, Open(map, near, 6), map);
            return p;
        }
        public static Pawn FreeColonist(Map map, params Pawn[] not) => map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed && !p.Drafted && p.GetLord() == null && !not.Contains(p) && StudioMounts.MountOf(p) == null && StudioVehicles.Of(p) == null).OrderBy(p => p.thingIDNumber).LastOrDefault();
    }

    // ---- pools and rolled items ----
    public class StudioPoolTest : GameComponent
    {
        public static int picked, rolls;
        static readonly List<string> samples = new List<string>();
        public static void Rolled(CompStudioRoll c) { rolls++; }
        public StudioPoolTest(Game g) { }
        int at = -1, step; Pawn shooter, target; ThingWithComps gun;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            bool any = DefDatabase<StudioPoolDef>.AllDefsListForReading.Any() || DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasComp(typeof(CompStudioRoll)));
            at = SelfTest.On && any ? Find.TickManager.TicksGame + 900 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = VT.Map; if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: pools failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            if (step == 0)
            {
                foreach (var p in DefDatabase<StudioPoolDef>.AllDefsListForReading)
                    VT.Log("pool " + p.defName + " (" + p.entries.Count + " entries): " + string.Join(" | ", Enumerable.Range(0, 4).Select(_ => string.Join(", ", p.Roll().Select(x => x.Label)))));
                foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.HasComp(typeof(CompStudioRoll))))
                {
                    foreach (QualityCategory q in Enum.GetValues(typeof(QualityCategory)))
                    {
                        var t = (ThingWithComps)ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
                        t.TryGetComp<CompQuality>()?.SetQuality(q, ArtGenerationContext.Colony);
                        var c = t.TryGetComp<CompStudioRoll>();
                        var verb = t.def.Verbs?.FirstOrDefault();
                        VT.Log("rolled " + d.defName + " " + q + ": \"" + t.LabelCap + "\" - " + string.Join("; ", c.Lines()) + " | damage x" + t.GetStatValue(StatDefOf.RangedWeapon_DamageMultiplier).ToString("0.00") + ", cooldown " + t.GetStatValue(StatDefOf.RangedWeapon_Cooldown).ToString("0.00") + " s, value " + t.MarketValue.ToString("0") + (c.Look != null ? ", looks like " + c.Look.defName : "") + ", graphic " + (t.Graphic?.path ?? "?"));
                        if (q == QualityCategory.Legendary && gun == null && d.IsRangedWeapon) gun = t; else t.Destroy();
                    }
                }
                if (gun != null)
                {
                    shooter = VT.NewColonist(map, map.Center + new IntVec3(-30, 0, 20));
                    if (shooter != null)
                    {
                        shooter.equipment.DestroyAllEquipment();
                        shooter.equipment.AddEquipment(gun);
                        var v = shooter.equipment.PrimaryEq.PrimaryVerb;
                        if (v is Verb_StudioShoot vs) vs.Fix();
                        var rc = gun.TryGetComp<CompStudioRoll>(); rc.extraWords = new List<string> { "homing", "split:3" };
                        VT.Log("rolled gun in " + shooter.LabelShort + "'s hands: range " + v.EffectiveRange.ToString("0.0") + " (def " + v.verbProps.range + "), bullets per shot " + v.BurstShotCount + " (def " + v.verbProps.burstShotCount + "), verb " + v.GetType().Name);
                        target = VT.Dummy(map, shooter.Position + new IntVec3(0, 0, 8), 2400);
                        if (target != null) { shooter.drafter.Drafted = true; shooter.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.AttackStatic, target), JobTag.Misc); }
                    }
                }
                step = 1; at = Find.TickManager.TicksGame + 1500; return;
            }
            VT.Log("pools after 25 s: rolled items " + rolls + " times, rule picks " + picked + ", Studio bullets fired " + StudioArmoryTest.fired + ", homing turns " + StudioArmoryTest.homed + ", splits " + StudioArmoryTest.splits + (target != null ? ", the target " + (target.Dead ? "died" : "hurt " + target.health.hediffSet.hediffs.Count(h => h is Hediff_Injury) + " wounds") : ""));
            if (shooter != null && !shooter.Dead && shooter.drafter != null) shooter.drafter.Drafted = false;
            if (target != null && target.Spawned && !target.Dead) target.Destroy();
            at = -1;
        }
    }

    // ---- the stand helpers and the new hit effects ----
    public class StudioStandTest : GameComponent
    {
        public static int summoned, dismissed, pulledBack, attacks, shared, unseen, weapons, weaponsGone, killedRules;
        public StudioStandTest(Game g) { }
        int at = -1, step; Pawn user; HediffComp_StudioStand bond; List<Pawn> dummies = new List<Pawn>(); Thing wall; float userHurtBefore;
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On ? Find.TickManager.TicksGame + 2000 : -1; }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = VT.Map; if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: stands failed: " + e); at = -1; }
        }
        static float Hurt(Pawn p) => p.health.hediffSet.hediffs.OfType<Hediff_Injury>().Sum(h => h.Severity);
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                var hd = DefDatabase<HediffDef>.AllDefsListForReading.FirstOrDefault(h => h.comps != null && h.comps.Any(c => c is HediffCompProperties_StudioStand));
                user = VT.NewColonist(map, map.Center + new IntVec3(30, 0, -20));
                if (hd != null && user != null)
                {
                    var h = user.health.AddHediff(hd);
                    bond = (h as HediffWithComps)?.comps.OfType<HediffComp_StudioStand>().FirstOrDefault();
                    bond?.Summon();
                    VT.Log("stand: " + user.LabelShort + " got " + hd.defName + ", summoned " + (bond?.stand?.LabelShort ?? "nothing") + " (" + bond?.stand?.kindDef?.defName + ", control " + bond?.Props.control + ", range " + bond?.Props.range + ")");
                }
                else VT.Log("stand: no stand hediff in this mod or no colonist");
                // hit effects done by rules: turn into gold, a delayed bomb, a field, chain lightning, repair
                var src = user ?? VT.FreeColonist(map);
                if (src != null)
                {
                    var spot = VT.Open(map, src.Position + new IntVec3(12, 0, 0), 4);
                    for (int i = 0; i < 4; i++) { var d = VT.Dummy(map, spot, 4000); if (d != null) dummies.Add(d); }
                    var ctx = new EventContext { self = src, holder = src, map = map, cell = src.Position };
                    if (dummies.Count >= 4)
                    {
                        new Action_HitEffect { effects = { new StudioHitEffect { kind = HitKind.TurnInto, thing = ThingDefOf.Gold, count = 5, amount = 10f } } }.Do(ctx, dummies[0]);
                        new Action_HitEffect { effects = { new StudioHitEffect { kind = HitKind.Delayed, amount = 3f, then = new List<StudioHitEffect> { new StudioHitEffect { kind = HitKind.Explosion, radius = 1.5f, amount = 8f } } } } }.Do(ctx, dummies[1]);
                        new Action_HitEffect { effects = { new StudioHitEffect { kind = HitKind.Field, radius = 2.5f, amount = 6f, gas = "Fire", then = new List<StudioHitEffect> { new StudioHitEffect { kind = HitKind.Damage, damage = DamageDefOf.Burn, amount = 2f } } } } }.Do(ctx, dummies[2]);
                        new Action_HitEffect { effects = { new StudioHitEffect { kind = HitKind.Chain, count = 3, radius = 8f, amount = 6f } } }.Do(ctx, dummies[3]);
                    }
                    // a damaged wall, repaired
                    var wc = VT.Open(map, src.Position + new IntVec3(-6, 0, 0), 4);
                    wall = GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.WoodLog), wc, map);
                    wall.SetFaction(Faction.OfPlayer);
                    wall.HitPoints = wall.MaxHitPoints / 4;
                    new Action_HitEffect { effects = { new StudioHitEffect { kind = HitKind.Repair, amount = 0f, radius = 0f } } }.Do(ctx, wall);
                    // a weapon into the hands for a short while, a random small animal
                    var w = VT.FreeColonist(map, user);
                    if (w != null) new Action_SummonWeapon { weapon = DefDatabase<ThingDef>.GetNamedSilentFail("Gun_Revolver") ?? ThingDefOf.MeleeWeapon_Knife, hours = 0.15f }.Do(new EventContext { self = w, holder = w, map = map, cell = w.Position }, w);
                    var sum = new Action_Summon { pool = new StudioPool { entries = { new StudioPoolEntry { source = PoolSource.Animals, maxSize = 1.2f } } }, hours = 0.4f, count = new IntRange(2, 2) };
                    var before = map.mapPawns.AllPawnsSpawnedCount;
                    sum.Do(ctx, null);
                    VT.Log("summon from a pool (every animal up to size 1.2): " + (map.mapPawns.AllPawnsSpawnedCount - before) + " appeared");
                    VT.Log("hit effects by rules: turned into gold " + StudioArmoryTest.turned + " (gold on the map " + map.listerThings.ThingsOfDef(ThingDefOf.Gold).Sum(t => t.stackCount) + "), marks " + StudioArmoryTest.marked + ", fields " + StudioArmoryTest.fields + ", chain jumps " + StudioArmoryTest.chained + ", wall repaired " + (wall.HitPoints == wall.MaxHitPoints));
                }
                step = 1; at = now + 300; return;
            }
            if (step == 1)
            {
                if (bond?.stand != null && bond.stand.Spawned)
                {
                    // too far: it comes back; hurt: its user is hurt too; an enemy near: it attacks
                    var far = VT.Open(map, user.Position + new IntVec3(0, 0, -20), 4);
                    StudioHits.Move(bond.stand, far);
                    userHurtBefore = Hurt(user);
                    bond.stand.TakeDamage(new DamageInfo(DamageDefOf.Cut, 12f, 2f));
                    var foe = VT.Dummy(map, user.Position + new IntVec3(3, 0, 3), 600);
                    if (foe != null) dummies.Add(foe);
                }
                step = 2; at = now + 600; return;
            }
            if (step == 2)
            {
                if (bond?.stand != null)
                    VT.Log("stand after 10 s: pulled back " + pulledBack + ", " + user.LabelShort + " shared its damage " + shared + " time(s) (hurt " + userHurtBefore.ToString("0.0") + " -> " + Hurt(user).ToString("0.0") + "), attacks " + attacks + ", distance to user " + bond.stand.Position.DistanceTo(user.Position).ToString("0.0"));
                // "kills someone": the user kills an enemy; rules with this trigger run
                var victim = dummies.FirstOrDefault(d => d.Spawned && !d.Dead);
                var gift = bond?.parent.def;
                if (gift != null && victim != null) victim.health.AddHediff(gift);   // the template's rule: killing another gifted one
                if (user != null && victim != null) victim.Kill(new DamageInfo(DamageDefOf.Cut, 999f, 1f, -1f, user));
                bond?.Dismiss();
                step = 3; at = now + 600; return;
            }
            VT.Log("stands at the end: summoned " + summoned + ", dismissed " + dismissed + ", unseen by enemies " + unseen + ", \"kills someone\" rules run " + killedRules + "; weapons summoned " + weapons + ", vanished again " + weaponsGone + "; delayed marks burst " + StudioArmoryTest.burst + ", field seconds " + StudioArmoryTest.fieldTicks);
            foreach (var d in dummies) if (d.Spawned && !d.Dead) d.Destroy();
            if (wall != null && !wall.Destroyed) wall.Destroy();
            at = -1;
        }
    }

    // ---- turrets further ----
    public class StudioTurretTest : GameComponent
    {
        public static int overheats, upgrades;
        static readonly HashSet<int> seen = new HashSet<int>();
        public static void Seen(Building_StudioTurret t) { if (seen.Add(t.thingIDNumber)) VT.Log("turret " + t.def.defName + ": shoots at " + Building_StudioTurret.ModeLabel(t.mode) + (t.X.heatPerBurst > 0f ? ", heats " + t.X.heatPerBurst + " per burst up to " + t.X.maxHeat : "")); }
        public StudioTurretTest(Game g) { }
        int at = -1, step; Building_StudioTurret hot;
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.thingClass == typeof(Building_StudioTurret) || d.HasComp(typeof(CompStudioUpgrade))) ? Find.TickManager.TicksGame + 4200 : -1; }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = VT.Map; if (map == null) { at = -1; return; }
            if (step == 0)
            {
                // a turret that overheats, alone in a corner with four stunned enemies in front of it
                step = 1; at = Find.TickManager.TicksGame + 1800;
                try
                {
                    var hd = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => d.thingClass == typeof(Building_StudioTurret) && (d.GetModExtension<ModExtension_StudioTurret>()?.heatPerBurst ?? 0f) > 0f);
                    if (hd != null)
                    {
                        var c = VT.Open(map, new IntVec3(map.Size.x - 30, 0, 30), 6);
                        foreach (var z in GenAdj.OccupiedRect(c, Rot4.North, hd.size).ExpandedBy(1)) if (z.InBounds(map)) foreach (var th in z.GetThingList(map).Where(th => !(th is Pawn) && th.def.destroyable && !(th is Mote)).ToList()) th.Destroy();
                        hot = (Building_StudioTurret)GenSpawn.Spawn(ThingMaker.MakeThing(hd, GenStuff.DefaultStuffFor(hd)), c, map, Rot4.North);
                        hot.SetFaction(Faction.OfPlayer);
                        if (hot.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                        hot.TryGetComp<CompRefuelable>()?.Refuel(999f);
                        for (int i = 0; i < 4; i++) VT.Dummy(map, c + new IntVec3(-2 + i, 0, 10), 3000);
                        VT.Log("turret " + hd.defName + " placed alone with 4 enemies to see it overheat");
                    }
                }
                catch (Exception e) { Log.Error("[Studio Events] self test: turrets further failed: " + e); }
                return;
            }
            try
            {
                var ts = map.listerBuildings.allBuildingsColonist.OfType<Building_StudioTurret>().ToList();
                VT.Log("turrets further: " + ts.Count + " Studio turrets on the map, overheated " + overheats + " time(s)" + (hot != null && !hot.Destroyed ? " (the corner one: " + (hot.TryGetComp<CompRefuelable>()?.Fuel.ToString("0") ?? "-") + " ammo left)" : "") + "; " + string.Join(", ", ts.Select(t => t.def.defName + " heat " + (t.heat / Mathf.Max(1f, t.X.maxHeat)).ToStringPercent() + (t.overheated ? " (cooling)" : ""))));
                // a hunting turret: a wild animal at home becomes its target
                var hunter = ts.FirstOrDefault();
                if (hunter != null)
                {
                    var kind = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.defName == "Hare") ?? DefDatabase<PawnKindDef>.AllDefsListForReading.First(k => k.RaceProps.Animal);
                    var hare = (Pawn)GenSpawn.Spawn(PawnGenerator.GeneratePawn(kind, null), VT.Open(map, hunter.Position + new IntVec3(0, 0, 8), 3), map);
                    foreach (var c in GenRadial.RadialCellsAround(hare.Position, 3f, true)) if (c.InBounds(map)) map.areaManager.Home[c] = true;
                    hunter.mode = TurretMode.HuntWild;
                    var tg = hunter.TryFindNewTarget();
                    VT.Log("turret " + hunter.def.defName + " set to hunt: target " + (tg.Thing?.LabelShort ?? "none") + " (a wild " + hare.LabelShort + " at home)");
                    hunter.mode = TurretMode.OnlyMechs;
                    VT.Log("turret " + hunter.def.defName + " set to only mechanoids: target " + (hunter.TryFindNewTarget().Thing?.LabelShort ?? "none"));
                    hunter.mode = TurretMode.Enemies;
                    hare.Destroy();
                }
                // upgrades: the better building's blueprint goes over it
                foreach (var b in map.listerBuildings.allBuildingsColonist.Where(b => b.TryGetComp<CompStudioUpgrade>() != null).ToList().Take(2))
                {
                    var c = b.TryGetComp<CompStudioUpgrade>();
                    bool ok = c.Place();
                    VT.Log("upgrade " + b.def.defName + " -> " + c.Props.into?.defName + ": blueprint placed " + ok + " (" + string.Join(", ", b.Position.GetThingList(map).Select(t => t.def.defName)) + ")");
                }
            }
            catch (Exception e) { Log.Error("[Studio Events] self test: turrets further failed: " + e); }
            at = -1;
        }
    }

    // ---- vehicles further, saddles, horse races ----
    public class StudioVehicleExtrasTest : GameComponent
    {
        public static int honked, hitched, lightsOn, requests, garageRepairs, garageParts;
        public static float garageFuel;
        public StudioVehicleExtrasTest(Game g) { }
        int at = -1, step; Pawn driver; Apparel_StudioVehicle car, parked; StudioActivityDef race; Pawn ra, rb;
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On ? Find.TickManager.TicksGame + 5200 : -1; }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = VT.Map; if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: vehicles further failed: " + e); at = -1; }
        }
        static ModExtension_StudioVehicle X(ThingDef d) => d.GetModExtension<ModExtension_StudioVehicle>();
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                var vdefs = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => X(d) != null).ToList();
                var lit = vdefs.FirstOrDefault(d => X(d).lightRadius > 0f || X(d).hornRadius > 0f || X(d).canTow);
                driver = VT.NewColonist(map, map.Center + new IntVec3(-25, 0, -25));
                if (lit != null && driver != null)
                {
                    car = (Apparel_StudioVehicle)ThingMaker.MakeThing(lit, GenStuff.DefaultStuffFor(lit));
                    car.Fuel?.Refuel(car.Fuel.Props.fuelCapacity);
                    driver.apparel.Wear(car, false);
                    // the horn: two wild animals close by
                    var kind = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.defName == "Deer") ?? DefDatabase<PawnKindDef>.AllDefsListForReading.First(k => k.RaceProps.Animal);
                    for (int i = 0; i < 2; i++) GenSpawn.Spawn(PawnGenerator.GeneratePawn(kind, null), VT.Open(map, driver.Position, 4), map);
                    if (car.X.hornRadius > 0f) StudioVehicleExtras.Honk(car, driver);
                    // a trailer (or any parked vehicle) to tow
                    var tdef = vdefs.FirstOrDefault(d => X(d).trailer) ?? (car.X.towAny ? lit : null);
                    if (car.X.canTow && tdef != null)
                    {
                        var tr = (Apparel_StudioVehicle)GenSpawn.Spawn(ThingMaker.MakeThing(tdef, GenStuff.DefaultStuffFor(tdef)), VT.Open(map, driver.Position, 2), map);
                        float before = car.GetStatValue(StatDefOf.Mass);
                        StudioVehicleExtras.Hitch(car, tr);
                        VT.Log("towing: " + car.LabelShort + " hitched " + tr.LabelShort + ": " + (car.Towed == tr) + ", the driver can carry " + MassUtility.Capacity(driver).ToString("0") + " kg (trunk + trailer " + car.TrunkRoom.ToString("0") + ", Harmony part " + StudioVehicles.harmonyTrunks + "), speed " + driver.GetStatValue(StatDefOf.MoveSpeed).ToString("0.0"));
                    }
                    VT.Log("vehicles further: " + driver.LabelShort + " drives " + car.LabelShort + " (lights " + car.X.lightRadius + ", horn " + car.X.hornRadius + ", tows " + car.X.canTow + "), the horn scared " + honked + " animal(s)");
                }
                else VT.Log("vehicles further: no vehicle with lights / horn / towing in this mod");
                // a garage: a damaged parked vehicle with little fuel next to it
                var gdef = DefDatabase<ThingDef>.AllDefsListForReading.FirstOrDefault(d => d.HasModExtension<ModExtension_StudioGarage>());
                var pdef = vdefs.FirstOrDefault(d => !X(d).trailer && d.useHitPoints);
                if (gdef != null && pdef != null)
                {
                    var gc = VT.Open(map, new IntVec3(30, 0, map.Size.z - 30), 8);
                    foreach (var z in GenAdj.OccupiedRect(gc, Rot4.North, gdef.size).ExpandedBy(2)) if (z.InBounds(map)) foreach (var th in z.GetThingList(map).Where(th => !(th is Pawn) && th.def.destroyable && !(th is Mote)).ToList()) th.Destroy();
                    var g = GenSpawn.Spawn(ThingMaker.MakeThing(gdef, GenStuff.DefaultStuffFor(gdef)), gc, map, Rot4.North);
                    g.SetFaction(Faction.OfPlayer);
                    if (g.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                    g.TryGetComp<CompRefuelable>()?.Refuel(999f);
                    parked = (Apparel_StudioVehicle)GenSpawn.Spawn(ThingMaker.MakeThing(pdef, GenStuff.DefaultStuffFor(pdef)), gc + new IntVec3(0, 0, -(gdef.size.z / 2 + 1)), map);
                    parked.HitPoints = parked.MaxHitPoints / 3;
                    parked.Fuel?.ConsumeFuel(parked.Fuel.Fuel * 0.8f);
                    gdef.GetModExtension<ModExtension_StudioGarage>().partsPerDay = 2000f;   // the test: parts come back within seconds
                    var vk = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race?.HasComp(typeof(CompStudioVehicleParts)) == true);
                    if (vk != null) { var vp = (Pawn)GenSpawn.Spawn(PawnGenerator.GeneratePawn(vk, Faction.OfPlayer), gc + new IntVec3(gdef.size.x / 2 + 1, 0, 0), map); var pp = vp.TryGetComp<CompStudioVehicleParts>(); var steel = pp.Props.parts.FirstOrDefault()?.thing; if (steel != null) pp.missing[steel] = 2; }
                    VT.Log("garage " + gdef.defName + " placed; parked " + parked.LabelShort + " at " + parked.HitPoints + "/" + parked.MaxHitPoints + " hp, fuel " + (parked.Fuel?.Fuel.ToString("0") ?? "-"));
                }
                // a request incident
                var req = DefDatabase<IncidentDef>.AllDefsListForReading.FirstOrDefault(i => i.workerClass == typeof(IncidentWorker_StudioRequest));
                if (req != null)
                {
                    var parms = StorytellerUtility.DefaultParmsNow(req.category, map);
                    bool ok = req.Worker.CanFireNow(parms) && req.Worker.TryExecute(parms);
                    var s = Find.WorldObjects.Settlements.FirstOrDefault(x => x.GetComponent<TradeRequestComp>() is TradeRequestComp c && c.ActiveRequest);
                    VT.Log("request " + req.defName + ": fired " + ok + (s != null ? ", " + s.LabelCap + " asks for " + s.GetComponent<TradeRequestComp>().requestCount + " " + s.GetComponent<TradeRequestComp>().requestThingDef?.label : ""));
                }
                // saddles: put one on a mount
                var sdef = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.HasModExtension<ModExtension_StudioSaddle>()).OrderByDescending(d => d.GetModExtension<ModExtension_StudioSaddle>().statOffsets.Count).FirstOrDefault();
                var mount = map.mapPawns.SpawnedPawnsInFaction(Faction.OfPlayer).FirstOrDefault(a => a.RaceProps.Animal && StudioMounts.Comp(a) != null && sdef != null && sdef.GetModExtension<ModExtension_StudioSaddle>().Fits(a));
                if (sdef != null && mount == null)
                {
                    var mk = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race?.HasComp(typeof(CompStudioMount)) == true && k.RaceProps.Animal && sdef.GetModExtension<ModExtension_StudioSaddle>().Fits(PawnGenerator.GeneratePawn(k, Faction.OfPlayer)));
                    if (mk != null) mount = (Pawn)GenSpawn.Spawn(PawnGenerator.GeneratePawn(mk, Faction.OfPlayer), VT.Open(map, map.Center, 10), map);
                }
                if (sdef != null && mount != null)
                {
                    float sp = mount.GetStatValue(StatDefOf.MoveSpeed);
                    var armor = StatDefOf.ArmorRating_Sharp; float ar = mount.GetStatValue(armor);
                    StudioMountGear.PutOn(mount, ThingMaker.MakeThing(sdef, GenStuff.DefaultStuffFor(sdef)));
                    int nodes = StudioMounts.Comp(mount).CompRenderNodes()?.Count ?? 0;
                    VT.Log("saddle " + sdef.defName + " on " + mount.LabelShort + ": worn " + StudioMountGear.Gear(mount).Count() + ", picture nodes " + nodes + ", speed " + sp.ToString("0.00") + " -> " + mount.GetStatValue(StatDefOf.MoveSpeed).ToString("0.00") + ", sharp armour " + ar.ToStringPercent() + " -> " + mount.GetStatValue(armor).ToStringPercent());
                }
                // a horse race: two colonists, two mounts
                race = DefDatabase<StudioActivityDef>.AllDefsListForReading.FirstOrDefault(a => a.steps.Any(s => s.kind == ActivityStepKind.Race));
                if (race != null)
                {
                    ra = VT.NewColonist(map, map.Center + new IntVec3(25, 0, 25)); rb = VT.NewColonist(map, ra.Position);
                    var mk = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.race?.HasComp(typeof(CompStudioMount)) == true && k.RaceProps.Animal);
                    if (ra != null && rb != null && mk != null)
                    {
                        for (int i = 0; i < 2; i++) { var h = PawnGenerator.GeneratePawn(mk, Faction.OfPlayer); GenSpawn.Spawn(h, VT.Open(map, ra.Position, 3), map); if (h.training != null) foreach (var td in DefDatabase<TrainableDef>.AllDefs) if (h.training.CanAssignToTrain(td).Accepted) h.training.Train(td, ra, true); }
                        StudioActivities.Start(race, ra, rb, true);
                        VT.Log("horse race " + race.defName + ": " + ra.LabelShort + " and " + rb.LabelShort + " ordered to race (" + ra.CurJobDef?.defName + " / " + rb.CurJobDef?.defName + ")");
                    }
                }
                step = 1; at = now + 2500; return;
            }
            VT.Log("vehicles further after 40 s: lights turned on " + lightsOn + " time(s), hitched " + hitched + ", requests " + requests + ", garage repairs " + garageRepairs + " (parked now " + (parked != null ? parked.HitPoints + "/" + parked.MaxHitPoints + " hp" : "-") + "), garage fuel " + garageFuel.ToString("0.0") + ", garage parts " + garageParts + "; saddles put on " + StudioMountTest.saddled + ", saddle pictures " + StudioMountTest.saddleNodes + "; races won " + StudioActivityTest.races + (ra != null ? " (" + ra.LabelShort + " now " + ra.CurJobDef?.defName + ")" : ""));
            if (driver != null && car != null && driver.apparel.WornApparel.Contains(car)) car.Exit(driver);
            at = -1;
        }
    }

    // ---- Y1: a biome's own map shape and a Studio landmark, on a small map made for the test ----
    public class StudioBiomeGenTest : GameComponent
    {
        public StudioBiomeGenTest(Game g) { }
        int at = -1;
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On && DefDatabase<BiomeDef>.AllDefsListForReading.Any(b => b.HasModExtension<ModExtension_StudioBiomeGen>()) ? Find.TickManager.TicksGame + 6800 : -1; }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            at = -1;
            try { Run(); } catch (Exception e) { Log.Error("[Studio Events] self test: biome generation failed: " + e); }
        }
        void Run()
        {
            var biome = DefDatabase<BiomeDef>.AllDefsListForReading.First(b => b.HasModExtension<ModExtension_StudioBiomeGen>());
            var lm = DefDatabase<TileMutatorDef>.AllDefsListForReading.FirstOrDefault(m => m.HasModExtension<ModExtension_StudioLandmark>());
            var home = Find.AnyPlayerHomeMap; if (home == null) return;
            if (!TileFinder.TryFindPassableTileWithTraversalDistance(home.Tile, 2, 10, out PlanetTile t, x => !Find.WorldObjects.AnyWorldObjectAt(x))) { VT.Log("biome generation: no free tile near home"); return; }
            var tile = Find.WorldGrid[t];
            var oldBiome = tile.PrimaryBiome; var oldMut = tile.mutatorsNullable;
            tile.PrimaryBiome = biome;
            tile.mutatorsNullable = lm != null ? new List<TileMutatorDef> { lm } : null;
            int shapes = GenStep_StudioBiomeShape.runs, marks = TileMutatorWorker_Studio.runs;
            Map map = null;
            try
            {
                map = GetOrGenerateMapUtility.GetOrGenerateMap(t, new IntVec3(120, 1, 120), WorldObjectDefOf.Ambush);
                var terr = map.AllCells.GroupBy(c => c.GetTerrain(map).defName).OrderByDescending(g => g.Count()).Take(7).Select(g => g.Key + " " + (g.Count() * 100 / map.cellIndices.NumGridCells) + "%");
                int rock = map.AllCells.Count(c => c.GetEdifice(map)?.def.building?.isNaturalRock == true);
                var x = biome.GetModExtension<ModExtension_StudioBiomeGen>();
                VT.Log("biome generation: a 120x120 map of " + biome.defName + (lm != null ? " with the landmark " + lm.defName : "") + ": shape step ran " + (GenStep_StudioBiomeShape.runs - shapes) + ", landmark ran " + (TileMutatorWorker_Studio.runs - marks)
                    + "; mountains x" + x.mountains + ", shape " + x.shape + "; rock walls " + (rock * 100 / map.cellIndices.NumGridCells) + "% of the map; ground: " + string.Join(", ", terr) + "; plants " + map.listerThings.ThingsInGroup(ThingRequestGroup.Plant).Count);
            }
            finally
            {
                if (map != null) { var parent = map.Parent; Current.Game.DeinitAndRemoveMap(map, false); if (parent != null && !parent.Destroyed) parent.Destroy(); }
                tile.PrimaryBiome = oldBiome; tile.mutatorsNullable = oldMut;
            }
        }
    }
}
