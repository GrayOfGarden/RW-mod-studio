// Studio Events: FOOD THAT TASTES OF WHAT IT IS MADE OF (plan 6, D1; makerkitchen.js). A StudioKitchenDef says:
//  - tastes: which ingredients are sweet, salty, spicy… and what each taste does to whoever eats it (mood, a hediff).
//  - pairs: two tastes that go well (or badly) together in one dish.
//  - each person likes one taste and dislikes another (it is always the same for each person, nothing is saved).
//  - eating the same thing again and again gets boring; eating different things is a pleasure.
// Sauces and spices (CompProperties_StudioSauce on an item): whoever cooks puts one in the dish if there is any near the kitchen.
// Every meal that keeps its ingredients takes part, of the game or of another mod: the comp is added when the game starts.
// The person gets ONE thought about each meal, that says why. The dish shows a touch of the colour of what it tastes of.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class StudioTaste
    {
        public string id; [MustTranslate] public string label;
        public Color color = Color.white;
        public List<ThingDef> things = new List<ThingDef>(); public List<ThingCategoryDef> categories = new List<ThingCategoryDef>();   // a thing by its name wins over its category
        public float mood; public HediffDef gives; public float severity = 0.3f;
    }
    public class StudioTastePair { public string a, b; [MustTranslate] public string label; public float mood = 3f; public HediffDef gives; public float severity = 0.3f; }

    public class StudioKitchenDef : Def
    {
        public List<StudioTaste> tastes = new List<StudioTaste>(); public List<StudioTastePair> pairs = new List<StudioTastePair>();
        public float liked = 4f, disliked = -4f;                      // the taste a person likes and the one they do not; 0 = no such thing
        public int boredAfter = 4; public float bored = -3f;          // the same dish this many times in a row; 0 = never
        public int varied = 4; public float variety = 3f;             // this many different dishes in a row; 0 = never
        public float nearKitchen = 8f;                                // how far a sauce may be from whoever cooks
        public ThoughtDef thought; [NoTranslate] public string garnish;
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e; if (thought == null) yield return "no thought: nobody notices what they eat";
            foreach (var p in pairs) foreach (var x in new[] { p.a, p.b }) if (!tastes.Any(t => t.id == x)) yield return "a pair speaks of a taste that is not there: " + x;
        }
        public StudioTaste Taste(string id) => tastes.FirstOrDefault(t => t.id == id);
        Dictionary<ThingDef, List<StudioTaste>> known = new Dictionary<ThingDef, List<StudioTaste>>();
        public List<StudioTaste> Of(ThingDef d)
        {
            if (known.TryGetValue(d, out var l)) return l; var s = d.GetCompProperties<CompProperties_StudioSauce>();
            l = s != null ? tastes.Where(t => t.id == s.taste).ToList() : tastes.Where(t => t.things.Contains(d)).ToList(); if (l.Count == 0 && s == null) { var one = tastes.FirstOrDefault(t => t.categories.Any(c => c.ContainedInThisOrDescendant(d))); if (one != null) l.Add(one); }
            return known[d] = l;
        }
    }

    /// <summary>What a dish is for somebody: how much they like it, and why.</summary>
    public class DishSays { public float mood; public bool liked, disliked, bored, varied; public List<string> why = new List<string>(); public List<string> title = new List<string>(); }

    [StaticConstructorOnStartup]
    public static class StudioKitchen
    {
        public static readonly StudioKitchenDef Def;
        static StudioKitchen()
        {
            Def = DefDatabase<StudioKitchenDef>.AllDefsListForReading.FirstOrDefault(); if (Def == null) return;
            foreach (var o in DefDatabase<StudioKitchenDef>.AllDefsListForReading.Where(k => k != Def)) { Def.tastes.AddRange(o.tastes.Where(t => Def.Taste(t.id) == null)); Def.pairs.AddRange(o.pairs.Where(p => !Def.pairs.Any(q => q.a == p.a && q.b == p.b || q.a == p.b && q.b == p.a))); }   // two kitchens are one
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.comps != null && d.ingestible != null && d.ingestible.IsMeal && d.comps.Any(c => c is CompProperties_Ingredients) && !d.comps.Any(c => c is CompProperties_StudioDish)) d.comps.Add(new CompProperties_StudioDish());
            StudioThingWhen.Tastes = (t, id) => t.TryGetComp<CompStudioDish>() is CompStudioDish c ? c.Tastes.Any(x => x.id == id) : Def.Of(t.def).Any(x => x.id == id);
            StudioWhen.Likes = (p, id) => Likes(p)?.id == id;
        }
        // always the same for the same person
        static StudioTaste Pick(Pawn p, int salt, StudioTaste not) { var l = Def.tastes.Where(t => t != not).ToList(); return l.Count == 0 ? null : l[(Gen.HashCombineInt(p.thingIDNumber, salt) & 0x7fffffff) % l.Count]; }
        public static StudioTaste Likes(Pawn p) => Def == null || Def.liked == 0f ? null : Pick(p, 7411, null);
        public static StudioTaste Dislikes(Pawn p) => Def == null || Def.disliked == 0f ? null : Pick(p, 9973, Likes(p));
        public static bool Eats(Pawn p) => p != null && p.RaceProps.Humanlike && p.needs?.mood != null;

        public static DishSays Say(CompStudioDish dish, Pawn p, bool now)
        {
            var r = new DishSays(); var T = dish.Tastes; string S(float m) => m > 0 ? "+" + m.ToString("0.#") : m.ToString("0.#");
            void Add(float m, string why) { r.mood += m; if (m != 0f) r.why.Add(why + " (" + S(m) + ")"); }
            foreach (var t in T) Add(t.mood, t.label); if (dish.sauce?.GetCompProperties<CompProperties_StudioSauce>() is CompProperties_StudioSauce s) Add(s.mood, dish.sauce.label);
            foreach (var x in Def.pairs) if (T.Any(t => t.id == x.a) && T.Any(t => t.id == x.b)) Add(x.mood, x.label.NullOrEmpty() ? Def.Taste(x.a)?.label + " + " + Def.Taste(x.b)?.label : x.label);
            var like = Likes(p); var no = Dislikes(p);
            if (like != null && T.Contains(like)) { r.liked = true; Add(Def.liked, StudioSay.T("their favourite taste: ", "su sabor favorito: ") + like.label); } if (no != null && T.Contains(no)) { r.disliked = true; Add(Def.disliked, StudioSay.T("they cannot stand this taste: ", "no soporta este sabor: ") + no.label); }
            if (now && GameComponent_StudioKitchen.Of() is GameComponent_StudioKitchen g)
            {
                var past = g.Past(p); string me = dish.Kind; int same = past.AsEnumerable().Reverse().TakeWhile(k => k == me).Count() + 1; g.Ate(p, me);
                if (Def.boredAfter > 0 && same >= Def.boredAfter) { r.bored = true; Add(Def.bored, StudioSay.T("the same again: ", "otra vez lo mismo: ") + same + StudioSay.T(" times", " veces")); }
                past = g.Past(p); if (!r.bored && Def.varied > 1 && past.Count >= Def.varied && past.Skip(past.Count - Def.varied).Distinct().Count() == Def.varied) { r.varied = true; Add(Def.variety, StudioSay.T("something different every time", "cada vez algo distinto")); }
            }
            return r;
        }
        public static void Give(Pawn p, HediffDef h, float severity) { if (h == null || p.health == null) return; HealthUtility.AdjustSeverity(p, h, severity); }

        /// <summary>The sauce whoever cooks would use for this dish: the one that goes best with it, of those near the kitchen.</summary>
        public static Thing Best(Pawn cook, CompStudioDish dish)
        {
            if (Def == null || cook?.Map == null) return null; Thing best = null; float top = 0f; var T = dish.Tastes;
            foreach (var d in Sauces) foreach (var t in cook.Map.listerThings.ThingsOfDef(d))
            {
                if (t.IsForbidden(cook) || !t.Position.InHorDistOf(cook.Position, Def.nearKitchen) || t.stackCount < Needs(d, dish.parent) || !(t.TryGetComp<CompStudioSauce>()?.use ?? false)) continue;
                var s = d.GetCompProperties<CompProperties_StudioSauce>(); var mine = Def.Taste(s.taste); float v = 1f + s.mood + (mine != null && !T.Contains(mine) ? mine.mood + 0.5f : 0f); if (mine != null) foreach (var x in Def.pairs) if (x.a == s.taste && T.Any(q => q.id == x.b) || x.b == s.taste && T.Any(q => q.id == x.a)) v += x.mood;
                v -= t.Position.DistanceTo(cook.Position) * 0.01f; if (v > top) { top = v; best = t; }
            }
            return best;
        }
        static List<ThingDef> sauces; public static List<ThingDef> Sauces => sauces ?? (sauces = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.HasComp(typeof(CompStudioSauce))).ToList());
        public static int Needs(ThingDef sauce, Thing dish) => Mathf.Max(1, Mathf.CeilToInt(dish.stackCount / Mathf.Max(0.01f, sauce.GetCompProperties<CompProperties_StudioSauce>().dishes)));
    }

    /// <summary>A sauce or a spice: near the kitchen, whoever cooks puts it in the dish.</summary>
    public class CompProperties_StudioSauce : CompProperties
    {
        public string taste; public float mood; public HediffDef gives; public float severity = 0.3f;
        public float dishes = 4f;                                     // how many dishes come out of each one
        public CompProperties_StudioSauce() { compClass = typeof(CompStudioSauce); }
    }
    public class CompStudioSauce : ThingComp
    {
        public bool use = true; public CompProperties_StudioSauce Props => (CompProperties_StudioSauce)props;
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref use, "studioUse", true); }
        public override void PostSplitOff(Thing piece) { base.PostSplitOff(piece); if (piece.TryGetComp<CompStudioSauce>() is CompStudioSauce c) c.use = use; }
        public override string CompInspectStringExtra() { var k = StudioKitchen.Def; if (k == null) return null; var t = k.Taste(Props.taste); return (t == null ? "" : StudioSay.T("Tastes: ", "Sabe: ") + t.label + "\n") + StudioSay.T("Whoever cooks uses it if it is less than ", "Quien cocina la usa si está a menos de ") + k.nearKitchen.ToString("0") + StudioSay.T(" squares away.", " casillas."); }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            yield return new Command_Toggle { defaultLabel = StudioSay.T("Use it to cook", "Usarla al cocinar"), defaultDesc = StudioSay.T("Without this nobody puts it in the food.", "Sin esto nadie la pone en la comida."), icon = parent.def.uiIcon, isActive = () => use, toggleAction = () => use = !use };
        }
    }

    /// <summary>On every meal that keeps its ingredients (added when the game starts).</summary>
    public class CompProperties_StudioDish : CompProperties { public CompProperties_StudioDish() { compClass = typeof(CompStudioDish); } }
    public class CompStudioDish : ThingComp
    {
        public ThingDef sauce; List<StudioTaste> found; int foundFor = -1;
        CompIngredients In => parent.TryGetComp<CompIngredients>();
        public List<StudioTaste> Tastes
        {
            get
            {
                if (StudioKitchen.Def == null) return new List<StudioTaste>(); var l = In?.ingredients; int k = (l?.Count ?? 0) * 7 + (sauce == null ? 0 : 3) + (l == null ? 0 : l.Sum(d => d.shortHash)); if (found != null && foundFor == k) return found; foundFor = k;
                found = (l ?? new List<ThingDef>()).Concat(sauce == null ? new ThingDef[0] : new[] { sauce }).SelectMany(d => StudioKitchen.Def.Of(d)).Distinct().ToList(); return found;
            }
        }
        /// <summary>What it is, to know if it is the same again: the dish, what is in it and its sauce.</summary>
        public string Kind => parent.def.defName + "|" + string.Join(",", (In?.ingredients ?? new List<ThingDef>()).Select(d => d.defName).OrderBy(x => x)) + "|" + sauce?.defName;
        public override void PostExposeData() { base.PostExposeData(); Scribe_Defs.Look(ref sauce, "studioSauce"); }
        public override bool AllowStackWith(Thing other) => base.AllowStackWith(other) && other.TryGetComp<CompStudioDish>()?.sauce == sauce;
        public override void PostSplitOff(Thing piece) { base.PostSplitOff(piece); if (piece != parent && piece.TryGetComp<CompStudioDish>() is CompStudioDish c) c.sauce = sauce; }
        public override string TransformLabel(string label) => sauce == null ? label : label + StudioSay.T(" with ", " con ") + sauce.label;
        public override void Notify_RecipeProduced(Pawn cook)
        {
            base.Notify_RecipeProduced(cook); if (sauce != null) return; var s = StudioKitchen.Best(cook, this); if (s == null) return; int n = StudioKitchen.Needs(s.def, parent); sauce = s.def; s.SplitOff(n).Destroy();
        }
        public override void PostIngested(Pawn p)
        {
            base.PostIngested(p); var k = StudioKitchen.Def; if (k == null || !StudioKitchen.Eats(p)) return;
            var r = StudioKitchen.Say(this, p, true); var T = Tastes; foreach (var t in T) StudioKitchen.Give(p, t.gives, t.severity);
            foreach (var x in k.pairs) if (x.gives != null && T.Any(t => t.id == x.a) && T.Any(t => t.id == x.b)) StudioKitchen.Give(p, x.gives, x.severity); if (sauce?.GetCompProperties<CompProperties_StudioSauce>() is CompProperties_StudioSauce s) StudioKitchen.Give(p, s.gives, s.severity);
            if (k.thought != null && r.why.Count > 0)
            {
                p.needs.mood.thoughts.memories.RemoveMemoriesOfDef(k.thought); var th = (Thought_StudioDish)ThoughtMaker.MakeThought(k.thought);
                th.what = parent.LabelNoCount.CapitalizeFirst() + (T.Count == 0 ? "" : ": " + string.Join(", ", T.Select(t => t.label))); th.why = string.Join("\n", r.why.Select(w => " - " + w)); th.mood = Mathf.Round(r.mood * 10f) / 10f; p.needs.mood.thoughts.memories.TryGainMemory(th);
            }
            if (r.liked) StudioPeople.Tell(p, Trigger.AteLiked, parent); if (r.disliked) StudioPeople.Tell(p, Trigger.AteDisliked, parent); if (r.bored) StudioPeople.Tell(p, Trigger.AteSame, parent); if (r.varied) StudioPeople.Tell(p, Trigger.AteVaried, parent);
        }
        public override string CompInspectStringExtra()
        {
            if (StudioKitchen.Def == null) return null; var T = Tastes; if (T.Count == 0) return null; string s = StudioSay.T("Tastes: ", "Sabe: ") + string.Join(", ", T.Select(t => t.label));
            var all = parent.MapHeld?.mapPawns.FreeColonists.Where(StudioKitchen.Eats).ToList(); if (all == null || all.Count == 0) return s;
            var yes = all.Where(p => T.Contains(StudioKitchen.Likes(p))).Select(p => p.LabelShort).ToList(); var no = all.Where(p => T.Contains(StudioKitchen.Dislikes(p))).Select(p => p.LabelShort).ToList(); string L(List<string> l) => string.Join(", ", l.Take(5)) + (l.Count > 5 ? "…" : "");
            if (yes.Count > 0) s += "\n" + StudioSay.T("Loved by: ", "Le encanta a: ") + L(yes); if (no.Count > 0) s += "\n" + StudioSay.T("Not for: ", "No le gusta a: ") + L(no); return s;
        }
        // a touch of the colour of what it tastes of, on top of the plate (the sauce first)
        public override void PostPrintOnto(SectionLayer layer)
        {
            base.PostPrintOnto(layer); var k = StudioKitchen.Def; if (k == null || k.garnish.NullOrEmpty()) return; var T = Tastes; if (T.Count == 0) return; var c = T[T.Count - 1].color;
            var size = parent.Graphic.drawSize * (sauce != null ? 0.62f : 0.42f); Printer_Plane.PrintPlane(layer, parent.TrueCenter() + new Vector3(0f, 0.02f, 0.04f), size, MaterialPool.MatFrom(k.garnish, ShaderDatabase.Cutout, c));
        }
    }

    /// <summary>One thought for each meal: what it was and why they liked it or not.</summary>
    public class Thought_StudioDish : Thought_Memory
    {
        public string what, why; public float mood;
        public override string LabelCap => what ?? base.LabelCap;
        public override string Description => base.Description + (why.NullOrEmpty() ? "" : "\n\n" + why);
        public override float MoodOffset() => ThoughtUtility.ThoughtNullified(pawn, def) ? 0f : mood;
        public override void ExposeData() { base.ExposeData(); Scribe_Values.Look(ref what, "what"); Scribe_Values.Look(ref why, "why"); Scribe_Values.Look(ref mood, "mood"); }
    }

    /// <summary>The last dishes of each person.</summary>
    public class GameComponent_StudioKitchen : GameComponent
    {
        Dictionary<int, string> past = new Dictionary<int, string>();
        public GameComponent_StudioKitchen(Game g) { }
        public static GameComponent_StudioKitchen Of() => Current.Game?.GetComponent<GameComponent_StudioKitchen>();
        public List<string> Past(Pawn p) => past.TryGetValue(p.thingIDNumber, out var s) && s.Length > 0 ? s.Split(';').ToList() : new List<string>();
        public void Ate(Pawn p, string kind) { var l = Past(p); l.Add(kind); int most = Mathf.Max(8, StudioKitchen.Def.boredAfter + 1, StudioKitchen.Def.varied + 1); while (l.Count > most) l.RemoveAt(0); past[p.thingIDNumber] = string.Join(";", l); }
        public override void ExposeData() { Scribe_Collections.Look(ref past, "studioPastDishes", LookMode.Value, LookMode.Value); if (past == null) past = new Dictionary<int, string>(); }
    }
}
