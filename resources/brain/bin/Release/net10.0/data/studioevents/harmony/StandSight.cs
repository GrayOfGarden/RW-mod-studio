// Studio Events, the optional HARMONY part: S-g "only those with the gift see stands".
// A stand (a being summoned by HediffComp_StudioStand with onlyGiftedSee) is no threat to - and can't be picked as a target
// by - anyone without the gift (the stand's hediff, or a hediff / gene it lists). Its user, other stands and the gifted
// see it as usual. Without "Use Harmony" stands are seen by everyone.
// Compiled against the mod's main Studio Events DLL and 0Harmony (namespace __NS__). MIT.
using System;
using HarmonyLib;
using RimWorld;
using Verse;
using Verse.AI;

namespace __NS__
{
    [StaticConstructorOnStartup]
    public static class StudioHarmonyStands
    {
        static StudioHarmonyStands()
        {
            try
            {
                var h = new Harmony("rms.__NS__.studio.stands");
                h.Patch(AccessTools.Method(typeof(Pawn), nameof(Pawn.ThreatDisabled)), postfix: new HarmonyMethod(typeof(StudioHarmonyStands), nameof(ThreatAfter)));
                if (Prefs.DevMode) Log.Message("[Studio Events] Harmony part ready: only the gifted see stands");
            }
            catch (Exception e) { Log.Error("[Studio Events] Harmony part (stands) could not start: " + e.Message); }
        }
        /// <summary>A stand is no threat (not targeted) for a searcher without the gift.</summary>
        static void ThreatAfter(Pawn __instance, IAttackTargetSearcher disabledFor, ref bool __result)
        {
            if (__result || !(disabledFor?.Thing is Pawn viewer)) return;
            if (!StudioStands.IsStand(__instance)) return;
            if (!StudioStands.CanSee(viewer, __instance)) { __result = true; if (Prefs.DevMode && SelfTest.On) StudioStandTest.unseen++; }
        }
    }
}
