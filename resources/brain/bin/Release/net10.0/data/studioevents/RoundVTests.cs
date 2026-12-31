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

