// Studio Events, part 44: TURNED FOR A WHILE, AND EVENTS OF THE CALENDAR.
//  - GameComponent_StudioChanged: who was turned into something else by Action_Transform and will come back: after some hours, when a world event ends
//    (the full moon), in the morning, or when the creature dies. Meanwhile the real person waits, safe, among the people of the world.
//  - GameComponent_StudioCalendar: world events (ModExtension_StudioCondition) that come by themselves every so many days, at their hour.
// No Harmony. Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class StudioChanged : IExposable
    {
        public Pawn was, now; public int until = -1; public GameConditionDef whileEvent; public bool untilMorning, dies = true; public string says;
        public void ExposeData()
        {
            Scribe_References.Look(ref was, "was", true); Scribe_References.Look(ref now, "now", true); Scribe_Values.Look(ref until, "until", -1); Scribe_Defs.Look(ref whileEvent, "whileEvent");
            Scribe_Values.Look(ref untilMorning, "untilMorning"); Scribe_Values.Look(ref dies, "dies", true); Scribe_Values.Look(ref says, "says");
        }
        public bool Over()
        {
            if (until >= 0 && Runner.Now >= until) return true; var map = now?.MapHeld; if (map == null) return false;
            return whileEvent != null && !map.gameConditionManager.ConditionIsActive(whileEvent) || untilMorning && !Runner.Night(map);
        }
    }

    public class GameComponent_StudioChanged : GameComponent
    {
        public List<StudioChanged> all = new List<StudioChanged>();
        public GameComponent_StudioChanged(Game game) { }
        public static GameComponent_StudioChanged It => Current.Game?.GetComponent<GameComponent_StudioChanged>();
        public override void ExposeData() { base.ExposeData(); Scribe_Collections.Look(ref all, "studioChanged", LookMode.Deep); if (all == null) all = new List<StudioChanged>(); if (Scribe.mode == LoadSaveMode.PostLoadInit) all.RemoveAll(c => c == null || c.was == null); }

        /// <summary>p goes away and np takes its place, until it is over.</summary>
        public void Turn(Pawn p, Pawn np, StudioChanged how)
        {
            var map = p.Map; var at = p.Position; how.was = p; how.now = np; bool sel = Find.Selector.IsSelected(p);
            // turned while it was already turned: the first one is the one who comes back
            var before = all.FirstOrDefault(c => c.now == p); p.DeSpawn();
            if (before != null) { how.was = before.was; all.Remove(before); p.Destroy(DestroyMode.Vanish); } else Find.WorldPawns.PassToWorld(p, PawnDiscardDecideMode.KeepForever);
            GenSpawn.Spawn(np, at, map); all.Add(how); if (sel) Find.Selector.Select(np, false, false);
        }
        public override void GameComponentTick()
        {
            if (all.Count == 0 || Runner.Now % 60 != 21) return;
            // the last one of the colony is only turned, not gone
            if (Find.GameEnder.gameEnding && all.Any(c => c.was != null && !c.was.Dead && c.was.Faction == Faction.OfPlayer)) Find.GameEnder.gameEnding = false;
            foreach (var c in all.ToList()) if (c.was == null || c.was.Dead && !c.was.Spawned || c.was.Spawned) all.Remove(c); else if (c.now == null || c.now.Dead || c.now.Destroyed || c.Over()) Back(c);
        }
        /// <summary>The real one again, where the creature is (or its body).</summary>
        public void Back(StudioChanged c)
        {
            var n = c.now; bool dead = n != null && n.Dead; var body = dead ? n.Corpse : null; var map = body != null ? body.MapHeld : n?.MapHeld; var at = body != null ? body.PositionHeld : n != null && map != null ? n.PositionHeld : IntVec3.Invalid;
            var car = n != null && !dead ? n.GetCaravan() : null; if (map == null && car == null && n != null && !dead && !n.Destroyed && Runner.Now < c.until + 60000 && c.until >= 0) return;   // travelling: it waits a day at most
            all.Remove(c); var p = c.was; if (Find.WorldPawns.Contains(p)) Find.WorldPawns.RemovePawn(p);
            if (car != null) { Find.WorldPawns.PassToWorld(p, PawnDiscardDecideMode.KeepForever); car.AddPawn(p, true); n.Destroy(DestroyMode.Vanish); return; }
            if (map == null) { map = Find.AnyPlayerHomeMap ?? Find.Maps.FirstOrDefault(); if (map == null) { Find.WorldPawns.PassToWorld(p, PawnDiscardDecideMode.KeepForever); return; } if (!CellFinder.TryFindRandomEdgeCellWith(x => x.Standable(map) && !x.Fogged(map), map, 0f, out at)) at = map.Center; }
            bool sel = n != null && n.Spawned && Find.Selector.IsSelected(n);
            if (n != null && n.Spawned) { n.equipment?.DropAllEquipment(at, false); n.inventory?.DropAllNearPawn(at); if (n.apparel != null) n.apparel.DropAll(at, false); }
            if (body != null && !body.Destroyed) body.Destroy(DestroyMode.Vanish); else if (n != null && !n.Destroyed) n.Destroy(DestroyMode.Vanish);
            GenSpawn.Spawn(p, at.Standable(map) ? at : CellFinder.RandomClosewalkCellNear(at, map, 3), map); if (sel) Find.Selector.Select(p, false, false);
            if (!c.says.NullOrEmpty()) Messages.Message(c.says.Replace("{PAWN}", p.LabelShortCap), p, MessageTypeDefOf.NeutralEvent);
            if (dead) { if (c.dies) p.Kill(null); else HealthUtility.DamageUntilDowned(p); }
        }
    }

    /// <summary>World events with a date: every N days at their hour (ModExtension_StudioCondition.everyDays).</summary>
    public class GameComponent_StudioCalendar : GameComponent
    {
        Dictionary<string, int> last = new Dictionary<string, int>(); List<GameConditionDef> dated;
        public GameComponent_StudioCalendar(Game game) { }
        public override void ExposeData() { base.ExposeData(); Scribe_Collections.Look(ref last, "studioCalendar", LookMode.Value, LookMode.Value); if (last == null) last = new Dictionary<string, int>(); }
        public static int Day(Map map) => (int)((GenTicks.TicksAbs + (long)(Find.WorldGrid.LongLatOf(map.Tile).x / 15f) * 2500L) / 60000L);
        public override void GameComponentTick()
        {
            if (Runner.Now % 250 != 33) return; if (dated == null) dated = DefDatabase<GameConditionDef>.AllDefsListForReading.Where(d => (d.GetModExtension<ModExtension_StudioCondition>()?.everyDays ?? 0) > 0).ToList(); if (dated.Count == 0) return;
            foreach (var map in Find.Maps) if (map.IsPlayerHome) foreach (var d in dated) Look(map, d);
        }
        /// <summary>Starts it when it is its day and its hour.</summary>
        public bool Look(Map map, GameConditionDef d)
        {
            var x = d.GetModExtension<ModExtension_StudioCondition>(); float h = GenLocalDate.HourFloat(map); int day = Day(map); string key = map.uniqueID + "|" + d.defName;
            if ((day + 1) % x.everyDays != 0 || h < x.fromHour || last.TryGetValue(key, out var l) && l == day || map.gameConditionManager.ConditionIsActive(d)) return false;
            last[key] = day; map.gameConditionManager.RegisterCondition(GameConditionMaker.MakeCondition(d, Mathf.RoundToInt(Mathf.Max(0.5f, x.fromHour + x.forHours - h) * 2500f))); return true;
        }
    }
}
