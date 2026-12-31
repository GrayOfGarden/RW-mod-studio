// Studio Events, part 13: world tools.
//  - BiomeWorker_Studio + ModExtension_StudioBiome: where your biome appears on the planet, from ranges (temperature,
//    rainfall, elevation, swampiness, land or water) and a score (higher than the other biomes there = it wins the tile).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class ModExtension_StudioBiome : DefModExtension
    {
        public FloatRange temperature = new FloatRange(-999f, 999f);   // average temperature (°C)
        public FloatRange rainfall = new FloatRange(0f, 99999f);       // mm per year
        public FloatRange elevation = new FloatRange(-99999f, 99999f); // metres
        public FloatRange swampiness = new FloatRange(0f, 1f);
        public bool water = false;                                      // true: only on water tiles (a sea biome)
        public float score = 20f;                                       // the tile goes to the biome with the highest score
        public float preferTemperature = -999f;                         // optional: tiles near this temperature score more
    }

    public class BiomeWorker_Studio : BiomeWorker
    {
        public override float GetScore(BiomeDef biome, Tile tile, PlanetTile planetTile)
        {
            var x = biome.GetModExtension<ModExtension_StudioBiome>() ?? new ModExtension_StudioBiome();
            if (tile.WaterCovered != x.water) return x.water ? 0f : -100f;
            if (!x.temperature.Includes(tile.temperature) || !x.rainfall.Includes(tile.rainfall) || !x.elevation.Includes(tile.elevation) || !x.swampiness.Includes(tile.swampiness)) return 0f;
            float s = x.score;
            if (x.preferTemperature > -900f) s -= Mathf.Abs(tile.temperature - x.preferTemperature) * 0.5f;
            return Mathf.Max(0.01f, s);
        }
    }
}
