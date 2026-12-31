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

