// Studio Events, part 33: GROUND AND GENERATION (Y1) - the biome's own map shape and Studio landmarks.
//  - GenStep_StudioBiomeShape (a map step the biome lists in its extraGenSteps, run just after the game makes the map's
//    elevation and fertility) + ModExtension_StudioBiomeGen on the BiomeDef: more or fewer mountains (elevation x and +),
//    richer or poorer ground (fertility x and +), rough ground (extra noise), and a shape over the whole map: a basin
//    (mountains round the edge), a plateau (a raised middle), a ridge (a line of mountains across), a ring (a ring of
//    mountains), an island (low edges). The game then picks the terrain as always: the biome's patches, gravel and rock by
//    elevation, the fertility bands - the Studio's preview copies this.
//  - TileMutatorWorker_Studio + ModExtension_StudioLandmark on a TileMutatorDef (a landmark or tile feature, shown on the
//    world map with Odyssey): a shape in the map (crater, crater lake, ring of rock, plateau, patch, spring) with its own
//    terrain inside and on its edge, an elevation change, rough edges, plants scattered in it.
// Rock types, caves, rivers, beaches, gravel and geysers are the game's own biome fields (the Studio writes them).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.Noise;

namespace __NS__
{
    public enum BiomeShape { None, Basin, Plateau, Ridge, Ring, Island }

    public class ModExtension_StudioBiomeGen : DefModExtension
    {
        public float mountains = 1f;          // elevation x (0.6 = flatter, 1.3 = more mountains; rock begins at 0.7)
        public float elevationOffset = 0f;
        public float fertilityScale = 1f;     // fertility x and + (the fertility bands pick the soil from it)
        public float fertilityOffset = 0f;
        public float roughness = 0f;          // extra noise added to the elevation (0.1 = rugged)
        public float roughnessFrequency = 0.05f;
        public BiomeShape shape = BiomeShape.None;
        public float shapeStrength = 0.35f;   // how much the shape raises / lowers the ground
        public float shapeSize = 0.5f;        // its size: part of the map's half width (0..1)
        // tile features / landmarks (TileMutatorDef names; Odyssey ones are skipped without Odyssey): never on this biome, or
        // allowed on it when the feature lists the biomes it may appear on. "Caves" = no caves.
        public List<string> neverFeatures = new List<string>();
        public List<string> allowFeatures = new List<string>();
    }

    /// <summary>At start-up: the biomes' feature rules go into the features' own biome lists (used when the world is made).</summary>
    [StaticConstructorOnStartup]
    public static class StudioBiomeGenStartup
    {
        static StudioBiomeGenStartup()
        {
            foreach (var b in DefDatabase<BiomeDef>.AllDefsListForReading)
            {
                var x = b.GetModExtension<ModExtension_StudioBiomeGen>(); if (x == null) continue;
                foreach (var n in x.neverFeatures ?? new List<string>()) { var m = DefDatabase<TileMutatorDef>.GetNamedSilentFail(n); if (m == null) continue; if (m.biomeBlacklist == null) m.biomeBlacklist = new List<BiomeDef>(); if (!m.biomeBlacklist.Contains(b)) m.biomeBlacklist.Add(b); m.biomeWhitelist?.Remove(b); }
                foreach (var n in x.allowFeatures ?? new List<string>()) { var m = DefDatabase<TileMutatorDef>.GetNamedSilentFail(n); if (m == null) continue; m.biomeBlacklist?.Remove(b); if (m.biomeWhitelist != null && !m.biomeWhitelist.Contains(b)) m.biomeWhitelist.Add(b); }
                if (Prefs.DevMode && ((x.neverFeatures?.Count ?? 0) + (x.allowFeatures?.Count ?? 0)) > 0) Log.Message("[Studio Events] biome " + b.defName + ": never " + string.Join(", ", x.neverFeatures) + "; allowed " + string.Join(", ", x.allowFeatures));
            }
        }
    }

    public class GenStep_StudioBiomeShape : GenStep
    {
        public override int SeedPart => 741236511;
        public static int runs;
        public override void Generate(Map map, GenStepParams parms)
        {
            var x = map.Biome?.GetModExtension<ModExtension_StudioBiomeGen>();
            if (x == null) return;
            var elev = MapGenerator.Elevation; var fert = MapGenerator.Fertility;
            if (elev == null || fert == null) return;
            ModuleBase rough = x.roughness > 0f ? new Perlin(x.roughnessFrequency, 2.0, 0.5, 4, Rand.Range(0, int.MaxValue), QualityMode.Medium) : null;
            float angle = Rand.Range(0f, Mathf.PI);
            var center = map.Center; float R = Mathf.Max(1f, Mathf.Min(map.Size.x, map.Size.z) / 2f);
            bool water = map.TileInfo.WaterCovered;
            foreach (var c in map.AllCells)
            {
                float e = elev[c];
                if (!water)
                {
                    e = e * x.mountains + x.elevationOffset;
                    if (rough != null) e += x.roughness * (float)rough.GetValue(c);
                    e += Shape(x, c, center, R, angle);
                    elev[c] = e;
                }
                fert[c] = fert[c] * x.fertilityScale + x.fertilityOffset;
            }
            runs++;
            if (Prefs.DevMode) Log.Message("[Studio Events] biome shape of " + map.Biome.defName + ": mountains x" + x.mountains + ", shape " + x.shape);
        }
        /// <summary>The same formula as the Studio's preview.</summary>
        public static float Shape(ModExtension_StudioBiomeGen x, IntVec3 c, IntVec3 center, float R, float angle)
        {
            if (x.shape == BiomeShape.None) return 0f;
            float dx = (c.x - center.x) / R, dz = (c.z - center.z) / R;
            float d = Mathf.Sqrt(dx * dx + dz * dz), s = Mathf.Clamp(x.shapeSize, 0.05f, 1f), k = x.shapeStrength;
            switch (x.shape)
            {
                case BiomeShape.Basin: return k * Mathf.Clamp(d - s, -1f, 1f) * 2f;
                case BiomeShape.Plateau: return k * (1f - Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(s, s + 0.15f, d)));
                case BiomeShape.Ring: { float q = (d - s) / 0.12f; return k * Mathf.Exp(-q * q); }
                case BiomeShape.Ridge: { float dl = Mathf.Abs(dx * Mathf.Sin(angle) - dz * Mathf.Cos(angle)); float q = dl / Mathf.Max(0.05f, s * 0.3f); return k * Mathf.Exp(-q * q); }
                case BiomeShape.Island: return -k * Mathf.SmoothStep(0f, 1f, Mathf.InverseLerp(s, 1f, d));
            }
            return 0f;
        }
    }

    // ---- Studio landmarks (a tile feature with its own worker) ----
    public enum LandmarkShape { Crater, CraterLake, Ring, Plateau, Patch, Spring }

    public class ModExtension_StudioLandmark : DefModExtension
    {
        public LandmarkShape shape = LandmarkShape.Crater;
        public float radius = 0.3f;           // part of the map's half width
        public float edge = 0.12f;            // the edge ring's width (same unit)
        public TerrainDef inner;              // terrain inside (empty: the game's)
        public TerrainDef edgeTerrain;        // terrain on the edge
        public TerrainDef deepInner;          // a crater lake / spring: the middle (deep water, lava...)
        public float elevation = -0.4f;       // + raises (plateau, ring), - lowers (crater)
        public float roughness = 0.08f;       // ragged edges
        public List<BiomePlantRecord> plants = new List<BiomePlantRecord>();   // scattered inside (plant, commonality = per cell chance)
        public float offCenter = 0.3f;        // how far from the middle it may sit
    }

    public class TileMutatorWorker_Studio : TileMutatorWorker
    {
        public static int runs;
        public TileMutatorWorker_Studio(TileMutatorDef def) : base(def) { }
        ModExtension_StudioLandmark X => def.GetModExtension<ModExtension_StudioLandmark>() ?? new ModExtension_StudioLandmark();
        IntVec3 center; float R; ModuleBase noise; Map forMap;
        void Setup(Map map)
        {
            if (forMap == map) return;
            forMap = map;
            R = Mathf.Max(1f, Mathf.Min(map.Size.x, map.Size.z) / 2f);
            var off = Rand.InsideUnitCircle * X.offCenter * R;
            center = new IntVec3(map.Center.x + Mathf.RoundToInt(off.x), 0, map.Center.z + Mathf.RoundToInt(off.y));
            noise = new Perlin(0.06, 2.0, 0.5, 3, Rand.Range(0, int.MaxValue), QualityMode.Medium);
        }
        /// <summary>0 in the middle, 1 at its radius (with ragged edges).</summary>
        float D(IntVec3 c) => c.DistanceTo(center) / Mathf.Max(1f, X.radius * R) + X.roughness * (float)noise.GetValue(c);
        public override void GeneratePostElevationFertility(Map map)
        {
            Setup(map);
            var x = X; var elev = MapGenerator.Elevation;
            if (elev == null) return;
            foreach (var c in map.AllCells)
            {
                float d = D(c);
                switch (x.shape)
                {
                    case LandmarkShape.Crater: case LandmarkShape.CraterLake: case LandmarkShape.Spring:
                        if (d < 1f) elev[c] = Mathf.Min(elev[c], 0.5f) + x.elevation * (1f - d);
                        else if (d < 1f + x.edge * 3f) elev[c] += Mathf.Abs(x.elevation) * 0.5f * (1f - (d - 1f) / (x.edge * 3f));
                        break;
                    case LandmarkShape.Ring: { float q = (d - 1f) / Mathf.Max(0.05f, x.edge * 2f); elev[c] += x.elevation * Mathf.Exp(-q * q); break; }
                    case LandmarkShape.Plateau: if (d < 1f) elev[c] += x.elevation * Mathf.SmoothStep(0f, 1f, 1f - d); break;
                }
            }
        }
        public override void GeneratePostTerrain(Map map)
        {
            Setup(map);
            var x = X; var grid = map.terrainGrid; int planted = 0;
            foreach (var c in map.AllCells)
            {
                float d = D(c);
                TerrainDef t = null;
                if ((x.shape == LandmarkShape.CraterLake || x.shape == LandmarkShape.Spring) && x.deepInner != null && d < 0.45f) t = x.deepInner;
                else if (d < 1f) t = x.inner;
                else if (d < 1f + x.edge && x.edgeTerrain != null) t = x.edgeTerrain;
                if (x.shape == LandmarkShape.Ring && Mathf.Abs(d - 1f) > x.edge) t = null;
                if (t == null) continue;
                var ed = c.GetEdifice(map);
                if (ed != null && (!t.affordances?.Contains(TerrainAffordanceDefOf.Heavy) ?? false)) ed.Destroy();
                grid.SetTerrain(c, t);
                if (d < 1f && x.plants != null && c.GetEdifice(map) == null)
                    foreach (var pr in x.plants)
                        if (pr.plant != null && Rand.Chance(pr.commonality) && pr.plant.CanEverPlantAt(c, map)) { GenSpawn.Spawn(pr.plant, c, map); planted++; break; }
            }
            runs++;
            if (Prefs.DevMode) Log.Message("[Studio Events] landmark " + def.defName + " (" + x.shape + ") made at " + center + ", " + planted + " plants");
        }
    }
}
