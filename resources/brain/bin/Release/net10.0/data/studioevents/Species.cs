// Studio Events, part 14: SPECIES - androids, robots, golems, slimes, plant people, ghosts, insect people, reptiles, crabs,
// celestial beings… anything that is not quite human. On the race (ThingDef) a ModExtension_StudioSpecies says:
//  - hediffs it always has (its "nature": body switches like no bleeding / no pain / never hungry, a need like charge…);
//  - no aging; fed by sunlight; cold-blooded (slower when cold);
//  - REPAIR instead of healing: slow self-repair, a repair station it goes to by itself when hurt, and a repair job other
//    pawns do with materials (components, steel, stone…); missing parts that grow back after some days;
//  - MATERIALS (golems): a stone / steel / wood golem, coloured like its material and as tough as it.
// CompStudioPawnMaker on an item: when it appears (made at a bench from a chosen material) it becomes a new pawn of the
// colony, of that material: "building androids / golems in the colony".
// No Harmony: a game component looks at the species' pawns every 250 ticks; stat parts at start-up.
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
    public class ModExtension_StudioSpecies : DefModExtension
    {
        public List<HediffDef> hediffs;                 // always on (added again if removed)
        public bool noAging = false;
        public float sunFeedPerHour = 0f;               // food filled per hour under the open sky in daylight
        public float sunMinLight = 0.5f;
        public bool coldBlooded = false;
        public float warmFrom = 18f;                    // full speed from this temperature (°C); slower below
        public float coldestFactor = 0.4f;              // speed and work at 20 °C below "warmFrom"
        public float selfRepairPerDay = 0f;             // hit points healed per day, by itself
        public float regrowDays = 0f;                   // a lost part grows back after these days (0 = never)
        public List<ThingDef> repairStations;           // buildings it goes to by itself when hurt
        public float stationRepairPerHour = 20f;
        public float stationFuelPerPoint = 0.05f;       // fuel used per hit point (stations with fuel)
        public JobDef repairJob;                        // written by the Studio: the job of going to a station
        public List<ThingDef> repairWith;               // items other pawns repair it with
        public float repairPerItem = 15f;
        public JobDef repairOtherJob;                   // written by the Studio: repairing someone with an item
        public List<ThingDef> materials;                // golems: what it can be made of (stuff)
        public bool materialColor = true;               // takes the colour of its material
        public bool repairPermanent = true;             // repair also fixes scars / old wounds
        public List<Color> skinColors;                  // without HAR: skin colours picked from these (metal, green, pale…)
        public List<StudioColorRange> skinRanges;      // tones: a colour between "from" and "to" (e.g. light blue to dark blue)
        public List<StudioColorRange> hairRanges;
        public List<HeadTypeDef> headTypes;            // its own heads (each pawn gets one that fits its gender)
        public HediffDef sunHediff;                     // vampires: grows under the open sky by day, fades in the shade
        public float sunHediffPerHour = 0.25f;
        public HediffDef nightHediff;                   // werewolves: on at night, off by day
        public float nightBelowLight = 0.3f;
        public List<StudioThoughtSwap> thoughtSwaps;    // instead of a memory A it gets B (or nothing)
        public bool passNature = true;                  // children with another race also carry this species' nature (hybrids)
        public List<StudioHybrid> hybrids;              // children with race X are born as kind Y
    }

    public class StudioThoughtSwap { public ThoughtDef from; public ThoughtDef to; }
    public class StudioHybrid { public ThingDef with; public PawnKindDef child; }

    public class StudioColorRange
    {
        public Color from = Color.white, to = Color.white; public float weight = 1f;
        public Color Pick() => Color.Lerp(from, to, Rand.Value);
    }

    public class CompProperties_StudioSpecies : CompProperties { public CompProperties_StudioSpecies() { compClass = typeof(CompStudioSpecies); } }

    /// <summary>What one pawn of a species keeps: its material and the age it stays at.</summary>
    public class CompStudioSpecies : ThingComp
    {
        public ThingDef material;
        public long frozenAge = -1;
        public bool colored;
        public override void PostExposeData()
        {
            base.PostExposeData();
            Scribe_Defs.Look(ref material, "studioMaterial");
            Scribe_Values.Look(ref frozenAge, "studioFrozenAge", -1);
            Scribe_Values.Look(ref colored, "studioColored");
        }
        public override string CompInspectStringExtra() => material != null ? ("made of " + material.LabelAsStuff) : null;
    }

    public static class StudioSpecies
    {
        public static ModExtension_StudioSpecies Of(Pawn p) => p?.def.GetModExtension<ModExtension_StudioSpecies>();
        public static IEnumerable<Hediff_Injury> Injuries(Pawn p, bool permanent) => p.health.hediffSet.hediffs.OfType<Hediff_Injury>().Where(h => permanent || !h.IsPermanent());
        public static bool Hurt(Pawn p) { var x = Of(p); return x != null && Injuries(p, x.repairPermanent).Any(); }
        /// <summary>Heals this many hit points, worst wounds first; returns what was healed.</summary>
        public static float Repair(Pawn p, float points)
        {
            var x = Of(p); float left = points;
            foreach (var h in Injuries(p, x == null || x.repairPermanent).OrderByDescending(h => h.Severity).ToList())
            {
                if (left <= 0f) break;
                float d = Mathf.Min(left, h.Severity);
                if (h.IsPermanent()) { h.Severity -= d; if (h.Severity <= 0.001f) p.health.RemoveHediff(h); }
                else h.Heal(d);
                left -= d;
            }
            return points - left;
        }
        public static void SetMaterial(Pawn p, ThingDef stuff)
        {
            var c = p.TryGetComp<CompStudioSpecies>(); var x = Of(p);
            if (c == null || stuff == null) return;
            c.material = stuff; c.colored = false;
            Paint(p, c, x);
        }
        public static void Paint(Pawn p, CompStudioSpecies c, ModExtension_StudioSpecies x)
        {
            if (c.colored || c.material == null || x == null || !x.materialColor || p.story == null) return;
            c.colored = true;
            p.story.skinColorOverride = c.material.stuffProps?.color ?? c.material.graphicData?.color;
            p.Drawer?.renderer?.SetAllGraphicsDirty();
        }
        /// <summary>How tough a material is: its hit point factor as a stuff (granite 1.7, steel 1, wood 0.65…).</summary>
        public static float Toughness(ThingDef stuff)
        {
            var f = stuff?.stuffProps?.statFactors?.FirstOrDefault(s => s.stat == StatDefOf.MaxHitPoints);
            return f?.value ?? 1f;
        }
    }

    /// <summary>Armor from the material, slower when cold (cold-blooded), slower when heavy.</summary>
    public class StatPart_StudioSpecies : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn p) || !(StudioSpecies.Of(p) is ModExtension_StudioSpecies x)) return;
            var c = p.TryGetComp<CompStudioSpecies>();
            if (c?.material != null)
            {
                float t = StudioSpecies.Toughness(c.material);
                if (parentStat == StatDefOf.ArmorRating_Sharp) val += 0.25f * t;
                else if (parentStat == StatDefOf.ArmorRating_Blunt) val += 0.2f * t;
                else if (parentStat == StatDefOf.ArmorRating_Heat) val += 0.4f * (1f - Mathf.Clamp01(c.material.GetStatValueAbstract(StatDefOf.Flammability)));
                else if (parentStat == StatDefOf.MoveSpeed) val *= Mathf.Clamp(1.25f - 0.25f * t, 0.6f, 1.15f);
            }
            if (x.coldBlooded && p.Spawned && (parentStat == StatDefOf.MoveSpeed || parentStat == StatDefOf.WorkSpeedGlobal))
                val *= Cold(p, x);
        }
        public static float Cold(Pawn p, ModExtension_StudioSpecies x)
        {
            float temp = p.AmbientTemperature;
            return temp >= x.warmFrom ? 1f : Mathf.Lerp(x.coldestFactor, 1f, Mathf.InverseLerp(x.warmFrom - 20f, x.warmFrom, temp));
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (!(req.Thing is Pawn p) || !(StudioSpecies.Of(p) is ModExtension_StudioSpecies x)) return null;
            var lines = new List<string>();
            var c = p.TryGetComp<CompStudioSpecies>();
            if (c?.material != null) lines.Add(("made of " + c.material.LabelAsStuff));
            if (x.coldBlooded && p.Spawned && (parentStat == StatDefOf.MoveSpeed || parentStat == StatDefOf.WorkSpeedGlobal)) lines.Add("cold-blooded" + ": x" + Cold(p, x).ToStringPercent());
            return lines.Count == 0 ? null : string.Join("\n", lines);
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioSpeciesStartup
    {
        static StudioSpeciesStartup()
        {
            var races = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race != null && d.HasModExtension<ModExtension_StudioSpecies>()).ToList();
            if (races.Count == 0) return;
            foreach (var td in races)
            {
                if (td.comps == null) td.comps = new List<CompProperties>();
                if (!td.comps.Any(c => c is CompProperties_StudioSpecies)) td.comps.Add(new CompProperties_StudioSpecies());
            }
            foreach (var stat in new[] { StatDefOf.ArmorRating_Sharp, StatDefOf.ArmorRating_Blunt, StatDefOf.ArmorRating_Heat, StatDefOf.MoveSpeed, StatDefOf.WorkSpeedGlobal })
            {
                if (stat.parts == null) stat.parts = new List<StatPart>();
                if (!stat.parts.Any(p => p is StatPart_StudioSpecies)) stat.parts.Add(new StatPart_StudioSpecies { parentStat = stat });
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] species: " + string.Join(", ", races.Select(r => r.defName)));
        }
    }

    /// <summary>Every 250 ticks: natures kept, sunlight feeding, age frozen, self-repair, parts growing back, material colour.</summary>
    public class GameComponent_StudioSpecies : GameComponent
    {
        public GameComponent_StudioSpecies(Game game) { }
        bool any;
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            any = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.race != null && d.HasModExtension<ModExtension_StudioSpecies>());
            selfTestAt = SelfTest.On && any ? Find.TickManager.TicksGame + 180 : -1;
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        // newborns already looked at (hybrids)
        static HashSet<int> born = new HashSet<int>();
        public override void ExposeData()
        {
            base.ExposeData();
            var l = born.ToList(); Scribe_Collections.Look(ref l, "studioBorn", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.LoadingVars) born = new HashSet<int>();
            if (Scribe.mode == LoadSaveMode.PostLoadInit) born = new HashSet<int>(l ?? new List<int>());
        }
        void PerfTick()
        {
            if (!any) return;
            int now = Find.TickManager.TicksGame;
            if (selfTestAt >= 0 && now >= selfTestAt) SelfTestStep(now);
            if (now % 250 != 0) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    if (p.Dead) continue;
                    // a newborn of two different races: hybrid rules (once)
                    if (p.RaceProps.Humanlike && p.ageTracker.AgeBiologicalTicks < 60000 && born.Add(p.thingIDNumber)) { if (Hybrid(p) != p) continue; }
                    var x = StudioSpecies.Of(p);
                    if (x == null) continue;
                    Step(p, x);
                }
        }

        // HYBRIDS: a child of a mother and a father of different races. A rule "children with race X are kind Y" makes it a
        // Y (the newborn is replaced by one of that kind, with the same parents); otherwise it keeps its mother's race and
        // also carries the other parent's species nature (passNature), with a skin tone between both parents.
        public static Pawn Hybrid(Pawn p)
        {
            var mother = p.GetMother(); var father = p.GetFather();
            if (mother == null || father == null || mother.def == father.def) return p;
            var mx = StudioSpecies.Of(mother); var fx = StudioSpecies.Of(father);
            var kind = mx?.hybrids?.FirstOrDefault(h => h.with == father.def)?.child ?? fx?.hybrids?.FirstOrDefault(h => h.with == mother.def)?.child;
            if (kind != null && kind.race != p.def && p.Spawned)
            {
                try
                {
                    var req = new PawnGenerationRequest(kind, p.Faction, allowDowned: true, canGeneratePawnRelations: false, forceNoIdeo: true, fixedLastName: (p.Name as NameTriple)?.Last, developmentalStages: DevelopmentalStage.Newborn);
                    var child = PawnGenerator.GeneratePawn(req);
                    child.relations.AddDirectRelation(PawnRelationDefOf.Parent, mother);
                    child.relations.AddDirectRelation(PawnRelationDefOf.Parent, father);
                    var pos = p.Position; var map = p.Map;
                    p.relations.ClearAllRelations();
                    p.Destroy();
                    GenSpawn.Spawn(child, pos, map);
                    born.Add(child.thingIDNumber);   // the new child is not looked at again
                    if (Prefs.DevMode) Log.Message("[Studio Events] hybrid: the child of " + mother.def.defName + " and " + father.def.defName + " is born a " + kind.defName);
                    return child;
                }
                catch (Exception e) { Log.Warning("[Studio Events] hybrid " + kind.defName + ": " + e.Message); }
            }
            // the other parent's nature, and a skin between both
            var other = p.def == mother.def ? father : mother;
            var ox = StudioSpecies.Of(other);
            var got = new List<string>();
            if (ox != null && ox.passNature && ox.hediffs != null) foreach (var h in ox.hediffs) if (h != null && !p.health.hediffSet.HasHediff(h)) { p.health.AddHediff(h); got.Add(h.defName); }
            if ((ox != null || StudioSpecies.Of(p) != null) && p.story != null && p.def.GetType().Name == "ThingDef" && mother.story != null && father.story != null)
            {
                p.story.skinColorOverride = Color.Lerp(mother.story.SkinColor, father.story.SkinColor, Rand.Range(0.35f, 0.65f));
                var c = p.TryGetComp<CompStudioSpecies>(); if (c != null) c.colored = true;
                p.Drawer?.renderer?.SetAllGraphicsDirty();
            }
            if (Prefs.DevMode && (got.Count > 0 || ox != null)) Log.Message("[Studio Events] hybrid: child of " + mother.def.defName + " and " + father.def.defName + " stays " + p.def.defName + (got.Count > 0 ? ", carries " + string.Join(", ", got) : ""));
            return p;
        }
        public static void Step(Pawn p, ModExtension_StudioSpecies x)
        {
            var c = p.TryGetComp<CompStudioSpecies>();
            // its nature
            if (x.hediffs != null) foreach (var h in x.hediffs) if (h != null && !p.health.hediffSet.HasHediff(h)) p.health.AddHediff(h);
            // material (golems): the one it was made of, or one of its materials
            if (c != null && c.material == null && x.materials != null && x.materials.Count > 0) c.material = x.materials.RandomElement();
            if (c != null) StudioSpecies.Paint(p, c, x);
            if (c != null && !c.colored && c.material == null && p.story != null) Look(p, c, x);
            // no aging: the age it had when first seen
            if (x.noAging && c != null && p.ageTracker != null)
            {
                if (c.frozenAge < 0) c.frozenAge = p.ageTracker.AgeBiologicalTicks;
                else if (p.ageTracker.AgeBiologicalTicks > c.frozenAge) p.ageTracker.AgeBiologicalTicks = c.frozenAge;
            }
            // sunlight
            if (x.sunFeedPerHour > 0f && p.needs?.food != null && p.Map != null && !p.Position.Roofed(p.Map) && p.Map.skyManager.CurSkyGlow >= x.sunMinLight)
                p.needs.food.CurLevel += x.sunFeedPerHour * 0.1f * p.needs.food.MaxLevel;
            // sunlight that hurts (vampires): grows under the open sky by day, fades twice as fast in the shade
            if (x.sunHediff != null && p.Map != null)
            {
                bool sun = !p.Position.Roofed(p.Map) && p.Map.skyManager.CurSkyGlow >= x.sunMinLight;
                var h = p.health.hediffSet.GetFirstHediffOfDef(x.sunHediff);
                float shade = SunHook.cover?.Invoke(p) ?? 0f; if (shade > 0.99f) sun = false; if (sun) { if (h == null) { h = p.health.AddHediff(x.sunHediff); h.Severity = 0.001f; } h.Severity += x.sunHediffPerHour * 0.1f * (1f - shade); }
                else if (h != null) { h.Severity -= x.sunHediffPerHour * 0.2f; if (h.Severity <= 0.001f) p.health.RemoveHediff(h); }
            }
            // night form (werewolves)
            if (x.nightHediff != null && p.Map != null)
            {
                bool night = p.Map.skyManager.CurSkyGlow < x.nightBelowLight;
                var h = p.health.hediffSet.GetFirstHediffOfDef(x.nightHediff);
                if (night && h == null) { p.health.AddHediff(x.nightHediff); if (p.Faction == Faction.OfPlayer) Messages.Message(p.LabelShort + " changes with the night.", p, MessageTypeDefOf.NeutralEvent, false); }
                else if (!night && h != null) p.health.RemoveHediff(h);
            }
            // thoughts of its own: a memory A becomes B (or goes)
            if (x.thoughtSwaps != null && p.needs?.mood?.thoughts?.memories != null)
                foreach (var sw in x.thoughtSwaps)
                {
                    if (sw.from == null) continue;
                    var mem = p.needs.mood.thoughts.memories;
                    if (mem.GetFirstMemoryOfDef(sw.from) == null) continue;
                    mem.RemoveMemoriesOfDef(sw.from);
                    if (sw.to != null) mem.TryGainMemory(sw.to);
                }
            // self-repair (250 ticks = 1/240 of a day)
            if (x.selfRepairPerDay > 0f && StudioSpecies.Hurt(p)) StudioSpecies.Repair(p, x.selfRepairPerDay / 240f);
            // lost parts grow back
            if (x.regrowDays > 0f)
                foreach (var m in p.health.hediffSet.hediffs.OfType<Hediff_MissingPart>().ToList())
                    if (m.ageTicks > x.regrowDays * 60000f && m.Part != null && p.health.hediffSet.hediffs.Contains(m))
                    {
                        p.health.RestorePart(m.Part);
                        if (p.Faction == Faction.OfPlayer) Messages.Message((p.LabelShort + "'s " + m.Part.Label + " grew back."), p, MessageTypeDefOf.PositiveEvent);
                    }
        }

        // skin and hair colours (one colour or a tone between two), own heads - without HAR (HAR does its own when on)
        public static void Look(Pawn p, CompStudioSpecies c, ModExtension_StudioSpecies x)
        {
            c.colored = true;
            bool har = p.def.GetType().Name != "ThingDef";
            if (!har)
            {
                var skins = new List<(float w, Func<Color> pick)>();
                if (x.skinColors != null) foreach (var s in x.skinColors) { var k = s; skins.Add((1f, () => k)); }
                if (x.skinRanges != null) foreach (var r in x.skinRanges) { var k = r; skins.Add((k.weight, () => k.Pick())); }
                if (skins.Count > 0) p.story.skinColorOverride = skins.RandomElementByWeight(s => s.w).pick();
                if (x.hairRanges != null && x.hairRanges.Count > 0) p.story.HairColor = x.hairRanges.RandomElementByWeight(r => r.weight).Pick();
                if (x.headTypes != null && x.headTypes.Count > 0 && !x.headTypes.Contains(p.story.headType))
                {
                    var fit = x.headTypes.Where(h => h.gender == Gender.None || h.gender == p.gender).ToList();
                    if (fit.Count == 0) fit = x.headTypes;
                    p.story.headType = fit.RandomElement();
                }
            }
            p.Drawer?.renderer?.SetAllGraphicsDirty();
        }

        // self test: babies of two races - a species with a hybrid rule gives that kind; others carry the father's nature
        static void SelfTestBirths(Map map)
        {
            var kinds = DefDatabase<PawnKindDef>.AllDefsListForReading.Where(k => k.race != null && k.race.HasModExtension<ModExtension_StudioSpecies>()).GroupBy(k => k.race).Select(g => g.First()).ToList();
            var pairs = new List<(PawnKindDef m, PawnKindDef f)>();
            foreach (var k in kinds) { var h = k.race.GetModExtension<ModExtension_StudioSpecies>().hybrids?.FirstOrDefault(); var fk = h == null ? null : DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(q => q.race == h.with); if (fk != null) pairs.Add((k, fk)); }
            if (kinds.Count >= 2) pairs.Add((PawnKindDefOf.Colonist, kinds.First(k => k.race.GetModExtension<ModExtension_StudioSpecies>().passNature)));
            foreach (var (mk, fk) in pairs.Take(4))
            {
                try
                {
                    var at = CellFinder.RandomClosewalkCellNear(map.Center, map, 8);
                    var mother = PawnGenerator.GeneratePawn(new PawnGenerationRequest(mk, Faction.OfPlayer, fixedBiologicalAge: 30f, fixedGender: Gender.Female));
                    var father = PawnGenerator.GeneratePawn(new PawnGenerationRequest(fk, Faction.OfPlayer, fixedBiologicalAge: 30f, fixedGender: Gender.Male));
                    GenSpawn.Spawn(mother, at, map); GenSpawn.Spawn(father, at, map);
                    var baby = PawnGenerator.GeneratePawn(new PawnGenerationRequest(mk, Faction.OfPlayer, allowDowned: true, canGeneratePawnRelations: false, forceNoIdeo: true, developmentalStages: DevelopmentalStage.Newborn));
                    baby.relations.AddDirectRelation(PawnRelationDefOf.Parent, mother);
                    baby.relations.AddDirectRelation(PawnRelationDefOf.Parent, father);
                    GenSpawn.Spawn(baby, at, map);
                    born.Add(baby.thingIDNumber);
                    var after = Hybrid(baby);
                    Log.Message("[Studio Events] species test: baby of " + mk.race.defName + " (mother) and " + fk.race.defName + " (father) -> " + after.def.defName + (after != baby ? " (hybrid kind " + after.kindDef.defName + ")" : "") + ", parents " + (after.GetMother() == mother && after.GetFather() == father ? "OK" : "LOST") + ", hediffs: " + string.Join(", ", after.health.hediffSet.hediffs.Select(h => h.def.defName)));
                }
                catch (Exception e) { Log.Warning("[Studio Events] species test: baby " + mk.defName + " + " + fk.defName + " failed: " + e.Message); }
            }
        }
        // self test: a species with a thought swap gets memory A and ends up with B instead
        void SelfTestThoughts()
        {
            // sunlight sickness: stood under the open sky (by day it must grow); night form: with "night" below any light it
            // must come, and go again with the normal threshold by day
            foreach (var (p, _, _) in tested)
            {
                var x = StudioSpecies.Of(p);
                if (x?.sunHediff != null && p.Map.skyManager.CurSkyGlow >= x.sunMinLight && CellFinder.TryFindRandomCellNear(p.Position, p.Map, 20, c => c.Standable(p.Map) && !c.Roofed(p.Map), out var open))
                {
                    p.Position = open; p.Notify_Teleported();
                    for (int i = 0; i < 4; i++) Step(p, x);
                    var h = p.health.hediffSet.GetFirstHediffOfDef(x.sunHediff);
                    Log.Message("[Studio Events] species test: " + p.def.defName + " in the sun: " + (h != null ? "sunlight sickness " + h.Severity.ToString("0.00") + " (" + h.LabelBase + ") OK" : "no sickness (FAILED)"));
                }
                if (x?.nightHediff != null)
                {
                    float keep = x.nightBelowLight;
                    x.nightBelowLight = 2f; Step(p, x); bool on = p.health.hediffSet.HasHediff(x.nightHediff);
                    x.nightBelowLight = keep; Step(p, x); bool off = !p.health.hediffSet.HasHediff(x.nightHediff) || p.Map.skyManager.CurSkyGlow < keep;
                    Log.Message("[Studio Events] species test: " + p.def.defName + " night form at night " + (on ? "on" : "OFF") + ", by day " + (off ? "off" : "ON") + (on && off ? " OK" : " (FAILED)"));
                }
            }
            foreach (var (p, _, _) in tested)
            {
                var sw = StudioSpecies.Of(p)?.thoughtSwaps?.FirstOrDefault(w => w.from != null);
                if (sw == null || p.needs?.mood == null) continue;
                p.needs.mood.thoughts.memories.TryGainMemory(sw.from);
                Step(p, StudioSpecies.Of(p));
                var mem = p.needs.mood.thoughts.memories;
                Log.Message("[Studio Events] species test: " + p.def.defName + " thought " + sw.from.defName + " -> " + (sw.to?.defName ?? "nothing") + ": " + (mem.GetFirstMemoryOfDef(sw.from) == null && (sw.to == null || mem.GetFirstMemoryOfDef(sw.to) != null) ? "OK" : "FAILED"));
            }
        }

        // self test: one pawn of each species, hurt; a day later its wounds must be repaired (if it self-repairs) and its
        // age frozen; makers: an item of each turns into a pawn of its material
        int selfTestAt = -1, checkAt = -1;
        readonly List<(Pawn p, float hurt, long age)> tested = new List<(Pawn, float, long)>();
        void SelfTestStep(int now)
        {
            var map = Find.CurrentMap;
            if (map == null) { selfTestAt = -1; return; }
            if (checkAt < 0)
            {
                foreach (var kind in DefDatabase<PawnKindDef>.AllDefsListForReading.Where(k => k.race != null && k.race.HasModExtension<ModExtension_StudioSpecies>()).GroupBy(k => k.race).Select(g => g.First()).Take(20))
                {
                    try
                    {
                        var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, Faction.OfPlayer, allowDowned: true, fixedBiologicalAge: 25f));
                        GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(map.Center, map, 10), map);
                        var leg = p.health.hediffSet.GetNotMissingParts().FirstOrDefault(b => b.def.defName == "Leg") ?? p.health.hediffSet.GetNotMissingParts().FirstOrDefault(b => b.depth == BodyPartDepth.Outside);
                        p.TakeDamage(new DamageInfo(DamageDefOf.Cut, 6f, 0f, -1f, null, leg));
                        float hurt = StudioSpecies.Injuries(p, true).Sum(h => h.Severity);
                        tested.Add((p, hurt, p.ageTracker.AgeBiologicalTicks));
                        Log.Message("[Studio Events] species test: " + p.def.defName + " (" + p.def.GetType().Name + ") spawned, hurt " + hurt.ToString("0.0") + ", hediffs: " + string.Join(", ", p.health.hediffSet.hediffs.Select(h => h.def.defName)));
                    }
                    catch (Exception e) { Log.Warning("[Studio Events] species test: " + kind.defName + " failed: " + e.Message); }
                }
                foreach (var td in DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.comps != null && d.comps.Any(cp => cp is CompProperties_StudioPawnMaker)))
                {
                    var stuff = td.MadeFromStuff ? GenStuff.DefaultStuffFor(td) : null;
                    var item = ThingMaker.MakeThing(td, stuff);
                    GenSpawn.Spawn(item, CellFinder.RandomClosewalkCellNear(map.Center, map, 6), map);
                    Log.Message("[Studio Events] species test: maker " + td.defName + " made of " + (stuff?.defName ?? "-") + " placed");
                }
                SelfTestBirths(map);
                SelfTestThoughts();
                checkAt = now + 15000;
                return;
            }
            if (now < checkAt) { if ((checkAt - now) % 1000 == 0) Log.Message("[Studio Events] species test: checking in " + (checkAt - now) + " ticks"); return; }
            selfTestAt = -1;
            foreach (var (p, hurt, age) in tested)
            {
                if (p.Dead || p.Destroyed) { Log.Message("[Studio Events] species test: " + p.def.defName + " died"); continue; }
                var x = StudioSpecies.Of(p); var c = p.TryGetComp<CompStudioSpecies>();
                float left = StudioSpecies.Injuries(p, true).Sum(h => h.Severity);
                Log.Message("[Studio Events] species test: " + p.def.defName + " wounds " + hurt.ToString("0.0") + " -> " + left.ToString("0.0") + (x.selfRepairPerDay > 0 ? (left < hurt ? " (repaired OK)" : " (NOT repaired)") : "")
                    + (x.noAging ? (c != null && c.frozenAge >= 0 && p.ageTracker.AgeBiologicalTicks <= c.frozenAge + 250 && c.frozenAge < age + 15000 ? " age frozen OK" : " age NOT frozen") : "")
                    + (c?.material != null ? " material " + c.material.defName : "")
                    + (x.hediffs != null && x.hediffs.All(h => p.health.hediffSet.HasHediff(h)) ? " nature OK" : "")
                    + (x.sunHediff != null ? " sun hediff " + (p.health.hediffSet.GetFirstHediffOfDef(x.sunHediff)?.Severity.ToString("0.00") ?? "none") + " (sky " + p.Map.skyManager.CurSkyGlow.ToString("0.00") + (p.Position.Roofed(p.Map) ? ", roofed" : ", open") + ")" : "")
                    + (x.nightHediff != null ? " night form " + (p.health.hediffSet.HasHediff(x.nightHediff) ? "on" : "off") + " (sky " + p.Map.skyManager.CurSkyGlow.ToString("0.00") + ")" : ""));
            }
            foreach (var p in Find.CurrentMap.mapPawns.AllPawnsSpawned.Where(p => p.TryGetComp<CompStudioSpecies>()?.material != null && !tested.Any(t => t.p == p)))
                Log.Message("[Studio Events] species test: made " + p.def.defName + " of " + p.TryGetComp<CompStudioSpecies>().material.defName);
        }
    }

    // ---------------------------------------------------------------- making a pawn in the colony
    public class CompProperties_StudioPawnMaker : CompProperties
    {
        public PawnKindDef kind;
        public bool letter = true;
        public CompProperties_StudioPawnMaker() { compClass = typeof(CompStudioPawnMaker); }
    }
    /// <summary>The made item becomes a new pawn of the colony (of the item's material) on its first tick.</summary>
    public class CompStudioPawnMaker : ThingComp
    {
        public CompProperties_StudioPawnMaker Props => (CompProperties_StudioPawnMaker)props;
        public override void CompTick() { base.CompTick(); Make(); }
        public override void CompTickRare() { base.CompTickRare(); Make(); }
        public override void CompTickInterval(int delta) { base.CompTickInterval(delta); Make(); }
        void Make()
        {
            if (!parent.Spawned || Props.kind == null) return;
            var map = parent.Map; var at = parent.Position; var stuff = parent.Stuff;
            var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(Props.kind, Faction.OfPlayer, fixedBiologicalAge: 20f, fixedChronologicalAge: 0f, allowDowned: true, forceNoBackstory: false));
            parent.Destroy();
            GenSpawn.Spawn(p, at, map);
            if (stuff != null) StudioSpecies.SetMaterial(p, stuff);
            if (Props.letter) Find.LetterStack.ReceiveLetter(("New " + p.KindLabel), (p.LabelShort + " was made" + (stuff != null ? " of " + stuff.LabelAsStuff : "") + " and joins the colony."), LetterDefOf.PositiveEvent, p);
        }
    }

    // ---------------------------------------------------------------- repair at a station (it goes by itself)
    public class JobGiver_StudioRepairStation : ThinkNode_JobGiver
    {
        protected override Job TryGiveJob(Pawn pawn)
        {
            var x = StudioSpecies.Of(pawn);
            if (x?.repairStations == null || x.repairJob == null || pawn.Drafted || pawn.Downed || !StudioSpecies.Hurt(pawn)) return null;
            if (pawn.Faction != Faction.OfPlayer && !pawn.IsPrisonerOfColony) return null;
            var st = GenClosest.ClosestThingReachable(pawn.Position, pawn.Map, ThingRequest.ForGroup(ThingRequestGroup.BuildingArtificial), PathEndMode.InteractionCell, TraverseParms.For(pawn), 9999f,
                t => x.repairStations.Contains(t.def) && JobDriver_StudioRepairStation.Works(t) && pawn.CanReserve(t));
            return st == null ? null : JobMaker.MakeJob(x.repairJob, st);
        }
    }
    public class JobDriver_StudioRepairStation : JobDriver
    {
        public static bool Works(Thing t)
        {
            var pw = t.TryGetComp<CompPowerTrader>(); if (pw != null && !pw.PowerOn) return false;
            var f = t.TryGetComp<CompRefuelable>(); if (f != null && !f.HasFuel) return false;
            return !t.IsForbidden(Faction.OfPlayer);
        }
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.A, TargetA.Thing.def.hasInteractionCell ? PathEndMode.InteractionCell : PathEndMode.Touch);
            var fix = ToilMaker.MakeToil("StudioRepair");
            fix.defaultCompleteMode = ToilCompleteMode.Never;
            fix.tickAction = () =>
            {
                var x = StudioSpecies.Of(pawn); var st = TargetA.Thing;
                if (x == null || !Works(st) || !StudioSpecies.Hurt(pawn)) { ReadyForNextToil(); return; }
                if (!pawn.IsHashIntervalTick(250)) return;
                float done = StudioSpecies.Repair(pawn, x.stationRepairPerHour * 0.1f);
                st.TryGetComp<CompRefuelable>()?.ConsumeFuel(done * x.stationFuelPerPoint);
            };
            fix.WithEffect(() => DefDatabase<EffecterDef>.GetNamedSilentFail("Repair") ?? EffecterDefOf.ConstructMetal, TargetIndex.A);
            fix.handlingFacing = true;
            yield return fix;
        }
    }

    // ---------------------------------------------------------------- repair by another pawn, with an item
    /// <summary>Doctors (or whoever has the work type) repair hurt pawns of the species that lie down or stand still.</summary>
    public class WorkGiver_StudioRepairOther : WorkGiver_Scanner
    {
        public override PathEndMode PathEndMode => PathEndMode.Touch;
        public override IEnumerable<Thing> PotentialWorkThingsGlobal(Pawn pawn) => pawn.Map.mapPawns.AllPawnsSpawned.Where(p => (p.Faction == Faction.OfPlayer || p.IsPrisonerOfColony) && StudioSpecies.Of(p)?.repairWith != null);
        public override bool ShouldSkip(Pawn pawn, bool forced = false) => !DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.GetModExtension<ModExtension_StudioSpecies>()?.repairWith != null);
        public override Job JobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            if (!(t is Pawn p) || p == pawn || !(StudioSpecies.Of(p) is ModExtension_StudioSpecies x) || x.repairOtherJob == null || !StudioSpecies.Hurt(p)) return null;
            if (!forced && !(p.Downed || p.InBed())) return null;
            if (!pawn.CanReserve(p, 1, -1, null, forced)) return null;
            var item = GenClosest.ClosestThingReachable(pawn.Position, pawn.Map, ThingRequest.ForGroup(ThingRequestGroup.HaulableEver), PathEndMode.Touch, TraverseParms.For(pawn), 9999f,
                i => x.repairWith.Contains(i.def) && !i.IsForbidden(pawn) && pawn.CanReserve(i, 1, 1, null, forced));
            if (item == null) { JobFailReason.Is(("needs " + string.Join(", ", x.repairWith.Select(d => d.label)))); return null; }
            var j = JobMaker.MakeJob(x.repairOtherJob, p, item); j.count = 1;
            return j;
        }
    }
    public class JobDriver_StudioRepairOther : JobDriver
    {
        Pawn Patient => (Pawn)job.targetA.Thing;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(job.targetA, job, 1, -1, null, errorOnFailed) && pawn.Reserve(job.targetB, job, 1, 1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedNullOrForbidden(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.ClosestTouch).FailOnDespawnedNullOrForbidden(TargetIndex.B);
            yield return Toils_Haul.StartCarryThing(TargetIndex.B);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var work = Toils_General.Wait(300, TargetIndex.A);
            work.initAction = () => { if (!Patient.Downed && !Patient.InBed()) PawnUtility.ForceWait(Patient, 320, pawn); };
            work.WithProgressBarToilDelay(TargetIndex.A);
            work.WithEffect(() => DefDatabase<EffecterDef>.GetNamedSilentFail("Repair") ?? EffecterDefOf.ConstructMetal, TargetIndex.A);
            yield return work;
            var done = ToilMaker.MakeToil("StudioRepairDone");
            done.initAction = () =>
            {
                var x = StudioSpecies.Of(Patient);
                var carried = pawn.carryTracker.CarriedThing;
                if (x == null || carried == null) return;
                float healed = StudioSpecies.Repair(Patient, x.repairPerItem);
                carried.SplitOff(1).Destroy();
                if (Prefs.DevMode) Log.Message("[Studio Events] " + pawn.LabelShort + " repaired " + Patient.LabelShort + " (" + healed.ToString("0.0") + " points)");
                if (StudioSpecies.Hurt(Patient)) { var again = new WorkGiver_StudioRepairOther().JobOnThing(pawn, Patient); if (again != null) pawn.jobs.jobQueue.EnqueueFirst(again); }
            };
            done.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return done;
        }
    }
}
