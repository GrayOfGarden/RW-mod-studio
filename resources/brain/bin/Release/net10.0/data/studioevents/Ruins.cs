// Studio Events: RUINS WITH A HISTORY (plan 4, K10). A painted place (LayoutDef) can say what happened to it: <history>.
//  - what is broken (it falls more where it was hit), what grew inside, dirt, the dead (as old as the ruin), things left behind;
//  - pages written by somebody who was there ("{dead1}" is the name of the first body): read with right-click; when all of them
//    have been read, the hidden stash is found; - and whoever lives there now.
// Everything is rolled each time the place is made: the plan is the same, the ruin is not.
// Compiled with the other Studio Events files into the mod (namespace __NS__). Licence: MIT (this file only).
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.AI.Group;

namespace __NS__
{
    /// <summary>Things on the cells of some letters of the plan (empty = anywhere inside).</summary>
    public class LayoutScatter : StudioScatterThing { public string at = ""; public float chance = 1f; }

    public class LayoutDead
    {
        public PawnKindDef kind; public IntRange count = IntRange.One; public string at = "";
        public DamageDef by; public bool gear = true;
    }

    public class LayoutDweller
    {
        public PawnKindDef kind; public IntRange count = new IntRange(2, 4); public string at = "";
        public FactionDef faction; public bool hostile = true, asleep = false;
    }

    public class LayoutPage
    {
        [MustTranslate] public string title; [MustTranslate] public string text; public string at = "";
    }

    public class LayoutHistory
    {
        public FloatRange years = new FloatRange(40f, 80f);
        public float broken = 0.3f;                  // part of the walls that is gone
        public int hits = 1;                         // places where it was hit: it falls more around them
        public float roofLeft = 0.6f;                // part of the roof that is still there
        public float furnitureLeft = 0.8f;
        public FloatRange health = new FloatRange(0.3f, 0.9f);
        public List<ThingDef> dirt = new List<ThingDef>(); public float dirtAmount = 0.15f;
        public float plants = 0f;                    // part of the open floor with the map's plants growing on it
        public List<LayoutDead> dead = new List<LayoutDead>();
        public List<LayoutScatter> things = new List<LayoutScatter>();
        public List<LayoutDweller> now = new List<LayoutDweller>();
        public ThingDef page; public List<LayoutPage> pages = new List<LayoutPage>();
        public List<LayoutScatter> stash = new List<LayoutScatter>();       // found when every page has been read
        [MustTranslate] public string stashTitle; [MustTranslate] public string stashText;
    }

    /// <summary>What the map remembers of each ruin: who died there, what has been read, where the stash is.</summary>
    public class StudioRuin : IExposable
    {
        public int id; public LayoutDef layout; public IntVec3 stash; public bool found;
        public List<string> names = new List<string>(); public List<int> read = new List<int>();
        public void ExposeData()
        {
            Scribe_Values.Look(ref id, "id"); Scribe_Defs.Look(ref layout, "layout"); Scribe_Values.Look(ref stash, "stash"); Scribe_Values.Look(ref found, "found");
            Scribe_Collections.Look(ref names, "names", LookMode.Value); Scribe_Collections.Look(ref read, "read", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { names = names ?? new List<string>(); read = read ?? new List<int>(); }
        }
    }

    public class MapComponent_StudioRuins : MapComponent
    {
        public List<StudioRuin> ruins = new List<StudioRuin>();
        public MapComponent_StudioRuins(Map map) : base(map) { }
        public override void ExposeData()
        {
            Scribe_Collections.Look(ref ruins, "ruins", LookMode.Deep);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { ruins = ruins ?? new List<StudioRuin>(); ruins.RemoveAll(r => r?.layout == null); }
        }
    }

    public static class StudioRuins
    {
        /// <summary>Who still stands: a chance for each cell, lower near the places that were hit.</summary>
        public static Func<IntVec3, bool> Fall(LayoutHistory h, List<IntVec3> cells)
        {
            var hits = new List<IntVec3>(); for (int i = 0; i < h.hits && cells.Count > 0; i++) hits.Add(cells.RandomElement());
            float broken = Mathf.Clamp01(h.broken), radius = Mathf.Max(3f, Mathf.Sqrt(Mathf.Max(1, cells.Count)) * 0.45f);
            return c =>
            {
                float near = hits.Count == 0 ? 1f : Mathf.Clamp01(1f - hits.Min(x => x.DistanceTo(c)) / radius);
                return !Rand.Chance(Mathf.Clamp01(broken * (hits.Count == 0 ? 1f : 0.45f + 1.8f * near)));
            };
        }

        static List<IntVec3> Of(Dictionary<char, List<IntVec3>> by, string at)
        {
            var l = string.IsNullOrEmpty(at) ? by.Values.SelectMany(x => x).ToList() : at.Where(by.ContainsKey).SelectMany(ch => by[ch]).ToList();
            return l;
        }

        /// <summary>After the plan is built. by = the walkable floor cells of each letter; returns who lives there now.</summary>
        public static List<Pawn> Finish(LayoutDef def, Map map, IntVec3 center, Dictionary<char, List<IntVec3>> by, Faction enemies)
        {
            var h = def.history; var made = new List<Pawn>(); var inside = by.Values.SelectMany(x => x).ToList(); if (inside.Count == 0) return made;
            bool Free(IntVec3 c) => c.InBounds(map) && c.Standable(map);
            // the roof that no wall holds any more has already come down
            // (a piece that falls may leave the next one without support: again until nothing moves; also over the walls that fell)
            var area = CellRect.CenteredOn(center, def.Width + 4, def.Height + 4).ClipInsideMap(map);
            for (int again = 0; again < 12; again++) { var loose = area.Cells.Where(c => c.GetRoof(map) == RoofDefOf.RoofConstructed && !RoofCollapseUtility.WithinRangeOfRoofHolder(c, map)).ToList(); if (loose.Count == 0) break; foreach (var c in loose) map.roofGrid.SetRoof(c, null); }
            var ruin = new StudioRuin { layout = def }; var comp = map.GetComponent<MapComponent_StudioRuins>(); if (comp != null) { ruin.id = comp.ruins.Count; comp.ruins.Add(ruin); }
            // the dead
            foreach (var d in h.dead)
            {
                if (d.kind == null) continue;
                for (int i = d.count.RandomInRange; i > 0; i--)
                {
                    var cells = Of(by, d.at).Where(Free).ToList(); if (cells.Count == 0) break;
                    try { var name = Body(map, cells.RandomElement(), d, h.years.RandomInRange); if (name != null) ruin.names.Add(name); }
                    catch (Exception e) { Log.Warning("[Studio Events] ruin " + def.defName + ": a body could not be made: " + e.Message); }
                }
            }
            // somebody wrote the pages, even if nobody died here
            if (!h.pages.NullOrEmpty() && ruin.names.Count < 2) for (int i = ruin.names.Count; i < 2; i++) ruin.names.Add(SomeName());
            foreach (var s in h.things) if (Rand.Chance(s.chance)) StudioScatter.Put(map, s, Of(by, s.at));
            if (!h.dirt.NullOrEmpty()) foreach (var c in inside) if (Rand.Chance(h.dirtAmount)) FilthMaker.TryMakeFilth(c, map, h.dirt.RandomElement(), Rand.RangeInclusive(1, 2));
            if (h.plants > 0f)
            {
                var kinds = map.Biome?.AllWildPlants?.Where(p => p.plant != null && !p.plant.IsTree).ToList();
                if (!kinds.NullOrEmpty()) foreach (var c in inside)
                    if (Rand.Chance(h.plants * (c.Roofed(map) ? 0.3f : 1f)) && c.GetEdifice(map) == null && c.GetFirstItem(map) == null && c.GetPlant(map) == null)
                    { var p = (Plant)ThingMaker.MakeThing(kinds.RandomElement()); p.Growth = Rand.Range(0.4f, 1f); map.terrainGrid.SetTerrain(c, TerrainDefOf.Soil); GenSpawn.Spawn(p, c, map); }
            }
            // the pages, each one where it was left
            if (h.page != null) for (int i = 0; i < h.pages.Count; i++)
            {
                var cells = Of(by, h.pages[i].at).Where(c => Free(c) && c.GetFirstItem(map) == null).ToList(); if (cells.Count == 0) cells = inside.Where(Free).ToList(); if (cells.Count == 0) break;
                var t = ThingMaker.MakeThing(h.page); var note = t.TryGetComp<CompStudioPage>(); if (note != null) { note.layout = def; note.page = i; note.ruin = ruin.id; note.names = ruin.names.ToList(); }
                GenPlace.TryPlaceThing(t, cells.RandomElement(), map, ThingPlaceMode.Near); t.SetForbidden(true, false);
            }
            ruin.stash = inside.Where(Free).RandomElementWithFallback(center);
            // whoever lives there now
            foreach (var w in h.now)
            {
                if (w.kind == null) continue; var r = w.kind.RaceProps; Faction fac = null;
                if (w.hostile) fac = w.faction != null ? Find.FactionManager.FirstFactionOfDef(w.faction) ?? enemies : r.IsMechanoid ? Faction.OfMechanoids : r.Insect ? Faction.OfInsects : r.Humanlike ? enemies : null;
                var group = new List<Pawn>();
                for (int i = w.count.RandomInRange; i > 0; i--)
                {
                    var cells = Of(by, w.at).Where(Free).ToList(); if (cells.Count == 0) cells = inside.Where(Free).ToList(); if (cells.Count == 0) break;
                    var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(w.kind, fac)); GenSpawn.Spawn(p, cells.RandomElement(), map); group.Add(p); made.Add(p);
                    if (w.hostile && fac == null && r.Animal && !w.asleep) p.mindState?.mentalStateHandler?.TryStartMentalState(MentalStateDefOf.ManhunterPermanent, null, true);
                    if (w.asleep && fac == null && p.jobs != null) p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.LayDown, p.Position), JobCondition.InterruptForced);
                }
                // asleep: nobody gets up until somebody comes near or attacks; awake: they defend the place
                if (fac != null && group.Count > 0) LordMaker.MakeNewLord(fac, w.asleep ? new LordJob_SleepThenAssaultColony(fac) : (LordJob)new LordJob_DefendBase(fac, center, 25000), map, group);
            }
            if (Prefs.DevMode) Log.Message("[Studio Events] ruin " + def.defName + " at " + center + ": " + ruin.names.Count + " names, " + h.pages.Count + " pages, " + made.Count + " living there");
            return made;
        }

        static string SomeName()
        {
            var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Villager, null, forceNoGear: true)); var n = p.Name?.ToStringShort ?? p.LabelShort;
            if (!p.Destroyed) p.Destroy(); return n;
        }

        /// <summary>A body that has been here for years. Returns its name (null for animals).</summary>
        static string Body(Map map, IntVec3 cell, LayoutDead d, float years)
        {
            bool person = d.kind.RaceProps.Humanlike;
            var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(d.kind, null, forceGenerateNewPawn: true, canGeneratePawnRelations: false, forceNoGear: !d.gear));
            var name = person ? p.Name?.ToStringShort : null;
            if (!p.Dead) HealthUtility.SimulateKilled(p, d.by ?? DamageDefOf.Blunt);
            var corpse = p.Corpse; if (corpse == null) return null;
            if (p.relations != null) p.relations.hidePawnRelations = true;
            corpse.Age = (int)Mathf.Min(years * 3600000f, 1500000000f);
            var rot = corpse.TryGetComp<CompRottable>(); if (rot != null) rot.RotProgress += Mathf.Min(corpse.Age, 60000f * 400f);     // bones
            GenSpawn.Spawn(corpse, cell, map); corpse.SetForbidden(true, false);
            return name;
        }

        public static string Fill(string s, List<string> names)
        {
            if (string.IsNullOrEmpty(s) || names == null) return s;
            for (int i = 0; i < 6; i++) if (s.Contains("{dead" + (i + 1) + "}")) s = s.Replace("{dead" + (i + 1) + "}", names.Count == 0 ? "?" : names[i % names.Count]);
            return s;
        }

        /// <summary>Opens a page. When the last one of the ruin has been read, the stash is found.</summary>
        public static void Read(CompStudioPage c, Pawn reader)
        {
            var h = c.layout?.history; if (h == null || c.page >= h.pages.Count) return;
            var p = h.pages[c.page]; var map = c.parent.MapHeld;
            var ruin = map?.GetComponent<MapComponent_StudioRuins>()?.ruins.FirstOrDefault(r => r.id == c.ruin && r.layout == c.layout);
            if (ruin != null && !ruin.read.Contains(c.page)) ruin.read.Add(c.page);
            var node = new DiaNode(Fill(p.text, c.names)); node.options.Add(new DiaOption("OK".Translate()) { resolveTree = true });
            Find.WindowStack.Add(new Dialog_NodeTree(node, false, false, Fill(p.title, c.names)));
            if (ruin == null || ruin.found || ruin.read.Count < h.pages.Count || h.stash.NullOrEmpty()) return;
            ruin.found = true; var at = ruin.stash.InBounds(map) ? ruin.stash : c.parent.PositionHeld; var things = new List<Thing>();
            foreach (var s in h.stash)
            {
                if (s.thing == null || !Rand.Chance(s.chance)) continue; int left = s.count.RandomInRange;
                while (left > 0) { var t = ThingMaker.MakeThing(s.thing, s.thing.MadeFromStuff ? s.stuff ?? GenStuff.RandomStuffFor(s.thing) : null); t.stackCount = Mathf.Clamp(left, 1, Mathf.Max(1, s.thing.stackLimit)); left -= t.stackCount; if (GenPlace.TryPlaceThing(t, at, map, ThingPlaceMode.Near)) things.Add(t); else break; }
            }
            if (things.Count > 0) Find.LetterStack.ReceiveLetter(Fill(h.stashTitle ?? c.layout.LabelCap, ruin.names), Fill(h.stashText ?? "", ruin.names).Replace("{reader}", reader?.LabelShort ?? "?"), LetterDefOf.PositiveEvent, new LookTargets(things));
        }
    }

    public class CompProperties_StudioPage : CompProperties
    {
        [MustTranslate] public string readLabel = "Read it"; [MustTranslate] public string readOn = "read";
        public CompProperties_StudioPage() { compClass = typeof(CompStudioPage); }
    }

    /// <summary>A page of a ruin: right-click with somebody to read it (or its button, when there is anybody on the map).</summary>
    public class CompStudioPage : ThingComp
    {
        public LayoutDef layout; public int page, ruin; public List<string> names = new List<string>();
        CompProperties_StudioPage P => (CompProperties_StudioPage)props;
        LayoutPage Page => layout?.history != null && page < layout.history.pages.Count ? layout.history.pages[page] : null;
        public override void PostExposeData()
        {
            Scribe_Defs.Look(ref layout, "layout"); Scribe_Values.Look(ref page, "page"); Scribe_Values.Look(ref ruin, "ruin"); Scribe_Collections.Look(ref names, "names", LookMode.Value);
        }
        public override string TransformLabel(string label) => Page == null ? label : label + " (" + (page + 1) + "/" + layout.history.pages.Count + ")";
        public override bool AllowStackWith(Thing other) => false;
        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn selPawn)
        {
            if (Page == null) yield break;
            if (!selPawn.CanReach(parent, PathEndMode.Touch, Danger.Deadly)) { yield return new FloatMenuOption(P.readLabel + ": " + "NoPath".Translate(), null); yield break; }
            yield return new FloatMenuOption(P.readLabel, () => { selPawn.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, parent.Position), JobTag.Misc); Waiting.Add((selPawn, this)); });
        }
        // who is on the way to read what
        static readonly List<(Pawn who, CompStudioPage page)> Waiting = new List<(Pawn, CompStudioPage)>();
        public static void Tick()
        {
            for (int i = Waiting.Count - 1; i >= 0; i--)
            {
                var (who, pg) = Waiting[i];
                if (who == null || !who.Spawned || who.Downed || pg.parent.MapHeld != who.Map) { Waiting.RemoveAt(i); continue; }
                if (who.Position.DistanceTo(pg.parent.PositionHeld) < 2.9f) { Waiting.RemoveAt(i); StudioRuins.Read(pg, who); }
                else if (who.CurJobDef != JobDefOf.Goto) Waiting.RemoveAt(i);        // sent to do something else
            }
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            if (Page == null || !parent.Spawned) yield break;
            var near = parent.Map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed).OrderBy(p => p.Position.DistanceToSquared(parent.Position)).FirstOrDefault(); if (near == null) yield break;
            yield return new Command_Action { defaultLabel = P.readLabel, defaultDesc = Page.title ?? "", icon = parent.def.uiIcon, action = () => { near.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, parent.Position), JobTag.Misc); Waiting.Add((near, this)); } };
        }
    }

    public class GameComponent_StudioPages : GameComponent
    {
        public GameComponent_StudioPages(Game game) { }
        public override void GameComponentTick() { if (Find.TickManager.TicksGame % 15 == 0) CompStudioPage.Tick(); }
    }
}
