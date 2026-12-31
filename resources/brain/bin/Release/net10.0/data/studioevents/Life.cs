// Studio Events, part 34: WEAPONS WITH A LIFE - an ordinary weapon that becomes special because of what was done with it.
// It counts whom it kills. After some kills it gets a name of its own (a name maker, or the game's names for art weapons), later
// some gifts from a list (each one once), and it keeps a few lines of its story: the first one, the ones worth telling, who died
// holding it. A comp on the weapon (CompProperties_StudioLife); nothing runs on every tick. Compiled with the other Studio Events
// files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    /// <summary>The few sentences the runtime says by itself, in English or Spanish (the game's language decides).</summary>
    public static class StudioSay
    {
        public static bool Spanish => LanguageDatabase.activeLanguage?.folderName?.StartsWith("Spanish") ?? false;
        public static string T(string en, string es) => Spanish ? es : en;
    }

    /// <summary>One thing a weapon may gain. what = the same list as the rolled items (Damage, Cooldown, Accuracy, Stat, WielderStat...).</summary>
    public class StudioLifeGift
    {
        [MustTranslate] public string label;
        public RollStat what = RollStat.Damage;
        public StatDef stat;                     // Stat / WielderStat: which
        public float value = 0.1f;               // 0.1 = +10 % (Cooldown, Warmup, MeleeSpeed: 10 % less; Accuracy, Stat, WielderStat: added)
        public float weight = 1f;
        public bool Fits(ThingDef d)
        {
            switch (what)
            {
                case RollStat.Damage: case RollStat.ArmorPen: case RollStat.Cooldown: case RollStat.Warmup: case RollStat.Accuracy: return d.IsRangedWeapon;
                case RollStat.MeleeDamage: case RollStat.MeleeSpeed: return d.IsMeleeWeapon;
                default: return true;
            }
        }
    }

    public class CompProperties_StudioLife : CompProperties
    {
        public int nameAt = 10;                  // kills before it gets its name (0 = never)
        public RulePackDef namer;                // empty: the game's names for art weapons
        public bool nameOnly = false;            // the name replaces the label (else "Name, label")
        public List<int> giftAt = new List<int> { 25, 60, 120 };   // kills before each gift
        public List<StudioLifeGift> gifts = new List<StudioLifeGift>();
        public bool animals = true;              // animals count too
        public bool story = true;                // keeps the lines of its story
        public int storyMax = 8;
        public CompProperties_StudioLife() { compClass = typeof(CompStudioLife); }
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (giftAt.Count > 0 && gifts.Count == 0) yield return "CompProperties_StudioLife: gifts are promised (giftAt) but the list of gifts is empty";
            foreach (var g in gifts) if ((g.what == RollStat.Stat || g.what == RollStat.WielderStat) && g.stat == null) yield return "CompProperties_StudioLife: the gift " + g.label + " needs a stat";
        }
    }

    public class CompStudioLife : ThingComp
    {
        public CompProperties_StudioLife Props => (CompProperties_StudioLife)props;
        int kills; string name; List<int> got = new List<int>(); List<string> lines = new List<string>();
        public int Kills => kills;
        public string Name => name;
        static string T(string en, string es) => StudioSay.T(en, es);

        public override void Notify_KilledPawn(Pawn killer)
        {
            base.Notify_KilledPawn(killer);
            // the game tells who killed, not who died: it is the one the killer was attacking, if that one is really dying
            var v = killer?.LastAttackedTarget.Thing as Pawn; if (v != null && !v.Dead && !v.health.ShouldBeDead()) v = null;
            if (!Props.animals && v != null && v.RaceProps.Animal) return;
            kills++;
            string by = killer?.LabelShortCap ?? "?";
            if (kills == 1) Tell(T("First blood: ", "Primera sangre: ") + (v?.LabelShort ?? T("someone", "alguien")) + T(", in the hands of ", ", en manos de ") + by + ".");
            else { var why = Notable(v); if (why != null) Tell(T("Killed ", "Mató a ") + v.LabelShort + ", " + why + T(" (in the hands of ", " (en manos de ") + by + ")."); }
            if (Props.nameAt > 0 && kills >= Props.nameAt && name == null) GiveName(by);
            while (got.Count < Props.giftAt.Count && kills >= Props.giftAt[got.Count]) if (!GiveGift(by)) break;
        }
        /// <summary>Why this one is worth a line, or null.</summary>
        static string Notable(Pawn v)
        {
            if (v == null) return null;
            if (v.Faction != null && (v.Faction.leader == v || v.kindDef.factionLeader)) return T("the leader of ", "líder de ") + v.Faction.Name;
            if (ModsConfig.RoyaltyActive && v.royalty?.MostSeniorTitle != null) return v.royalty.MostSeniorTitle.Label;
            if (v.RaceProps.IsMechanoid) return v.kindDef.combatPower >= 180f ? v.KindLabel : null;
            if (v.RaceProps.Animal) return v.BodySize >= 2.5f ? T("a beast of its size", "una bestia de su tamaño") : null;
            int had = v.records?.GetAsInt(RecordDefOf.KillsHumanlikes) ?? 0;
            return had >= 8 ? T("who had killed ", "que había matado a ") + had : null;
        }
        void Tell(string s)
        {
            if (!Props.story) return;
            string when = parent.MapHeld != null ? GenDate.DateReadoutStringAt(Find.TickManager.TicksAbs, Find.WorldGrid.LongLatOf(parent.MapHeld.Tile)) + ": " : "";
            lines.Add(when + s);
            // the first line and its name stay; the oldest of the others goes
            while (lines.Count > Mathf.Max(2, Props.storyMax)) lines.RemoveAt(1);
        }
        void GiveName(string by)
        {
            var pack = Props.namer ?? DefDatabase<RulePackDef>.GetNamedSilentFail(parent.def.IsRangedWeapon ? "NamerArtWeaponGun" : "NamerArtWeaponMelee");
            string old = parent.LabelNoCount;
            try { name = GenText.CapitalizeAsTitle(NameGenerator.GenerateName(pack)); } catch (Exception e) { Log.WarningOnce("[Studio Events] no name for " + parent.def.defName + ": " + e.Message, parent.def.shortHash ^ 0x3411); name = null; }
            if (name.NullOrEmpty()) { name = null; return; }
            Tell(T("Got its name after ", "Recibió su nombre tras ") + kills + T(" kills, in the hands of ", " muertes, en manos de ") + by + ".");
            Say(old + T(" is now known as ", " se conoce ahora como ") + name + ".");
        }
        bool GiveGift(string by)
        {
            var left = Enumerable.Range(0, Props.gifts.Count).Where(i => !got.Contains(i) && Props.gifts[i].Fits(parent.def)).ToList();
            if (left.Count == 0) return false;
            int k = left.RandomElementByWeight(i => Mathf.Max(0.001f, Props.gifts[i].weight)); got.Add(k); var g = Props.gifts[k];
            Tell(T("After ", "Tras ") + kills + T(" kills: ", " muertes: ") + LabelOf(g) + " (" + Effect(g) + ").");
            Say((name ?? parent.LabelNoCount) + T(" has changed: ", " ha cambiado: ") + LabelOf(g) + " (" + Effect(g) + ").");
            return true;
        }
        void Say(string s) { if (Holder()?.Faction == Faction.OfPlayer || parent.MapHeld?.IsPlayerHome == true) Messages.Message(s.CapitalizeFirst(), Holder() ?? (Thing)parent, MessageTypeDefOf.PositiveEvent); if (Prefs.DevMode) Log.Message("[Studio Events] " + s); }
        Pawn Holder() => (parent.ParentHolder as Pawn_EquipmentTracker)?.pawn;
        // a dead hand drops its weapon: that is when it knows (one who only fell down dropped it before)
        public override void Notify_Unequipped(Pawn p) { base.Notify_Unequipped(p); if (p != null && p.Dead && kills > 0) Tell(p.LabelShortCap + T(" died holding it.", " murió con ella en la mano.")); }

        public float Bonus(RollStat what, StatDef stat = null)
        {
            float b = 0f; for (int i = 0; i < got.Count; i++) if (got[i] < Props.gifts.Count) { var g = Props.gifts[got[i]]; if (g.what == what && (what != RollStat.Stat && what != RollStat.WielderStat || g.stat == stat)) b += g.value; }
            return b;
        }
        static string LabelOf(StudioLifeGift g) => !g.label.NullOrEmpty() ? g.label : g.stat != null ? g.stat.label : g.what.ToString();
        static string Effect(StudioLifeGift g)
        {
            switch (g.what)
            {
                case RollStat.Cooldown: case RollStat.Warmup: case RollStat.MeleeSpeed: return "-" + g.value.ToStringPercent() + T(" waiting", " de espera");
                case RollStat.Accuracy: return "+" + g.value.ToStringPercent() + T(" accuracy", " de precisión");
                case RollStat.Stat: case RollStat.WielderStat: return (g.stat?.LabelCap.ToString() ?? "") + " " + (g.stat != null ? g.stat.Worker.ValueToString(g.value, false, ToStringNumberSense.Offset) : g.value.ToString("0.##"));
                case RollStat.ArmorPen: return "+" + g.value.ToStringPercent() + T(" armor piercing", " de perforación");
                case RollStat.Value: return "+" + g.value.ToStringPercent() + T(" value", " de valor");
                default: return "+" + g.value.ToStringPercent() + T(" damage", " de daño");
            }
        }
        public override string TransformLabel(string label) => name == null ? label : Props.nameOnly ? name : name + ", " + label;
        string Next()
        {
            int n = name == null && Props.nameAt > 0 ? Props.nameAt : int.MaxValue; if (got.Count < Props.giftAt.Count && Props.gifts.Count > 0) n = Mathf.Min(n, Props.giftAt[got.Count]);
            return n == int.MaxValue || n <= kills ? "" : T(" (something happens at ", " (algo pasa al llegar a ") + n + ")";
        }
        public override string CompInspectStringExtra() => kills == 0 ? null : T("Kills: ", "Muertes: ") + kills + Next();
        public override string GetDescriptionPart()
        {
            var l = new List<string>(); if (kills > 0) l.Add(T("Kills: ", "Muertes: ") + kills + Next());
            foreach (var i in got) if (i < Props.gifts.Count) l.Add("  " + LabelOf(Props.gifts[i]).CapitalizeFirst() + ": " + Effect(Props.gifts[i]));
            l.AddRange(lines); return l.Count == 0 ? null : string.Join("\n", l);
        }
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Values.Look(ref kills, "studioKills"); Scribe_Values.Look(ref name, "studioLifeName");
            Scribe_Collections.Look(ref got, "studioGifts", LookMode.Value); Scribe_Collections.Look(ref lines, "studioLines", LookMode.Value);
            if (got == null) got = new List<int>(); if (lines == null) lines = new List<string>();
        }
    }

    public class StatPart_StudioLife : StatPart
    {
        public RollStat what;
        public override void TransformValue(StatRequest req, ref float val)
        {
            var c = req.Thing?.TryGetComp<CompStudioLife>(); if (c == null) return; float b = c.Bonus(what, parentStat); if (b == 0f) return;
            switch (what)
            {
                case RollStat.Cooldown: case RollStat.Warmup: case RollStat.MeleeSpeed: val *= Mathf.Max(0.2f, 1f - b); break;
                case RollStat.Accuracy: val = Mathf.Min(1f, val + b); break;
                case RollStat.Stat: val += b; break;
                default: val *= 1f + b; break;
            }
        }
        public override string ExplanationPart(StatRequest req)
        {
            var c = req.Thing?.TryGetComp<CompStudioLife>(); if (c == null) return null; float b = c.Bonus(what, parentStat); if (b == 0f) return null;
            return StudioSay.T("Its life: ", "Su vida: ") + (what == RollStat.Cooldown || what == RollStat.Warmup || what == RollStat.MeleeSpeed ? "-" : "+") + b.ToStringPercent();
        }
    }
    public class StatPart_StudioLifeWielder : StatPart
    {
        CompStudioLife Of(StatRequest req) => (req.Thing as Pawn)?.equipment?.Primary?.TryGetComp<CompStudioLife>();
        public override void TransformValue(StatRequest req, ref float val) { var c = Of(req); if (c != null) val += c.Bonus(RollStat.WielderStat, parentStat); }
        public override string ExplanationPart(StatRequest req) { var c = Of(req); float b = c?.Bonus(RollStat.WielderStat, parentStat) ?? 0f; return b == 0f ? null : c.parent.LabelShortCap + ": " + parentStat.ValueToString(b, ToStringNumberSense.Offset); }
    }

    [StaticConstructorOnStartup]
    public static class StudioLifeStartup
    {
        static void Add(StatDef s, StatPart part) { if (s == null) return; if (s.parts == null) s.parts = new List<StatPart>(); part.parentStat = s; s.parts.Add(part); }
        static StudioLifeStartup()
        {
            var gifts = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.comps != null).SelectMany(d => d.comps.OfType<CompProperties_StudioLife>()).SelectMany(p => p.gifts).ToList();
            foreach (var w in gifts.Select(g => g.what).Distinct())
                switch (w)
                {
                    case RollStat.Damage: Add(StatDefOf.RangedWeapon_DamageMultiplier, new StatPart_StudioLife { what = w }); break;
                    case RollStat.ArmorPen: Add(StatDefOf.RangedWeapon_ArmorPenetrationMultiplier, new StatPart_StudioLife { what = w }); break;
                    case RollStat.Cooldown: Add(StatDefOf.RangedWeapon_Cooldown, new StatPart_StudioLife { what = w }); break;
                    case RollStat.Warmup: Add(StatDefOf.RangedWeapon_WarmupMultiplier, new StatPart_StudioLife { what = w }); break;
                    case RollStat.MeleeDamage: Add(StatDefOf.MeleeWeapon_DamageMultiplier, new StatPart_StudioLife { what = w }); break;
                    case RollStat.MeleeSpeed: Add(StatDefOf.MeleeWeapon_CooldownMultiplier, new StatPart_StudioLife { what = w }); break;
                    case RollStat.Value: Add(StatDefOf.MarketValue, new StatPart_StudioLife { what = w }); break;
                    case RollStat.Accuracy: foreach (var s in new[] { StatDefOf.AccuracyTouch, StatDefOf.AccuracyShort, StatDefOf.AccuracyMedium, StatDefOf.AccuracyLong }) Add(s, new StatPart_StudioLife { what = w }); break;
                }
            foreach (var s in gifts.Where(g => g.what == RollStat.Stat && g.stat != null).Select(g => g.stat).Distinct()) Add(s, new StatPart_StudioLife { what = RollStat.Stat });
            foreach (var s in gifts.Where(g => g.what == RollStat.WielderStat && g.stat != null).Select(g => g.stat).Distinct()) Add(s, new StatPart_StudioLifeWielder());
        }
    }
}
