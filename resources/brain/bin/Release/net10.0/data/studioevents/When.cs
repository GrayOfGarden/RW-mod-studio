// Studio Events, part 16: WHEN - conditions you combine (night, sunlight, darkness, cold, mood, health, pain, a need, a
// hediff, a gene, a trait, drafted, in combat, enemies near, alone, rain, a season, age, sleeping, in water, a chance…)
// and what uses them:
//  - ModExtension_StudioWhen on a HediffDef: a SPECIAL HEDIFF the pawn gets while its conditions are true and loses after
//    (a werewolf form at night, a rage when hurt, a glow in the dark…). Who can get it: people, animals, mechs, some races,
//    xenotypes, genes, traits or another hediff. The hediff itself does the rest (stats, abilities, a look…).
//  - HediffCompProperties_StudioHide: while the hediff lasts the pawn's head / hair / beard / eyes / body are not drawn
//    (an invisible locked marker with renderSkipFlags, like the "headless" hediff) - with a picture of the hediff's own
//    (renderNodeProperties) it is a whole new look.
//  - JobGiver_StudioBehavior (Needs.cs) can use a list of these conditions too ("when = Conditions").
//  - ModExtension_StudioGenePool on a XenotypeDef: a RACE GENE POOL - babies of that xenotype may get other genes of the
//    race's pool even when the parents don't carry them (each with a chance, up to a number).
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
    public enum WhenKind
    {
        Always, Night, Day, Hours, Outdoors, Indoors, InSunlight, InDarkness, ColderThan, HotterThan,
        MoodBelow, MoodAbove, HealthBelow, PainAbove, NeedBelow, NeedAbove, HasHediff, HasGene, HasTrait,
        Drafted, InCombat, EnemiesNear, AlliesNear, Alone, Raining, Season, AgeAbove, AgeBelow, Male, Female,
        Downed, Bleeding, Sleeping, Moving, InWater, Wears, Carries, Biome, Chance, WorldEvent,
        LikesTaste,   // the taste this person likes best (Kitchen.cs)
        InRoutine,   // they are doing this routine (Routines.cs): routine = its defName (empty: any), value = which step (from 1; empty: any)
        KnowsLesson,   // they have learnt this lesson (School.cs): lesson = its defName
        SunCovered, Flying, InWarClothes,   // what they wear covers them from the sun (value = how much), they are in the air, they are dressed for war (Wishes.cs)
        RoundsBelow, LoadedWith,   // the gun in their hands (Ammo.cs): fewer rounds than value, loaded with this ammunition (thing)
    }

    /// <summary>What Routines.cs answers, when the mod has routines.</summary>
    public static class RoutineHook { public static Func<Pawn, string, int, bool> at; }

    /// <summary>What Wishes.cs answers, when the mod has something against the sun, wings, or clothes for war.</summary>
    public static class SunHook { public static Func<Pawn, float> cover; }
    public static class FlyHook { public static Func<Pawn, bool> inAir; }
    public static class WarHook { public static Func<Pawn, bool> dressed; }

    /// <summary>What School.cs answers, when the mod has lessons.</summary>
    public static class LessonHook { public static Func<Pawn, string, bool> knows; public static Action<Pawn, string, float> study; public static Func<Thing, bool> inClass; }

    /// <summary>One condition. "not" turns it around (not in sunlight…).</summary>
    public class StudioWhen : RuleWhen
    {
        public override bool Is(Thing t, Pawn holder) => (holder ?? t as Pawn) is Pawn q && Check(q);
        public static Func<Pawn, string, bool> Likes;   // set by Kitchen.cs
        public static Func<Pawn, ThingDef, int> Rounds;   // set by Ammo.cs: how many are loaded (of that kind, or any); -1 = a gun that does not use them
        public string taste;
        public GameConditionDef condition;
        public WhenKind kind = WhenKind.Always;
        public bool not;
        public float value = -1f;                       // the number it needs (degrees, 0..1 for mood / health / needs, cells, years, chance)
        public FloatRange hours = new FloatRange(20, 24);
        public HediffDef hediff; public GeneDef gene; public TraitDef trait; public NeedDef need;
        public ThingDef thing; public string lesson, routine; public BiomeDef biome; public Season season = Season.Winter;

        public bool Check(Pawn p) { bool r; try { r = Raw(p); } catch { r = false; } return not ? !r : r; }
        float V(float d) => value >= 0f ? value : d;

        public static bool IsNight(Pawn p)
        {
            if (p.MapHeld != null) return GenCelestial.CurCelestialSunGlow(p.MapHeld) < 0.35f;
            int h = GenLocalDate.HourInteger(p); return h >= 22 || h < 6;
        }

        bool Raw(Pawn p)
        {
            var map = p.MapHeld;
            switch (kind)
            {
                case WhenKind.Night: return IsNight(p);
                case WhenKind.Day: return !IsNight(p);
                case WhenKind.Hours: { float h = GenLocalDate.HourFloat(p); return hours.min <= hours.max ? h >= hours.min && h < hours.max : h >= hours.min || h < hours.max; }
                case WhenKind.Outdoors: return p.Spawned && !p.Position.Roofed(map);
                case WhenKind.Indoors: return p.Spawned && p.Position.Roofed(map);
                case WhenKind.InSunlight: return p.Spawned && !p.Position.Roofed(map) && map.skyManager.CurSkyGlow >= V(0.5f);
                case WhenKind.InDarkness: return p.Spawned && map.glowGrid.PsychGlowAt(p.Position) == PsychGlow.Dark;
                case WhenKind.ColderThan: return p.AmbientTemperature < V(0f);
                case WhenKind.HotterThan: return p.AmbientTemperature > V(30f);
                case WhenKind.MoodBelow: return p.needs?.mood != null && p.needs.mood.CurLevelPercentage < V(0.3f);
                case WhenKind.MoodAbove: return p.needs?.mood != null && p.needs.mood.CurLevelPercentage > V(0.7f);
                case WhenKind.HealthBelow: return p.health.summaryHealth.SummaryHealthPercent < V(0.5f);
                case WhenKind.PainAbove: return p.health.hediffSet.PainTotal > V(0.3f);
                case WhenKind.NeedBelow: { var n = need == null ? null : p.needs?.TryGetNeed(need); return n != null && n.CurLevelPercentage < V(0.3f); }
                case WhenKind.NeedAbove: { var n = need == null ? null : p.needs?.TryGetNeed(need); return n != null && n.CurLevelPercentage > V(0.7f); }
                case WhenKind.HasHediff: { var h = hediff == null ? null : p.health.hediffSet.GetFirstHediffOfDef(hediff); return h != null && h.Severity >= V(0f); }
                case WhenKind.HasGene: return gene != null && p.genes != null && p.genes.HasActiveGene(gene);
                case WhenKind.HasTrait: return trait != null && p.story?.traits != null && p.story.traits.HasTrait(trait);
                case WhenKind.Drafted: return p.Drafted;
                case WhenKind.InCombat: { int now = Find.TickManager.TicksGame; return p.mindState != null && (now - p.mindState.lastHarmTick < 900 || now - p.mindState.lastEngageTargetTick < 900); }
                case WhenKind.EnemiesNear: return p.Spawned && map.mapPawns.AllPawnsSpawned.Any(x => x != p && !x.Downed && x.HostileTo(p) && x.Position.InHorDistOf(p.Position, V(15f)));
                case WhenKind.AlliesNear: return p.Spawned && map.mapPawns.AllPawnsSpawned.Count(x => x != p && !x.Downed && x.Faction == p.Faction && x.RaceProps.Humanlike && x.Position.InHorDistOf(p.Position, 10f)) >= Mathf.Max(1f, V(1f));
                case WhenKind.Alone: return p.Spawned && !map.mapPawns.AllPawnsSpawned.Any(x => x != p && x.Faction == p.Faction && x.RaceProps.Humanlike && x.Position.InHorDistOf(p.Position, V(12f)));
                case WhenKind.Raining: return map != null && map.weatherManager.RainRate > 0.1f;
                case WhenKind.Season: return map != null && GenLocalDate.Season(map) == season;
                case WhenKind.AgeAbove: return p.ageTracker.AgeBiologicalYearsFloat > V(50f);
                case WhenKind.AgeBelow: return p.ageTracker.AgeBiologicalYearsFloat < V(18f);
                case WhenKind.Male: return p.gender == Gender.Male;
                case WhenKind.Female: return p.gender == Gender.Female;
                case WhenKind.Downed: return p.Downed;
                case WhenKind.Bleeding: return p.health.hediffSet.BleedRateTotal > 0.01f;
                case WhenKind.Sleeping: return !p.Awake();
                case WhenKind.Moving: return p.pather != null && p.pather.Moving;
                case WhenKind.InWater: return p.Spawned && p.Position.GetTerrain(map) is TerrainDef t && t.IsWater;
                case WhenKind.Wears: return thing != null && p.apparel != null && p.apparel.WornApparel.Any(a => a.def == thing);
                case WhenKind.Carries: return thing != null && ((p.inventory != null && p.inventory.innerContainer.Any(x => x.def == thing)) || (p.equipment?.Primary?.def == thing) || p.carryTracker?.CarriedThing?.def == thing);
                case WhenKind.Biome: return map != null && biome != null && map.Biome == biome;
                case WhenKind.WorldEvent: return map != null && condition != null && map.gameConditionManager.ConditionIsActive(condition);
                case WhenKind.LikesTaste: return Likes != null && Likes(p, taste);
                case WhenKind.RoundsBelow: { int n = Rounds == null ? -1 : Rounds(p, null); return n >= 0 && n < V(1f); }
                case WhenKind.InRoutine: return RoutineHook.at != null && RoutineHook.at(p, routine, value < 1f ? 0 : (int)value);
                case WhenKind.KnowsLesson: return LessonHook.knows != null && LessonHook.knows(p, lesson);
                case WhenKind.SunCovered: return SunHook.cover != null && SunHook.cover(p) >= V(0.99f);
                case WhenKind.Flying: return FlyHook.inAir != null ? FlyHook.inAir(p) : p.Flying;
                case WhenKind.InWarClothes: return WarHook.dressed != null && WarHook.dressed(p);
                case WhenKind.LoadedWith: return Rounds != null && Rounds(p, thing) > 0;
                case WhenKind.Chance: return Rand.Chance(V(0.1f));
                default: return true;
            }
        }

        public string Explain(Pawn p) => (not ? "not " : "") + kind + "=" + Check(p);
    }

    public static class StudioWhens
    {
        /// <summary>All of them true (any = true: at least one). An empty list is true.</summary>
        public static bool Check(List<StudioWhen> list, Pawn p, bool any = false)
        {
            if (list == null || list.Count == 0) return true;
            return any ? list.Any(w => w.Check(p)) : list.All(w => w.Check(p));
        }
    }

    /// <summary>Who can get a special hediff (empty lists = no limit by that).</summary>
    public class StudioWho
    {
        public bool people = true, animals = false, mechs = false, onlyPlayer = false;
        public List<ThingDef> races = new List<ThingDef>();
        public List<XenotypeDef> xenotypes = new List<XenotypeDef>();
        public List<GeneDef> genes = new List<GeneDef>();
        public List<TraitDef> traits = new List<TraitDef>();
        public HediffDef hediff;
        public bool Ok(Pawn p)
        {
            if (onlyPlayer && p.Faction != Faction.OfPlayer) return false;
            bool kindOk = (people && p.RaceProps.Humanlike) || (animals && p.RaceProps.Animal) || (mechs && p.RaceProps.IsMechanoid);
            if (!kindOk && races.Count == 0) return false;
            if (races.Count > 0 && !races.Contains(p.def)) return false;
            if (xenotypes.Count > 0 && (p.genes == null || !xenotypes.Contains(p.genes.Xenotype))) return false;
            if (genes.Count > 0 && (p.genes == null || !genes.Any(g => p.genes.HasActiveGene(g)))) return false;
            if (traits.Count > 0 && (p.story?.traits == null || !traits.Any(t => p.story.traits.HasTrait(t)))) return false;
            if (hediff != null && p.health.hediffSet.GetFirstHediffOfDef(hediff) == null) return false;
            return true;
        }
    }

    /// <summary>On a HediffDef: the pawn gets it while the conditions are true.</summary>
    public class ModExtension_StudioWhen : DefModExtension
    {
        public List<StudioWhen> conditions = new List<StudioWhen>();
        public bool any = false;                 // true: one condition is enough
        public StudioWho who = new StudioWho();
        public float severity = 0.5f;            // its severity when it comes
        public bool remove = true;               // it goes away when the conditions are false
        public int lingerTicks = 0;              // ... after staying this long (2500 = 1 hour)
        public BodyPartDef part;                 // on this part (empty: the whole body)
        [MustTranslate] public string messageOn, messageOff;   // "{0} turns into a wolf!" ({0} = the pawn)
    }

    /// <summary>While the hediff lasts: the head / hair / beard / eyes / body chosen are not drawn (the marker's renderSkipFlags).</summary>
    public class HediffCompProperties_StudioHide : HediffCompProperties_Headless
    {
        public HediffCompProperties_StudioHide() { compClass = typeof(HediffComp_Headless); protectHead = false; }
    }

    public class StudioGenePoolGene { public GeneDef gene; public float chance = 0.25f; }

    /// <summary>On a XenotypeDef: babies of this xenotype may get genes of the pool their parents don't carry.</summary>
    public class ModExtension_StudioGenePool : DefModExtension
    {
        public List<StudioGenePoolGene> genes = new List<StudioGenePoolGene>();
        public int maxExtra = 2;                 // the most extra genes one baby gets
        public bool asXenogenes = false;         // false: germline (children can inherit them), true: xenogenes
    }

    /// <summary>Every 250 ticks: special hediffs on / off; newborns of a gene-pool race roll their extra genes (once).</summary>
    public class GameComponent_StudioWhen : GameComponent
    {
        public GameComponent_StudioWhen(Game game) { }
        List<HediffDef> specials = new List<HediffDef>();
        bool pools;
        static HashSet<int> seenBabies = new HashSet<int>();
        // pawn id + hediff -> the last tick its conditions were true (for lingerTicks)
        readonly Dictionary<long, int> lastTrue = new Dictionary<long, int>();
        int testAt = -1, testStep;
        Pawn shelterPawn;
        // behaviors that stop what pawns are doing (interrupt): their giver and who they are for
        List<(JobGiver_StudioBehavior g, bool animals)> interrupters = new List<(JobGiver_StudioBehavior, bool)>();
        readonly Dictionary<int, int> lastInterrupt = new Dictionary<int, int>();

        public override void FinalizeInit()
        {
            base.FinalizeInit();
            specials = DefDatabase<HediffDef>.AllDefsListForReading.Where(d => d.HasModExtension<ModExtension_StudioWhen>()).ToList();
            pools = DefDatabase<XenotypeDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioGenePool>());
            interrupters = DefDatabase<ThinkTreeDef>.AllDefsListForReading.Where(t => t.thinkRoot is JobGiver_StudioBehavior b && b.interrupt).Select(t => ((JobGiver_StudioBehavior)t.thinkRoot, t.insertTag == "Animal_PreMain")).ToList();
            testAt = SelfTest.On && (specials.Count > 0 || pools) ? Find.TickManager.TicksGame + 400 : -1;
        }
        public override void ExposeData()
        {
            base.ExposeData();
            var l = seenBabies.ToList(); Scribe_Collections.Look(ref l, "studioWhenBabies", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) seenBabies = new HashSet<int>(l ?? new List<int>());
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }

        void PerfTick()
        {
            int now = Find.TickManager.TicksGame;
            if (testAt >= 0 && now >= testAt) SelfTestStep(now);
            if (now % 250 != 0 || (specials.Count == 0 && !pools && interrupters.Count == 0)) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    if (p.Dead || p.Destroyed) continue;
                    if (pools && p.RaceProps.Humanlike && p.ageTracker.AgeBiologicalTicks < 60000 && seenBabies.Add(p.thingIDNumber)) GenePool(p);
                    foreach (var d in specials) Special(p, d, d.GetModExtension<ModExtension_StudioWhen>(), now);
                    if (interrupters.Count > 0) Interrupt(p, now);
                }
        }

        void Special(Pawn p, HediffDef d, ModExtension_StudioWhen x, int now)
        {
            if (!x.who.Ok(p)) return;
            var has = p.health.hediffSet.GetFirstHediffOfDef(d);
            long key = ((long)p.thingIDNumber << 20) ^ d.shortHash;
            if (StudioWhens.Check(x.conditions, p, x.any))
            {
                lastTrue[key] = now;
                if (has != null) return;
                BodyPartRecord part = x.part == null ? null : p.health.hediffSet.GetNotMissingParts().FirstOrDefault(r => r.def == x.part);
                var h = HediffMaker.MakeHediff(d, p, part);
                h.Severity = x.severity;
                p.health.AddHediff(h, part);
                if (!x.messageOn.NullOrEmpty() && p.Faction == Faction.OfPlayer) Messages.Message(string.Format(x.messageOn, p.LabelShort), p, MessageTypeDefOf.NeutralEvent, false);
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] special hediff " + d.defName + " ON for " + p.LabelShort);
            }
            else if (has != null && x.remove)
            {
                if (lastTrue.TryGetValue(key, out int t) && now - t < x.lingerTicks) return;
                p.health.RemoveHediff(has);
                lastTrue.Remove(key);
                if (!x.messageOff.NullOrEmpty() && p.Faction == Faction.OfPlayer) Messages.Message(string.Format(x.messageOff, p.LabelShort), p, MessageTypeDefOf.NeutralEvent, false);
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] special hediff " + d.defName + " OFF for " + p.LabelShort);
            }
        }

        /// <summary>A behavior that stops what the pawn is doing: when its conditions hold and it has a job to give.</summary>
        void Interrupt(Pawn p, int now)
        {
            if (p.Downed || p.Drafted || !p.Awake() || p.jobs == null || p.InMentalState) return;
            if (lastInterrupt.TryGetValue(p.thingIDNumber, out int t) && now - t < 1250) return;
            foreach (var (g, animals) in interrupters)
            {
                if (animals ? !p.RaceProps.Animal : !p.RaceProps.Humanlike) continue;
                if (p.Faction != Faction.OfPlayer && !animals) continue;
                var r = g.TryIssueJobPackage(p, default(JobIssueParams));
                if (!r.IsValid) continue;
                lastInterrupt[p.thingIDNumber] = now;
                p.jobs.StartJob(r.Job, JobCondition.InterruptForced);
                if (Prefs.DevMode && SelfTest.On) Log.Message("[Studio Events] behavior: " + p.LabelShort + " stops to " + g.what + " (" + r.Job.def.defName + ")");
                return;
            }
        }

        /// <summary>A baby of a gene-pool xenotype: each pool gene it doesn't have yet, with its chance, up to maxExtra.</summary>
        public static List<GeneDef> GenePool(Pawn p)
        {
            var added = new List<GeneDef>();
            var x = p.genes?.Xenotype?.GetModExtension<ModExtension_StudioGenePool>();
            if (x == null) return added;
            foreach (var g in x.genes.InRandomOrder())
            {
                if (added.Count >= x.maxExtra) break;
                if (g.gene == null || p.genes.HasActiveGene(g.gene) || p.genes.GenesListForReading.Any(o => o.def == g.gene)) continue;
                if (!Rand.Chance(g.chance)) continue;
                p.genes.AddGene(g.gene, x.asXenogenes);
                added.Add(g.gene);
            }
            if (Prefs.DevMode && added.Count > 0) Log.Message("[Studio Events] gene pool of " + p.genes.Xenotype.defName + ": " + p.LabelShort + " was born with " + string.Join(", ", added.Select(g => g.defName)));
            return added;
        }

        // ---- self test (StudioSelfTest.txt): every special hediff's conditions on the first colonist, and a few babies ----
        void SelfTestStep(int now)
        {
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { testAt = -1; return; }
            if (testStep == 0)
            {
                foreach (var d in specials)
                {
                    var x = d.GetModExtension<ModExtension_StudioWhen>();
                    var who = map.mapPawns.AllPawnsSpawned.Where(x.who.Ok).ToList();
                    var p = who.FirstOrDefault();
                    Log.Message("[Studio Events] self test: special hediff " + d.defName + ": " + who.Count + " pawn(s) can get it; " + (p == null ? "nobody here" : p.LabelShort + ": " + string.Join(", ", x.conditions.Select(c => c.Explain(p))) + " -> " + (StudioWhens.Check(x.conditions, p, x.any) ? "ON" : "off")));
                }
                foreach (var xd in DefDatabase<XenotypeDef>.AllDefsListForReading.Where(d => d.HasModExtension<ModExtension_StudioGenePool>()))
                {
                    if (!ModsConfig.BiotechActive) break;
                    int born = 0, extra = 0;
                    var counts = new Dictionary<string, int>();
                    for (int i = 0; i < 12; i++)
                    {
                        var req = new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, PawnGenerationContext.NonPlayer, forcedXenotype: xd, developmentalStages: DevelopmentalStage.Newborn, allowDowned: true, canGeneratePawnRelations: false);
                        var baby = PawnGenerator.GeneratePawn(req);
                        var got = GenePool(baby);
                        seenBabies.Add(baby.thingIDNumber);
                        born++; extra += got.Count;
                        foreach (var g in got) counts[g.defName] = counts.TryGetValue(g.defName, out int c) ? c + 1 : 1;
                        Find.WorldPawns.PassToWorld(baby, RimWorld.Planet.PawnDiscardDecideMode.Discard);
                    }
                    Log.Message("[Studio Events] self test: gene pool " + xd.defName + ": " + born + " babies got " + extra + " extra genes (" + string.Join(", ", counts.Select(kv => kv.Key + " x" + kv.Value)) + ")");
                }
                testStep = 1; testAt = now + 2500;
                return;
            }
            if (testStep == 1)
            {
                // an hour later: who has which special hediff now
                foreach (var d in specials)
                    Log.Message("[Studio Events] self test: special hediff " + d.defName + " an hour later: " + map.mapPawns.AllPawnsSpawned.Count(p => p.health.hediffSet.HasHediff(d)) + " pawn(s) have it");
                // "go indoors" behaviors that stop what pawns do: a roofed shelter next to someone who needs one
                foreach (var (g, animals) in interrupters.Where(z => z.g.what == BehaviorDo.GoIndoors))
                {
                    var p = map.mapPawns.AllPawnsSpawned.FirstOrDefault(x => !x.Downed && x.Faction == Faction.OfPlayer && x.RaceProps.Humanlike != animals && StudioWhens.Check(g.conditions, x, g.any));
                    if (p == null) { Log.Message("[Studio Events] self test: go-indoors behavior - nobody needs it now"); continue; }
                    var c0 = p.Position + new IntVec3(6, 0, 0);
                    var room = CellRect.CenteredOn(c0, 2).ClipInsideMap(map);
                    foreach (var c in room.Cells) map.roofGrid.SetRoof(c, RoofDefOf.RoofConstructed);
                    foreach (var c in room.Corners) if (c.Standable(map)) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel), c, map);
                    shelterPawn = p;
                    Log.Message("[Studio Events] self test: go-indoors behavior - " + p.LabelShort + " needs a roof (" + string.Join(", ", g.conditions.Select(c => c.Explain(p))) + "); a shelter is built at " + c0);
                    break;
                }
                testStep = 2; testAt = now + 2500;
                return;
            }
            if (shelterPawn != null) Log.Message("[Studio Events] self test: go-indoors behavior - " + shelterPawn.LabelShort + " is " + (shelterPawn.Spawned && shelterPawn.Position.Roofed(shelterPawn.Map) ? "under the roof now OK" : "still outdoors (" + shelterPawn.CurJobDef?.defName + ")"));
            testAt = -1;
        }
    }
}
