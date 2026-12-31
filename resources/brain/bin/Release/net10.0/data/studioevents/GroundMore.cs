// Studio Events, part 34: MORE GROUND (Z3) - map steps a biome (or any map) can have, and weather that does something.
//  - GenStep_StudioCaves (order 21, after the game's own caves): caves with a shape - Tunnels (the game's own digger with
//    your numbers), Rooms (round chambers joined by corridors), Maze, Spiral, Halls (straight galleries) - how many, how
//    wide, open to the outside or hidden, their own floor (GenStep_StudioCaveFloors, order 222) and things inside.
//  - GenStep_StudioVeins (order 205, after the rock): your ores, each with its own shape (Lump, Vein = a winding line,
//    Ring = around the caves, Dust = single blocks), how many and how big; the game's own ore can stay, go down or go.
//  - GenStep_StudioRuins (order 751): broken houses, circles of stones, temples with columns, walls - with their
//    material, floor, how broken they are and what is left inside.
//  - ModExtension_StudioWeather on a WeatherDef + GameComponent_StudioWeather: whoever is under the open sky gets a hediff,
//    damage, or the plants wither.
// The Studio adds the steps and the weather to the biomes you choose with a patch. Compiled with the other files. MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.Noise;

namespace __NS__
{
    public enum StudioCaveShape { Tunnels, Rooms, Maze, Spiral, Halls }

    public class StudioScatterThing
    {
        public ThingDef thing;
        public ThingDef stuff;
        public IntRange count = new IntRange(3, 6);    // how many on the whole map
        public IntRange stack = IntRange.One;
    }

    public class GenStep_StudioCaves : GenStep
    {
        public StudioCaveShape shape = StudioCaveShape.Rooms;
        public IntRange count = new IntRange(8, 14);       // rooms, spirals, halls; tunnels: how many per mountain
        public FloatRange size = new FloatRange(3f, 6f);   // rooms: radius; tunnels, maze, halls, spiral: width
        public float corridor = 2f;                        // rooms: width of the corridors between them (0 = none)
        public float winding = 8f;                         // tunnels: how much they turn; spiral: space between its turns
        public float branches = 0.1f;                      // tunnels: chance to split
        public bool open = true;                           // joined to the outside
        public TerrainDef floor;                           // empty: the rock's own floor
        public float floorChance = 1f;                     // part of the floor that gets it (patches)
        public List<StudioScatterThing> things = new List<StudioScatterThing>();
        public override int SeedPart => 552370119;
        public static int carved;
        HashSet<IntVec3> mine = new HashSet<IntVec3>();

        static bool Rock(IntVec3 c, Map map) => c.InBounds(map) && MapGenerator.Elevation[c] > 0.7f;

        void Carve(Map map, Vector3 at, float width)
        {
            var c0 = at.ToIntVec3(); int n = GenRadial.NumCellsInRadius(Mathf.Clamp(width / 2f, 0.6f, 30f));
            var caves = MapGenerator.Caves;
            for (int i = 0; i < n; i++)
            {
                var c = c0 + GenRadial.RadialPattern[i];
                if (!Rock(c, map)) continue;
                caves[c] = Mathf.Max(caves[c], Mathf.Max(1f, width)); mine.Add(c);
            }
        }
        // a corridor that bends a little (bend 0 = straight)
        void Path(Map map, IntVec3 a, IntVec3 b, float width, float bend)
        {
            var from = a.ToVector3Shifted(); var to = b.ToVector3Shifted(); float len = (to - from).magnitude; if (len < 0.5f) return;
            var dir = (to - from) / len; var side = new Vector3(-dir.z, 0f, dir.x); float amp = Mathf.Min(len * 0.15f, 6f) * bend, ph = Rand.Range(0f, 6.28f);
            for (float d = 0f; d <= len; d += 0.6f) Carve(map, from + dir * d + side * (Mathf.Sin(ph + d / len * 7f) * amp * Mathf.Sin(d / len * Mathf.PI)), width);
        }
        // the closest cell that is not rock, looked for in circles
        static bool Outside(Map map, IntVec3 c, out IntVec3 outside)
        {
            for (int r = 2; r < 90; r += 2) for (int k = 0; k < 24; k++)
            {
                var v = c + (Vector3Utility.FromAngleFlat(k * 15f) * r).ToIntVec3();
                if (v.InBounds(map) && !Rock(v, map)) { outside = v; return true; }
            }
            outside = IntVec3.Invalid; return false;
        }

        public override void Generate(Map map, GenStepParams parms)
        {
            if (map.TileInfo.WaterCovered || MapGenerator.Elevation == null) return;
            mine = new HashSet<IntVec3>();
            var rock = map.AllCells.Where(c => Rock(c, map)).ToList();
            if (rock.Count < 60) { if (Prefs.DevMode) Log.Message("[Studio Events] caves " + def?.defName + ": this map has almost no mountain (" + rock.Count + " cells)"); return; }
            int n = count.RandomInRange;
            switch (shape)
            {
                case StudioCaveShape.Tunnels: Tunnels(map, n); break;
                case StudioCaveShape.Rooms: Rooms(map, rock, n); break;
                case StudioCaveShape.Maze: Maze(map); break;
                case StudioCaveShape.Spiral: for (int i = 0; i < n; i++) Spiral(map, rock.RandomElement()); break;
                case StudioCaveShape.Halls: for (int i = 0; i < n; i++) Hall(map, rock.RandomElement(), i % 2 == 0); break;
            }
            carved += mine.Count;
            if (!MapGenerator.TryGetVar<List<KeyValuePair<GenStep_StudioCaves, HashSet<IntVec3>>>>("StudioCaves", out var all)) { all = new List<KeyValuePair<GenStep_StudioCaves, HashSet<IntVec3>>>(); MapGenerator.SetVar("StudioCaves", all); }
            all.Add(new KeyValuePair<GenStep_StudioCaves, HashSet<IntVec3>>(this, mine));
            if (Prefs.DevMode) Log.Message("[Studio Events] caves " + def?.defName + " (" + shape + "): " + mine.Count + " cells carved in " + rock.Count + " of rock");
        }

        void Tunnels(Map map, int n)
        {
            var before = new HashSet<IntVec3>(map.AllCells.Where(c => MapGenerator.Caves[c] > 0f));
            var p = MapGenCavesUtility.CaveGenParms.Default;
            // the game digs a random number up to the most; the "per 10,000 cells" is set high so the most decides
            p.openTunnelsPer10k = open ? 200f : 0f; p.maxOpenTunnelsPerRockGroup = open ? Mathf.Max(1, n) : 0;
            p.closedTunnelsPer10k = open ? 0f : 200f; p.maxClosedTunnelsPerRockGroup = open ? 0 : Mathf.Max(1, n);
            p.directionChangeSpeed = winding; p.branchChance = branches; p.minTunnelWidth = Mathf.Max(1f, Mathf.Min(size.min * 0.5f, 1.4f)); p.minRocksToGenerateAnyTunnel = 150;
            p.tunnelsWidthPerRockCount = new SimpleCurve { new CurvePoint(100f, size.min), new CurvePoint(3000f, size.max) };
            var dirNoise = new Perlin(0.00205, 2.0, 0.5, 4, Rand.Int, QualityMode.Medium);
            MapGenCavesUtility.GenerateCaves(map, new BoolGrid(map), new List<IntVec3>(), dirNoise, p, c => Rock(c, map));
            foreach (var c in map.AllCells) if (MapGenerator.Caves[c] > 0f && !before.Contains(c)) mine.Add(c);
        }

        void Rooms(Map map, List<IntVec3> rock, int n)
        {
            var spots = new List<IntVec3>(); var noise = new Perlin(0.18, 2.0, 0.5, 3, Rand.Int, QualityMode.Medium);
            for (int i = 0; i < n * 30 && spots.Count < n; i++)
            {
                var c = rock.RandomElement(); float r = size.RandomInRange; int ri = Mathf.CeilToInt(r);
                if (spots.Any(s => s.DistanceTo(c) < size.max * 2f + 2f)) continue;
                // inside the mountain, not on its edge
                if (!Rock(c + new IntVec3(ri, 0, 0), map) || !Rock(c - new IntVec3(ri, 0, 0), map) || !Rock(c + new IntVec3(0, 0, ri), map) || !Rock(c - new IntVec3(0, 0, ri), map)) continue;
                spots.Add(c);
                foreach (var x in GenRadial.RadialCellsAround(c, Mathf.Min(50f, r * 1.4f), true))
                    if (Rock(x, map) && x.DistanceTo(c) < r * (1f + 0.35f * (float)noise.GetValue(x))) { MapGenerator.Caves[x] = Mathf.Max(MapGenerator.Caves[x], r); mine.Add(x); }
            }
            if (corridor <= 0f || spots.Count == 0) return;
            // each room to the closest one already joined (a tree: everything can be reached)
            var joined = new List<IntVec3> { spots[0] };
            foreach (var s in spots.Skip(1).OrderBy(s => s.DistanceTo(spots[0]))) { var to = joined.OrderBy(j => j.DistanceTo(s)).First(); if (to.DistanceTo(s) < 70f) Path(map, s, to, corridor, 1f); joined.Add(s); }
            if (open) { int doors = Mathf.Max(1, spots.Count / 6); foreach (var s in spots.InRandomOrder().Take(doors).ToList()) if (Outside(map, s, out var o)) Path(map, s, o, corridor, 0.6f); }
        }

        void Maze(Map map)
        {
            int w = Mathf.Max(1, Mathf.RoundToInt(size.Average)), step = w + 2;           // a corridor and its wall
            int nx = (map.Size.x - 6) / step, nz = (map.Size.z - 6) / step; var seen = new bool[nx, nz];
            IntVec3 Mid(int x, int z) => new IntVec3(3 + x * step + w / 2, 0, 3 + z * step + w / 2);
            bool Ok(int x, int z) => x >= 0 && z >= 0 && x < nx && z < nz && !seen[x, z] && Rock(Mid(x, z), map);
            void Cell(int x, int z) => Block(map, new IntVec3(3 + x * step, 0, 3 + z * step), w, w);
            var starts = new List<IntVec2>(); for (int x = 0; x < nx; x++) for (int z = 0; z < nz; z++) starts.Add(new IntVec2(x, z));
            foreach (var s in starts.InRandomOrder().ToList())
            {
                if (!Ok(s.x, s.z)) continue;
                var stack = new Stack<IntVec2>(); stack.Push(s); seen[s.x, s.z] = true; Cell(s.x, s.z); int made = 1;
                while (stack.Count > 0)
                {
                    var c = stack.Peek();
                    var next = new[] { new IntVec2(1, 0), new IntVec2(-1, 0), new IntVec2(0, 1), new IntVec2(0, -1) }.Where(d => Ok(c.x + d.x, c.z + d.z)).ToList();
                    if (next.Count == 0) { stack.Pop(); continue; }
                    var d0 = next.RandomElement(); var q = new IntVec2(c.x + d0.x, c.z + d0.z);
                    seen[q.x, q.z] = true; Cell(q.x, q.z); made++;
                    // the wall between the two
                    var a = new IntVec3(3 + Mathf.Min(c.x, q.x) * step + (d0.x != 0 ? w : 0), 0, 3 + Mathf.Min(c.z, q.z) * step + (d0.z != 0 ? w : 0));
                    Block(map, a, d0.x != 0 ? 2 : w, d0.z != 0 ? 2 : w);
                    stack.Push(q);
                }
                if (open && made > 4) { var c = Mid(s.x, s.z); if (Outside(map, c, out var o)) Path(map, c, o, w, 0f); }
            }
        }
        void Block(Map map, IntVec3 min, int w, int h)
        {
            for (int x = 0; x < w; x++) for (int z = 0; z < h; z++) { var c = min + new IntVec3(x, 0, z); if (!Rock(c, map)) continue; MapGenerator.Caves[c] = Mathf.Max(MapGenerator.Caves[c], w); mine.Add(c); }
        }

        void Spiral(Map map, IntVec3 c)
        {
            float w = size.RandomInRange, gap = Mathf.Max(w + 1.5f, winding), a = Rand.Range(0f, 6.28f), sign = Rand.Bool ? 1f : -1f; var mid = c.ToVector3Shifted(); var last = mid;
            Carve(map, mid, w * 1.8f);
            for (float t = 0f; t < 6.28f * 4f;)
            {
                float r = gap * t / 6.28f; var v = mid + new Vector3(Mathf.Cos(a + t * sign) * r, 0f, Mathf.Sin(a + t * sign) * r);
                if (!v.ToIntVec3().InBounds(map)) break;
                last = v; Carve(map, v, w); t += 0.6f / Mathf.Max(1f, r);
            }
            if (open && Rock(last.ToIntVec3(), map) && Outside(map, last.ToIntVec3(), out var o)) Path(map, last.ToIntVec3(), o, w, 0.4f);
        }

        void Hall(Map map, IntVec3 c, bool across)
        {
            int wi = Mathf.Max(1, Mathf.RoundToInt(size.RandomInRange)), len = Rand.Range(18, 46); var d = across ? new IntVec3(1, 0, 0) : new IntVec3(0, 0, 1); var side = across ? new IntVec3(0, 0, 1) : new IntVec3(1, 0, 0);
            var a = c - d * (len / 2);
            Block(map, a - side * (wi / 2), across ? len : wi, across ? wi : len);
            // side rooms every few steps
            for (int i = 6; i < len - 4; i += Rand.Range(7, 12)) { int s = Rand.Range(3, 6); Block(map, a + d * i + side * (Rand.Bool ? wi - wi / 2 : -wi / 2 - s), s, s); }
            if (open && Outside(map, a, out var o)) Path(map, a, o, wi, 0f);
        }
    }

    /// <summary>After the game chose the ground: the caves' own floors and the things inside them.</summary>
    public class GenStep_StudioCaveFloors : GenStep
    {
        public override int SeedPart => 552370120;
        public override void Generate(Map map, GenStepParams parms)
        {
            if (!MapGenerator.TryGetVar<List<KeyValuePair<GenStep_StudioCaves, HashSet<IntVec3>>>>("StudioCaves", out var all)) return;
            foreach (var kv in all)
            {
                var g = kv.Key; var cells = kv.Value.Where(c => c.InBounds(map) && c.GetEdifice(map) == null && !c.GetTerrain(map).IsWater).ToList();
                if (g.floor != null)
                {
                    var noise = new Perlin(0.12, 2.0, 0.5, 3, Rand.Int, QualityMode.Medium);
                    foreach (var c in cells) if (g.floorChance >= 1f || (float)noise.GetValue(c) * 0.5f + 0.5f < g.floorChance) map.terrainGrid.SetTerrain(c, g.floor);
                }
                int put = 0;
                foreach (var s in g.things ?? new List<StudioScatterThing>()) put += StudioScatter.Put(map, s, cells);
                if (Prefs.DevMode) Log.Message("[Studio Events] cave floors of " + g.def?.defName + ": " + cells.Count + " cells, " + put + " things");
            }
            all.Clear();
        }
    }

    public static class StudioScatter
    {
        /// <summary>Puts a thing on some of these cells; plants already grown.</summary>
        public static int Put(Map map, StudioScatterThing s, List<IntVec3> cells)
        {
            if (s?.thing == null || cells.Count == 0) return 0;
            int n = s.count.RandomInRange, put = 0;
            for (int t = 0; t < n * 12 && put < n; t++)
            {
                var c = cells.RandomElement();
                if (!c.InBounds(map) || !c.Standable(map) || c.GetEdifice(map) != null || c.GetFirstItem(map) != null || c.GetPlant(map) != null) continue;
                if (s.thing.size != IntVec2.One && !GenAdj.OccupiedRect(c, Rot4.North, s.thing.size).Cells.All(x => x.InBounds(map) && x.Standable(map))) continue;
                var th = ThingMaker.MakeThing(s.thing, s.thing.MadeFromStuff ? s.stuff ?? GenStuff.DefaultStuffFor(s.thing) : null);
                th.stackCount = Mathf.Clamp(s.stack.RandomInRange, 1, Mathf.Max(1, s.thing.stackLimit));
                if (th is Plant p) p.Growth = Rand.Range(0.4f, 1f);
                GenSpawn.Spawn(th, c, map); put++;
            }
            return put;
        }
    }

    // ---- ore veins ----
    public enum StudioVeinShape { Lump, Vein, Ring, Dust }

    public class StudioVein
    {
        public ThingDef ore;                               // the rock block (MineableSteel, or your own)
        public StudioVeinShape shape = StudioVeinShape.Vein;
        public IntRange count = new IntRange(3, 6);        // veins on a 250 x 250 map (other sizes: in proportion)
        public IntRange size = new IntRange(20, 40);       // blocks in each
        public float width = 1.5f;                         // veins: how thick
    }

    public class GenStep_StudioVeins : GenStep
    {
        public List<StudioVein> veins = new List<StudioVein>();
        public float gameOres = 1f;                        // the game's own ore: 1 = as always, 0.5 = half, 0 = none
        public override int SeedPart => 552370121;
        static bool Plain(IntVec3 c, Map map) { var e = c.InBounds(map) ? c.GetEdifice(map) : null; return e?.def.building != null && e.def.building.isNaturalRock && !e.def.building.isResourceRock; }
        static bool ByCave(IntVec3 c, Map map) => GenAdj.CardinalDirections.Any(d => (c + d).InBounds(map) && MapGenerator.Caves[c + d] > 0f);

        public override void Generate(Map map, GenStepParams parms)
        {
            if (map.TileInfo.WaterCovered) return;
            map.regionAndRoomUpdater.Enabled = false;
            try
            {
                int taken = 0;
                if (gameOres < 1f)
                {
                    // whole lumps go (not single blocks), and become the rock around them
                    var seen = new HashSet<IntVec3>();
                    foreach (var c in map.AllCells)
                    {
                        var e = c.GetEdifice(map); if (e?.def.building?.isResourceRock != true || seen.Contains(c)) continue;
                        var lump = new List<IntVec3>(); var q = new Queue<IntVec3>(); q.Enqueue(c); seen.Add(c);
                        while (q.Count > 0) { var x = q.Dequeue(); lump.Add(x); foreach (var d in GenAdj.AdjacentCells) { var y = x + d; if (y.InBounds(map) && !seen.Contains(y) && y.GetEdifice(map)?.def == e.def) { seen.Add(y); q.Enqueue(y); } } }
                        if (Rand.Chance(gameOres)) continue;
                        foreach (var x in lump) { GenSpawn.Spawn(GenStep_RocksFromGrid.RockDefAt(x), x, map); taken++; }
                    }
                }
                var rock = map.AllCells.Where(c => Plain(c, map)).ToList(); var made = new Dictionary<string, int>();
                float scale = map.Area / 62500f;
                foreach (var v in veins ?? new List<StudioVein>())
                {
                    if (v.ore == null || rock.Count == 0) continue;
                    int n = GenMath.RoundRandom(v.count.RandomInRange * scale), blocks = 0;
                    var from = v.shape == StudioVeinShape.Ring ? rock.Where(c => ByCave(c, map)).ToList() : rock;
                    for (int i = 0; i < n && from.Count > 0; i++) blocks += One(map, v, from.RandomElement(), v.size.RandomInRange);
                    made[v.ore.defName] = (made.TryGetValue(v.ore.defName, out int b) ? b : 0) + blocks;
                }
                if (Prefs.DevMode) Log.Message("[Studio Events] ore veins " + def?.defName + ": " + string.Join(", ", made.Select(k => k.Key + " " + k.Value)) + " blocks" + (gameOres < 1f ? "; " + taken + " blocks of the game's ore taken away" : ""));
            }
            finally { map.regionAndRoomUpdater.Enabled = true; }
        }

        static int One(Map map, StudioVein v, IntVec3 start, int want)
        {
            int done = 0;
            void Set(IntVec3 c) { if (done < want && Plain(c, map)) { GenSpawn.Spawn(v.ore, c, map); done++; } }
            switch (v.shape)
            {
                case StudioVeinShape.Lump: foreach (var c in GridShapeMaker.IrregularLump(start, map, want).ToList()) Set(c); break;
                case StudioVeinShape.Dust: for (int i = 0; i < want * 6 && done < want; i++) Set(start + GenRadial.RadialPattern[Rand.Range(0, Mathf.Min(GenRadial.RadialPattern.Length - 1, want * 8))]); break;
                case StudioVeinShape.Ring:
                {
                    // along the cave wall, from block to block
                    var q = new Queue<IntVec3>(); var seen = new HashSet<IntVec3> { start }; q.Enqueue(start);
                    while (q.Count > 0 && done < want)
                    {
                        var c = q.Dequeue(); Set(c);
                        foreach (var d in GenAdj.AdjacentCells.InRandomOrder().ToList()) { var x = c + d; if (seen.Contains(x) || !Plain(x, map) || !ByCave(x, map)) continue; seen.Add(x); q.Enqueue(x); }
                    }
                    break;
                }
                default:
                {
                    float dir = Rand.Range(0f, 360f); var at = start.ToVector3Shifted(); int guard = 0, r = GenRadial.NumCellsInRadius(Mathf.Max(0.5f, v.width / 2f));
                    while (done < want && guard++ < want * 6)
                    {
                        for (int i = 0; i < r; i++) Set(at.ToIntVec3() + GenRadial.RadialPattern[i]);
                        dir += Rand.Range(-22f, 22f); at += Vector3Utility.FromAngleFlat(dir) * 0.8f;
                        if (!at.ToIntVec3().InBounds(map)) { dir += 180f; at = start.ToVector3Shifted(); }
                    }
                    break;
                }
            }
            return done;
        }
    }

    // ---- ruins ----
    public enum StudioRuinShape { House, StoneCircle, Temple, Walls }

    public class GenStep_StudioRuins : GenStep
    {
        public List<StudioRuinShape> shapes = new List<StudioRuinShape>();   // empty: all of them
        public IntRange count = new IntRange(3, 6);        // on a 250 x 250 map
        public IntRange size = new IntRange(7, 15);
        public ThingDef material;                          // empty: the stone of the map
        public TerrainDef floor;                           // empty: the tiles of that stone
        public float broken = 0.4f;                        // part of the walls and floor that is gone
        public List<StudioScatterThing> things = new List<StudioScatterThing>();  // left inside (counted for each ruin)
        public PawnKindDef guards;
        public IntRange guardCount = new IntRange(1, 3);
        public float guardChance = 0.3f;
        public override int SeedPart => 552370122;

        public override void Generate(Map map, GenStepParams parms)
        {
            if (map.TileInfo.WaterCovered) return;
            var used = MapGenerator.GetOrGenerateVar<List<CellRect>>("UsedRects"); int made = 0, left = 0;
            int n = Mathf.Max(1, GenMath.RoundRandom(count.RandomInRange * map.Area / 62500f));
            var list = shapes.NullOrEmpty() ? Enum.GetValues(typeof(StudioRuinShape)).Cast<StudioRuinShape>().ToList() : shapes;
            for (int i = 0; i < n; i++)
            {
                int w = size.RandomInRange, h = size.RandomInRange; var shape = list.RandomElement(); if (shape == StudioRuinShape.StoneCircle) h = w;
                CellRect rect = default; bool found = false;
                for (int t = 0; t < 200 && !found; t++)
                {
                    var c = CellFinder.RandomCell(map); rect = new CellRect(c.x, c.z, w, h);
                    if (rect.minX < 6 || rect.minZ < 6 || rect.maxX > map.Size.x - 7 || rect.maxZ > map.Size.z - 7) continue;
                    var r = rect.ExpandedBy(2); if (used.Any(u => u.Overlaps(r))) continue;
                    found = rect.Cells.All(x => x.GetTerrain(map).affordances.Contains(TerrainAffordanceDefOf.Heavy) && x.GetEdifice(map) == null && !x.Roofed(map));
                }
                if (!found) continue;
                var stone = material ?? Stone(map); var ground = floor ?? DefDatabase<TerrainDef>.GetNamedSilentFail("Tile" + (stone?.defName ?? "").Replace("Blocks", "")) ?? TerrainDefOf.Concrete;
                Build(map, rect, shape, stone, ground); used.Add(rect); made++;
                var inside = rect.ContractedBy(1).Cells.Where(c => c.Standable(map)).ToList();
                foreach (var s in things ?? new List<StudioScatterThing>()) left += StudioScatter.Put(map, s, inside);
                if (guards != null && inside.Count > 0 && Rand.Chance(guardChance))
                {
                    var fac = guards.RaceProps.Humanlike ? Faction.OfAncientsHostile : guards.RaceProps.Insect ? Faction.OfInsects : guards.RaceProps.IsMechanoid ? Faction.OfMechanoids : null;
                    for (int k = guardCount.RandomInRange; k > 0; k--) GenSpawn.Spawn(PawnGenerator.GeneratePawn(new PawnGenerationRequest(guards, fac)), inside.RandomElement(), map);
                }
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] ruins " + def?.defName + ": " + made + " of " + n + " built, " + left + " things inside");
        }

        // the blocks of one of this map's own stones
        static ThingDef Stone(Map map)
        {
            var rock = Find.World.NaturalRockTypesIn(map.Tile).RandomElementWithFallback();
            return rock?.building?.mineableThing?.butcherProducts?.FirstOrDefault()?.thingDef ?? DefDatabase<ThingDef>.GetNamed("BlocksGranite");
        }

        void Build(Map map, CellRect r, StudioRuinShape shape, ThingDef stone, TerrainDef ground)
        {
            var wall = ThingDefOf.Wall; var column = DefDatabase<ThingDef>.GetNamedSilentFail("Column") ?? wall;
            float keep = 1f - Mathf.Clamp01(broken);
            // one side falls more than the others: it looks like something happened to it
            var hit = r.EdgeCells.RandomElement(); float far = Mathf.Max(4f, Mathf.Max(r.Width, r.Height));
            bool Stands(IntVec3 c) => Rand.Chance(Mathf.Clamp01(keep * (0.45f + c.DistanceTo(hit) / far)));
            void Put(ThingDef d, IntVec3 c)
            {
                if (!c.InBounds(map) || c.GetEdifice(map) != null) return;
                foreach (var t in c.GetThingList(map).ToList()) if (t.def.category == ThingCategory.Plant) t.Destroy();
                var th = ThingMaker.MakeThing(d, d.MadeFromStuff ? stone : null); th.HitPoints = Mathf.Max(1, Mathf.RoundToInt(th.MaxHitPoints * Rand.Range(0.3f, 0.95f)));
                GenSpawn.Spawn(th, c, map);
            }
            void Floor(IntVec3 c) { if (Stands(c)) map.terrainGrid.SetTerrain(c, ground); }
            void Rubble(IntVec3 c) { if (Rand.Chance(0.35f)) FilthMaker.TryMakeFilth(c, map, ThingDefOf.Filth_RubbleRock, Rand.RangeInclusive(1, 2)); }
            void WallAt(ThingDef d, IntVec3 c) { if (Stands(c)) Put(d, c); else Rubble(c); }
            switch (shape)
            {
                case StudioRuinShape.House:
                {
                    foreach (var c in r.Cells) Floor(c);
                    int cut = r.Width > 9 ? Rand.Range(r.minX + 3, r.maxX - 2) : -1;     // an inner wall
                    foreach (var c in r.Cells)
                    {
                        bool edge = c.x == r.minX || c.x == r.maxX || c.z == r.minZ || c.z == r.maxZ, inner = c.x == cut && c.z != r.CenterCell.z;
                        if (!edge && !inner || c.z == r.minZ && c.x == r.CenterCell.x) continue;   // the way in
                        WallAt(wall, c);
                    }
                    break;
                }
                case StudioRuinShape.StoneCircle:
                {
                    float rad = r.Width / 2f - 0.5f; var mid = r.CenterVector3; int k = Mathf.Max(6, Mathf.RoundToInt(rad * 2.2f));
                    for (int i = 0; i < k; i++) WallAt(wall, (mid + Vector3Utility.FromAngleFlat(i * 360f / k) * rad).ToIntVec3());
                    foreach (var c in r.Cells) if (c.DistanceTo(r.CenterCell) <= rad * 0.35f) Floor(c);
                    break;
                }
                case StudioRuinShape.Temple:
                {
                    foreach (var c in r.Cells) Floor(c);
                    foreach (var c in r.ContractedBy(1).Cells)
                    {
                        bool side = c.x == r.minX + 1 || c.x == r.maxX - 1 || c.z == r.minZ + 1 || c.z == r.maxZ - 1;
                        if (side && (c.x - r.minX - 1) % 3 == 0 && (c.z - r.minZ - 1) % 3 == 0) WallAt(column, c);
                    }
                    break;
                }
                case StudioRuinShape.Walls:
                {
                    bool across = r.Width >= r.Height; int row = across ? r.CenterCell.z : r.CenterCell.x;
                    foreach (var c in r.Cells) if ((across ? c.z : c.x) == row || (across ? c.x == r.minX : c.z == r.minZ) && Rand.Chance(0.7f)) WallAt(wall, c);
                    break;
                }
            }
        }
    }

    // ---- weather that does something ----
    public class ModExtension_StudioWeather : DefModExtension
    {
        public HediffDef hediff;                 // who is under the open sky gets it...
        public float severityPerHour = 0.05f;    // ...and it grows this much each hour
        public DamageDef damage;                 // and / or is hurt
        public float damagePerHour = 1f;
        public bool people = true;
        public bool animals = true;
        public bool mechs = false;
        public float plantsDiePerDay = 0f;       // part of the plants in the open that die each day (0.1 = one in ten)
        public ThingDef gearThatProtects;        // wearing this keeps you safe
    }

    public class GameComponent_StudioWeather : GameComponent
    {
        public GameComponent_StudioWeather(Game g) { }
        const int Every = 250;                   // ten times an hour
        public static int touched;
        static bool any, looked;
        public override void GameComponentTick()
        {
            if (Find.TickManager.TicksGame % Every != 0) return;
            if (!looked) { looked = true; any = DefDatabase<WeatherDef>.AllDefsListForReading.Any(w => w.HasModExtension<ModExtension_StudioWeather>()); }
            if (!any) return;
            var maps = Find.Maps;
            for (int i = 0; i < maps.Count; i++)
            {
                var x = maps[i].weatherManager.curWeather?.GetModExtension<ModExtension_StudioWeather>();
                if (x != null && maps[i].weatherManager.curWeatherAge > 1000) Work(maps[i], x);
            }
        }
        public static void Work(Map map, ModExtension_StudioWeather x)
        {
            float hours = Every / 2500f;
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
            {
                if (p.Dead || p.Position.Roofed(map) || p.Position.Fogged(map)) continue;
                if (p.RaceProps.IsMechanoid ? !x.mechs : p.RaceProps.Humanlike ? !x.people : !x.animals) continue;
                if (x.gearThatProtects != null && p.apparel != null && p.apparel.WornApparel.Any(a => a.def == x.gearThatProtects)) continue;
                if (x.hediff != null) { HealthUtility.AdjustSeverity(p, x.hediff, x.severityPerHour * hours); touched++; }
                // whole hits of 1 now and then, so armour works as usual
                if (!p.Dead && x.damage != null && Rand.Chance(x.damagePerHour * hours)) { p.TakeDamage(new DamageInfo(x.damage, 1f)); touched++; }
            }
            if (x.plantsDiePerDay <= 0f) return;
            var plants = map.listerThings.ThingsInGroup(ThingRequestGroup.Plant); int n = GenMath.RoundRandom(plants.Count * x.plantsDiePerDay * Every / 60000f);
            for (int i = 0; i < n && plants.Count > 0; i++) if (plants.RandomElement() is Plant pl && !pl.Position.Roofed(map)) { pl.Kill(); touched++; }
        }
    }
}
