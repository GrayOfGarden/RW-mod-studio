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
