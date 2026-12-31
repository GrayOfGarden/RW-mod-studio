// Studio Events, part 35: ILLNESSES THAT SPREAD, LEAVE SOMETHING BEHIND AND HAVE A CURE.
// - HediffCompProperties_StudioSpread: whoever has it can give it to those nearby who can be seen (a chance per hour).
// - HediffCompProperties_StudioAfter: when it goes away (and the person lives) it can leave another hediff.
// - IngestionOutcomeDoer_StudioCure: something you eat, drink or take that removes hediffs, and can protect for some days.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class HediffCompProperties_StudioSpread : HediffCompProperties
    {
        public HediffDef gives;              // empty = the same illness
        public float range = 3f;
        public float perHour = 0.04f;        // chance in one hour next to somebody who has it
        public float minSeverity = 0.05f;    // it does not spread before this
        public bool people = true, animals = false;
        public string text;                  // {0} = who caught it, {1} = the illness, {2} = from whom; empty = say nothing
        public HediffCompProperties_StudioSpread() { compClass = typeof(HediffComp_StudioSpread); }
    }

    public class HediffComp_StudioSpread : HediffComp
    {
        const int Every = 250;
        public HediffCompProperties_StudioSpread Props => (HediffCompProperties_StudioSpread)props;
        public override void CompPostTickInterval(ref float severityAdjustment, int delta)
        {
            base.CompPostTickInterval(ref severityAdjustment, delta);
            if (Pawn.IsHashIntervalTick(Every, delta) && Pawn.Spawned && !Pawn.Dead && parent.Severity >= Props.minSeverity) Breathe();
        }
        /// <summary>One try with everybody nearby. Returns how many caught it.</summary>
        public int Breathe(float times = 1f)
        {
            var d = Props.gives ?? parent.def; int n = 0;
            foreach (var p in Pawn.Map.mapPawns.AllPawnsSpawned.ToList())
            {
                if (p == Pawn || p.Dead || !p.RaceProps.IsFlesh || !(p.RaceProps.Humanlike ? Props.people : Props.animals)) continue;
                if (!p.Position.InHorDistOf(Pawn.Position, Props.range) || p.health.hediffSet.HasHediff(d)) continue;
                float ch = Props.perHour * Every / 2500f * times * p.health.immunity.DiseaseContractChanceFactor(d);
                if (ch <= 0f || !Rand.Chance(ch) || !GenSight.LineOfSight(Pawn.Position, p.Position, Pawn.Map, true)) continue;
                p.health.AddHediff(d); n++;
                if (!Props.text.NullOrEmpty() && p.Faction == Faction.OfPlayer) Messages.Message(string.Format(Props.text, p.LabelShortCap, d.label, Pawn.LabelShort), p, MessageTypeDefOf.NegativeHealthEvent);
            }
            return n;
        }
    }

    public class HediffCompProperties_StudioAfter : HediffCompProperties
    {
        public HediffDef after;
        public float chance = 1f;
        public float minWorst = 0f;          // only if it once got this bad
        public HediffCompProperties_StudioAfter() { compClass = typeof(HediffComp_StudioAfter); }
        public override IEnumerable<string> ConfigErrors(HediffDef d) { foreach (var e in base.ConfigErrors(d)) yield return e; if (after == null) yield return "HediffCompProperties_StudioAfter: nothing to leave"; }
    }

    public class HediffComp_StudioAfter : HediffComp
    {
        float worst;
        public HediffCompProperties_StudioAfter Props => (HediffCompProperties_StudioAfter)props;
        public override void CompPostTickInterval(ref float severityAdjustment, int delta) { base.CompPostTickInterval(ref severityAdjustment, delta); if (parent.Severity > worst) worst = parent.Severity; }
        public override void CompPostPostRemoved()
        {
            base.CompPostPostRemoved(); worst = Mathf.Max(worst, parent.Severity);
            if (Pawn == null || Pawn.Dead || Props.after == null || worst < Props.minWorst || Pawn.health.hediffSet.HasHediff(Props.after) || !Rand.Chance(Props.chance)) return;
            Pawn.health.AddHediff(Props.after);
        }
        public override void CompExposeData() { base.CompExposeData(); Scribe_Values.Look(ref worst, "studioWorst"); }
    }

    public class IngestionOutcomeDoer_StudioCure : IngestionOutcomeDoer
    {
        public List<HediffDef> cures = new List<HediffDef>();
        public HediffDef protects;           // a hediff that makes immune for some days
        protected override void DoIngestionOutcomeSpecial(Pawn pawn, Thing ingested, int ingestedCount)
        {
            foreach (var h in pawn.health.hediffSet.hediffs.Where(h => cures.Contains(h.def)).ToList()) pawn.health.RemoveHediff(h);
            if (protects != null && !pawn.Dead) { var old = pawn.health.hediffSet.GetFirstHediffOfDef(protects); if (old != null) old.Severity = protects.initialSeverity; else pawn.health.AddHediff(protects); }
        }
    }
}
