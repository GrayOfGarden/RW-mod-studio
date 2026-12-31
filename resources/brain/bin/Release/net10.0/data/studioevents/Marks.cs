// Studio Events, part 41: WHAT HAPPENS LEAVES A MARK (plan 4, L3-L5). Three kinds of definition; none touches the game's own files:
//  - StudioScarDef: something terrible or great happens to somebody (nearly died, lost an arm, lost a loved one, was on fire, made a
//    masterpiece...) and, now and then, a small lasting change stays: a condition, a trait, a few levels of a skill.
//  - StudioTouchDef: the hand of whoever made it. Furniture by a master and meals by a good cook come out with something of their own.
//  - StudioNemesisDef: a raider who got away comes back: stronger, with a nickname, the scar you left, and a gift from a list.
// No Harmony. Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI.Group;

namespace __NS__
{
    // ================================================================================ L3: scars that change people
    /// <summary>Moments the runtime sees by itself. Anything else the game remembers is a tale (tales).</summary>
    public enum StudioMoment { NearDeath, LostPart, LovedOneDied, Hunger, BrokeDown, FirstKill }

    public class StudioMark
    {
        [MustTranslate] public string label, text;            // text: what the letter says; {PAWN_nameDef} = who
        public List<StudioMoment> moments = new List<StudioMoment>();
        public List<TaleDef> tales = new List<TaleDef>();     // things the game remembers: a wedding, a fire, a work of art...
        public float weight = 1f;
        public bool good = true;
        public HediffDef hediff;
        public TraitDef trait; public int degree;
        public SkillDef skill; public int levels; public bool passion;
        public bool Can(Pawn p)
        {
            if (hediff != null && p.health.hediffSet.HasHediff(hediff)) return false;
            if (trait != null && (p.story?.traits == null || p.story.traits.HasTrait(trait) || p.story.traits.allTraits.Any(t => trait.ConflictsWith(t) || t.def.ConflictsWith(trait)))) return false;
            if (skill != null && (p.skills == null || p.skills.GetSkill(skill).TotallyDisabled || p.skills.GetSkill(skill).Level >= 20)) return false;
            return hediff != null || trait != null || skill != null;
        }
        public void Give(Pawn p)
        {
            if (hediff != null) p.health.AddHediff(hediff);
            if (trait != null) p.story.traits.GainTrait(new Trait(trait, degree, true));
            if (skill != null) { var s = p.skills.GetSkill(skill); s.Level = Mathf.Min(20, s.Level + levels); if (passion && s.passion != Passion.Major) s.passion = s.passion == Passion.None ? Passion.Minor : Passion.Major; }
        }
    }

    public class StudioScarDef : Def
    {
        public float chance = 0.35f;           // of leaving a mark, each time
        public float restDays = 8f;            // after one, this long without another
        public int max = 4;                    // marks one person can have
        public bool letter = true;
        public List<StudioMark> marks = new List<StudioMark>();
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            if (marks.Count == 0) yield return "no marks in the list, nothing will ever happen";
            foreach (var m in marks) { if (m.hediff == null && m.trait == null && m.skill == null) yield return "the mark " + m.label + " gives nothing (hediff, trait or skill)"; if (m.moments.Count == 0 && m.tales.Count == 0) yield return "the mark " + m.label + " has no moment"; }
        }
    }

    public class StudioPast : IExposable
    {
        public int id, parts, lost, marks, last = -999999; public bool low, hungry, mad, killed, known;
        public void ExposeData()
        {
            Scribe_Values.Look(ref id, "id"); Scribe_Values.Look(ref parts, "parts"); Scribe_Values.Look(ref lost, "lost"); Scribe_Values.Look(ref marks, "marks"); Scribe_Values.Look(ref last, "last", -999999);
            Scribe_Values.Look(ref low, "low"); Scribe_Values.Look(ref hungry, "hungry"); Scribe_Values.Look(ref mad, "mad"); Scribe_Values.Look(ref killed, "killed"); Scribe_Values.Look(ref known, "known");
        }
    }

    public class GameComponent_StudioScars : GameComponent
    {
        List<StudioPast> pasts = new List<StudioPast>(); int lastTale = -1; Dictionary<int, StudioPast> by;
        public GameComponent_StudioScars(Game g) { }
        public override void ExposeData() { Scribe_Collections.Look(ref pasts, "studioPasts", LookMode.Deep); Scribe_Values.Look(ref lastTale, "studioLastTale", -1); pasts = pasts ?? new List<StudioPast>(); by = null; }
        static List<StudioScarDef> Defs => DefDatabase<StudioScarDef>.AllDefsListForReading;
        public StudioPast Of(Pawn p) { if (by == null) by = pasts.GroupBy(x => x.id).ToDictionary(g => g.Key, g => g.First()); if (!by.TryGetValue(p.thingIDNumber, out var s)) { s = new StudioPast { id = p.thingIDNumber }; by[s.id] = s; pasts.Add(s); } return s; }
        public override void GameComponentTick() { if (Defs.Count == 0 || Find.TickManager.TicksGame % 250 != 17) return; Look(); }

        /// <summary>What changed in each colonist since the last look.</summary>
        public void Look()
        {
            foreach (var p in PawnsFinder.AllMapsCaravansAndTravellingTransporters_Alive_FreeColonists.ToList())
            {
                var s = Of(p); var h = p.health.hediffSet; int parts = h.GetMissingPartsCommonAncestors().Count, lost = Lost(p); bool low = p.health.summaryHealth.SummaryHealthPercent < 0.35f || (p.Downed && h.BleedRateTotal > 0.1f), mad = p.InAggroMentalState, killed = p.records.GetAsInt(RecordDefOf.KillsHumanlikes) > 0; var food = h.GetFirstHediffOfDef(HediffDefOf.Malnutrition);
                if (!s.known) { s.known = true; s.parts = parts; s.lost = lost; s.killed = killed; continue; }
                if (parts > s.parts) Moment(p, StudioMoment.LostPart); s.parts = parts;
                if (lost > s.lost) Moment(p, StudioMoment.LovedOneDied); s.lost = lost;
                if (killed && !s.killed) { s.killed = true; Moment(p, StudioMoment.FirstKill); }
                if (low) s.low = true; else if (s.low && !p.Downed && p.health.summaryHealth.SummaryHealthPercent > 0.5f) { s.low = false; Moment(p, StudioMoment.NearDeath); }
                if (food != null && food.Severity > 0.35f) s.hungry = true; else if (s.hungry && food == null) { s.hungry = false; Moment(p, StudioMoment.Hunger); }
                if (mad) s.mad = true; else if (s.mad) { s.mad = false; Moment(p, StudioMoment.BrokeDown); }
            }
            // the tales written since the last look
            var tales = Find.TaleManager.AllTalesListForReading; int top = lastTale; foreach (var t in tales) if (t.id > top) top = t.id;
            if (lastTale >= 0 && top > lastTale) foreach (var t in tales.Where(x => x.id > lastTale).ToList()) foreach (var p in Whose(t)) Leave(p, m => m.tales.Contains(t.def));
            lastTale = Mathf.Max(top, 0);
        }
        static int Lost(Pawn p) => p.relations?.DirectRelations.Count(r => r.otherPawn != null && r.otherPawn.Dead && r.otherPawn.RaceProps.Humanlike) ?? 0;
        static IEnumerable<Pawn> Whose(Tale t)
        {
            var a = t.DominantPawn; if (a != null && a.IsFreeColonist && !a.Dead) yield return a;
            // a wedding, a love, a fight: it happened to both
            if (t is Tale_DoublePawn d) { var b = d.secondPawnData?.pawn; if (b != null && b != a && b.IsFreeColonist && !b.Dead) yield return b; }
        }
        public void Moment(Pawn p, StudioMoment what) => Leave(p, m => m.moments.Contains(what));
        /// <summary>Rolls whether a mark stays, and which. Returns it (null: nothing this time).</summary>
        public StudioMark Leave(Pawn p, Predicate<StudioMark> when, bool sure = false)
        {
            if (p == null || p.Dead || !p.RaceProps.Humanlike) return null; var s = Of(p); int now = Find.TickManager.TicksGame;
            foreach (var d in Defs)
            {
                if (!sure && (s.marks >= d.max || now - s.last < d.restDays * 60000f || !d.marks.Any(m => when(m)) || !Rand.Chance(d.chance))) continue;
                if (!d.marks.Where(m => when(m) && m.Can(p)).TryRandomElementByWeight(m => Mathf.Max(0.001f, m.weight), out var pick)) continue;
                pick.Give(p); s.marks++; s.last = now;
                if (d.letter && !pick.text.NullOrEmpty()) Find.LetterStack.ReceiveLetter(StudioSay.T("A mark: ", "Una marca: ") + (pick.label ?? d.label), pick.text.Formatted(p.Named("PAWN")).AdjustedFor(p), pick.good ? LetterDefOf.PositiveEvent : LetterDefOf.NeutralEvent, p);
                if (Prefs.DevMode) Log.Message("[Studio Events] mark on " + p.LabelShort + ": " + (pick.label ?? "?"));
                return pick;
            }
            return null;
        }
    }

    // ================================================================================ L4: the hand of whoever made it
    public enum StudioTouchWhat { Furniture, Meals }
    public class StudioTouchGift
    {
        [MustTranslate] public string label;                  // the word added to its name ("cosy", "that smells of home")
        public float weight = 1f;
        public List<StatModifier> offsets = new List<StatModifier>(), factors = new List<StatModifier>();   // on the thing itself
        public ThoughtDef thought; public HediffDef hediff; public float severity = -1f;                     // meals: on who eats it
        public Color? color;
    }
    public class StudioTouchDef : Def
    {
        public StudioTouchWhat what = StudioTouchWhat.Furniture;
        public List<ThingDef> things = new List<ThingDef>();  // empty: all the furniture with quality / all the meals
        public SkillDef skill;                                // empty: Construction / Cooking
        public int minSkill = 12;
        public float chance = 0.25f, perLevel = 0.06f;        // more for each level over it
        public bool wordFirst = true;                         // "cosy armchair"; false: "sillón acogedor"
        public bool tell = true;
        public List<StudioTouchGift> gifts = new List<StudioTouchGift>();
        public SkillDef Skill => skill ?? (what == StudioTouchWhat.Meals ? SkillDefOf.Cooking : SkillDefOf.Construction);
        public bool Gives(ThingDef d)
        {
            if (things.Count > 0) return things.Contains(d);
            if (what == StudioTouchWhat.Meals) return d.IsIngestible && d.thingClass != typeof(Pawn) && d.category == ThingCategory.Item && (d.ingestible.foodType & FoodTypeFlags.Meal) != 0 && d.ingestible.preferability >= FoodPreferability.MealSimple;
            return d.category == ThingCategory.Building && d.comps != null && d.comps.Any(c => c.compClass == typeof(CompQuality)) && !d.IsWeapon;
        }
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; if (gifts.Count == 0) yield return "no gifts in the list, nothing will ever be different"; }
    }
    public class CompProperties_StudioTouch : CompProperties { public StudioTouchDef touch; public CompProperties_StudioTouch() { compClass = typeof(CompStudioTouch); } }

    public class CompStudioTouch : ThingComp
    {
        StudioTouchDef D => ((CompProperties_StudioTouch)props).touch;
        bool decided; int gift = -1; string maker;
        public StudioTouchGift Gift => gift >= 0 && gift < D.gifts.Count ? D.gifts[gift] : null;
        public string Maker => maker;
        // cooked or crafted: the game says who
        public override void Notify_RecipeProduced(Pawn worker) { base.Notify_RecipeProduced(worker); Made(worker); }
        // built: whoever is finishing the frame that stood here
        public override void PostSpawnSetup(bool respawningAfterLoad)
        {
            base.PostSpawnSetup(respawningAfterLoad); if (respawningAfterLoad || decided || D.what != StudioTouchWhat.Furniture) return;
            Made(parent.Map.mapPawns.FreeColonistsSpawned.FirstOrDefault(p => p.CurJobDef == JobDefOf.FinishFrame && p.CurJob.targetA.Cell == parent.Position));
        }
        public void Made(Pawn worker, bool sure = false)
        {
            if (decided) return; decided = true; if (worker?.skills == null) return; int level = worker.skills.GetSkill(D.Skill).Level;
            if (!sure && (level < D.minSkill || !Rand.Chance(D.chance + (level - D.minSkill) * D.perLevel))) return;
            if (!Enumerable.Range(0, D.gifts.Count).Where(i => Suits(D.gifts[i], parent.def)).TryRandomElementByWeight(i => Mathf.Max(0.001f, D.gifts[i].weight), out gift)) { gift = -1; return; }
            maker = worker.LabelShortCap; parent.Notify_ColorChanged();
            if (D.tell && D.what == StudioTouchWhat.Furniture && worker.Faction == Faction.OfPlayer) Messages.Message(maker + StudioSay.T(" has made something special: ", " ha hecho algo especial: ") + parent.LabelNoCount + ".", worker, MessageTypeDefOf.PositiveEvent);
            if (Prefs.DevMode) Log.Message("[Studio Events] " + maker + " made: " + parent.LabelNoCount);
        }
        /// <summary>What helps to sleep or to heal is for beds; comfort is for what somebody sits or lies on.</summary>
        static bool Suits(StudioTouchGift g, ThingDef d) => g.offsets.Concat(g.factors).All(s => s.stat == StatDefOf.BedRestEffectiveness || s.stat == StatDefOf.ImmunityGainSpeedFactor ? d.IsBed : s.stat != StatDefOf.Comfort || d.GetStatValueAbstract(StatDefOf.Comfort) > 0f);
        public override string TransformLabel(string label) => Gift == null || Gift.label.NullOrEmpty() ? label : D.wordFirst ? Gift.label + " " + label : label + " " + Gift.label;
        public override string CompInspectStringExtra() => Gift == null ? null : StudioSay.T("Made by ", "Obra de ") + maker + (D.what == StudioTouchWhat.Furniture ? ": " + What(Gift) : "");
        static string What(StudioTouchGift g)
        {
            var l = g.offsets.Select(o => o.stat.label + " " + o.stat.Worker.ValueToString(o.value, false, ToStringNumberSense.Offset)).Concat(g.factors.Select(f => f.stat.label + " x" + f.value.ToStringPercent()));
            if (g.thought != null) l = l.Concat(new[] { g.thought.stages?[0]?.label ?? g.thought.label }); if (g.hediff != null) l = l.Concat(new[] { g.hediff.label }); return string.Join(", ", l);
        }
        public override string GetDescriptionPart() => Gift == null ? null : (StudioSay.T("Made by ", "Obra de ") + maker + ". " + (Gift.label ?? "").CapitalizeFirst() + ": " + What(Gift) + ".");
        public override float GetStatOffset(StatDef stat) { var g = Gift; if (g == null) return 0f; float v = 0f; foreach (var o in g.offsets) if (o.stat == stat) v += o.value; return v; }
        public override float GetStatFactor(StatDef stat) { var g = Gift; if (g == null) return 1f; float v = 1f; foreach (var o in g.factors) if (o.stat == stat) v *= o.value; return v; }
        public override void GetStatsExplanation(StatDef stat, StringBuilder sb, string whitespace = "")
        {
            float o = GetStatOffset(stat), f = GetStatFactor(stat); if (o != 0f) sb.AppendLine(whitespace + StudioSay.T("The hand of ", "La mano de ") + maker + ": " + stat.Worker.ValueToString(o, false, ToStringNumberSense.Offset)); if (f != 1f) sb.AppendLine(whitespace + StudioSay.T("The hand of ", "La mano de ") + maker + ": x" + f.ToStringPercent());
        }
        public override Color? ForceColor() => Gift?.color;
        // plates of the same taste go together
        public override bool AllowStackWith(Thing other) => other.TryGetComp<CompStudioTouch>()?.gift == gift;
        public override void PostSplitOff(Thing piece) { base.PostSplitOff(piece); var c = piece.TryGetComp<CompStudioTouch>(); if (c != null && piece != parent) { c.decided = decided; c.gift = gift; c.maker = maker; } }
        public override void PostIngested(Pawn who)
        {
            base.PostIngested(who); var g = Gift; if (g == null || who == null || who.Dead) return;
            if (g.thought != null) who.needs?.mood?.thoughts?.memories?.TryGainMemory(g.thought);
            if (g.hediff != null) { var h = who.health.GetOrAddHediff(g.hediff); if (g.severity > 0f) h.Severity = g.severity; }
        }
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref decided, "studioTouched"); Scribe_Values.Look(ref gift, "studioTouch", -1); Scribe_Values.Look(ref maker, "studioMaker"); }
    }
    [StaticConstructorOnStartup]
    public static class StudioTouchStartup
    {
        static StudioTouchStartup()
        {
            foreach (var d in DefDatabase<StudioTouchDef>.AllDefsListForReading)
            {
                int n = 0; foreach (var td in DefDatabase<ThingDef>.AllDefsListForReading) if (typeof(ThingWithComps).IsAssignableFrom(td.thingClass) && d.Gives(td) && !(td.comps?.Any(c => c is CompProperties_StudioTouch) ?? false)) { if (td.comps == null) td.comps = new List<CompProperties>(); td.comps.Add(new CompProperties_StudioTouch { touch = d }); n++; }
                if (Prefs.DevMode) Log.Message("[Studio Events] " + d.defName + ": " + n + " kinds of thing");
            }
        }
    }

    // ================================================================================ L5: nemesis
    public class StudioNemesisGift
    {
        [MustTranslate] public string label;                  // what people say of them now ("does not feel the cold")
        public float weight = 1f;
        public HediffDef hediff; public GeneDef gene; public SkillDef skill; public int levels = 5; public ThingDef weapon, apparel;
    }
    public class StudioNemesisDef : Def
    {
        public float chance = 0.5f;            // that somebody who got away hurt swears to come back
        public int maxAtOnce = 2;
        public FloatRange days = new FloatRange(8f, 24f);
        public int maxReturns = 4;
        public float strongerRaid = 0.2f;      // each return comes with this much more behind
        public bool scar = true;               // the worst wound you gave stays as a scar
        [MustTranslate] public List<string> nicks = new List<string>();
        public List<StudioNemesisGift> gifts = new List<StudioNemesisGift>();
        public override IEnumerable<string> ConfigErrors() { foreach (var e in base.ConfigErrors()) yield return e; if (gifts.Count == 0) yield return "no gifts in the list: they will come back just the same"; }
    }
    public class StudioNemesis : IExposable
    {
        public Pawn pawn; public StudioNemesisDef def; public int returns, next; public bool here; public string scar, nick; public List<int> got = new List<int>();
        public string Gifts => string.Join(", ", got.Where(i => i < def.gifts.Count).Select(i => def.gifts[i].label));
        public void ExposeData()
        {
            Scribe_References.Look(ref pawn, "pawn", true); Scribe_Defs.Look(ref def, "def"); Scribe_Values.Look(ref returns, "returns"); Scribe_Values.Look(ref next, "next"); Scribe_Values.Look(ref here, "here"); Scribe_Values.Look(ref scar, "scar"); Scribe_Values.Look(ref nick, "nick"); Scribe_Collections.Look(ref got, "got", LookMode.Value); got = got ?? new List<int>();
        }
    }

    public class GameComponent_StudioNemesis : GameComponent
    {
        public List<StudioNemesis> all = new List<StudioNemesis>(); readonly HashSet<Pawn> seen = new HashSet<Pawn>();
        public GameComponent_StudioNemesis(Game g) { }
        static List<StudioNemesisDef> Defs => DefDatabase<StudioNemesisDef>.AllDefsListForReading;
        public override void ExposeData() { Scribe_Collections.Look(ref all, "studioNemeses", LookMode.Deep); all = all ?? new List<StudioNemesis>(); if (Scribe.mode == LoadSaveMode.PostLoadInit) all.RemoveAll(n => n?.pawn == null || n.def == null); }
        public override void GameComponentTick() { if (Defs.Count == 0 || Find.TickManager.TicksGame % 250 != 91) return; Look(); }

        public void Look()
        {
            foreach (var map in Find.Maps) if (map.IsPlayerHome) foreach (var p in map.mapPawns.AllPawnsSpawned) if (p.RaceProps.Humanlike && p.Faction != null && !p.Faction.temporary && !p.IsPrisoner && p.HostileTo(Faction.OfPlayer)) seen.Add(p);
            foreach (var p in seen.ToList())
            {
                if (p.Spawned && !p.IsPrisoner && p.HostileTo(Faction.OfPlayer)) continue;
                if (!p.Dead && !p.Spawned && !p.IsWorldPawn()) continue;      // carried, inside something: wait
                seen.Remove(p); if (!p.Dead && p.IsWorldPawn() && !p.IsPrisoner && p.Faction != null && p.Faction.HostileTo(Faction.OfPlayer)) Escaped(p); else Ended(p);
            }
            int now = Find.TickManager.TicksGame;
            foreach (var n in all.ToList())
            {
                if (n.pawn == null || n.pawn.Destroyed && !n.pawn.Dead) { all.Remove(n); continue; }
                if (n.pawn.Dead && !n.here) { all.Remove(n); Free(n.pawn); continue; }
                if (!n.here && now >= n.next) { if (!Return(n)) n.next = now + 15000; }
            }
        }
        static void Free(Pawn p) => Find.WorldPawns.ForcefullyKeptPawns.Remove(p);
        static Hediff_Injury Worst(Pawn p) => p.health.hediffSet.hediffs.OfType<Hediff_Injury>().Where(h => !h.IsPermanent() && h.Part != null && h.TryGetComp<HediffComp_GetsPermanent>() != null).OrderByDescending(h => h.Severity).FirstOrDefault();

        /// <summary>Somebody got away alive. Hurt or with blood on their hands, they may swear to come back.</summary>
        public StudioNemesis Escaped(Pawn p, bool sure = false)
        {
            var n = all.FirstOrDefault(x => x.pawn == p); bool first = n == null;
            if (first)
            {
                var d = Defs[0]; bool fought = p.health.hediffSet.hediffs.Any(h => h is Hediff_Injury || h is Hediff_MissingPart) || p.records.GetAsInt(RecordDefOf.KillsHumanlikes) > 0;
                if (!sure && (!fought || all.Count >= d.maxAtOnce || !Rand.Chance(d.chance))) return null;
                n = new StudioNemesis { pawn = p, def = d }; all.Add(n);
                if (d.nicks.Count > 0 && p.Name is NameTriple t) { var free = d.nicks.Where(x => !all.Any(o => o.nick == x)).ToList(); n.nick = (free.Count > 0 ? free : d.nicks).RandomElement(); p.Name = new NameTriple(t.First, n.nick, t.Last); }
            }
            n.here = false; if (n.returns >= n.def.maxReturns) { all.Remove(n); Free(p); return n; }
            Find.WorldPawns.ForcefullyKeptPawns.Add(p); n.next = Find.TickManager.TicksGame + Mathf.RoundToInt(n.def.days.RandomInRange * 60000f);
            string wound = Worst(p) is Hediff_Injury w ? w.Part.Label + (w.sourceDef != null ? " (" + (w.sourceLabel.NullOrEmpty() ? w.sourceDef.label : w.sourceLabel) + ")" : "") : null;
            Find.LetterStack.ReceiveLetter(StudioSay.T("Got away: ", "Ha escapado: ") + p.LabelShortCap, first
                ? p.Name.ToStringFull + StudioSay.T(" of ", ", de ") + p.Faction.Name + StudioSay.T(" got away alive", ", ha escapado con vida") + (wound == null ? "" : StudioSay.T(", with a wound: ", ", con una herida: ") + wound) + StudioSay.T(". Somebody heard them swear that this is not the end.", ". Alguien oyó cómo juraba que esto no acaba aquí.")
                : p.LabelShortCap + StudioSay.T(" got away again. You already know what that means.", " ha vuelto a escapar. Ya sabéis lo que eso significa."), LetterDefOf.NeutralEvent);
            if (Prefs.DevMode) Log.Message("[Studio Events] nemesis: " + p.LabelShort + " got away (" + n.returns + " returns), back in " + ((n.next - Find.TickManager.TicksGame) / 60000f).ToString("0.0") + " days"); return n;
        }
        void Ended(Pawn p)
        {
            var n = all.FirstOrDefault(x => x.pawn == p); if (n == null) return; all.Remove(n); Free(p); bool dead = p.Dead;
            Find.LetterStack.ReceiveLetter(p.LabelShortCap + StudioSay.T(": the end of the story", ": el final de la historia"), (dead ? p.Name.ToStringFull + StudioSay.T(" is dead", " ha muerto") : p.Name.ToStringFull + StudioSay.T(" is not your enemy any more", " ya no es vuestro enemigo")) + StudioSay.T(". Times that they came back for you: ", ". Veces que volvió a por vosotros: ") + n.returns + (n.got.Count > 0 ? StudioSay.T(". What was said of them: ", ". Lo que se contaba: ") + n.Gifts : "") + ".", LetterDefOf.PositiveEvent, dead ? (LookTargets)p.Corpse : p);
        }

        /// <summary>Wounds closed (the worst one stays as a scar), wooden legs, a better hand and one more gift.</summary>
        public void Harden(StudioNemesis n)
        {
            var p = n.pawn; var h = p.health; var worst = n.def.scar ? Worst(p) : null;
            if (worst != null) { worst.Severity = Mathf.Min(worst.Severity, Mathf.Max(1f, h.hediffSet.GetPartHealth(worst.Part) * 0.4f)); worst.TryGetComp<HediffComp_GetsPermanent>().IsPermanent = true; n.scar = worst.Part.Label; }
            foreach (var x in h.hediffSet.hediffs.ToList()) if (x != worst && (x is Hediff_Injury i && !i.IsPermanent() || x.def == HediffDefOf.BloodLoss || x.def == HediffDefOf.Malnutrition || x.def.makesSickThought || x.def.lethalSeverity > 0f)) h.RemoveHediff(x);
            foreach (var m in h.hediffSet.GetMissingPartsCommonAncestors().ToList())
            {
                var with = DefDatabase<HediffDef>.GetNamedSilentFail(m.Part.def.defName == "Leg" ? "PegLeg" : m.Part.def.defName == "Arm" || m.Part.def.defName == "Shoulder" ? "SimpleProstheticArm" : "?"); if (with == null) continue;
                var part = m.Part; h.RestorePart(part); h.AddHediff(with, part); n.scar = n.scar ?? part.Label;
            }
            if (p.needs != null) foreach (var need in p.needs.AllNeeds) need.CurLevelPercentage = 1f; p.mindState?.Reset(true, true);
            var left = Enumerable.Range(0, n.def.gifts.Count).Where(i => !n.got.Contains(i) && (n.def.gifts[i].gene == null || ModsConfig.BiotechActive && p.genes != null)).ToList();
            if (left.TryRandomElementByWeight(i => Mathf.Max(0.001f, n.def.gifts[i].weight), out int k))
            {
                n.got.Add(k); var g = n.def.gifts[k]; if (g.hediff != null) h.AddHediff(g.hediff); if (g.gene != null) p.genes.AddGene(g.gene, true); if (g.skill != null && !p.skills.GetSkill(g.skill).TotallyDisabled) p.skills.GetSkill(g.skill).Level = Mathf.Min(20, p.skills.GetSkill(g.skill).Level + g.levels);
                if (g.apparel != null) Wear(p, g.apparel); if (g.weapon != null) Arm(p, g.weapon);
            }
            if (p.equipment?.Primary == null) PawnWeaponGenerator.TryGenerateWeaponFor(p, new PawnGenerationRequest(p.kindDef, p.Faction));
            foreach (var s in new[] { SkillDefOf.Shooting, SkillDefOf.Melee }) if (!p.skills.GetSkill(s).TotallyDisabled) p.skills.GetSkill(s).Level = Mathf.Min(20, p.skills.GetSkill(s).Level + 2);
            var q = p.equipment?.Primary?.TryGetComp<CompQuality>(); if (q != null && q.Quality < QualityCategory.Legendary) q.SetQuality(q.Quality + 1, ArtGenerationContext.Outsider);
        }
        static Thing Make(ThingDef d) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.RandomStuffFor(d) : null); t.TryGetComp<CompQuality>()?.SetQuality(QualityCategory.Good, ArtGenerationContext.Outsider); return t; }
        static void Wear(Pawn p, ThingDef d) { if (Make(d) is Apparel a && ApparelUtility.HasPartsToWear(p, d)) p.apparel.Wear(a, false); }
        static void Arm(Pawn p, ThingDef d) { if (Make(d) is ThingWithComps w) { p.equipment.DestroyAllEquipment(); p.equipment.AddEquipment(w); } }

        /// <summary>A raid of their people, with them in front.</summary>
        public bool Return(StudioNemesis n)
        {
            var p = n.pawn; var map = Find.Maps.Where(m => m.IsPlayerHome && m.mapPawns.AnyColonistSpawned).RandomElementWithFallback(); if (map == null) return false;
            if (p.Faction == null || p.Faction.defeated || !p.Faction.HostileTo(Faction.OfPlayer)) { all.Remove(n); Free(p); return true; }
            var parms = StorytellerUtility.DefaultParmsNow(IncidentCategoryDefOf.ThreatBig, map); parms.faction = p.Faction; parms.forced = true; parms.raidArrivalMode = PawnsArrivalModeDefOf.EdgeWalkIn; parms.raidStrategy = RaidStrategyDefOf.ImmediateAttack; parms.points = Mathf.Max(parms.points, 120f) * (1f + n.def.strongerRaid * n.returns);
            var before = new HashSet<Pawn>(map.mapPawns.AllPawnsSpawned); if (!IncidentDefOf.RaidEnemy.Worker.TryExecute(parms)) return false;
            var with = map.mapPawns.AllPawnsSpawned.FirstOrDefault(x => !before.Contains(x) && x.Faction == p.Faction && x.GetLord() != null); if (with == null) return false;
            Harden(n); n.returns++; n.here = true; Free(p); if (Find.WorldPawns.Contains(p)) Find.WorldPawns.RemovePawn(p);
            GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(with.Position, map, 5), map); with.GetLord().AddPawn(p); seen.Add(p);
            Find.LetterStack.ReceiveLetter(p.LabelShortCap + StudioSay.T(" is back", " ha vuelto"), p.Name.ToStringFull + StudioSay.T(" got away from you once, and has come back with company.", " se os escapó una vez, y ha vuelto con compañía.") + (n.scar == null ? "" : StudioSay.T(" The mark you left is still there: ", " La marca que le dejasteis sigue ahí: ") + n.scar + ".") + (n.got.Count > 0 ? StudioSay.T(" They say: ", " Cuentan: ") + n.Gifts + "." : ""), LetterDefOf.ThreatBig, p);
            if (Prefs.DevMode) Log.Message("[Studio Events] nemesis: " + p.LabelShort + " is back, return " + n.returns + ", gifts: " + n.Gifts); return true;
        }
    }
}
