// Studio Events, part 12: "headless" - a (usually hidden) hediff that makes the head invisible and impossible to hit.
//  - HediffCompProperties_Headless: while the pawn has the hediff it wears an invisible, locked marker (an apparel the
//    Studio writes with the hediff, on its own layer, with renderSkipFlags Head/Hair/Beard/Eyes: the only way the game
//    hides a head without patching it). The marker goes away with the hediff and when the pawn dies (a normal body).
//  - CompStudioHeadless (put on every race at start-up when a mod has such a hediff): any hit on the head or anything in it
//    goes to another part instead (same height when there is one). The head stays in the body, so the pawn lives normally.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using Verse;

namespace __NS__
{
    public class HediffCompProperties_Headless : HediffCompProperties
    {
        public bool hideHead = true;          // the head, hair, beard and eyes are not drawn
        public bool protectHead = true;       // hits never land on the head (or what is in it)
        public ThingDef marker;               // the invisible apparel that hides the head (written by the Studio)
        public List<BodyPartDef> alsoProtect = new List<BodyPartDef>();   // more parts that can't be hit (Neck…)
        public HediffCompProperties_Headless() { compClass = typeof(HediffComp_Headless); }
    }

    public class HediffComp_Headless : HediffComp
    {
        public HediffCompProperties_Headless Props => (HediffCompProperties_Headless)props;
        public override void CompPostTick(ref float severityAdjustment)
        {
            base.CompPostTick(ref severityAdjustment);
            if (Pawn.IsHashIntervalTick(250)) Wear();
        }
        public override void CompPostPostAdd(DamageInfo? dinfo) { base.CompPostPostAdd(dinfo); Wear(); }
        public override void CompPostPostRemoved() { base.CompPostPostRemoved(); TakeOff(); }
        public override void Notify_PawnDied(DamageInfo? dinfo, Hediff culprit = null) { base.Notify_PawnDied(dinfo, culprit); TakeOff(); }
        void Wear()
        {
            var p = Pawn;
            if (!Props.hideHead || Props.marker == null || p?.apparel == null || p.Dead) return;
            if (p.apparel.WornApparel.Any(a => a.def == Props.marker)) return;
            if (Props.marker.apparel != null && !Props.marker.apparel.developmentalStageFilter.Has(p.DevelopmentalStage)) return;
            var a = (Apparel)ThingMaker.MakeThing(Props.marker);
            p.apparel.Wear(a, false, true);
            p.apparel.Lock(a);
        }
        void TakeOff()
        {
            var p = Pawn;
            if (p?.apparel == null || Props.marker == null) return;
            foreach (var a in p.apparel.WornApparel.Where(a => a.def == Props.marker).ToList()) { p.apparel.Remove(a); a.Destroy(); }
        }
    }

    public class CompStudioHeadless : ThingComp
    {
        public override void PostPreApplyDamage(ref DamageInfo dinfo, out bool absorbed)
        {
            absorbed = false;
            if (!(parent is Pawn p) || p.health?.hediffSet == null) return;
            HediffCompProperties_Headless props = null;
            foreach (var h in p.health.hediffSet.hediffs)
                if (h is HediffWithComps hw) foreach (var c in hw.comps) if (c is HediffComp_Headless k && k.Props.protectHead) { props = k.Props; break; }
            if (props == null) return;
            bool Protected(BodyPartRecord r)
            {
                for (var x = r; x != null; x = x.parent)
                    if (x.def == BodyPartDefOf.Head || props.alsoProtect.Contains(x.def)) return true;
                return false;
            }
            if (dinfo.HitPart != null && !Protected(dinfo.HitPart)) return;
            // choose another part, like the game does (by how much of the body each covers), at the same height if possible
            var parts = p.health.hediffSet.GetNotMissingParts(BodyPartHeight.Undefined, BodyPartDepth.Outside).Where(r => !Protected(r) && r.coverageAbs > 0f).ToList();
            if (parts.Count == 0) return;
            var height = dinfo.Height;
            var same = parts.Where(r => r.height == height).ToList();
            BodyPartRecord pick = (same.Count > 0 ? same : parts).RandomElementByWeight(r => r.coverageAbs);
            dinfo.SetHitPart(pick);
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioHeadlessStartup
    {
        static StudioHeadlessStartup()
        {
            if (!DefDatabase<HediffDef>.AllDefsListForReading.Any(h => h.comps != null && h.comps.Any(c => c is HediffCompProperties_Headless))) return;
            int n = 0;
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading)
            {
                if (d.race == null) continue;
                if (d.comps == null) d.comps = new List<CompProperties>();
                if (!d.comps.Any(c => c.compClass == typeof(CompStudioHeadless))) { d.comps.Add(new CompProperties(typeof(CompStudioHeadless))); n++; }
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] headless protection ready on " + n + " races");
        }
    }
}

namespace __NS__
{
    /// <summary>Self test (StudioSelfTest.txt): a pawn with a headless hediff - the marker is worn, head hits go elsewhere.</summary>
    public class GameComponent_StudioHeadlessTest : GameComponent
    {
        bool done;
        public GameComponent_StudioHeadlessTest(Game game) { }
        public override void GameComponentTick()
        {
            if (done || !SelfTest.On || Find.TickManager.TicksGame % 700 != 0) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    var k = p.health?.hediffSet?.hediffs.OfType<HediffWithComps>().SelectMany(h => h.comps).OfType<HediffComp_Headless>().FirstOrDefault(c => c.Props.protectHead);   // a look that only hides the head (a werewolf form) does not protect it
                    if (k == null || p.Dead) continue;
                    done = true;
                    var head = p.health.hediffSet.GetNotMissingParts().FirstOrDefault(r => r.def == BodyPartDefOf.Head);
                    bool marker = p.apparel?.WornApparel.Any(a => a.def == k.Props.marker) ?? false;
                    int before = p.health.hediffSet.hediffs.Count(h => h is Hediff_Injury && h.Part != null && (h.Part == head || h.Part.parent == head || h.Part.parent?.parent == head));
                    for (int i = 0; i < 3 && head != null; i++) { var di = new DamageInfo(DamageDefOf.Cut, 2f); di.SetHitPart(head); p.TakeDamage(di); }
                    int after = p.health.hediffSet.hediffs.Count(h => h is Hediff_Injury && h.Part != null && (h.Part == head || h.Part.parent == head || h.Part.parent?.parent == head));
                    var other = p.health.hediffSet.hediffs.OfType<Hediff_Injury>().Select(h => h.Part?.Label).Where(x => x != null).Distinct().Take(5);
                    Log.Message("[Studio Events] self test: headless " + p.LabelShort + " - marker worn: " + marker + ", hediff visible: " + k.parent.Visible + ", head injuries " + before + " -> " + after + (after == before ? " (OK, hits went to: " + string.Join(", ", other) + ")" : " (FAILED)"));
                    return;
                }
        }
    }
}
