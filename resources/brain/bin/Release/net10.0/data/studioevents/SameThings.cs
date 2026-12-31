// Studio Events: ONE COPPER FOR ALL THE MODS. Several mods bring the same thing (copper ore, copper ingots): this keeps one of them.
// It happens while the game loads, when every def has just been read and linked and nothing was worked out from them yet (recipes,
// blueprints, menus): everything that pointed to a repeated thing points to the one that stays, whatever mod it is of and whatever
// the load order. The others leave the ground, the traders, the recipes, the storage list and the build menu.
// If one shows up anyway (another mod's code, an old save) it turns into the good one. No Harmony.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class SameGroup
    {
        public string label;                                // only for people
        public string keep;                                 // the defName that stays
        public List<string> same = new List<string>();      // the ones that become it (a missing mod is no problem)
    }

    public class StudioSameThingDef : Def
    {
        public List<SameGroup> groups = new List<SameGroup>();
        public List<string> hideRecipes = new List<string>();       // recipes that are repeated once the things are the same
        // the game starts these by itself; named here so that the small DLL of a player's mod (brain/LightEngine.cs) has them
        static readonly Type[] started = { typeof(StudioSameEarly), typeof(StudioSameLate), typeof(GameComponent_StudioSameThings) };
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; foreach (var g in groups) if (g.keep.NullOrEmpty()) yield return "a group (" + g.label + ") does not say which one stays"; }
        public override void ResolveReferences() { base.ResolveReferences(); SameThings.Begin(); SameThings.Statics(); }
    }

    /// <summary>The game fills the [DefOf] classes right after linking the defs: the first time it touches this one, the merge runs.</summary>
    [DefOf]
    public static class StudioSameEarly { public static ThingDef Steel; static StudioSameEarly() { SameThings.Begin(); } }

    /// <summary>When the translations are in: the old names lead to the thing that stays (saves, and C# that asks by name).</summary>
    [StaticConstructorOnStartup]
    public static class StudioSameLate { static StudioSameLate() { SameThings.Names(); } }

    public static class SameThings
    {
        const BindingFlags All = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.DeclaredOnly;
        /// <summary>repeated thing -> the one that stays</summary>
        public static readonly Dictionary<Def, Def> Into = new Dictionary<Def, Def>();
        public static readonly List<string> Report = new List<string>();
        static bool begun; static readonly object gate = new object();

        public static void Begin()
        {
            lock (gate)
            {
                if (begun || DefDatabase<StudioSameThingDef>.DefCount == 0) return; begun = true;
                try { Run(); } catch (Exception e) { Log.Error("[Studio Events] making repeated things one failed: " + e); }
            }
        }
        static void Run()
        {
            var clock = System.Diagnostics.Stopwatch.StartNew(); var defs = DefDatabase<StudioSameThingDef>.AllDefsListForReading.ToList();
            foreach (var g in defs.SelectMany(d => d.groups))
            {
                // the one that stays may be of a mod that is not here today: then the first one that is
                var there = new[] { g.keep }.Concat(g.same).Where(n => !n.NullOrEmpty()).Distinct().Select(n => DefDatabase<ThingDef>.GetNamedSilentFail(n)).Where(t => t != null).ToList();
                if (there.Count < 2) continue; var keep = there[0];
                foreach (var d in there.Skip(1)) if (!Into.ContainsKey(d) && Last(keep) != d) Into[d] = keep;
                Report.Add(g.label + ": " + keep.defName + " <- " + string.Join(", ", there.Skip(1).Select(t => t.defName).ToArray()));
            }
            foreach (var d in Into.Keys.ToList()) Into[d] = Last(d);        // two addons in a chain: A <- B <- C
            var pairs = Into.Select(p => new KeyValuePair<ThingDef, ThingDef>((ThingDef)p.Key, (ThingDef)p.Value)).ToList();
            foreach (var p in pairs) Adopt(p.Value, p.Key);
            var w = new Walker(Into); w.Everything();
            foreach (var p in pairs) Hide(p.Key);
            foreach (var n in defs.SelectMany(d => d.hideRecipes)) { var r = DefDatabase<RecipeDef>.GetNamedSilentFail(n); if (r == null) continue; r.recipeUsers = null; foreach (var t in DefDatabase<ThingDef>.AllDefsListForReading) t.recipes?.RemoveAll(x => x == r); }
            if (Into.Count > 0) Log.Message("[Studio Events] repeated things made one: " + Into.Count + " things, " + w.changed + " places, " + clock.ElapsedMilliseconds + " ms. " + string.Join("; ", Report.ToArray()));
        }
        static Def Last(Def d) { for (int i = 0; i < 50 && Into.TryGetValue(d, out var n); i++) d = n; return d; }

        // ---- what the one that stays learns from the others, so that everything that accepted them accepts it ----
        static void Union<T>(ref List<T> a, List<T> b) { if (b == null || b.Count == 0) return; if (a == null) a = new List<T>(); else a = a.ToList(); foreach (var x in b) if (!a.Contains(x)) a.Add(x); }
        static void Adopt(ThingDef k, ThingDef d)
        {
            if (k.category == d.category && k.category == ThingCategory.Item)
            {
                Union(ref k.thingCategories, d.thingCategories); Union(ref k.tradeTags, d.tradeTags);
                if (d.stuffProps != null && k.stuffProps == null)
                {
                    // only the other one was a material: what that needs comes too
                    k.stuffProps = (StuffProperties)typeof(object).GetMethod("MemberwiseClone", BindingFlags.Instance | BindingFlags.NonPublic).Invoke(d.stuffProps, null);
                    k.stuffProps.parent = k; k.stuffProps.categories = d.stuffProps.categories?.ToList() ?? new List<StuffCategoryDef>();
                    k.statBases = k.statBases?.ToList() ?? new List<StatModifier>();
                    foreach (var s in d.statBases ?? new List<StatModifier>()) if (!k.statBases.Any(x => x.stat == s.stat)) k.statBases.Add(new StatModifier { stat = s.stat, value = s.value });
                }
                else if (d.stuffProps != null) Union(ref k.stuffProps.categories, d.stuffProps.categories);
            }
            // The ground gets the veins of all of them. The game makes a fixed number of veins on a map and draws the kind of each one by
            // this weight, so the sum gives as many as the mods made apart, and the other ores keep their share. The drill works the same way.
            if (k.building?.mineableThing != null && d.building?.mineableThing != null && d.building.mineableScatterCommonality > 0f) k.building.mineableScatterCommonality += d.building.mineableScatterCommonality;
            if (d.deepCommonality > 0f)
            {
                if (k.deepCommonality <= 0f) { k.deepCountPerCell = d.deepCountPerCell; k.deepCountPerPortion = d.deepCountPerPortion; k.deepLumpSizeRange = d.deepLumpSizeRange; }
                k.deepCommonality += d.deepCommonality;
            }
            if (d.recipeMaker != null)
            {
                bool made = k.recipeMaker != null || DefDatabase<RecipeDef>.AllDefsListForReading.Any(r => r.products != null && r.products.Any(p => p.thingDef != null && Last(p.thingDef) == k));
                if (!made) { k.recipeMaker = d.recipeMaker; k.costList = d.costList; k.costStuffCount = d.costStuffCount; }
                d.recipeMaker = null;
            }
        }
        static void Hide(ThingDef d)
        {
            d.tradeability = Tradeability.None; d.tradeTags = null; d.thingSetMakerTags = null; d.thingCategories = null; d.designationCategory = null; d.recipeMaker = null;
            d.generateCommonality = 0f; d.generateAllowChance = 0f; d.deepCommonality = 0f;
            if (d.building != null) d.building.mineableScatterCommonality = 0f;
            if (d.stuffProps != null) { d.stuffProps.categories = new List<StuffCategoryDef>(); d.stuffProps.commonality = 0f; d.stuffProps.allowedInStuffGeneration = false; }
            if (d.plant != null) { d.plant.sowTags = new List<string>(); d.plant.wildBiomes = null; }
        }

        // ---- the [DefOf] classes of every mod ----
        public static void Statics()
        {
            if (Into.Count == 0) return;
            foreach (var t in GenTypes.AllTypesWithAttribute<DefOf>()) foreach (var f in t.GetFields(BindingFlags.Static | BindingFlags.Public))
                if (typeof(ThingDef).IsAssignableFrom(f.FieldType) && !f.IsInitOnly && !f.IsLiteral && f.GetValue(null) is Def d && Into.TryGetValue(d, out var k) && f.FieldType.IsInstanceOfType(k)) f.SetValue(null, k);
        }
        public static void Names()
        {
            if (Into.Count == 0) return;
            try
            {
                Statics();
                var t = typeof(DefDatabase<ThingDef>); const BindingFlags S = BindingFlags.Static | BindingFlags.NonPublic;
                var names = t.GetField("defsByName", S)?.GetValue(null) as IDictionary; var hashes = t.GetField("defsByShortHash", S)?.GetValue(null) as IDictionary;
                foreach (var p in Into) { if (names != null) names[p.Key.defName] = p.Value; if (hashes != null && p.Key.shortHash != 0) hashes[p.Key.shortHash] = p.Value; }
            }
            catch (Exception e) { Log.Error("[Studio Events] old names of repeated things: " + e); }
        }

        // ---- one that showed up anyway ----
        public static bool Turn(Thing t)
        {
            if (t == null || t.Destroyed || t is Pawn || !Into.TryGetValue(t.def, out var to)) return false;
            var k = (ThingDef)to; if (k.category != t.def.category) return false;
            float hp = t.def.useHitPoints && t.MaxHitPoints > 0 ? (float)t.HitPoints / t.MaxHitPoints : 1f; int left = t.stackCount; bool no = t.IsForbidden(Faction.OfPlayerSilentFail); var fac = t.Faction;
            Thing One(int n)
            {
                var x = ThingMaker.MakeThing(k, k.MadeFromStuff ? t.Stuff ?? GenStuff.DefaultStuffFor(k) : null); x.stackCount = n; if (k.useHitPoints) x.HitPoints = Mathf.Clamp(Mathf.RoundToInt(x.MaxHitPoints * hp), 1, x.MaxHitPoints);
                if (x is Plant a && t is Plant b) a.Growth = b.Growth; return x;
            }
            if (t.Spawned)
            {
                var map = t.Map; var at = t.Position; var rot = t.Rotation; t.Destroy(DestroyMode.Vanish);
                if (k.category != ThingCategory.Item) { var x = GenSpawn.Spawn(One(1), at, map, rot, WipeMode.VanishOrMoveAside); if (fac != null && k.CanHaveFaction) x.SetFaction(fac); return true; }
                while (left > 0) { int n = Mathf.Min(left, k.stackLimit); left -= n; GenPlace.TryPlaceThing(One(n), at, map, ThingPlaceMode.Near, (x, c) => { if (no) x.SetForbidden(true, false); }); }
                return true;
            }
            var own = t.holdingOwner; if (own == null) return false;
            own.Remove(t); while (left > 0) { int n = Mathf.Min(left, k.stackLimit); left -= n; if (!own.TryAdd(One(n))) { own.TryAdd(t); return false; } }
            t.Destroy(DestroyMode.Vanish); return true;
        }

        /// <summary>Goes through everything a def holds (lists, costs, filters, comps, extensions of any mod) and changes the thing it points to.</summary>
        public class Walker
        {
            readonly Dictionary<Def, Def> map; readonly bool only; public int changed; public readonly List<string> where = new List<string>(); Def root;
            readonly HashSet<object> seen = new HashSet<object>(new ByRef());
            class ByRef : IEqualityComparer<object> { bool IEqualityComparer<object>.Equals(object a, object b) => ReferenceEquals(a, b); int IEqualityComparer<object>.GetHashCode(object o) => System.Runtime.CompilerServices.RuntimeHelpers.GetHashCode(o); }
            /// <param name="only">only count what still points to a repeated thing</param>
            public Walker(Dictionary<Def, Def> map, bool only = false) { this.map = map; this.only = only; }
            public void Everything()
            {
                foreach (var t in GenDefDatabase.AllDefTypesWithDatabases().ToList()) foreach (var d in GenDefDatabase.GetAllDefsInDatabaseForDef(t).ToList())
                {
                    if (d is StudioSameThingDef || only && map.ContainsKey(d)) continue;
                    root = d; try { Obj(d); } catch (Exception e) { Log.Warning("[Studio Events] repeated things: could not look inside " + d.defName + ": " + e.Message); }
                }
            }
            bool Hit(object v, Type slot, out Def to) { to = null; if (!(v is Def d) || d == root || !map.TryGetValue(d, out to) || !slot.IsInstanceOfType(to)) return false; changed++; if (where.Count < 60) where.Add(root.GetType().Name + " " + root.defName); return !only; }

            void Obj(object o)
            {
                if (o == null || !seen.Add(o)) return;
                if (o is IDictionary dic) { Dict(dic); return; }
                if (o is IList list) { Lst(list); return; }
                var t = o.GetType(); if (t.IsGenericType && t.GetGenericTypeDefinition() == typeof(HashSet<>)) { Set((IEnumerable)o, t); return; }
                if (o is IEnumerable && t.Namespace != null && t.Namespace.StartsWith("System")) return;
                Fields(o, t);
            }
            bool Fields(object o, Type t)
            {
                bool any = false;
                foreach (var f in Of(t))
                {
                    var v = f.GetValue(o); if (v == null) continue;
                    if (v is Def) { if (Hit(v, f.FieldType, out var to)) { f.SetValue(o, to); any = true; } continue; }
                    if (f.FieldType.IsValueType) { if (Fields(v, v.GetType())) { f.SetValue(o, v); any = true; } continue; }
                    Obj(v);
                }
                return any;
            }
            void Lst(IList l)
            {
                var slot = Item(l.GetType()); if (Leaf(slot)) return; int before = changed; var fresh = new HashSet<Def>();
                for (int i = 0; i < l.Count; i++)
                {
                    var v = l[i]; if (v == null) continue;
                    if (v is Def) { if (Hit(v, slot, out var to)) { l[i] = to; fresh.Add(to); } }
                    else if (v.GetType().IsValueType) { if (Fields(v, v.GetType())) l[i] = v; }
                    else Obj(v);
                }
                if (only || changed == before || l.IsFixedSize || l.IsReadOnly) return;
                // the same thing twice in a list: once; twice in a cost: the sum
                foreach (var d in fresh) { bool one = false; for (int i = 0; i < l.Count; i++) if (ReferenceEquals(l[i], d)) { if (one) l.RemoveAt(i--); one = true; } }
                if (l is List<ThingDefCountClass> cost) for (int i = 0; i < cost.Count; i++) for (int k = cost.Count - 1; k > i; k--)
                    if (cost[k]?.thingDef != null && cost[i]?.thingDef == cost[k].thingDef && cost[i].stuff == cost[k].stuff && cost[i].quality == cost[k].quality && map.ContainsValue(cost[k].thingDef)) { cost[i].count += cost[k].count; cost.RemoveAt(k); }
                if (l is List<BiomePlantRecord> wild) for (int i = 0; i < wild.Count; i++) for (int k = wild.Count - 1; k > i; k--) if (wild[i].plant != null && wild[i].plant == wild[k].plant) wild.RemoveAt(k);
            }
            void Dict(IDictionary d)
            {
                var a = d.GetType().IsGenericType ? d.GetType().GetGenericArguments() : new[] { typeof(object), typeof(object) }; if (a.Length != 2) return; bool lk = Leaf(a[0]), lv = Leaf(a[1]); if (lk && lv) return;
                foreach (var k in d.Keys.Cast<object>().ToList())
                {
                    var v = d[k];
                    if (v is Def) { if (Hit(v, a[1], out var tv)) { d[k] = tv; v = tv; } } else if (v != null && !lv && !v.GetType().IsValueType) Obj(v);
                    if (!(k is Def)) { if (!lk && !k.GetType().IsValueType) Obj(k); continue; }
                    if (!Hit(k, a[0], out var tk)) continue;
                    d.Remove(k); if (!d.Contains(tk)) d[tk] = v; else if (v is int i) d[tk] = (int)d[tk] + i; else if (v is float f) d[tk] = Mathf.Max((float)d[tk], f);
                }
            }
            void Set(IEnumerable s, Type t)
            {
                var a = t.GetGenericArguments()[0]; if (Leaf(a)) return;
                foreach (var v in s.Cast<object>().ToList())
                {
                    if (!(v is Def)) { if (v != null && !v.GetType().IsValueType) Obj(v); continue; }
                    if (Hit(v, a, out var to)) { t.GetMethod("Remove", new[] { a }).Invoke(s, new[] { v }); t.GetMethod("Add", new[] { a }).Invoke(s, new object[] { to }); }
                }
            }

            static readonly Dictionary<Type, FieldInfo[]> fields = new Dictionary<Type, FieldInfo[]>(); static readonly Dictionary<Type, bool> leaves = new Dictionary<Type, bool>();
            static FieldInfo[] Of(Type t)
            {
                if (fields.TryGetValue(t, out var r)) return r; var l = new List<FieldInfo>();
                for (var x = t; x != null && x != typeof(object); x = x.BaseType) l.AddRange(x.GetFields(All).Where(f => !Leaf(f.FieldType)));
                return fields[t] = l.ToArray();
            }
            static Type Item(Type t) { if (t.IsArray) return t.GetElementType(); for (var x = t; x != null; x = x.BaseType) if (x.IsGenericType && x.GetGenericTypeDefinition() == typeof(List<>)) return x.GetGenericArguments()[0]; return typeof(object); }
            /// <summary>Nothing of this type can lead to a def (numbers, text, pictures, code).</summary>
            static bool Leaf(Type t)
            {
                if (leaves.TryGetValue(t, out var r)) return r; leaves[t] = true;       // (a struct inside itself)
                return leaves[t] = Look(t);
            }
            static bool Look(Type t)
            {
                if (typeof(Def).IsAssignableFrom(t)) return false;
                if (t.IsPrimitive || t.IsEnum || t.IsPointer || t == typeof(string) || t == typeof(decimal) || typeof(Delegate).IsAssignableFrom(t) || typeof(MemberInfo).IsAssignableFrom(t) || typeof(Assembly).IsAssignableFrom(t)) return true;
                if (t == typeof(ModContentPack) || typeof(Mod).IsAssignableFrom(t) || typeof(Graphic).IsAssignableFrom(t) || typeof(Thing).IsAssignableFrom(t) || t == typeof(Map) || t == typeof(Game) || t == typeof(World)) return true;
                string ns = t.Namespace ?? ""; if (ns.StartsWith("UnityEngine") || ns.StartsWith("Unity.") || ns.StartsWith("Waylith") || ns.StartsWith("System.Threading") || ns.StartsWith("System.Reflection") || ns.StartsWith("System.Xml") || ns.StartsWith("System.IO")) return true;
                if (t.IsArray) return Leaf(t.GetElementType());
                if (t.IsGenericType && ns.StartsWith("System")) return t.GetGenericArguments().All(Leaf);
                if (t.IsValueType) return !t.GetFields(BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic).Any(f => f.FieldType != t && !Leaf(f.FieldType));
                return false;
            }
        }
    }

    /// <summary>Every moment, the repeated things that showed up on a map; now and then, the ones in bags and caravans.</summary>
    public class GameComponent_StudioSameThings : GameComponent
    {
        public GameComponent_StudioSameThings(Game g) { }
        static readonly List<Thing> found = new List<Thing>();
        public override void GameComponentTick()
        {
            if (SameThings.Into.Count == 0) return; int now = Find.TickManager.TicksGame; if (now % 60 != 0) return; bool deep = now % 1200 == 0;
            foreach (var map in Find.Maps) foreach (var d in SameThings.Into.Keys)
            {
                found.Clear(); found.AddRange(map.listerThings.ThingsOfDef((ThingDef)d));
                if (deep) { var held = new List<Thing>(); ThingOwnerUtility.GetAllThingsRecursively(map, ThingRequest.ForDef((ThingDef)d), held, true, null, false); found.AddRange(held); }
                foreach (var t in found.ToList()) Try(t);
            }
            if (deep) foreach (var c in Find.WorldObjects.Caravans) foreach (var t in CaravanInventoryUtility.AllInventoryItems(c).ToList()) Try(t);
        }
        static void Try(Thing t) { try { SameThings.Turn(t); } catch (Exception e) { Log.ErrorOnce("[Studio Events] turning " + t?.def?.defName + " into the one that stays: " + e, 91827364); } }
    }

    // ---- the real-game self test (StudioSelfTest.txt in the mod folder) ----
    public class StudioSameTest : GameComponent
    {
        public StudioSameTest(Game g) { }
        int at = -1, back = -1; readonly List<KeyValuePair<ThingDef, IntVec3>> put = new List<KeyValuePair<ThingDef, IntVec3>>();
        static void Say(string s) => Log.Message("[Studio Events] self test: " + s);
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On && SameThings.Into.Count > 0 ? Find.TickManager.TicksGame + 400 : -1; back = -1; }
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame;
            try { if (at > 0 && now >= at) { at = -1; First(); back = now + 1300; } else if (back > 0 && now >= back) { back = -1; Second(); } } catch (Exception e) { at = back = -1; Log.Error("[Studio Events] self test: same things failed: " + e); }
        }
        static string Makers(ThingDef t) => string.Join("+", DefDatabase<ThingDef>.AllDefsListForReading.Where(b => b.IsWorkTable).SelectMany(b => b.AllRecipes).Distinct().Where(r => r.products.Any(p => p.thingDef == t)).Select(r => r.defName).ToArray());
        void First()
        {
            var w = new SameThings.Walker(SameThings.Into, true); w.Everything(); Say("same: places that still point to a repeated thing: " + w.changed + (w.changed > 0 ? " (" + string.Join(", ", w.where.Distinct().Take(12).ToArray()) + ")" : ""));
            var ores = DefDatabase<ThingDef>.AllDefsListForReading.Where(t => t.building?.mineableThing != null).ToList();
            foreach (var p in SameThings.Into)
            {
                var d = (ThingDef)p.Key; var k = (ThingDef)p.Value;
                bool stuff = DefDatabase<ThingDef>.AllDefsListForReading.Any(t => t.MadeFromStuff && GenStuff.AllowedStuffsFor(t).Contains(d));
                Say($"same: {d.defName} -> {k.defName}: by name {DefDatabase<ThingDef>.GetNamedSilentFail(d.defName)?.defName}, trade {d.tradeability}, ore {d.building?.mineableScatterCommonality ?? 0f}/{k.building?.mineableScatterCommonality ?? 0f}, offered as material {stuff}, in storage {ThingCategoryDefOf.Root.DescendantThingDefs.Contains(d)}/{ThingCategoryDefOf.Root.DescendantThingDefs.Contains(k)}, made by [{Makers(d)}]/[{Makers(k)}], mined from [{string.Join("+", ores.Where(o => o.building.mineableThing == k && o.building.mineableScatterCommonality > 0f).Select(o => o.defName).ToArray())}]");
            }
            foreach (var r in DefDatabase<RecipeDef>.AllDefsListForReading.Where(r => r.ingredients.Any(i => SameThings.Into.Values.Any(v => i.filter.Allows((ThingDef)v)) && !i.filter.AllowedThingDefs.Skip(3).Any()))) Say("same: recipe " + r.defName + " needs " + string.Join(" + ", r.ingredients.Select(i => i.GetBaseCount() + " " + string.Join("/", i.filter.AllowedThingDefs.Select(t => t.defName).ToArray())).ToArray()));
            foreach (var t in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (t.costList != null && t.costList.Any(c => SameThings.Into.ContainsValue(c.thingDef))) Say("same: cost of " + t.defName + ": " + string.Join(" + ", t.costList.Select(c => c.count + " " + c.thingDef.defName).ToArray()));
                if (t.stuffCategories != null && t.stuffCategories.Any(c => c.modContentPack != null && !c.modContentPack.IsOfficialMod)) Say("same: " + t.defName + " can be made of " + string.Join(", ", GenStuff.AllowedStuffsFor(t).Select(c => c.defName).ToArray()));
            }
            // one of each repeated thing appears anyway: on the floor, and in somebody's bag
            var map = VT.Map; var man = map?.mapPawns.FreeColonistsSpawned.FirstOrDefault(); if (map == null) return;
            foreach (var d in SameThings.Into.Keys.Cast<ThingDef>())
            {
                var c = VT.Open(map, map.Center, 12); var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); if (d.category == ThingCategory.Item) t.stackCount = Mathf.Min(30, d.stackLimit);
                // counted at once, before anybody can pick it up; then another one is left for the clock to find
                var k = (ThingDef)SameThings.Into[d]; int had = Total(map, k); GenSpawn.Spawn(t, c, map, WipeMode.VanishOrMoveAside); int gave = d.category == ThingCategory.Item ? t.stackCount : 1; bool did = SameThings.Turn(t);
                Say($"same: turned at once {d.defName}: {did}, {gave} given, {Total(map, k) - had} more of {k.defName}, {Total(map, d)} left");
                c = VT.Open(map, map.Center, 12); t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); t.stackCount = gave; GenSpawn.Spawn(t, c, map, WipeMode.VanishOrMoveAside); put.Add(new KeyValuePair<ThingDef, IntVec3>(d, c));
                if (man != null && d.category == ThingCategory.Item) { var b = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); b.stackCount = Mathf.Min(7, d.stackLimit); man.inventory.innerContainer.TryAdd(b); }
            }
        }
        static int Total(Map map, ThingDef d) { var l = new List<Thing>(); ThingOwnerUtility.GetAllThingsRecursively(map, ThingRequest.ForDef(d), l, true, null, true); return l.Distinct().Sum(t => t.stackCount); }
        void Second()
        {
            var map = VT.Map; var man = map?.mapPawns.FreeColonistsSpawned.FirstOrDefault(); if (map == null) return;
            foreach (var p in put)
            {
                var k = (ThingDef)SameThings.Into[p.Key]; var here = p.Value.GetThingList(map);
                Say($"same: a {p.Key.defName} that showed up: on the floor {here.Where(t => t.def == p.Key).Sum(t => t.stackCount)} left, {Total(map, k)} of {k.defName} anywhere ({string.Join(", ", map.listerThings.ThingsOfDef(k).Take(4).Select(t => t.stackCount + " at " + t.Position).ToArray())}); in the bag {man?.inventory.innerContainer.Where(t => t.def == p.Key).Sum(t => t.stackCount)} left, {man?.inventory.innerContainer.Where(t => t.def == k).Sum(t => t.stackCount)} of {k.defName}");
            }
            Say("same: done");
        }
    }
}
