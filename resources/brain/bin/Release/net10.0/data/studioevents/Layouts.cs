// Studio Events, part 7: places painted on a grid (LayoutDef, made in the Studio's grid painter).
//  - LayoutDef: rows of letters + a legend (each letter = a floor, a building or item with its material and turn, creatures,
//    a roof). Spawn() builds it centred on a cell.
//  - GenStep_Layout: the painted place is built when a map of a world place is made (a SitePartDef + GenStepDef with
//    linkWithSite, written by the Studio next to the LayoutDef) - story "Place" nodes and quests use that site part.
//  - Action_SpawnLayout: "build this place here" for any Studio Events rule (a crash leaves a ruin, a ritual makes a shrine).
// Compiled with the other Studio Events files into the mod (namespace __NS__). Licence: MIT (this file only).
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using Verse;
using RimWorld.Planet;
using Verse.AI;
using Verse.AI.Group;

namespace __NS__
{
    public class LayoutKey
    {
        public string key = ".";
        public TerrainDef terrain;                   // the floor under it
        public ThingDef thing; public ThingDef stuff; public int count = 1; public string rotation = "North";
        public PawnKindDef pawn; public int pawnCount = 1; public bool hostile = true; public bool asleep = false;
        public bool roof = false;
    }

    public class LayoutDef : Def
    {
        public List<string> rows = new List<string>();
        public List<LayoutKey> legend = new List<LayoutKey>();
        public bool clear = true;                    // painted cells are cleared first (rocks, plants, items)
        public LayoutHistory history;                // what happened to it (Ruins.cs); empty: as painted
        public static bool Empty(char ch) => ch == ' ' || ch == '_';   // "_" in the XML = nothing here
        public int Width => rows.Count == 0 ? 0 : rows.Max(r => r.Length);
        public int Height => rows.Count;

        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            var keys = new HashSet<char>(legend.Where(l => !string.IsNullOrEmpty(l.key)).Select(l => l.key[0]));
            foreach (var r in rows) foreach (var ch in r) if (!Empty(ch) && !keys.Contains(ch)) { yield return "letter '" + ch + "' has nothing in the legend"; keys.Add(ch); }
        }

        /// <summary>The cell of row r, column c when the place is centred on <paramref name="center"/> (row 0 = north).</summary>
        public IntVec3 CellOf(IntVec3 center, int r, int c) => new IntVec3(center.x - Width / 2 + c, 0, center.z + Height / 2 - r);

        public List<Pawn> Spawn(Map map, IntVec3 center, Faction enemies = null)
        {
            var made = new List<Pawn>();
            if (map == null) return made;
            var byKey = new Dictionary<char, LayoutKey>();
            foreach (var l in legend) if (!string.IsNullOrEmpty(l.key) && !byKey.ContainsKey(l.key[0])) byKey[l.key[0]] = l;
            enemies = enemies ?? Find.FactionManager.RandomEnemyFaction(false, false, false);
            var later = new List<(IntVec3 cell, LayoutKey k)>();
            // a ruin: some walls, furniture and roofs are gone (more where it was hit)
            Func<IntVec3, bool> stands = null;
            if (history != null)
            {
                var all = new List<IntVec3>(); for (int r = 0; r < Height; r++) for (int c = 0; c < rows[r].Length; c++) if (!Empty(rows[r][c])) all.Add(CellOf(center, r, c));
                stands = StudioRuins.Fall(history, all);
            }
            // 1) floors, clearing and roofs; 2) buildings and items; 3) creatures last (so they stand on a finished place)
            for (int r = 0; r < Height; r++)
                for (int c = 0; c < rows[r].Length; c++)
                {
                    if (Empty(rows[r][c]) || !byKey.TryGetValue(rows[r][c], out var k)) continue;
                    var cell = CellOf(center, r, c);
                    if (!cell.InBounds(map)) continue;
                    if (clear) foreach (var t in cell.GetThingList(map).ToList()) if (!(t is Pawn) && t.def.destroyable) t.Destroy(DestroyMode.Vanish);
                    if (k.terrain != null) map.terrainGrid.SetTerrain(cell, k.terrain);
                    else if (k.thing != null && k.thing.category == ThingCategory.Building && !cell.SupportsStructureType(map, k.thing.terrainAffordanceNeeded)) map.terrainGrid.SetTerrain(cell, TerrainDefOf.Soil);
                    if (k.roof && (history == null || Rand.Chance(history.roofLeft))) map.roofGrid.SetRoof(cell, RoofDefOf.RoofConstructed); else if (history != null && cell.GetRoof(map)?.isThickRoof != true) map.roofGrid.SetRoof(cell, null);
                    later.Add((cell, k));
                }
            foreach (var (cell, k) in later)
            {
                if (k.thing == null) continue;
                if (stands != null && k.thing.category == ThingCategory.Building)
                {
                    bool wall = k.thing.holdsRoof || k.thing.IsDoor;
                    if (wall ? !stands(cell) : !Rand.Chance(history.furnitureLeft)) { if (Rand.Chance(0.4f)) FilthMaker.TryMakeFilth(cell, map, ThingDefOf.Filth_RubbleRock, Rand.RangeInclusive(1, 2)); continue; }
                }
                try
                {
                    var stuff = k.stuff ?? (k.thing.MadeFromStuff ? GenStuff.DefaultStuffFor(k.thing) : null);
                    var thing = ThingMaker.MakeThing(k.thing, stuff);
                    if (k.thing.category == ThingCategory.Item) thing.stackCount = Math.Max(1, Math.Min(k.count, k.thing.stackLimit));
                    if (thing is Plant plant) plant.Growth = 1f;
                    if (history != null && thing.def.useHitPoints && k.thing.category == ThingCategory.Building) thing.HitPoints = Math.Max(1, (int)(thing.MaxHitPoints * history.health.RandomInRange));
                    var rot = Rot4.North;
                    if (!string.IsNullOrEmpty(k.rotation)) { try { rot = Rot4.FromString(k.rotation); } catch { } }
                    GenSpawn.Spawn(thing, cell, map, k.thing.rotatable ? rot : Rot4.North, WipeMode.Vanish);
                }
                catch (Exception e) { Log.Warning("[Studio Events] layout " + defName + ": " + k.thing.defName + " could not be placed: " + e.Message); }
            }
            foreach (var (cell, k) in later)
            {
                if (k.pawn == null) continue;
                for (int i = 0; i < Math.Max(1, k.pawnCount); i++)
                {
                    var faction = k.hostile ? (k.pawn.RaceProps.IsMechanoid ? Faction.OfMechanoids : k.pawn.RaceProps.Humanlike ? enemies : null) : null;
                    var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k.pawn, faction));
                    GenSpawn.Spawn(p, i == 0 ? cell : CellFinder.RandomClosewalkCellNear(cell, map, 2), map);
                    if (k.hostile && faction == null && p.RaceProps.Animal) p.mindState?.mentalStateHandler?.TryStartMentalState(MentalStateDefOf.ManhunterPermanent, null, true);
                    if (k.asleep && p.jobs != null) p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.LayDown, cell), JobCondition.InterruptForced);
                    made.Add(p);
                }
            }
            if (history != null)
            {
                var by = new Dictionary<char, List<IntVec3>>();
                foreach (var (cell, k) in later) if (k.thing == null || k.thing.passability != Traversability.Impassable) { if (!cell.Standable(map)) continue; if (!by.TryGetValue(k.key[0], out var l)) by[k.key[0]] = l = new List<IntVec3>(); l.Add(cell); }
                StudioRuins.Finish(this, map, center, by, enemies);
            }
            // humanlike enemies defend the place together
            var defenders = made.Where(p => p.Faction != null && p.Faction == enemies).ToList();
            if (defenders.Count > 0) LordMaker.MakeNewLord(enemies, new LordJob_DefendBase(enemies, center, 25000), map, defenders);
            if (Prefs.DevMode) Log.Message("[Studio Events] layout " + defName + " built at " + center + " (" + later.Count + " cells, " + made.Count + " creatures)");
            return made;
        }
    }

    /// <summary>Builds the painted place in the middle of a world place's map (a GenStepDef linked to the place's site part).</summary>
    public class GenStep_Layout : GenStep
    {
        public LayoutDef layout; public List<LayoutDef> layouts;     // several plans: one of them each time
        public float chance = 1f; public int away = -1;               // away >= 0: not in the middle, but somewhere at least so far from it (the colony's map)
        public override int SeedPart => 734102551;
        public override void Generate(Map map, GenStepParams parms)
        {
            var site = map.Parent as Site;
            var plan = layouts.NullOrEmpty() ? layout : layouts.RandomElement(); if (plan == null || !Rand.Chance(chance)) return;
            var at = map.Center; if (away >= 0 && !Place(map, plan, out at)) return;
            plan.Spawn(map, at, site?.Faction != null && site.Faction.HostileTo(Faction.OfPlayer) ? site.Faction : null);
        }

        // a place where it fits, on firm open ground, away from the middle
        bool Place(Map map, LayoutDef plan, out IntVec3 at)
        {
            var used = MapGenerator.GetOrGenerateVar<List<CellRect>>("UsedRects"); at = IntVec3.Invalid; int best = -1; int w = plan.Width, h = plan.Height;
            for (int t = 0; t < 300; t++)
            {
                var c = CellFinder.RandomCell(map); if (c.DistanceTo(map.Center) < away + Math.Max(w, h) / 2f) continue;
                var rect = CellRect.CenteredOn(c, w, h); if (rect.minX < 8 || rect.minZ < 8 || rect.maxX > map.Size.x - 9 || rect.maxZ > map.Size.z - 9 || used.Any(u => u.Overlaps(rect))) continue;
                int good = rect.Cells.Count(x => x.GetTerrain(map).affordances.Contains(TerrainAffordanceDefOf.Heavy) && x.GetRoof(map)?.isThickRoof != true); if (good > best) { best = good; at = c; if (good == rect.Area) break; }
            }
            if (best < w * h * 0.8f) return false;
            used.Add(CellRect.CenteredOn(at, w, h)); return true;
        }
    }

    /// <summary>"Build this place here": a painted place centred on the target (or where the rule happened).</summary>
    public class Action_SpawnLayout : EventAction
    {
        public LayoutDef layout;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map ?? t?.MapHeld ?? Find.AnyPlayerHomeMap;
            if (map == null || layout == null) return;
            var at = t != null && t.Spawned ? t.Position : c.cell.IsValid ? c.cell : map.Center;
            layout.Spawn(map, at);
        }
    }
}
