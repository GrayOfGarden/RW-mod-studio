// Studio Events, part 31: VEHICLES, FURTHER (round V) - the ideas that were left out:
//  - LIGHTS: a driven vehicle lights the way at night (radius and colour; a "Lights" switch on the driver). The light is a
//    small invisible thing (<namespace>_StudioVehicleLight, written by the Studio) that follows the driver.
//  - HORN: a button that scares animals away (radius, sound).
//  - TOWING and TRAILERS: a vehicle that can tow hitches a trailer (or any parked vehicle - a broken one) standing next to
//    it; the trailer rolls behind, adds its cargo room (kg) to the caravan, slows the vehicle a little; unhitch it anywhere.
//    A trailer can't be driven by itself.
//  - GARAGES: a building (ModExtension_StudioGarage) that repairs, refuels and mends parked vehicles and vehicle creatures
//    near it by itself (with power when it needs it; fuel from its own tank when it has one).
//  - REQUESTS: an incident (IncidentWorker_StudioRequest) in which a nearby faction asks for an item - a vehicle, or
//    anything from a pool - and pays for it (silver x its value, goodwill). A caravan brings it (a driven vehicle is
//    parked into the caravan's goods when it gets there, so it can be handed over with the game's button).
//  - Traders selling vehicles: a patch the Studio writes (a trade tag on the vehicle + stock lines for traders).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.Sound;

namespace __NS__
{
    /// <summary>The light that follows a driver (thingClass of the light def; a CompGlower gives the light).</summary>
    public class StudioMovingLight : ThingWithComps
    {
        protected override void DrawAt(Vector3 drawLoc, bool flip = false) { }
    }

    public static class StudioVehicleExtras
    {
        public static ThingDef LightDef => lightDef ??= DefDatabase<ThingDef>.GetNamedSilentFail(typeof(StudioVehicleExtras).Namespace + "_StudioVehicleLight");
        static ThingDef lightDef;
        public static readonly Dictionary<Apparel_StudioVehicle, Thing> lights = new Dictionary<Apparel_StudioVehicle, Thing>();

        public static IEnumerable<Gizmo> Buttons(Apparel_StudioVehicle v, bool worn)
        {
            var icon = v.def.uiIcon ?? BaseContent.BadTex;
            var X = v.X; var w = v.Wearer;
            if (worn && w != null)
            {
                if (X.lightRadius > 0f)
                    yield return new Command_Toggle { defaultLabel = "Lights", defaultDesc = "Light the way at night.", icon = icon, isActive = () => v.lightsOn, toggleAction = () => v.lightsOn = !v.lightsOn };
                if (X.hornRadius > 0f)
                {
                    var h = new Command_Action { defaultLabel = "Horn", defaultDesc = "Scare animals away (" + X.hornRadius.ToString("0") + " cells).", icon = icon, action = () => Honk(v, w) };
                    if (Find.TickManager.TicksGame < v.hornReady) h.Disable("…");
                    yield return h;
                }
                if (X.canTow)
                {
                    var towed = v.Towed;
                    if (towed == null)
                        yield return new Command_Target
                        {
                            defaultLabel = "Hitch…", defaultDesc = "Hitch a trailer" + (X.towAny ? " or any parked vehicle" : "") + " standing next to you.", icon = icon,
                            targetingParams = new TargetingParameters { canTargetPawns = false, canTargetBuildings = false, canTargetItems = true, mapObjectTargetsMustBeAutoAttackable = false, validator = t => t.Thing is Apparel_StudioVehicle o && o != v && o.Spawned && (o.X.trailer || X.towAny) && o.Position.DistanceTo(w.Position) <= 3.5f },
                            action = (LocalTargetInfo t) => Hitch(v, t.Thing as Apparel_StudioVehicle)
                        };
                    else yield return new Command_Action { defaultLabel = "Unhitch " + towed.LabelShort, icon = towed.def.uiIcon ?? icon, action = () => Unhitch(v) };
                }
            }
        }

        public static void Honk(Apparel_StudioVehicle v, Pawn w)
        {
            if (w?.Map == null) return;
            v.hornReady = Find.TickManager.TicksGame + 120;
            var map = w.Map;
            v.X.hornSound?.PlayOneShot(new TargetInfo(w.Position, map));
            MoteMaker.ThrowText(w.DrawPos, map, "Honk!", Color.white, 2f);
            int n = 0;
            foreach (var a in map.mapPawns.AllPawnsSpawned.ToList())
            {
                if (!a.RaceProps.Animal || a.Dead || a.Downed || a == w || a.Position.DistanceTo(w.Position) > v.X.hornRadius) continue;
                if (a.Faction == Faction.OfPlayer && !v.X.hornScaresTame) continue;
                if (StudioMounts.RiderOf(a) != null) continue;
                var dest = CellFinderLoose.GetFleeDest(a, new List<Thing> { w }, 18f);
                if (!dest.IsValid || dest == a.Position) continue;
                var j = JobMaker.MakeJob(JobDefOf.Flee, dest, w);
                a.jobs.StartJob(j, JobCondition.InterruptForced, null, false, true);
                n++;
            }
            if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.honked += n;
        }

        public static void Hitch(Apparel_StudioVehicle v, Apparel_StudioVehicle t)
        {
            if (t == null || !t.Spawned || v.Towed != null) return;
            t.EjectAll(t.Map, t.Position);
            t.DeSpawn();
            v.cargo.TryAdd(t);
            if (Prefs.DevMode) Log.Message("[Studio Events] " + v.LabelShort + " tows " + t.LabelShort);
            if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.hitched++;
        }
        public static void Unhitch(Apparel_StudioVehicle v)
        {
            var t = v.Towed; var w = v.Driver; if (t == null) return;
            var map = w?.MapHeld ?? v.MapHeld; if (map == null) return;
            var at = (w?.PositionHeld ?? v.PositionHeld) - (w?.Rotation ?? Rot4.North).FacingCell * 2;
            v.cargo.TryDrop(t, at.InBounds(map) ? at : v.PositionHeld, map, ThingPlaceMode.Near, out _);
        }

        // ---- every 15 ticks: lights follow their drivers ----
        public static void Tick()
        {
            var def = LightDef;
            foreach (var kv in lights.ToList())
            {
                var v = kv.Key;
                if (v.Destroyed || v.Wearer == null || !v.Wearer.Spawned || !Wants(v)) { if (kv.Value.Spawned) kv.Value.DeSpawn(); kv.Value.Destroy(DestroyMode.Vanish); lights.Remove(v); }
            }
            if (def == null) return;
            foreach (var v in StudioVehicles.live.ToList())
            {
                var w = v.Wearer;
                if (w == null || !w.Spawned || v.X.lightRadius <= 0f || !Wants(v)) continue;
                lights.TryGetValue(v, out var l);
                if (l != null && l.Spawned && l.Map == w.Map && l.Position == w.Position) continue;
                if (l != null && l.Spawned) l.DeSpawn();
                if (l == null || l.Destroyed)
                {
                    l = ThingMaker.MakeThing(def);
                    lights[v] = l;
                    var g = l.TryGetComp<CompGlower>();
                    if (g != null) { g.GlowRadius = v.X.lightRadius; g.GlowColor = ColorInt.FromHdrColor(v.X.lightColor); }
                    GenSpawn.Spawn(l, w.Position, w.Map);
                    if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.lightsOn++;
                }
                else GenSpawn.Spawn(l, w.Position, w.Map);
            }
        }
        static bool Wants(Apparel_StudioVehicle v)
        {
            if (!v.lightsOn || v.Wearer?.Map == null) return false;
            return v.X.lightAlways || v.Wearer.Map.skyManager.CurSkyGlow < 0.5f || (Prefs.DevMode && SelfTest.On);
        }
    }

    // ---- garages ----
    public class ModExtension_StudioGarage : DefModExtension
    {
        public float radius = 0f;             // cells around it (0 = on it and right next to it)
        public float repairPerHour = 20f;     // hit points of parked vehicles
        public float refuelPerHour = 10f;     // fuel of parked vehicles (from its own tank when it has one)
        public float partsPerDay = 4f;        // missing parts put back into vehicle creatures (free)
        public float healPerHour = 3f;        // wounds of vehicle creatures
        public bool needsPower = true;
    }

    // ---- requests: a faction asks for an item and pays ----
    public class ModExtension_StudioRequest : DefModExtension
    {
        public List<ThingDef> things = new List<ThingDef>();
        public StudioPool pool;
        public IntRange count = new IntRange(1, 1);
        public float rewardFactor = 1.6f;     // silver = its value x this
        public int goodwill = 12;
        public IntRange days = new IntRange(15, 30);
        public int maxTiles = 40;
    }
    public class IncidentWorker_StudioRequest : IncidentWorker
    {
        ModExtension_StudioRequest X => def.GetModExtension<ModExtension_StudioRequest>() ?? new ModExtension_StudioRequest();
        Settlement Where(IIncidentTarget target)
        {
            int home = target is Map m ? m.Tile : Find.AnyPlayerHomeMap?.Tile ?? -1;
            if (home < 0) return null;
            return Find.WorldObjects.Settlements.Where(s => s.Faction != null && !s.Faction.IsPlayer && !s.Faction.HostileTo(Faction.OfPlayer) && s.GetComponent<TradeRequestComp>() is TradeRequestComp c && !c.ActiveRequest
                && Find.WorldGrid.ApproxDistanceInTiles(home, s.Tile) <= X.maxTiles).RandomElementWithFallback();
        }
        protected override bool CanFireNowSub(IncidentParms parms) => Where(parms.target) != null && (X.things.Count > 0 || (X.pool != null && !X.pool.Empty));
        protected override bool TryExecuteWorker(IncidentParms parms)
        {
            var s = Where(parms.target); if (s == null) return false;
            var d = X.things.Count > 0 && (X.pool == null || X.pool.Empty || Rand.Bool) ? X.things.RandomElement() : X.pool?.RollOne()?.def as ThingDef;
            if (d == null) return false;
            int n = Mathf.Max(1, X.count.RandomInRange);
            var comp = s.GetComponent<TradeRequestComp>();
            int days = X.days.RandomInRange;
            comp.requestThingDef = d; comp.requestCount = n; comp.expiration = Find.TickManager.TicksGame + days * 60000;
            int silver = Mathf.RoundToInt(d.BaseMarketValue * n * X.rewardFactor);
            GameComponent_StudioRequests.Add(s, d, n, silver, X.goodwill, comp.expiration);
            string text = s.Faction.Name + " (" + s.LabelCap + ") asks for " + n + " " + d.label + " within " + days + " days. They pay " + silver + " silver" + (X.goodwill > 0 ? " and like you more (+" + X.goodwill + ")" : "") + ".\n\nTake it there with a caravan" + (d.IsApparel && d.HasModExtension<ModExtension_StudioVehicle>() ? " (drive it there: at the place it is parked into the caravan's goods)" : "") + " and use the caravan's button to hand it over.";
            SendStandardLetter(def.letterLabel.NullOrEmpty() ? "Request: " + d.label : def.letterLabel, text, def.letterDef ?? LetterDefOf.PositiveEvent, parms, s);
            if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.requests++;
            return true;
        }
    }
    public class GameComponent_StudioRequests : GameComponent
    {
        public class Req : IExposable
        {
            public Settlement where; public ThingDef thing; public int count, silver, goodwill, until;
            public void ExposeData() { Scribe_References.Look(ref where, "where"); Scribe_Defs.Look(ref thing, "thing"); Scribe_Values.Look(ref count, "count"); Scribe_Values.Look(ref silver, "silver"); Scribe_Values.Look(ref goodwill, "goodwill"); Scribe_Values.Look(ref until, "until"); }
        }
        public List<Req> list = new List<Req>();
        public GameComponent_StudioRequests(Game g) { }
        public static void Add(Settlement s, ThingDef d, int n, int silver, int goodwill, int until)
        {
            var me = Current.Game.GetComponent<GameComponent_StudioRequests>(); if (me == null) return;
            me.list.Add(new Req { where = s, thing = d, count = n, silver = silver, goodwill = goodwill, until = until });
        }
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame;
            if (now % 15 == 3) using (Perf.Measure()) StudioVehicleExtras.Tick();
            if (now % 250 == 11) using (Perf.Measure()) { Garages(); Requests(now); }
        }
        void Requests(int now)
        {
            for (int i = list.Count - 1; i >= 0; i--)
            {
                var r = list[i];
                var comp = r.where?.GetComponent<TradeRequestComp>();
                if (comp == null || r.where.Destroyed) { list.RemoveAt(i); continue; }
                var caravans = Find.WorldObjects.Caravans.Where(c => c.IsPlayerControlled && c.Tile == r.where.Tile).ToList();
                // a driven vehicle that was asked for: parked into the caravan's goods there
                if (comp.ActiveRequest && comp.requestThingDef == r.thing)
                    foreach (var car in caravans)
                        foreach (var p in car.PawnsListForReading.ToList())
                        {
                            var v = p.apparel?.WornApparel.FirstOrDefault(a => a.def == r.thing);
                            if (v == null) continue;
                            p.apparel.Remove(v);
                            CaravanInventoryUtility.GiveThing(car, v);
                        }
                if (comp.expiration < 0)
                {
                    // handed over (the game ends a request it was given): the pay
                    var car = caravans.FirstOrDefault();
                    if (car != null && r.silver > 0) { var sv = ThingMaker.MakeThing(ThingDefOf.Silver); sv.stackCount = r.silver; CaravanInventoryUtility.GiveThing(car, sv); }
                    else if (r.silver > 0 && Find.AnyPlayerHomeMap is Map home) { var sv = ThingMaker.MakeThing(ThingDefOf.Silver); sv.stackCount = r.silver; DropPodUtility.DropThingsNear(DropCellFinder.TradeDropSpot(home), home, new[] { sv }); }
                    if (r.goodwill != 0) r.where.Faction.TryAffectGoodwillWith(Faction.OfPlayer, r.goodwill, true, true, HistoryEventDefOf.QuestGoodwillReward);
                    Messages.Message(r.where.Faction.Name + " paid " + r.silver + " silver for " + r.thing.label + ".", MessageTypeDefOf.PositiveEvent);
                    list.RemoveAt(i);
                    continue;
                }
                if (now > r.until + 60) list.RemoveAt(i);
            }
        }
        static readonly Dictionary<ThingDef, ModExtension_StudioGarage> garageDefs = new Dictionary<ThingDef, ModExtension_StudioGarage>();
        static bool garagesKnown;
        void Garages()
        {
            if (!garagesKnown) { garagesKnown = true; foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading) if (d.GetModExtension<ModExtension_StudioGarage>() is ModExtension_StudioGarage g) garageDefs[d] = g; }
            if (garageDefs.Count == 0) return;
            const float hours = 250f / 2500f;
            foreach (var map in Find.Maps)
                foreach (var b in map.listerBuildings.allBuildingsColonist.ToList())
                {
                    if (!garageDefs.TryGetValue(b.def, out var g)) continue;
                    var power = b.TryGetComp<CompPowerTrader>();
                    if (g.needsPower && power != null && !power.PowerOn) continue;
                    var tank = b.TryGetComp<CompRefuelable>();
                    var cells = g.radius > 0f ? GenRadial.RadialCellsAround(b.Position, g.radius, true) : b.OccupiedRect().ExpandedBy(1).Cells;
                    foreach (var c in cells)
                    {
                        if (!c.InBounds(map)) continue;
                        foreach (var t in c.GetThingList(map).ToList())
                        {
                            if (t is Apparel_StudioVehicle v)
                            {
                                if (v.def.useHitPoints && v.HitPoints < v.MaxHitPoints) { v.HitPoints = Mathf.Min(v.MaxHitPoints, v.HitPoints + Mathf.CeilToInt(g.repairPerHour * hours)); if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.garageRepairs++; }
                                var f = v.Fuel;
                                if (f != null && !f.IsFull && g.refuelPerHour > 0f)
                                {
                                    float want = Mathf.Min(g.refuelPerHour * hours, f.GetFuelCountToFullyRefuel());
                                    if (tank != null) { want = Mathf.Min(want, tank.Fuel); tank.ConsumeFuel(want); }
                                    if (want > 0f) { f.Refuel(want); if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.garageFuel += want; }
                                }
                            }
                            else if (t is Pawn p && p.Faction == Faction.OfPlayer && p.TryGetComp<CompStudioVehicleParts>() is CompStudioVehicleParts parts && (p.CurJobDef == null || !p.pather.Moving))
                            {
                                if (parts.MissingCount > 0 && Rand.Chance(Mathf.Clamp01(g.partsPerDay * hours / 24f))) { var d = parts.missing.First(kv => kv.Value > 0).Key; parts.Repair(d, 1); if (Prefs.DevMode && SelfTest.On) StudioVehicleExtrasTest.garageParts++; }
                                if (g.healPerHour > 0f) StudioHits.HealBy(p, g.healPerHour * hours + 0.001f);
                            }
                        }
                    }
                }
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref list, "studioRequests", LookMode.Deep);
            if (list == null) list = new List<Req>();
            if (Scribe.mode == LoadSaveMode.PostLoadInit) list.RemoveAll(r => r == null || r.where == null || r.thing == null);
        }
    }
}
