// Studio Events, part 34: CLOTHES THAT BELONG TOGETHER.
// A StudioSetDef lists some clothes and one effect (a hediff). Every piece carries CompProperties_StudioSet; whoever wears
// enough of them gets the effect, and loses it the moment a piece comes off. Nothing is checked every tick: the clothes
// say so themselves when they are put on or taken off. The severity of the effect is the part of the set that is worn
// (0.5 = half of it), so its stages can give a little for half a set and everything for all of it.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class StudioSetDef : Def
    {
        public List<ThingDef> pieces = new List<ThingDef>();
        public HediffDef bonus;
        public int need = 0;               // how many pieces before the effect begins; 0 = all of them
        public int Need => need <= 0 ? pieces.Count : Mathf.Min(need, pieces.Count);
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            if (pieces.Count < 2) yield return "a set needs at least two pieces";
            if (bonus == null) yield return "no bonus: wearing the set does nothing";
            foreach (var p in pieces.Where(p => p != null && !p.IsApparel)) yield return p.defName + " is not something to wear";
        }
        /// <summary>How many different pieces a person wears.</summary>
        public int Worn(Pawn p) => p?.apparel == null ? 0 : pieces.Count(d => p.apparel.WornApparel.Any(a => a.def == d));
        public void Check(Pawn p)
        {
            if (p?.health == null || bonus == null) return;
            int n = Worn(p); var h = p.health.hediffSet.GetFirstHediffOfDef(bonus);
            if (n < Need || n == 0 || p.Dead) { if (h != null) p.health.RemoveHediff(h); return; }
            if (h == null) h = p.health.AddHediff(bonus);
            if (h != null) h.Severity = (float)n / pieces.Count;
        }
    }

    public class CompProperties_StudioSet : CompProperties
    {
        public StudioSetDef set;
        public CompProperties_StudioSet() { compClass = typeof(CompStudioSet); }
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (set == null) yield return "CompProperties_StudioSet: no set"; else if (!set.pieces.Contains(d)) yield return d.defName + " is not in the pieces of " + set.defName;
        }
    }

    public class CompStudioSet : ThingComp
    {
        public CompProperties_StudioSet Props => (CompProperties_StudioSet)props;
        public override void Notify_Equipped(Pawn pawn) { base.Notify_Equipped(pawn); Props.set?.Check(pawn); }
        public override void Notify_Unequipped(Pawn pawn) { base.Notify_Unequipped(pawn); Props.set?.Check(pawn); }
        // "ash guard set (2/4): ash guard helmet ✓, ..." and what it gives
        public override string GetDescriptionPart()
        {
            var s = Props.set; if (s == null) return null;
            var who = (parent as Apparel)?.Wearer; int n = s.Worn(who);
            var txt = s.LabelCap + (who != null ? " (" + n + "/" + s.pieces.Count + ")" : "") + ": " + string.Join(", ", s.pieces.Select(p => p.label + (who != null && who.apparel.WornApparel.Any(a => a.def == p) ? " ✓" : "")));
            if (s.bonus != null) txt += "\n" + s.bonus.LabelCap + (s.Need < s.pieces.Count ? " (" + s.Need + "+)" : "") + (s.bonus.description.NullOrEmpty() ? "" : ": " + s.bonus.description);
            return txt;
        }
    }
}
