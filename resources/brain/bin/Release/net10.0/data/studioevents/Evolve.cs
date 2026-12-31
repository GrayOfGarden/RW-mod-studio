// Studio Events, part 35: ANIMALS THAT EVOLVE - now and then an animal is born with a change (its colour, its size, horns...), and
// its children may keep it. A change is a hediff (its tint, its pictures and its numbers are the game's own fields) with
// ModExtension_StudioMutation; CompProperties_StudioEvolve on the race says which ones may come and how often;
// StudioEvolveDef gives it to any animals of the game without touching their own files. Every animal keeps
// its family: the "Family" button shows its parents and grandparents with their changes, also the ones that died long ago.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    /// <summary>On a HediffDef: it is a change an animal can be born with.</summary>
    public class ModExtension_StudioMutation : DefModExtension
    {
        public float size = 1f;                  // how big it is drawn (its numbers go in the hediff's stage)
        public float inherit = 0.5f;             // the chance that a child gets it from ONE parent that has it
        public string group;                     // of the same group an animal only has one ("colour", "size")
        public List<ThingDef> races;             // only these animals (a horn drawn for a muffalo looks wrong on a rat); empty: all
        public bool Fits(ThingDef d) => races.NullOrEmpty() || races.Contains(d);
    }
    public class StudioMutationChance { public HediffDef hediff; public float weight = 1f; }

    public class CompProperties_StudioEvolve : CompProperties
    {
        public float chance = 0.08f;             // a newborn gets a new change
        public float wild = 0.02f;               // one that comes from outside (wild, bought, joined) already has one
        public int max = 4;                      // changes one animal can have
        public FloatRange sizes = new FloatRange(1f, 1f);   // every single one is a bit bigger or smaller (0.85~1.15)
        public float shade = 0f;                 // ... and a bit lighter, darker, warmer or colder (0.2 = you can tell them apart)
        public int generations = 3;              // how far back the family is kept
        public bool tell = true;                 // a message when one of yours is born different
        public List<StudioMutationChance> mutations = new List<StudioMutationChance>();
        public CompProperties_StudioEvolve() { compClass = typeof(CompStudioEvolve); }
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (mutations.Count == 0) yield return "CompProperties_StudioEvolve: no changes in the list, nothing will ever evolve";
            foreach (var m in mutations) if (m.hediff == null) yield return "CompProperties_StudioEvolve: a change without its hediff";
        }
    }

    /// <summary>Animals that evolve, without touching their own definitions: given to them when the game starts.</summary>
    public class StudioEvolveDef : Def
    {
        public bool allAnimals = false;
        public List<ThingDef> races = new List<ThingDef>();
        public float chance = 0.08f, wild = 0.02f;
        public int max = 4, generations = 3;
        public FloatRange sizes = new FloatRange(1f, 1f); public float shade = 0f;
        public bool tell = true;
        public List<StudioMutationChance> mutations = new List<StudioMutationChance>();
        public bool Gives(ThingDef d) => d.race != null && (races.Contains(d) || allAnimals && d.race.Animal);
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            if (!allAnimals && races.Count == 0) yield return "no animals: give it races or allAnimals";
            if (mutations.Count == 0) yield return "no changes in the list, nothing will ever evolve";
        }
    }

    /// <summary>One animal as its family remembers it (kept by value: the animal may be long gone).</summary>
    public class StudioAncestor : IExposable
    {
        public string name, changes; public Gender sex; public int generation; public StudioAncestor mother, father;
        public void ExposeData()
        {
            Scribe_Values.Look(ref name, "name"); Scribe_Values.Look(ref changes, "changes"); Scribe_Values.Look(ref sex, "sex"); Scribe_Values.Look(ref generation, "gen");
            Scribe_Deep.Look(ref mother, "mother"); Scribe_Deep.Look(ref father, "father");
        }
        public StudioAncestor Cut(int deep) => new StudioAncestor { name = name, changes = changes, sex = sex, generation = generation, mother = deep > 1 ? mother?.Cut(deep - 1) : null, father = deep > 1 ? father?.Cut(deep - 1) : null };
    }

    public class CompStudioEvolve : ThingComp
    {
        public CompProperties_StudioEvolve Props => (CompProperties_StudioEvolve)props;
        bool decided; int generation = 1; StudioAncestor mother, father; int sizeAt = -1; float size = 1f; float own = 1f; Color tint = Color.white;
        Pawn P => parent as Pawn;
        public int Generation => generation;
        public IEnumerable<Hediff> Changes => P.health.hediffSet.hediffs.Where(h => h.def.HasModExtension<ModExtension_StudioMutation>());
        public string ChangesText => string.Join(", ", Changes.Select(h => h.def.label));

        public override void CompTick()
        {
            // a newborn waits a moment: the game writes who its parents are just after it appears
            if (decided || P == null || !P.Spawned || P.ageTracker.AgeBiologicalTicks < 30) return;
            decided = true;
            try { Decide(); } catch (Exception e) { Log.WarningOnce("[Studio Events] " + parent.def.defName + " evolve: " + e.Message, parent.def.shortHash ^ 0x5171); }
        }
        public void Decide()
        {
            decided = true; var p = P; Pawn mom = p.GetMother(), dad = p.GetFather(); var mc = mom?.TryGetComp<CompStudioEvolve>(); var dc = dad?.TryGetComp<CompStudioEvolve>();
            mother = mc?.Record(Props.generations); father = dc?.Record(Props.generations);
            // its own size and shade: near its parents', when it has them
            var pr = new[] { mc, dc }.Where(c => c != null).ToList(); own = Props.sizes.RandomInRange; if (pr.Count > 0) own = Mathf.Lerp(own, pr.Average(c => c.own), 0.6f); sizeAt = -1;
            if (Props.shade > 0f) { float g = Rand.Range(-1f, 1f) * Props.shade * 0.6f, w = Rand.Range(-1f, 1f) * Props.shade * 0.5f; tint = new Color(Mathf.Clamp01(1f - Props.shade * 0.3f + g + w), Mathf.Clamp01(1f - Props.shade * 0.3f + g), Mathf.Clamp01(1f - Props.shade * 0.3f + g - w)); if (pr.Count > 0) tint = Color.Lerp(tint, pr.RandomElement().tint, 0.6f); }
            bool born = mom != null || dad != null; if (born) generation = 1 + Mathf.Max(mc?.generation ?? 1, dc?.generation ?? 1);
            var have = new List<HediffDef>();
            bool Can(HediffDef d) { var x = d.GetModExtension<ModExtension_StudioMutation>(); return have.Count < Props.max && !have.Contains(d) && x?.Fits(p.def) != false && (x?.group.NullOrEmpty() != false || !have.Any(o => o.GetModExtension<ModExtension_StudioMutation>()?.group == x.group)); }
            // from its parents: each one that has it gives its own chance
            var from = new[] { mc, dc }.Where(c => c != null).SelectMany(c => c.Changes.Select(h => h.def)).ToList();
            foreach (var d in from.InRandomOrder().ToList()) if (Can(d) && Rand.Chance(d.GetModExtension<ModExtension_StudioMutation>().inherit)) have.Add(d);
            // something new
            HediffDef fresh = null;
            if (Rand.Chance(born ? Props.chance : Props.wild) && Props.mutations.Where(m => m.hediff != null && !from.Contains(m.hediff) && Can(m.hediff)).TryRandomElementByWeight(m => Mathf.Max(0f, m.weight), out var pick)) { fresh = pick.hediff; have.Add(fresh); }
            foreach (var d in have) p.health.AddHediff(d);
            if (have.Count > 0) p.Drawer?.renderer?.SetAllGraphicsDirty();
            if (fresh != null && born && Props.tell && p.Faction == Faction.OfPlayer) Messages.Message(StudioSay.T("Born different: ", "Ha nacido diferente: ") + p.LabelShortCap + " (" + fresh.label + ").", p, MessageTypeDefOf.PositiveEvent);
            if (Prefs.DevMode && (born || fresh != null)) Log.Message("[Studio Events] evolve: " + p.LabelShort + ", generation " + generation + ", from its parents: " + string.Join(", ", have.Where(d => d != fresh).Select(d => d.label)) + "; new: " + (fresh?.label ?? "nothing"));
        }
        public StudioAncestor Record(int deep) => new StudioAncestor { name = P.LabelShortCap, sex = P.gender, generation = generation, changes = ChangesText, mother = deep > 1 ? mother?.Cut(deep - 1) : null, father = deep > 1 ? father?.Cut(deep - 1) : null };
        public float Own => own; public Color Tint => tint;
        // a bigger one is worth more meat and hits a bit harder
        public override float GetStatFactor(StatDef stat) => own == 1f ? 1f : stat == StatDefOf.MeatAmount || stat == StatDefOf.LeatherAmount || stat == StatDefOf.CarryingCapacity ? own * own : stat.defName == "MeleeDamageFactor" ? own : 1f;
        /// <summary>How big it is drawn (looked at again when its hediffs change in number).</summary>
        public float Size { get { int n = P.health.hediffSet.hediffs.Count; if (n != sizeAt) { sizeAt = n; size = own; foreach (var h in Changes) size *= h.def.GetModExtension<ModExtension_StudioMutation>().size; } return size; } }

        public override string CompInspectStringExtra()
        {
            string c = ChangesText; if (generation < 2 && c.Length == 0) return null;
            return StudioSay.T("Generation ", "Generación ") + generation + (c.Length > 0 ? ": " + c : "");
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            if (P == null || P.Faction != Faction.OfPlayer || mother == null && father == null) yield break;
            yield return new Command_Action { defaultLabel = StudioSay.T("Family", "Familia"), defaultDesc = StudioSay.T("Its parents and grandparents, and the changes each one was born with.", "Sus padres y abuelos, y los cambios con los que nació cada uno."), icon = P.def.uiIcon, action = () => Find.WindowStack.Add(new Dialog_StudioFamily(Record(Props.generations + 1))) };
        }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref decided, "studioEvolved"); Scribe_Values.Look(ref generation, "studioGeneration", 1); Scribe_Values.Look(ref own, "studioOwnSize", 1f); Scribe_Values.Look(ref tint, "studioShade", Color.white); Scribe_Deep.Look(ref mother, "studioMother"); Scribe_Deep.Look(ref father, "studioFather");
        }
    }

    /// <summary>The family of an animal, from left (itself) to right (its oldest known ancestors).</summary>
    public class Dialog_StudioFamily : Window
    {
        readonly StudioAncestor who; readonly int deep; Vector2 scroll;
        public Dialog_StudioFamily(StudioAncestor w) { who = w; deep = Deep(w); doCloseX = true; closeOnClickedOutside = true; draggable = true; }
        static int Deep(StudioAncestor a) => a == null ? 0 : 1 + Mathf.Max(Deep(a.mother), Deep(a.father));
        const float W = 210f, H = 66f;
        public override Vector2 InitialSize => new Vector2(Mathf.Min(UI.screenWidth - 40f, 60f + deep * (W + 34f)), Mathf.Min(UI.screenHeight - 80f, 110f + Mathf.Pow(2, deep - 1) * (H + 8f)));
        public override void DoWindowContents(Rect r)
        {
            Text.Font = GameFont.Medium; Widgets.Label(new Rect(r.x, r.y, r.width, 32f), StudioSay.T("The family of ", "La familia de ") + who.name); Text.Font = GameFont.Small;
            var view = new Rect(0f, 0f, deep * (W + 34f), Mathf.Pow(2, deep - 1) * (H + 8f)); var into = new Rect(r.x, r.y + 38f, r.width, r.height - 38f);
            Widgets.BeginScrollView(into, ref scroll, view); Draw(who, 0, 0f, view.height); Widgets.EndScrollView();
        }
        Vector2 Draw(StudioAncestor a, int col, float top, float height)
        {
            var box = new Rect(col * (W + 34f), top + height / 2f - H / 2f, W, H); Widgets.DrawMenuSection(box); var t = box.ContractedBy(6f);
            GUI.color = a.sex == Gender.Female ? new Color(1f, 0.75f, 0.85f) : a.sex == Gender.Male ? new Color(0.7f, 0.85f, 1f) : Color.white;
            Widgets.Label(new Rect(t.x, t.y, t.width, 22f), (a.name + "  " + StudioSay.T("gen. ", "gen. ") + a.generation).Truncate(t.width)); GUI.color = Color.white;
            Text.Font = GameFont.Tiny; Widgets.Label(new Rect(t.x, t.y + 22f, t.width, 32f), a.changes.NullOrEmpty() ? StudioSay.T("no changes", "sin cambios") : a.changes); Text.Font = GameFont.Small; TooltipHandler.TipRegion(box, a.changes ?? "");
            void Line(Vector2 to) => Widgets.DrawLine(new Vector2(box.xMax, box.center.y), to, Color.gray, 1f);
            if (a.mother != null) Line(Draw(a.mother, col + 1, top, height / 2f));
            if (a.father != null) Line(Draw(a.father, col + 1, top + height / 2f, height / 2f));
            return new Vector2(box.x, box.center.y);
        }
    }

    /// <summary>The size of a changed animal: added to the game's animal body, it does nothing to animals that don't evolve.</summary>
    public class PawnRenderSubWorker_StudioSize : PawnRenderSubWorker
    {
        public override void TransformScale(PawnRenderNode node, PawnDrawParms parms, ref Vector3 scale)
        {
            var c = parms.pawn?.TryGetComp<CompStudioEvolve>(); if (c == null) return; float s = c.Size; scale.x *= s; scale.z *= s;
        }
        public override void EditMaterialPropertyBlock(PawnRenderNode node, Material material, PawnDrawParms parms, ref MaterialPropertyBlock block)
        {
            var c = parms.pawn?.TryGetComp<CompStudioEvolve>(); if (c == null || block == null || parms.Statue || c.Tint == Color.white) return; block.SetColor(ShaderPropertyIDs.Color, parms.tint * material.color * c.Tint);
        }
    }
    /// <summary>A part (horns, spikes...) on an animal: its place and size were chosen on the adult, the young ones get them smaller.</summary>
    public class PawnRenderNodeWorker_StudioPart : PawnRenderNodeWorker
    {
        static float Grown(Pawn p)
        {
            var st = p?.kindDef?.lifeStages; if (st.NullOrEmpty()) return 1f; float a = st[st.Count - 1].bodyGraphicData?.drawSize.x ?? 1f, b = p.ageTracker.CurKindLifeStage?.bodyGraphicData?.drawSize.x ?? a; return a <= 0.01f ? 1f : b / a;
        }
        public override Vector3 OffsetFor(PawnRenderNode node, PawnDrawParms parms, out Vector3 pivot) { var v = base.OffsetFor(node, parms, out pivot); float g = Grown(parms.pawn); return new Vector3(v.x * g, v.y, v.z * g); }
        public override Vector3 ScaleFor(PawnRenderNode node, PawnDrawParms parms) { var v = base.ScaleFor(node, parms); float g = Grown(parms.pawn); return new Vector3(v.x * g, v.y, v.z * g); }
    }
    [StaticConstructorOnStartup]
    public static class StudioEvolveStartup
    {
        static StudioEvolveStartup()
        {
            var defs = DefDatabase<StudioEvolveDef>.AllDefsListForReading; int given = 0;
            if (defs.Count > 0) foreach (var td in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (td.race == null) continue; var mine = defs.Where(d => d.Gives(td)).ToList(); if (mine.Count == 0) continue;
                var c = td.comps?.OfType<CompProperties_StudioEvolve>().FirstOrDefault();
                if (c == null) { var d = mine.FirstOrDefault(x => x.races.Contains(td)) ?? mine[0]; if (td.comps == null) td.comps = new List<CompProperties>(); td.comps.Add(c = new CompProperties_StudioEvolve { chance = d.chance, wild = d.wild, max = d.max, generations = d.generations, tell = d.tell, sizes = d.sizes, shade = d.shade }); given++; }
                foreach (var m in mine.SelectMany(d => d.mutations)) if (m.hediff != null && !c.mutations.Any(o => o.hediff == m.hediff) && m.hediff.GetModExtension<ModExtension_StudioMutation>()?.Fits(td) != false) c.mutations.Add(m);
            }
            if (Prefs.DevMode && given > 0) Log.Message("[Studio Events] evolve: " + given + " kinds of animal");
            var trees = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race?.renderTree?.root != null && d.comps != null && d.comps.Any(c => c is CompProperties_StudioEvolve)).Select(d => d.race.renderTree).Distinct();
            foreach (var t in trees) Put(t.root);
        }
        static bool Put(PawnRenderNodeProperties n)
        {
            if (n.tagDef == PawnRenderNodeTagDefOf.Body) { if (n.subworkerClasses == null) n.subworkerClasses = new List<Type>(); if (!n.subworkerClasses.Contains(typeof(PawnRenderSubWorker_StudioSize))) n.subworkerClasses.Add(typeof(PawnRenderSubWorker_StudioSize)); return true; }
            if (n.children != null) foreach (var c in n.children) if (Put(c)) return true;
            return false;
        }
    }
}
