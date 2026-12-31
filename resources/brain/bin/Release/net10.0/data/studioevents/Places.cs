// Studio Events, part 15: PROCEDURAL PLACES on a map. GenStep_StudioPlace builds a StructureLayoutDef (rooms made by hand,
// placed and joined by the game's layout worker) at the size you choose - not "15-30 % of the map" like the game's ruins -,
// one or several, near the centre or anywhere, owned by a faction (or nobody / the hostile ancients), with defenders
// inside (insects, pirates…) who guard it. Works without Odyssey. Compiled with the other Studio Events files. MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using Verse;
using Verse.AI.Group;

namespace __NS__
{
    public enum PlaceOwner { Nobody, AncientsHostile, Insects, Faction, Player }

    public class StudioPlaceDefenders
    {
        public PawnKindDef kind;
        public IntRange count = new IntRange(2, 4);
        public PlaceOwner owner = PlaceOwner.Insects;
        public FactionDef faction;
    }

    // OUTDOOR PIECES around a place: a ring (sandbags, fences, barricades: with openings in the middle of each side and
    // random gaps), scattered things (torches, crates, barrels…), or camp spots (a campfire with bedrolls around it)
    public enum StudioOutdoorWay { Ring, Scatter, CampSpot }

    public class StudioPlaceOutdoor
    {
        public ThingDef thing;
        public ThingDef stuff;
        public StudioOutdoorWay way = StudioOutdoorWay.Scatter;
        public IntRange count = new IntRange(2, 4);
        public IntRange distance = new IntRange(2, 4);
        public float gaps = 0.1f;
        public bool openings = true;
        public ThingDef bed;              // camp spots: what lies around the fire (Bedroll by default)
        public IntRange beds = new IntRange(2, 3);
    }

    // LOOT on a room type: things worth a value you choose (by kinds: medicine, weapons…), spread over the room or in one
    // pile. Filled by the Studio's own placing steps (GenStep_StudioPlace, faction bases) after the rooms are built.
    public class ModExtension_StudioLoot : DefModExtension
    {
        public FloatRange value = new FloatRange(500f, 1000f);
        public IntRange count = new IntRange(2, 6);
        public List<ThingCategoryDef> categories;
        public List<ThingDef> things;
        public bool pile = false;
    }

    public static class StudioPlaces
    {
        // the loot of every room of a built structure whose room type has ModExtension_StudioLoot
        public static void Loot(Map map, LayoutStructureSketch sketch, Faction fac)
        {
            var rooms = sketch?.structureLayout?.Rooms;
            if (rooms == null) return;
            foreach (var room in rooms)
            {
                if (room.defs == null) continue;
                foreach (var def in room.defs)
                {
                    var ext = def.GetModExtension<ModExtension_StudioLoot>();
                    if (ext == null) continue;
                    var cells = room.rects.SelectMany(r => r.ContractedBy(1).Cells).Where(c => c.InBounds(map) && c.Standable(map) && c.GetFirstItem(map) == null).ToList();
                    if (cells.Count == 0) continue;
                    var things = Make(ext);
                    float total = 0f;
                    IntVec3 middle = cells.OrderBy(c => c.DistanceToSquared(room.rects[0].CenterCell)).First();
                    foreach (var t in things)
                    {
                        total += t.MarketValue * t.stackCount;
                        IntVec3 at = ext.pile ? middle : cells.RandomElement();
                        GenPlace.TryPlaceThing(t, at, map, ThingPlaceMode.Near);
                        if (fac != null && fac != Faction.OfPlayer && t.def.EverHaulable) t.SetForbidden(true, false);
                    }
                    if (Prefs.DevMode) Log.Message("[Studio Events] place loot in " + def.defName + ": " + things.Count + " things worth " + total.ToString("F0"));
                }
            }
        }

        // things worth ext.value in all (the game's market-value maker), from the kinds or the exact things chosen
        static List<Thing> Make(ModExtension_StudioLoot ext)
        {
            var filter = new ThingFilter();
            if (!ext.categories.NullOrEmpty()) foreach (var c in ext.categories) filter.SetAllow(c, true);
            if (!ext.things.NullOrEmpty()) foreach (var d in ext.things) filter.SetAllow(d, true);
            if (ext.categories.NullOrEmpty() && ext.things.NullOrEmpty()) filter.SetAllow(ThingCategoryDefOf.Root, true);
            var maker = new ThingSetMaker_MarketValue();
            var parms = new ThingSetMakerParams { filter = filter, totalMarketValueRange = ext.value, countRange = ext.count, qualityGenerator = QualityGenerator.Reward };
            try { return maker.Generate(parms); }
            catch (Exception e) { Log.Warning("[Studio Events] place loot: " + e.Message); return new List<Thing>(); }
        }

        // the outdoor pieces of one entry around rect
        public static void Outdoor(Map map, CellRect rect, StudioPlaceOutdoor o, Faction fac)
        {
            if (o.thing == null) return;
            var stuff = o.stuff ?? (o.thing.MadeFromStuff ? GenStuff.DefaultStuffFor(o.thing) : null);
            int placed = 0;
            if (o.way == StudioOutdoorWay.Ring)
            {
                var ring = rect.ExpandedBy(o.distance.RandomInRange);
                foreach (var c in ring.EdgeCells)
                {
                    // openings: 3 cells in the middle of each side stay free (the way in)
                    if (o.openings && (Math.Abs(c.x - ring.CenterCell.x) <= 1 && (c.z == ring.minZ || c.z == ring.maxZ) || Math.Abs(c.z - ring.CenterCell.z) <= 1 && (c.x == ring.minX || c.x == ring.maxX))) continue;
                    if (Rand.Chance(o.gaps)) continue;
                    if (TryPut(map, o.thing, stuff, c, Rot4.North, fac)) placed++;
                }
            }
            else
            {
                int n = o.count.RandomInRange;
                for (int i = 0; i < n; i++)
                {
                    if (!TryCell(map, rect, o.distance, o.way == StudioOutdoorWay.CampSpot ? 2 : 0, out var c)) continue;
                    var rot = o.thing.rotatable ? Rot4.Random : Rot4.North;
                    if (!TryPut(map, o.thing, stuff, c, rot, fac)) continue;
                    placed++;
                    if (o.way != StudioOutdoorWay.CampSpot) continue;
                    // bedrolls around the fire, heads towards it
                    var bed = o.bed ?? DefDatabase<ThingDef>.GetNamedSilentFail("Bedroll");
                    if (bed == null) continue;
                    var bedStuff = bed.MadeFromStuff ? GenStuff.DefaultStuffFor(bed) : null;
                    int nb = o.beds.RandomInRange;
                    var sides = new[] { Rot4.North, Rot4.East, Rot4.South, Rot4.West }.InRandomOrder().ToList();
                    for (int k = 0; k < nb && k < sides.Count; k++)
                    {
                        var dir = sides[k];
                        // a bed's head is its position; it lies away from the fire
                        TryPut(map, bed, bedStuff, c + dir.FacingCell * 2, dir.Opposite, fac);
                    }
                }
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] place outdoor: " + placed + " " + o.thing.defName + " (" + o.way + ")");
        }

        // a free cell at distance (min..max) from the rect, with "pad" free cells around it
        static bool TryCell(Map map, CellRect rect, IntRange distance, int pad, out IntVec3 cell)
        {
            var outer = rect.ExpandedBy(distance.max + pad);
            for (int t = 0; t < 80; t++)
            {
                var c = outer.RandomCell;
                if (!c.InBounds(map) || rect.ExpandedBy(Math.Max(0, distance.min - 1)).Contains(c)) continue;
                if (!CellRect.CenteredOn(c, pad).Cells.All(x => x.InBounds(map) && x.Standable(map) && x.GetEdifice(map) == null)) continue;
                cell = c; return true;
            }
            cell = IntVec3.Invalid; return false;
        }

        static bool TryPut(Map map, ThingDef def, ThingDef stuff, IntVec3 c, Rot4 rot, Faction fac)
        {
            var occ = GenAdj.OccupiedRect(c, rot, def.size);
            foreach (var x in occ)
            {
                if (!x.InBounds(map) || !x.Standable(map) || x.GetEdifice(map) != null || x.GetFirstItem(map) != null) return false;
                var ter = x.GetTerrain(map);
                if (ter.IsWater || def.terrainAffordanceNeeded != null && !ter.affordances.Contains(def.terrainAffordanceNeeded)) return false;
            }
            // trees and bushes in the way go
            foreach (var x in occ) foreach (var t in x.GetThingList(map).ToList()) if (t.def.category == ThingCategory.Plant) t.Destroy();
            var th = ThingMaker.MakeThing(def, stuff);
            if (fac != null && th.def.CanHaveFaction) th.SetFaction(fac);
            GenSpawn.Spawn(th, c, map, rot);
            return true;
        }
    }

    public class GenStep_StudioPlace : GenStep
    {
        public RimWorld.LayoutDef layoutDef;
        public IntRange width = new IntRange(26, 34);
        public IntRange height = new IntRange(26, 34);
        public IntRange count = IntRange.One;
        public bool nearCenter = false;
        public PlaceOwner owner = PlaceOwner.Nobody;
        public FactionDef faction;
        public List<StudioPlaceDefenders> defenders;
        public List<StudioPlaceOutdoor> outdoor;
        public override int SeedPart => 381245117;

        static Faction FactionFor(PlaceOwner o, FactionDef d)
        {
            switch (o)
            {
                case PlaceOwner.AncientsHostile: return Faction.OfAncientsHostile;
                case PlaceOwner.Insects: return Faction.OfInsects;
                case PlaceOwner.Player: return Faction.OfPlayer;
                case PlaceOwner.Faction: return d != null ? Find.FactionManager.FirstFactionOfDef(d) : null;
                default: return null;
            }
        }

        public override void Generate(Map map, GenStepParams parms)
        {
            if (layoutDef == null) return;
            int n = count.RandomInRange;
            for (int i = 0; i < n; i++)
            {
                int w = width.RandomInRange, h = height.RandomInRange;
                if (!TryFindRect(map, w, h, out var rect)) { Log.Warning("[Studio Events] place " + layoutDef.defName + ": no room for " + w + "x" + h + " on this map"); continue; }
                // clear what stands there (rocks, trees) so the rooms fit
                foreach (var c in rect.Cells) foreach (var t in c.GetThingList(map).ToList()) if (t.def.destroyable && !(t is Pawn) && (t.def.category == ThingCategory.Building || t.def.category == ThingCategory.Plant)) t.Destroy();
                var fac = FactionFor(owner, faction);
                var worker = layoutDef.Worker;
                var sketch = worker.GenerateStructureSketch(new StructureGenParams { size = new IntVec2(w, h), faction = fac });
                map.layoutStructureSketches.Add(sketch);
                worker.Spawn(sketch, map, rect.Min, null, null, true, false, fac);
                if (MapGenerator.TryGetVar<List<CellRect>>("UsedRects", out var used)) used.Add(rect.ExpandedBy(1));
                if (Prefs.DevMode) Log.Message("[Studio Events] place " + layoutDef.defName + " built " + w + "x" + h + " at " + rect.Min);
                StudioPlaces.Loot(map, sketch, fac);
                if (outdoor != null) foreach (var o in outdoor) StudioPlaces.Outdoor(map, rect, o, fac);
                if (defenders != null) foreach (var d in defenders) Defend(map, rect, d);
            }
        }

        static bool TryFindRect(Map map, int w, int h, out CellRect rect)
        {
            var bounds = map.BoundsRect(8);
            for (int strict = 0; strict < 2; strict++)
                for (int tries = 0; tries < 250; tries++)
                {
                    IntVec3 c = strict == 0 && tries < 120 ? CellFinder.RandomClosewalkCellNear(map.Center, map, 30) : CellFinder.RandomCell(map);
                    var cr = CellRect.CenteredOn(c, w / 2, h / 2);
                    var r = new CellRect(cr.minX, cr.minZ, w, h);
                    rect = r;
                    if (!bounds.Contains(r.Min) || !bounds.Contains(r.Max)) continue;
                    if (MapGenerator.TryGetVar<List<CellRect>>("UsedRects", out var used) && used.Any(u => u.Overlaps(r))) continue;
                    int bad = 0, limit = strict == 0 ? 0 : rect.Area / 10;
                    foreach (var cell in rect.Cells)
                    {
                        var ter = cell.GetTerrain(map);
                        if (ter.IsWater || !ter.affordances.Contains(TerrainAffordanceDefOf.Heavy) || cell.Roofed(map) && cell.GetRoof(map).isThickRoof) bad++;
                        if (bad > limit) break;
                    }
                    if (bad <= limit) return true;
                }
            rect = default;
            return false;
        }

        static void Defend(Map map, CellRect rect, StudioPlaceDefenders d)
        {
            if (d.kind == null) return;
            var fac = FactionFor(d.owner, d.faction);
            var pawns = new List<Pawn>();
            int n = d.count.RandomInRange;
            for (int i = 0; i < n; i++)
            {
                var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(d.kind, fac));
                if (!rect.Cells.Where(c => c.Standable(map)).TryRandomElement(out var at)) at = rect.CenterCell;
                GenSpawn.Spawn(p, at, map);
                pawns.Add(p);
            }
            if (fac != null && pawns.Count > 0) LordMaker.MakeNewLord(fac, new LordJob_DefendPoint(rect.CenterCell, rect.Width / 2f), map, pawns);
            if (Prefs.DevMode) Log.Message("[Studio Events] place defenders: " + n + " " + d.kind.defName + " (" + (fac?.Name ?? "nobody") + ")");
        }
    }
}

// FACTION BASES from a procedural place (P2): a faction with ModExtension_StudioFactionBase gets its bases built from your
// place (rooms, walls, loot rooms, outdoor pieces) instead of the game's BaseGen town, with its own people defending it
// (the settlement can be defeated as usual). The game's "Settlement" map step is given this class (a patch the Studio writes
// once a faction uses a place); it builds the normal base for every faction without the extension. Several Studio-made
// mods can do this at once: the extension's own mod builds its base (each mod compiles its own copy of this code).
namespace __NS__
{
    public class ModExtension_StudioFactionBase : DefModExtension
    {
        public GenStepDef place;          // a GenStepDef with GenStep_StudioPlace (its layout, size and outdoor pieces)
        public bool pawns = true;         // the faction's people defend it (its "Settlement" pawn groups)
        public bool loot = true;          // and the faction's usual stockpile loot, besides your loot rooms
        public string only;               // only this faction (factions made from it - Pirate's bands - keep the game's bases)
        public float weight = 1f;         // several places for one faction: each base picks one at random (higher = more often)
        public IntRange width = IntRange.Zero, height = IntRange.Zero;   // this faction's size (0 = the place's own size)
    }

    public class GenStep_StudioSettlement : RimWorld.GenStep_Settlement
    {
        protected override void ScatterAt(IntVec3 c, Map map, GenStepParams parms, int stackCount = 1)
        {
            var fac = overrideFaction ?? (map.ParentFaction != null && map.ParentFaction != Faction.OfPlayer ? map.ParentFaction : null);
            // every Studio place given to this faction (by any Studio mod), in a random order weighted by their chance
            foreach (var ext in Choices(fac))
            {
                try
                {
                    var t = ext.GetType().Assembly.GetType(ext.GetType().Namespace + ".StudioFactionBases");
                    var m = t?.GetMethod("Build");
                    if (m != null && (bool)m.Invoke(null, new object[] { map, c, fac, ext, generatePawns })) return;
                }
                catch (Exception e) { Log.Warning("[Studio Events] faction base of " + fac.Name + ": " + (e.InnerException ?? e).Message + " - the game's base is built instead"); }
            }
            base.ScatterAt(c, map, parms, stackCount);
        }
        static object F(object o, string n) => o.GetType().GetField(n)?.GetValue(o);
        /// <summary>The faction's Studio places that apply to it, the first one picked at random by weight (the rest follow as fall-backs).</summary>
        public static List<DefModExtension> Choices(Faction fac)
        {
            var l = fac?.def.modExtensions?.Where(e => e.GetType().Name == "ModExtension_StudioFactionBase" && (F(e, "only") is not string o || o.Length == 0 || o == fac.def.defName)).ToList();
            if (l == null || l.Count < 2) return l ?? new List<DefModExtension>();
            // weighted random order: key = u^(1/w)
            return l.OrderByDescending(e => UnityEngine.Mathf.Pow(Rand.Value, 1f / UnityEngine.Mathf.Max(0.01f, F(e, "weight") is float w ? w : 1f))).ToList();
        }
    }

    public static class StudioFactionBases
    {
        public static bool Build(Map map, IntVec3 c, Faction fac, DefModExtension e, bool generatePawns)
        {
            var ext = e as ModExtension_StudioFactionBase;
            var gs = ext?.place?.genStep as GenStep_StudioPlace;
            if (gs?.layoutDef == null) return false;
            if (!ext.only.NullOrEmpty() && ext.only != fac.def.defName) return false;
            int w = ext.width.max > 0 ? ext.width.RandomInRange : gs.width.RandomInRange, h = ext.height.max > 0 ? ext.height.RandomInRange : gs.height.RandomInRange;
            var rect = new CellRect(c.x - w / 2, c.z - h / 2, w, h);
            rect.ClipInsideMap(map);
            foreach (var cell in rect.Cells) foreach (var t in cell.GetThingList(map).ToList()) if (t.def.destroyable && !(t is Pawn) && (t.def.category == ThingCategory.Building || t.def.category == ThingCategory.Plant)) t.Destroy();
            var worker = gs.layoutDef.Worker;
            var sketch = worker.GenerateStructureSketch(new StructureGenParams { size = new IntVec2(rect.Width, rect.Height), faction = fac });
            map.layoutStructureSketches.Add(sketch);
            worker.Spawn(sketch, map, rect.Min, null, null, true, false, fac);
            MapGenerator.SetVar("SettlementRect", rect);
            if (MapGenerator.TryGetVar<List<CellRect>>("UsedRects", out var used)) used.Add(rect.ExpandedBy(1));
            StudioPlaces.Loot(map, sketch, fac);
            if (gs.outdoor != null) foreach (var o in gs.outdoor) StudioPlaces.Outdoor(map, rect, o, fac);
            int people = 0;
            if (ext.pawns && generatePawns)
            {
                var lord = LordMaker.MakeNewLord(fac, new LordJob_DefendBase(fac, rect.CenterCell, 25000), map);
                MapGenUtility.GeneratePawns(map, rect, fac, lord, PawnGroupKindDefOf.Settlement);
                people = lord.ownedPawns.Count;
            }
            if (ext.loot && fac.def.settlementLootMaker != null) MapGenUtility.GenerateLoot(map, rect, fac.def.settlementLootMaker, null, null, fac);
            if (Prefs.DevMode) Log.Message("[Studio Events] faction base of " + fac.Name + " built from " + gs.layoutDef.defName + " " + rect.Width + "x" + rect.Height + " with " + people + " defenders");
            return true;
        }
    }
}

namespace __NS__
{
    // self test (StudioSelfTest.txt): a base of a faction that uses a place is generated like a caravan arriving there; the
    // log tells what was built and who defends it; then the map is removed again
    public class GameComponent_StudioFactionBases : GameComponent
    {
        public GameComponent_StudioFactionBases(Game game) { }
        int testAt = -1;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            testAt = SelfTest.On ? Find.TickManager.TicksGame + 600 : -1;
        }
        public override void GameComponentTick()
        {
            if (testAt < 0 || Find.TickManager.TicksGame < testAt) return;
            testAt = -1;
            // names: a few from the game's lists a Studio mod may add to (towns, gravships) and every faction's own name
            foreach (var n in new[] { "NamerSettlementOutlander", "NamerGravship", "NamerArtWeaponMelee" })
            {
                var rp = DefDatabase<RulePackDef>.GetNamedSilentFail(n);
                if (rp == null) continue;
                try { Log.Message("[Studio Events] self test: names from " + n + ": " + string.Join(" | ", Enumerable.Range(0, 6).Select(i => NameGenerator.GenerateName(rp, (Predicate<string>)null, false, n.StartsWith("NamerArt") ? "r_art_name" : "r_name")))); }
                catch (Exception e) { Log.Warning("[Studio Events] self test: names from " + n + " failed: " + e.Message); }
            }
            // several places for one faction: how 20 bases would be picked
            foreach (var fd in DefDatabase<FactionDef>.AllDefsListForReading.Where(f => f.modExtensions != null && f.modExtensions.Count(e => e is ModExtension_StudioFactionBase) > 1))
            {
                var fac = Find.FactionManager.FirstFactionOfDef(fd);
                if (fac == null) continue;
                var picks = Enumerable.Range(0, 20).Select(i => GenStep_StudioSettlement.Choices(fac).FirstOrDefault() as ModExtension_StudioFactionBase).Where(e => e != null).GroupBy(e => e.place?.defName).Select(g => g.Key + " x" + g.Count());
                Log.Message("[Studio Events] self test: base picks for " + fd.defName + ": " + string.Join(", ", picks));
            }
            Log.Message("[Studio Events] self test: settlements: " + string.Join(" | ", Find.WorldObjects.Settlements.Where(x => x.Faction != Faction.OfPlayer).Take(12).Select(x => x.Label + " (" + x.Faction?.def.defName + ")")));
            if (!DefDatabase<FactionDef>.AllDefsListForReading.Any(f => f.HasModExtension<ModExtension_StudioFactionBase>())) return;
            var s = Find.WorldObjects.Settlements.FirstOrDefault(x => x.Faction != null && x.Faction != Faction.OfPlayer && x.Faction.def.GetModExtension<ModExtension_StudioFactionBase>() is ModExtension_StudioFactionBase e0 && (e0.only.NullOrEmpty() || e0.only == x.Faction.def.defName) && !x.HasMap);
            if (s == null) { Log.Message("[Studio Events] self test: faction base - no settlement of a faction with a Studio base on this world"); return; }
            try
            {
                var map = GetOrGenerateMapUtility.GetOrGenerateMap(s.Tile, Find.World.info.initialMapSize, null);
                var mine = map.listerThings.AllThings.Where(t => t.Faction == s.Faction).ToList();
                int walls = mine.Count(t => t.def.IsEdifice() && t.def.building != null && t.def.building.isNaturalRock == false && t.def.passability == Traversability.Impassable);
                int pawns = map.mapPawns.SpawnedPawnsInFaction(s.Faction).Count;
                var outdoor = map.listerThings.AllThings.Where(t => t.def.defName == "Sandbags" || t.def.defName == "Campfire" || t.def.defName == "TorchLamp" || t.def.defName == "Bedroll").GroupBy(t => t.def.defName).Select(g => g.Key + " x" + g.Count());
                Log.Message("[Studio Events] self test: faction base of " + s.Faction.Name + " (" + s.Faction.def.defName + "): " + map.layoutStructureSketches.Count + " Studio structure(s), " + walls + " walls/buildings of theirs, " + pawns + " defenders, outdoor: " + string.Join(", ", outdoor));
                Current.Game.DeinitAndRemoveMap(map, false);
            }
            catch (Exception e) { Log.Error("[Studio Events] self test: faction base failed: " + e); }
        }
    }
}
