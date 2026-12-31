// Studio Events, part 27: POOLS - "pick at random from a list", for anything.
// A pool is a list of entries, each with a weight (how likely it is). An entry can be:
//   - a def of any kind by its name (an item, a material, a creature kind, a hediff, a gene, a trait, an ability, a
//     thought, a mental state, an incident...), with an amount;
//   - a number or a range of numbers ("5~10"), a name or a word (text), a colour or a palette (several colours);
//   - a hit effect (what a bullet does: the same list as "what the projectile does");
//   - another pool (rolled again: pools inside pools);
//   - "every ... in the game" (every gun, every animal, every metal... the game's, the DLCs' and every mod's), narrowed
//     by filters: value, body size, wildness, tech level, which mod, a tag, and names left out.
// Used by: the rule action "pick from a pool" (Action_Pool), random summons, ROLLED ITEMS (Rolled.cs: the magic random
// gun - its look, palette, name, stat points and bullet), the stand helpers (StandBond.cs) and hit effects (HitKind.Pool).
// A StudioPoolDef is a pool with a name, shared by everything that names it; a StudioPool is written inline.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    /// <summary>"Every ... in the game": a whole group of defs as one entry.</summary>
    public enum PoolSource
    {
        None, Guns, MeleeWeapons, Weapons, Apparel, Items, Materials, Metals, Woods, Stones, Fabrics, Animals, Creatures,
        Mechs, Insects, PeopleKinds, Hediffs, Genes, Traits, Abilities, Plants, Buildings, Drugs, Foods, Thoughts, MentalStates
    }

    public class StudioPoolEntry
    {
        public float weight = 1f;
        public string def;                    // a def by name (any kind; `type` narrows it: ThingDef, HediffDef, PawnKindDef...)
        public string type;
        public IntRange amount = new IntRange(1, 1);   // items: how many; hediffs: severity x 0.1 when no number is given
        [MustTranslate] public string text;   // a name or a word (bullet pools: pierce, homing, instant, fullRange, throughWalls)
        public string number;                 // "5" or "5~10"
        public string color;                  // "#ff8800" or "(1,0.5,0)"
        public List<string> colors;           // a palette: the first is the main colour, the second the second colour
        public StudioPoolDef pool;            // another pool, rolled again
        public StudioHitEffect effect;        // a hit effect (bullets, hit rules)
        public PoolSource source = PoolSource.None;
        // filters for "every ... in the game" (-1 = no limit)
        public float minValue = -1f, maxValue = -1f;     // market value
        public float minSize = -1f, maxSize = -1f;       // creatures: body size
        public float maxWildness = -1f;                  // animals: 0 tame .. 1 wild
        public TechLevel minTech = TechLevel.Undefined, maxTech = TechLevel.Undefined;
        public string mod;                    // only from this mod (its name or package id contains this; "Core" = the base game)
        public string tag;                    // a weapon / trade / apparel tag, a category, or a part of the def name
        public List<string> exclude;          // def names left out
        public bool onlyOtherMods = false;    // not from this mod itself
        // how picks of ONE roll look at each other (makes the result look designed, not like garbage):
        public List<string> tags;             // words about this entry ("fire", "cold", "scary"): the others can name them
        public List<string> goesWith;         // a tag, def name or word: when one like that was already picked, this is `goesFactor` times as likely
        public float goesFactor = 3f;
        public List<string> neverWith;        // ... and with one of these, never (it works both ways)

        [Unsaved] Def resolved; [Unsaved] bool resolvedDone;
        [Unsaved] List<Def> members;
        public Def Def
        {
            get
            {
                if (!resolvedDone) { resolvedDone = true; resolved = StudioPools.FindDef(def, type); if (resolved == null && !def.NullOrEmpty()) Log.WarningOnce("[Studio Events] pool: nothing called " + def + (type.NullOrEmpty() ? "" : " (" + type + ")"), def.GetHashCode()); }
                return resolved;
            }
        }
        public List<Def> Members => members ??= StudioPools.Members(this);
        public bool HasNumber => !number.NullOrEmpty();
        public float RollNumber()
        {
            if (number.NullOrEmpty()) return 0f;
            try { var r = FloatRange.FromString(number.Contains("~") ? number : number + "~" + number); return r.RandomInRange; }
            catch { return 0f; }
        }
        public string Describe()
        {
            if (!text.NullOrEmpty()) return text;
            if (effect != null) return effect.kind.ToString();
            if (pool != null) return pool.LabelCap;
            if (source != PoolSource.None) return "every " + source;
            if (Def != null) return Def.LabelCap;
            if (HasNumber) return number;
            return color ?? "?";
        }
    }

    /// <summary>A pool written inline (or `use`: a named pool).</summary>
    public class StudioPool
    {
        public List<StudioPoolEntry> entries = new List<StudioPoolEntry>();
        public IntRange picks = new IntRange(1, 1);   // how many picks each time
        public bool unique = true;                      // the same entry (or def) once per roll
        public StudioPoolDef use;
        public List<StudioPoolEntry> Entries => use != null ? use.entries : entries;
        public IntRange Picks => use != null ? use.picks : picks;
        public bool Unique => use != null ? use.unique : unique;
        public bool Empty => Entries == null || Entries.Count == 0;
        public List<StudioPick> Roll(int count = -1) => StudioPools.Roll(Entries, count >= 0 ? count : Picks.RandomInRange, Unique);
        public StudioPick RollOne() => StudioPools.Roll(Entries, 1, Unique).FirstOrDefault();
    }

    /// <summary>A named pool, shared by everything that names it.</summary>
    public class StudioPoolDef : Def
    {
        public List<StudioPoolEntry> entries = new List<StudioPoolEntry>();
        public IntRange picks = new IntRange(1, 1);
        public bool unique = true;
        public List<StudioPick> Roll(int count = -1) => StudioPools.Roll(entries, count >= 0 ? count : picks.RandomInRange, unique);
    }

    /// <summary>One result of a roll.</summary>
    public class StudioPick
    {
        public StudioPoolEntry entry;         // the entry it came from
        public int index = -1;                // its place in the list (rolled items keep it in the save)
        public Def def;
        public string text;
        public float number; public bool hasNumber;
        public Color color = Color.white; public bool hasColor;
        public List<Color> palette;
        public StudioHitEffect effect;
        public int amount = 1;
        public string Label => def != null ? (string)def.LabelCap : !text.NullOrEmpty() ? text : hasNumber ? number.ToString("0.##") : effect != null ? effect.kind.ToString() : hasColor ? "#" + ColorUtility.ToHtmlStringRGB(color) : "?";
    }

    public static class StudioPools
    {
        // ---- finding a def by its name ----
        static readonly string[] SearchOrder = { "ThingDef", "PawnKindDef", "HediffDef", "GeneDef", "TraitDef", "AbilityDef", "ThoughtDef", "MentalStateDef", "InspirationDef", "IncidentDef", "GameConditionDef", "DamageDef", "SkillDef", "NeedDef", "XenotypeDef", "FactionDef", "StatDef", "SoundDef", "FleckDef", "EffecterDef", "TerrainDef" };
        public static Type DefType(string name)
        {
            if (name.NullOrEmpty()) return null;
            foreach (var n in new[] { name, "RimWorld." + name, "Verse." + name })
            {
                var t = GenTypes.GetTypeInAnyAssembly(n);
                if (t != null && typeof(Def).IsAssignableFrom(t)) return t;
            }
            return null;
        }
        public static Def FindDef(string name, string type)
        {
            if (name.NullOrEmpty()) return null;
            var tt = DefType(type);
            if (tt != null) return GenDefDatabase.GetDefSilentFail(tt, name, false);
            foreach (var n in SearchOrder)
            {
                var t = DefType(n);
                if (t == null) continue;
                var d = GenDefDatabase.GetDefSilentFail(t, name, false);
                if (d != null) return d;
            }
            return null;
        }

        // ---- "every ... in the game" ----
        static float Wild(ThingDef race)
        {
            var st = DefDatabase<StatDef>.GetNamedSilentFail("Wildness");
            if (st != null) return race.GetStatValueAbstract(st);
            var f = typeof(RaceProperties).GetField("wildness");
            return f != null && race.race != null ? (float)f.GetValue(race.race) : 0.5f;
        }
        static bool Tagged(Def d, string tag)
        {
            if (tag.NullOrEmpty()) return true;
            var low = tag.ToLowerInvariant();
            if (d.defName.ToLowerInvariant().Contains(low)) return true;
            if (d is ThingDef td)
            {
                if (td.weaponTags != null && td.weaponTags.Any(x => x.ToLowerInvariant() == low)) return true;
                if (td.tradeTags != null && td.tradeTags.Any(x => x.ToLowerInvariant() == low)) return true;
                if (td.apparel?.tags != null && td.apparel.tags.Any(x => x.ToLowerInvariant() == low)) return true;
                if (td.thingCategories != null && td.thingCategories.Any(c => c.defName.ToLowerInvariant() == low)) return true;
                if (td.stuffProps?.categories != null && td.stuffProps.categories.Any(c => c.defName.ToLowerInvariant() == low)) return true;
            }
            if (d is PawnKindDef k && k.race != null) return Tagged(k.race, tag);
            return false;
        }
        static bool FromMod(Def d, string mod)
        {
            if (mod.NullOrEmpty()) return true;
            var m = d.modContentPack; if (m == null) return false;
            var low = mod.ToLowerInvariant();
            if (low == "core" || low == "base game" || low == "rimworld") return m.IsCoreMod;
            return (m.Name ?? "").ToLowerInvariant().Contains(low) || (m.PackageId ?? "").ToLowerInvariant().Contains(low);
        }
        static IEnumerable<Def> Raw(PoolSource s)
        {
            var things = DefDatabase<ThingDef>.AllDefsListForReading;
            var kinds = DefDatabase<PawnKindDef>.AllDefsListForReading;
            // things a player could hold: not a turret's own gun, not hidden from menus
            bool Usable(ThingDef t) => t.category == ThingCategory.Item && !t.destroyOnDrop && t.BaseMarketValue > 0f && t.generateAllowChance > 0f;
            switch (s)
            {
                case PoolSource.Guns: return things.Where(t => t.IsRangedWeapon && Usable(t) && t.Verbs != null && t.Verbs.Any(v => v.defaultProjectile != null));
                case PoolSource.MeleeWeapons: return things.Where(t => t.IsMeleeWeapon && Usable(t) && !t.IsStuff);
                case PoolSource.Weapons: return things.Where(t => t.IsWeapon && Usable(t) && !t.IsStuff && (!t.IsRangedWeapon || t.Verbs.Any(v => v.defaultProjectile != null)));
                case PoolSource.Apparel: return things.Where(t => t.IsApparel && Usable(t));
                case PoolSource.Items: return things.Where(t => t.category == ThingCategory.Item && t.EverHaulable && !t.IsCorpse && !t.destroyOnDrop && t.BaseMarketValue > 0f && !t.IsWeapon && !t.IsApparel && t.thingClass != typeof(MinifiedThing));
                case PoolSource.Materials: return things.Where(t => t.IsStuff);
                case PoolSource.Metals: return things.Where(t => t.IsStuff && t.stuffProps.categories.Contains(StuffCategoryDefOf.Metallic));
                case PoolSource.Woods: return things.Where(t => t.IsStuff && t.stuffProps.categories.Contains(StuffCategoryDefOf.Woody));
                case PoolSource.Stones: return things.Where(t => t.IsStuff && t.stuffProps.categories.Contains(StuffCategoryDefOf.Stony));
                case PoolSource.Fabrics: return things.Where(t => t.IsStuff && (t.stuffProps.categories.Contains(StuffCategoryDefOf.Fabric) || t.stuffProps.categories.Any(c => c.defName == "Leathery")));
                case PoolSource.Animals: return kinds.Where(k => k.RaceProps != null && k.RaceProps.Animal && !k.RaceProps.Dryad && k.race.tradeTags?.Contains("AnimalInsectSpace") != true);
                case PoolSource.Creatures: return kinds.Where(k => k.RaceProps != null && !k.RaceProps.Humanlike);
                case PoolSource.Mechs: return kinds.Where(k => k.RaceProps != null && k.RaceProps.IsMechanoid);
                case PoolSource.Insects: return kinds.Where(k => k.RaceProps != null && k.RaceProps.FleshType == FleshTypeDefOf.Insectoid);
                case PoolSource.PeopleKinds: return kinds.Where(k => k.RaceProps != null && k.RaceProps.Humanlike);
                case PoolSource.Hediffs: return DefDatabase<HediffDef>.AllDefsListForReading.Where(h => !typeof(Hediff_Injury).IsAssignableFrom(h.hediffClass) && !typeof(Hediff_MissingPart).IsAssignableFrom(h.hediffClass) && h.hediffClass != typeof(Hediff_AddedPart));
                case PoolSource.Genes: return DefDatabase<GeneDef>.AllDefsListForReading.Where(g => g.canGenerateInGeneSet);
                case PoolSource.Traits: return DefDatabase<TraitDef>.AllDefsListForReading;
                case PoolSource.Abilities: return DefDatabase<AbilityDef>.AllDefsListForReading;
                case PoolSource.Plants: return things.Where(t => t.plant != null);
                case PoolSource.Buildings: return things.Where(t => t.category == ThingCategory.Building && t.BuildableByPlayer);
                case PoolSource.Drugs: return things.Where(t => t.IsDrug);
                case PoolSource.Foods: return things.Where(t => t.IsNutritionGivingIngestible && !t.IsDrug && !t.IsCorpse);
                case PoolSource.Thoughts: return DefDatabase<ThoughtDef>.AllDefsListForReading.Where(t => t.durationDays > 0f && t.stages != null && t.stages.Count > 0 && typeof(Thought_Memory).IsAssignableFrom(t.ThoughtClass) && !typeof(Thought_MemorySocial).IsAssignableFrom(t.ThoughtClass));
                case PoolSource.MentalStates: return DefDatabase<MentalStateDef>.AllDefsListForReading.Where(m => m.Worker != null);
            }
            return Enumerable.Empty<Def>();
        }
        public static List<Def> Members(StudioPoolEntry e)
        {
            var me = typeof(StudioPools).Assembly;
            var pack = LoadedModManager.RunningModsListForReading.FirstOrDefault(m => m.assemblies.loadedAssemblies.Contains(me));
            var list = new List<Def>();
            foreach (var d in Raw(e.source))
            {
                try
                {
                    if (e.exclude != null && e.exclude.Contains(d.defName)) continue;
                    if (e.onlyOtherMods && pack != null && d.modContentPack == pack) continue;
                    if (!FromMod(d, e.mod) || !Tagged(d, e.tag)) continue;
                    var td = d as ThingDef ?? (d as PawnKindDef)?.race;
                    if (td != null)
                    {
                        float v = d is PawnKindDef pk ? pk.race.BaseMarketValue : td.BaseMarketValue;
                        if (e.minValue >= 0f && v < e.minValue) continue;
                        if (e.maxValue >= 0f && v > e.maxValue) continue;
                        if (td.race != null)
                        {
                            if (e.minSize >= 0f && td.race.baseBodySize < e.minSize) continue;
                            if (e.maxSize >= 0f && td.race.baseBodySize > e.maxSize) continue;
                            if (e.maxWildness >= 0f && Wild(td) > e.maxWildness) continue;
                        }
                        if (e.minTech != TechLevel.Undefined && td.techLevel != TechLevel.Undefined && td.techLevel < e.minTech) continue;
                        if (e.maxTech != TechLevel.Undefined && td.techLevel != TechLevel.Undefined && td.techLevel > e.maxTech) continue;
                    }
                    list.Add(d);
                }
                catch { }
            }
            if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] pool source " + e.source + ": " + list.Count + " defs" + (list.Count > 0 ? " (e.g. " + string.Join(", ", list.Take(4).Select(x => x.defName)) + ")" : ""));
            return list;
        }

        // ---- goes with / never with ----
        static bool Named(StudioPoolEntry e, Def d, string text, string word)
        {
            if (word.NullOrEmpty()) return false;
            bool Is(string s) => !s.NullOrEmpty() && string.Equals(s, word, StringComparison.OrdinalIgnoreCase);
            return (e != null && (Is(e.def) || Is(e.text) || Is(e.pool?.defName) || (e.tags != null && e.tags.Any(Is)))) || (d != null && (Is(d.defName) || Is(d.label))) || Is(text);
        }
        /// <summary>How much more (or less) likely an entry is after what was already picked: x goesFactor for each thing it goes with, 0 when never.</summary>
        public static float Fit(StudioPoolEntry e, List<StudioPick> had)
        {
            float f = 1f;
            foreach (var p in had)
            {
                if (e.neverWith != null && e.neverWith.Any(w => Named(p.entry, p.def, p.text, w))) return 0f;
                if (p.entry?.neverWith != null && p.entry.neverWith.Any(w => Named(e, e.def.NullOrEmpty() ? null : e.Def, e.text, w))) return 0f;
                if (e.goesWith != null && e.goesWith.Any(w => Named(p.entry, p.def, p.text, w))) f *= Mathf.Max(0f, e.goesFactor);
                else if (p.entry?.goesWith != null && p.entry.goesWith.Any(w => Named(e, e.def.NullOrEmpty() ? null : e.Def, e.text, w))) f *= Mathf.Max(0f, p.entry.goesFactor);
            }
            return f;
        }

        // ---- rolling ----
        public static List<StudioPick> Roll(List<StudioPoolEntry> entries, int count, bool unique, int depth = 0)
        {
            var res = new List<StudioPick>();
            if (entries == null || entries.Count == 0 || count <= 0 || depth > 6) return res;
            var usedEntries = new HashSet<int>(); var usedDefs = new HashSet<Def>();
            for (int n = 0; n < count; n++)
            {
                var open = Enumerable.Range(0, entries.Count).Where(i => entries[i] != null && entries[i].weight > 0f && (!unique || !usedEntries.Contains(i) || entries[i].source != PoolSource.None || entries[i].pool != null)).ToList();
                if (open.Count == 0) break;
                var fits = open.ToDictionary(i => i, i => entries[i].weight * (res.Count == 0 ? 1f : Fit(entries[i], res)));
                if (!open.Any(i => fits[i] > 0f)) break;     // nothing left that may be with what was picked
                int pickI = open.RandomElementByWeight(i => fits[i]);
                var e = entries[pickI];
                usedEntries.Add(pickI);
                StudioPick p = null;
                if (e.pool != null) { p = Roll(e.pool.entries, 1, true, depth + 1).FirstOrDefault(); if (p != null) p.index = pickI; }
                else
                {
                    p = new StudioPick { entry = e, index = pickI, text = e.text, effect = e.effect, amount = e.amount.RandomInRange };
                    if (e.source != PoolSource.None)
                    {
                        var m = e.Members.Where(d => (!unique || !usedDefs.Contains(d)) && !res.Any(had => had.entry?.neverWith != null && had.entry.neverWith.Any(w => Named(null, d, null, w)))).ToList();
                        if (m.Count == 0) continue;
                        p.def = m.RandomElement();
                    }
                    else p.def = e.Def;
                    if (e.HasNumber) { p.number = e.RollNumber(); p.hasNumber = true; }
                    if (e.colors != null && e.colors.Count > 0) { p.palette = e.colors.Select(ParseColor).ToList(); p.color = p.palette[0]; p.hasColor = true; }
                    else if (!e.color.NullOrEmpty()) { p.color = ParseColor(e.color); p.hasColor = true; }
                }
                if (p == null) continue;
                if (p.def != null) usedDefs.Add(p.def);
                res.Add(p);
            }
            return res;
        }
        public static Color ParseColor(string s)
        {
            if (s.NullOrEmpty()) return Color.white;
            s = s.Trim();
            if (ColorUtility.TryParseHtmlString(s.StartsWith("#") || s.StartsWith("(") ? s : "#" + s, out var c)) return c;
            try { return ParseHelper.FromString<Color>(s); } catch { return Color.white; }
        }

        // ---- doing what a pick is, to someone (the rule action, the stand helpers) ----
        /// <summary>What a pick does to a target: a hediff is given, a gene added, a trait gained, an ability learned, a
        /// thought or a mental state started, a creature summoned, an item spawned (or a weapon put in the hands, apparel
        /// put on), an incident or a world event started, a hit effect done, a damage done. Returns a short text.</summary>
        public static string Apply(StudioPick pick, Thing target, EventContext c, Action_Pool how)
        {
            if (pick == null) return null;
            var p = target as Pawn;
            var map = Runner.MapOf(target, c); var cell = Runner.CellOf(target, c);
            float sev = pick.hasNumber ? pick.number : (how != null && how.severity > 0f ? how.severity : 0.5f);
            if (pick.effect != null) { if (map != null) StudioHits.Apply(pick.effect, target, cell, map, c.Source, null, 0f, c.Source != null && c.Source.SpawnedOrAnyParentSpawned ? c.Source.DrawPos : cell.ToVector3Shifted()); return pick.effect.kind.ToString(); }
            switch (pick.def)
            {
                case HediffDef h when p != null:
                {
                    var had = p.health.hediffSet.GetFirstHediffOfDef(h);
                    if (had != null) had.Severity += sev; else { var nh = HediffMaker.MakeHediff(h, p); nh.Severity = sev; p.health.AddHediff(nh); }
                    return h.label;
                }
                case GeneDef g when p?.genes != null: if (!p.genes.HasActiveGene(g)) p.genes.AddGene(g, how?.xenogene ?? true); return g.label;
                case TraitDef tr when p?.story?.traits != null:
                {
                    if (p.story.traits.HasTrait(tr)) return null;
                    int degree = pick.hasNumber ? Mathf.RoundToInt(pick.number) : (tr.degreeDatas?.Count > 0 ? tr.degreeDatas.RandomElement().degree : 0);
                    p.story.traits.GainTrait(new Trait(tr, degree, true));
                    return tr.DataAtDegree(degree)?.label ?? tr.defName;
                }
                case AbilityDef ab when p?.abilities != null: if (p.abilities.GetAbility(ab) == null) p.abilities.GainAbility(ab); return ab.label;
                case ThoughtDef th when p?.needs?.mood != null: { var m = ThoughtMaker.MakeThought(th, null); if (m is Thought_Memory tm) p.needs.mood.thoughts.memories.TryGainMemory(tm, c.Source as Pawn); return th.label; }
                case MentalStateDef ms when p?.mindState?.mentalStateHandler != null: p.mindState.mentalStateHandler.TryStartMentalState(ms, null, true); return ms.label;
                case InspirationDef ins when p?.mindState?.inspirationHandler != null: p.mindState.inspirationHandler.TryStartInspiration(ins); return ins.label;
                case SkillDef sk when p?.skills != null: p.skills.Learn(sk, pick.hasNumber ? pick.number : 1000f, true); return sk.label;
                case NeedDef nd when p?.needs != null: { var n = p.needs.TryGetNeed(nd); if (n != null) n.CurLevel = Mathf.Clamp(n.CurLevel + (pick.hasNumber ? pick.number : 0.3f), 0f, n.MaxLevel); return nd.label; }
                case DamageDef dd: target?.TakeDamage(new DamageInfo(dd, pick.hasNumber ? pick.number : 10f, -1f, -1f, c.Source)); return dd.label;
                case PawnKindDef k: return Summon(k, pick.amount, map, cell, c, how);
                case ThingDef td when td.race != null:
                {
                    var k = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(x => x.race == td);
                    return k != null ? Summon(k, pick.amount, map, cell, c, how) : null;
                }
                case ThingDef td:
                {
                    if (map == null && p == null) return null;
                    var stuff = td.MadeFromStuff ? GenStuff.RandomStuffFor(td) : null;
                    var thing = ThingMaker.MakeThing(td, stuff);
                    thing.TryGetComp<CompQuality>()?.SetQuality(QualityUtility.GenerateQualityRandomEqualChance(), ArtGenerationContext.Outsider);
                    if (p != null && td.IsWeapon && how != null && how.equip && p.equipment != null)
                    {
                        if (p.equipment.Primary != null) p.equipment.TryTransferEquipmentToContainer(p.equipment.Primary, p.inventory.innerContainer);
                        p.equipment.AddEquipment((ThingWithComps)thing);
                        return td.label;
                    }
                    if (p != null && td.IsApparel && how != null && how.equip && p.apparel != null && ApparelUtility.HasPartsToWear(p, td)) { p.apparel.Wear((Apparel)thing, true); return td.label; }
                    thing.stackCount = Mathf.Clamp(pick.amount, 1, td.stackLimit);
                    if (map != null) GenPlace.TryPlaceThing(thing, cell, map, ThingPlaceMode.Near); else p.inventory?.innerContainer.TryAdd(thing);
                    return td.label + (thing.stackCount > 1 ? " x" + thing.stackCount : "");
                }
                case IncidentDef inc:
                {
                    var parms = StorytellerUtility.DefaultParmsNow(inc.category, (IIncidentTarget)map ?? Find.World);
                    if (inc.Worker.CanFireNow(parms)) inc.Worker.TryExecute(parms);
                    return inc.label;
                }
                case GameConditionDef gc when map != null: map.gameConditionManager.RegisterCondition(GameConditionMaker.MakeCondition(gc, Mathf.RoundToInt((pick.hasNumber ? pick.number : 1f) * 60000f))); return gc.label;
            }
            return pick.Label;
        }
        static string Summon(PawnKindDef k, int count, Map map, IntVec3 cell, EventContext c, Action_Pool how)
        {
            if (map == null || !cell.IsValid) return null;
            var fac = how == null || how.forCaster ? (c.holder?.Faction ?? Faction.OfPlayer) : null;
            if (k.RaceProps.Humanlike && fac == null) fac = Find.FactionManager.RandomEnemyFaction(false, false, false);
            for (int i = 0; i < Mathf.Max(1, count); i++)
            {
                var np = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, k.RaceProps.Animal && fac != null && !fac.IsPlayer ? null : fac));
                var at = CellFinder.RandomClosewalkCellNear(cell, map, 2);
                GenSpawn.Spawn(np, at, map);
                FleckMaker.Static(at, map, FleckDefOf.PsycastSkipInnerExit, 1f);
                if (fac == Faction.OfPlayer && np.Faction != Faction.OfPlayer) np.SetFaction(Faction.OfPlayer);
                if (how != null && how.manhunter && np.RaceProps.Animal) np.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.ManhunterPermanent);
                if (np.training != null && np.Faction == Faction.OfPlayer && c.holder != null)
                    foreach (var td in DefDatabase<TrainableDef>.AllDefs) if (np.training.CanAssignToTrain(td).Accepted) np.training.Train(td, c.holder, true);
                if (how != null && how.hours > 0f) GameComponent_Temporary.Add(np, Mathf.RoundToInt(how.hours * 2500));
            }
            return k.label + (count > 1 ? " x" + count : "");
        }
    }

    /// <summary>Rule action: pick from a pool (named or written here) and do what was picked to the target.</summary>
    public class Action_Pool : EventAction
    {
        public StudioPoolDef poolDef;
        public StudioPool pool;
        public int picks = -1;               // -1: the pool's own number of picks
        public float severity = 0f;          // hediffs without a number: this severity (0 = 0.5)
        public bool xenogene = true;
        public bool equip = true;            // a weapon goes into the hands, apparel is put on (else they appear on the ground)
        public bool forCaster = true;        // summoned creatures fight for the one the rule belongs to
        public bool manhunter = false;
        public float hours = 0f;             // summoned creatures vanish after this many hours (0 = they stay)
        [MustTranslate] public string message;   // "{PAWN} got {PICK}" (empty: no message)
        public override void Do(EventContext c, Thing t)
        {
            var list = poolDef != null ? poolDef.Roll(picks) : pool?.Roll(picks);
            if (list == null || list.Count == 0) return;
            var done = new List<string>();
            foreach (var pk in list)
            {
                try { var s = StudioPools.Apply(pk, t, c, this); if (!s.NullOrEmpty()) done.Add(s); }
                catch (Exception e) { Log.WarningOnce("[Studio Events] pool pick " + pk.Label + ": " + e.Message, pk.Label.GetHashCode()); }
            }
            c.pick = string.Join(", ", done);
            if (Prefs.DevMode) Log.Message("[Studio Events] pool picked for " + (t?.LabelShort ?? "?") + ": " + c.pick);
            if (Prefs.DevMode && SelfTest.On) StudioPoolTest.picked += done.Count;
            if (!message.NullOrEmpty() && done.Count > 0)
                Messages.Message(message.Replace("{PAWN}", t?.LabelShort ?? "").Replace("{PICK}", c.pick), new LookTargets(t), MessageTypeDefOf.NeutralEvent, false);
        }
    }
}
