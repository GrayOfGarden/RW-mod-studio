// Studio Events, part 20: FUEL BY THE ITEM - what a vehicle, a machine or a turret burns, and how much each item gives.
// The game's refuelable part gives the same amount for every fuel item. With ModExtension_StudioFuel on the def, each
// line of its list says what counts as fuel and what one item gives:
//   - one item (chemfuel), a whole category ("any organ" = the natural body parts category, "any leather", "any meat"),
//     or a material kind ("any metal", "any wood", "any fabric" - the stuff categories);
//   - a fixed amount per item, or the item's market value x a multiplier (a heart is worth more than a leg, so it gives
//     more; organs and leathers from other mods count too, they are in the same categories).
// The tank (100 %) is the refuelable part's fuelCapacity. The game's own refuel job would use its fixed amount, so the
// fuel filter of these defs is left empty and the Studio's haulers bring the fuel (WorkGiver_StudioRefuelVehicle).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public class StudioFuelSource
    {
        public ThingDef thing;                // one item
        public ThingCategoryDef category;     // or any item of a category (and its sub-categories)
        public StuffCategoryDef stuff;        // or any material of a kind (metallic, woody, fabric, leathery, stony)
        public float amount = 1f;             // fuel per item
        public bool byValue = false;          // ...or its market value x multiplier
        public float multiplier = 0.1f;
        public bool Matches(ThingDef d)
        {
            if (d == null) return false;
            if (thing != null && d == thing) return true;
            if (category != null && category.ContainedInThisOrDescendant(d)) return true;
            if (stuff != null && d.stuffProps?.categories != null && d.stuffProps.categories.Contains(stuff)) return true;
            return false;
        }
        public float PerItem(Thing t, ThingDef d = null)
        {
            if (!byValue) return Mathf.Max(0.001f, amount);
            float v = t != null ? t.MarketValue : (d ?? thing)?.BaseMarketValue ?? 0f;
            return Mathf.Max(0.001f, v * multiplier);
        }
        public string Describe() => (thing?.label ?? (category != null ? "any " + category.label : stuff != null ? "any " + stuff.label : "?")) + ": " + (byValue ? "value x " + multiplier.ToString("0.###") : amount.ToString("0.##") + " each");
    }

    /// <summary>On a vehicle, a machine or a turret (with a refuelable part): what it burns, item by item.</summary>
    public class ModExtension_StudioFuel : DefModExtension
    {
        public List<StudioFuelSource> sources = new List<StudioFuelSource>();
        public float fullHours = 0f;          // a machine: hours of work a full tank lasts (0 = it uses no fuel to work)
        public bool autoRefuel = true;        // haulers bring fuel by themselves (below the refuel level)
    }

    public static class StudioFuel
    {
        public static ModExtension_StudioFuel Of(ThingDef d) => d?.GetModExtension<ModExtension_StudioFuel>();
        public static StudioFuelSource SourceFor(Thing host, ThingDef fuel) => Of(host.def)?.sources?.FirstOrDefault(s => s.Matches(fuel));
        /// <summary>Is this item fuel for that host? (its list, else the game's fuel filter)</summary>
        public static bool Allows(Thing host, Thing fuel)
        {
            var x = Of(host.def);
            if (x != null && x.sources.Count > 0) return x.sources.Any(s => s.Matches(fuel.def));
            var c = host.TryGetComp<CompRefuelable>();
            return c?.Props.fuelFilter != null && c.Props.fuelFilter.Allows(fuel);
        }
        /// <summary>Fuel one item gives (before the difficulty's fuel factor).</summary>
        public static float PerItem(Thing host, Thing fuel)
        {
            var s = SourceFor(host, fuel.def);
            if (s != null) return s.PerItem(fuel);
            return 1f;   // the game's own fuel: one item = 1 (times its fuel multiplier, inside Refuel)
        }
        /// <summary>How many of this item fill the tank (at least one; never more than fills it, except one last item).</summary>
        public static int CountToFill(Thing host, Thing fuel)
        {
            var c = host.TryGetComp<CompRefuelable>();
            if (c == null) return 0;
            float need = Mathf.Max(0f, c.TargetFuelLevel - c.Fuel) / Mathf.Max(0.001f, c.Props.FuelMultiplierCurrentDifficulty);
            float per = PerItem(host, fuel);
            return Mathf.Max(1, Mathf.FloorToInt(need / per + 0.0001f));
        }
        /// <summary>Put these items in the tank (they are used up).</summary>
        public static float Refuel(Thing host, Thing fuel, int count = -1)
        {
            var c = host.TryGetComp<CompRefuelable>();
            if (c == null || fuel == null) return 0f;
            int n = count < 0 ? fuel.stackCount : Mathf.Min(count, fuel.stackCount);
            float a = PerItem(host, fuel) * n;
            c.Refuel(a);
            if (n >= fuel.stackCount) fuel.Destroy(); else fuel.SplitOff(n).Destroy();
            return a;
        }
        public static Thing FindFuel(Pawn p, Thing host)
        {
            if (host.TryGetComp<CompRefuelable>() == null) return null;
            return GenClosest.ClosestThingReachable(p.Position, p.Map, ThingRequest.ForGroup(ThingRequestGroup.HaulableEver), PathEndMode.ClosestTouch, TraverseParms.For(p), 999f,
                t => Allows(host, t) && !t.IsForbidden(p) && p.CanReserve(t));
        }
        public static Job FuelJob(Thing host, Thing fuel)
        {
            var j = JobMaker.MakeJob(StudioVehicles.Job(typeof(JobDriver_StudioLoadVehicle)), fuel, host);
            j.count = Mathf.Min(fuel.stackCount, CountToFill(host, fuel));
            return j;
        }
        public static string Describe(ThingDef d)
        {
            var x = Of(d);
            if (x == null || x.sources.Count == 0) return d.GetCompProperties<CompProperties_Refuelable>()?.fuelFilter?.Summary ?? "";
            return string.Join(", ", x.sources.Select(s => s.Describe()));
        }
        /// <summary>A machine at work burns its tank in fullHours.</summary>
        public static bool BurnWhileWorking(Thing host, int delta)
        {
            var c = host.TryGetComp<CompRefuelable>();
            var x = Of(host.def);
            if (c == null || x == null || x.fullHours <= 0f) return true;
            if (!c.HasFuel) return false;
            c.ConsumeFuel(c.Props.fuelCapacity / (x.fullHours * 2500f) * delta);
            return true;
        }
        public static bool NeedsFuelToWork(Thing host) => Of(host.def)?.fullHours > 0f && host.TryGetComp<CompRefuelable>() is CompRefuelable c && !c.HasFuel;
    }
}
