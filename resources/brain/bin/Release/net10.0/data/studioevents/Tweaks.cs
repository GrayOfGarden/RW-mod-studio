// Studio Events: settings that CHANGE THINGS. Each setting of a StudioSettingsDef can have <changes>: a number of a thing
// (Is = that number, Times = multiplied) or the thing itself (Exists: off = it does not come up any more).
// The first values are remembered, so moving a slider back, or "reset", leaves everything as the XML says. No restart needed.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum ChangeMode { Is, Times, Exists }

    public class StudioChange
    {
        public string type = "ThingDef";     // the kind of def
        public string def;                   // its defName
        public string field;                 // the way to the number, as in the XML: statBases/Mass, tools/li[0]/power
        public ChangeMode mode = ChangeMode.Is;
        public float was = float.NaN;        // the number the XML had, to find the right item of a list that also has the parent's
    }

    public static class Tweaks
    {
        const BindingFlags All = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;
        class Spot { public object owner; public FieldInfo f; public IList list; public int i; public object Get() => f != null ? f.GetValue(owner) : list[i]; public void Set(object v) { if (f != null) f.SetValue(owner, v); else list[i] = v; } }
        class Old { public Spot spot; public object value; }
        static readonly List<Old> olds = new List<Old>();
        static readonly List<Action> undo = new List<Action>();
        static readonly HashSet<string> told = new HashSet<string>();

        /// <summary>The game read its XML again: the numbers are the first ones already.</summary>
        public static void Forget() { olds.Clear(); undo.Clear(); }

        /// <summary>Everything back to what the XML says, then every setting again with the value it has now.</summary>
        public static void Apply()
        {
            for (int k = olds.Count - 1; k >= 0; k--) olds[k].spot.Set(olds[k].value);
            olds.Clear();
            for (int k = undo.Count - 1; k >= 0; k--) undo[k]();
            undo.Clear();
            var gone = new List<Def>(); var touched = new HashSet<Def>();
            foreach (var d in DefDatabase<StudioSettingsDef>.AllDefsListForReading) foreach (var s in d.settings)
            {
                if (s.changes == null) continue;
                float v = StudioSettings.Get(s.key);
                foreach (var c in s.changes)
                {
                    try
                    {
                        var t = GenTypes.GetTypeInAnyAssembly(c.type); var def = t == null || c.def.NullOrEmpty() ? null : GenDefDatabase.GetDefSilentFail(t, c.def, false);
                        if (def == null) { Tell(s, c, "that thing is not in the game"); continue; }
                        if (c.mode == ChangeMode.Exists) { if (v < 0.5f) gone.Add(def); continue; }
                        var spot = Find(def, c); if (spot == null) { Tell(s, c, "that number is not there"); continue; }
                        object was = spot.Get(), now = Calc(was, v, c.mode);
                        olds.Add(new Old { spot = spot, value = was }); spot.Set(now); touched.Add(def);
                    }
                    catch (Exception e) { Tell(s, c, e.Message); }
                }
            }
            foreach (var d in gone) TakeOut(d);
            Refresh(touched, gone);
            StudioPaint.Again?.Invoke();
        }
        static void Tell(StudioSetting s, StudioChange c, string why) { if (told.Add(s.key + c.def + c.field)) Log.Warning("[Studio Events] setting " + s.key + " cannot change " + c.def + " " + c.field + ": " + why); }

        static object Calc(object was, float v, ChangeMode m)
        {
            bool x = m == ChangeMode.Times;
            if (was is int i) return Mathf.RoundToInt(x ? i * v : v);
            if (was is float f) return x ? f * v : v;
            if (was is bool) return v > 0.5f;
            if (was is IntRange ir) return x ? new IntRange(Mathf.RoundToInt(ir.min * v), Mathf.RoundToInt(ir.max * v)) : new IntRange(Mathf.RoundToInt(v), Mathf.RoundToInt(v));
            if (was is FloatRange fr) return x ? new FloatRange(fr.min * v, fr.max * v) : new FloatRange(v, v);
            return was;
        }
        static bool Number(Type t) => t == typeof(int) || t == typeof(float) || t == typeof(bool) || t == typeof(IntRange) || t == typeof(FloatRange);

        // ---- the way to a number ----
        static Spot Find(Def def, StudioChange c)
        {
            Spot first = null;
            foreach (var s in Walk(def, c.field.Split('/'), 0))
            {
                if (first == null) first = s;
                if (float.IsNaN(c.was)) return s;
                object v = s.Get(); float n = v is int i ? i : v is float f ? f : v is bool b ? (b ? 1f : 0f) : float.NaN;
                if (Mathf.Abs(n - c.was) < 0.0001f) return s;
            }
            return first;
        }
        static FieldInfo Field(Type t, string name)
        {
            for (var x = t; x != null && x != typeof(object); x = x.BaseType)
            {
                var f = x.GetField(name, All | BindingFlags.DeclaredOnly); if (f != null) return f;
                foreach (var g in x.GetFields(All | BindingFlags.DeclaredOnly)) { var a = g.GetCustomAttribute<LoadAliasAttribute>(); if (a != null && a.alias == name) return g; }
            }
            return null;
        }
        static IEnumerable<Spot> Walk(object o, string[] way, int k)
        {
            if (o == null || k >= way.Length) yield break;
            string s = way[k]; bool last = k == way.Length - 1;
            if (o is IList list)
            {
                if (s.StartsWith("li["))
                {
                    int.TryParse(s.Substring(3).TrimEnd(']'), NumberStyles.Integer, CultureInfo.InvariantCulture, out int n);
                    for (int step = -1; step < list.Count; step++)
                    {
                        int i = step < 0 ? n : step; if (i < 0 || i >= list.Count || step == n) continue;
                        if (last) { if (list[i] != null && Number(list[i].GetType())) yield return new Spot { list = list, i = i }; }
                        else foreach (var q in Walk(list[i], way, k + 1)) yield return q;
                    }
                    yield break;
                }
                // statBases/Mass, costList/Steel: the item is named by the def it is about
                foreach (var it in list)
                {
                    if (it == null) continue;
                    var fs = it.GetType().GetFields(All);
                    if (!fs.Any(f => typeof(Def).IsAssignableFrom(f.FieldType) && (f.GetValue(it) as Def)?.defName == s)) continue;
                    if (last) { var f = fs.FirstOrDefault(q => q.FieldType == typeof(float) || q.FieldType == typeof(int)); if (f != null && !it.GetType().IsValueType) yield return new Spot { owner = it, f = f }; }
                    else foreach (var q in Walk(it, way, k + 1)) yield return q;
                }
                yield break;
            }
            var field = Field(o.GetType(), s); if (field == null) yield break;
            if (last) { if (Number(field.FieldType)) yield return new Spot { owner = o, f = field }; yield break; }
            if (field.FieldType.IsValueType) yield break;
            foreach (var q in Walk(field.GetValue(o), way, k + 1)) yield return q;
        }

        // ---- a thing that does not come up any more (what is already in the world stays) ----
        static readonly string[] Weights = { "baseChance", "baseChanceWithRoyalty", "rootSelectionWeight", "commonality", "commonalityFemale", "generateCommonality", "generateAllowChance" };
        static void TakeOut(Def d)
        {
            foreach (var w in Weights)
            {
                var f = Field(d.GetType(), w); if (f == null || f.FieldType != typeof(float) || (float)f.GetValue(d) <= 0f) continue;
                object was = f.GetValue(d); f.SetValue(d, 0f); undo.Add(() => f.SetValue(d, was));
            }
            if (d is BuildableDef b && b.designationCategory != null) { var was = b.designationCategory; b.designationCategory = null; undo.Add(() => b.designationCategory = was); }
            if (d is ThingDef t)
            {
                if (t.tradeability != Tradeability.None) { var was = t.tradeability; t.tradeability = Tradeability.None; undo.Add(() => t.tradeability = was); }
                foreach (var r in DefDatabase<RecipeDef>.AllDefsListForReading) if (r.products != null && r.products.Any(p => p.thingDef == t)) NoRecipe(r);
            }
            if (d is RecipeDef rd) NoRecipe(rd);
        }
        static void NoRecipe(RecipeDef r)
        {
            var users = r.recipeUsers; r.recipeUsers = null; undo.Add(() => r.recipeUsers = users);
            foreach (var t in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (t.recipes == null) continue;
                int i = t.recipes.IndexOf(r); if (i < 0) continue;
                t.recipes.RemoveAt(i); undo.Add(() => t.recipes.Insert(Mathf.Min(i, t.recipes.Count), r));
            }
        }

        // ---- what the game had already worked out from the old numbers ----
        static bool menus;
        static void Refresh(HashSet<Def> touched, List<Def> gone)
        {
            foreach (var s in DefDatabase<StatDef>.AllDefsListForReading) if (s.workerClass != null) s.Worker.TryClearCache();
            CostListCalculator.Reset();
            // "Make a sword" was built from the cost of the sword
            foreach (var r in DefDatabase<RecipeDef>.AllDefsListForReading)
            {
                if (!r.defName.StartsWith("Make_") || r.products.NullOrEmpty() || r.products[0].thingDef?.recipeMaker == null) continue;
                var t = r.products[0].thingDef; if (!touched.Contains(t) && !made.Contains(r)) continue;
                made.Add(r); int n = Mathf.Max(1, r.adjustedCount);
                RecipeDefGenerator.SetIngredients(r, t, n); r.workAmount = t.recipeMaker.workAmount * n; r.products[0].count = t.recipeMaker.productCount * n;
                foreach (var i in r.ingredients) i.ResolveReferences();
            }
            foreach (var t in DefDatabase<ThingDef>.AllDefsListForReading) RecipesOf?.SetValue(t, null);
            // animals and plants of each biome
            foreach (var b in DefDatabase<BiomeDef>.AllDefsListForReading) foreach (var f in BiomeCaches) f.SetValue(b, null);
            foreach (var d in gone)
            {
                var race = d as ThingDef;
                foreach (var b in DefDatabase<BiomeDef>.AllDefsListForReading)
                {
                    if (race?.plant != null) { b.CommonalityOfPlant(race); Zero(b, race); }
                    foreach (var k in DefDatabase<PawnKindDef>.AllDefsListForReading) if (k == d || (race?.race != null && k.race == race)) { b.CommonalityOfAnimal(k); Zero(b, k); }
                }
            }
            // the Architect menu, only when something left it or came back
            bool any = gone.Any(d => d is BuildableDef);
            if (any || menus) foreach (var c in DefDatabase<DesignationCategoryDef>.AllDefsListForReading) { Designators?.Invoke(c, null); c.DirtyCache(); }
            menus = any;
        }
        static readonly HashSet<RecipeDef> made = new HashSet<RecipeDef>();
        static readonly FieldInfo RecipesOf = typeof(ThingDef).GetField("allRecipesCached", All);
        static readonly MethodInfo Designators = typeof(DesignationCategoryDef).GetMethod("ResolveDesignators", All);
        static readonly List<FieldInfo> BiomeCaches = typeof(BiomeDef).GetFields(All).Where(f => f.Name.StartsWith("cached") && f.Name != "cachedMat" && f.Name != "cachedDiseaseCommonalities" && (!f.FieldType.IsValueType || Nullable.GetUnderlyingType(f.FieldType) != null)).ToList();
        static void Zero(BiomeDef b, Def d) { foreach (var f in BiomeCaches) if (f.GetValue(b) is IDictionary x && x.Contains(d)) x[d] = 0f; }

        // ---- the real-game self test ----
        /// <summary>The value the game reads now, for the test's log.</summary>
        public static string Read(StudioChange c)
        {
            var def = GenDefDatabase.GetDefSilentFail(GenTypes.GetTypeInAnyAssembly(c.type), c.def, false); if (def == null) return "NO DEF";
            if (c.mode != ChangeMode.Exists) return Find(def, c)?.Get().ToString() ?? "NOT FOUND";
            string s = ""; if (def is BuildableDef b && !(def is ThingDef q && q.designationCategory == null && q.recipeMaker != null)) s += " menu " + DefDatabase<DesignationCategoryDef>.AllDefsListForReading.Any(k => k.AllResolvedDesignators.OfType<Designator_Build>().Any(z => z.PlacingDef == b));
            if (def is ThingDef t) s += " benches " + DefDatabase<ThingDef>.AllDefsListForReading.Count(z => z.IsWorkTable && z.AllRecipes.Any(r => r.products.Any(p => p.thingDef == t))) + " trade " + t.tradeability + " biomes " + DefDatabase<BiomeDef>.AllDefsListForReading.Count(z => t.race != null ? DefDatabase<PawnKindDef>.AllDefsListForReading.Any(k => k.race == t && z.CommonalityOfAnimal(k) > 0f) : t.plant != null && z.CommonalityOfPlant(t) > 0f);
            if (def is IncidentDef i) s += " chance " + i.baseChance;
            return s.Trim();
        }
    }
}
