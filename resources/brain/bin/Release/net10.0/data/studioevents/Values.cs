// Studio Events, part 9: values on pawns that children inherit ("animal genes": butcher yield, speed, milk and wool…).
//  - StudioValuesDef: who has them (every animal / person / mech / these races) and the values: each one a factor in a
//    range (shown as %), on a game stat (MeatAmount, MoveSpeed, MeleeDamageFactor… any StatDef) or on the animal's
//    products (milk / wool / eggs come faster or slower).
//  - At start-up the Studio puts CompStudioValues on those races and a StatPart on those stats (no patching each animal).
//  - New pawns: children take the average of their parents plus a small mutation; everyone else gets a random value.
//  - Tabs show them with the column / row kind "Value" (a list tab can compare every animal on the map).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum ValueEffect { Stat, Products, None }

    public class StudioValue
    {
        public string key = "value";
        [MustTranslate] public string label;
        [MustTranslate] public string description;
        public ValueEffect effect = ValueEffect.Stat;
        public StatDef stat;                 // effect Stat: the stat it multiplies
        public float min = 0.8f, max = 1.2f; // the range (1 = like the game)
        public float mean = -1f;             // the most common value (-1 = the middle of the range)
        public bool inherit = true;          // children: average of the parents + mutation
        public float mutation = 0.03f;       // how far a child can be from its parents
        public string Label => label ?? key;
        public float Random()
        {
            float m = mean >= 0 ? mean : (min + max) / 2f;
            // two dice: values near the middle are common, the ends are rare
            float r = (Rand.Value + Rand.Value) / 2f;
            return Mathf.Clamp(r < 0.5f ? Mathf.Lerp(min, m, r * 2f) : Mathf.Lerp(m, max, (r - 0.5f) * 2f), min, max);
        }
    }

    public class StudioValuesDef : Def
    {
        public bool allAnimals, allPeople, allMechs;
        public List<ThingDef> things = new List<ThingDef>();
        public List<StudioValue> values = new List<StudioValue>();
        public bool Gives(ThingDef d)
        {
            if (things != null && things.Contains(d)) return true;
            var r = d.race;
            return r != null && (allAnimals && r.Animal || allPeople && r.Humanlike || allMechs && r.IsMechanoid);
        }
        public StudioValue Value(string key) => values.FirstOrDefault(v => v.key == key);
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            foreach (var v in values)
            {
                if (v.effect == ValueEffect.Stat && v.stat == null) yield return "value " + v.key + ": effect Stat needs a stat";
                if (v.min > v.max) yield return "value " + v.key + ": min is bigger than max";
            }
        }
    }

    public class CompProperties_StudioValues : CompProperties { public CompProperties_StudioValues() { compClass = typeof(CompStudioValues); } }

    /// <summary>The values of one pawn ("defName.key" -> factor). Decided on its first tick (children: from their parents).</summary>
    public class CompStudioValues : ThingComp
    {
        public Dictionary<string, float> values = new Dictionary<string, float>();
        public bool decided;
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref decided, "studioValuesDecided");
            Scribe_Collections.Look(ref values, "studioValues", LookMode.Value, LookMode.Value);
            if (values == null) values = new Dictionary<string, float>();
        }
        public static float? Get(Thing t, StudioValuesDef d, string key)
        {
            var c = t is Corpse cp ? cp.InnerPawn?.TryGetComp<CompStudioValues>() : t?.TryGetComp<CompStudioValues>();
            if (c == null) return null;
            if (!c.decided)
            {
                // a newborn waits for its parents (set just after it appears): no value yet
                if (c.parent is Pawn np && np.ageTracker != null && np.ageTracker.AgeBiologicalTicks < 30) return null;
                c.Decide();
            }
            return c.values.TryGetValue(d.defName + "." + key, out var v) ? v : (float?)null;
        }
        public void Decide()
        {
            if (decided) return;
            decided = true;
            var p = parent as Pawn;
            Pawn mom = p?.GetMother(), dad = p?.GetFather();
            var mc = mom?.TryGetComp<CompStudioValues>(); var dc = dad?.TryGetComp<CompStudioValues>();
            bool inherited = false;
            foreach (var d in DefDatabase<StudioValuesDef>.AllDefsListForReading)
            {
                if (!d.Gives(parent.def)) continue;
                foreach (var v in d.values)
                {
                    string k = d.defName + "." + v.key;
                    if (values.ContainsKey(k)) continue;
                    var parents = new List<float>();
                    if (v.inherit) { if (mc != null && mc.values.TryGetValue(k, out var a)) parents.Add(a); if (dc != null && dc.values.TryGetValue(k, out var b)) parents.Add(b); }
                    values[k] = parents.Count > 0 ? Mathf.Clamp(parents.Average() + Rand.Gaussian(0f, v.mutation), v.min, v.max) : v.Random();
                    if (parents.Count > 0) inherited = true;
                }
            }
            if (inherited && Prefs.DevMode) Log.Message("[Studio Events] " + parent.LabelShort + " inherited its values from " + (mom?.LabelShort ?? "?") + " and " + (dad?.LabelShort ?? "?"));
        }
    }

    /// <summary>Multiplies a stat by the pawn's value (the stat's info explains it).</summary>
    public class StatPart_StudioValues : StatPart
    {
        public List<(StudioValuesDef def, StudioValue v)> sources = new List<(StudioValuesDef, StudioValue)>();
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!req.HasThing) return;
            foreach (var (d, v) in sources) { var f = CompStudioValues.Get(req.Thing, d, v.key); if (f.HasValue) val *= f.Value; }
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (!req.HasThing) return null;
            var lines = new List<string>();
            foreach (var (d, v) in sources) { var f = CompStudioValues.Get(req.Thing, d, v.key); if (f.HasValue) lines.Add(d.LabelCap + " (" + v.Label + "): x" + f.Value.ToStringPercent()); }
            return lines.Count == 0 ? null : string.Join("\n", lines);
        }
    }

    /// <summary>At start-up: the comp on every race that has values, the StatPart on every stat they change.</summary>
    [StaticConstructorOnStartup]
    public static class StudioValuesStartup
    {
        static StudioValuesStartup()
        {
            var defs = DefDatabase<StudioValuesDef>.AllDefsListForReading;
            if (defs.Count == 0) return;
            int races = 0;
            foreach (var td in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (td.race == null || !defs.Any(d => d.Gives(td))) continue;
                if (td.comps == null) td.comps = new List<CompProperties>();
                if (!td.comps.Any(c => c is CompProperties_StudioValues)) { td.comps.Add(new CompProperties_StudioValues()); races++; }
            }
            foreach (var g in defs.SelectMany(d => d.values.Where(v => v.effect == ValueEffect.Stat && v.stat != null).Select(v => (d, v))).GroupBy(x => x.v.stat))
            {
                var stat = g.Key;
                if (stat.parts == null) stat.parts = new List<StatPart>();
                var part = new StatPart_StudioValues { parentStat = stat };
                part.sources.AddRange(g);
                stat.parts.Add(part);
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] values (" + string.Join(", ", defs.Select(d => d.defName)) + ") on " + races + " races");
        }
    }

    /// <summary>Decides new pawns' values (after their parents are known) and speeds up or slows down milk, wool and eggs.</summary>
    public class GameComponent_StudioValues : GameComponent
    {
        static readonly FieldInfo Fullness = typeof(CompHasGatherableBodyResource).GetField("fullness", BindingFlags.Instance | BindingFlags.NonPublic);
        static readonly FieldInfo EggProgress = typeof(CompEggLayer).GetField("eggProgress", BindingFlags.Instance | BindingFlags.NonPublic);
        static readonly PropertyInfo Interval = typeof(CompHasGatherableBodyResource).GetProperty("GatherResourcesIntervalDays", BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);
        public GameComponent_StudioValues(Game game) { }
        // a new or loaded game: every pawn already there gets its values at once (babies wait for their first tick)
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            int n = 0;
            foreach (var map in Find.Maps) foreach (var p in map.mapPawns.AllPawnsSpawned) { var c = p.TryGetComp<CompStudioValues>(); if (c != null && !c.decided) { c.Decide(); n++; } }
            if (n > 0 && Prefs.DevMode) Log.Message("[Studio Events] values given to " + n + " pawns");
            selfTestAt = SelfTest.On && DefDatabase<StudioValuesDef>.DefCount > 0 ? Find.TickManager.TicksGame + 120 : -1;
        }
        int selfTestAt = -1; Pawn testBaby, testMom, testDad;
        // self test: a mother, a father and their baby; one second later the baby's values must come from its parents
        void SelfTestStep(int now)
        {
            var map = Find.CurrentMap;
            if (map == null) { selfTestAt = -1; return; }
            if (testBaby == null)
            {
                var kind = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(k => k.RaceProps != null && k.RaceProps.Animal && k.race.comps != null && k.race.comps.Any(c => c is CompProperties_StudioValues) && k.RaceProps.hasGenders);
                if (kind == null) { Log.Message("[Studio Events] self test: no animal with values"); selfTestAt = -1; return; }
                Pawn Make(Gender g, bool baby)
                {
                    var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, null, fixedGender: g, fixedBiologicalAge: baby ? 0f : (float?)null, fixedChronologicalAge: baby ? 0f : (float?)null, allowDowned: true));
                    GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(map.Center, map, 8), map);
                    return p;
                }
                testMom = Make(Gender.Female, false); testDad = Make(Gender.Male, false);
                testMom.TryGetComp<CompStudioValues>().Decide(); testDad.TryGetComp<CompStudioValues>().Decide();
                // the baby: born like the game does it (spawned, then its parents are set), values on its first tick
                var b = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, null, fixedBiologicalAge: 0f, fixedChronologicalAge: 0f, allowDowned: true));
                b.TryGetComp<CompStudioValues>().decided = false; b.TryGetComp<CompStudioValues>().values.Clear();
                GenSpawn.Spawn(b, CellFinder.RandomClosewalkCellNear(map.Center, map, 8), map);
                b.relations.AddDirectRelation(PawnRelationDefOf.Parent, testMom);
                b.relations.AddDirectRelation(PawnRelationDefOf.Parent, testDad);
                testBaby = b;
                selfTestAt = now + 120;
                return;
            }
            selfTestAt = -1;
            var bc = testBaby.TryGetComp<CompStudioValues>(); var mc = testMom.TryGetComp<CompStudioValues>(); var dc = testDad.TryGetComp<CompStudioValues>();
            bool ok = bc.decided;
            var lines = new List<string>();
            foreach (var d in DefDatabase<StudioValuesDef>.AllDefsListForReading)
                foreach (var v in d.values)
                {
                    string k = d.defName + "." + v.key;
                    if (!bc.values.TryGetValue(k, out var x) || !mc.values.TryGetValue(k, out var m) || !dc.values.TryGetValue(k, out var f)) { ok = false; continue; }
                    float avg = (m + f) / 2f;
                    bool near = !v.inherit || Mathf.Abs(x - Mathf.Clamp(avg, v.min, v.max)) <= v.mutation * 5f + 0.0001f;
                    if (!near) ok = false;
                    lines.Add(v.key + " " + x.ToStringPercent() + " (" + m.ToStringPercent() + " + " + f.ToStringPercent() + ")" + (v.inherit ? "" : " random"));
                }
            Log.Message("[Studio Events] self test: inheritance " + (ok ? "OK" : "FAILED") + " - " + testBaby.def.label + " baby: " + string.Join(", ", lines));
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            int now = Find.TickManager.TicksGame;
            if (selfTestAt > 0 && now >= selfTestAt) SelfTestStep(now);
            if (now % 60 != 0 || DefDatabase<StudioValuesDef>.DefCount == 0) return;
            bool products = now % 250 == 0;
            int fresh = 0;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned)
                {
                    var c = p.TryGetComp<CompStudioValues>();
                    if (c == null) continue;
                    if (!c.decided) { c.Decide(); fresh++; }
                    if (products) Products(p, c, 250);
                }
            if (fresh > 0 && Prefs.DevMode) Log.Message("[Studio Events] values given to " + fresh + " pawns");
        }
        static void Products(Pawn p, CompStudioValues c, int ticks)
        {
            float f = 1f;
            foreach (var d in DefDatabase<StudioValuesDef>.AllDefsListForReading)
                foreach (var v in d.values) if (v.effect == ValueEffect.Products && c.values.TryGetValue(d.defName + "." + v.key, out var x)) f *= x;
            if (Mathf.Approximately(f, 1f) || p.Dead) return;
            float speed = PawnUtility.BodyResourceGrowthSpeed(p);
            foreach (var comp in p.AllComps)
            {
                if (comp is CompHasGatherableBodyResource g && Fullness != null && Interval != null)
                {
                    float cur = (float)Fullness.GetValue(g);
                    if (cur <= 0f || cur >= 1f) continue;   // 0: not growing (male, too young…); 1: full
                    int days = (int)Interval.GetValue(g);
                    if (days <= 0) continue;
                    Fullness.SetValue(g, Mathf.Clamp01(cur + (f - 1f) * ticks / (days * 60000f) * speed));
                }
                else if (comp is CompEggLayer e && EggProgress != null)
                {
                    float cur = (float)EggProgress.GetValue(e);
                    if (cur <= 0f || cur >= 1f || e.Props.eggLayIntervalDays <= 0) continue;
                    EggProgress.SetValue(e, Mathf.Clamp01(cur + (f - 1f) * ticks / (e.Props.eggLayIntervalDays * 60000f) * speed));
                }
            }
        }
    }
}
