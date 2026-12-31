// Studio Events: THE ODD RULE OF A PLACE (plan 4, K11). A biome can break one rule of the world: "the rain burns here",
// "the dead do not stay dead", "whoever stays changes". ModExtension_StudioBiomeRules on the BiomeDef:
//  - when: always, at night, by day, while it rains, or when something dies there;
//  - to whom: people, animals, those under the open sky, those who do not wear something; with a chance, every so many hours;
//  - what: any action of the event rules (a condition, damage, healing, a thing, an incident...).
// The first time the colony lives there, a letter tells the rule. No Harmony. Compiled into the mod (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum OddWhen { Always, Night, Day, Rain, Death }

    public class StudioBiomeRule
    {
        public OddWhen when = OddWhen.Always;
        public float everyHours = 1f;
        public bool openSky = true;             // only those with no roof over them
        public bool people = true, animals = false;
        public bool wildOnly = false;           // animals: only those that belong to nobody
        public bool once = false;               // the action happens once for the map, not for each one
        public float chance = 1f;
        public ThingDef protects;               // wearing this keeps you safe
        [MustTranslate] public string label, text;   // the letter of the first time
        public List<EventAction> actions = new List<EventAction>();
    }

    public class ModExtension_StudioBiomeRules : DefModExtension { public List<StudioBiomeRule> rules = new List<StudioBiomeRule>(); }

    public class GameComponent_StudioBiomeRules : GameComponent
    {
        public GameComponent_StudioBiomeRules(Game g) { }
        const int Every = 250;                  // ten times an hour
        static bool looked, any; public static int done;
        List<string> told = new List<string>(); readonly HashSet<int> seen = new HashSet<int>();
        public override void ExposeData() { Scribe_Collections.Look(ref told, "toldPlaces", LookMode.Value); told = told ?? new List<string>(); }
        public override void GameComponentTick()
        {
            int now = Find.TickManager.TicksGame; if (now % Every != 0) return;
            if (!looked) { looked = true; any = DefDatabase<BiomeDef>.AllDefsListForReading.Any(b => b.HasModExtension<ModExtension_StudioBiomeRules>()); }
            if (!any) return;
            foreach (var map in Find.Maps.ToList())
            {
                var x = map.Biome?.GetModExtension<ModExtension_StudioBiomeRules>(); if (x == null) continue;
                for (int i = 0; i < x.rules.Count; i++)
                {
                    var r = x.rules[i]; string key = map.Biome.defName + "#" + i;
                    if (now > 1250 && !told.Contains(key) && !string.IsNullOrEmpty(r.text) && map.mapPawns.AnyColonistSpawned) { told.Add(key); Find.LetterStack.ReceiveLetter(r.label ?? map.Biome.LabelCap, r.text, LetterDefOf.NeutralEvent); }
                    if (r.when == OddWhen.Death) Deaths(map, r, i);
                    else if (now / Every % Mathf.Max(1, Mathf.RoundToInt(r.everyHours * 10f)) == 0) Work(map, r);
                }
            }
        }

        // somebody died here a moment ago (each body once)
        void Deaths(Map map, StudioBiomeRule r, int i)
        {
            foreach (var t in map.listerThings.ThingsInGroup(ThingRequestGroup.Corpse).ToList())
                if (t is Corpse c && c.Age < Every * 3 && seen.Add(c.thingIDNumber * 8 + i)) Body(map, r, c);
        }
        public static bool Body(Map map, StudioBiomeRule r, Corpse c)
        {
            var p = c.InnerPawn; if (p == null || p.RaceProps.IsMechanoid || (p.RaceProps.Humanlike ? !r.people : !r.animals) || !Rand.Chance(r.chance)) return false;
            Run(r, new EventContext { self = c, map = map, cell = c.Position }); return true;
        }

        public static bool Now(Map map, StudioBiomeRule r)
        {
            float h = GenLocalDate.DayPercent(map) * 24f;
            switch (r.when) { case OddWhen.Night: return h < 5f || h > 21f; case OddWhen.Day: return h > 7f && h < 19f; case OddWhen.Rain: return map.weatherManager.RainRate > 0.1f; default: return true; }
        }

        /// <summary>Does the rule once, now, to everybody it touches. Returns how many.</summary>
        public static int Work(Map map, StudioBiomeRule r, bool force = false)
        {
            if (!force && !Now(map, r)) return 0; int n = 0;
            if (r.once) { if (Rand.Chance(r.chance)) { Run(r, new EventContext { map = map, cell = map.Center }); n++; } return n; }
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
            {
                if (p.Dead || p.RaceProps.IsMechanoid || (p.RaceProps.Humanlike ? !r.people : !r.animals) || (r.wildOnly && p.Faction != null)) continue;
                if (r.openSky && p.Position.Roofed(map)) continue;
                if (r.protects != null && p.apparel != null && p.apparel.WornApparel.Any(a => a.def == r.protects)) continue;
                if (!Rand.Chance(r.chance)) continue;
                Run(r, new EventContext { self = p, holder = p, map = map, cell = p.Position }); n++;
            }
            return n;
        }

        static void Run(StudioBiomeRule r, EventContext c)
        {
            done++;
            foreach (var a in r.actions)
            {
                if (a == null || (a.chance < 1f && !Rand.Chance(a.chance))) continue;
                if (a.delayTicks > 0) { GameComponent_Delayed.Add(a, c, a.delayTicks); continue; }
                try { Runner.DoAction(a, c); } catch (Exception e) { Log.ErrorOnce("[Studio Events] the rule of " + c.map?.Biome?.defName + ": " + e, a.GetHashCode()); }
            }
        }
    }
}
