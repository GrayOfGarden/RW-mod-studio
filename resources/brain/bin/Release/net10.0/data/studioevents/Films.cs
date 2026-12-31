// MOVING PICTURES (card "🎞 It moves", app/renderer/spritefilm.js). A thing, a weapon, a projectile or an animal with several pictures.
//  - The first picture is the usual one (texPath). The others are in a folder with its name: Name/f2, Name/f3... (or Name/f2_south, f2_east, f2_north).
//    When the picture is itself a folder (one of three at random, or by the amount) they are in folders beside it: Name_f2, Name_f3...
//  - CompProperties_StudioFilm on the ThingDef (of an animal: on its race): how many, how fast, in which order, and when it moves.
//  - The game keeps drawing its usual picture: StudioFilms puts a wrapper around it that answers with the picture of this moment. A thing that was drawn once
//    on the map (items, buildings) is drawn every time instead, so a map with thousands of them would notice it.
//  - Action_Film: a rule or a story makes it move once, all the time for some hours, or stand still.
// The time is the time of the game: paused, it stands still.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum FilmOrder { Loop, BackForth, Random, OpenClose }   // OpenClose: to the last one while it is true, and back when it is not (a lid, a door, a flower)
    public enum FilmPlay { Normal, Once, Moving, Still }

    public class CompProperties_StudioFilm : CompProperties
    {
        public int frames = 4, ticks = 8;                  // how many pictures (with the first), and how long each one stays (60 ticks = 1 second)
        public FilmOrder order = FilmOrder.Loop;
        public bool together;                              // all of them at the same time; false = each one starts at its own moment
        public bool any;                                   // one condition is enough
        public List<StudioThingWhen> things;               // it moves only while... (nothing = always): about the thing
        public List<StudioWhen> conditions;                // about the animal, or about whoever holds it
        public CompProperties_StudioFilm() { compClass = typeof(CompStudioFilm); }
        public bool Always => things.NullOrEmpty() && conditions.NullOrEmpty();
        public override IEnumerable<string> ConfigErrors(ThingDef d)
        {
            foreach (var e in base.ConfigErrors(d)) yield return e;
            if (frames < 2) yield return "a moving picture needs 2 pictures or more"; if (ticks < 1) yield return "ticks of a moving picture must be 1 or more";
        }
        /// <summary>Which picture, n steps after it began. going = it still has a reason to move.</summary>
        public int At(int n, int seed)
        {
            if (n < 0) n = 0;
            switch (order)
            {
                case FilmOrder.BackForth: { int m = Mathf.Max(1, frames * 2 - 2), k = n % m; return k < frames ? k : m - k; }
                case FilmOrder.Random: return Mathf.Abs(Gen.HashCombineInt(seed, n)) % frames;
                case FilmOrder.OpenClose: return Mathf.Min(n, frames - 1);
                default: return n % frames;
            }
        }
        public int Round => order == FilmOrder.BackForth ? Mathf.Max(1, frames * 2 - 2) : frames;
    }

    public class CompStudioFilm : ThingComp
    {
        public CompProperties_StudioFilm Props => (CompProperties_StudioFilm)props;
        bool on; int from, off, looked = -9999, until; FilmPlay play;
        public bool On => on;
        static int Now => Find.TickManager?.TicksGame ?? 0;
        int Seed => Props.together ? 0 : Mathf.Abs(Gen.HashCombineInt(parent.thingIDNumber, 7919)) % 9973;

        bool Want()
        {
            if (play != FilmPlay.Normal) { if (Now < until) return play != FilmPlay.Still; play = FilmPlay.Normal; }
            if (Props.Always) return true; if (parent is Pawn q && q.Dead) return false;
            var p = parent as Pawn ?? StudioThingWhen.Holder(parent); int t = Props.things?.Count ?? 0, c = Props.conditions?.Count ?? 0;
            if (Props.any) return t > 0 && Props.things.Any(x => x.Check(parent)) || c > 0 && p != null && Props.conditions.Any(x => x.Check(p));
            return (t == 0 || Props.things.All(x => x.Check(parent))) && (c == 0 || p != null && Props.conditions.All(x => x.Check(p)));
        }
        /// <summary>Has it a reason to move? Asked twice a second, only by the main thread.</summary>
        public void Refresh(bool now = false)
        {
            int t = Now; if (!now && t - looked < 30 && t >= looked) return; looked = t; bool w = Want(); if (w == on) return;
            // a lid that was half open goes on from where it is
            if (Props.order == FilmOrder.OpenClose) { int k = Frame; on = w; if (w) from = t - k * Props.ticks; else off = t - (Props.frames - 1 - k) * Props.ticks; return; }
            on = w; if (w) from = t - (Props.together ? t % (Props.Round * Props.ticks) : play == FilmPlay.Once ? 0 : Seed % (Props.Round * Props.ticks)); else off = t;
        }
        /// <summary>Which picture is seen now (0 = the usual one). Only reads: animals are drawn by several threads.</summary>
        public int Frame
        {
            get
            {
                int t = Now, k = Props.ticks;
                if (Props.order == FilmOrder.OpenClose) return on ? Mathf.Clamp((t - from) / k, 0, Props.frames - 1) : off == 0 ? 0 : Mathf.Clamp(Props.frames - 1 - (t - off) / k, 0, Props.frames - 1);
                if (on) return Props.At((t - from) / k, Seed); if (off == 0) return 0;
                int n = (t - from) / k, end = ((off - from) / k + Props.Round - 1) / Props.Round * Props.Round;      // it finishes the round it was in
                return Props.order == FilmOrder.Random || n >= end ? 0 : Props.At(n, Seed);
            }
        }
        public void Play(FilmPlay how, float hours)
        {
            play = how; int t = Now; until = how == FilmPlay.Once ? t + Mathf.Max(1, Props.Round * Props.ticks - 1) : t + Mathf.RoundToInt(hours * 2500f);
            if (how == FilmPlay.Once && Props.order != FilmOrder.OpenClose) { on = true; from = t; looked = t; if (parent.Spawned || parent.ParentHolder != null) GameComponent_StudioFilms.Later(this, until); return; }
            Refresh(true); if (how == FilmPlay.Once) GameComponent_StudioFilms.Later(this, until);
        }
        public override void PostSpawnSetup(bool respawningAfterLoad) { base.PostSpawnSetup(respawningAfterLoad); if (!respawningAfterLoad) Refresh(true); }
        public override void CompTick() { base.CompTick(); if (parent.thingIDNumber % 30 == Now % 30) Refresh(); }
        public override void PostExposeData()
        {
            base.PostExposeData(); Scribe_Values.Look(ref on, "studioFilmOn"); Scribe_Values.Look(ref from, "studioFilmFrom"); Scribe_Values.Look(ref off, "studioFilmOff"); Scribe_Values.Look(ref until, "studioFilmUntil"); Scribe_Values.Look(ref play, "studioFilmPlay");
        }
    }

    /// <summary>The picture of the game with the others around it.</summary>
    public class Graphic_StudioFilm : Graphic
    {
        Graphic inner; Graphic[] all; CompProperties_StudioFilm film; bool alone;      // alone: nobody tells which thing is drawn (projectiles)
        readonly Dictionary<(Shader, Color, Color), Graphic_StudioFilm> coloured = new Dictionary<(Shader, Color, Color), Graphic_StudioFilm>();
        public Graphic_StudioFilm() { }
        public Graphic_StudioFilm(Graphic g, CompProperties_StudioFilm f, bool alone) { Set(g, f, alone); }
        public Graphic Inner => inner; public int Count => all.Length;
        void Set(Graphic g, CompProperties_StudioFilm f, bool alone)
        {
            // weapons and items lie on the ground at any angle (Graphic_RandomRotated): each of the pictures does
            var turned = g as Graphic_RandomRotated; var one = turned != null ? turned.SubGraphic : g;
            inner = g; film = f; this.alone = alone; data = one.data ?? g.data; path = one.path; maskPath = one.maskPath; color = one.color; colorTwo = one.colorTwo; drawSize = g.drawSize;
            var l = new List<Graphic> { g };
            for (int i = 2; i <= f.frames; i++)
            {
                bool folder = one is Graphic_Collection, multi = one is Graphic_Multi; string p = one.path + (folder ? "_f" : "/f") + i;
                if (folder ? !ContentFinder<Texture2D>.GetAllInFolder(p).Any() : ContentFinder<Texture2D>.Get(multi ? p + "_south" : p, false) == null && (!multi || ContentFinder<Texture2D>.Get(p + "_north", false) == null)) { Log.Warning("[Studio] moving picture " + one.path + ": the picture f" + i + " is missing, it will move with " + l.Count); break; }
                var next = GraphicDatabase.Get(one.GetType(), p, one.Shader, one.drawSize, one.color, one.colorTwo, one.data, null); l.Add(turned != null ? new Graphic_RandomRotated(next, one.data?.onGroundRandomRotateAngle ?? 35f) : next);
            }
            all = l.ToArray();
        }
        // the game sometimes makes a picture again from its class and its path (the ghost of a building)
        public override void Init(GraphicRequest req)
        {
            data = req.graphicData; path = req.path; color = req.color; colorTwo = req.colorTwo; drawSize = req.drawSize;
            if (!StudioFilms.Known.TryGetValue(req.path, out var k)) { Log.Error("[Studio] no moving picture at " + req.path); inner = BaseContent.BadGraphic; all = new[] { inner }; return; }
            Set(GraphicDatabase.Get(k.kind, req.path, req.shader, req.drawSize, req.color, req.colorTwo, req.graphicData, null), k.film, k.alone);
        }
        Graphic Now(Thing t)
        {
            if (all.Length < 2) return inner;
            if (t == null) return alone && Current.ProgramState == ProgramState.Playing ? all[film.At(Find.TickManager.TicksGame / film.ticks, 1) % all.Length] : inner;
            var c = (t as ThingWithComps)?.GetComp<CompStudioFilm>(); if (c == null || t is Pawn p && p.Dead) return inner;
            if (UnityData.IsInMainThread) c.Refresh(); return all[Mathf.Clamp(c.Frame, 0, all.Length - 1)];
        }
        public override Material MatSingle => Now(null).MatSingle;
        public override Material MatWest => inner.MatWest; public override Material MatSouth => inner.MatSouth; public override Material MatEast => inner.MatEast; public override Material MatNorth => inner.MatNorth;
        public override bool WestFlipped => inner.WestFlipped; public override bool EastFlipped => inner.EastFlipped; public override bool ShouldDrawRotated => inner.ShouldDrawRotated; public override float DrawRotatedExtraAngleOffset => inner.DrawRotatedExtraAngleOffset;
        public override Material MatAt(Rot4 rot, Thing thing = null) => Now(thing).MatAt(rot, thing);
        public override Material MatSingleFor(Thing thing) => Now(thing).MatSingleFor(thing);
        public override Mesh MeshAt(Rot4 rot) => inner.MeshAt(rot);
        public override void DrawWorker(Vector3 loc, Rot4 rot, ThingDef d, Thing thing, float extra) => Now(thing).DrawWorker(loc, rot, d, thing, extra);
        public override void Print(SectionLayer layer, Thing thing, float extra) => inner.Print(layer, thing, extra);
        public override void TryInsertIntoAtlas(TextureAtlasGroup groupKey) { foreach (var g in all) g.TryInsertIntoAtlas(groupKey); }
        public override Graphic GetColoredVersion(Shader s, Color a, Color b)
        {
            if (s == all[0].Shader && a == color && b == colorTwo) return this;
            lock (coloured) { if (!coloured.TryGetValue((s, a, b), out var g)) coloured[(s, a, b)] = g = new Graphic_StudioFilm(inner.GetColoredVersion(s, a, b), film, alone); return g; }
        }
        public override Graphic GetCopy(Vector2 n, Shader s) => new Graphic_StudioFilm(inner.GetCopy(n, s), film, alone);
        public override string ToString() => "StudioFilm(" + path + ", " + all.Length + ")";
    }

    [StaticConstructorOnStartup]
    public static class StudioFilms
    {
        public struct Kind { public Type kind; public CompProperties_StudioFilm film; public bool alone; }
        public static readonly Dictionary<string, Kind> Known = new Dictionary<string, Kind>();
        static readonly FieldInfo Kept = typeof(GraphicData).GetField("cachedGraphic", BindingFlags.Instance | BindingFlags.NonPublic);
        static StudioFilms()
        {
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.ToList())
            {
                var f = d.comps?.OfType<CompProperties_StudioFilm>().FirstOrDefault(); if (f == null || f.frames < 2) continue;
                if (d.race != null) { foreach (var k in DefDatabase<PawnKindDef>.AllDefsListForReading.Where(k => k.race == d && k.lifeStages != null)) foreach (var s in k.lifeStages) { Wrap(s.bodyGraphicData, f, false); Wrap(s.femaleGraphicData, f, false); } continue; }
                if (!Wrap(d.graphicData, f, d.projectile != null)) continue; d.graphic = d.graphicData.Graphic;
                if (d.projectile == null && d.drawerType != DrawerType.RealtimeOnly) d.drawerType = DrawerType.RealtimeOnly;      // drawn every time, not once for the whole map
            }
        }
        static bool Wrap(GraphicData g, CompProperties_StudioFilm f, bool alone)
        {
            if (g?.Graphic == null) return false; if (g.Graphic is Graphic_StudioFilm) return true;
            var one = g.Graphic is Graphic_RandomRotated q ? q.SubGraphic : g.Graphic;
            if (g.Linked || !(one is Graphic_Single || one is Graphic_Multi || one is Graphic_Random || one is Graphic_StackCount)) { Log.Warning("[Studio] " + g.texPath + ": only a picture of its own (or one for each side) can move, not " + one.GetType().Name); return false; }
            Known[g.texPath] = new Kind { kind = one.GetType(), film = f, alone = alone }; Kept.SetValue(g, new Graphic_StudioFilm(g.Graphic, f, alone)); return true;
        }
    }
    public class GameComponent_StudioFilms : GameComponent
    {
        // those that play once: looked at again at the exact moment they end. (The list lives here so the light engine keeps this class.)
        static readonly List<(CompStudioFilm c, int t)> later = new List<(CompStudioFilm, int)>();
        public GameComponent_StudioFilms(Game game) { later.Clear(); }
        public static void Later(CompStudioFilm c, int t) => later.Add((c, t));
        public override void GameComponentTick() { int now = Find.TickManager.TicksGame; for (int i = later.Count - 1; i >= 0; i--) if (now >= later[i].t) { var c = later[i].c; later.RemoveAt(i); if (c.parent != null && !c.parent.Destroyed) c.Refresh(true); } }
    }

    public class Action_Film : EventAction
    {
        public FilmPlay play = FilmPlay.Once; public float hours = 1f;
        public override void Do(EventContext c, Thing t) => (t as ThingWithComps)?.GetComp<CompStudioFilm>()?.Play(play, hours);
    }
}
