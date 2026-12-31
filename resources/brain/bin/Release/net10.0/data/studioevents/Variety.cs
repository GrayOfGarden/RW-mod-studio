// Studio Events, part 33: EVERY PERSON OF A RACE A BIT DIFFERENT.
// A gene (geneClass Gene_StudioVariety) that sits last in a xenotype's list: the moment a person of that people is made,
// it rolls some more genes from a pool (Pools.cs: weights, tags, "goes with", "never with") and gives them. Babies don't
// roll: they inherit what their parents really have. With `keepPoints` it rolls several hands and keeps the one whose
// metabolism cost is closest to 0, so no one is simply better than the others.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class ModExtension_StudioVariety : DefModExtension
    {
        public StudioPool pool = new StudioPool();   // what one person may get (picks = how many)
        public bool keepPoints = true;               // good and bad ones even out
        public bool babies = false;                  // newborns roll too
        public override IEnumerable<string> ConfigErrors() { if (pool == null || pool.Empty) yield return "ModExtension_StudioVariety: the pool is empty"; }
    }

    public class Gene_StudioVariety : Gene
    {
        bool done;
        [ThreadStatic] static bool busy;
        public override void PostAdd()
        {
            base.PostAdd();
            if (done || busy || pawn?.genes == null) return;
            done = true;
            var x = def.GetModExtension<ModExtension_StudioVariety>();
            if (x?.pool == null || x.pool.Empty) return;
            if (!x.babies && pawn.ageTracker != null && pawn.ageTracker.AgeBiologicalTicks < 60000) return;
            busy = true;
            try { Give(x); }
            catch (Exception e) { Log.WarningOnce("[Studio Events] " + def.defName + ": " + e.Message, def.shortHash ^ 48211); }
            finally { busy = false; }
        }
        void Give(ModExtension_StudioVariety x)
        {
            bool xeno = pawn.genes.IsXenogene(this);
            int want = x.pool.Picks.RandomInRange;
            List<GeneDef> best = null; int bestOff = int.MaxValue;
            for (int hand = 0; hand < (x.keepPoints ? 24 : 1); hand++)
            {
                var got = new List<GeneDef>();
                // a few more than wanted: some may not fit with the fixed genes of the people
                foreach (var pk in x.pool.Roll(want + 3))
                {
                    if (got.Count >= want) break;
                    if (!(pk.def is GeneDef g) || got.Any(o => o.ConflictsWith(g))) continue;
                    if (pawn.genes.GenesListForReading.Any(o => o.def == g || (!o.def.randomChosen && o.def.ConflictsWith(g)))) continue;
                    if (g.prerequisite != null && !got.Contains(g.prerequisite) && !pawn.genes.HasActiveGene(g.prerequisite)) continue;
                    got.Add(g);
                }
                int off = Mathf.Abs(got.Sum(g => g.biostatMet)) + (want - got.Count) * 3;
                if (off < bestOff) { best = got; bestOff = off; }
                if (bestOff == 0) break;
            }
            if (best == null) return;
            foreach (var g in best) pawn.genes.AddGene(g, xeno);
            StudioVarietyTest.given[string.Join("+", best.Select(g => g.defName).OrderBy(s => s))] = StudioVarietyTest.given.TryGetValue(string.Join("+", best.Select(g => g.defName).OrderBy(s => s)), out var n) ? n + 1 : 1;
        }
        public override void ExposeData() { base.ExposeData(); Scribe_Values.Look(ref done, "studioVarietyDone", true); }
    }

    /// <summary>Test runs: makes 12 people of every xenotype with a variety gene and says how different they came out.</summary>
    public class StudioVarietyTest : GameComponent
    {
        public static readonly Dictionary<string, int> given = new Dictionary<string, int>();
        int at = -1;
        public StudioVarietyTest(Game g) { }
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            bool any = ModsConfig.BiotechActive && DefDatabase<GeneDef>.AllDefsListForReading.Any(g => g.HasModExtension<ModExtension_StudioVariety>());
            at = SelfTest.On && any ? Find.TickManager.TicksGame + 60 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            at = -1;
            foreach (var xt in DefDatabase<XenotypeDef>.AllDefsListForReading.Where(x => x.genes.Any(g => g.HasModExtension<ModExtension_StudioVariety>())))
            {
                given.Clear();
                var hands = new List<string>(); int cost = 0;
                for (int i = 0; i < 12; i++)
                {
                    var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, PawnGenerationContext.NonPlayer, forceGenerateNewPawn: true, forcedXenotype: xt));
                    var extra = p.genes.GenesListForReading.Select(g => g.def).Where(g => !xt.genes.Contains(g) && g.endogeneCategory == EndogeneCategory.None).ToList();
                    hands.Add(string.Join("+", extra.Select(g => g.defName).OrderBy(s => s)));
                    cost += Mathf.Abs(extra.Sum(g => g.biostatMet));
                    p.Destroy();
                }
                Log.Message("[Studio Events] self test: variety of " + xt.defName + ": " + hands.Distinct().Count() + " different of 12, points off " + cost + " (" + string.Join(" | ", hands.Take(4)) + ")");
            }
        }
    }
}
