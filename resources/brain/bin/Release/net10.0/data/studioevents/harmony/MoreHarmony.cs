// Studio Events, the optional HARMONY part (2): only in mods that turn on "Use Harmony".
//  - Wheelchair users (a wearable helper with noChairs) never take a chair: meals standing / at the table's side, watching
//    things without a seat.
//  - Phasing creatures (ModExtension_StudioPhasing): every place counts as reachable for them, and a trip they can't walk
//    is phased in a straight line through walls (the main DLL moves them and tells their job when they arrive).
// Compiled against the mod's main Studio Events DLL and 0Harmony (namespace __NS__). MIT.
using System;
using HarmonyLib;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    [StaticConstructorOnStartup]
    public static class StudioHarmonyMore
    {
        [ThreadStatic] static bool asking;   // our own "can it walk there?" question must not be answered by our postfix
        static readonly AccessTools.FieldRef<Pawn_PathFollower, Pawn> pathPawn = AccessTools.FieldRefAccess<Pawn_PathFollower, Pawn>("pawn");
        static StudioHarmonyMore()
        {
            var h = new Harmony("rms.__NS__.studio.more");
            void Try(string what, Action a) { try { a(); } catch (Exception e) { Log.Warning("[Studio Events] Harmony part: " + what + " not patched: " + e.Message); } }
            Try("chairs at meals", () => h.Patch(AccessTools.Method(typeof(Toils_Ingest), nameof(Toils_Ingest.TryFindChairOrSpot)), prefix: new HarmonyMethod(typeof(StudioHarmonyMore), nameof(ChairOrSpot))));
            Try("chairs when watching", () => h.Patch(AccessTools.Method(typeof(WatchBuildingUtility), nameof(WatchBuildingUtility.TryFindBestWatchCell)), prefix: new HarmonyMethod(typeof(StudioHarmonyMore), nameof(WatchCell))));
            Try("phasing reach", () => h.Patch(AccessTools.Method(typeof(Reachability), nameof(Reachability.CanReach), new[] { typeof(IntVec3), typeof(LocalTargetInfo), typeof(PathEndMode), typeof(TraverseParms) }), postfix: new HarmonyMethod(typeof(StudioHarmonyMore), nameof(CanReachAfter))));
            Try("phasing paths", () => h.Patch(AccessTools.Method(typeof(Pawn_PathFollower), nameof(Pawn_PathFollower.StartPath)), prefix: new HarmonyMethod(typeof(StudioHarmonyMore), nameof(StartPathBefore))));
            Try("vehicle trunks", () => h.Patch(AccessTools.Method(typeof(MassUtility), nameof(MassUtility.Capacity)), postfix: new HarmonyMethod(typeof(StudioHarmonyMore), nameof(CapacityAfter))));
            StudioVehicles.harmonyTrunks = true;
            if (Prefs.DevMode) Log.Message("[Studio Events] Harmony part ready: wheelchair users skip chairs, phasing creatures go through walls, vehicle trunks carry more");
        }
        /// <summary>A driver carries what the vehicle's trunk (and a towed trailer) holds: the game's carrying room is body size x 35 only.</summary>
        static void CapacityAfter(Pawn p, ref float __result)
        {
            if (p == null || __result <= 0f && !(p.RaceProps?.Humanlike ?? false)) return;
            if (StudioVehicles.Of(p) is Apparel_StudioVehicle v) __result += v.TrunkRoom;
        }
        static bool ChairOrSpot(Pawn pawn, Thing ingestible, ref IntVec3 cell, ref bool __result)
        {
            if (!GameComponent_StudioWearables.NoChairs(pawn)) return true;
            cell = RCellFinder.SpotToChewStandingNear(pawn, ingestible);
            __result = cell.IsValid;
            return false;
        }
        static void WatchCell(Pawn pawn, ref bool desireSit)
        {
            if (desireSit && GameComponent_StudioWearables.NoChairs(pawn)) desireSit = false;
        }
        static void CanReachAfter(LocalTargetInfo dest, TraverseParms traverseParams, ref bool __result)
        {
            if (__result || asking) return;
            var p = traverseParams.pawn;
            if (p != null && p.Spawned && StudioPhasing.Of(p) != null && dest.IsValid && dest.Cell.InBounds(p.Map)) __result = true;
        }
        static bool StartPathBefore(Pawn_PathFollower __instance, LocalTargetInfo dest, PathEndMode peMode)
        {
            var p = pathPawn(__instance);
            if (p == null || !p.Spawned || StudioPhasing.Of(p) == null || !dest.IsValid) return true;
            bool walk;
            asking = true;
            try { walk = p.Map.reachability.CanReach(p.Position, dest, peMode, TraverseParms.For(p)); } finally { asking = false; }
            if (walk && StudioPhasing.Of(p).onlyWhenBlocked) return true;
            StudioPhasing.Start(p, StudioPhasing.CellFor(p, dest, peMode), true);
            return false;
        }
    }
}
