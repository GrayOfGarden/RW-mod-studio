// Studio Events, the optional HARMONY part (built only for mods that turn on "Use Harmony": their About.xml then needs
// the Harmony mod). It is its own DLL (<namespace>_Harmony.dll) next to the main one, so mods without it never load
// Harmony code.
//  - Riders drawn sitting on their mounts: the rider's drawn position is raised by the mount's riderOffset (the main
//    DLL then stops drawing the mount lower).
// Compiled against the mod's main Studio Events DLL and 0Harmony (namespace __NS__). MIT.
using System;
using HarmonyLib;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    [StaticConstructorOnStartup]
    public static class StudioHarmonyPart
    {
        static readonly AccessTools.FieldRef<Pawn_DrawTracker, Pawn> pawnOf = AccessTools.FieldRefAccess<Pawn_DrawTracker, Pawn>("pawn");
        static StudioHarmonyPart()
        {
            try
            {
                var h = new Harmony("rms.__NS__.studio");
                h.Patch(AccessTools.PropertyGetter(typeof(Pawn_DrawTracker), nameof(Pawn_DrawTracker.DrawPos)), postfix: new HarmonyMethod(typeof(StudioHarmonyPart), nameof(DrawPosAfter)));
                StudioMounts.harmonyDraw = true;
                if (Prefs.DevMode) Log.Message("[Studio Events] Harmony part ready: riders are drawn on their mounts");
            }
            catch (Exception e) { Log.Error("[Studio Events] Harmony part could not start: " + e.Message); }
        }
        /// <summary>A rider is drawn higher (and a little back when seen from the side), sitting on the mount.</summary>
        static void DrawPosAfter(Pawn_DrawTracker __instance, ref Vector3 __result)
        {
            var p = pawnOf(__instance);
            if (p == null) return;
            var m = StudioMounts.MountOf(p);
            if (m == null) return;
            var c = m.TryGetComp<CompStudioMount>();
            if (c == null) return;
            var o = c.Props.riderOffset;
            float x = p.Rotation == Rot4.East ? o.x : p.Rotation == Rot4.West ? -o.x : 0f;
            __result += new Vector3(x, 0f, o.z);
        }
    }
}
