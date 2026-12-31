// Studio Events: STORAGE. A shelf, a chest, a rack or a fridge that says how many piles go in a square, how they are seen (in rows, only the one
// on top, hidden inside, as the game does), and at what temperature it keeps them (as long as it has the power or the fuel it asks for).
//  - Building_StudioStorage + CompProperties_StudioStorage. How many piles and what fits are the game's own fields (building/maxItemsInCell, fixedStorageSettings).
//  - Moments for the rules: Stored (a new pile is put in it) and TakenOut (a pile leaves), Other = who carries it. Conditions (Colours.cs): FilledFrom, HoldsThing, InStorage.
// No Harmony: the picture of a stored thing is wrapped while it is there, so any other mod's things work too.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum StorageShow { Rows, One, Hidden, Game }

    public class CompProperties_StudioStorage : CompProperties
    {
        public StorageShow show = StorageShow.Rows;
        public bool startsEmpty, lockable, locked;   // takes nothing until the player says what; has a button "Nobody touches it"; that button is on from the start
        public bool counter = true;              // how full it is, written on it from near
        public float temperature = 999f;         // what it keeps its things at (999 = like the room)
        public Vector2 area = new Vector2(0.92f, 0.8f);   // the part of each square the things take
        public Vector2 offset = Vector2.zero;    // where that part is
        public CompProperties_StudioStorage() { compClass = typeof(CompStudioStorage); }
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (!typeof(Building_StudioStorage).IsAssignableFrom(d.thingClass)) yield return "CompProperties_StudioStorage needs the thingClass Building_StudioStorage";
        }
    }

    public class Building_StudioStorage : Building_Storage
    {
        CompStudioStorage store; public CompStudioStorage Store => store ?? (store = GetComp<CompStudioStorage>());
        public override void Notify_ReceivedThing(Thing t) { base.Notify_ReceivedThing(t); Store?.Got(t); }
        public override void Notify_LostThing(Thing t) { base.Notify_LostThing(t); Store?.Lost(t); }
    }

    public class CompStudioStorage : ThingComp
    {
        const BindingFlags Own = BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public;
        static readonly FieldInfo Pic = typeof(Thing).GetField("graphicInt", Own), Style = typeof(Thing).GetField("styleGraphicInt", Own), Groups = typeof(ListerThings).GetField("listsByGroup", Own), Ruin = typeof(CompTemperatureRuinable).GetField("ruinedPercent", Own);
        public CompProperties_StudioStorage Props => (CompProperties_StudioStorage)props;
        Building_Storage Box => parent as Building_Storage;
        public int Max => Math.Max(1, parent.def.building.maxItemsInCell) * parent.def.size.Area;
        public IEnumerable<Thing> Things => Box != null && parent.Spawned ? Box.slotGroup.HeldThings : Enumerable.Empty<Thing>();

        // ------------------------------------------------------------------------------- what is put in and taken out
        static bool Playing => Current.ProgramState == ProgramState.Playing;
        public void Got(Thing t) { Wrap(t); if (Playing && shut && t.def.category == ThingCategory.Item) t.SetForbidden(true, false); if (Playing) parent.GetComp<CompEvents>()?.FireExternal(Trigger.Stored, Who(t)); }
        public void Lost(Thing t) { Free(t); if (Playing) parent.GetComp<CompEvents>()?.FireExternal(Trigger.TakenOut, Who(t)); }
        /// <summary>Who is carrying it: somebody next to it who is busy with that thing.</summary>
        Pawn Who(Thing t)
        {
            var map = parent.MapHeld; if (map == null) return null; var near = parent.OccupiedRect().ExpandedBy(1);
            return map.mapPawns.AllPawnsSpawned.FirstOrDefault(p => near.Contains(p.Position) && p.CurJob is Verse.AI.Job j && (j.targetA.Thing == t || j.targetB.Thing == t || p.carryTracker?.CarriedThing == t || p.carryTracker?.CarriedThing?.def == t.def));
        }
        // a shelf that is born closed: it takes nothing until the player says what, or what is put in it cannot be touched
        bool born, shut;
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref born, "studioBorn"); Scribe_Values.Look(ref shut, "studioShut"); }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g; if (!Props.lockable || parent.Faction != Faction.OfPlayer) yield break;
            yield return new Command_Toggle { defaultLabel = StudioSay.T("Nobody touches it", "Que nadie lo toque"), defaultDesc = StudioSay.T("What is in it, and what is put in it from now on, is forbidden.", "Lo que hay dentro, y lo que se guarde desde ahora, queda prohibido."), icon = TexCommand.ForbidOn, isActive = () => shut, toggleAction = () => { shut = !shut; foreach (var t in Things.ToList()) t.SetForbidden(shut, false); } };
        }
        public override void PostSpawnSetup(bool again) { base.PostSpawnSetup(again); if (!again && !born && Playing) { born = true; shut = Props.lockable && Props.locked; if (Props.startsEmpty && Box != null) Box.settings.filter.SetDisallowAll(); } if (again) born = true; foreach (var t in Things.ToList()) Wrap(t); }
        public override void PostDeSpawn(Map map, DestroyMode mode = DestroyMode.Vanish)
        {
            base.PostDeSpawn(map, mode);
            foreach (var c in parent.OccupiedRect()) if (c.InBounds(map)) foreach (var t in c.GetThingList(map).ToList()) if (Inside(t)) { Free(t); Label(t, map, true); map.mapDrawer.MapMeshDirty(c, MapMeshFlagDefOf.Things); }
        }

        // ------------------------------------------------------------------------------- how they are seen
        bool Inside(Thing t) => Pic.GetValue(t) is Graphic_StudioStored g && g.box == this || Style.GetValue(t) is Graphic_StudioStored h && h.box == this;
        void Wrap(Thing t)
        {
            if (Props.show == StorageShow.Game || t == null || !t.Spawned || t.def.category != ThingCategory.Item) return; if (Inside(t)) return;
            Free(t); var g = t.Graphic; if (g == null || g is Graphic_StudioStored) return; var w = new Graphic_StudioStored(g, this);
            if (ReferenceEquals(Pic.GetValue(t), g)) Pic.SetValue(t, w); else if (ReferenceEquals(Style.GetValue(t), g)) Style.SetValue(t, w); else return;   // some things draw themselves (a body): those are seen as always
            Label(t, t.Map, false);
        }
        static void Free(Thing t) { if (Pic.GetValue(t) is Graphic_StudioStored) Pic.SetValue(t, null); if (Style.GetValue(t) is Graphic_StudioStored) Style.SetValue(t, null); }
        /// <summary>The number the game writes on each pile: here the building writes them, where the things are seen.</summary>
        static void Label(Thing t, Map map, bool on)
        {
            var l = (Groups.GetValue(map.listerThings) as List<Thing>[])?[(int)ThingRequestGroup.HasGUIOverlay]; if (l == null) return;
            if (!on) l.Remove(t); else if (t.Spawned && ThingRequestGroup.HasGUIOverlay.Includes(t.def) && !l.Contains(t)) l.Add(t);
        }
        static readonly List<Thing> pile = new List<Thing>();
        static List<Thing> At(IntVec3 c, Map map) { pile.Clear(); foreach (var x in c.GetThingList(map)) if (x.def.category == ThingCategory.Item) pile.Add(x); pile.SortBy(x => x.thingIDNumber); return pile; }
        /// <summary>Its place in its square: the middle, and how big. False = it is not seen.</summary>
        public bool Place(Thing t, out Vector3 at, out float size)
        {
            at = t.Position.ToVector3Shifted(); size = 1f; if (Props.show == StorageShow.Hidden) return false; var l = At(t.Position, t.Map); int n = l.Count, i = l.IndexOf(t); at.x += Props.offset.x; at.z += Props.offset.y; at.y = t.def.Altitude;
            if (Props.show == StorageShow.One) { size = 0.8f; return i == 0; } if (n <= 1) { size = 0.9f; return true; }
            int most = Math.Max(n, Math.Min(parent.def.building.maxItemsInCell, 4)), cols = Mathf.CeilToInt(Mathf.Sqrt(most)), rows = Mathf.CeilToInt(most / (float)cols), r = i / cols, k = i % cols;
            at.x += ((k + 0.5f) / cols - 0.5f) * Props.area.x; at.z += (0.5f - (r + 0.5f) / rows) * Props.area.y; at.y += i * 0.0036f; size = Mathf.Clamp(1.25f / cols, 0.3f, 0.8f); return true;
        }
        public override void DrawGUIOverlay()
        {
            if (Props.show == StorageShow.Game || !parent.Spawned || Find.CameraDriver.CurrentZoom != CameraZoomRange.Closest) return; int n = 0, most = 0; ThingDef one = null; bool same = true; int sum = 0;
            foreach (var t in Things) { n++; sum += t.stackCount; if (one == null) one = t.def; else if (one != t.def) same = false; } if (n == 0) return;
            foreach (var c in parent.OccupiedRect()) most = Math.Max(most, At(c, parent.Map).Count);
            if (Props.show == StorageShow.Rows && most <= 4) { foreach (var t in Things.ToList()) if (t.def.stackLimit > 1 && Place(t, out var at, out var _)) { at.z -= most > 1 ? 0.2f : 0.4f; GenMapUI.DrawThingLabel(at.MapToUIPosition(), t.stackCount.ToStringCached(), GenMapUI.DefaultThingLabelColor); } return; }
            if (!Props.counter) return; var low = parent.TrueCenter(); low.z -= parent.RotatedSize.z * 0.5f - 0.1f; GenMapUI.DrawThingLabel(low.MapToUIPosition(), same && one.stackLimit > 1 ? sum.ToStringCached() : n + " / " + Max, GenMapUI.DefaultThingLabelColor);
        }

        // ------------------------------------------------------------------------------- what it keeps them at
        /// <summary>It has what it needs to work: power, fuel, and the switch on.</summary>
        public bool Working => !(parent.GetComp<CompPowerTrader>() is CompPowerTrader p && !p.PowerOn) && !(parent.GetComp<CompRefuelable>() is CompRefuelable f && !f.HasFuel) && !(parent.GetComp<CompFlickable>() is CompFlickable s && !s.SwitchIsOn);
        public bool Keeps => Props.temperature < 900f;
        int last = -1;
        public override void CompTick() { base.CompTick(); if (parent.IsHashIntervalTick(250)) Often(); }
        public override void CompTickRare() { base.CompTickRare(); Often(); }
        void Often()
        {
            if (!parent.Spawned) return; int now = Find.TickManager.TicksGame, dt = last < 0 ? 0 : Math.Min(now - last, 2000); last = now; float room = parent.AmbientTemperature, mine = Props.temperature; bool on = Keeps && Working && dt > 0;
            foreach (var t in Things.ToList())
            {
                Wrap(t); if (!on || !(t is ThingWithComps w)) continue;
                // each thing counts its time with the temperature of the room: what is too much, or missing, is put right
                if (w.GetComp<CompRottable>() is CompRottable r && r.Active) r.RotProgress = Mathf.Max(0f, r.RotProgress + (GenTemperature.RotRateAtTemperature(mine) - GenTemperature.RotRateAtTemperature(room)) * dt);
                if (w.GetComp<CompTemperatureRuinable>() is CompTemperatureRuinable e && !e.Ruined) { float Bad(float c) => c > e.Props.maxSafeTemperature ? c - e.Props.maxSafeTemperature : c < e.Props.minSafeTemperature ? e.Props.minSafeTemperature - c : 0f; Ruin.SetValue(e, Mathf.Clamp((float)Ruin.GetValue(e) + (Bad(mine) - Bad(room)) * e.Props.progressPerDegreePerTick * (t.def.tickerType == TickerType.Rare ? dt / 250f : dt), 0f, 1f)); }
            }
        }
        public override string CompInspectStringExtra()
        {
            if (!parent.Spawned) return null; string s = StudioSay.T("Piles", "Montones") + ": " + Things.Count() + " / " + Max;
            if (Keeps) s += "\n" + (Working ? StudioSay.T("It keeps its things at ", "Conserva sus cosas a ") + Props.temperature.ToStringTemperature("F0") : StudioSay.T("It is not working: its things are as warm as the room", "No funciona: sus cosas están a la temperatura de la habitación"));
            return s;
        }
    }

    /// <summary>The picture of a thing while it is in a Studio storage: the same one, in its place and size (or not seen).</summary>
    public class Graphic_StudioStored : Graphic
    {
        public readonly Graphic inner; public readonly CompStudioStorage box;
        public Graphic_StudioStored(Graphic g, CompStudioStorage b) { inner = g; box = b; data = g.data; path = g.path; color = g.color; colorTwo = g.colorTwo; drawSize = g.drawSize; }
        Graphic For(Thing t) => t == null ? inner : inner.ExtractInnerGraphicFor(t);
        public override Material MatSingle => inner.MatSingle; public override Material MatWest => inner.MatWest; public override Material MatSouth => inner.MatSouth; public override Material MatEast => inner.MatEast; public override Material MatNorth => inner.MatNorth;
        public override bool WestFlipped => inner.WestFlipped; public override bool EastFlipped => inner.EastFlipped; public override bool ShouldDrawRotated => inner.ShouldDrawRotated; public override float DrawRotatedExtraAngleOffset => inner.DrawRotatedExtraAngleOffset;
        public override Material MatAt(Rot4 rot, Thing thing = null) => For(thing).MatAt(rot, thing); public override Material MatSingleFor(Thing thing) => For(thing).MatSingleFor(thing); public override Mesh MeshAt(Rot4 rot) => inner.MeshAt(rot);
        public override Graphic GetColoredVersion(Shader s, Color a, Color b) => inner.GetColoredVersion(s, a, b); public override Graphic GetCopy(Vector2 n) => inner.GetCopy(n); public override Graphic GetCopy(Vector2 n, Shader s) => inner.GetCopy(n, s); public override Graphic GetShadowlessGraphic() => inner.GetShadowlessGraphic();
        public override void DrawWorker(Vector3 loc, Rot4 rot, ThingDef d, Thing thing, float extra) { if (thing != null && thing.Spawned && !box.Place(thing, out _, out _)) return; inner.DrawWorker(loc, rot, d, thing, extra); }
        static readonly Dictionary<LayerSubMesh, int> before = new Dictionary<LayerSubMesh, int>();
        public override void Print(SectionLayer layer, Thing thing, float extra)
        {
            if (!thing.Spawned || thing.Position.GetEdifice(thing.Map) != box.parent) { inner.Print(layer, thing, extra); return; } if (!box.Place(thing, out var at, out var size)) return;
            // the game draws it where it thinks; then what it drew is moved to its place
            before.Clear(); foreach (var m in layer.subMeshes) before[m] = m.verts.Count; inner.Print(layer, thing, extra);
            var from = thing.TrueCenter(); if (thing.MultipleItemsPerCellDrawn()) size /= 0.8f;
            foreach (var m in layer.subMeshes) for (int i = before.TryGetValue(m, out var n) ? n : 0; i < m.verts.Count; i++) { var v = m.verts[i]; m.verts[i] = new Vector3(at.x + (v.x - from.x) * size, at.y + (v.y - from.y), at.z + (v.z - from.z) * size); }
        }
    }
}
