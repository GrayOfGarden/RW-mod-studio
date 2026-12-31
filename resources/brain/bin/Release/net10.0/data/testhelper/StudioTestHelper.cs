// THE TEST HELPER: a tiny mod of its own that RW-mod studio puts in the game only while it tests something, and takes
// away again when the game closes. It never goes inside the player's mods.
// It reads <save folder>/StudioTest/request.txt (key=value lines), and does nothing when the file is not there:
//   id=...                 name of this test (the pictures and the answer start with it)
//   biome=DEF hills=.. mutators=A,B seed=..   the quick-test colony starts on a tile of this biome
//   show=ThingDef:X,PawnKindDef:Y,XenotypeDef:Z,GeneDef:..,HairDef:..   these are put on a clean floor and photographed
//   weather=DEF hour=12    what the pictures are taken with
//   quit=1                 close the game when done
//   planet=FILE            (used by the Studio's makers) a full planet's numbers, for the world painter
// Answers: <id>_map.png, <id>_near.png, <id>_show.png and <id>.json (written last: when it is there, the test is done).
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Text;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;

namespace StudioTestHelper
{
    public static class Request
    {
        public static Dictionary<string, string> keys;
        public static string Folder => Path.Combine(GenFilePaths.SaveDataFolderPath, "StudioTest");
        public static bool On => keys != null;
        public static string Get(string k, string d = "") => keys != null && keys.TryGetValue(k, out var v) && v.Length > 0 ? v : d;
        public static List<string> List(string k) => Get(k).Split(',').Select(x => x.Trim()).Where(x => x.Length > 0).ToList();
        public static string Id => Get("id", "test");
        public static void Read()
        {
            try
            {
                var f = Path.Combine(Folder, "request.txt");
                if (!File.Exists(f)) return;
                keys = new Dictionary<string, string>();
                foreach (var l in File.ReadAllLines(f)) { int i = l.IndexOf('='); if (i > 0) keys[l.Substring(0, i).Trim()] = l.Substring(i + 1).Trim(); }
                File.Delete(f);   // one test per request
                Log.Message("[Studio Test] request " + Id + ": " + string.Join("; ", keys.Select(k => k.Key + "=" + k.Value)));
            }
            catch (Exception e) { Log.Warning("[Studio Test] request not read: " + e.Message); keys = null; }
        }
    }

    /// <summary>"Send the changes to the open game": looks for StudioTest/live.txt (line 1 id=..., line 2 mod=folder, then one line per changed
    /// picture: name|file), puts the new pictures in the ones already loaded, makes the game read every def again, and answers in id.json.</summary>
    public class Live : MonoBehaviour
    {
        float next; static bool busy;
        public static void Begin() { try { var o = new GameObject("StudioLive"); DontDestroyOnLoad(o); o.AddComponent<Live>(); } catch (Exception e) { Log.Warning("[Studio Test] live changes are off: " + e.Message); } }
        void Update()
        {
            if (busy || Time.realtimeSinceStartup < next) return; next = Time.realtimeSinceStartup + 0.5f;
            var f = Path.Combine(Request.Folder, "live.txt"); if (!File.Exists(f) || LongEventHandler.AnyEventNowOrWaiting) return;
            string[] l; try { l = File.ReadAllLines(f); File.Delete(f); } catch (IOException) { return; }
            busy = true; string id = l[0].Substring(3), mod = l[1].Substring(4); var bad = new List<string>(); float from = Time.realtimeSinceStartup; int pics = 0;
            var pack = LoadedModManager.RunningModsListForReading.FirstOrDefault(m => string.Equals(Path.GetFullPath(m.RootDir).TrimEnd('\\', '/'), Path.GetFullPath(mod).TrimEnd('\\', '/'), StringComparison.OrdinalIgnoreCase));
            if (pack == null) bad.Add("the mod is not loaded in this game");
            else foreach (var line in l.Skip(2))
            {
                try
                {
                    int i = line.IndexOf('|'); if (i < 1) continue; string name = line.Substring(0, i); var bytes = File.ReadAllBytes(line.Substring(i + 1)); var had = pack.GetContentHolder<Texture2D>().contentList;
                    if (had.TryGetValue(name, out var t) && t != null) { if (!t.LoadImage(bytes)) bad.Add(name); }
                    else { t = new Texture2D(2, 2, TextureFormat.RGBA32, true) { name = Path.GetFileNameWithoutExtension(line), filterMode = FilterMode.Trilinear, anisoLevel = 2 }; t.LoadImage(bytes); had[name] = t; }
                    pics++;
                }
                catch (Exception e) { bad.Add(line + ": " + e.Message); }
            }
            int before = Log.Messages.Count(m => m.type == LogMessageType.Error); var last = Log.Messages.LastOrDefault();
            try { PlayDataLoader.HotReloadDefs(); } catch (Exception e) { bad.Add(e.Message); }
            LongEventHandler.QueueLongEvent(() => LongEventHandler.ExecuteWhenFinished(() =>
            {
                var news = Log.Messages.SkipWhile(m => last != null && m != last).Skip(last == null ? 0 : 1).Where(m => m.type == LogMessageType.Error).Select(m => m.text).Distinct().Take(12).ToList(); if (last != null && !Log.Messages.Contains(last)) news = Log.Messages.Where(m => m.type == LogMessageType.Error).Select(m => m.text).Distinct().Take(12).ToList();
                float secs = Time.realtimeSinceStartup - from; bad.AddRange(news);
                Log.Message("[Studio Test] live changes: read again in " + secs.ToString("0.0", CultureInfo.InvariantCulture) + " s, " + pics + " picture(s), " + bad.Count + " problem(s)");
                File.WriteAllText(Path.Combine(Request.Folder, id + ".json"), "{\"seconds\":" + secs.ToString("0.0", CultureInfo.InvariantCulture) + ",\"pictures\":" + pics + ",\"map\":" + (Find.CurrentMap != null ? "true" : "false") + ",\"errors\":[" + string.Join(",", bad.Select(Json)) + "]}");
                busy = false;
            }), "StudioLive", false, null);
        }
        static string Json(string s) { var b = new StringBuilder("\""); foreach (char c in s.Length > 600 ? s.Substring(0, 600) : s) { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < ' ') b.Append(c == '\n' ? "\\n" : " "); else b.Append(c); } return b.Append('"').ToString(); }
    }

    [StaticConstructorOnStartup]
    public static class Startup
    {
        static Startup()
        {
            Live.Begin();
            Request.Read();
            if (Request.Get("biome").Length == 0) return;
            // the quick test always plays the Crashlanded scenario: a hidden part of ours picks the tile just before the map
            try
            {
                var def = new ScenPartDef { defName = "StudioTestTile", label = "studio test", scenPartClass = typeof(ScenPart_TestTile), category = ScenPartCategory.Fixed };
                var part = new ScenPart_TestTile { def = def };
                var f = typeof(Scenario).GetField("parts", BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);
                ((List<ScenPart>)f.GetValue(ScenarioDefOf.Crashlanded.scenario)).Add(part);
            }
            catch (Exception e) { Log.Error("[Studio Test] the tile could not be prepared: " + e); }
        }
    }

    public class ScenPart_TestTile : ScenPart
    {
        public static string how = "";
        public static float share = -1f;
        public override string Summary(Scenario scen) => "";
        public override void PreMapGenerate()
        {
            var biome = DefDatabase<BiomeDef>.GetNamedSilentFail(Request.Get("biome"));
            if (biome == null) { Log.Error("[Studio Test] no biome called " + Request.Get("biome")); return; }
            Enum.TryParse(Request.Get("hills", "LargeHills"), out Hilliness hills);
            if (hills == Hilliness.Undefined) hills = Hilliness.LargeHills;
            var grid = Find.WorldGrid;
            int land = 0, mine = 0; PlanetTile best = PlanetTile.Invalid; int bestScore = -1;
            foreach (var t in grid.Tiles)
            {
                if (!t.WaterCovered) land++;
                if (t.PrimaryBiome != biome) continue;
                mine++;
                if (Find.WorldObjects.AnyWorldObjectAt(t.tile)) continue;
                int s = (t.hilliness == hills ? 4 : 0) + (t.mutatorsNullable.NullOrEmpty() ? 2 : 0) + (Rand.Chance(0.3f) ? 1 : 0);
                if (s > bestScore) { bestScore = s; best = t.tile; }
            }
            share = land > 0 ? mine * 100f / land : 0f;
            if (best.Valid) { Find.GameInitData.startingTile = best; how = "natural"; }
            else how = "forced";       // this world has none: the starting tile is turned into one
            // the colony's settlement exists already, on the tile the game had chosen: the map is made where it stands
            foreach (var home in Find.WorldObjects.Settlements.Where(x => x.Faction == Faction.OfPlayer).ToList()) home.Tile = Find.GameInitData.startingTile;
            var tile = grid[Find.GameInitData.startingTile];
            tile.PrimaryBiome = biome;
            tile.hilliness = hills;
            var muts = Request.List("mutators").Select(n => DefDatabase<TileMutatorDef>.GetNamedSilentFail(n)).Where(m => m != null).ToList();
            tile.mutatorsNullable = muts.Count > 0 ? muts : null;
            Log.Message("[Studio Test] the colony starts on " + biome.defName + " (" + hills + ", " + how + "; " + share.ToString("F1") + "% of this world's land)");
        }
    }

    public class TestRunner : GameComponent
    {
        public TestRunner(Game g) { }
        int step, wait = 40;
        readonly List<string> pictures = new List<string>();
        List<IntVec3> fogged; List<Thing> shown = new List<Thing>(); FloatRange oldRange; string error = "";
        static string F(float v) => v.ToString("0.##", CultureInfo.InvariantCulture);
        static string Q(string s) => "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", "") + "\"";
        static string Obj(IEnumerable<KeyValuePair<string, int>> l) => "{" + string.Join(",", l.Select(k => Q(k.Key) + ":" + k.Value)) + "}";

        public override void GameComponentUpdate()
        {
            if (!Request.On || step < 0 || LongEventHandler.AnyEventNowOrWaiting) return;
            if (Request.Get("planet").Length > 0) { step = -1; Planet.Dump(Request.Get("planet")); Root.Shutdown(); return; }
            var map = Find.CurrentMap; if (map == null) return;
            Find.TickManager.Pause();
            Find.UIRoot.screenshotMode.Active = true;
            if (wait-- > 0) return;
            try { Next(map); }
            catch (Exception e) { error = e.Message; Log.Error("[Studio Test] step " + step + ": " + e); if (step < 90) step = 90; else step = -1; wait = 2; }
        }

        void Look(Vector3 at, float half) { var c = Find.CameraDriver; c.config.sizeRange.max = 200f; c.config.sizeRange.min = 3f; c.SetRootPosAndSize(at, half); }
        void Shot(string name) { var f = Path.Combine(Request.Folder, Request.Id + "_" + name + ".png"); Directory.CreateDirectory(Request.Folder); if (File.Exists(f)) File.Delete(f); ScreenCapture.CaptureScreenshot(f); pictures.Add(f); }

        void Next(Map map)
        {
            switch (step)
            {
                case 0:   // light, weather, no fog
                    if (Request.Get("load").Length > 0 && !SaveCheck.loaded) { SaveCheck.loaded = true; step = -1; GameDataSaveLoader.LoadGame(Request.Get("load")); return; }
                    oldRange = Find.CameraDriver.config.sizeRange;
                    int.TryParse(Request.Get("hour", "12"), out int hour);
                    int now = GenLocalDate.HourInteger(map);
                    Find.TickManager.DebugSetTicksGame(Find.TickManager.TicksGame + (hour - now + 24) % 24 * 2500);
                    var w = DefDatabase<WeatherDef>.GetNamedSilentFail(Request.Get("weather", "Clear")) ?? WeatherDefOf.Clear;
                    map.weatherManager.lastWeather = w; map.weatherManager.curWeather = w; map.weatherManager.curWeatherAge = 5000;
                    fogged = map.AllCells.Where(c => map.fogGrid.IsFogged(c)).ToList();
                    map.fogGrid.ClearAllFog();
                    if (Request.Get("trial").Length > 0) { Trials.look = Look; Trials.shoot = Shot; step = 30; wait = 5; return; }
                    if (Request.Get("load").Length > 0) { step = 40; wait = 10; return; }
                    if (Request.Get("show").Length > 0) { step = 20; Show(map); wait = 30; return; }
                    Look(map.Center.ToVector3Shifted(), map.Size.z / 2f);
                    step = 1; wait = 90; return;
                case 1: Shot("map"); step = 2; wait = 20; return;
                case 2:
                    Look(MapGenerator.PlayerStartSpot.IsValid ? MapGenerator.PlayerStartSpot.ToVector3Shifted() : map.Center.ToVector3Shifted(), 24f);
                    step = 3; wait = 60; return;
                case 3: Shot("near"); step = 90; wait = 20; return;
                case 20: Shot("show"); step = Request.Get("check").Length > 0 ? 40 : 90; wait = 20; return;
                case 40: SaveCheck.Look(map); step = 41; wait = 2; return;
                case 41: if (SaveCheck.Time()) { if (Request.Get("save").Length > 0) { GameDataSaveLoader.SaveGame(Request.Get("save")); } step = 90; wait = 30; } else wait = 0; return;
                case 30: if (Trials.Step(map)) { step = 90; wait = 10; } else wait = 0; return;
                case 90:  // everything back as a normal game
                    if (fogged != null) foreach (var c in fogged) map.fogGrid.Refog(new CellRect(c.x, c.z, 1, 1));
                    foreach (var t in shown) if (t is Pawn p && !p.Destroyed && p.def.race != null && p.Faction == null) { }
                    if (oldRange.max > 0) Find.CameraDriver.config.sizeRange = oldRange;
                    Look0(map);
                    Find.UIRoot.screenshotMode.Active = false;
                    step = 91; wait = 60; return;
                case 91:
                    // pictures are written in the background: the answer waits for them
                    if (pictures.Any(f => !File.Exists(f)) && tries++ < 20) { wait = 15; return; }
                    Answer(map); step = -1;
                    if (Request.Get("quit") == "1") Root.Shutdown();
                    else Find.UIRoot.screenshotMode.Active = false;
                    return;
            }
        }
        int tries;
        void Look0(Map map) { Find.CameraDriver.SetRootPosAndSize((shown.Count > 0 && shown[0].Spawned ? shown[0].Position : MapGenerator.PlayerStartSpot.IsValid ? MapGenerator.PlayerStartSpot : map.Center).ToVector3Shifted(), 24f); }

        void Answer(Map map)
        {
            var sb = new StringBuilder("{");
            sb.Append("\"id\":" + Q(Request.Id) + ",\"error\":" + Q(error));
            sb.Append(",\"pictures\":[" + string.Join(",", pictures.Where(File.Exists).Select(Q)) + "]");
            sb.Append(",\"size\":" + map.Size.x + ",\"biome\":" + Q(map.Biome.defName) + ",\"hills\":" + Q(map.TileInfo.hilliness.ToString()));
            sb.Append(",\"how\":" + Q(ScenPart_TestTile.how) + ",\"share\":" + F(ScenPart_TestTile.share));
            sb.Append(",\"world\":" + Q(Find.World.info.seedString) + ",\"temperature\":" + F(map.TileInfo.temperature) + ",\"rainfall\":" + F(map.TileInfo.rainfall));
            sb.Append(",\"features\":[" + string.Join(",", map.TileInfo.Mutators.Select(m => Q(m.defName))) + "]");
            sb.Append(",\"floors\":" + Obj(map.AllCells.GroupBy(c => c.GetTerrain(map).defName).OrderByDescending(g => g.Count()).Take(14).Select(g => new KeyValuePair<string, int>(g.Key, g.Count()))));
            var all = map.listerThings.AllThings;
            sb.Append(",\"rock\":" + all.Count(t => t.def.building != null && t.def.building.isNaturalRock && !t.def.building.isResourceRock));
            sb.Append(",\"ores\":" + Obj(all.Where(t => t.def.building != null && t.def.building.isResourceRock).GroupBy(t => t.def.defName).OrderByDescending(g => g.Count()).Select(g => new KeyValuePair<string, int>(g.Key, g.Count()))));
            sb.Append(",\"roofedOpen\":" + map.AllCells.Count(c => c.Roofed(map) && c.GetEdifice(map) == null));
            sb.Append(",\"plants\":" + Obj(all.Where(t => t.def.category == ThingCategory.Plant).GroupBy(t => t.def.defName).OrderByDescending(g => g.Count()).Take(12).Select(g => new KeyValuePair<string, int>(g.Key, g.Count()))));
            sb.Append(",\"animals\":" + Obj(map.mapPawns.AllPawnsSpawned.Where(p => p.Faction == null && p.RaceProps.Animal).GroupBy(p => p.kindDef.defName).OrderByDescending(g => g.Count()).Select(g => new KeyValuePair<string, int>(g.Key, g.Count()))));
            sb.Append(",\"buildings\":" + Obj(all.Where(t => t.def.category == ThingCategory.Building && t.def.building != null && !t.def.building.isNaturalRock && !t.def.building.isResourceRock).GroupBy(t => t.def.defName).OrderByDescending(g => g.Count()).Take(14).Select(g => new KeyValuePair<string, int>(g.Key, g.Count()))));
            sb.Append(",\"weathers\":[" + string.Join(",", map.Biome.baseWeatherCommonalities.Where(x => x.commonality > 0).Select(x => Q(x.weather.defName))) + "]");
            sb.Append(",\"shown\":[" + string.Join(",", shown.Select(t => Q(t.def.defName + (t is Pawn p ? " " + p.LabelShort : "")))) + "]");
            sb.Append(",\"trials\":" + Trials.Json(Q, F));
            sb.Append(",\"check\":" + SaveCheck.Json(Q, F) + "}");
            File.WriteAllText(Path.Combine(Request.Folder, Request.Id + ".json"), sb.ToString());
            Log.Message("[Studio Test] done: " + pictures.Count(File.Exists) + " picture(s) in " + Request.Folder);
        }

        // ---- things in front of the camera: on a clean floor, in rows ----
        void Show(Map map)
        {
            var list = Request.List("show");
            var spots = new List<KeyValuePair<Action<IntVec3>, int>>();
            foreach (var one in list)
            {
                int k = one.IndexOf(':'); if (k < 0) continue;
                string type = one.Substring(0, k), name = one.Substring(k + 1);
                try { Plan(map, type, name, spots); } catch (Exception e) { error = one + ": " + e.Message; Log.Error("[Studio Test] " + one + ": " + e); }
            }
            if (spots.Count == 0) { step = 90; return; }
            int perRow = spots.Count <= 4 ? spots.Count : Mathf.CeilToInt(Mathf.Sqrt(spots.Count * 1.7f));
            int cell = Mathf.Max(2, spots.Max(s => s.Value) + 1);
            int rows = Mathf.CeilToInt(spots.Count / (float)perRow);
            int wide = perRow * cell + 2, tall = rows * cell + 2;
            var center = map.Center; float bestD = 1e9f;   // a dry place near the middle
            foreach (var c in GenRadial.RadialCellsAround(map.Center, 50f, true).Where(c => c.InBounds(map)))
            {
                var r0 = CellRect.CenteredOn(c, wide, tall); if (!r0.InBounds(map)) continue;
                if (r0.EdgeCells.Any(x => x.GetTerrain(map).IsWater) || c.GetTerrain(map).IsWater) continue;
                float d = c.DistanceToSquared(map.Center); if (d < bestD) { bestD = d; center = c; break; }
            }
            var rect = CellRect.CenteredOn(center, wide, tall);
            foreach (var c in rect.ExpandedBy(1)) { if (!c.InBounds(map)) continue; foreach (var t in c.GetThingList(map).ToList()) if (t.def.destroyable && !(t is Pawn)) t.Destroy(); map.roofGrid.SetRoof(c, null); map.terrainGrid.SetTerrain(c, TerrainDefOf.Concrete); }
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) if (rect.ExpandedBy(3).Contains(p.Position)) p.Position = CellFinder.RandomClosewalkCellNear(rect.CenterCell + new IntVec3(rect.Width + 12, 0, 0), map, 5);
            for (int i = 0; i < spots.Count; i++)
            {
                var at = new IntVec3(rect.minX + 1 + (i % perRow) * cell + cell / 2, 0, rect.maxZ - 1 - (i / perRow) * cell - cell / 2);
                try { spots[i].Key(at); } catch (Exception e) { error = e.Message; Log.Error("[Studio Test] show: " + e); }
            }
            // a weapon is only drawn in the hands of someone who is drafted
            foreach (var t in shown) if (t is Pawn p) { var rot = p.Rotation; p.Notify_Teleported(); p.jobs?.StopAll(); if (p.equipment?.Primary != null && p.Faction == Faction.OfPlayer && p.drafter != null) { p.drafter.Drafted = true; if (p.CurJob == null) p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait_Combat, p.Position)); } p.Rotation = rot; }
            Look(rect.CenterVector3, Mathf.Max(tall / 2f + 0.5f, (wide / 2f + 0.5f) * Screen.height / Screen.width));
        }

        void Plan(Map map, string type, string name, List<KeyValuePair<Action<IntVec3>, int>> spots)
        {
            void Add(int size, Action<IntVec3> a) => spots.Add(new KeyValuePair<Action<IntVec3>, int>(a, size));
            Pawn Person(XenotypeDef xeno = null, GeneDef gene = null) => PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, forceGenerateNewPawn: true, forcedXenotype: xeno ?? XenotypeDefOf.Baseliner, forcedXenogenes: gene != null ? new List<GeneDef> { gene } : null, developmentalStages: DevelopmentalStage.Adult));
            void Put(Pawn p, IntVec3 at, Rot4 rot) { GenSpawn.Spawn(p, at, map, rot); p.Rotation = rot; shown.Add(p); }
            void Three(Func<Pawn> make, int size) { foreach (var r in new[] { Rot4.South, Rot4.East, Rot4.North }) { var rr = r; Add(size, at => Put(make(), at, rr)); } }
            switch (type)
            {
                case "PawnKindDef": { var k = DefDatabase<PawnKindDef>.GetNamed(name); Three(() => PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, k.defaultFactionDef != null ? Find.FactionManager.FirstFactionOfDef(k.defaultFactionDef) : null, forceGenerateNewPawn: true)), Mathf.CeilToInt(k.RaceProps.baseBodySize > 2 ? 3 : 1)); break; }
                case "XenotypeDef": { var x = DefDatabase<XenotypeDef>.GetNamed(name); Three(() => Person(x), 1); Three(() => Person(x), 1); break; }
                case "GeneDef": { var g = DefDatabase<GeneDef>.GetNamed(name); Three(() => Person(null, g), 1); break; }
                case "HairDef": { var h = DefDatabase<HairDef>.GetNamed(name); Three(() => { var p = Person(); p.apparel.DestroyAll(); p.story.hairDef = h; p.Drawer.renderer.SetAllGraphicsDirty(); return p; }, 1); break; }
                case "ThingDef":
                {
                    var d = DefDatabase<ThingDef>.GetNamed(name);
                    ThingDef stuff = d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null;
                    if (d.race != null) { var k = DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(x => x.race == d); if (k != null) Plan(map, "PawnKindDef", k.defName, spots); break; }
                    if (d.IsApparel) { Three(() => { var p = Person(); p.apparel.DestroyAll(); p.apparel.Wear((Apparel)ThingMaker.MakeThing(d, stuff), false); return p; }, 1); Add(1, at => shown.Add(GenSpawn.Spawn(ThingMaker.MakeThing(d, stuff), at, map))); break; }
                    if (d.IsWeapon) { Three(() => { var p = Person(); p.equipment.DestroyAllEquipment(); p.equipment.AddEquipment((ThingWithComps)ThingMaker.MakeThing(d, stuff)); return p; }, 1); Add(1, at => shown.Add(GenSpawn.Spawn(ThingMaker.MakeThing(d, stuff), at, map))); break; }
                    if (d.category == ThingCategory.Plant) { foreach (var g in new[] { 0.3f, 0.7f, 1f }) { var gg = g; Add(1, at => { map.terrainGrid.SetTerrain(at, TerrainDefOf.Soil); var p = (Plant)GenSpawn.Spawn(d, at, map); p.Growth = gg; shown.Add(p); }); } break; }
                    if (d.category == ThingCategory.Building) { int s = Mathf.Max(d.size.x, d.size.z); var rots = d.rotatable ? new[] { Rot4.South, Rot4.East, Rot4.North } : new[] { Rot4.North }; foreach (var r in rots) { var rr = r; Add(s, at => { var t = ThingMaker.MakeThing(d, stuff); if (d.CanHaveFaction) t.SetFactionDirect(Faction.OfPlayer); shown.Add(GenSpawn.Spawn(t, at, map, rr)); }); } break; }
                    foreach (var n in new[] { 1, Mathf.Max(1, d.stackLimit / 2), d.stackLimit }.Distinct()) { var nn = n; Add(1, at => { var t = ThingMaker.MakeThing(d, stuff); t.stackCount = nn; shown.Add(GenSpawn.Spawn(t, at, map)); }); }
                    break;
                }
                default: throw new Exception("cannot show a " + type);
            }
        }
    }

    // A whole planet as numbers (360 x 180 points: temperature, rain, height, hills, swamp, the game's biome and the score it won with).
    public static class Planet
    {
        // stands in for every world step after the lakes: the first time it runs, the ground is ready and the numbers are written
        class Step : WorldGenStep
        {
            public string file; static bool done;
            public override int SeedPart => 1;
            public override void GenerateFresh(string seed, PlanetLayer layer) { if (done || file == null) return; done = true; Write(file); }
        }
        // A new full planet. The running game's world is put aside first: the game's steps work on Find.World, which is the
        // running one while there is one. Rivers, factions, roads… are not needed (and need a player faction).
        public static void Dump(string file)
        {
            Current.Game.World = null;
            var later = DefDatabase<WorldGenStepDef>.AllDefsListForReading.Where(d => d.order > 150f).OrderBy(d => d.order).ToList();
            for (int i = 0; i < later.Count; i++) later[i].worldGenStep = new Step { def = later[i], file = i == 0 ? file : null };
            try { WorldGenerator.GenerateWorld(1f, Request.Get("seed", "studio"), OverallRainfall.Normal, OverallTemperature.Normal, OverallPopulation.Normal, LandmarkDensity.Normal); }
            catch (Exception e) { Log.Message("[Studio Test] the rest of the world was not made (not needed): " + e.Message); }
        }
        static void Write(string file)
        {
            var grid = Find.WorldGrid; const int W = 360, H = 180;
            var pick = new SurfaceTile[W * H]; var dist = new float[W * H];
            for (int i = 0; i < dist.Length; i++) dist[i] = 1e9f;
            foreach (var t in grid.Tiles)
            {
                var ll = grid.LongLatOf(t.tile);
                float px = ll.x + 180f, py = 90f - ll.y; int cx = Mathf.FloorToInt(px), cy = Mathf.FloorToInt(py);
                int rx = Mathf.Min(180, Mathf.CeilToInt(1.2f / Mathf.Max(0.01f, Mathf.Cos(ll.y * Mathf.Deg2Rad))));
                for (int dy = -1; dy <= 1; dy++) for (int dx = -rx; dx <= rx; dx++)
                {
                    int y = cy + dy; if (y < 0 || y >= H) continue; int x = ((cx + dx) % W + W) % W;
                    float ex = (cx + dx + 0.5f - px) * Mathf.Cos(ll.y * Mathf.Deg2Rad), ey = y + 0.5f - py, d = ex * ex + ey * ey;
                    if (d < dist[y * W + x]) { dist[y * W + x] = d; pick[y * W + x] = t; }
                }
            }
            var biomes = new List<BiomeDef>(); var b = new List<byte>(); int empty = 0;
            void I16(float v) { short s = (short)Mathf.Clamp(Mathf.RoundToInt(v), short.MinValue, short.MaxValue); b.Add((byte)(s & 255)); b.Add((byte)((s >> 8) & 255)); }
            foreach (var t in pick)
            {
                if (t == null) { empty++; for (int i = 0; i < 11; i++) b.Add(0); continue; }
                int k = biomes.IndexOf(t.PrimaryBiome); if (k < 0) { k = biomes.Count; biomes.Add(t.PrimaryBiome); }
                I16(t.temperature * 10f); I16(t.rainfall); I16(t.elevation); b.Add((byte)t.hilliness); b.Add((byte)Mathf.Clamp(Mathf.RoundToInt(t.swampiness * 200f), 0, 255)); b.Add((byte)k);
                float s = -100f; try { s = t.PrimaryBiome.Worker.GetScore(t.PrimaryBiome, t, t.tile); } catch { }
                I16(s * 10f);
            }
            File.WriteAllBytes(file, b.ToArray());
            File.WriteAllText(file + ".txt", string.Join("\n", biomes.Select(x => x.defName + "|" + x.label)));
            Log.Message("[Studio Test] planet: " + grid.TilesCount + " tiles, " + empty + " empty points, " + biomes.Count + " biomes -> " + file);
        }
    }

    // ============================================================ TRIALS: things are USED, not only photographed
    // trial=ThingDef:X,AbilityDef:Y,GeneDef:Z,HediffDef:W  - each one in an arena of its own: a gun shoots at three enemies, a power
    // is cast on whom it accepts, a condition or gene lives through an enemy coming near, a fight, a wound, a kill and almost dying.
    // What changed in everybody (health, needs, mind, place) goes in the answer as "trials".
    public static class Trials
    {
        class Report { public string def = "", how = "", note = "", pic = ""; public int shots, hits, ticks; public float damage; public List<string> self = new List<string>(), foes = new List<string>(), friend = new List<string>(), ground = new List<string>(), log = new List<string>(), errors = new List<string>(); }
        static readonly List<Report> all = new List<Report>();
        static IEnumerator<int> run; static int left, hold; static CellRect rect; static Map map; static Faction foe;
        const int Photo = -1;
        static string aimed; public static Action<string> shoot; public static Action<Vector3, float> look;

        /// <summary>Called every frame: runs the game's clock by itself, 60 ticks at a time. True when everything was tried.</summary>
        public static bool Step(Map m)
        {
            map = m; if (hold > 0) { hold--; return false; }
            if (aimed != null) { foreach (var w in Find.WindowStack.Windows.ToList()) if (w.GetType().Name == "EditWindow_Log") w.Close(false); }   // an error opens the log over everything
            if (aimed != null) { shoot(aimed); aimed = null; hold = 4; return false; }
            if (run == null) { Arena(); run = Everything().GetEnumerator(); }
            for (int i = 0; i < 60; i++)
            {
                if (left > 0) { left--; Find.TickManager.DoSingleTick(); continue; }
                if (!run.MoveNext()) return true;
                if (run.Current == Photo) { var c = all[all.Count - 1]; if (c.pic == "") { c.pic = "trial_" + c.def; map.skyManager.ForceSetCurSkyGlow(1f); aimed = c.pic; hold = 3; return false; } continue; }   // some frames first: the camera and the animals must have been drawn where they are now
                left = run.Current;
            }
            return false;
        }
        static IEnumerable<int> Everything()
        {
            foreach (var one in Request.List("trial"))
            {
                var r = new Report { def = one.Substring(one.IndexOf(':') + 1) }; all.Add(r); Clean();
                int logs = Log.Messages.Count(); var it = Try(one.Substring(0, Math.Max(0, one.IndexOf(':'))), r.def, r).GetEnumerator(); int t0 = Find.TickManager.TicksGame;
                while (true)
                {
                    bool more; try { more = it.MoveNext(); } catch (Exception e) { r.errors.Add(e.GetType().Name + ": " + e.Message + " @ " + (e.StackTrace ?? "").Split('\n').FirstOrDefault()?.Trim()); more = false; }
                    if (!more) break; yield return it.Current;
                }
                r.ticks = Find.TickManager.TicksGame - t0;
            }
            Clean();
        }
        public static string Json(Func<string, string> Q, Func<float, string> F)
        {
            string L(List<string> l) => "[" + string.Join(",", l.Select(Q)) + "]";
            return "[" + string.Join(",", all.Select(r => "{\"def\":" + Q(r.def) + ",\"how\":" + Q(r.how) + ",\"note\":" + Q(r.note) + ",\"shots\":" + r.shots + ",\"hits\":" + r.hits + ",\"damage\":" + F(r.damage) + ",\"ticks\":" + r.ticks
                + ",\"self\":" + L(r.self) + ",\"foes\":" + L(r.foes) + ",\"friend\":" + L(r.friend) + ",\"ground\":" + L(r.ground) + ",\"log\":" + L(r.log) + ",\"errors\":" + L(r.errors) + "}")) + "]";
        }

        // ---- the arena
        static void Arena()
        {
            foe = Find.FactionManager.AllFactionsListForReading.FirstOrDefault(f => f.def.humanlikeFaction && f.HostileTo(Faction.OfPlayer) && !f.Hidden) ?? Find.FactionManager.FirstFactionOfDef(FactionDefOf.Pirate);
            var at = map.Center;
            foreach (var c in GenRadial.RadialCellsAround(map.Center, 50f, true)) { var q = CellRect.CenteredOn(c, 48, 17); if (q.InBounds(map) && !q.Cells.Any(x => x.GetTerrain(map).IsWater)) { at = c; break; } }
            rect = CellRect.CenteredOn(at, 48, 17);
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) if (p.Faction != Faction.OfPlayer || rect.ExpandedBy(20).Contains(p.Position)) p.Destroy();   // only the trial's people
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) p.Destroy();
        }
        static readonly List<Pawn> cast = new List<Pawn>();
        static void Clean()
        {
            foreach (var p in cast) { if (p.Corpse != null && !p.Corpse.Destroyed) p.Corpse.Destroy(); if (!p.Destroyed) p.Destroy(); }
            cast.Clear();
            foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) p.Destroy();
            foreach (var c in rect.ExpandedBy(6)) { if (!c.InBounds(map)) continue; foreach (var t in c.GetThingList(map).ToList()) if (!t.Destroyed && !(t is Pawn) && (t.def.destroyable || t.def.category == ThingCategory.Mote)) t.Destroy(); map.roofGrid.SetRoof(c, null); map.terrainGrid.SetTerrain(c, TerrainDefOf.Concrete); }
            map.fogGrid.ClearAllFog(); map.gasGrid?.Debug_ClearAll();
            map.weatherManager.curWeather = map.weatherManager.lastWeather = WeatherDefOf.Clear; map.weatherManager.curWeatherAge = 5000;
        }
        static IntVec3 At(int x, int z = 0) => new IntVec3(rect.minX + x, 0, rect.CenterCell.z + z);
        static Pawn Person(IntVec3 at, bool enemy)
        {
            var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, enemy ? foe : Faction.OfPlayer, forceGenerateNewPawn: true, forcedXenotype: XenotypeDefOf.Baseliner, fixedBiologicalAge: 30f, canGeneratePawnRelations: false, allowAddictions: false, mustBeCapableOfViolence: true));
            p.story.traits.allTraits.Clear(); foreach (var h in p.health.hediffSet.hediffs.ToList()) p.health.RemoveHediff(h);
            p.equipment.DestroyAllEquipment(); p.apparel.DestroyAll(); p.inventory.DestroyAll();
            if (!enemy) foreach (var s in p.skills.skills) if (!s.TotallyDisabled) s.Level = 14;
            GenSpawn.Spawn(p, at, map); cast.Add(p);
            if (p.needs != null) foreach (var n in p.needs.AllNeeds) n.CurLevelPercentage = 0.7f;
            Still(p); return p;
        }
        static void Still(Pawn p) { if (p.Dead || p.Downed || !p.Spawned) return; if (p.Faction == Faction.OfPlayer && p.drafter != null) { p.drafter.Drafted = true; p.drafter.FireAtWill = false; } p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait, 60000), JobCondition.InterruptForced); }
        static void Hurt(Pawn p, float n, Thing by, DamageDef d = null) { if (!p.Dead) p.TakeDamage(new DamageInfo(d ?? DamageDefOf.Cut, n, 2f, -1f, by, p.health.hediffSet.GetNotMissingParts().FirstOrDefault(x => x.def == BodyPartDefOf.Torso))); }

        // ---- before and after
        static float Wounds(Pawn p) => p.health.hediffSet.hediffs.Sum(h => h is Hediff_Injury ? h.Severity : h is Hediff_MissingPart ? h.Part.def.GetMaxHealth(p) : 0f);
        static Dictionary<string, string> Look(Pawn p)
        {
            var d = new Dictionary<string, string>();
            foreach (var g in p.health.hediffSet.hediffs.Where(h => !(h is Hediff_Injury)).GroupBy(h => h.def.defName)) d["has " + g.Key] = g.Sum(h => h.Severity).ToString("0.0#", CultureInfo.InvariantCulture);
            float w = Wounds(p); if (w > 0.5f) d["wounds"] = w.ToString("0", CultureInfo.InvariantCulture);
            if (p.needs != null && !p.Dead) foreach (var n in p.needs.AllNeeds.Where(z => z.def.defName == "Food" || z.def.defName == "Rest" || z.def.defName == "Mood")) d["need " + n.def.defName] = (Mathf.Round(n.CurLevelPercentage * 10f) * 10f).ToString("0") + "%";
            if (p.needs?.mood?.thoughts != null) foreach (var m in p.needs.mood.thoughts.memories.Memories) d["thought " + m.def.defName] = "yes";
            d["at"] = p.PositionHeld.x + "," + p.PositionHeld.z; d["mind"] = p.MentalStateDef?.defName ?? p.InspirationDef?.defName ?? "calm"; d["state"] = p.Dead ? "dead" : p.Downed ? "down" : "up"; d["stunned"] = p.stances?.stunner?.Stunned == true ? "yes" : "no";
            d["side"] = p.Faction?.def.defName ?? "none"; d["age"] = p.ageTracker.AgeBiologicalYears.ToString(); if (p.psychicEntropy != null) d["psyfocus"] = (Mathf.Round(p.psychicEntropy.CurrentPsyfocus * 20f) * 5f).ToString("0") + "%"; d["things"] = (p.apparel?.WornApparelCount ?? 0) + "+" + (p.equipment?.AllEquipmentListForReading.Count ?? 0) + "+" + (p.inventory?.innerContainer.Count ?? 0);
            return d;
        }
        static void Diff(List<string> into, string who, Dictionary<string, string> a, Pawn p)
        {
            var b = Look(p); foreach (var k in a.Keys.Union(b.Keys)) { a.TryGetValue(k, out var x); b.TryGetValue(k, out var y); if (x != y) { var s = who + k + ": " + (x ?? "-") + " > " + (y ?? "-"); if (!into.Contains(s) && into.Count < 14) into.Add(s); } }
        }
        static Dictionary<string, int> Floor()
        {
            var d = new Dictionary<string, int>(); void Inc(string k, int n = 1) { d.TryGetValue(k, out int v); d[k] = v + n; }
            foreach (var c in rect.ExpandedBy(6)) { if (!c.InBounds(map)) continue; foreach (var t in c.GetThingList(map)) if (!(t is Pawn p && cast.Contains(p)) && t.def.category != ThingCategory.Mote) Inc(t is Pawn q ? q.kindDef.defName : t.def.defName, t is Pawn ? 1 : t.stackCount); if (map.gasGrid?.AnyGasAt(c) == true) Inc("gas"); }
            Inc("weather " + map.weatherManager.curWeather.defName); foreach (var g in map.gameConditionManager.ActiveConditions) Inc("condition " + g.def.defName); return d;
        }
        class Before { public Dictionary<Pawn, Dictionary<string, string>> who; public Dictionary<string, int> floor; public List<LogMessage> log; }
        static Before Now() => new Before { who = cast.ToDictionary(p => p, Look), floor = Floor(), log = Log.Messages.ToList() };
        static void After(Report r, Before b, Pawn owner, string when = "")
        {
            int k = 0; foreach (var kv in b.who) { bool enemy = kv.Key != owner && kv.Key.kindDef != null && b.who[kv.Key]["side"] != Faction.OfPlayer.def.defName; Diff(kv.Key == owner ? r.self : enemy ? r.foes : r.friend, when + (enemy ? "#" + (++k) + " " : ""), kv.Value, kv.Key); }
            var f = Floor(); foreach (var q in f) { b.floor.TryGetValue(q.Key, out int n); if (q.Value > n && r.ground.Count < 12) r.ground.Add(when + q.Key + " +" + (q.Value - n)); }
            foreach (var m in Log.Messages.Where(x => !b.log.Contains(x))) { if (m.type == LogMessageType.Error) { if (r.errors.Count < 6) r.errors.Add(m.text.Substring(0, Math.Min(300, m.text.Length))); } else if (m.text.StartsWith("[Studio Events]") && r.log.Count < 14) r.log.Add(when + m.text.Substring(16, Math.Min(150, m.text.Length - 16))); }
        }

        // ---- each kind of thing
        static IEnumerable<int> Try(string type, string name, Report r)
        {
            look(At(18).ToVector3Shifted(), 9f);
            switch (type)
            {
                case "AbilityDef": { var a = DefDatabase<AbilityDef>.GetNamed(name); var p = Person(At(14), false); Psychic(p); p.abilities.GainAbility(a); foreach (var x in Cast(p, p.abilities.GetAbility(a), r)) yield return x; break; }
                case "GeneDef":
                {
                    var g = DefDatabase<GeneDef>.GetNamed(name); var p = Person(At(14), false); var had = p.abilities.AllAbilitiesForReading.ToList(); p.genes.AddGene(g, true); yield return 5;
                    var a = p.abilities.AllAbilitiesForReading.FirstOrDefault(x => !had.Contains(x)); r.how = a != null ? "cast" : "life"; foreach (var x in a != null ? Cast(p, a, r) : Life(p, r)) yield return x; break;
                }
                case "HediffDef": { var p = Person(At(14), false); p.health.AddHediff(DefDatabase<HediffDef>.GetNamed(name)); yield return 5; var a = p.abilities.AllAbilitiesForReading.LastOrDefault(); foreach (var x in a != null ? Cast(p, a, r) : Life(p, r)) yield return x; break; }
                case "FactionDef": { foreach (var x in People(DefDatabase<FactionDef>.GetNamed(name), r)) yield return x; break; }
                case "StoryDef": { foreach (var x in Story(name, r)) yield return x; break; }
                case "StudioScarDef": { foreach (var x in Scars(name, r)) yield return x; break; }
                case "StudioTouchDef": { foreach (var x in Touch(name, r)) yield return x; break; }
                case "StudioNemesisDef": { foreach (var x in Nemesis(name, r)) yield return x; break; }
                case "Odd": { foreach (var x in Odd(DefDatabase<BiomeDef>.GetNamed(name), r)) yield return x; break; }
                case "Ruin": { foreach (var x in Ruin(name, r)) yield return x; break; }
                case "Code": { foreach (var x in Code(name, r)) yield return x; break; }
                case "Taste": { foreach (var x in Taste(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Sick": { foreach (var x in Sick(DefDatabase<HediffDef>.GetNamed(name), r)) yield return x; break; }
                case "StudioSetDef": { foreach (var x in Dressed(name, r)) yield return x; break; }
                case "Looks": { foreach (var x in Looks(name, r)) yield return x; break; }
                case "Film": { foreach (var x in FilmTrial(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Colour": { foreach (var x in Colour(name, r)) yield return x; break; }
                case "Nest": { foreach (var x in Nest(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Rules": { foreach (var x in Rules(name, r)) yield return x; break; }
                case "Routine": { foreach (var x in RoutineTrial(name, r)) yield return x; break; }
                case "School": { foreach (var x in SchoolTrial(name, r)) yield return x; break; }
                case "Ammo": { foreach (var x in AmmoTrial(name, r)) yield return x; break; }
                case "Kitchen": { foreach (var x in Kitchen(name, r)) yield return x; break; }
                case "Seed": { foreach (var x in Seed(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Aging": { foreach (var x in Aging(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Wish": { foreach (var x in WishTrial(name, r)) yield return x; break; }
                case "Join": { foreach (var x in JoinTrial(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Store": { foreach (var x in Store(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Art": { foreach (var x in Art(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Works": { foreach (var x in Works(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "Beast": { foreach (var x in Beast(DefDatabase<ThingDef>.GetNamed(name), r)) yield return x; break; }
                case "StudioEvolveDef":
                {
                    var ed = GenDefDatabase.GetAllDefsInDatabaseForDef(GenTypes.AllTypes.First(z => z.Name == "StudioEvolveDef" && typeof(Def).IsAssignableFrom(z) && GenDefDatabase.GetAllDefsInDatabaseForDef(z).Any(q => q.defName == name))).First(q => q.defName == name);
                    var rc = (ed.GetType().GetField("races")?.GetValue(ed) as List<ThingDef>)?.FirstOrDefault() ?? DefDatabase<ThingDef>.GetNamed("Muffalo"); foreach (var x in Breed(rc, r)) yield return x; break;
                }
                case "Change":
                {
                    var hd = DefDatabase<HediffDef>.GetNamed(name); object ext = hd.modExtensions?.FirstOrDefault(z => z.GetType().Name == "ModExtension_StudioMutation"); var rc = (ext?.GetType().GetField("races")?.GetValue(ext) as List<ThingDef>)?.FirstOrDefault() ?? DefDatabase<ThingDef>.GetNamed("Muffalo");
                    r.how = "change"; var rots = new[] { Rot4.South, Rot4.East, Rot4.North, Rot4.West, Rot4.East }; var was = Animal(rc, At(10), Gender.Female, true); was.Rotation = Rot4.East;
                    for (int i = 0; i < 5; i++) { var p = Animal(rc, At(14 + i * 4), Gender.Female, i < 4); p.health.AddHediff(hd); p.Drawer.renderer.SetAllGraphicsDirty(); p.Rotation = rots[i]; if (i == 1) foreach (var st in new[] { StatDefOf.MoveSpeed, StatDefOf.MeatAmount, StatDefOf.LeatherAmount, StatDefOf.MeleeDamageFactor, StatDefOf.IncomingDamageFactor, StatDefOf.ComfyTemperatureMin }) { float a = was.GetStatValue(st), b = p.GetStatValue(st); if (Mathf.Abs(a - b) > 0.01f) r.self.Add(st.defName + ": " + a.ToString("0.##", CultureInfo.InvariantCulture) + " > " + b.ToString("0.##", CultureInfo.InvariantCulture)); } }
                    look(At(18).ToVector3Shifted(), 7f); yield return 1; for (int i = 0; i < 5; i++) cast[cast.Count - 5 + i].Rotation = rots[i]; yield return Photo; yield return 30; break;
                }
                case "ThingDef":
                {
                    var d = DefDatabase<ThingDef>.GetNamed(name); var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null);
                    if (d.category == ThingCategory.Building) { r.how = "trap"; t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, At(16), map); for (int i = 0; i < 2; i++) Person(At(18, i * 2 - 1), true); var b = Now(); yield return Photo; for (int i = 0; i < 12; i++) { foreach (var p in cast.Where(x => x.Spawned && !x.Downed && x.CurJobDef != JobDefOf.Wait && !x.InMentalState)) Still(p); yield return 60; if (i == 1) { After(r, b, null); b = Now(); } } After(r, b, null, "later: "); break; }
                    if (d.race != null && d.race.Animal) { foreach (var x in ((t as ThingWithComps)?.AllComps.Any(c => c.GetType().Name == "CompStudioEvolve") == true ? Breed(d, r) : Beast(d, r))) yield return x; break; }
                    var who = Person(At(14), false);
                    if (d.IsWeapon)
                    {
                        if (((ThingWithComps)t).AllComps.Any(c => c.GetType().Name == "CompStudioLife")) { who.equipment.AddEquipment((ThingWithComps)t); foreach (var x in Career(who, (ThingWithComps)t, r)) yield return x; break; }
                        Psychic(who); who.equipment.AddEquipment((ThingWithComps)t); yield return 5; var ea = ((ThingWithComps)t).GetComp<CompEquippableAbility>();
                        foreach (var x in ea != null ? Cast(who, ea.AbilityForReading, r) : d.IsRangedWeapon ? Shoot(who, r) : Life(who, r)) yield return x; break;
                    }
                    if (d.IsApparel) { who.apparel.Wear((Apparel)t, false); yield return 5; foreach (var x in Life(who, r)) yield return x; break; }
                    // an item that is used up: whoever uses it gets something
                    r.how = "use"; GenSpawn.Spawn(t, At(13), map); Psychic(who); var hd = who.health.hediffSet.hediffs.ToList(); var ab = who.abilities.AllAbilitiesForReading.ToList(); var use = t.TryGetComp<CompUsable>(); if (use == null) { r.note = "nothing to do with it"; break; }
                    use.TryStartUseJob(who, LocalTargetInfo.Invalid, true); for (int i = 0; i < 20 && !t.Destroyed; i++) yield return 60; if (!t.Destroyed) { r.note = "it was not used"; break; }
                    var na = who.abilities.AllAbilitiesForReading.FirstOrDefault(x => !ab.Contains(x)); r.self.Add(na != null ? "learns " + na.def.defName : "gets " + string.Join(" ", who.health.hediffSet.hediffs.Where(h => !hd.Contains(h)).Select(h => h.def.defName)));
                    foreach (var x in na != null ? Cast(who, na, r) : Life(who, r)) yield return x; break;
                }
                default: r.note = "cannot try a " + type; break;
            }
        }
        /// <summary>How something on a person looks: the five bodies, from the front, the side and the back.</summary>
        static IEnumerable<int> Looks(string name, Report r)
        {
            r.how = "looks"; var g = DefDatabase<GeneDef>.GetNamedSilentFail(name); var tt = DefDatabase<TattooDef>.GetNamedSilentFail(name); var ha = DefDatabase<HairDef>.GetNamedSilentFail(name); var hd = DefDatabase<HediffDef>.GetNamedSilentFail(name); var td = DefDatabase<ThingDef>.GetNamedSilentFail(name);
            var bodies = new[] { BodyTypeDefOf.Male, BodyTypeDefOf.Female, BodyTypeDefOf.Thin, BodyTypeDefOf.Fat, BodyTypeDefOf.Hulk }; var rots = new[] { Rot4.South, Rot4.East, Rot4.North }; var skins = new[] { new Color(0.95f, 0.78f, 0.62f), new Color(0.95f, 0.78f, 0.62f), new Color(0.55f, 0.36f, 0.22f), new Color(0.95f, 0.78f, 0.62f), new Color(0.95f, 0.78f, 0.62f) }; var made = new List<Pawn>();
            for (int z = 0; z < 3; z++) for (int i = 0; i < 5; i++)
            {
                var p = Person(At(14 + i * 2, 2 - z * 2), false); p.story.bodyType = bodies[i]; p.story.skinColorOverride = skins[i]; p.story.HairColor = new Color(0.8f, 0.55f, 0.25f); if (ha == null) p.story.hairDef = DefDatabase<HairDef>.GetNamed("Bald"); else p.story.hairDef = ha; if (p.style != null) { p.style.beardDef = BeardDefOf.NoBeard; if (ModsConfig.IdeologyActive) { p.style.FaceTattoo = tt != null && tt.tattooType == TattooType.Face ? tt : TattooDefOf.NoTattoo_Face; p.style.BodyTattoo = tt != null && tt.tattooType == TattooType.Body ? tt : TattooDefOf.NoTattoo_Body; } }
                if (g != null) p.genes.AddGene(g, true); if (hd != null) p.health.AddHediff(hd); if (td != null && td.IsApparel) p.apparel.Wear((Apparel)ThingMaker.MakeThing(td, td.MadeFromStuff ? GenStuff.DefaultStuffFor(td) : null), false);
                p.Drawer.renderer.SetAllGraphicsDirty(); p.Rotation = rots[z]; made.Add(p);
            }
            look(At(18).ToVector3Shifted(), 4.2f); yield return 1; for (int i = 0; i < made.Count; i++) made[i].Rotation = rots[i / 5]; yield return Photo; r.log.Add("shown " + made.Count); foreach (var m in Log.Messages.Where(x => x.type == LogMessageType.Error)) if (r.errors.Count < 6 && !seenErrors.Contains(m.text)) { seenErrors.Add(m.text); r.errors.Add(m.text.Substring(0, Math.Min(300, m.text.Length))); }
        }
        static void Psychic(Pawn p) { if (!ModsConfig.RoyaltyActive) return; var h = (Hediff_Level)p.health.AddHediff(HediffDefOf.PsychicAmplifier, p.health.hediffSet.GetBrain()); h.SetLevelTo(6); p.psychicEntropy.OffsetPsyfocusDirectly(1f); }

        static Pawn Animal(ThingDef race, IntVec3 at, Gender sex, bool grown)
        {
            var k = DefDatabase<PawnKindDef>.AllDefsListForReading.First(x => x.race == race); var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, Faction.OfPlayer, forceGenerateNewPawn: true, fixedGender: sex, fixedBiologicalAge: grown ? race.race.lifeStageAges.Last().minAge + 1f : 0f, canGeneratePawnRelations: false));
            foreach (var h in p.health.hediffSet.hediffs.ToList()) p.health.RemoveHediff(h); GenSpawn.Spawn(p, at, map); cast.Add(p); p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait, 60000), JobCondition.InterruptForced); return p;
        }
        static List<Hediff> Changes(Pawn p) => p.health.hediffSet.hediffs.Where(h => h.def.modExtensions != null && h.def.modExtensions.Any(z => z.GetType().Name == "ModExtension_StudioMutation")).ToList();
        /// <summary>A faction: is it in the world, one of each of its people with what they carry, and what an attack brings.</summary>
        static IEnumerable<int> People(FactionDef fd, Report r)
        {
            r.how = "faction"; var f = Find.FactionManager.FirstFactionOfDef(fd); if (f == null) { r.note = "this world does not have it"; f = FactionGenerator.NewGeneratedFaction(new FactionGeneratorParms(fd)); Find.FactionManager.Add(f); }
            var towns = Find.WorldObjects.Settlements.Where(s => s.Faction == f).ToList(); r.self.Add("name: " + f.Name); r.self.Add("leader: " + (f.leader == null ? "nobody" : f.leader.Name?.ToStringFull + ", " + f.LeaderTitle)); r.self.Add("with you: " + (f.HostileTo(Faction.OfPlayer) ? "enemy" : f.PlayerRelationKind.ToString().ToLower()) + " " + f.PlayerGoodwill); r.self.Add("towns: " + towns.Count + (towns.Count > 0 ? " (" + string.Join(", ", towns.Take(5).Select(s => s.Label)) + ")" : ""));
            var kinds = fd.pawnGroupMakers.SelectMany(g => g.options.Concat(g.traders).Concat(g.guards)).Select(o => o.kind).Distinct().Where(k => k.RaceProps.Humanlike).ToList(); int i = 0;
            foreach (var k in kinds)
            {
                Pawn p = null; int armed = 0, bare = 0; string xs = ""; var held = new List<string>(); for (int n = 0; n < 6; n++) { p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, f, forceGenerateNewPawn: true, canGeneratePawnRelations: false)); if (p.equipment.Primary != null) { armed++; if (!held.Contains(p.equipment.Primary.def.label)) held.Add(p.equipment.Primary.def.label); } if (p.apparel.WornApparelCount == 0) bare++; if (p.genes != null && p.genes.Xenotype != XenotypeDefOf.Baseliner) xs = p.genes.XenotypeLabel; if (n < 5) p.Destroy(); }
                GenSpawn.Spawn(p, At(11 + (i % 7) * 2, i < 7 ? 1 : -2), map); cast.Add(p); p.Rotation = Rot4.South; Still(p); i++;
                r.friend.Add(k.label + ": " + (held.Count > 0 ? string.Join(" / ", held) : "no weapon") + " (armed " + armed + " of 6); " + (bare > 0 ? bare + " of 6 without clothes; " : "") + "wears " + string.Join(", ", p.apparel.WornApparel.Select(a => a.def.label)) + (xs != "" ? "; " + xs : "") + (k.abilities != null && k.abilities.Count > 0 ? "; can " + string.Join(", ", k.abilities.Select(a => a.label)) : ""));
            }
            look(At(17).ToVector3Shifted(), 7f); yield return 2; foreach (var p in cast) p.Rotation = Rot4.South; yield return Photo;
            foreach (float pts in new[] { 300f, 1000f, 3000f })
            {
                var ip = new IncidentParms { target = map, faction = f, points = pts }; var ways = DefDatabase<RaidStrategyDef>.AllDefsListForReading.Where(s => { try { return s.Worker.CanUseWith(ip, PawnGroupKindDefOf.Combat); } catch (Exception) { return false; } }).ToList();
                var gp = new PawnGroupMakerParms { groupKind = PawnGroupKindDefOf.Combat, tile = map.Tile, faction = f, points = Mathf.Max(pts, fd.MinPointsToGeneratePawnGroup(PawnGroupKindDefOf.Combat)), raidStrategy = ways.FirstOrDefault() ?? RaidStrategyDefOf.ImmediateAttack };
                var who = PawnGroupMakerUtility.GeneratePawns(gp).ToList(); r.ground.Add("attack of " + pts + ": " + string.Join(", ", who.GroupBy(p => p.kindDef.label).OrderByDescending(g => g.Count()).Select(g => g.Count() + " " + g.Key))); if (pts == 1000f) r.log.Add("ways: " + string.Join(", ", ways.Select(s => s.defName))); foreach (var p in who) p.Destroy(); yield return 5;
            }
            // do some of them arrive riding an animal of the mod?
            foreach (var rt in AppDomain.CurrentDomain.GetAssemblies().Where(a => a.GetName().Name.StartsWith("RMS_") || a.GetName().Name.Contains("Studio")).SelectMany(a => { try { return a.GetTypes(); } catch (Exception) { return new Type[0]; } }).Where(t => t.GetMethod("GiveMounts", BindingFlags.Static | BindingFlags.Public) != null).ToList())
            {
                foreach (var p in cast) if (!p.Destroyed) p.Destroy(); var gp = new PawnGroupMakerParms { groupKind = PawnGroupKindDefOf.Combat, tile = map.Tile, faction = f, points = 1500f, raidStrategy = RaidStrategyDefOf.ImmediateAttack }; var who = PawnGroupMakerUtility.GeneratePawns(gp).Take(8).ToList(); int k = 0; foreach (var p in who) { GenSpawn.Spawn(p, At(11 + (k % 4) * 3, k < 4 ? 2 : -3), map); k++; }
                var lord = Verse.AI.Group.LordMaker.MakeNewLord(f, new LordJob_AssaultColony(f), map, who); int given = (int)rt.GetMethod("GiveMounts").Invoke(null, new object[] { lord, who.ToList(), 1500f, map, true }); var beasts = map.mapPawns.AllPawnsSpawned.Where(p => p.Faction == f && p.RaceProps.Animal).ToList(); if (given > 0) r.log.Add("arrive riding: " + given + " of " + who.Count + " (" + string.Join(", ", beasts.Select(b => b.kindDef.label).Distinct()) + ")");
                if (given > 0) { look(At(16).ToVector3Shifted(), 7f); yield return 2; yield return Photo; } foreach (var p in who.Concat(beasts)) if (!p.Destroyed) p.Destroy(); yield return 2;
            }
            foreach (var m in Log.Messages.Where(x => x.type == LogMessageType.Error).Skip(0)) if (r.errors.Count < 6 && !seenErrors.Contains(m.text)) { seenErrors.Add(m.text); r.errors.Add(m.text.Substring(0, Math.Min(300, m.text.Length))); }
        }
        static readonly HashSet<string> seenErrors = new HashSet<string>();
        static string Hed(Pawn p) => string.Join(", ", p.health.hediffSet.hediffs.Where(h => h.Visible).Select(h => h.LabelCap)); static string Caps(Pawn p) => "awake " + p.health.capacities.GetLevel(PawnCapacityDefOf.Consciousness).ToStringPercent() + ", moving " + p.health.capacities.GetLevel(PawnCapacityDefOf.Moving).ToStringPercent() + ", hands " + p.health.capacities.GetLevel(PawnCapacityDefOf.Manipulation).ToStringPercent() + ", breathing " + p.health.capacities.GetLevel(PawnCapacityDefOf.Breathing).ToStringPercent() + ", pain " + p.health.hediffSet.PainTotal.ToStringPercent();
        /// <summary>The person's own C#: every class of the namespace does its work once, as the game would call it. A mistake in one does not stop the others.</summary>
        static IEnumerable<int> Code(string ns, Report r)
        {
            r.how = "code"; bool Mine(Type t) { for (; t != null; t = t.DeclaringType) if (t.Namespace == ns || (t.Namespace ?? "").StartsWith(ns + ".")) return true; return false; }
            bool Ours(Delegate d) => d != null && Mine(d.Method.DeclaringType);
            string Short(Exception e) { while (e.InnerException != null) e = e.InnerException; return e.GetType().Name + ": " + e.Message + " @ " + (e.StackTrace ?? "").Split('\n').FirstOrDefault()?.Trim(); }
            IEnumerable<int> Safe(string who, IEnumerable<int> todo)
            {
                var b0 = Log.Messages.ToList(); var it = todo.GetEnumerator(); bool bad = false; int e0 = r.errors.Count, l0 = r.log.Count;
                while (true) { bool more; try { more = it.MoveNext(); } catch (Exception e) { r.errors.Add(who + ": " + Short(e)); bad = true; more = false; } if (!more) break; yield return it.Current; }
                for (int i = e0; i < r.errors.Count; i++) if (!r.errors[i].StartsWith(who)) { bad = true; r.errors[i] = who + ": " + r.errors[i]; } for (int i = l0; i < r.log.Count; i++) if (r.log[i].StartsWith("rests ")) r.log[i] = who.Split(' ').Last() + ": " + r.log[i];
                foreach (var m in Log.Messages.Where(x => x.type == LogMessageType.Error && !b0.Contains(x) && !r.errors.Any(q => q.Contains(x.text.Substring(0, Math.Min(80, x.text.Length)))))) { bad = true; if (r.errors.Count < 12) r.errors.Add(who + ": " + m.text.Substring(0, Math.Min(400, m.text.Length))); }
                r.self.Add((bad ? "BAD " : "ok ") + who);
            }
            string Saves(IExposable x) { try { var s = Scribe.saver.DebugOutputFor(x); return s.Length + " letters"; } catch (Exception e) { r.errors.Add("saving: " + Short(e)); return "no"; } }
            var types = GenTypes.AllTypes.Where(Mine).Where(t => !t.IsNested).ToList(); r.ground.Add("classes: " + types.Count); if (types.Count == 0) { r.note = "no classes: the DLL did not load"; yield break; }
            // 1) the patches: which methods of the game carry one of ours
            var hz = AppDomain.CurrentDomain.GetAssemblies().Select(a => a.GetType("HarmonyLib.Harmony")).FirstOrDefault(x => x != null); var live = new HashSet<Type>();
            if (hz != null)
                foreach (MethodBase m in (System.Collections.IEnumerable)hz.GetMethod("GetAllPatchedMethods", BindingFlags.Static | BindingFlags.Public).Invoke(null, null))
                {
                    var info = hz.GetMethod("GetPatchInfo", BindingFlags.Static | BindingFlags.Public).Invoke(null, new object[] { m }); if (info == null) continue;
                    foreach (var part in new[] { "Prefixes", "Postfixes", "Transpilers", "Finalizers" }) foreach (var p in (System.Collections.IEnumerable)info.GetType().GetField(part).GetValue(info)) { var pm = (MethodInfo)(p.GetType().GetProperty("PatchMethod")?.GetValue(p) ?? p.GetType().GetField("PatchMethod")?.GetValue(p)); if (pm != null && Mine(pm.DeclaringType)) { live.Add(pm.DeclaringType); r.log.Add("patch on " + m.DeclaringType?.Name + "." + m.Name + ": " + pm.DeclaringType.Name); } }
                }
            foreach (var t in types.Where(t => t.GetCustomAttributes(true).Any(a => a.GetType().Name == "HarmonyPatch"))) if (!live.Contains(t)) { r.errors.Add(t.Name + ": this patch is not on (nothing called PatchAll, or it did not find the method)"); r.self.Add("BAD patch " + t.Name); } else r.self.Add("ok patch " + t.Name);
            // 2) what is made by itself when the game starts
            foreach (var t in types.Where(t => !t.IsAbstract))
            {
                bool has; if (typeof(MapComponent).IsAssignableFrom(t)) has = map.components.Any(c => c.GetType() == t); else if (typeof(GameComponent).IsAssignableFrom(t)) has = Current.Game.components.Any(c => c.GetType() == t); else if (typeof(WorldComponent).IsAssignableFrom(t)) has = Find.World.components.Any(c => c.GetType() == t);
                else if (typeof(Mod).IsAssignableFrom(t)) { var mod = LoadedModManager.ModHandles.FirstOrDefault(c => c.GetType() == t); has = mod != null; if (has && !mod.SettingsCategory().NullOrEmpty()) foreach (var x in Safe("options " + mod.SettingsCategory(), Open(new Dialog_ModSettings(mod)))) yield return x; }
                else if (typeof(Def).IsAssignableFrom(t)) { has = true; r.log.Add(t.Name + ": " + GenDefDatabase.GetAllDefsInDatabaseForDef(t).Count() + " defs"); }
                else continue; r.self.Add((has ? "ok " : "BAD ") + t.Name); if (!has) r.errors.Add(t.Name + ": the game did not make it");
            }
            foreach (var t in types.Where(t => t.GetCustomAttributes(true).Any(a => a is DefOf))) { var gone = t.GetFields(BindingFlags.Static | BindingFlags.Public).Where(f => f.GetValue(null) == null && !f.GetCustomAttributes(true).Any(a => a.GetType().Name.StartsWith("MayRequire"))).Select(f => f.Name).ToList(); r.self.Add((gone.Count > 0 ? "BAD " : "ok ") + t.Name); if (gone.Count > 0) r.errors.Add(t.Name + ": nothing found for " + string.Join(", ", gone)); }
            // 3) people with our conditions and genes; things with our parts
            Pawn me = Person(At(14), false), friend = Person(At(15, 2), false), foe1 = Person(At(28), true); int at = 0;
            foreach (var h in DefDatabase<HediffDef>.AllDefsListForReading.Where(h => Mine(h.hediffClass) || (h.comps?.Any(c => Mine(c.GetType()) || Mine(c.compClass)) ?? false)).ToList()) foreach (var x in Safe("condition " + h.defName, Sickened(h, Saves, r))) yield return x;
            if (ModsConfig.BiotechActive) foreach (var g in DefDatabase<GeneDef>.AllDefsListForReading.Where(g => Mine(g.geneClass)).ToList()) foreach (var x in Safe("gene " + g.defName, Gened(g, r))) yield return x;
            foreach (var d in DefDatabase<ThoughtDef>.AllDefsListForReading.Where(d => Mine(d.workerClass) || Mine(d.thoughtClass)).ToList()) foreach (var x in Safe("thought " + d.defName, Thinks(d, me, friend, r))) yield return x;
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.category != ThingCategory.Pawn && !d.IsBlueprint && !d.IsFrame && (Mine(d.thingClass) || (d.comps?.Any(c => Mine(c.GetType()) || Mine(c.compClass)) ?? false))).ToList()) { at++; foreach (var x in Safe("thing " + d.defName, Handled(d, At(16 + at * 3 % 24, -2), me, Ours, Saves, r))) yield return x; }
            foreach (var d in DefDatabase<AbilityDef>.AllDefsListForReading.Where(d => Mine(d.abilityClass) || (d.comps?.Any(c => Mine(c.GetType()) || Mine(c.compClass)) ?? false)).ToList()) { var p = Person(At(13, -1), false); Psychic(p); p.abilities.GainAbility(d); foreach (var x in Safe("ability " + d.defName, Cast(p, p.abilities.GetAbility(d), r))) yield return x; r.how = "code"; }
            foreach (var d in DefDatabase<IncidentDef>.AllDefsListForReading.Where(d => Mine(d.workerClass)).ToList()) foreach (var x in Safe("event " + d.defName, Happens(d, r))) yield return x;
            look(At(18).ToVector3Shifted(), 9f); yield return Photo; yield return 10;
        }
        static IEnumerable<int> Open(Window w) { Find.WindowStack.Add(w); yield return 240; if (!Find.WindowStack.Windows.Contains(w)) throw new Exception("the window closed by itself"); w.Close(false); }
        static IEnumerable<int> Sickened(HediffDef h, Func<IExposable, string> saves, Report r)
        {
            var p = Person(At(12, 2), false); var x = HediffMaker.MakeHediff(h, p); p.health.AddHediff(x); float s0 = x.Severity; yield return 2600; r.log.Add(h.defName + ": severity " + s0.ToString("0.###", CultureInfo.InvariantCulture) + " > " + x.Severity.ToString("0.###", CultureInfo.InvariantCulture) + ", says \"" + x.LabelCap + "\"; saved " + saves(x)); var tip = x.GetTooltip(p, false);
        }
        static IEnumerable<int> Gened(GeneDef g, Report r)
        {
            var p = Person(At(12, -2), false); var x = p.genes.AddGene(g, true); if (x == null) throw new Exception("it could not be added"); Hurt(p, 8f, null); float w = Wounds(p); map.skyManager.ForceSetCurSkyGlow(0f); yield return 2600; r.log.Add(g.defName + ": wounds " + w.ToString("0.#", CultureInfo.InvariantCulture) + " > " + Wounds(p).ToString("0.#", CultureInfo.InvariantCulture)); map.skyManager.ForceSetCurSkyGlow(1f);
        }
        static IEnumerable<int> Thinks(ThoughtDef d, Pawn me, Pawn friend, Report r)
        {
            if (d.workerClass == null) { me.needs.mood.thoughts.memories.TryGainMemory(d); yield return 10; r.log.Add(d.defName + ": remembered"); yield break; }
            var a = d.Worker.CurrentState(me); for (int k = 0; k < 3; k++) { var f = k == 0 ? friend : Person(me.Position + new IntVec3(k, 0, 1), false); me.relations.AddDirectRelation(PawnRelationDefOf.Sibling, f); for (int i = 0; i < 6; i++) me.needs.mood.thoughts.memories.TryGainMemory(ThoughtDefOf.RescuedMe, f); if (k == 0) { f.Position = me.Position + IntVec3.East; f.Notify_Teleported(); } } yield return 200; var b = d.Worker.CurrentState(me); r.log.Add(d.defName + ": " + (a.Active ? "stage " + a.StageIndex : "no") + " > " + (b.Active ? "stage " + b.StageIndex : "no") + " with three friends near");
        }
        static IEnumerable<int> Handled(ThingDef d, IntVec3 c, Pawn me, Func<Delegate, bool> ours, Func<IExposable, string> saves, Report r)
        {
            var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); if (d.CanHaveFaction) t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, c, map); var pw = t.TryGetComp<CompPowerTrader>(); if (pw != null) pw.PowerOn = true; me.Position = c + IntVec3.South * 2; me.Notify_Teleported(); if (me.needs.rest != null) me.needs.rest.CurLevelPercentage = 0.4f; yield return 2600;
            var said = new List<string>(); var txt = t.GetInspectString(); if (!txt.NullOrEmpty()) said.Add("says \"" + txt.Replace("\n", " / ") + "\""); if (t is Building bd) bd.DrawExtraSelectionOverlays();
            foreach (var g in t.GetGizmos().OfType<Command>().ToList())
            {
                var act = (g as Command_Action)?.action ?? (Delegate)(g as Command_Toggle)?.toggleAction; if (!ours(act)) continue; var before = Find.WindowStack.Windows.ToList(); said.Add("button " + g.defaultLabel); act.DynamicInvoke(); yield return 240;
                foreach (var w in Find.WindowStack.Windows.Where(w => !before.Contains(w)).ToList()) { said.Add("opens " + w.GetType().Name); w.Close(false); }
            }
            if (me.drafter != null) me.drafter.Drafted = false; List<FloatMenuOption> opts = FloatMenuMakerMap.GetOptions(new List<Pawn> { me }, t.DrawPos, out _);
            foreach (var o in opts.Where(o => o.action != null && (ours(o.action) || t is ThingWithComps tc && tc.AllComps.Where(k => k.GetType().Namespace == r.def).Any(k => k.CompFloatMenuOptions(me).Any(q => q.Label == o.Label)))).ToList())
            {
                o.action(); said.Add("right click " + o.Label + ": " + me.CurJobDef?.defName); int j = me.CurJob?.loadID ?? -1; for (int i = 0; i < 60 && me.CurJob?.loadID == j; i++) yield return 60; said.Add(me.CurJob?.loadID == j ? "(still at it after an hour)" : "finished");
            }
            Still(me); said.Add("saved " + saves(t)); if (t.def.useHitPoints) { me.Position = At(4); me.Notify_Teleported(); t.TakeDamage(new DamageInfo(DamageDefOf.Cut, 5f, 2f, -1f, me)); yield return 60; said.Add("hit: " + (t.Destroyed ? "gone" : t.HitPoints + "/" + t.MaxHitPoints)); if (!t.Destroyed) t.TakeDamage(new DamageInfo(DamageDefOf.Bomb, 99999f)); }
            else t.Destroy(); yield return 60; r.log.Add(d.defName + ": " + string.Join("; ", said));
        }
        static IEnumerable<int> Happens(IncidentDef d, Report r)
        {
            var ip = StorytellerUtility.DefaultParmsNow(d.category, map); ip.forced = true; var f = Floor(); int n = Find.LetterStack.LettersListForReading.Count; bool can = d.Worker.CanFireNow(ip), did = d.Worker.TryExecute(ip); yield return 600; var g = Floor(); int more = map.listerThings.AllThings.Count;
            r.log.Add(d.defName + ": can " + can + ", happened " + did + ", letters +" + (Find.LetterStack.LettersListForReading.Count - n)); if (!did) throw new Exception("it did not happen (TryExecuteWorker said no)");
        }
        /// <summary>Something to eat, drink or take: what it does at once, when it wears off, and after taking a lot of it.</summary>
        static IEnumerable<int> Taste(ThingDef d, Report r)
        {
            r.how = "taste"; var p = Person(At(14), false); GenPlace.TryPlaceThing(With(d, Mathf.Min(d.stackLimit, 20)), At(17), map, ThingPlaceMode.Near); look(At(15).ToVector3Shifted(), 5f); yield return 2; yield return Photo;
            if (p.needs.food != null) p.needs.food.CurLevelPercentage = 0.2f; float food = p.needs.food?.CurLevelPercentage ?? 0f; p.health.hediffSet.Clear(); r.self.Add("before: " + Caps(p)); var t = ThingMaker.MakeThing(d); GenSpawn.Spawn(t, p.Position, map); float ate = t.Ingested(p, 1f); if (p.needs.food != null) p.needs.food.CurLevel += ate; yield return 5;
            r.log.Add("taken: " + (Hed(p) == "" ? "nothing" : Hed(p))); r.self.Add("then: " + Caps(p)); if (p.needs.food != null) r.self.Add("food " + food.ToStringPercent() + " > " + p.needs.food.CurLevelPercentage.ToStringPercent()); var th = p.needs.mood?.thoughts.memories.Memories.Select(m => m.LabelCap).ToList(); if (th != null && th.Count > 0) r.self.Add("thinks: " + string.Join(", ", th));
            foreach (var h in p.health.hediffSet.hediffs.Where(h => h.def.stages != null && h.def.stages.Count > 1 && !h.def.isBad).ToList()) { h.Severity = 0.02f; r.log.Add("wearing off: " + h.LabelCap + "; " + Caps(p)); }
            for (int i = 0; i < 12 && !p.Dead; i++) { var u = ThingMaker.MakeThing(d); GenSpawn.Spawn(u, p.Position, map); u.Ingested(p, 1f); } yield return 5; r.log.Add("after twelve: " + (p.Dead ? "dead" : Hed(p)));
        }
        /// <summary>An illness: every stage, how it spreads in a room, what cures it, what it leaves.</summary>
        // ---- a painted place: its world map is made as if a caravan had arrived, and what is there is counted; its pages are read ----
        // ---- what happens leaves a mark (Marks.cs)
        static Def StudioDef(string type, string name) => (Def)GenDefDatabase.GetDefSilentFail(GenDefDatabase.AllDefTypesWithDatabases().First(t => t.Name == type), name);
        static object Comp(string type) => Current.Game.components.First(c => c.GetType().Name == type);
        static object Call(object o, string f, params object[] a) => o.GetType().GetMethods().First(m => m.Name == f && m.GetParameters().Length >= a.Length).Invoke(o, a.Concat(o.GetType().GetMethods().First(m => m.Name == f && m.GetParameters().Length >= a.Length).GetParameters().Skip(a.Length).Select(p => p.DefaultValue)).ToArray());
        static void Letters(Report r, string before) { foreach (var x in Find.LetterStack.LettersListForReading.ToList()) { r.log.Add(before + x.Label + " - " + ((x as ChoiceLetter)?.Text.ToString() ?? "").Replace("\n", " ")); Find.LetterStack.RemoveLetter(x); } }
        /// <summary>Every moment happens to somebody, for real, with the chance at 100 %.</summary>
        static IEnumerable<int> Scars(string name, Report r)
        {
            r.how = "marks"; var d = StudioDef("StudioScarDef", name); Put(d, "chance", 1f); Put(d, "restDays", 0f); Put(d, "max", 99); var c = Comp("GameComponent_StudioScars"); foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x);
            look(At(18).ToVector3Shifted(), 8f); var all = (System.Collections.IList)Fld(d, "marks"); int at = 0;
            foreach (var what in new[] { "LostPart", "NearDeath", "LovedOneDied", "Hunger", "BrokeDown", "FirstKill" })
            {
                var p = Person(At(10 + at * 2), false); at++; Pawn q = null; if (what == "LovedOneDied") { q = Person(At(10 + at * 2, 2), false); p.relations.AddDirectRelation(PawnRelationDefOf.Spouse, q); } Call(c, "Look"); Letters(r, "(before) "); var was = Look(p); var skills = p.skills.skills.ToDictionary(s => s.def, s => s.Level); var parts = p.health.hediffSet;
                if (what == "LostPart") p.health.AddHediff(HediffDefOf.MissingBodyPart, parts.GetNotMissingParts().First(x => x.def.defName == "Hand"));
                if (what == "NearDeath") { for (int i = 0; i < 40 && p.health.summaryHealth.SummaryHealthPercent > 0.3f && !p.Dead; i++) p.health.AddHediff(HediffDefOf.Cut, parts.GetNotMissingParts().Where(x => x.depth == BodyPartDepth.Outside && !x.def.defName.Contains("Head") && !x.def.defName.Contains("Neck") && x.def.hitPoints >= 10).RandomElement()).Severity = 3f; Call(c, "Look"); foreach (var h in parts.hediffs.ToList()) p.health.RemoveHediff(h); }
                if (what == "LovedOneDied") q.Kill(null); if (what == "Hunger") { p.health.AddHediff(HediffDefOf.Malnutrition).Severity = 0.5f; Call(c, "Look"); p.health.RemoveHediff(parts.GetFirstHediffOfDef(HediffDefOf.Malnutrition)); }
                if (what == "BrokeDown") { p.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Berserk, forced: true); Call(c, "Look"); p.MentalState?.RecoverFromState(); } if (what == "FirstKill") p.records.Increment(RecordDefOf.KillsHumanlikes);
                Call(c, "Look"); Letters(r, what + ": "); var now = new List<string>(); Diff(now, "", was, p); foreach (var s in p.skills.skills) if (s.Level > skills[s.def]) now.Add(s.def.label + " +" + (s.Level - skills[s.def])); r.self.Add(what + ": " + string.Join(", ", now.Where(x => x.StartsWith("has ") || x.Contains(" +")))); yield return 2;
            }
            yield return Photo;
            foreach (var t in all.Cast<object>().SelectMany(m => ((System.Collections.IEnumerable)Fld(m, "tales")).Cast<TaleDef>()).Distinct().ToList())
            {
                var p = Person(At(12), false); var q = Person(At(14), false); for (int i = 0; i < 20 && p.skills.skills.Any(z => z.TotallyDisabled); i++) { p.Destroy(); p = Person(At(12), false); } Call(c, "Look"); foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x); float ig = t.ignoreChance; t.ignoreChance = 0f; Tale made = null;
                object[] a = typeof(Tale_DoublePawn).IsAssignableFrom(t.taleClass) ? new object[] { p, q } : t.taleClass == typeof(Tale_SinglePawn) ? new object[] { p } : null; if (t.taleClass.Name == "Tale_DoublePawnAndDef") a = new object[] { p, q, ThingDefOf.Wall }; if (a == null) { var third = t.taleClass.Name.Contains("Thing") || t.taleClass.Name.Contains("Art") ? (object)ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel) : t.taleClass.Name == "Tale_DoublePawnAndDef" ? null : t.taleClass.Name.Contains("Def") ? (t.defName.Contains("Research") ? (Def)DefDatabase<ResearchProjectDef>.AllDefs.First() : ThingDefOf.Wall) : null; a = third == null ? new object[] { p } : new[] { p, third }; }
                try { made = TaleRecorder.RecordTale(t, a); } catch (Exception e) { r.ground.Add(t.defName + ": " + (e.InnerException ?? e).Message); } t.ignoreChance = ig; Call(c, "Look"); if (made == null) r.ground.Add(t.defName + ": the game wrote no tale"); Letters(r, t.defName + ": "); p.Destroy(); q.Destroy(); yield return 1;
            }
        }
        /// <summary>A good builder finishes frames and a good cook cooks, for real; who eats feels it.</summary>
        static IEnumerable<int> Touch(string name, Report r)
        {
            r.how = "marks"; var d = StudioDef("StudioTouchDef", name); bool meals = Fld(d, "what").ToString() == "Meals"; Put(d, "chance", 1f); var p = Person(At(10), false); foreach (var s in p.skills.skills) if (!s.TotallyDisabled) s.Level = 20; var bad = Person(At(10, 3), false); foreach (var s in bad.skills.skills) s.Level = 4; look(At(18).ToVector3Shifted(), 8f);
            string Info(Thing t) => t.LabelNoCount + " | " + (t.GetInspectString() ?? "").Replace("\n", ", ");
            if (!meals)
            {
                int k = 0; foreach (var dn in new[] { "Bed", "Bed", "Bed", "DiningChair", "DiningChair", "DiningChair", "Armchair", "Armchair", "EndTable", "Dresser" })
                {
                    var td = DefDatabase<ThingDef>.GetNamed(dn); var who = k == 9 ? bad : p; var at = At(13 + (k % 5) * 2, k < 5 ? 2 : -3); var stuff = GenStuff.DefaultStuffFor(td); var f = (Frame)ThingMaker.MakeThing(td.frameDef, stuff); f.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(f, at, map); var job = JobMaker.MakeJob(JobDefOf.FinishFrame, f); who.jobs.StartJob(job, JobCondition.InterruptForced); f.CompleteConstruction(who); Still(who);
                    var t = map.thingGrid.ThingsListAt(at).FirstOrDefault(x => x.def == td); if (t == null) { r.errors.Add(dn + " was not built"); k++; continue; } r.log.Add((who == bad ? "(level 4) " : "") + Info(t) + " | " + string.Join(", ", new[] { StatDefOf.Beauty, StatDefOf.Comfort, StatDefOf.BedRestEffectiveness, StatDefOf.MarketValue }.Select(s => s.defName + " " + t.GetStatValue(s).ToString("0.##", CultureInfo.InvariantCulture)))); k++; yield return 3;
                }
                yield return 5; yield return Photo; yield break;
            }
            var made = new List<Thing>(); for (int i = 0; i < 10; i++) { var potato = ThingMaker.MakeThing(ThingDefOf.RawPotatoes); potato.stackCount = 10; foreach (var t in GenRecipe.MakeRecipeProducts(DefDatabase<RecipeDef>.GetNamed("CookMealSimple"), i == 9 ? bad : p, new List<Thing> { potato }, potato, null).ToList()) { t.stackCount = 3; made.Add(t); GenSpawn.Spawn(t, At(13 + i), map); r.log.Add((i == 9 ? "(level 4) " : "") + Info(t)); } }
            var by = made.GroupBy(t => t.LabelNoCount).ToList(); if (by.Any(g => g.Count() > 1)) { var g = by.First(x => x.Count() > 1); r.ground.Add("two of the same go together: " + g.First().CanStackWith(g.Last())); } if (by.Count > 1) r.ground.Add("two that are different go together: " + by[0].First().CanStackWith(by[1].First())); yield return 3; yield return Photo;
            foreach (var g in by) { var q = Person(At(16, 4), false); q.needs.food.CurLevel = 0.1f; var one = g.First().SplitOff(1); string label = one.LabelNoCount; GenSpawn.Spawn(one, q.Position, map); var was = Look(q); one.Ingested(q, 0.9f); var now = new List<string>(); Diff(now, "", was, q); r.self.Add(label + " -> " + string.Join(", ", now)); q.Destroy(); yield return 1; }
        }
        /// <summary>Somebody gets away hurt, comes back twice, and dies.</summary>
        static IEnumerable<int> Nemesis(string name, Report r)
        {
            r.how = "marks"; var d = StudioDef("StudioNemesisDef", name); Put(d, "chance", 1f); var c = Comp("GameComponent_StudioNemesis"); foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x); for (int i = 0; i < 3; i++) Person(At(6, i), false);
            var p = Person(At(14), true); PawnWeaponGenerator.TryGenerateWeaponFor(p, new PawnGenerationRequest(DefDatabase<PawnKindDef>.GetNamed("Pirate"), p.Faction)); var gun = DefDatabase<ThingDef>.GetNamed("Gun_Revolver"); p.TakeDamage(new DamageInfo(DamageDefOf.Bullet, 7f, 2f, -1f, cast[0], p.health.hediffSet.GetNotMissingParts().First(x => x.def == BodyPartDefOf.Torso), gun)); p.health.AddHediff(HediffDefOf.MissingBodyPart, p.health.hediffSet.GetNotMissingParts().First(x => x.def.defName == "Leg")); string first = p.Name.ToStringFull;
            for (int go = 0; go < 2 && !p.Dead; go++)
            {
                Call(c, "Look"); if (p.Spawned) p.ExitMap(false, Rot4.East); Call(c, "Look"); Letters(r, "gets away: "); var all = (System.Collections.IList)Fld(c, "all"); if (all.Count == 0) { r.errors.Add("nobody swore to come back"); yield break; }
                // some days in the world, then the day comes
                yield return 60; if (p.Discarded) r.errors.Add("the game threw them away"); int before = map.mapPawns.AllPawnsSpawned.Count; Put(all[0], "next", Find.TickManager.TicksGame); Call(c, "Look"); Letters(r, "comes back: "); r.log.Add("on the map: " + p.Spawned + ", with " + (map.mapPawns.AllPawnsSpawned.Count - before) + " in all, in a group: " + (Verse.AI.Group.LordUtility.GetLord(p) != null) + ", weapon " + (p.equipment?.Primary?.LabelCap ?? "none") + "; " + Hed(p) + "; " + Caps(p)); if (!p.Spawned) { r.errors.Add("they did not come back"); yield break; }
                look(p.DrawPos, 9f); yield return 3; if (go == 0) yield return Photo; foreach (var x in map.mapPawns.AllPawnsSpawned.Where(x => x != p && x.Faction == p.Faction).ToList()) x.Destroy();
            }
            r.self.Add(first + " > " + p.Name.ToStringFull); if (!p.Dead) p.Kill(null); Call(c, "Look"); Letters(r, "the end: "); r.self.Add("still waiting: " + ((System.Collections.IList)Fld(c, "all")).Count);
        }
        /// <summary>The odd rule of a biome: the arena becomes that biome for some hours, with somebody outside, somebody under a roof and a wild animal.</summary>
        static IEnumerable<int> Odd(BiomeDef b, Report r)
        {
            r.how = "odd"; var ext = b.modExtensions?.FirstOrDefault(x => x.GetType().Name == "ModExtension_StudioBiomeRules"); if (ext == null) { r.errors.Add("it has no odd rule"); yield break; }
            var was = map.TileInfo.PrimaryBiome; map.TileInfo.PrimaryBiome = b; var soil = b.terrainsByFertility.FirstOrDefault()?.terrain ?? TerrainDefOf.Soil; foreach (var c in rect.ExpandedBy(6)) if (c.InBounds(map)) map.terrainGrid.SetTerrain(c, soil);
            foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x);
            foreach (var rule in (System.Collections.IList)Fld(ext, "rules"))
            {
                string when = Fld(rule, "when").ToString(); Put(rule, "everyHours", 1f); Put(rule, "chance", Mathf.Max(0.95f, (float)Fld(rule, "chance"))); foreach (var a in (System.Collections.IList)Fld(rule, "actions")) Put(a, "delayTicks", Mathf.Min(300, (int)Fld(a, "delayTicks")));
                int hour = when == "Night" ? 23 : 11, now = GenLocalDate.HourInteger(map); Find.TickManager.DebugSetTicksGame(Find.TickManager.TicksGame + (hour - now + 24) % 24 * 2500);
                var sky = when == "Rain" ? b.baseWeatherCommonalities.OrderByDescending(w => w.commonality).Select(w => w.weather).FirstOrDefault(w => w.rainRate > 0.5f) ?? DefDatabase<WeatherDef>.GetNamed("Rain") : b.baseWeatherCommonalities.OrderByDescending(w => w.commonality).First().weather;
                var p = Person(At(14), false); foreach (var c in CellRect.CenteredOn(At(26), 2)) { map.roofGrid.SetRoof(c, RoofDefOf.RoofConstructed); if (c.x == At(26).x - 2 || c.x == At(26).x + 2) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel), c, map); } var q = Person(At(26), false); var hares = new List<Pawn>();
                for (int i = 0; i < 6; i++) { var h = PawnGenerator.GeneratePawn(DefDatabase<PawnKindDef>.GetNamed("Hare")); GenSpawn.Spawn(h, At(16 + i, 2), map); cast.Add(h); hares.Add(h); }
                foreach (var x in new[] { p, q, hares[0] }) x.TakeDamage(new DamageInfo(DamageDefOf.Cut, 3f)); look(At(18).ToVector3Shifted(), 9f); map.weatherManager.lastWeather = map.weatherManager.curWeather = sky; map.weatherManager.curWeatherAge = 5000; var before = Now(); if (when == "Death") foreach (var h in hares) h.Kill(null);
                for (int i = 0; i < 6; i++) { map.weatherManager.lastWeather = map.weatherManager.curWeather = sky; map.weatherManager.curWeatherAge = 5000; yield return 500; if (i == 3) yield return Photo; }
                After(r, before, p); r.log.Clear(); r.log.Add(when + ": weather " + sky.label + ", animals alive " + hares.Count(h => !h.Dead) + " of 6, yours " + hares.Count(h => h.Faction == Faction.OfPlayer) + ", done " + rule.GetType().Assembly.GetType(rule.GetType().Namespace + ".GameComponent_StudioBiomeRules").GetField("done").GetValue(null) + " times");
                foreach (var g in Find.LetterStack.LettersListForReading.ToList()) { r.log.Add("letter: " + g.Label + " - " + ((g as ChoiceLetter)?.Text.ToString() ?? "")); Find.LetterStack.RemoveLetter(g); }
            }
            foreach (var g in map.gameConditionManager.ActiveConditions.ToList()) g.End(); map.TileInfo.PrimaryBiome = was;
        }
        static IEnumerable<int> Ruin(string name, Report r)
        {
            r.how = "ruin"; var T = GenDefDatabase.AllDefTypesWithDatabases().First(t => t.Name == "LayoutDef" && t.GetProperty("Width") != null); var ns = T.Namespace; var home = map; var part = DefDatabase<SitePartDef>.GetNamedSilentFail(name + "Site");
            for (int go = 0; go < 2; go++)
            {
                Map pm = null; RimWorld.Planet.Site site = null; if (part == null || !RimWorld.Planet.TileFinder.TryFindNewSiteTile(out var tile, 3, 12)) { r.errors.Add("no place on the world for it"); yield break; }
                site = RimWorld.Planet.SiteMaker.MakeSite(part, tile, null, true, 100f); Find.WorldObjects.Add(site); try { pm = GetOrGenerateMapUtility.GetOrGenerateMap(site.Tile, null); } catch (Exception e) { r.errors.Add("the map: " + e.Message); } if (pm == null) yield break;
                var who = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer); GenSpawn.Spawn(who, CellFinder.RandomEdgeCell(pm), pm);   // a map with nobody of yours goes away
                pm.fogGrid.ClearAllFog(); var comp = pm.components.FirstOrDefault(c => c.GetType().Name == "MapComponent_StudioRuins"); var ruins = Fld(comp, "ruins") as System.Collections.IList; if (ruins == null || ruins.Count == 0) { r.errors.Add("nothing was built"); yield break; } var ruin = ruins[0]; var plan = (Def)Fld(ruin, "layout"); int w = (int)T.GetProperty("Width").GetValue(plan), h = (int)T.GetProperty("Height").GetValue(plan);
                var rect = CellRect.CenteredOn(pm.Center, w + 4, h + 4).ClipInsideMap(pm); var all = rect.Cells.SelectMany(c => c.GetThingList(pm)).Distinct().ToList(); var bodies = all.OfType<Corpse>().ToList(); var pages = all.Where(t => (t as ThingWithComps)?.AllComps.Any(c => c.GetType().Name == "CompStudioPage") == true).ToList();
                int planned = ((List<string>)Fld(plan, "rows")).Sum(q => q.Count(ch => ch == '#')), walls = all.Count(t => t.def == ThingDefOf.Wall), air = rect.Cells.Count(c => c.Roofed(pm) && pm.roofGrid.RoofAt(c) == RoofDefOf.RoofConstructed && !RoofCollapseUtility.WithinRangeOfRoofHolder(c, pm)); var alive = pm.mapPawns.AllPawnsSpawned.Where(p => rect.ExpandedBy(6).Contains(p.Position) && !p.Dead).ToList();
                r.log.Add(plan.label + " (" + plan.defName + ", " + w + "x" + h + "): walls " + walls + " of " + planned + ", furniture " + all.Count(t => t.def.category == ThingCategory.Building && t.def != ThingDefOf.Wall && !t.def.IsDoor && !t.def.building.isNaturalRock) + ", bodies " + bodies.Count + ", bones " + bodies.Count(b => b.GetRotStage() == RotStage.Dessicated) + ", pages " + pages.Count + ", living there " + alive.Count + (alive.Count > 0 ? " (" + string.Join(", ", alive.GroupBy(p => p.kindDef.label).Select(g => g.Count() + " " + g.Key)) + ")" : "") + ", roof in the air " + air + ", things " + all.Count(t => t.def.category == ThingCategory.Item && !(t is Corpse)) + ", plants inside " + all.Count(t => t is Plant));
                Current.Game.CurrentMap = pm; look(pm.Center.ToVector3Shifted(), Mathf.Max(12f, Mathf.Max(h, w * 0.6f) * 0.62f)); yield return 4; yield return Photo;
                // the pages, in order; the last one shows where the hidden things are
                if (pages.Count > 0) who.Position = pages[0].Position; foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x); var read = T.Assembly.GetType(ns + ".StudioRuins").GetMethod("Read"); int before = pm.listerThings.AllThings.Count;
                foreach (var t in pages) { var cp = ((ThingWithComps)t).AllComps.First(c => c.GetType().Name == "CompStudioPage"); read.Invoke(null, new object[] { cp, who }); var dlg = Find.WindowStack.Windows.OfType<Dialog_NodeTree>().LastOrDefault(); if (dlg != null) { if (go == 0) r.ground.Add(t.LabelCap + ": " + ((DiaNode)Fld(dlg, "curNode")).text.ToString().Replace("\n", " / ")); Find.WindowStack.TryRemove(dlg, false); } else r.errors.Add("a page does not open"); }
                foreach (var x in Find.LetterStack.LettersListForReading.ToList()) { r.self.Add("letter: " + x.Label + " - " + ((x as ChoiceLetter)?.Text.ToString() ?? "") + " (" + string.Join(", ", x.lookTargets.targets.Where(g => g.HasThing).Select(g => g.Thing.LabelCap)) + ")"); Find.LetterStack.RemoveLetter(x); }
                Current.Game.CurrentMap = home; map = home; Current.Game.DeinitAndRemoveMap(pm, false); if (!site.Destroyed) site.Destroy(); look(home.Center.ToVector3Shifted(), 12f); yield return 3;
            }
        }
        static IEnumerable<int> Sick(HediffDef d, Report r)
        {
            r.how = "sick"; var p = Person(At(14), false); for (int i = 0; i < 6; i++) Person(At(13 + i % 3, i < 3 ? 1 : -1), false); foreach (var c in cast) c.health.hediffSet.Clear(); var h = p.health.AddHediff(d); look(At(14).ToVector3Shifted(), 5f); yield return 2; yield return Photo;
            foreach (var st in d.stages) { h.Severity = Mathf.Clamp(st.minSeverity + 0.01f, 0.01f, 0.97f); r.log.Add(h.LabelCap + ": " + Caps(p) + (st.lifeThreatening ? "; dangerous" : "")); }
            var sp = (h as HediffWithComps)?.comps.FirstOrDefault(c => c.GetType().Name == "HediffComp_StudioSpread"); if (sp != null) { int n = 0; for (int i = 0; i < 40 && n < 6; i++) n += (int)sp.GetType().GetMethod("Breathe").Invoke(sp, new object[] { 10f }); r.ground.Add("caught by " + cast.Count(c => c != p && c.health.hediffSet.HasHediff(d)) + " of 6 nearby"); }
            // whole days of it: does it get better or worse without a doctor?
            float a = h.Severity = d.initialSeverity > 0.5f ? 1f : 0.2f; var hw = (HediffWithComps)h; float per = 0f; foreach (var c in hw.comps) { if (c is HediffComp_Immunizable im) per += im.SeverityChangePerDay(); else if (c is HediffComp_SeverityPerDay sd) per += sd.SeverityChangePerDay(); } r.ground.Add("changes " + per.ToString("0.###", CultureInfo.InvariantCulture) + " a day; dies at " + (d.lethalSeverity > 0 ? d.lethalSeverity.ToString("0.##", CultureInfo.InvariantCulture) : "never"));
            var cures = DefDatabase<ThingDef>.AllDefs.Where(t => t.ingestible?.outcomeDoers != null && t.ingestible.outcomeDoers.Any(o => o.GetType().Name == "IngestionOutcomeDoer_StudioCure" && ((List<HediffDef>)o.GetType().GetField("cures").GetValue(o)).Contains(d))).ToList();
            foreach (var t in cures) { h.Severity = 0.7f; var u = ThingMaker.MakeThing(t); GenSpawn.Spawn(u, p.Position, map); u.Ingested(p, 1f); r.ground.Add("cured by " + t.label + ": " + (p.health.hediffSet.HasHediff(d) ? "no" : "yes") + "; now " + (Hed(p) == "" ? "healthy" : Hed(p)) + "; can catch it again: " + (p.health.immunity.DiseaseContractChanceFactor(d) > 0f ? "yes" : "no")); }
            int left = 0; string what = ""; for (int i = 0; i < 20; i++) { var q = Person(At(20), false); q.health.hediffSet.Clear(); var x = q.health.AddHediff(d); x.Severity = 0.8f; q.health.RemoveHediff(x); if (q.health.hediffSet.hediffs.Count > 0) { left++; what = Hed(q); } q.Destroy(); } r.ground.Add("leaves something in " + left + " of 20" + (what != "" ? ": " + what : "")); yield return 5;
        }
        // ---- a story, played twice in a hurry: once saying yes to everything, once saying no (the last button) ----
        static object Fld(object o, string f) => o?.GetType().GetField(f, BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic)?.GetValue(o); static void Put(object o, string f, object v) => o.GetType().GetField(f).SetValue(o, v);
        static IEnumerable<int> Story(string name, Report r)
        {
            r.how = "story"; var T = AccessTools_TypeByEnd(".StoryDef"); var def = GenDefDatabase.GetDefSilentFail(T, name); var ns = T.Namespace; var runner = T.Assembly.GetType(ns + ".StoryRunner"); var optT = T.Assembly.GetType(ns + ".StoryOption"); Func<object, string, object> fill = (run, s) => run.GetType().GetMethod("Fill").Invoke(run, new object[] { s });
            // the stories that begin the day you meet somebody: not before, yes afterwards, and not while they attack
            if (Fld(def, "watch")?.ToString() == "FactionHere" && Fld(def, "watchFaction") is FactionDef mf && Fld(def, "start")?.ToString() == "Watch")
            {
                var comp = runner.GetProperty("Comp").GetValue(null); var metList = (List<FactionDef>)Fld(comp, "met"); Action meet = () => comp.GetType().GetMethod("Meet", BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic).Invoke(comp, null); Func<string> ask = () => (bool)runner.GetMethod("Watching").Invoke(null, new object[] { def, map }) ? "yes" : "no";
                foreach (var p in map.mapPawns.AllPawnsSpawned.Where(q => q.Faction?.def == mf).ToList()) p.Destroy(); foreach (var c in map.listerThings.ThingsInGroup(ThingRequestGroup.Corpse).ToList()) if ((c as Corpse)?.InnerPawn?.Faction?.def == mf) c.Destroy(); metList.Clear(); meet(); string a = ask();
                var f = Find.FactionManager.FirstFactionOfDef(mf); if (f == null) { f = FactionGenerator.NewGeneratedFaction(new FactionGeneratorParms(mf)); Find.FactionManager.Add(f); } var kd = mf.pawnGroupMakers.SelectMany(g => g.options).Select(o => o.kind).First(k => k.RaceProps.Humanlike); var v = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kd, f, forceGenerateNewPawn: true)); GenSpawn.Spawn(v, At(20), map); yield return 1; meet(); string b = ask(); bool foe = v.HostileTo(Faction.OfPlayer); v.Destroy(); yield return 1;
                r.self.Add("it begins: before meeting them " + a + ", with one of them here " + b + (foe ? " (an enemy)" : "") + ", afterwards " + ask());
            }
            for (int road = 0; road < 2; road++)
            {
                var L = road == 0 ? r.log : r.ground; (Fld(runner.GetProperty("Comp").GetValue(null), "ended") as System.Collections.IList)?.Remove(def); foreach (var x in Find.LetterStack.LettersListForReading.ToList()) Find.LetterStack.RemoveLetter(x);
                var run = runner.GetMethod("Start").Invoke(null, new object[] { def, map, null }); if (run == null) { L.Add("it did not start"); continue; } int steps = 0;
                Action read = () => { foreach (var x in Find.LetterStack.LettersListForReading.ToList()) { L.Add("letter: " + x.Label + " - " + ((x as ChoiceLetter)?.Text.ToString() ?? "")); Find.LetterStack.RemoveLetter(x); } }; read();
                while (!(bool)Fld(run, "done") && steps++ < 60)
                {
                    // the first road also opens the places of the story, as if a caravan had arrived
                    if (road == 0) foreach (var pl in ((System.Collections.IDictionary)Fld(run, "places")).Values.Cast<object>().OfType<RimWorld.Planet.Site>().Where(x => !x.HasMap && !x.Destroyed).ToList())
                    {
                        Map pm = null; try { pm = GetOrGenerateMapUtility.GetOrGenerateMap(pl.Tile, null); } catch (Exception e) { r.errors.Add("place: " + e.Message); } if (pm == null) continue;
                        runner.GetMethod("Step").Invoke(null, new[] { run }); var roles = (System.Collections.IDictionary)Fld(run, "roles"); L.Add("place: " + pl.Label + ", " + pm.Size.x + "x" + pm.Size.z + ", enemies " + pm.mapPawns.AllPawnsSpawned.Count(q => q.HostileTo(Faction.OfPlayer)) + ", monsters of the story " + roles.Keys.Cast<string>().Count(k => k.StartsWith("monster")) + ", things of the mod " + pm.listerThings.AllThings.Count(q => q.def.modContentPack != null && q.def.modContentPack == ((Def)def).modContentPack)); yield return 2;
                        foreach (var k in roles.Keys.Cast<string>().Where(k => k.StartsWith("monster")).ToList()) (roles[k] as Pawn)?.Kill(null); Current.Game.CurrentMap = map; Current.Game.DeinitAndRemoveMap(pm, false); look(map.Center.ToVector3Shifted(), 12f); yield return 2;
                    }
                    foreach (var cur in ((System.Collections.IEnumerable)Fld(run, "cursors")).Cast<object>().ToList())
                    {
                        var node = T.GetMethod("Node").Invoke(def, new[] { Fld(cur, "node") }); if (node == null) continue; var cls = node.GetType().Name; var opts = Fld(node, "options") as System.Collections.IList;
                        if (cls == "Node_Talk" || cls == "Node_Choice")
                        {
                            foreach (var w in Find.WindowStack.Windows.OfType<Dialog_NodeTree>().ToList()) w.Close(false);
                            var real = opts.Cast<object>().Where(o => !(bool)Fld(o, "later")).ToList(); var pick = road == 0 ? real[0] : real[real.Count - 1]; var item = Fld(pick, "item") as ThingDef; int cnt = (int)Fld(pick, "itemCount");
                            L.Add("asks: " + fill(run, (string)Fld(node, "text")) + " [" + string.Join(" / ", opts.Cast<object>().Select(o => (string)fill(run, (string)Fld(o, "text")) + (Fld(o, "item") is ThingDef i ? " (" + i.label + " x" + Fld(o, "itemCount") + ")" : ""))) + "] > " + fill(run, (string)Fld(pick, "text")));
                            if (item != null) { int left = cnt; while (left > 0) { var t = ThingMaker.MakeThing(item, item.MadeFromStuff ? GenStuff.DefaultStuffFor(item) : null); t.stackCount = Mathf.Min(left, item.stackLimit); left -= t.stackCount; GenPlace.TryPlaceThing(t, At(15), map, ThingPlaceMode.Near); } int had = (int)optT.GetMethod("Has").Invoke(null, new object[] { map, item }); optT.GetMethod("Pay").Invoke(null, new object[] { map, item, cnt }); L.Add("paid " + (had - (int)optT.GetMethod("Has").Invoke(null, new object[] { map, item })) + " " + item.label); }
                            Put(cur, "phase", 1); Put(cur, "choice", opts.IndexOf(pick));
                        }
                        else if (cls == "Node_Wait") { L.Add("time passes"); Put(cur, "until", 1); }
                        else if (cls == "Node_Check" && (bool)Fld(node, "wait"))
                        {
                            var ck = Fld(node, "check").ToString(); if (ck == "RoleDead" && (float)Fld(node, "timeoutHours") <= 0f) continue; var next = (List<string>)Fld(node, "next");
                            L.Add("waits for " + ck + (road == 0 ? ": yes" : ": no")); Put(cur, "node", next.Count > road ? next[road] : ""); Put(cur, "entered", Find.TickManager.TicksGame); Put(cur, "phase", 0); Put(cur, "choice", -1); Put(cur, "until", 0);
                        }
                    }
                    runner.GetMethod("Step").Invoke(null, new[] { run }); read(); if (steps == 1 && road == 0) { look(map.Center.ToVector3Shifted(), 12f); yield return Photo; } else yield return 1;
                }
                var who = (System.Collections.IDictionary)Fld(run, "roles"); foreach (var rk in who.Keys.Cast<string>().ToList()) { var p = who[rk] as Pawn; if (p != null) r.self.Add((road == 0 ? "yes" : "no") + " road, " + rk + ": " + p.LabelShortCap + ", " + p.kindDef.label + ", " + (p.Dead ? "dead" : p.Faction == Faction.OfPlayer ? "of the colony" : p.HostileTo(Faction.OfPlayer) ? "enemy" : Verse.AI.Group.LordUtility.GetLord(p)?.LordJob?.GetType().Name == "LordJob_ExitMapBest" ? "leaving" : "guest")); }
                L.Add((bool)Fld(run, "done") ? "the end (" + steps + " steps)" : "it never ends"); if (!(bool)Fld(run, "done")) runner.GetMethod("Finish").Invoke(null, new[] { run });
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) if (!cast.Contains(p)) p.Destroy(); foreach (var w in Find.WorldObjects.Sites.ToList()) w.Destroy(); foreach (var g in map.gameConditionManager.ActiveConditions.ToList()) g.End(); yield return 2;
            }
        }
        static Type AccessTools_TypeByEnd(string end) => GenDefDatabase.AllDefTypesWithDatabases().First(t => t.FullName.EndsWith(end));
        /// <summary>A set of clothes: on five bodies and three sides, what wearing all of it gives, and that it goes when a piece comes off.</summary>
        static IEnumerable<int> Dressed(string name, Report r)
        {
            r.how = "set"; var t = GenTypes.AllTypes.First(z => z.Name == "StudioSetDef" && typeof(Def).IsAssignableFrom(z) && GenDefDatabase.GetAllDefsInDatabaseForDef(z).Any(q => q.defName == name)); var set = GenDefDatabase.GetAllDefsInDatabaseForDef(t).First(q => q.defName == name);
            var pieces = (List<ThingDef>)t.GetField("pieces").GetValue(set); var bonus = (HediffDef)t.GetField("bonus").GetValue(set); var stats = new[] { StatDefOf.MoveSpeed, StatDefOf.ArmorRating_Sharp, StatDefOf.ComfyTemperatureMin, StatDefOf.ComfyTemperatureMax, StatDefOf.MentalBreakThreshold };
            var bodies = new[] { BodyTypeDefOf.Male, BodyTypeDefOf.Female, BodyTypeDefOf.Thin, BodyTypeDefOf.Fat, BodyTypeDefOf.Hulk, BodyTypeDefOf.Male, BodyTypeDefOf.Male }; string Said(Pawn p) => string.Join(", ", stats.Select(s => s.label + " " + p.GetStatValue(s).ToString("0.##", CultureInfo.InvariantCulture)));
            for (int i = 0; i < bodies.Length; i++)
            {
                var p = Person(At(11 + i * 2), false); p.story.bodyType = bodies[i]; p.apparel.DestroyAll(); if (i == 0) r.self.Add("bare: " + Said(p)); int step = 0;
                foreach (var d in pieces) { p.apparel.Wear((Apparel)ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null), false); step++; if (i == 0) r.log.Add(step + " of " + pieces.Count + ": " + (p.health.hediffSet.HasHediff(bonus) ? "bonus " + p.health.hediffSet.GetFirstHediffOfDef(bonus).Severity.ToString("0.##", CultureInfo.InvariantCulture) : "nothing")); }
                p.Drawer.renderer.SetAllGraphicsDirty(); p.Rotation = i == 5 ? Rot4.East : i == 6 ? Rot4.North : Rot4.South; Still(p); if (i > 0) continue;
                r.self.Add("dressed: " + Said(p)); r.self.Add("worn: " + p.apparel.WornApparelCount + " of " + pieces.Count); if (p.abilities.AllAbilitiesForReading.Count > 0) r.self.Add("can: " + string.Join(", ", p.abilities.AllAbilitiesForReading.Select(a => a.def.label)));
                var off = p.apparel.WornApparel.First(a => a.def == pieces[0]); p.apparel.Remove(off); r.log.Add("one off: " + (p.health.hediffSet.HasHediff(bonus) ? "bonus " + p.health.hediffSet.GetFirstHediffOfDef(bonus).Severity.ToString("0.##", CultureInfo.InvariantCulture) : "nothing")); p.apparel.Wear(off, false); r.log.Add("on again: " + (p.health.hediffSet.HasHediff(bonus) ? "bonus" : "nothing"));
                r.ground.Add(off.DescriptionFlavor.Length > 0 ? off.DescriptionDetailed : "");
            }
            look(At(17).ToVector3Shifted(), 7f); yield return 2; for (int i = 0; i < cast.Count; i++) cast[i].Rotation = i == 5 ? Rot4.East : i == 6 ? Rot4.North : Rot4.South; yield return Photo;
        }
        /// <summary>One animal: how it looks from every side and as a baby, what it gives, a fight with a person, what it leaves.</summary>
        // a turret shoots, somebody drives a vehicle (and shoots from it), a machine does its work
        /// <summary>A moving picture (Films.cs): which of its pictures the game really draws, moment by moment, and when it stands still.</summary>
        static IEnumerable<int> FilmTrial(ThingDef d, Report r)
        {
            r.how = "film"; var log = Now(); object props = d.comps.First(c => c.GetType().Name == "CompProperties_StudioFilm"); int n = (int)props.GetType().GetField("frames").GetValue(props), tk = (int)props.GetType().GetField("ticks").GetValue(props); r.log.Add("pictures = " + n + ", each " + tk + " ticks");
            ThingComp Comp(Thing t) => ((ThingWithComps)t).AllComps.First(c => c.GetType().Name == "CompStudioFilm");
            // the picture that is on the screen: by the name of its texture
            string Pic(Thing t) { if (t is Pawn z) z.Drawer.renderer.EnsureGraphicsInitialized(); var g = t is Pawn p ? p.Drawer.renderer.renderTree.BodyGraphic : t.Graphic; var tex = (t is Pawn q ? g.MatAt(q.Rotation, q) : g.MatSingleFor(t))?.mainTexture; if (d.graphicData != null && !(t is Pawn)) for (int k = 2; k <= n; k++) if (tex != null && ContentFinder<Texture2D>.GetAllInFolder(d.graphicData.texPath + "_f" + k).Contains(tex)) return k.ToString(); string s = tex?.name ?? "NONE"; if (s.Length > 1 && s[0] == 'f' && char.IsDigit(s[1])) return new string(s.Skip(1).TakeWhile(char.IsDigit).ToArray()); return s.EndsWith("BadTex") ? "BAD" : "1"; }
            var seen = new List<string>(); IEnumerable<int> Watch(Thing t, string what, int ticks) { seen.Clear(); for (int i = 0; i < ticks; i += 2) { var p = Pic(t); if (seen.Count == 0 || seen[seen.Count - 1] != p) seen.Add(p); yield return 2; } r.log.Add(what + " = " + string.Join(" ", seen.Take(24))); }
            void Play(Thing t, int how, float hours) { var m = Comp(t).GetType().GetMethod("Play"); m.Invoke(Comp(t), new[] { Enum.ToObject(m.GetParameters()[0].ParameterType, how), hours }); }
            Thing one; Pawn who = null;
            if (d.race != null) { var a = Animal(d, At(14), Gender.Female, true); a.Rotation = Rot4.East; one = a; }
            else { Thing Put(int x) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); if (d.CanHaveFaction) t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, At(x), map); if (t.TryGetComp<CompPowerTrader>() is CompPowerTrader p) p.PowerOn = true; if (t.TryGetComp<CompRefuelable>() is CompRefuelable f) f.Refuel(f.Props.fuelCapacity); return t; } one = Put(14); for (int i = 0; i < 2; i++) Put(10 + 8 * i); r.log.Add("drawn each time = " + (d.drawerType == DrawerType.RealtimeOnly ? "yes" : "NO")); }
            look(At(14).ToVector3Shifted(), 5f); yield return 40; foreach (var x in Watch(one, "seen", 240)) yield return x; yield return Photo; yield return Mathf.Max(3, tk * 2); yield return Photo;
            if (one.TryGetComp<CompPowerTrader>() is CompPowerTrader pw) { pw.PowerOn = false; yield return tk * n * 2 + 40; pw.PowerOn = false; foreach (var x in Watch(one, "without power", 60)) yield return x; pw.PowerOn = true; yield return 40; }
            if (d.IsWeapon) { one.DeSpawn(); who = Person(At(14, 2), false); who.equipment.DestroyAllEquipment(); who.equipment.AddEquipment((ThingWithComps)one); who.drafter.Drafted = true; yield return 40; foreach (var x in Watch(one, "in the hands", 120)) yield return x; who.mindState.lastEngageTargetTick = Find.TickManager.TicksGame; foreach (var x in Watch(one, "fighting", 120)) yield return x; var foe = Person(At(24, 2), true); yield return 60; yield return Photo; }
            if (one is Pawn beast) { beast.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Goto, At(26)), JobCondition.InterruptForced); yield return 40; foreach (var x in Watch(one, "walking", 120)) yield return x; }
            Play(one, 3, 1f); yield return tk * n * 2 + 40; foreach (var x in Watch(one, "a rule: still", 60)) yield return x; Play(one, 2, 1f); yield return 35; foreach (var x in Watch(one, "a rule: moving", tk * n * 2)) yield return x;
            Play(one, 3, 1f); yield return tk * n * 2 + 40; Play(one, 1, 0f); foreach (var x in Watch(one, "a rule: once", tk * n * 2)) yield return x;
            if (one is Pawn dying) { dying.Kill(null); yield return 40; var c = dying.Corpse; if (c != null && c.Spawned) { c.DynamicDrawPhase(DrawPhase.EnsureInitialized); yield return 2; } r.log.Add("dead = " + Pic(dying)); }
            After(r, log, null);
        }
        /// <summary>Something whose colour changes (Colours.cs): the colour the game draws in each moment, and a picture of them side by side.</summary>
        static IEnumerable<int> Colour(string name, Report r)
        {
            r.how = "colour"; var inv = CultureInfo.InvariantCulture; Def d = (Def)DefDatabase<HediffDef>.GetNamedSilentFail(name) ?? (Def)DefDatabase<GeneDef>.GetNamedSilentFail(name) ?? (Def)DefDatabase<TraitDef>.GetNamedSilentFail(name) ?? DefDatabase<ThingDef>.GetNamed(name);
            // more than one mod may have the part: the one of the mod this belongs to
            object own = (d.modExtensions?.FirstOrDefault(z => z.GetType().Name == "ModExtension_StudioColours")) ?? (object)(d as ThingDef)?.comps?.FirstOrDefault(c => c.GetType().Name == "CompProperties_StudioColour"); var cls = own.GetType().Assembly.GetTypes().First(z => z.Name == "StudioColours");
            string Pawned(Pawn p) => (string)cls.GetMethod("Seen").Invoke(null, new object[] { p }); void Angry(Pawn p) { p.mindState.lastEngageTargetTick = Find.TickManager.TicksGame; }
            string Is(Color c) => Mathf.RoundToInt(c.r * 255f) + "," + Mathf.RoundToInt(c.g * 255f) + "," + Mathf.RoundToInt(c.b * 255f); void Look(Thing t) => cls.GetMethod("Look").Invoke(null, new object[] { t }); void Say(string k, Thing t) { Look(t); r.log.Add(k + " = " + Is(Drawn(t))); }
            Color Drawn(Thing t) => t is Plant ? t.Graphic.color : t.Graphic?.MatSingleFor(t)?.color ?? t.DrawColor;   // the colour of what is really drawn, not the one the thing says
            var log = Now();
            if (d is HediffDef h)
            {
                float top = h.maxSeverity < 999f ? h.maxSeverity : 1f; for (int i = 0; i < 5; i++) { var p = Person(At(6 + i * 3), false); if (i > 0) { var x = p.health.AddHediff(h); x.Severity = top * i / 4f; } p.Rotation = i == 3 ? Rot4.East : Rot4.South; r.log.Add("severity " + (top * i / 4f).ToString("0.##", inv) + " = " + Pawned(p)); }
                var a = Animal(DefDatabase<ThingDef>.GetNamed("Muffalo"), At(23), Gender.Female, true); a.health.AddHediff(h).Severity = top; a.Rotation = Rot4.East; r.log.Add("animal = " + Pawned(a)); look(At(15).ToVector3Shifted(), 7f); yield return 30; yield return Photo;
                var last = cast[4]; last.health.RemoveHediff(last.health.hediffSet.GetFirstHediffOfDef(h)); yield return 5; r.log.Add("cured = " + Pawned(last));
            }
            else if (!(d is ThingDef t0) || t0.race != null)
            {
                Pawn Make(int at) { if (d is ThingDef race && !race.race.Humanlike) return Animal(race, At(at), Gender.Female, true); var p = d is GeneDef g ? Person(At(at), false) : Person(At(at), false); if (d is GeneDef g2) p.genes.AddGene(g2, true); if (d is TraitDef td) p.story.traits.GainTrait(new Trait(td, td.degreeDatas[0].degree)); return p; }
                var l = new[] { Make(8), Make(13), Make(18) }; foreach (var p in l) p.Rotation = Rot4.East; l[2].TakeDamage(new DamageInfo(DamageDefOf.Cut, 5f)); for (int i = 0; i < 30 && l[2].health.summaryHealth.SummaryHealthPercent > 0.48f && !l[2].Dead; i++) l[2].TakeDamage(new DamageInfo(DamageDefOf.Scratch, Mathf.Max(2f, 3f * l[2].HealthScale)));
                l[2].mindState.lastHarmTick = -99999; l[2].mindState.lastEngageTargetTick = -99999; Angry(l[1]); r.log.Add("quiet = " + Pawned(l[0])); r.log.Add("fighting = " + Pawned(l[1])); r.log.Add("badly hurt = " + Pawned(l[2])); look(At(13).ToVector3Shifted(), 6f); yield return 10; Angry(l[1]); yield return Photo;
            }
            else
            {
                int n = 0; var made = new List<Thing>(); Thing New() { var t = ThingMaker.MakeThing(t0, t0.MadeFromStuff ? GenStuff.DefaultStuffFor(t0) : null); if (t0.CanHaveFaction) t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, At(5 + 4 * n++), map); made.Add(t); if (t.TryGetComp<CompPowerTrader>() is CompPowerTrader p) p.PowerOn = true; return t; }
                Say("new", New()); if (t0.useHitPoints) { var t = New(); t.HitPoints = Mathf.Max(1, t.MaxHitPoints / 10); Say("damaged", t); }
                if (made[0].TryGetComp<CompPowerTrader>() != null) { var t = New(); t.TryGetComp<CompPowerTrader>().PowerOn = false; Say("without power", t); }
                if (made[0].TryGetComp<CompRottable>() is CompRottable) { var t = New(); var q = t.TryGetComp<CompRottable>(); q.RotProgress = q.PropsRot.TicksToRotStart * 0.9f; Say("rotten", t); }
                if (made[0] is Plant) { ((Plant)made[0]).Growth = 0.4f; var t = (Plant)New(); t.Growth = 1f; Say("grown", t); }
                Pawn who = null; if (t0.IsWeapon) { var t = (ThingWithComps)New(); t.DeSpawn(); who = Person(At(4 + 4 * n), false); who.equipment.DestroyAllEquipment(); who.equipment.AddEquipment(t); Angry(who); Say("held in combat", t); }
                if (t0.IsApparel) { var t = (Apparel)New(); t.DeSpawn(); who = Person(At(4 + 4 * n), false); who.apparel.DestroyAll(); who.apparel.Wear(t, false); Angry(who); Say("worn in combat", t); }
                New(); if (made.Last() is Plant ruled) ruled.Growth = 1f; cls.GetMethod("Give").Invoke(null, new object[] { made.Last(), new Color(1f, 0f, 1f), 1f, Enum.ToObject(cls.GetMethod("Give").GetParameters()[3].ParameterType, 0), 0.02f }); r.log.Add("a rule = " + Is(Drawn(made.Last()))); look(At(3 + 2 * n).ToVector3Shifted(), Mathf.Clamp(2f + n * 1.6f, 5f, 11f)); yield return 5; if (who != null) Angry(who); yield return Photo; yield return 150; Say("after", made.Last());
            }
            After(r, log, null);
        }
        /// <summary>A living nest (Nests.cs): its whole life in a hurry. Its creatures, what it gives, its care, more nests, its bigger sizes, its end, and where nature puts it.</summary>
        static IEnumerable<int> Nest(ThingDef d, Report r)
        {
            r.how = "nest"; var inv = CultureInfo.InvariantCulture; const System.Reflection.BindingFlags Any = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance;
            object props = d.comps.First(c => c.GetType().Name == "CompProperties_StudioNest"); var st = props.GetType().Assembly.GetTypes().First(z => z.Name == "StudioNests"); object F(object o, string n) => o.GetType().GetField(n, Any).GetValue(o);
            ThingComp Comp(Thing t) => ((ThingWithComps)t).AllComps.First(c => c.GetType().Name == "CompStudioNest"); object Do(object o, string n, params object[] a) { var m = o.GetType().GetMethod(n, Any); return m.Invoke(o, a.Concat(m.GetParameters().Skip(a.Length).Select(q => q.HasDefaultValue ? q.DefaultValue : null)).ToArray()); } List<Pawn> Of(Thing t) => (List<Pawn>)F(Comp(t), "pawns");
            string Who(IEnumerable<Pawn> l) => string.Join(", ", l.Where(p => p != null && !p.Dead).GroupBy(p => p.kindDef.label).Select(g => g.Count() + " " + g.Key)); int Near() => map.mapPawns.AllPawnsSpawned.Count(p => rect.ExpandedBy(6).Contains(p.Position));
            r.log.Add("on this new map = " + map.listerThings.ThingsOfDef(d).Count); var faction = (Faction)st.GetMethod("FactionOf").Invoke(null, new[] { F(props, "owner") }); r.self.Add("belongs to " + (faction?.Name ?? "nobody"));
            // the ground it likes
            object place = F(props, "place"); var g0 = (System.Collections.IList)F(place, "ground"); var tl = (List<TerrainDef>)F(place, "terrains"); string gn = g0 != null && g0.Count > 0 ? g0[0].ToString() : "Soil", roof = F(place, "roof").ToString();
            var ter = tl != null && tl.Count > 0 ? tl[0] : DefDatabase<TerrainDef>.GetNamed(gn == "ShallowWater" ? "WaterShallow" : gn == "DeepWater" ? "WaterDeep" : gn == "Mud" ? "Mud" : gn == "Rock" ? "Granite_Rough" : gn == "Sand" ? "Sand" : gn == "Gravel" ? "Gravel" : gn == "RichSoil" ? "SoilRich" : gn == "Ice" ? "Ice" : gn == "Floor" ? "Concrete" : "Soil");
            foreach (var c in rect) { map.terrainGrid.SetTerrain(c, ter); if (roof == "Cave") map.roofGrid.SetRoof(c, RoofDefOf.RoofRockThin); }
            if (roof == "ByRock") for (int x = 2; x < 46; x += 4) foreach (int z in new[] { -4, 4 }) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDef.Named("Granite")), At(x, z), map);
            Thing Put(ThingDef what, IntVec3 at) { var t = (Thing)st.GetMethod("Put").Invoke(null, new object[] { what, at, map, faction }); F(Comp(t), "awake"); Comp(t).GetType().GetField("awake").SetValue(Comp(t), true); return t; }
            var log = Now(); var nest = Put(d, At(14)); look(At(16).ToVector3Shifted(), 8f); Do(Comp(nest), "Step"); yield return 60; r.log.Add("creatures at first = " + (Of(nest).Count == 0 ? "none" : Who(Of(nest))));
            for (int i = 0; i < 2; i++) if (((System.Collections.IList)F(props, "creatures")).Count > 0) Do(Comp(nest), "Make"); r.log.Add("and later = " + (Of(nest).Count == 0 ? "none" : Who(Of(nest))));
            foreach (var g in (System.Collections.IEnumerable)F(props, "gives")) if (F(g, "thing") is ThingDef thing) r.log.Add("gives = " + Do(Comp(nest), "Give", g) + " " + thing.label);
            for (int i = 0; i < 8; i++) Do(Comp(nest), "Creep", map); int ground = rect.Cells.Count(c => c.GetTerrain(map) != ter), dirt = rect.Cells.SelectMany(c => c.GetThingList(map)).Count(t => t is Filth); if (ground > 0 || dirt > 0) r.log.Add("ground = " + ground + " cells changed, " + dirt + " dirty");
            // care: it needs it, and one of its own comes
            var care = nest.TryGetComp<CompMaintainable>(); if (care != null)
            {
                care.ticksSinceMaintain = care.Props.ticksHealthy + 10; int n = 0; string by = null; while (n < 60 && care.CurStage != MaintainableStage.Healthy) { Do(Comp(nest), "LookAfter", map); by = Of(nest).FirstOrDefault(p => p.CurJobDef == JobDefOf.Maintain)?.LabelShort ?? by; yield return 60; n++; }
                r.log.Add("looked after = " + (care.CurStage == MaintainableStage.Healthy ? "by " + (by ?? "nobody") + ", in " + n + " s" : "no")); nest.HitPoints = nest.MaxHitPoints; care.ticksSinceMaintain = care.Props.ticksHealthy + care.Props.ticksNeedsMaintenance + 10; int hp = nest.HitPoints; care.CompTickRare(); r.log.Add("not looked after = loses " + (hp - nest.HitPoints) + " health"); care.Maintained();
            }
            // the bond: its creatures have it, and somebody else who gets it is one of them
            if (F(props, "bond") is HediffDef bond)
            {
                r.log.Add("bond = " + Of(nest).Count(p => p.health.hediffSet.HasHediff(bond)) + " of " + Of(nest).Count + " have it"); var who = Person(At(20), false); who.drafter.Drafted = false; who.health.AddHediff(bond); yield return 260; bool mine = Of(nest).Contains(who); string said = "no";
                if (mine && care != null) { foreach (var p in Of(nest).Where(p => p != who && p.Spawned)) p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait, 9000), JobCondition.InterruptForced); care.ticksSinceMaintain = care.Props.ticksHealthy + 10; who.Position = nest.Position + IntVec3.East; for (int i = 0; i < 30 && care.CurStage != MaintainableStage.Healthy; i++) { Do(Comp(nest), "LookAfter", map); yield return 60; } said = care.CurStage == MaintainableStage.Healthy ? "yes, and looks after it" : "yes, but does not look after it"; care.Maintained(); } else if (mine) said = "yes";
                r.log.Add("a person with the bond is one of them = " + said); who.health.RemoveHediff(who.health.hediffSet.GetFirstHediffOfDef(bond)); Do(Comp(nest), "Step"); r.log.Add("and without it = " + (Of(nest).Contains(who) ? "still theirs" : "free")); if (!who.Destroyed) who.Destroy(); cast.Remove(who);
            }
            // the steps that wait for conditions: its time comes, does it do it?
            foreach (var w in new[] { "creatureWhen", "spreadWhen", "growWhen" }) if (F(props, w) is System.Collections.IList wl && wl.Count > 0) r.log.Add((w == "creatureWhen" ? "conditions to make creatures" : w == "spreadWhen" ? "conditions to spread" : "conditions to grow") + " = " + ((bool)Do(Comp(nest), "All", wl) ? "true now" : "not now"));
            // more nests
            if (((FloatRange)F(props, "spreadDays")).max > 0f) { int n = 0; var at = new List<string>(); for (int i = 0; i < 3; i++) if (Do(Comp(nest), "Spread") is Thing t) { n++; at.Add(t.Position.DistanceTo(nest.Position).ToString("0", inv)); } r.log.Add("new nests = " + n + (n > 0 ? ", at " + string.Join(", ", at) + " cells" : "")); }
            // its bigger sizes, one after another, with the same creatures
            var sizes = new List<ThingDef> { d }; var now = nest; int guard = 0; while (F(Comp(now).props, "growsInto") is ThingDef big && guard++ < 6) { var had = Of(now).Where(p => !p.Dead).ToList(); now.HitPoints = now.MaxHitPoints / 2; bool ok = (bool)Do(Comp(now), "Grow"); var then = GenRadial.RadialDistinctThingsAround(now.PositionHeld.IsValid ? now.PositionHeld : At(14), map, 4f, true).FirstOrDefault(t => t.def == big); if (!ok || then == null) { r.log.Add("grows = no room"); break; } r.log.Add("grows = " + big.label + " (" + big.size.x + " x " + big.size.z + ", health " + then.HitPoints + " of " + then.MaxHitPoints + "), keeps " + Of(then).Count(p => had.Contains(p)) + " of its " + had.Count + " creatures"); sizes.Add(big); now = then; }
            // the family together for the picture
            float X = 22f; var show = new List<Thing>(); if (sizes.Count > 1) { foreach (var s in sizes) { var at = At(Mathf.RoundToInt(X), 0); foreach (var c in GenAdj.OccupiedRect(at, Rot4.North, s.size).ExpandedBy(1)) foreach (var t in c.GetThingList(map).ToList()) if (t.def.destroyable) t.Destroy(); show.Add(Put(s, at)); X += 3f + s.size.x; } }
            look(At(sizes.Count > 1 ? 21 : 15).ToVector3Shifted(), sizes.Count > 1 ? 8.5f : 7f); if (roof == "Cave") foreach (var c in rect) map.roofGrid.SetRoof(c, null); yield return 5; yield return Photo; foreach (var t in show) if (!t.Destroyed) t.Destroy();
            // its last creature dies (rules may do something then: explode...)
            foreach (var p in Of(now).Where(p => !p.Dead).ToList()) p.Kill(null); if (now.Spawned) Do(Comp(now), "Step"); yield return 60; r.log.Add("when all of them die = " + (now.Destroyed ? "the nest is gone too" : "the nest stays" + (now.HitPoints < now.MaxHitPoints ? ", hurt" : "")));
            // hurt, and destroyed
            int alive = Near(); if (!now.Destroyed) now.TakeDamage(new DamageInfo(DamageDefOf.Bomb, 99999f)); yield return 5; r.log.Add("destroyed = " + (now.Destroyed ? "" : "not ") + "broken, " + Math.Max(0, Near() - alive) + " come out"); After(r, log, null); r.ground.Clear(); r.foes.Clear();
            // nature
            var args = new object[] { d, map, IntVec3.Invalid }; bool found = (bool)st.GetMethod("Find1").Invoke(null, args); var spot = (IntVec3)args[2]; r.log.Add("a place in nature = " + (found ? spot.GetTerrain(map).label + (spot.Roofed(map) ? ", " + spot.GetRoof(map).label : ", in the open") : "none on this map"));
            if (!found && roof == "Cave") { foreach (var c in rect) map.roofGrid.SetRoof(c, RoofDefOf.RoofRockThick); args[2] = IntVec3.Invalid; bool cave = (bool)st.GetMethod("Find1").Invoke(null, args); var q = (IntVec3)args[2]; r.log.Add("with a cave on the map = " + (cave ? q.GetTerrain(map).label + ", " + q.GetRoof(map).label + (rect.Contains(q) ? ", in it" : "") : "no place")); foreach (var c in rect) map.roofGrid.SetRoof(c, null); }
            if ((float)F(props, "laterDays") > 0f) { var t = (Thing)st.GetMethod("Appear").Invoke(null, new object[] { d, map }); r.log.Add("appears later = " + (t != null ? "yes, with a letter" : "no place")); if (t != null) { var l = Find.LetterStack.LettersListForReading.LastOrDefault(); if (l != null) { r.note = l.Label; Find.LetterStack.RemoveLetter(l); } t.Destroy(); } }
        }
        /// <summary>Rules (when... do...) of a hediff or a thing: each one is given what starts it. Did it run?</summary>
        static IEnumerable<int> Rules(string name, Report r)
        {
            r.how = "rules"; const System.Reflection.BindingFlags Any = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance; var log = Now(); look(At(14).ToVector3Shifted(), 6f);
            object F(object o, string n) => o.GetType().GetField(n, Any).GetValue(o); var hd = DefDatabase<HediffDef>.GetNamedSilentFail(name); var trd = hd == null ? DefDatabase<TraitDef>.GetNamedSilentFail(name) : null; var td = hd == null && trd == null ? DefDatabase<ThingDef>.GetNamed(name) : null;
            object propsOf = trd != null ? (object)trd.modExtensions.First(e => e.GetType().Name == "ModExtension_Events") : hd != null ? (object)hd.comps.First(c => c.GetType().Name == "HediffCompProperties_Events") : td.comps.First(c => c.GetType().Name == "CompProperties_Events"); int count = ((System.Collections.IList)F(propsOf, "rules")).Count, turned = 0;
            for (int i = 0; i < count; i++)
            {
                var rule = ((System.Collections.IList)F(propsOf, "rules"))[i]; string on = F(rule, "on").ToString(); float v = (float)F(rule, "value"); var con = F(rule, "condition") as GameConditionDef; var hr = F(rule, "hediff") as HediffDef; var inc = F(rule, "incident") as IncidentDef;
                Pawn who = null; Thing thing = null; object host = null;
                if (td == null || td.IsApparel || td.IsWeapon) { who = Person(At(14), false); who.drafter.Drafted = false; }
                if (trd != null) who.story.traits.GainTrait(new Trait(trd, trd.degreeDatas[0].degree, true));
                else if (hd != null) { var h = (HediffWithComps)who.health.AddHediff(hd); host = h.comps.First(c => c.GetType().Name == "HediffComp_Events"); }
                else { thing = ThingMaker.MakeThing(td, td.MadeFromStuff ? GenStuff.DefaultStuffFor(td) : null); if (td.IsApparel) { who.apparel.DestroyAll(); who.apparel.Wear((Apparel)thing, false); } else if (td.IsWeapon) { who.equipment.DestroyAllEquipment(); who.equipment.AddEquipment((ThingWithComps)thing); } else GenSpawn.Spawn(thing, At(14), map); host = ((ThingWithComps)thing).AllComps.First(c => c.GetType().Name == "CompEvents"); }
                yield return 320; if (trd != null) { var gc = Current.Game.components.First(c => c.GetType().Name == "GameComponent_Events" && c.GetType().Assembly == propsOf.GetType().Assembly); host = ((System.Collections.IDictionary)F(gc, "states"))[who.ThingID + "|" + trd.defName]; } var times = (List<int>)F(trd != null ? host : F(host, "st"), "times"); int Ran() => i < times.Count ? times[i] : 0; int before = Ran(); var mc = map.gameConditionManager; bool ofHolder = (bool)F(rule, "ofHolder"); Thing hurt = thing != null && !ofHolder && on != "HolderHit" ? thing : who; string note = "";
                float Hp() => hurt is Pawn p ? p.health.summaryHealth.SummaryHealthPercent : hurt.HitPoints / (float)hurt.MaxHitPoints;
                switch (on)
                {
                    case "HealthFalls": case "HealthRises": for (int k = 0; k < 80 && Hp() > v - 0.02f && !hurt.Destroyed && !(hurt is Pawn q && q.Dead); k++) hurt.TakeDamage(new DamageInfo(hurt is Pawn ? DamageDefOf.Cut : DamageDefOf.Bomb, hurt is Pawn ? 4f : Mathf.Max(1f, hurt.MaxHitPoints * 0.05f))); yield return 320; note = " at " + (hurt.Destroyed ? 0f : Hp()).ToStringPercent(); if (on == "HealthRises") { if (Ran() > before) note += " (too early)"; if (hurt is Pawn z) foreach (var w in z.health.hediffSet.hediffs.Where(x => x is Hediff_Injury || x is Hediff_MissingPart || x.def == HediffDefOf.BloodLoss).ToList()) z.health.RemoveHediff(w); else hurt.HitPoints = hurt.MaxHitPoints; yield return 320; } break;
                    case "HediffReached": who.health.AddHediff(hr).Severity = v * 0.5f; yield return 320; if (Ran() > before) note = " (too early)"; who.health.hediffSet.GetFirstHediffOfDef(hr).Severity = v + 0.02f; yield return 320; break;
                    case "HediffGone": who.health.AddHediff(hr); yield return 320; if (Ran() > before) note = " (too early)"; if (who.health.hediffSet.GetFirstHediffOfDef(hr) is Hediff gone) who.health.RemoveHediff(gone); yield return 320; break;
                    case "Enjoyed": { var fan = Person(At(17), false); fan.drafter.Drafted = false; yield return 2; fan.jobs.StartJob(JobMaker.MakeJob(DefDatabase<JobDef>.GetNamed("ViewArt"), thing), JobCondition.InterruptForced); yield return 700; cast.Remove(fan); if (!fan.Destroyed) fan.Destroy(); break; }
                    case "Died": who.Kill(null); yield return 320; break;
                    case "HolderHit": case "Damaged": hurt.TakeDamage(new DamageInfo(DamageDefOf.Cut, 3f)); yield return 320; break;
                    case "EventStarts": case "EventEnds": mc.RegisterCondition(GameConditionMaker.MakeCondition(con, 60000)); yield return 320; if (on == "EventStarts") break; if (Ran() > before) note = " (too early)"; mc.GetActiveCondition(con).End(); yield return 320; break;
                    case "IncidentHappens": map.StoryState.lastFireTicks[inc] = Find.TickManager.TicksGame; yield return 320; break;
                    default: r.log.Add(on + " = not tried here"); goto next;
                }
                r.log.Add(on + (hr != null ? " " + hr.label : con != null ? " " + con.label : inc != null ? " " + inc.label : "") + " = " + (Ran() > before ? "yes" + note : "NO" + note));
                // turned into something: does the person come back when it is over?
                if (who != null && !who.Spawned && !who.Dead)
                {
                    var now = map.mapPawns.AllPawnsSpawned.Where(p => p.Position.DistanceTo(At(14)) < 25f && p != who && !cast.Contains(p)).OrderBy(p => p.Position.DistanceTo(At(14))).FirstOrDefault(); r.log.Add("turned into = " + (now == null ? "nothing" : now.kindDef.label + (now.InMentalState ? ", angry" : ""))); if (turned++ == 0) { if (now != null) look(now.DrawPos, 6f); yield return Photo; }
                    if (con != null && mc.ConditionIsActive(con)) mc.GetActiveCondition(con).End(); yield return 200; r.log.Add("and when it is over = " + (who.Spawned ? "the person is back, alive" : "NOT back") + (now != null && now.Spawned ? ", the creature is still there" : "") + (who.Spawned && Find.WorldPawns.Contains(who) ? ", twice" : ""));
                    // and once more, but the creature is killed
                    if (con != null && who.Spawned) { yield return 200; mc.RegisterCondition(GameConditionMaker.MakeCondition(con, 60000)); yield return 320; var again = map.mapPawns.AllPawnsSpawned.FirstOrDefault(p => p.kindDef == now?.kindDef && p.Position.DistanceTo(who.PositionHeld.IsValid && who.Spawned ? who.Position : At(14)) < 40f); if (!who.Spawned && again != null) { again.Kill(null); yield return 200; r.log.Add("if it is killed = " + (who.Dead ? "the person dies" : who.Spawned ? "the person is back" + (who.Downed ? ", on the ground" : "") : "NOT back")); who.Corpse?.Destroy(); } }
                }
                next: if (con != null && mc.ConditionIsActive(con)) mc.GetActiveCondition(con).End(); if (thing != null && !thing.Destroyed) thing.Destroy(); if (who != null) { cast.Remove(who); if (who.Corpse is Corpse gone2 && !gone2.Destroyed) gone2.Destroy(); if (!who.Destroyed) who.Destroy(); } yield return 10;
            }
            // an event with a date: does it come on its day?
            foreach (var d in DefDatabase<GameConditionDef>.AllDefsListForReading) if (d.modExtensions?.FirstOrDefault(e => e.GetType().Name == "ModExtension_StudioCondition") is DefModExtension x && (int)F(x, "everyDays") > 0 && ((System.Collections.IList)F(propsOf, "rules")).Cast<object>().Any(q => F(q, "condition") == d))
            {
                var cal = Current.Game.components.FirstOrDefault(c => c.GetType().Name == "GameComponent_StudioCalendar" && c.GetType().Assembly == x.GetType().Assembly); int every = (int)F(x, "everyDays"); float from = (float)F(x, "fromHour"); int now = (int)cal.GetType().GetMethod("Day").Invoke(null, new object[] { map }); int start = Find.TickManager.TicksGame, days = ((every - 1 - now % every) % every + every) % every; if (days == 0) days = every; float h = GenLocalDate.HourFloat(map);
                Find.TickManager.DebugSetTicksGame(start + days * 60000 + Mathf.RoundToInt((from - 1f - h) * 2500f)); bool early = (bool)cal.GetType().GetMethod("Look").Invoke(cal, new object[] { map, d }); Find.TickManager.DebugSetTicksGame(Find.TickManager.TicksGame + 3750); bool came = (bool)cal.GetType().GetMethod("Look").Invoke(cal, new object[] { map, d }) || map.gameConditionManager.ConditionIsActive(d);
                r.log.Add("comes by itself = " + (early ? "TOO EARLY" : came ? "yes, on day " + ((now + days) % every + 1) + " of " + every + " at " + GenLocalDate.HourOfDay(map) + "h, for " + (map.gameConditionManager.GetActiveCondition(d).Duration / 2500f).ToString("0.#", CultureInfo.InvariantCulture) + " hours" : "NO")); if (map.gameConditionManager.GetActiveCondition(d) is GameCondition g) g.End(); yield return 30;
            }
            After(r, log, null);
        }
        // a work of art (makerart.js): in three materials, its beauty at every quality, who can make it, what its plaque says, and a person who goes to look at it
        static IEnumerable<int> Art(ThingDef d, Report r)
        {
            r.how = "art"; var inv = CultureInfo.InvariantCulture; var log = Now(); int w = Mathf.Max(d.size.x, d.size.z);
            Thing New(ThingDef stuff, QualityCategory q) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? stuff : null); t.SetFactionDirect(Faction.OfPlayer); t.TryGetComp<CompQuality>()?.SetQuality(q, ArtGenerationContext.Colony); return t; }
            var stuffs = d.MadeFromStuff ? GenStuff.AllowedStuffsFor(d).ToList() : new List<ThingDef> { null }; ThingDef Pick(string n, int i) => stuffs.FirstOrDefault(s => s?.defName == n) ?? stuffs[Mathf.Min(i, stuffs.Count - 1)];
            var three = new[] { Pick("WoodLog", 0), Pick("Steel", 1), Pick("BlocksMarble", 2) }.Distinct().ToList(); var all = new List<Thing>();
            // what hangs on a wall gets walls: a long one above it, and a post to see its edge from the other sides
            bool hangs = d.building != null && d.building.isAttachment; var bricks = new List<Thing>();
            if (hangs)
            {
                void Wall(IntVec3 c) { foreach (var x in c.GetThingList(map).ToList()) if (x.def.category != ThingCategory.Pawn) x.Destroy(); var b = ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.WoodLog); b.SetFactionDirect(Faction.OfPlayer); bricks.Add(GenSpawn.Spawn(b, c, map)); }
                string May(IntVec3 c, Rot4 q) { var ok = GenConstruct.CanPlaceBlueprintAt(d, c, q, map, true, null, null, three[0]); return ok.Accepted ? "yes" : "no (" + ok.Reason + ")"; }
                r.log.Add("without a wall = " + May(At(8), Rot4.North)); for (int x = 5; x < 10 + three.Count * (w + 2); x++) Wall(At(x, 1)); r.log.Add("on a wall = " + May(At(8), Rot4.North));
                if (w > 1) { At(8 + w / 2, 1).GetEdifice(map).Destroy(); r.log.Add("half on a wall = " + May(At(8), Rot4.North)); Wall(At(8 + w / 2, 1)); }
                for (int z = 0; z < 3; z++) Wall(At(20 + w, -2 + z)); foreach (var q in new[] { Rot4.East, Rot4.West }) { var t = New(three[0], QualityCategory.Good); GenSpawn.Spawn(t, At(20 + w + (q == Rot4.East ? -1 : 1), -1), map, q); } GenSpawn.Spawn(New(three[0], QualityCategory.Good), At(8, 2), map, Rot4.South);
            }
            // a statue of somebody (Portraits.cs): two people to show, and the statue looking to its four sides
            Pawn first = null, second = null; ThingComp Doll(Thing t) => ((ThingWithComps)t).AllComps.FirstOrDefault(c => c.GetType().Name == "CompStudioPortrait"); bool shows = d.comps.Any(c => c.GetType().Name == "CompProperties_StudioPortrait"); const System.Reflection.BindingFlags All = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance;
            void Show(Thing t, Pawn x) => Doll(t).GetType().GetMethod("Show").Invoke(Doll(t), new object[] { x, ArtGenerationContext.Colony }); string Who(Thing t) => (string)Doll(t).GetType().GetProperty("SubjectName").GetValue(Doll(t));
            if (shows)
            {
                first = Person(At(4, -4), false); second = Person(At(4, 4), false); foreach (var who in new[] { first, second }) { who.drafter.Drafted = false; Still(who); foreach (var n in who == first ? new[] { "Apparel_BasicShirt", "Apparel_Pants", "Apparel_Duster", "Apparel_CowboyHat" } : new[] { "Apparel_Parka", "Apparel_Pants", "Apparel_Tuque" }) who.apparel.Wear((Apparel)ThingMaker.MakeThing(ThingDef.Named(n), GenStuff.DefaultStuffFor(ThingDef.Named(n))), false); } if (first.equipment.Primary == null) first.equipment.AddEquipment((ThingWithComps)ThingMaker.MakeThing(ThingDef.Named("MeleeWeapon_LongSword"), ThingDefOf.Steel));
                var four = new List<Thing>(); for (int i = 0; i < 4; i++) { var t = New(three[0], QualityCategory.Good); GenSpawn.Spawn(t, At(8 + i * (w + 2)), map, Rot4.North); if (i == 0) r.log.Add("by itself it shows = " + Who(t)); Show(t, i == 3 ? second : first); Doll(t).GetType().GetField("look", All).SetValue(Doll(t), i); Doll(t).GetType().GetField("dirty", All).SetValue(Doll(t), true); four.Add(t); }
                look(At(8 + 3 * (w + 2) / 2).ToVector3Shifted(), 4f + w * 1.7f); yield return 30; yield return Photo; foreach (var t in four) t.Destroy();
            }
            for (int i = 0; i < three.Count; i++) { var t = New(three[i], QualityCategory.Excellent); GenSpawn.Spawn(t, At(8 + i * (w + 2)), map, Rot4.North); all.Add(t); }
            if (hangs) { look(At(14 + w).ToVector3Shifted(), 8f); yield return 30; yield return Photo; r.log.Add("another on top = " + (GenConstruct.CanPlaceBlueprintAt(d, At(8), Rot4.North, map, true, null, null, three[0]).Accepted ? "yes" : "no")); }
            look(At(8 + (three.Count - 1) * (w + 2) / 2).ToVector3Shifted(), 4f + w * 1.5f); yield return 30; yield return Photo; foreach (var t in all.Skip(1)) t.Destroy();
            var one = all[0]; float stuffBeauty = one.Stuff == null ? 1f : one.Stuff.stuffProps?.statFactors.GetStatFactorFromList(StatDefOf.Beauty) ?? 1f;
            r.log.Add("beauty = " + string.Join(", ", ((QualityCategory[])Enum.GetValues(typeof(QualityCategory))).Select(q => { one.TryGetComp<CompQuality>().SetQuality(q, ArtGenerationContext.Colony); return q + " " + one.GetStatValue(StatDefOf.Beauty, true, -1).ToString("0.#", inv); }))); r.log.Add("material factor = " + stuffBeauty.ToString("0.##", inv));
            var tables = DefDatabase<ThingDef>.AllDefsListForReading.Where(b => b.IsWorkTable && b.AllRecipes.Any(x => x.ProducedThingDef == d)).ToList(); var rec = tables.SelectMany(b => b.AllRecipes).FirstOrDefault(x => x.ProducedThingDef == d);
            r.log.Add("made at = " + (tables.Count == 0 ? "NOWHERE" : string.Join(", ", tables.Select(b => b.label)) + (rec.skillRequirements.NullOrEmpty() ? "" : " (" + string.Join(", ", rec.skillRequirements.Select(s => s.skill.label + " " + s.minLevel)) + ")")));
            one.TryGetComp<CompQuality>().SetQuality(QualityCategory.Excellent, ArtGenerationContext.Colony); var art = one.TryGetComp<CompArt>(); if (art == null) { r.errors.Add("it has no art"); yield break; } if (!art.Active) art.InitializeArt(ArtGenerationContext.Colony);
            r.log.Add("title = " + art.Title); r.log.Add("plaque = " + art.GenerateImageDescription().ToString().StripTags());
            // somebody comes to look at it in their free time
            var p = Person(At(8 + w + 3, 2), false); p.drafter.Drafted = false; if (shows) { int m0 = p.needs.mood.thoughts.memories.Memories.Count; Show(one, p); r.log.Add("now it shows = " + (Who(one) == p.Name.ToStringFull ? "the one chosen" : Who(one))); r.log.Add("its title = " + art.Title); r.log.Add("its plaque = " + art.GenerateImageDescription()); r.log.Add("they see it = " + string.Join(", ", p.needs.mood.thoughts.memories.Memories.Skip(m0).Select(m => m.LabelCap + " " + m.MoodOffset().ToString("+0;-0", inv)).DefaultIfEmpty("nothing"))); } if (p.needs.rest != null) p.needs.rest.CurLevel = 0.5f; if (p.needs.joy != null) p.needs.joy.CurLevel = 0.2f; yield return 5; float rest = p.needs.rest?.CurLevel ?? 0f, joy = p.needs.joy?.CurLevel ?? 0f; var had = p.needs.mood?.thoughts.memories.Memories.Select(m => m.def).ToList() ?? new List<ThoughtDef>();
            var job = JobMaker.MakeJob(DefDatabase<JobDef>.GetNamed("ViewArt"), one); p.jobs.StartJob(job, JobCondition.InterruptForced); int saw = 0; for (int i = 0; i < 24; i++) { yield return 60; if (p.CurJob == job) saw++; if (i == 6) { look(one.DrawPos, 5f + w); yield return 2; yield return Photo; } }
            r.log.Add("somebody looks at it = " + (saw > 5 ? "yes" : "NO") + ", joy +" + (((p.needs.joy?.CurLevel ?? 0f) - joy) * 100f).ToString("0", inv) + "%"); var got = p.needs.mood?.thoughts.memories.Memories.Where(m => !had.Contains(m.def)).Select(m => m.LabelCap + " " + m.MoodOffset().ToString("+0;-0", inv)).Distinct().ToList() ?? new List<string>(); r.log.Add("they feel = " + (got.Count == 0 ? "nothing new" : string.Join(", ", got)));
            if (p.needs.rest != null) r.log.Add("tiredness = " + ((p.needs.rest.CurLevel - rest) * 100f).ToString("+0;-0;0", inv) + "%");
            var ev = ((ThingWithComps)one).AllComps.FirstOrDefault(c => c.GetType().Name == "CompEvents"); if (ev != null) { const System.Reflection.BindingFlags Any = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance; object st = ev.GetType().GetField("st", Any).GetValue(ev); r.log.Add("its rules ran = " + string.Join(", ", (List<int>)st.GetType().GetField("times", Any).GetValue(st))); }
            if (shows)
            {
                p.relations.AddDirectRelation(PawnRelationDefOf.Spouse, second); var bonds = one.GetType().Assembly == d.GetType().Assembly ? Doll(one).GetType().Assembly.GetTypes().First(x => x.Name == "StudioBonds") : null; var bond = bonds.Assembly.GetTypes().First(x => x.Name == "Bond"); bool Is(string n, Pawn a, Pawn b) => (bool)bonds.GetMethod("Is").Invoke(null, new object[] { Enum.Parse(bond, n), a, b });
                r.log.Add("bonds = " + (Is("Same", p, p) && !Is("Same", p, second) && Is("Lover", second, p) && !Is("Lover", first, p) && !Is("Rival", second, p) ? "right" : "WRONG"));
                var box = one.MakeMinified(); GenSpawn.Spawn(box, At(8, 3), map); look(At(8, 3).ToVector3Shifted(), 5f); yield return 30; yield return Photo; r.log.Add("packed = " + (Who(box.GetInnerIfMinified()) == p.Name.ToStringFull ? "it still shows them" : "LOST"));
                p.Kill(null); yield return 5; r.log.Add("and when they die = " + ((bool)Doll(one).GetType().GetProperty("ShowsDead").GetValue(Doll(one)) ? "it knows" : "NO"));
            }
            if (hangs) { bricks.First(b => b.Position == one.Position + IntVec3.North).Destroy(DestroyMode.Deconstruct); yield return 5; r.log.Add("the wall is taken down = " + (one.Destroyed ? "BROKEN" : one.ParentHolder is MinifiedThing ? "it is on the floor, packed" : one.Spawned ? "STILL THERE" : "gone")); }
            After(r, log, null);
        }
        // what joins by itself (makerwall.js): a small house of it, are all the joints right, can it be crossed, does it close a room, does it carry electricity
        // the small things players asked for (Wishes.cs): against the sun, wings, clothes for war, the last ones of a herd, a xenotype in the factions of the game
        static IEnumerable<int> WishTrial(string name, Report r)
        {
            r.how = "wish"; var log = Now(); const BindingFlags S = BindingFlags.Static | BindingFlags.Public, I = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic; Type T(string n) => GenTypes.AllTypes.First(t => t.Name == n); void Say(string k, object v) => r.log.Add(k + " = " + v); string Y(bool b) => b ? "yes" : "NO";
            Def d = (Def)DefDatabase<ThingDef>.GetNamedSilentFail(name) ?? (Def)DefDatabase<GeneDef>.GetNamedSilentFail(name) ?? (Def)DefDatabase<HediffDef>.GetNamedSilentFail(name) ?? DefDatabase<XenotypeDef>.GetNamedSilentFail(name); if (d == null) { var ct = T("StudioColonyDef"); d = GenDefDatabase.GetAllDefsInDatabaseForDef(ct).First(q => q.defName == name); }
            void Give(Pawn q) { if (d is GeneDef g) q.genes.AddGene(g, true); else if (d is HediffDef h) q.health.AddHediff(h); else q.apparel.Wear((Apparel)ThingMaker.MakeThing((ThingDef)d, ((ThingDef)d).MadeFromStuff ? GenStuff.DefaultStuffFor((ThingDef)d) : null), false); }
            object Ext(string n) => d.modExtensions?.FirstOrDefault(x => x.GetType().Name == n);
            int noon = GenLocalDate.HourInteger(map); Find.TickManager.DebugSetTicksGame(Find.TickManager.TicksGame + (11 - noon + 24) % 24 * 2500);
            if (Ext("ModExtension_StudioSunShade") != null)
            {
                var p = Person(At(8), false); var g = DefDatabase<GeneDef>.GetNamedSilentFail("UVSensitivity_Intense"); if (g != null) p.genes.AddGene(g, true); map.skyManager.ForceSetCurSkyGlow(1f); float a = p.GetStatValue(StatDefOf.MoveSpeed); bool sad = ThoughtUtility.CanGetThought(p, DefDatabase<ThoughtDef>.AllDefs.First(t => t.defName.StartsWith("UVSensitivity") || t.workerClass?.Name == "ThoughtWorker_StudioSun")); Give(p); float b = p.GetStatValue(StatDefOf.MoveSpeed);
                float c = (float)T("StudioSun").GetMethod("Cover", S).Invoke(null, new object[] { p }); Say("it stops", (c * 100f).ToString("0") + " %"); Say("in the sun, speed", a.ToString("0.00", CultureInfo.InvariantCulture) + " -> " + b.ToString("0.00", CultureInfo.InvariantCulture)); look(At(8).ToVector3Shifted(), 4f); yield return 20; yield return Photo;
            }
            var wings = Ext("ModExtension_StudioWings"); if (wings != null)
            {
                var W = T("StudioWings"); bool Up(Pawn q) => (bool)W.GetMethod("InAir", S).Invoke(null, new object[] { q }); var p = Person(At(3), false); Give(p); Say("seconds in the air", p.GetStatValue(StatDefOf.MaxFlightTime).ToString("0.#", CultureInfo.InvariantCulture)); yield return 260; p.jobs.EndCurrentJob(JobCondition.InterruptForced, false); p.drafter.Drafted = true;
                p.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, At(42)), JobTag.DraftedOrder); bool flew = false; for (int i = 0; i < 40 && !flew; i++) { yield return 5; flew = Up(p); } Say("on a long way it flies", Y(flew)); look(p.DrawPos, 5f); yield return 15; yield return Photo; for (int i = 0; i < 60 && p.Position != At(42); i++) yield return 20; Say("it gets there", Y(p.Position == At(42))); for (int i = 0; i < 60 && Up(p); i++) yield return 20; Say("and comes down", Y(!Up(p)));
                // over a wall that nobody can cross, and not under a roof
                var to = At(28); foreach (var c in CellRect.CenteredOn(to, 2).EdgeCells) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel), c, map); Say("on foot it could not", Y(!p.CanReach(to, PathEndMode.OnCell, Danger.Deadly))); var fly = W.GetMethod("FlyTo", S); map.roofGrid.SetRoof(to, RoofDefOf.RoofConstructed); Say("under a roof", (bool)fly.Invoke(null, new[] { p, to, wings }) ? "IT WENT IN" : "no"); map.roofGrid.SetRoof(to, null); fly.Invoke(null, new[] { p, to, wings }); yield return 5; for (int i = 0; i < 60 && !p.Spawned; i++) yield return 10; Say("over the wall", Y(p.Spawned && p.Position == to));
                // a caravan: one who flies and one who does not
                var q2 = Person(At(6), false); int from = map.Tile; var grid = Find.WorldGrid; var goal = PlanetTile.Invalid; for (int i = 0; i < 4000 && !goal.Valid; i++) { var t = new PlanetTile((from + i * 7) % grid.TilesCount); if (!Find.World.Impassable(t) && grid.ApproxDistanceInTiles(map.Tile, t) is float f && f > 4f && f < 9f) goal = t; }
                p.DeSpawn(); q2.DeSpawn(); var car = CaravanMaker.MakeCaravan(new[] { p }, Faction.OfPlayer, map.Tile, true); var comp = car.AllComps.First(x => x.GetType().Name == "WorldObjectComp_StudioFlight"); var ct = comp.GetType(); string Bad() => (string)ct.GetMethod("Problem").Invoke(comp, null); Say("in a caravan", Bad() ?? "it can fly"); car.AddPawn(q2, true); Say("with somebody who cannot", Bad() ?? "it can fly"); car.RemovePawn(q2);
                if (!goal.Valid) r.errors.Add("no place to fly to in the world"); else { bool ok = (bool)ct.GetMethod("Fly").Invoke(comp, new object[] { goal }); Say("it sets off", Y(ok)); int left = 0; bool land = false; for (int i = 0; i < 60 && !land; i++) { yield return 250; land = car.Tile == goal; left += 250; } Say("it lands there", land ? "yes, in " + (left / 2500f).ToString("0.#", CultureInfo.InvariantCulture) + " h" : "NO"); }
                car.RemovePawn(p); if (!car.Destroyed) car.Destroy(); foreach (var z in new[] { p, q2 }) { if (Find.WorldPawns.Contains(z)) Find.WorldPawns.RemovePawn(z); GenSpawn.Spawn(z, At(5), map); }
            }
            if (d is XenotypeDef xe)
            {
                var fs = DefDatabase<FactionDef>.AllDefsListForReading.Where(f => f.xenotypeSet != null && f.xenotypeSet.Contains(xe)).ToList(); foreach (var f in fs) { var ch = Enumerable.Range(0, f.xenotypeSet.Count).Select(i => f.xenotypeSet[i]).First(z => z.xenotype == xe).chance; var F = Find.FactionManager.AllFactionsListForReading.FirstOrDefault(z => z.def == f); int n = 0, of = 120; var kind = f.basicMemberKind ?? PawnKindDefOf.Villager; if (F != null) for (int i = 0; i < of; i++) { var q = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, F, forceGenerateNewPawn: true, canGeneratePawnRelations: false)); if (q.genes?.Xenotype == xe) n++; q.Destroy(); if (i % 20 == 19) yield return 1; } Say("in " + f.defName, (ch * 100f).ToString("0.#", CultureInfo.InvariantCulture) + " %; born " + (F == null ? "none, it is not in this world" : n + " of " + of)); } if (fs.Count == 0) Say("in the factions of the game", "none");
            }
            if (d.GetType().Name == "StudioColonyDef")
            {
                object cl = d.GetType().GetField("clothes").GetValue(d), he = d.GetType().GetField("herds").GetValue(d);
                if (cl != null)
                {
                    var p = Person(At(6), false); var W = T("CompStudioWar"); var comp = p.AllComps.First(x => x.GetType() == W); bool War() => (bool)W.GetField("atWar").GetValue(comp); var go = W.GetMethod("Change"); Apparel New(string n, IntVec3 at) { var td = ThingDef.Named(n); var t = (Apparel)ThingMaker.MakeThing(td, td.MadeFromStuff ? GenStuff.DefaultStuffFor(td) : null); if (at.IsValid) GenSpawn.Spawn(t, at, map); return t; }
                    var shirt = New("Apparel_BasicShirt", IntVec3.Invalid); var coat = New("Apparel_Duster", IntVec3.Invalid); p.apparel.Wear(shirt, false); p.apparel.Wear(coat, false); var plate = New("Apparel_PlateArmor", At(9)); var hat = New("Apparel_AdvancedHelmet", At(10)); var store = new Zone_Stockpile(StorageSettingsPreset.DefaultStockpile, map.zoneManager); map.zoneManager.RegisterZone(store); for (int x = 0; x < 3; x++) for (int z = 0; z < 2; z++) store.AddCell(At(13 + x, z)); store.settings.filter.SetAllowAll(null);
                    p.drafter.Drafted = false; p.jobs.EndCurrentJob(JobCondition.InterruptForced, false); Say("they dress for war", Y((bool)go.Invoke(comp, new object[] { true }))); for (int i = 0; i < 120 && !(plate.Wearer == p && hat.Wearer == p); i++) yield return 30; Say("they wear", string.Join(", ", p.apparel.WornApparel.Select(a => a.def.label))); Say("the armour is on", Y(plate.Wearer == p && hat.Wearer == p)); look(p.DrawPos, 4f); yield return 10; yield return Photo;
                    yield return 200; go.Invoke(comp, new object[] { false }); for (int i = 0; i < 200 && !(shirt.Wearer == p && coat.Wearer == p && hat.Wearer == null); i++) yield return 30; Say("back to daily life", string.Join(", ", p.apparel.WornApparel.Select(a => a.def.label))); Say("as before", Y(shirt.Wearer == p && coat.Wearer == p && plate.Wearer == null && hat.Wearer == null && !War()));
                    if ((bool)Fld(cl, "auto")) { object was = Fld(cl, "backHours"); Put(cl, "backHours", 0.1f); yield return 120; bool home = map.IsPlayerHome; var foe2 = Person(At(44), true); for (int i = 0; i < 20 && !War(); i++) yield return 30; Say("enemies come", home ? War() ? "they dress for war" : "NOBODY CHANGES" : "not at home"); foe2.Destroy(); for (int i = 0; i < 40 && War(); i++) yield return 30; Say("enemies gone", War() ? "STILL AT WAR" : "daily clothes"); Put(cl, "backHours", was); } store.Delete(); foreach (var t in new Thing[] { plate, hat }) if (!t.Destroyed) t.Destroy();
                }
                if (he != null)
                {
                    int m = (int)Fld(he, "males"), f = (int)Fld(he, "females"); var kinds = (List<ThingDef>)Fld(he, "kinds"); var race = kinds.NullOrEmpty() ? ThingDef.Named("Muffalo") : kinds[0]; foreach (bool wild in new[] { false, true })
                    {
                        if (!(bool)Fld(he, wild ? "wild" : "tame")) continue; foreach (var o in map.mapPawns.AllPawnsSpawned.Where(z => z.def == race).ToList()) o.Destroy(); var herd = new List<Pawn>(); for (int i = 0; i < m + f + 3; i++) { var a = PawnGenerator.GeneratePawn(new PawnGenerationRequest(race.race.AnyPawnKind, wild ? null : Faction.OfPlayer, forceGenerateNewPawn: true, fixedBiologicalAge: 5f, fixedGender: i < m + 1 ? Gender.Male : Gender.Female)); GenSpawn.Spawn(a, At(16 + i * 2, 2), map); cast.Add(a); herd.Add(a); }
                        var order = wild ? DesignationDefOf.Hunt : DesignationDefOf.Slaughter; foreach (var a in herd) map.designationManager.AddDesignation(new Designation(a, order)); var cfg = map.autoSlaughterManager.configs.FirstOrDefault(c => c.animal == race); if (!wild && cfg != null) { cfg.maxMales = 0; cfg.maxTotal = 1; } yield return 130; int Safe(Gender g) => herd.Count(a => a.gender == g && map.designationManager.DesignationOn(a, order) == null);
                        Say(wild ? "nobody hunts" : "nobody slaughters", Safe(Gender.Male) + " of " + herd.Count(a => a.gender == Gender.Male) + " males, " + Safe(Gender.Female) + " of " + herd.Count(a => a.gender == Gender.Female) + " females"); if (!wild && cfg != null) { Say("the limit of the game", cfg.maxMales + " males, " + cfg.maxTotal + " in all"); cfg.maxMales = cfg.maxTotal = -1; } look(At(20).ToVector3Shifted(), 7f); yield return 10; yield return Photo; foreach (var a in herd) if (!a.Destroyed) a.Destroy();
                    }
                }
            }
            After(r, log, null);
        }
        static IEnumerable<int> JoinTrial(ThingDef d, Report r)
        {
            r.how = "join"; var log = Now(); string[] plan = { "#######.#", "#..#..#.#", "#..#..###", "####..#..", "#.....#.#", "#######.." };
            var stuffs = d.MadeFromStuff ? new[] { ThingDefOf.WoodLog, ThingDefOf.Steel, ThingDef.Named("BlocksGranite") }.Where(s => d.stuffCategories.Any(c => s.stuffProps.categories.Contains(c))).ToList() : new List<ThingDef> { null };
            var all = new List<Thing>(); Thing Put(ThingDef def, ThingDef stuff, IntVec3 c) { foreach (var o in c.GetThingList(map).ToList()) if (o.def.category == ThingCategory.Building || o.def.category == ThingCategory.Plant || o.def.category == ThingCategory.Item || o.def.category == ThingCategory.Filth) o.Destroy(); var t = ThingMaker.MakeThing(def, def.MadeFromStuff ? stuff ?? GenStuff.DefaultStuffFor(def) : null); t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, c, map); return t; }
            IntVec3 Of(int k, int x, int y) => At(4 + x + k * 10, 6 - y); int k0 = 0; foreach (var s in stuffs) { for (int y = 0; y < 6; y++) for (int x = 0; x < 9; x++) { if (plan[y][x] == '#') all.Add(Put(d, s, Of(k0, x, y))); else foreach (var o in Of(k0, x, y).GetThingList(map).ToList()) if (o.def.category == ThingCategory.Plant || o.def.category == ThingCategory.Building) o.Destroy(); } k0++; }
            yield return 20; int right = 0, wrong = 0; var g = all[0].Graphic as Graphic_Linked; var own = d.graphicData.linkFlags;
            if (g == null) r.errors.Add("it does not join: its picture is " + all[0].Graphic.GetType().Name); else for (int y = 0; y < 6; y++) for (int x = 0; x < 9; x++) if (plan[y][x] == '#') { var t = all.First(q => q.Position == Of(0, x, y)); for (int i = 0; i < 4; i++) { var n = new[] { IntVec3.North, IntVec3.East, IntVec3.South, IntVec3.West }[i]; int a = x + n.x, b = y - n.z; bool want = a >= 0 && b >= 0 && a < 9 && b < 6 && plan[b][a] == '#'; if (stuffs.Count > 1 && a == 9) continue; if (g.ShouldLinkWith(t.Position + n, t) == want) right++; else wrong++; } }
            r.log.Add("joints right = " + right + " of " + (right + wrong)); look(Of(0, 4, 3).ToVector3Shifted(), 6f); yield return 40; yield return Photo; if (k0 > 1) { look(Of(1, 4, 3).ToVector3Shifted(), 11f); yield return 30; yield return Photo; }
            var inside = Of(0, 1, 1); var outside = Of(0, 4, -2); var man = Person(outside, false); bool reach = map.reachability.CanReach(outside, inside, Verse.AI.PathEndMode.OnCell, TraverseParms.For(TraverseMode.PassDoors)); r.log.Add((d.passability == Traversability.Standable ? "they walk over it = " : "they get through = ") + (reach ? "yes" : "no") + (d.pathCost > 0 ? " (path cost " + d.pathCost + ")" : ""));
            var room = inside.GetRoom(map); r.log.Add("it closes a room = " + (room != null && !room.TouchesMapEdge && room.CellCount == 4 ? "yes" : "no")); r.log.Add("holds the roof = " + (d.holdsRoof ? "yes" : "no")); if (d.fillPercent > 0f && d.fillPercent < 1f) r.log.Add("cover = " + (d.fillPercent * 100f).ToString("0") + " %");
            if (d.HasComp(typeof(CompPowerTransmitter)) || d.EverTransmitsPower) { var a = all.First(t => t.Position == Of(0, 0, 0)).TryGetComp<CompPower>(); var b = all.First(t => t.Position == Of(0, 8, 0)).TryGetComp<CompPower>(); for (int i = 0; i < 5; i++) yield return 10; r.log.Add("carries electricity = " + (a?.PowerNet != null && a.PowerNet == b?.PowerNet ? "yes" : "NO")); }
            // beside the ones of the game
            var like = d.passability == Traversability.Impassable ? ThingDefOf.Wall : d.graphicData.linkFlags.HasFlag(LinkFlags.PowerConduit) ? ThingDefOf.PowerConduit : d.graphicData.linkFlags.HasFlag(LinkFlags.Barricades) ? ThingDef.Named("Barricade") : d.graphicData.linkFlags.HasFlag(LinkFlags.Fences) ? ThingDef.Named("Fence") : null; man.Destroy();
            if (like != null) { var mine = new List<Thing>(); for (int x = 0; x < 9; x++) mine.Add(Put(x % 4 < 2 ? d : like, stuffs[0] ?? ThingDefOf.WoodLog, Of(0, x, -3))); yield return 20; bool joins = g != null && g.ShouldLinkWith(mine[2].Position, mine[1]); r.log.Add("next to the ones of the game = " + (joins ? "they join" : "each on its own")); look(Of(0, 4, -3).ToVector3Shifted(), 5f); yield return 40; yield return Photo; foreach (var t in mine) if (!t.Destroyed) t.Destroy(); }
            // from a blueprint, to see that the plan is drawn well too
            var bp = GenConstruct.PlaceBlueprintForBuild(d, Of(0, 2, -3), map, Rot4.North, Faction.OfPlayer, stuffs[0]); yield return 10; if (bp == null || bp.Graphic == null) r.errors.Add("no blueprint"); else bp.Destroy(); foreach (var t in all) if (!t.Destroyed) t.Destroy(DestroyMode.Deconstruct); yield return 10; After(r, log, null);
        }
        // a storage (makerstore.js): how much it holds, what it takes, how its things look, whether they keep, somebody who puts a thing in and takes it out
        static IEnumerable<int> Store(ThingDef d, Report r)
        {
            r.how = "store"; var inv = CultureInfo.InvariantCulture; var log = Now(); const System.Reflection.BindingFlags All = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance;
            bool fresh = true, empty = false, shut = false, held0 = false;
            Building_Storage New(IntVec3 c, Rot4 q) { var t = (Building_Storage)ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, c, map, q); t.TryGetComp<CompRefuelable>()?.Refuel(1000f); if (t.TryGetComp<CompPowerTrader>() is CompPowerTrader p) p.PowerOn = true; var sc = t.AllComps.First(z => z.GetType().Name == "CompStudioStorage"); if (fresh) { fresh = false; empty = (bool)Fld(sc.props, "startsEmpty") && !t.settings.filter.AllowedThingDefs.Any(); shut = (bool)Fld(sc, "shut"); if (shut) { var i = ThingMaker.MakeThing(DefDatabase<ThingDef>.AllDefsListForReading.First(z => z.category == ThingCategory.Item && z.EverStorable(false) && !z.MadeFromStuff && !z.IsCorpse && z.thingClass != typeof(MinifiedThing) && t.settings.AllowedToAccept(z))); GenSpawn.Spawn(i, t.Position, map); held0 = i.IsForbidden(Faction.OfPlayer); i.Destroy(); } } if ((bool)Fld(sc.props, "startsEmpty")) t.settings.filter.CopyAllowancesFrom(d.building.defaultStorageSettings?.filter ?? d.building.fixedStorageSettings.filter); sc.GetType().GetField("shut", All).SetValue(sc, false); return t; }
            ThingComp C(Thing t) => ((ThingWithComps)t).AllComps.First(c => c.GetType().Name == "CompStudioStorage"); object G(Thing t, string n) => C(t).GetType().GetProperty(n).GetValue(C(t)); int w = Mathf.Max(d.size.x, d.size.z), per = d.building.maxItemsInCell;
            var box = New(At(8), Rot4.South); if (empty) r.log.Add("when it is built = it takes nothing"); if (shut) r.log.Add("when it is built = " + (held0 ? "what is put in it is forbidden" : "IT IS NOT FORBIDDEN")); var fits = DefDatabase<ThingDef>.AllDefsListForReading.Where(t => t.category == ThingCategory.Item && t.EverStorable(false) && !t.IsCorpse && !t.MadeFromStuff && t.graphicData != null && !t.destroyOnDrop && t.thingClass != typeof(MinifiedThing) && box.settings.AllowedToAccept(t)).ToList();
            ThingDef[] want = { ThingDef.Named("MealSimple"), ThingDef.Named("RawPotatoes"), ThingDef.Named("Meat_Muffalo"), ThingDefOf.Steel, ThingDefOf.WoodLog, ThingDefOf.Cloth, ThingDefOf.MedicineIndustrial, ThingDefOf.ComponentIndustrial, ThingDefOf.Silver, ThingDefOf.Gold, ThingDefOf.Hay, ThingDef.Named("Gun_Revolver"), ThingDef.Named("Gun_BoltActionRifle"), ThingDef.Named("Gun_AssaultRifle"), ThingDef.Named("Apparel_PowerArmor"), ThingDef.Named("BlocksGranite") };
            var use = want.Where(x => box.settings.AllowedToAccept(x)).ToList(); if (use.Count == 0) use = fits.Take(8).ToList(); r.log.Add("it takes = " + string.Join(", ", want.Where(x => box.settings.AllowedToAccept(x)).Select(x => x.label)) + " (" + fits.Count + " kinds)"); if (use.Count == 0) { r.errors.Add("nothing fits in it"); yield break; }
            // full, with things of every kind and with only one kind
            int Fill(Building_Storage b, List<ThingDef> l) { int n = 0; foreach (var c in b.AllSlotCellsList()) for (int i = 0; i < per + 3; i++) { var t = ThingMaker.MakeThing(l[(n + i) % l.Count], l[(n + i) % l.Count].MadeFromStuff ? GenStuff.DefaultStuffFor(l[(n + i) % l.Count]) : null); t.stackCount = t.def.stackLimit; if (!StoreUtility.IsGoodStoreCell(c, map, t, null, Faction.OfPlayer)) break; GenSpawn.Spawn(t, c, map); n++; } return n; }
            int held = Fill(box, use); r.log.Add("piles = " + held + " of " + G(box, "Max") + " (" + per + " in a square)"); var more = new List<Building_Storage>(); int k = 1; foreach (var q in new[] { Rot4.East, Rot4.North }) { var b = New(At(8 + k++ * (w + 2)), q); Fill(b, use); more.Add(b); } var same = New(At(8 + k * (w + 2)), Rot4.South); Fill(same, use.Take(1).ToList()); more.Add(same); more.Add(New(At(8 + ++k * (w + 2)), Rot4.South));
            look(At(8 + 2 * (w + 2)).ToVector3Shifted(), 5f + w * 2f); yield return 40; yield return Photo; look(box.DrawPos, 4f); yield return 20; yield return Photo; r.log.Add("inside it says = " + C(box).CompInspectStringExtra().Replace("\n", " | "));
            // does it keep them? the same pile here and on the floor, for a third of a day
            ThingDef soft = use.FirstOrDefault(x => x.GetCompProperties<CompProperties_Rottable>() != null); if (soft != null)
            {
                foreach (var t in box.slotGroup.HeldThings.ToList()) t.Destroy(); var a = ThingMaker.MakeThing(soft); GenSpawn.Spawn(a, box.Position, map); var b = ThingMaker.MakeThing(soft); GenSpawn.Spawn(b, At(8, 5), map); float Rot(Thing t) => t.TryGetComp<CompRottable>().RotProgress; Fuel(); yield return 260; float a0 = Rot(a), b0 = Rot(b); void Fuel() { if (box.TryGetComp<CompPowerTrader>() is CompPowerTrader p) p.PowerOn = true; }
                for (int i = 0; i < 20; i++) { Fuel(); yield return 250; } r.log.Add("goes bad = " + ((Rot(a) - a0) / Mathf.Max(1f, Rot(b) - b0)).ToString("0.00", inv) + " of what it does on the floor at " + b.AmbientTemperature.ToString("0", inv) + " C"); r.log.Add("it works = " + G(box, "Working"));
                if (box.TryGetComp<CompPowerTrader>() is CompPowerTrader pw) { pw.PowerOn = false; float a1 = Rot(a), b1 = Rot(b); for (int i = 0; i < 6; i++) { pw.PowerOn = false; yield return 250; } r.log.Add("without power = " + ((Rot(a) - a1) / Mathf.Max(1f, Rot(b) - b1)).ToString("0.00", inv)); pw.PowerOn = true; } b.Destroy(); a.Destroy();
            }
            // somebody brings a thing, and somebody takes it out
            foreach (var t in box.slotGroup.HeldThings.ToList()) t.Destroy(); foreach (var b in more) { foreach (var t in b.slotGroup.HeldThings.ToList()) t.Destroy(); b.Destroy(); } var man = Person(At(5, 2), false); man.drafter.Drafted = false; Still(man); var load = ThingMaker.MakeThing(use[0], use[0].MadeFromStuff ? GenStuff.DefaultStuffFor(use[0]) : null); GenSpawn.Spawn(load, At(5, 3), map); var job = HaulAIUtility.HaulToStorageJob(man, load, false); r.log.Add("they find it = " + (job != null && box.AllSlotCellsList().Contains(job.targetB.Cell) ? "yes" : "NO"));
            if (job != null) { man.jobs.StartJob(job, JobCondition.InterruptForced); for (int i = 0; i < 30 && !box.slotGroup.HeldThings.Any(); i++) yield return 30; } r.log.Add("they put it in = " + (box.slotGroup.HeldThings.Any() ? "yes" : "NO")); var got = man.needs.mood?.thoughts.memories.Memories.Select(m => m.LabelCap.ToString()).ToList(); r.log.Add("they feel = " + string.Join(", ", got ?? new List<string>()));
            var ev = box.AllComps.FirstOrDefault(c => c.GetType().Name == "CompEvents"); string Ran() { if (ev == null) return "none"; object st = ev.GetType().GetField("st", All).GetValue(ev); return string.Join(", ", (List<int>)st.GetType().GetField("times", All).GetValue(st)); } string first = Ran(); var inIt = box.slotGroup.HeldThings.FirstOrDefault(); if (inIt != null) { var take = JobMaker.MakeJob(JobDefOf.HaulToCell, inIt, At(12, 4)); take.count = inIt.stackCount; take.haulOpportunisticDuplicates = false; man.jobs.StartJob(take, JobCondition.InterruptForced); for (int i = 0; i < 30 && box.slotGroup.HeldThings.Any(); i++) yield return 30; for (int i = 0; i < 10; i++) yield return 30; }
            r.log.Add("they take it out = " + (box.slotGroup.HeldThings.Any() ? "NO" : "yes")); r.log.Add("its rules ran = " + first + " then " + Ran()); if (inIt != null) { bool plain = !inIt.Graphic.GetType().Name.Contains("Stored"); r.log.Add("outside it looks = " + (plain ? "as always" : "WRONG")); }
            // the building is taken down: what was in it stays on the floor, and is seen
            var left = ThingMaker.MakeThing(use[0], use[0].MadeFromStuff ? GenStuff.DefaultStuffFor(use[0]) : null); GenSpawn.Spawn(left, box.Position, map); yield return 5; bool wrapped = left.Graphic.GetType().Name.Contains("Stored"); box.Destroy(DestroyMode.Deconstruct); yield return 5; r.log.Add("taken down = " + (left.Spawned && !left.Graphic.GetType().Name.Contains("Stored") && map.listerThings.ThingsInGroup(ThingRequestGroup.HasGUIOverlay).Contains(left) == ThingRequestGroup.HasGUIOverlay.Includes(left.def) ? "its things stay, as always" : "WRONG") + (wrapped ? "" : " (not wrapped)")); if (left.Spawned) left.Destroy(); man.Destroy();
            After(r, log, null);
        }
        static object Get(object o, string n) { const System.Reflection.BindingFlags All = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance; var t = o.GetType(); var f = t.GetField(n, All); return f != null ? f.GetValue(o) : t.GetProperty(n, All).GetValue(o); }
        static ThingComp Of(Thing t, string cls) => (t as ThingWithComps)?.AllComps.FirstOrDefault(c => c.GetType().Name == cls);
        // ammunition (makerammo.js): which guns take part, real shots that empty the magazine, reloading, every kind, fetching, enemies, the option
        static IEnumerable<int> AmmoTrial(string name, Report r)
        {
            r.how = "ammo"; var inv = CultureInfo.InvariantCulture; var log = Now(); var T = GenTypes.AllTypes.First(t => t.Name == "StudioAmmo"); const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.Public; object S(string m, params object[] a) => T.GetMethod(m, F).Invoke(null, a);
            var def = (Def)T.GetField("Def").GetValue(null); var guns = ((System.Collections.IDictionary)T.GetField("Guns").GetValue(null)); List<ThingDef> Kinds(string f) => (List<ThingDef>)S("Of", f); ThingDef D(string n) => DefDatabase<ThingDef>.GetNamedSilentFail(n);
            foreach (var f in (System.Collections.IList)Get(def, "families")) { string id = (string)Get(f, "id"); var l = guns.Keys.Cast<ThingDef>().Where(g => (string)Get(guns[g], "family") == id).ToList(); r.log.Add("guns that use " + id + " = " + l.Count + ": " + string.Join(", ", l.Select(g => g.defName + " " + Get(guns[g], "magazine")))); }
            r.log.Add("left alone = " + string.Join(", ", DefDatabase<ThingDef>.AllDefsListForReading.Where(g => g.IsRangedWeapon && !guns.Contains(g)).Select(g => g.defName))); r.log.Add("traders who sell it = " + DefDatabase<TraderKindDef>.AllDefsListForReading.Count(k => k.stockGenerators.Any(s => s.GetType().Name == "StockGenerator_StudioAmmo")));
            string key = (string)Get(def, "setting"); var set = GenTypes.AllTypes.First(t => t.Name == "StudioSettings" && t.Namespace == T.Namespace); float was = (float)set.GetMethod("Get", F).Invoke(null, new object[] { key }); void Opt(float v) => set.GetMethod("Set", F).Invoke(null, new object[] { key, v }); r.log.Add("the option starts at = " + was); Opt(2f);
            ThingWithComps Arm(Pawn p, string gun) { p.equipment.DestroyAllEquipment(); var g = (ThingWithComps)ThingMaker.MakeThing(D(gun)); p.equipment.AddEquipment(g); return g; } ThingComp C(Pawn p) => Of(p.equipment.Primary, "CompStudioGun"); int Loaded(Pawn p) => (int)Get(C(p), "loaded"); int Has(Pawn p) => p.inventory.innerContainer.Where(t => Of(t, "CompStudioAmmo") != null).Sum(t => t.stackCount);
            void Bag(Pawn p, ThingDef d, int n) { var t = ThingMaker.MakeThing(d); t.stackCount = n; p.inventory.innerContainer.TryAdd(t); }
            // real shots with a revolver at somebody who stands far away
            var man = Person(At(3), false); var foe = Person(At(15), true); Still(foe); Still(man); man.skills.GetSkill(SkillDefOf.Shooting).Level = 12; man.inventory.DestroyAll(); Arm(man, "Gun_Revolver"); var plain = Kinds("light")[0]; int mag = (int)Get(Get(C(man), "Props"), "magazine"), shots = 0, before = Loaded(man); Bag(man, plain, 40); r.log.Add("gun = " + before + " of " + mag + " loaded, carries " + Has(man));
            look(At(9).ToVector3Shifted(), 7f); man.jobs.StartJob(new Job(JobDefOf.AttackStatic, foe) { maxNumStaticAttacks = 999, endIfCantShootTargetFromCurPos = false }, JobCondition.InterruptForced); int low = before; bool reloaded = false, sawJob = false; int spent = 0, last = before;
            for (int i = 0; i < 400 && !reloaded; i++) { yield return 10; if (foe.Dead || foe.Downed) { foe.Destroy(); foe = Person(At(15), true); Still(foe); } int n = Loaded(man); if (n < last) spent += last - n; if (n > last) reloaded = true; last = n; low = Math.Min(low, n); if (man.CurJobDef?.driverClass.Name == "JobDriver_StudioReload") { if (!sawJob) yield return Photo; sawJob = true; } else if (!man.stances.FullBodyBusy && man.CurJobDef != JobDefOf.AttackStatic) man.jobs.StartJob(new Job(JobDefOf.AttackStatic, foe) { maxNumStaticAttacks = 999 }, JobCondition.InterruptForced); }
            r.log.Add("shots fired = " + spent + ", down to " + low); r.log.Add("then they reload = " + (reloaded && sawJob ? "yes" : "NO") + ", loaded " + Loaded(man) + ", carries " + Has(man)); r.log.Add("after that = " + man.CurJobDef?.defName);
            // each kind, in a gun of its family: what the gun says, and what the shot does to a body
            foreach (var f in (System.Collections.IList)Get(def, "families"))
            {
                string id = (string)Get(f, "id"); var gd = guns.Keys.Cast<ThingDef>().Where(g => (string)Get(guns[g], "family") == id && g.modContentPack != null && g.modContentPack.IsOfficialMod).OrderBy(g => g.BaseMarketValue).FirstOrDefault(); if (gd == null) continue;
                foreach (var a in Kinds(id))
                {
                    man.inventory.DestroyAll(); var g = Arm(man, gd.defName); Bag(man, a, 60); Put(C(man), "loaded", 0); Put(C(man), "wanted", a); bool empty = !man.equipment.PrimaryEq.PrimaryVerb.Available(); C(man).GetType().GetMethod("Reload").Invoke(C(man), new object[] { man }); if (foe.Destroyed || foe.Dead || foe.Downed) { if (!foe.Destroyed) foe.Destroy(); } else foe.Destroy(); foe = Person(At(5), true); Still(foe);
                    var v = man.equipment.PrimaryEq.PrimaryVerb; var hurt = new HashSet<string>(); int fly = 0, had = Loaded(man); for (int k = 0; k < 6 && !foe.Dead; k++) { man.stances.CancelBusyStanceHard(); v.Reset(); Put(C(man), "loaded", had); typeof(Verb).GetField("currentTarget", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).SetValue(v, new LocalTargetInfo(foe)); int p0 = map.listerThings.ThingsInGroup(ThingRequestGroup.Projectile).Count; v.GetType().GetMethod("TryCastShot", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).Invoke(v, null); fly = Math.Max(fly, map.listerThings.ThingsInGroup(ThingRequestGroup.Projectile).Count - p0); yield return 14; foreach (var h in foe.health.hediffSet.hediffs) hurt.Add(h.def.defName); if (foe.Dead) break; if (foe.stances?.stunner?.Stunned == true) hurt.Add("stunned"); if (foe.HasAttachment(ThingDefOf.Fire)) hurt.Add("on fire"); }
                    r.log.Add("loaded with " + a.defName + " in " + gd.defName + " = " + (empty ? "" : "FIRES EMPTY ") + had + " rounds, one shot leaves " + Loaded(man) + ", flying " + fly + ", damage x" + g.GetStatValue(StatDefOf.RangedWeapon_DamageMultiplier).ToString("0.##", inv) + ", armour x" + g.GetStatValue(StatDefOf.RangedWeapon_ArmorPenetrationMultiplier).ToString("0.##", inv) + ", range " + v.EffectiveRange.ToString("0.#", inv) + ", aim " + v.WarmupTime.ToString("0.##", inv) + ", hurts: " + string.Join(" ", hurt));
                    foreach (var x in map.listerThings.ThingsOfDef(ThingDefOf.Fire).ToList()) x.Destroy(); if (foe.Dead) { foe.Corpse?.Destroy(); } else if (!foe.Destroyed) foe.Destroy();
                }
            }
            // nothing left; then some on the floor, and time to take it
            man.inventory.DestroyAll(); Arm(man, "Gun_Revolver"); Put(C(man), "loaded", 0); r.log.Add("with nothing left = " + (man.equipment.PrimaryEq.PrimaryVerb.Available() ? "FIRES" : "cannot fire") + ", attacks with " + man.TryGetAttackVerb(null)?.GetType().Name); foreach (var h in man.health.hediffSet.hediffs.ToList()) man.health.RemoveHediff(h);
            int col = 0; foreach (var l in new[] { "light", "heavy", "shell", "arrow", "rocket", "cell" }) { int row = 0; foreach (var a in Kinds(l)) foreach (int n in new[] { a.stackLimit }) { var t = ThingMaker.MakeThing(a); t.stackCount = n; GenSpawn.Spawn(t, At(6 + col, 3 - row), map); row++; } col += 2; } look(At(11, 1).ToVector3Shifted(), 6f); yield return 5; yield return Photo;
            man.needs.food.CurLevel = 1f; man.needs.rest.CurLevel = 1f; man.drafter.Drafted = false; man.jobs.EndCurrentJob(JobCondition.InterruptForced); for (int i = 0; i < 120 && (Has(man) == 0 || Loaded(man) == 0); i++) yield return 20; r.log.Add("fetches from the floor = " + Has(man) + " carried, " + Loaded(man) + " loaded");
            var gz = man.GetGizmos().OfType<Command_Action>().FirstOrDefault(g => g.defaultLabel != null && g.defaultLabel.Contains(" / ")); r.log.Add("its button = " + (gz == null ? "NONE" : gz.defaultLabel)); if (gz != null) { gz.action(); var m = Find.WindowStack.Windows.OfType<FloatMenu>().LastOrDefault(); r.log.Add("its menu = " + string.Join(" | ", ((List<FloatMenuOption>)Get(m, "options")).Select(o => o.Label))); Find.WindowStack.TryRemove(m, false); }
            // enemies as the game makes them
            foreach (var k in new[] { "Pirate", "Tribal_Archer", "Mercenary_Gunner" }) { var kd = DefDatabase<PawnKindDef>.GetNamedSilentFail(k); if (kd == null) continue; var e = PawnGenerator.GeneratePawn(kd, foe.Faction ?? Find.FactionManager.RandomEnemyFaction()); GenSpawn.Spawn(e, At(17, 2), map); yield return 1; r.log.Add("an enemy brings = " + k + " " + e.equipment.Primary?.def.defName + ": " + Has(e) + (C(e) == null ? " (not a gun that uses it)" : " + " + Loaded(e) + " loaded")); e.Destroy(); }
            Opt(1f); r.log.Add("only this mod = " + (man.equipment.PrimaryEq.PrimaryVerb.Available() && !(bool)Get(C(man), "Uses") ? "the revolver needs none" : "STILL NEEDS")); Opt(0f); Put(C(man), "loaded", 0); r.log.Add("option off = " + (man.equipment.PrimaryEq.PrimaryVerb.Available() ? "it fires without rounds" : "CANNOT FIRE")); Opt(was);
            foreach (var t in map.listerThings.AllThings.Where(t => Of(t, "CompStudioAmmo") != null).ToList()) t.Destroy(); man.Destroy(); if (!foe.Destroyed) foe.Destroy(); After(r, log, null);
        }
        // the school (makerschool.js): real classes in each place of the mod with every lesson, what they have at the end, the hours, a child, a prisoner, and an apprentice next to a master who builds
        // routines (makerroutine.js): each one done for real by whoever it is for, with what it needs around
        static IEnumerable<int> RoutineTrial(string name, Report r)
        {
            r.how = "routine"; var log = Now(); var A = GenTypes.AllTypes.First(t => t.Name == "StudioRoutines"); const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.Public; object S(string m, params object[] a) => A.GetMethod(m, F).Invoke(null, a); var dt = GenTypes.AllTypes.First(t => t.Name == "StudioRoutineDef" && t.Namespace == A.Namespace); var It = GenTypes.AllTypes.First(t => t.Name == "GameComponent_StudioRoutines" && t.Namespace == A.Namespace).GetProperty("It").GetValue(null);
            var all = name == "all" ? GenDefDatabase.GetAllDefsInDatabaseForDef(dt).ToList() : new List<Def> { GenDefDatabase.GetDef(dt, name) }; foreach (var d in all) Put(d, "auto", false); bool alone = true; It.GetType().GetField("defs", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).SetValue(It, null); ThingDef D(string n) => DefDatabase<ThingDef>.GetNamedSilentFail(n);
            Thing Drop(ThingDef d, int n, IntVec3 at) { var t = ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); t.stackCount = Math.Min(n, d.stackLimit); if (d.category == ThingCategory.Building) { t.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(t, at, map); } else GenPlace.TryPlaceThing(t, at, map, ThingPlaceMode.Near); return t; } bool photo = true;
            foreach (var d in all)
            {
                string k = all.Count > 1 ? d.defName + ": " : ""; var made = new List<Thing>(); var before = new HashSet<Thing>(map.listerThings.AllThings); for (int x = 3; x < 20; x++) for (int z = -2; z < 9; z++) { var c = At(x, z); if (c.InBounds(map)) { map.areaManager.Home[c] = true; foreach (var t in c.GetThingList(map).Where(t => t.def.destroyable && !(t is Pawn)).ToList()) t.Destroy(); } }
                var steps = ((System.Collections.IEnumerable)Get(d, "steps")).Cast<object>().ToList(); string who = Get(d, "who").ToString(); var ppl = (IntRange)Get(d, "people"); int n = Mathf.Clamp(ppl.max, 1, 4); var team = new List<Pawn>(); var races = (List<ThingDef>)Get(d, "races");
                for (int i = 0; i < n; i++) { Pawn p; if (who == "Animals" || who == "WildAnimals") { p = PawnGenerator.GeneratePawn(new PawnGenerationRequest((races.Count > 0 ? races[0].race.AnyPawnKind : null) ?? DefDatabase<PawnKindDef>.GetNamed("Wolf_Timber"), who == "Animals" ? Faction.OfPlayer : null, forceGenerateNewPawn: true, fixedBiologicalAge: 4f)); GenSpawn.Spawn(p, At(4 + i, 3), map); }
                    else if (who == "Mechs") { p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(races.Count > 0 ? races[0].race.AnyPawnKind : DefDatabase<PawnKindDef>.GetNamedSilentFail("Mech_Lifter") ?? DefDatabase<PawnKindDef>.GetNamed("Mech_Lancer"), Faction.OfPlayer)); GenSpawn.Spawn(p, At(4 + i, 3), map); } else if (who == "Children" && ModsConfig.BiotechActive) { p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, fixedBiologicalAge: 8f, fixedChronologicalAge: 8f, developmentalStages: DevelopmentalStage.Child)); GenSpawn.Spawn(p, At(4 + i, 3), map); }
                    else { p = Person(At(4 + i, 3), who == "Enemies"); if (who == "Prisoners") p.guest.SetGuestStatus(Faction.OfPlayer, GuestStatus.Prisoner); if (who == "Slaves") p.guest.SetGuestStatus(Faction.OfPlayer, GuestStatus.Slave); if (who == "Visitors") p.SetFaction(Find.FactionManager.AllFactionsListForReading.First(f => !f.IsPlayer && f.def.humanlikeFaction && !f.HostileTo(Faction.OfPlayer) && !f.Hidden)); }
                    foreach (var h in p.health.hediffSet.hediffs.Where(h => h.def.isBad).ToList()) p.health.RemoveHediff(h); if (p.drafter != null) p.drafter.Drafted = false; if (p.needs?.food != null) p.needs.food.CurLevel = p.needs.food.MaxLevel * 0.8f; if (p.needs?.rest != null) p.needs.rest.CurLevel = 1f; p.jobs.EndCurrentJob(JobCondition.InterruptForced); team.Add(p); made.Add(p); }
                // what it needs around: things, buildings, dirt, fires, plants, wounded, somebody to go to
                var home = map.zoneManager; var store = new Zone_Stockpile(StorageSettingsPreset.DefaultStockpile, home); home.RegisterZone(store); for (int x = 0; x < 3; x++) for (int z = 0; z < 2; z++) store.AddCell(At(16 + x, 6 + z)); store.settings.filter.SetAllowAll(null); int b = 0, it = 0; Pawn friend = null;
                foreach (var s in steps)
                {
                    string kind = Get(s, "kind").ToString(), place = Get(s, "place").ToString(), pers = Get(s, "person").ToString(); var things = (List<ThingDef>)Get(s, "things"); var cat = (ThingCategoryDef)Get(s, "category"); int count = (int)Get(s, "count");
                    if (kind == "Take") { if (cat != null && cat.defName.StartsWith("Corpses")) { var a = PawnGenerator.GeneratePawn(PawnKindDef.Named("Hare")); GenSpawn.Spawn(a, At(9, 1), map); a.Kill(null); } else { var td = things.FirstOrDefault() ?? (cat == null ? ThingDefOf.WoodLog : cat.defName == "Foods" ? D("Pemmican") : cat.defName == "FoodMeals" ? ThingDefOf.MealSimple : cat.DescendantThingDefs.First(q => q.BaseMarketValue > 0.1f || cat.defName == "Chunks")); if (it < 2) for (int q = 0; q < (count == 1 ? Math.Max(1, n) : 1); q++) Drop(td, Math.Max(1, count), At(9 + it++ * 2, 1)); } }
                    if ((kind == "Go" || kind == "PutDown") && place == "Thing" && b < 2) Drop(things[0], 1, At(12 + b++ * 3, 4)); if (kind == "Clean") for (int i = 0; i < 6; i++) FilthMaker.TryMakeFilth(At(7 + i, 2), map, ThingDefOf.Filth_Dirt); if (kind == "PutOut") { var w = Drop(ThingDefOf.WoodLog, 75, At(11, 3)); FireUtility.TryStartFireIn(w.Position, map, 0.5f, null); } if (kind == "Repair") { var w = Drop(ThingDefOf.Door, 1, At(11, 3)); w.HitPoints = w.MaxHitPoints - 30; map.listerBuildingsRepairable.Notify_BuildingTookDamage((Building)w); }
                    if (kind == "Harvest") { var z = new Zone_Growing(home); home.RegisterZone(z); for (int i = 0; i < 4; i++) { var c = At(8 + i, 4); map.terrainGrid.SetTerrain(c, TerrainDefOf.Soil); z.AddCell(c); var q = (Plant)GenSpawn.Spawn(D("Plant_Potato"), c, map); q.Growth = 1f; } } if (kind == "Go" && place == "Water") foreach (var c in new[] { At(14, 0), At(15, 0), At(14, 1), At(15, 1) }) map.terrainGrid.SetTerrain(c, TerrainDefOf.WaterShallow);
                    if (kind == "Tend") { var p = Person(At(10, 5), false); p.drafter.Drafted = false; Still(p); p.TakeDamage(new DamageInfo(DamageDefOf.Cut, 8f)); made.Add(p); } if (kind == "Attack") { Pawn p; if (pers == "WildAnimal") { p = PawnGenerator.GeneratePawn(PawnKindDef.Named("Hare")); GenSpawn.Spawn(p, At(14, 3), map); } else { p = Person(At(12, 3), true); Still(p); p.equipment?.DestroyAllEquipment(); } made.Add(p); }
                    if ((place == "Person" || kind == "Give" || kind == "Talk") && pers != "Group" && friend == null) { friend = pers == "Animal" ? PawnGenerator.GeneratePawn(PawnKindDef.Named("Cow"), Faction.OfPlayer) : null; if (friend != null) GenSpawn.Spawn(friend, At(12, 6), map); else { friend = Person(At(12, 6), false); friend.drafter.Drafted = false; Still(friend); if (pers == "Lover") team[0].relations.AddDirectRelation(PawnRelationDefOf.Lover, friend); if (pers == "Friend") { for (int i = 0; i < 8; i++) { team[0].needs.mood?.thoughts.memories.TryGainMemory(ThoughtDef.Named("RescuedMe"), friend); team[0].needs.mood?.thoughts.memories.TryGainMemory(ThoughtDef.Named("KindWords"), friend); } } if (pers == "Prisoner") friend.guest.SetGuestStatus(Faction.OfPlayer, GuestStatus.Prisoner); if (pers == "Patient") HealthUtility.DamageUntilDowned(friend, false); if (pers == "Child") { } } made.Add(friend); }
                }
                map.areaManager.Home[At(0, 0)] = true; yield return 2; var lead = team[0]; r.log.Add(k + "who can = " + team.Count(p => (bool)S("Fits", p, d)) + " of " + team.Count + " (" + lead.KindLabel + ")"); foreach (var p in team.Where(p => !(bool)S("Free", p, Get(d, "when"), true))) r.log.Add(k + "NOT FREE = " + p.LabelShort + " " + p.CurJobDef?.defName);
                if (lead.Faction == Faction.OfPlayer) { var ctx = new FloatMenuContext(new List<Pawn> { lead }, lead.DrawPos, map); var prov = (FloatMenuOptionProvider)Activator.CreateInstance(GenTypes.AllTypes.First(t => t.Name == "FloatMenuOptionProvider_StudioRoutine" && t.Namespace == A.Namespace)); r.log.Add(k + "right click = " + string.Join(" | ", prov.GetOptionsFor(lead, ctx).Where(o => o.Label.Contains(d.label)).Select(o => o.Label + (o.Disabled ? " DISABLED" : "")))); }
                Put(d, "conditions", Activator.CreateInstance(Get(d, "conditions").GetType())); foreach (var p in team) { if (p.timetable != null) for (int h = 0; h < 24; h++) p.timetable.SetAssignment(h, TimeAssignmentDefOf.Anything); p.jobs.EndCurrentJob(JobCondition.InterruptForced); p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait), JobCondition.InterruptForced); }
                bool on = (bool)S("Begin", d, lead, true); if (!on) { r.log.Add(k + "they start = NO (worth it: " + S("Worth", lead, d) + ")"); } else
                {
                    object Drv(Pawn p) => p.jobs?.curDriver is JobDriver j && j.GetType().Name == "JobDriver_StudioRoutine" ? j : null; r.log.Add(k + "they start = yes"); r.log.Add(k + "together = " + team.Count(p => Drv(p) != null)); var seen = new List<string>(); int last = -1, wait = 0; bool gone = false; string say = lead.GetJobReport(); look(At(11, 3).ToVector3Shifted(), 8f);
                    for (; wait < 700; wait++) { var j = Drv(lead); if (!lead.Spawned) { gone = true; break; } if (j == null) break; int st = (int)Get(j, "step"); if (st != last && st < steps.Count) { last = st; seen.Add((st + 1) + " " + Get(steps[st], "kind") + " at " + wait * 10); } if (photo && st >= 1 && wait > 12 && (bool)Get(j, "begun")) { yield return Photo; photo = false; } yield return 10; } if (wait >= 700) seen.Add("STILL GOING after 7000: " + lead.CurJobDef?.defName);
                    r.log.Add(k + "the steps = " + string.Join(", ", seen)); r.log.Add(k + "it says = " + say); r.log.Add(k + "it ended = " + (last + 1 == steps.Count ? "at the last step" : "AT STEP " + (last + 1) + " OF " + steps.Count) + (gone ? ", and left the map with " + (lead.carryTracker?.CarriedThing?.LabelCap ?? string.Join("+", lead.inventory.innerContainer.Select(t => t.LabelCap))) : ""));
                    var mem = (ThoughtDef)Get(d, "memory"); if (mem != null) r.log.Add(k + "memory = " + (lead.needs?.mood?.thoughts.memories.Memories.Any(m => m.def == mem) == true ? "yes" : "NO")); var left = map.listerThings.AllThings.Where(t => !before.Contains(t) && (t.def.EverHaulable || t is Filth || t is Fire) && !(t is Pawn)).Select(t => t.LabelCap + " " + (t.Position - rect.Min).x + "," + (t.Position.z - rect.CenterCell.z) + (t.IsInAnyStorage() ? " stored" : "")).Distinct().Take(8); r.log.Add(k + "things = " + string.Join(" | ", left)); if (friend != null) r.log.Add(k + "the other has = " + string.Join("+", friend.inventory.innerContainer.Select(t => t.LabelCap))); foreach (var w in made.OfType<Pawn>().Where(p => !team.Contains(p) && p != friend)) r.log.Add(k + "the one they were for = " + (w.Dead ? "dead" : w.Downed ? "down" : w.health.HasHediffsNeedingTend() ? "WOUNDED" : "well"));
                }
                if (alone && on && lead.Spawned && !lead.Downed && (bool)S("Worth", lead, d)) { alone = false; var bf = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic; ((System.Collections.IDictionary)It.GetType().GetField("when", bf).GetValue(It)).Clear(); foreach (var p in team) { p.jobs.EndCurrentJob(JobCondition.InterruptForced); p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait), JobCondition.InterruptForced); } var old = Get(d, "everyHours"); Put(d, "auto", true); Put(d, "everyHours", 0f); It.GetType().GetField("defs", bf).SetValue(It, null); bool did = false; for (int i = 0; i < 40 && !did; i++) { yield return 10; did = team.Any(p => p.jobs?.curDriver?.GetType().Name == "JobDriver_StudioRoutine"); } r.log.Add(k + "by itself = " + (did ? "yes" : "NO, " + lead.CurJobDef?.defName)); Put(d, "auto", false); Put(d, "everyHours", old); It.GetType().GetField("defs", bf).SetValue(It, null); }
                store.Delete(); foreach (var z in home.AllZones.OfType<Zone_Growing>().ToList()) z.Delete(); foreach (var t in made) if (!t.Destroyed) { if (t is Pawn p && p.Dead) p.Corpse?.Destroy(); else if (t is Pawn q && !q.Spawned) { } else t.Destroy(); } foreach (var t in map.listerThings.AllThings.Where(t => !before.Contains(t) && t.def.destroyable && !(t is Pawn)).ToList()) if (!t.Destroyed) t.Destroy(); yield return 3;
            }
            After(r, log, null);
        }
        static IEnumerable<int> SchoolTrial(string name, Report r)
        {
            r.how = "school"; var inv = CultureInfo.InvariantCulture; var log = Now(); var A = GenTypes.AllTypes.First(t => t.Name == "StudioSchool"); const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.Public; object S(string m, params object[] a) => A.GetMethod(m, F).Invoke(null, a); object M(object o, string m, params object[] a) => o.GetType().GetMethod(m).Invoke(o, a);
            var G = GenTypes.AllTypes.First(t => t.Name == "GameComponent_StudioSchool"); object game = G.GetProperty("It").GetValue(null); float Part(Pawn p, Def l) => (float)G.GetMethod("Part").Invoke(null, new object[] { p, l }); bool Knows(Pawn p, Def l) => (bool)G.GetMethod("Knows").Invoke(null, new object[] { p, l }); var lt = GenTypes.AllTypes.First(t => t.Name == "StudioLessonDef" && t.Namespace == A.Namespace);
            var lessons = GenDefDatabase.GetAllDefsInDatabaseForDef(lt).ToList(); var places = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.comps != null && d.comps.Any(c => c.GetType().Name == "CompProperties_StudioSchool")).ToList(); r.log.Add("lessons = " + string.Join(", ", lessons.Select(l => l.defName))); r.log.Add("places = " + string.Join(", ", places.Select(l => l.defName)));
            void Free(Pawn p) { p.drafter.Drafted = false; p.needs.food.CurLevel = 1f; p.needs.rest.CurLevel = 1f; if (p.needs.joy != null) p.needs.joy.CurLevel = 1f; foreach (var h in p.health.hediffSet.hediffs.Where(h => h.def.isBad).ToList()) p.health.RemoveHediff(h); }
            var master = Person(At(3, 4), false); master.story.traits.allTraits.Clear(); foreach (var k in master.skills.skills) k.Level = 15; Free(master); var pupils = new List<Pawn>(); for (int i = 0; i < 3; i++) { var p = Person(At(4 + i, 6), false); p.story.traits.allTraits.Clear(); foreach (var k in p.skills.skills) { k.Level = 2; k.passion = Passion.None; } p.ageTracker.AgeBiologicalTicks = 25L * 3600000L; Free(p); pupils.Add(p); }
            Pawn child = null; if (ModsConfig.BiotechActive) { child = PawnGenerator.GeneratePawn(new PawnGenerationRequest(PawnKindDefOf.Colonist, Faction.OfPlayer, fixedBiologicalAge: 8f, fixedChronologicalAge: 8f, developmentalStages: DevelopmentalStage.Child)); GenSpawn.Spawn(child, At(7, 6), map); child.story.traits.allTraits.Clear(); foreach (var h in child.health.hediffSet.hediffs.ToList()) child.health.RemoveHediff(h); }
            foreach (var pd in places)
            {
                var b = (ThingWithComps)ThingMaker.MakeThing(pd); b.SetFactionDirect(Faction.OfPlayer); for (int x = 5; x < 13; x++) for (int z = 1; z < 10; z++) foreach (var t in At(x, z).GetThingList(map).Where(t => t.def.destroyable && !(t is Pawn)).ToList()) t.Destroy(); GenSpawn.Spawn(b, At(9, 8), map, Rot4.South); var c = Of(b, "CompStudioSchool"); var pw = b.TryGetComp<CompPowerTrader>(); if (pw != null) { pw.PowerOn = true; } r.log.Add(pd.defName + " it says = " + c.CompInspectStringExtra()); r.log.Add(pd.defName + " its buttons = " + string.Join(" | ", c.CompGetGizmosExtra().OfType<Command>().Select(g => g.defaultLabel))); Put(c, "auto", false); look(At(9, 5).ToVector3Shifted(), 5f); bool first = true;
                foreach (var l in lessons.Where(l => !(bool)Get(l, "apprentice")))
                {
                    if (pupils.All(p => Knows(p, l)) && (child == null || Knows(child, l))) { r.log.Add(pd.defName + " " + l.defName + " = known already"); continue; }
                    foreach (var p in pupils.Concat(new[] { master })) { Free(p); p.jobs.EndCurrentJob(JobCondition.InterruptForced); } if (pw != null) pw.PowerOn = true; string who = (Get(l, "who")).ToString(); if (who == "Prisoners") { r.log.Add(pd.defName + " " + l.defName + " = for prisoners"); continue; }
                    var sk = (SkillDef)Get(l, "skill"); bool on = (bool)M(c, "Start", l, true); if (!on) { r.log.Add(pd.defName + " " + l.defName + " = NOBODY COMES" + (pw != null ? " (power " + pw.PowerOn + ")" : "")); continue; } var list = ((System.Collections.IEnumerable)Get(c, "pupils")).Cast<Pawn>().ToList(); var teacher = (Pawn)Get(c, "teacher"); var a = list[0]; int wait = 0; for (; wait < 40 && !(list.Any(p => Part(p, l) > 0f)); wait++) { if (pw != null) pw.PowerOn = true; yield return 30; }
                    float Xp(Pawn p) => sk == null ? 0f : p.skills.GetSkill(sk).XpTotalEarned + p.skills.GetSkill(sk).xpSinceLastLevel; float x0 = Xp(a); float p0 = Part(a, l); for (int i = 0; i < 10; i++) { if (pw != null) pw.PowerOn = true; yield return 50; } float per = (Part(a, l) - p0) * (float)Get(l, "hours") * 5f; r.log.Add(pd.defName + " " + l.defName + " = " + list.Count + " learn, " + (teacher == null ? "nobody teaches" : teacher == master ? "the best teaches" : "SOMEBODY ELSE TEACHES") + ", an hour is worth " + per.ToString("0.00", inv) + ", " + ((Xp(a) - x0) * 5f).ToString("0", inv) + " xp; one of them: " + a.GetJobReport());
                    if (first) { foreach (var p in list.Concat(new[] { teacher })) p?.Drawer.tweener.ResetTweenedPosToRoot(); yield return 2; yield return Photo; first = false; } r.log.Add(pd.defName + " " + l.defName + " in class = " + c.CompInspectStringExtra());
                    foreach (var p in list) { M(game, "Add", p, l, Mathf.Max(0f, 0.985f - Part(p, l)), b); } int lv = sk == null ? 0 : a.skills.GetSkill(sk).Level; for (int i = 0; i < 40 && !list.All(p => Knows(p, l)); i++) { if (pw != null) pw.PowerOn = true; yield return 60; }
                    r.log.Add(pd.defName + " " + l.defName + " at the end = " + list.Count(p => Knows(p, l)) + " of " + list.Count + " know it; " + (sk == null ? "" : sk.defName + " " + lv + " to " + a.skills.GetSkill(sk).Level + " passion " + a.skills.GetSkill(sk).passion) + "; traits " + string.Join(" ", a.story.traits.allTraits.Select(t => t.def.defName + t.Degree)) + "; body " + string.Join(" ", a.health.hediffSet.hediffs.Select(h => h.def.defName)) + "; memories " + string.Join(" ", a.needs.mood.thoughts.memories.Memories.Select(m => m.def.defName).Distinct()));
                    yield return 70; r.log.Add(pd.defName + " " + l.defName + " after = " + ((bool)Get(c, "On") ? "THE CLASS GOES ON" : "the class is over") + ", " + a.LabelShort + " does " + (a.CurJobDef?.defName ?? "nothing")); if ((bool)Get(c, "On")) M(c, "Stop");
                }
                // by itself, at its hour
                var again = lessons.FirstOrDefault(l => !(bool)Get(l, "apprentice") && Get(l, "who").ToString() == "Anyone" && Get(l, "after") == null); if (again != null) { var part = (System.Collections.IDictionary)Get(game, "part"); foreach (var p in pupils) part.Remove(p.ThingID + "|" + again.defName); foreach (var p in pupils.Concat(new[] { master })) { Free(p); if (p.timetable != null) for (int h = 0; h < 24; h++) p.timetable.SetAssignment(h, TimeAssignmentDefOf.Anything); p.jobs.EndCurrentJob(JobCondition.InterruptForced); } int now = GenLocalDate.HourOfDay(map); Put(c, "start", now); Put(c, "end", Math.Min(24, now + 2)); Put(c, "auto", true); Put(c, "lastDay", -1); for (int i = 0; i < 6 && !(bool)Get(c, "On"); i++) { if (pw != null) pw.PowerOn = true; yield return 60; } r.log.Add(pd.defName + " by itself at its hour = " + ((bool)Get(c, "On") ? "yes" : "NO")); master.drafter.Drafted = true; yield return 130; if (Get(c, "teacher") != null || pw == null) r.log.Add(pd.defName + " the teacher is called to fight = " + ((bool)Get(c, "On") ? "THE CLASS GOES ON" : "the class ends")); master.drafter.Drafted = false; M(c, "Stop"); }
                b.Destroy(); yield return 5;
            }
            foreach (var l in lessons.Where(l => Get(l, "who").ToString() == "Prisoners")) { var p = Person(At(12, 2), true); p.guest.SetGuestStatus(Faction.OfPlayer, GuestStatus.Prisoner); r.log.Add("a prisoner can learn " + l.defName + " = " + ((bool)S("CanLearn", p, l) && !(bool)S("CanLearn", pupils[0], l) ? "yes, and the others not" : "NO")); p.Destroy(); }
            if (child != null) r.log.Add("a child knows = " + string.Join(", ", lessons.Where(l => Knows(child, l)).Select(l => l.defName)));
            // the apprentice: somebody who builds, and somebody who looks at it
            foreach (var l in lessons.Where(l => (bool)Get(l, "apprentice") && ((Def)Get(l, "skill")).defName == "Construction"))
            {
                var p = pupils[0]; foreach (var q in new[] { p, master }) { Free(q); q.jobs.EndCurrentJob(JobCondition.InterruptForced); } master.Position = At(8, 3); p.Position = At(4, 6); var opt = new FloatMenuContext(new List<Pawn> { p }, master.DrawPos, map); var prov = (FloatMenuOptionProvider)Activator.CreateInstance(GenTypes.AllTypes.First(t => t.Name == "FloatMenuOptionProvider_StudioApprentice" && t.Namespace == A.Namespace)); r.log.Add("right click on the master = " + string.Join(" | ", prov.GetOptionsFor(master, opt).Select(o => o.Label))); M(game, "SetApprentice", p, master, l);
                var door = ThingDefOf.Door; var fr = (Frame)ThingMaker.MakeThing(door.frameDef, ThingDefOf.BlocksGranite); fr.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(fr, At(9, 3), map); var stone = ThingMaker.MakeThing(ThingDefOf.BlocksGranite); stone.stackCount = door.costStuffCount; fr.resourceContainer.TryAdd(stone); master.jobs.StartJob(JobMaker.MakeJob(JobDefOf.FinishFrame, fr), JobCondition.InterruptForced); yield return 60; p.jobs.EndCurrentJob(JobCondition.InterruptForced); bool with = false; for (int i = 0; i < 30 && !(with = Part(p, l) > 0.002f); i++) yield return 30; look(At(8, 4).ToVector3Shifted(), 4f); foreach (var q in new[] { p, master }) q.Drawer.tweener.ResetTweenedPosToRoot(); yield return 5; yield return Photo;
                r.log.Add("the apprentice = " + (with ? "learns next to the master, " : "DOES NOT LEARN, NO: ") + p.GetJobReport() + " while the master does " + master.CurJobDef?.defName); M(game, "Add", p, l, Mathf.Max(0f, 0.995f - Part(p, l)), master); for (int i = 0; i < 40 && !Knows(p, l) && master.CurJobDef == JobDefOf.FinishFrame; i++) yield return 30; r.log.Add("the apprentice ends = " + (Knows(p, l) ? "knows it, passion " + p.skills.GetSkill(SkillDefOf.Construction).passion : "NO") + ", " + (M(game, "MasterOf", p) == null ? "free again" : "STILL AN APPRENTICE")); if (!fr.Destroyed) fr.Destroy(); foreach (var t in At(9, 3).GetThingList(map).Where(t => t.def == door).ToList()) t.Destroy();
            }
            foreach (var t in new[] { master, child }.Concat(pupils)) if (t != null && !t.Destroyed) t.Destroy(); After(r, log, null);
        }
        // the kitchen (makerkitchen.js): what meals taste of, what people make of them, the same again, different things, sauces near whoever cooks
        static IEnumerable<int> Kitchen(string name, Report r)
        {
            r.how = "kitchen"; var inv = CultureInfo.InvariantCulture; var log = Now(); var T = GenTypes.AllTypes.First(t => t.Name == "StudioKitchen"); object S(string m, params object[] a) => T.GetMethod(m, System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.Public).Invoke(null, a); var def = T.GetField("Def").GetValue(null); r.log.Add("the kitchen = " + ((Def)def).label + " with " + ((System.Collections.IList)Get(def, "tastes")).Count + " tastes");
            r.log.Add("meals that take part = " + DefDatabase<ThingDef>.AllDefsListForReading.Count(d => d.comps != null && d.comps.Any(c => c.GetType().Name == "CompProperties_StudioDish"))); ThingDef D(string n) => DefDatabase<ThingDef>.GetNamedSilentFail(n);
            Thing Meal(string kind, params string[] of) { var t = ThingMaker.MakeThing(D(kind)); foreach (var o in of) if (D(o) != null) t.TryGetComp<CompIngredients>().RegisterIngredient(D(o)); return t; } string Tastes(Thing t) => string.Join(" ", ((System.Collections.IEnumerable)Get(Of(t, "CompStudioDish"), "Tastes")).Cast<object>().Select(x => (string)Get(x, "id")));
            var sets = new[] { new[] { "Meat_Cow", "RawPotatoes" }, new[] { "RawBerries", "Milk" }, new[] { "RawRice" }, new[] { "InsectJelly", "Meat_Cow" }, new[] { "RawCorn", "RawBerries" }, new[] { "RawAgave" } }; int at = 0; foreach (var s in sets) { var t = Meal(at % 2 == 0 ? "MealFine" : "MealSimple", s); GenSpawn.Spawn(t, At(7 + at % 3 * 2, 1 + at / 3 * 2), map); r.log.Add("dish " + string.Join("+", s) + " = " + Tastes(t)); at++; }
            var stove = ThingMaker.MakeThing(D("FueledStove"), null); stove.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(stove, At(9, 7), map, Rot4.South); var man = Person(At(9, 5), false); man.drafter.Drafted = false; Still(man); man.skills.GetSkill(SkillDefOf.Cooking).Level = 12;
            // cooked for real by the game's own steps
            var sauces = ((System.Collections.IEnumerable)T.GetProperty("Sauces").GetValue(null)).Cast<ThingDef>().ToList(); var recipe = DefDatabase<RecipeDef>.GetNamed("CookMealSimple");
            string Cook(out Thing dish) { var a = ThingMaker.MakeThing(D("RawPotatoes")); a.stackCount = 5; var b = ThingMaker.MakeThing(D("Meat_Cow")); b.stackCount = 5; var l = GenRecipe.MakeRecipeProducts(recipe, man, new List<Thing> { a, b }, b, (IBillGiver)stove).ToList(); foreach (var x in l) x.Notify_RecipeProduced(man); dish = l[0]; return ((Def)Get(Of(l[0], "CompStudioDish"), "sauce"))?.defName ?? "none"; }
            foreach (var s in sauces)
            {
                var pile = ThingMaker.MakeThing(s); pile.stackCount = 20; GenSpawn.Spawn(pile, At(9, 5) + new IntVec3(30, 0, 0), map); string far = Cook(out var d0); pile.DeSpawn(); GenSpawn.Spawn(pile, At(6, 5), map); string near = Cook(out var d1); int left = pile.stackCount; Put(Of(pile, "CompStudioSauce"), "use", false); string off = Cook(out var d2); r.log.Add(s.defName + ": cooked far from it = " + far); r.log.Add(s.defName + ": cooked near the sauce = " + near + " (" + d1.LabelNoCount + ": " + Tastes(d1) + ")"); r.log.Add(s.defName + ": sauce left = " + left + " of 20"); r.log.Add(s.defName + ": with the button off = " + off);
                if (near != "none") { d1.stackCount = 3; var half = d1.SplitOff(1); r.log.Add(s.defName + ": a piece of it keeps the sauce = " + (Get(Of(half, "CompStudioDish"), "sauce") == Get(Of(d1, "CompStudioDish"), "sauce") && half.CanStackWith(d1) && !half.CanStackWith(d0) ? "yes" : "NO")); GenSpawn.Spawn(d1, At(13, 1 + sauces.IndexOf(s) * 2), map); } pile.Destroy(); yield return 2;
            }
            map.mapDrawer.WholeMapChanged((ulong)MapMeshFlagDefOf.Things); look(At(10, 3).ToVector3Shifted(), 5f); yield return 10; yield return Photo;
            // eating
            string Eats(Pawn p, Thing t) { p.needs.food.CurLevel = 0.1f; t.Ingested(p, 1f); var m = p.needs.mood.thoughts.memories.Memories.FirstOrDefault(x => x.GetType().Name == "Thought_StudioDish"); return m == null ? "nothing" : m.LabelCap + " " + m.MoodOffset().ToString("+0.#;-0.#;0", inv) + " [" + ((string)Get(m, "why")).Replace("\n", ";") + "]"; }
            string Kind(object taste) => taste == null ? "none" : (string)Get(taste, "id"); r.log.Add("likes = " + Kind(S("Likes", man)) + ", cannot stand " + Kind(S("Dislikes", man))); r.log.Add("they feel = " + Eats(man, Meal("MealFine", "Meat_Cow", "RawPotatoes"))); int b0 = (int)Get(def, "boredAfter"), v0 = (int)Get(def, "varied"); string last = ""; for (int i = 1; i < Math.Max(2, b0); i++) last = Eats(man, Meal("MealFine", "Meat_Cow", "RawPotatoes")); if (b0 > 0) r.log.Add("the same again = " + last);
            if (v0 > 1) { for (int i = 0; i < v0; i++) last = Eats(man, Meal(i % 2 == 0 ? "MealFine" : "MealSimple", sets[i % sets.Length])); r.log.Add("different things = " + last); }
            // somebody for whom it is the favourite, and somebody who cannot stand it
            var seen = new HashSet<string>(); for (int i = 0; i < 60 && seen.Count < 2; i++) { var p = Person(At(3, 3), false); foreach (var w in new[] { "Likes", "Dislikes" }) { string k = Kind(S(w, p)); if (seen.Contains(w) || !(k == "hearty" || k == "earthy")) continue; seen.Add(w); r.log.Add((w == "Likes" ? "their favourite" : "cannot stand") + " = " + k + ": " + Eats(p, Meal("MealFine", "Meat_Cow", "RawPotatoes"))); } p.Destroy(); }
            r.log.Add("it says = " + Of(map.listerThings.ThingsOfDef(D("MealFine")).First(), "CompStudioDish").CompInspectStringExtra().Replace("\n", " | ")); foreach (var t in map.listerThings.AllThings.Where(t => t.def.ingestible != null && !(t is Pawn) && !(t is Plant) && t.Position.InHorDistOf(At(9, 3), 9f)).ToList()) t.Destroy(); stove.Destroy(); man.Destroy(); After(r, log, null);
        }
        // seeds (makerfarm.js): without them nobody sows; the best go first; the plant has their strain, grows faster and gives them back; kept for seed; traders
        static IEnumerable<int> Seed(ThingDef d, Report r)
        {
            r.how = "seed"; var inv = CultureInfo.InvariantCulture; var log = Now(); var how = d.comps.First(c => c.GetType().Name == "CompProperties_StudioSeed"); var plant = (ThingDef)Get(how, "plant"); r.log.Add("it is of = " + plant.defName + "; the plant has the comp = " + (plant.comps.Any(c => c.GetType().Name == "CompProperties_StudioCrop") ? "yes" : "NO"));
            var soil = DefDatabase<TerrainDef>.GetNamed("SoilRich"); var cells = new List<IntVec3>(); for (int x = 0; x < 4; x++) for (int z = 0; z < 2; z++) { var c = At(9 + x, 1 + z); foreach (var t in c.GetThingList(map).Where(t => t.def.destroyable && !(t is Pawn)).ToList()) t.Destroy(); map.terrainGrid.SetTerrain(c, soil); cells.Add(c); } var field = new Zone_Growing(map.zoneManager); map.zoneManager.RegisterZone(field); foreach (var c in cells) field.AddCell(c); field.SetPlantDefToGrow(plant);
            var man = Person(At(5, 2), false); man.drafter.Drafted = false; Still(man); man.skills.GetSkill(SkillDefOf.Plants).Level = 14; man.workSettings?.EnableAndInitializeIfNotAlreadyInitialized(); var sow = (WorkGiver_Scanner)DefDatabase<WorkGiverDef>.GetNamed("GrowerSow").Worker; var stale = typeof(WorkGiver_Grower).GetField("wantedPlantDef", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public); Job JobFor() { stale?.SetValue(null, null); foreach (var c in sow.PotentialWorkCellsGlobal(man)) if (cells.Contains(c) && sow.HasJobOnCell(man, c)) return sow.JobOnCell(man, c); return null; }
            Thing Seeds(int n, int s, IntVec3 at) { var t = ThingMaker.MakeThing(d); t.stackCount = n; Put(Of(t, "CompStudioSeed"), "strain", s); GenSpawn.Spawn(t, at, map); return t; }
            yield return 130; var first = map.listerThings.ThingsOfDef(d).ToList(); r.log.Add("on the ground at the start = " + first.Sum(t => t.stackCount)); foreach (var t in first) t.Destroy(); int noon = GenLocalDate.HourInteger(map); if (noon < 11 || noon > 15) Find.TickManager.DebugSetTicksGame(Find.TickManager.TicksGame + (12 - noon + 24) % 24 * 2500); yield return 5; r.log.Add("warm enough = " + (PlantUtility.GrowthSeasonNow(cells[0], map, plant) ? "yes" : "NO") + " (" + cells[0].GetTemperature(map).ToString("0", inv) + " C)");
            r.log.Add("the work is = " + sow.GetType().Name); r.log.Add("without seeds = " + (JobFor() == null ? "nobody sows" : "SOMEBODY SOWS")); yield return 5; var plain = Seeds(30, 0, At(6, 1)); var good = Seeds(5, 3, At(4, 5)); r.log.Add("two strains in a pile = " + (plain.CanStackWith(good) ? "MIXED" : "apart") + "; label = " + good.LabelNoCount); var job = JobFor(); r.log.Add("with seeds = " + (job == null ? "NOBODY SOWS" : "they sow " + job.count + " squares with " + job.targetB.Thing.LabelNoCount));
            look(At(8, 2).ToVector3Shifted(), 6f); if (job != null) { man.jobs.StartJob(job, JobCondition.InterruptForced); int began = Find.TickManager.TicksGame, goal = job.count; for (int i = 0; i < 240 && !man.Downed && cells.Count(c => c.GetPlant(map)?.def == plant && c.GetPlant(map).Growth > 0f) < goal; i++) yield return 60; yield return 60; r.log.Add("it took = " + (Find.TickManager.TicksGame - began) + " ticks, now " + (man.CurJobDef?.defName ?? "nothing") + (man.Downed ? " DOWNED" : "") + ", work speed " + man.GetStatValue(StatDefOf.PlantWorkSpeed).ToString("0.00", inv)); man.jobs.StopAll(); }
            var up = cells.Select(c => c.GetPlant(map)).Where(p => p != null && p.def == plant).ToList(); r.log.Add("sown = " + up.Count + " with strains " + string.Join(" ", up.Select(p => Get(Of(p, "CompStudioCrop"), "strain")))); r.log.Add("seeds left = " + (good.Destroyed ? 0 : good.stackCount) + " good, " + plain.stackCount + " plain"); yield return 20; yield return Photo;
            // faster, and more of everything
            if (up.Count > 0)
            {
                var p = up[0]; var c = Of(p, "CompStudioCrop"); Put(c, "strain", 5); p.Growth = 0.3f; c.CompTickLong(); p.Growth = 0.4f; c.CompTickLong(); r.log.Add("grows = " + ((p.Growth - 0.3f) / 0.1f).ToString("0.00", inv) + " times"); foreach (var q in up) { q.Growth = 1f; Put(Of(q, "CompStudioCrop"), "strain", 5); } map.mapDrawer.WholeMapChanged((ulong)MapMeshFlagDefOf.Things); yield return 20; yield return Photo;
                foreach (var t in map.listerThings.ThingsOfDef(d).ToList()) t.Destroy(); int crop = 0, seeds = 0, k = 0; foreach (var q in up.Skip(1).ToList()) { var h = JobMaker.MakeJob(JobDefOf.Harvest, q); h.targetQueueA = new List<LocalTargetInfo> { q }; man.jobs.StartJob(h, JobCondition.InterruptForced); for (int i = 0; i < 60 && !q.Destroyed && q.Growth > 0.9f; i++) yield return 30; k++; } yield return 30;
                var harvested = plant.plant.harvestedThingDef; crop = harvested == null ? 0 : map.listerThings.ThingsOfDef(harvested).Sum(t => t.stackCount); var back = map.listerThings.ThingsOfDef(d).ToList(); seeds = back.Sum(t => t.stackCount) + (man.carryTracker.CarriedThing?.def == d ? man.carryTracker.CarriedThing.stackCount : 0); r.log.Add("harvest of " + k + " = " + crop + " and " + seeds + " seeds of strain " + string.Join(" ", back.Select(t => Get(Of(t, "CompStudioSeed"), "strain")).Distinct()) + " (each plant of the game gives " + plant.plant.harvestYield.ToString("0", inv) + ")");
                foreach (var t in back) t.Destroy(); c.GetType().GetMethod("Mark").Invoke(c, new object[] { true }); p.Growth = 1f; var pick = DefDatabase<WorkGiverDef>.AllDefsListForReading.First(w => w.giverClass.Name == "WorkGiver_StudioSeedPick").Worker as WorkGiver_Scanner; bool can = pick.HasJobOnThing(man, p); r.log.Add("kept for seed = " + (can ? "somebody cuts it" : "NOBODY CUTS IT")); if (can) { man.jobs.StartJob(pick.JobOnThing(man, p), JobCondition.InterruptForced); for (int i = 0; i < 60 && !p.Destroyed && p.Growth > 0.9f; i++) yield return 30; yield return 10; } r.log.Add("its seeds = " + map.listerThings.ThingsOfDef(d).Sum(t => t.stackCount));
            }
            var kinds = DefDatabase<TraderKindDef>.AllDefsListForReading.Where(k => k.stockGenerators.Any(g => g.GetType().Name == "StockGenerator_StudioSeeds" && g.HandlesThingDef(d))).ToList(); r.log.Add("sold by = " + kinds.Count + " kinds of trader"); if (kinds.Count > 0) { var g = kinds[0].stockGenerators.First(x => x.GetType().Name == "StockGenerator_StudioSeeds"); var l = g.GenerateThings(map.Tile).ToList(); r.log.Add("a trader brings = " + string.Join(", ", l.Select(t => t.LabelCap))); }
            var rec = DefDatabase<RecipeDef>.AllDefsListForReading.FirstOrDefault(x => x.ProducedThingDef == d); r.log.Add("bench = " + (rec == null ? "none" : rec.label + " at " + string.Join(", ", rec.AllRecipeUsers.Select(u => u.label)))); field.Delete(); foreach (var t in map.listerThings.ThingsOfDef(d).ToList()) t.Destroy(); foreach (var x in cells) x.GetPlant(map)?.Destroy(); man.Destroy(); After(r, log, null);
        }
        // a building where things age: filled by somebody, the time it takes, bad weather, no power, ready, the best, taken out
        static IEnumerable<int> Aging(ThingDef d, Report r)
        {
            r.how = "aging"; var inv = CultureInfo.InvariantCulture; var log = Now(); var b = (ThingWithComps)ThingMaker.MakeThing(d, d.MadeFromStuff ? GenStuff.DefaultStuffFor(d) : null); b.SetFactionDirect(Faction.OfPlayer); GenSpawn.Spawn(b, At(9), map, Rot4.South); b.TryGetComp<CompRefuelable>()?.Refuel(1000f); void On() { if (b.TryGetComp<CompPowerTrader>() is CompPowerTrader p) p.PowerOn = true; } On(); var c = Of(b, "CompStudioAging"); var ways = (System.Collections.IList)Get(Get(c, "Props"), "ways"); int cap = (int)Get(Get(c, "Props"), "capacity"); var go = c.GetType().GetMethod("Go");
            var man = Person(At(5, 2), false); man.drafter.Drafted = false; Still(man); WorkGiver_Scanner Giver(string n) => DefDatabase<WorkGiverDef>.AllDefsListForReading.First(w => w.giverClass.Name == n).Worker as WorkGiver_Scanner; var fill = Giver("WorkGiver_StudioAgingFill"); var take = Giver("WorkGiver_StudioAgingTake"); look(b.DrawPos, 4f); r.log.Add("ways = " + ways.Count + "; empty: a job = " + (fill.HasJobOnThing(man, b) ? "SOMEBODY FILLS IT" : "none"));
            for (int w = 0; w < ways.Count; w++)
            {
                Put(c, "way", w); var y = ways[w]; var from = (ThingDef)Get(y, "from") ?? DefDatabase<ThingDef>.AllDefsListForReading.First(t => t.category == ThingCategory.Item && !t.IsCorpse && (bool)y.GetType().GetMethod("Takes").Invoke(y, new object[] { t }) && t.stackLimit >= 25); var to = (ThingDef)Get(y, "to"); var best = (ThingDef)Get(y, "best"); float days = (float)Get(y, "days"); var temp = (FloatRange)Get(y, "temperature"); string id = "way " + w + " ";
                for (int n = 0; n < cap; n += from.stackLimit) { var t = ThingMaker.MakeThing(from); t.stackCount = Math.Min(from.stackLimit, cap - n); GenPlace.TryPlaceThing(t, At(6, 3), map, ThingPlaceMode.Near); } bool like = (bool)Get(c, "LikesIt"); r.log.Add(id + "here = " + b.AmbientTemperature.ToString("0", inv) + " C, it likes " + temp + ": " + (like ? "good" : "bad")); int before = (int)Get(c, "count"); if (like && !fill.HasJobOnThing(man, b)) r.log.Add(id + "NOBODY FILLS IT");
                On(); if (like) { for (int turn = 0; turn < 6 && (int)Get(c, "count") < cap; turn++) { On(); if (!fill.HasJobOnThing(man, b, true)) break; man.jobs.StartJob(fill.JobOnThing(man, b, true), JobCondition.InterruptForced); int had = (int)Get(c, "count"); for (int i = 0; i < 50 && (int)Get(c, "count") == had; i++) yield return 30; } r.log.Add(id + "filled = " + Get(c, "count") + " / " + cap + " of " + from.label); } else { Put(c, "count", cap); r.log.Add(id + "filled by hand"); }
                Put(c, "progress", 0f); On(); go.Invoke(c, new object[] { 30000 }); float half = (float)Get(c, "progress"); r.log.Add(id + "half a day = " + (half * days / 0.5f).ToString("0.00", inv) + " of what it should"); if (b.TryGetComp<CompPowerTrader>() is CompPowerTrader pw) { pw.PowerOn = false; go.Invoke(c, new object[] { 30000 }); r.log.Add(id + "without power = " + ((float)Get(c, "progress") > half + 0.0001f ? "IT GOES ON" : "it stops")); On(); } r.log.Add(id + "it says = " + c.CompInspectStringExtra().Replace("\n", " | ")); yield return 10; if (w == 0) yield return Photo;
                Put(c, "progress", 0.99999f); On(); go.Invoke(c, new object[] { 2500 }); r.log.Add(id + "ready = " + Get(c, "Ready")); if (best != null && like) { Put(c, "waitBest", true); r.log.Add(id + "waiting for the best: a job = " + (take.HasJobOnThing(man, b) ? "THEY TAKE IT" : "none")); Put(c, "extra", 1f); }
                var want = best != null && like ? best : to; int old = map.listerThings.ThingsOfDef(want).Sum(t => t.stackCount); r.log.Add(id + "a job to take it = " + (take.HasJobOnThing(man, b) ? "yes" : "NO")); if (take.HasJobOnThing(man, b)) { man.jobs.StartJob(take.JobOnThing(man, b), JobCondition.InterruptForced); for (int i = 0; i < 40 && (int)Get(c, "count") > 0; i++) yield return 30; yield return 20; }
                r.log.Add(id + "taken = " + (map.listerThings.ThingsOfDef(want).Sum(t => t.stackCount) + (man.carryTracker.CarriedThing?.def == want ? man.carryTracker.CarriedThing.stackCount : 0) - old) + " " + want.label + " (should be " + cap / (int)Get(y, "need") * (int)Get(y, "give") + "), left inside " + Get(c, "count")); r.log.Add(id + "they feel = " + string.Join(", ", man.needs.mood.thoughts.memories.Memories.Select(m => m.LabelCap.ToString()))); if (w == 0) { look(b.DrawPos, 4f); yield return 10; yield return Photo; }
                if (want.IsIngestible) { var bit = ThingMaker.MakeThing(want); bit.Ingested(man, 0.3f); r.log.Add(id + "eaten, they feel = " + string.Join(", ", man.needs.mood.thoughts.memories.Memories.Select(m => m.LabelCap.ToString()))); } man.jobs.StopAll(); if (man.carryTracker.CarriedThing != null) man.carryTracker.CarriedThing.Destroy(); foreach (var t in map.listerThings.ThingsOfDef(want).Concat(map.listerThings.ThingsOfDef(from)).ToList()) t.Destroy(); Put(c, "waitBest", false);
                if ((bool)Get(y, "spoils")) { Put(c, "count", cap); Put(c, "progress", 0.2f); var was = temp; Put(y, "temperature", new FloatRange(-200f, -190f)); go.Invoke(c, new object[] { 31000 }); int mid = (int)Get(c, "count"); go.Invoke(c, new object[] { 31000 }); r.log.Add(id + "bad weather = " + (mid == cap && (int)Get(c, "count") == 0 ? "lost after a day" : "STILL THERE")); Put(y, "temperature", was); }
            }
            b.Destroy(); man.Destroy(); After(r, log, null);
        }
        static IEnumerable<int> Works(ThingDef d, Report r)
        {
            r.how = "works"; var inv = CultureInfo.InvariantCulture; var all4 = new[] { Rot4.South, Rot4.East, Rot4.North, Rot4.West }; const System.Reflection.BindingFlags Any = System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.Instance;
            Thing New() { var t = ThingMaker.MakeThing(d); if (d.CanHaveFaction) t.SetFactionDirect(Faction.OfPlayer); return t; }
            void Ready(Thing t) { var f = t.TryGetComp<CompRefuelable>(); if (f != null && f.Fuel < f.Props.fuelCapacity * 0.5f) f.Refuel(f.Props.fuelCapacity); var p = t.TryGetComp<CompPowerTrader>(); if (p != null && !p.PowerOn) p.PowerOn = true; }
            void Seen(Before b) { After(r, b, null); }
            if (d.building?.turretGunDef != null)
            {
                var t = (Building_Turret)New(); GenSpawn.Spawn(t, At(12), map); Ready(t); var b = Now(); look(At(17).ToVector3Shifted(), 7f);
                if (t.TryGetComp<CompMannable>() != null) { var m = Person(t.InteractionCell, false); m.drafter.Drafted = false; m.jobs.StartJob(JobMaker.MakeJob(JobDefOf.ManTurret, t), JobCondition.InterruptForced); }
                var foes = new List<Pawn>(); for (int i = 0; i < 3; i++) foes.Add(Person(At(24, i * 2 - 2), true)); b = Now(); var gun = d.building.turretGunDef.Verbs[0];
                for (int i = 0; i < 60; i++) { Ready(t); foreach (var p in foes.Where(x => x.Spawned && !x.Downed && !x.Dead && x.CurJobDef != JobDefOf.Wait && !x.InMentalState)) Still(p); yield return 30; if (i == 5) yield return Photo; if (foes.Sum(Wounds) > 20f && i > 20) break; }
                r.damage = foes.Sum(Wounds); r.hits = foes.Count(p => Wounds(p) > 0.5f); r.self.Add("range " + gun.range.ToString(inv) + ", hp " + t.MaxHitPoints + (t.TryGetComp<CompRefuelable>() is CompRefuelable fu ? ", ammo " + fu.Fuel.ToString("0", inv) + "/" + fu.Props.fuelCapacity.ToString("0", inv) : "")); Seen(b);
                bool boom = t.TryGetComp<CompExplosive>() != null; b = Now(); t.TakeDamage(new DamageInfo(DamageDefOf.Bomb, 99999f)); yield return 300; r.note = "broken: " + t.Destroyed + (boom ? ", explodes" : ""); foreach (var m in Log.Messages.Where(x => !b.log.Contains(x) && x.type == LogMessageType.Error)) r.errors.Add(m.text.Substring(0, Math.Min(300, m.text.Length))); yield break;
            }
            if (d.IsApparel)
            {
                for (int i = 0; i < 4; i++) { var p = Person(At(5 + i * 7), false); p.apparel.Wear((Apparel)New(), false); Ready(p.apparel.WornApparel[0]); p.Rotation = all4[i]; }
                look(At(15).ToVector3Shifted(), 9.5f); yield return 10; for (int i = 0; i < 4; i++) cast[i].Rotation = all4[i]; yield return Photo; var who = cast[1]; var v = who.apparel.WornApparel[0];
                r.self.Add("speed " + who.GetStatValue(StatDefOf.MoveSpeed).ToString("0.0#", inv) + ", carries " + MassUtility.Capacity(who).ToString("0", inv) + ", fuel " + (v.TryGetComp<CompRefuelable>()?.Fuel.ToString("0", inv) ?? "none")); foreach (var p in cast.Where(x => x != who).ToList()) { p.Destroy(); cast.Remove(p); }
                // a short drive
                var from = who.Position; float had = v.TryGetComp<CompRefuelable>()?.Fuel ?? 0f; who.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Goto, At(30)), JobCondition.InterruptForced); int n = 0; while (n < 40 && who.Position != At(30)) { n++; yield return 15; } r.self.Add("drove " + from.DistanceTo(who.Position).ToString("0", inv) + " cells in " + n * 15 + " ticks, used " + (had - (v.TryGetComp<CompRefuelable>()?.Fuel ?? 0f)).ToString("0.00", inv));
                var order = v.GetType().GetMethod("OrderFire", Any); object ext = d.modExtensions?.FirstOrDefault(z => z.GetType().Name == "ModExtension_StudioVehicle"); bool mortar = (bool)ext.GetType().GetField("mortar").GetValue(ext); if (ext.GetType().GetField("gun").GetValue(ext) == null && !mortar) yield break;
                if (mortar) who.inventory.innerContainer.TryAdd(With(ThingDef.Named("Shell_HighExplosive"), 10)); Still(who); var foes = new List<Pawn>(); for (int i = 0; i < 3; i++) foes.Add(Person(At(16, i * 2 - 2), true)); var b = Now(); order.Invoke(v, new object[] { (LocalTargetInfo)foes[1] });
                for (int i = 0; i < 60; i++) { Ready(v); foreach (var p in foes.Where(x => x.Spawned && !x.Downed && !x.Dead && x.CurJobDef != JobDefOf.Wait && !x.InMentalState)) Still(p); yield return 30; if (foes.Sum(Wounds) > 15f && i > 10) break; }
                r.damage = foes.Sum(Wounds); r.hits = foes.Count(p => Wounds(p) > 0.5f); Seen(b); yield break;
            }
            // ---- a machine: its four sides, then its work
            for (int i = 0; i < 4; i++) { var t = New(); GenSpawn.Spawn(t, At(6 + i * 6), map, all4[i]); Ready(t); }
            look(At(15).ToVector3Shifted(), 8.5f); yield return 30; yield return Photo; var main = At(6).GetFirstThing(map, d); for (int i = 1; i < 4; i++) At(6 + i * 6).GetFirstThing(map, d)?.Destroy(); var log = Now(); var had2 = Floor();
            var pow = main.TryGetComp<CompPowerTrader>(); if (pow != null) r.self.Add("power " + pow.PowerOutput.ToString("0", inv)); if (main.TryGetComp<CompRefuelable>() is CompRefuelable rf) r.self.Add("fuel " + rf.Fuel.ToString("0.0", inv) + "/" + rf.Props.fuelCapacity.ToString("0", inv)); if (main.TryGetComp<CompGlower>() is CompGlower gl) r.self.Add("light " + gl.Props.glowRadius.ToString("0.#", inv) + (gl.Props.overlightRadius > 0f ? " for plants " + gl.Props.overlightRadius.ToString("0.#", inv) : ""));
            WorkGiver_Scanner by = null; object made = ((ThingWithComps)main).AllComps.FirstOrDefault(c => c.GetType().Name == "CompStudioMachine");
            if (main is Building_WorkTable tab)
            {
                var rec = d.AllRecipes.First(); rec.workAmount = 300f; tab.billStack.AddBill(rec.MakeNewBill()); int k = 0; foreach (var ing in rec.ingredients) { var what = ing.filter.AllowedThingDefs.OrderBy(x => x.defName).First(); int left2 = ing.CountRequiredOfFor(what, rec); while (left2 > 0) { int q = Mathf.Min(left2, what.stackLimit); GenPlace.TryPlaceThing(With(what, q), At(10, -3 + 2 * k++), map, ThingPlaceMode.Near); left2 -= q; } }
                by = DefDatabase<WorkGiverDef>.AllDefsListForReading.First(w => w.fixedBillGiverDefs != null && w.fixedBillGiverDefs.Contains(d)).Worker as WorkGiver_Scanner; had2 = Floor();
            }
            else if (made != null) { var pr = made.GetType().BaseType.GetField("props").GetValue(made); var fw = pr.GetType().GetField("work"); fw.SetValue(pr, Convert.ChangeType(200, fw.FieldType)); by = DefDatabase<WorkGiverDef>.AllDefsListForReading.First(w => w.giverClass.Name == "WorkGiver_StudioMachine").Worker as WorkGiver_Scanner; }
            if (by != null)
            {
                var p = Person(At(10, 3), false); p.drafter.Drafted = false; yield return 2; Ready(main); var job = by.JobOnThing(p, main, true); if (job == null) { r.errors.Add("nobody can work at it: " + JobFailReason.Reason); yield break; }
                p.jobs.StartJob(job, JobCondition.InterruptForced); string got = null; for (int i = 0; i < 60 && got == null; i++) { Ready(main); yield return 60; got = More(had2); if (p.CurJob?.def != job.def && got == null && i > 3) { var j2 = by.JobOnThing(p, main, true); if (j2 != null) p.jobs.StartJob(j2, JobCondition.InterruptForced); } } r.ground.Add("works: " + (got ?? "nothing"));
            }
            if (((ThingWithComps)main).GetComp<CompSpawner>() is CompSpawner sp) { sp.TryDoSpawn(); r.ground.Add("alone: " + (More(had2) ?? "nothing")); }
            if (((ThingWithComps)main).AllComps.Any(c => c is CompHeatPusher || c is CompTempControl))
            {
                var room = CellRect.CenteredOn(At(34), 3); foreach (var c in room.EdgeCells) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel), c, map); foreach (var c in room) map.roofGrid.SetRoof(c, RoofDefOf.RoofConstructed); var t = New(); GenSpawn.Spawn(t, At(34), map); Ready(t); yield return 5; if (t.TryGetComp<CompTempControl>() is CompTempControl tc) tc.targetTemperature = At(35, 1).GetTemperature(map) + 15f; float t0 = At(35, 1).GetTemperature(map); for (int i = 0; i < 50; i++) { Ready(t); yield return 50; } r.self.Add("temperature " + t0.ToString("0.0", inv) + " > " + At(35, 1).GetTemperature(map).ToString("0.0", inv));
            }
            Seen(log);
        }
        static IEnumerable<int> Beast(ThingDef race, Report r)
        {
            r.how = "beast"; var inv = CultureInfo.InvariantCulture; var rots = new[] { Rot4.South, Rot4.East, Rot4.North, Rot4.West };
            for (int i = 0; i < 5; i++) { var p = Animal(race, At(12 + i * 3), i == 1 ? Gender.Male : Gender.Female, i < 4); p.Rotation = i < 4 ? rots[i] : Rot4.East; if (race.race.packAnimal && i < 3) p.inventory.innerContainer.TryAdd(With(ThingDefOf.Steel, 20)); }
            var man = Person(At(9), false); look(At(17).ToVector3Shifted(), Mathf.Clamp(5f + race.race.baseBodySize, 6f, 9f)); yield return 2; for (int i = 0; i < 5; i++) cast[i].Rotation = i < 4 ? rots[i] : Rot4.East; yield return Photo;
            var a = cast[0]; r.self.Add("speed " + a.GetStatValue(StatDefOf.MoveSpeed).ToString("0.0#", inv) + ", health " + a.HealthScale.ToString("0.0#", inv) + ", hits " + a.GetStatValue(StatDefOf.MeleeDPS).ToString("0.0#", inv) + "/s, wild " + a.GetStatValue(StatDefOf.Wildness).ToString("0.0#", inv) + ", eats " + race.race.foodType);
            // ---- what it gives, without waiting for days
            for (int i = 0; i < 2; i++) foreach (var c in cast[i].AllComps.ToList())
            {
                var had = Floor(); string what = null;
                if (c is CompHasGatherableBodyResource g)
                {
                    typeof(CompHasGatherableBodyResource).GetField("fullness", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).SetValue(g, 1f); if (!g.ActiveAndFull) continue;
                    for (int k = 0; k < 20 && what == null; k++) { typeof(CompHasGatherableBodyResource).GetField("fullness", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance).SetValue(g, 1f); g.Gathered(man); what = More(had); }
                }
                else if (c is CompEggLayer e && cast[i].gender == Gender.Female) { e.Fertilize(cast[1]); var egg = e.ProduceEgg(); if (egg != null) { GenPlace.TryPlaceThing(egg, At(10, 4), map, ThingPlaceMode.Near); what = egg.def.defName + " x" + egg.stackCount + (egg.TryGetComp<CompHatcher>() is CompHatcher h ? " (" + h.Props.hatcherPawn.defName + ")" : ""); } }
                else if (c is CompSpawner s) { s.TryDoSpawn(); what = More(had); }
                if (what != null && !r.ground.Contains("gives " + what)) r.ground.Add("gives " + what);
            }
            if (race.race.packAnimal) r.ground.Add("carries " + MassUtility.Capacity(a).ToString("0", inv) + " kg");
            // ---- it goes mad and meets one person with bare hands
            for (int i = 1; i < 5; i++) { cast[1].Destroy(); cast.RemoveAt(1); } man.Destroy(); cast.Remove(man);
            var foeOne = Person(At(22), true); var b = Now(); a.jobs.EndCurrentJob(JobCondition.InterruptForced); a.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.Manhunter, null, true, true); var used = new List<string>(); int t = 0; float far = 0f;
            for (; t < 3600 && !a.Dead && !a.Downed && !foeOne.Dead && !foeOne.Downed; t += 10)
            {
                yield return 10; string j = a.CurJobDef?.defName; if (j != null && !used.Contains(j) && used.Count < 6) used.Add(j); if (foeOne.Spawned && a.Spawned && Wounds(foeOne) > 0.1f && far == 0f) far = foeOne.Position.DistanceTo(a.Position);
                if (foeOne.Spawned && !foeOne.Downed && !foeOne.InMentalState && a.Spawned && foeOne.CurJobDef != JobDefOf.AttackMelee && a.Position.DistanceTo(foeOne.Position) < 3f) { foeOne.jobs.StartJob(JobMaker.MakeJob(JobDefOf.AttackMelee, a), JobCondition.InterruptForced); }
            }
            r.damage = Wounds(foeOne); r.shots = t; r.log.Add("does " + string.Join(", ", used)); r.log.Add("first wound from " + far.ToString("0.0", inv) + " tiles away"); After(r, b, a);
            r.note = foeOne.Dead || foeOne.Downed ? "it beat a person with bare hands" : a.Dead || a.Downed ? "a person with bare hands beat it" : "nobody won";
            // ---- its end
            foreach (var p in cast.ToList()) if (p != a) { if (p.Corpse != null && !p.Corpse.Destroyed) p.Corpse.Destroy(); if (!p.Destroyed) p.Destroy(); cast.Remove(p); }
            var butcher = Person(At(3, 6), false); b = Now(); foreach (var f in map.listerThings.ThingsOfDef(ThingDefOf.Fire).ToList()) f.Destroy(); var had2 = Floor(); if (!a.Dead) a.Kill(null); yield return 5; string boom = More(had2); if (boom != null) r.ground.Add("after its death: " + boom); foreach (var f in map.listerThings.ThingsOfDef(ThingDefOf.Fire).ToList()) f.Destroy(); yield return 60;
            var corpse = a.Corpse; if (corpse != null && !corpse.Destroyed) r.ground.Add("butchered: " + string.Join(", ", corpse.ButcherProducts(butcher, 1f).GroupBy(q => q.def.defName).Select(q => q.Key + " x" + q.Sum(z => z.stackCount)))); else r.ground.Add("no body is left");
            // ---- its body: outdoors, in a closed room, and after five days
            if (corpse != null && !corpse.Destroyed)
            {
                float Wear() => SteadyEnvironmentEffects.FinalDeteriorationRate(corpse); void To(IntVec3 c) { if (corpse.Spawned) corpse.DeSpawn(); GenSpawn.Spawn(corpse, c, map); }
                To(At(18, 4)); yield return 2; float open = Wear(); var box = CellRect.CenteredOn(At(26, 4), 1);
                foreach (var c in box) { map.roofGrid.SetRoof(c, RoofDefOf.RoofConstructed); if (c != box.CenterCell) GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Wall, ThingDefOf.Steel), c, map); }
                To(box.CenterCell); yield return 2; float shut = Wear(); var rot = corpse.TryGetComp<CompRottable>(); for (int i = 0; i < 1200 && rot != null && !corpse.Destroyed; i++) rot.CompTickRare();
                if (rot != null && rot.GetType() != typeof(CompRottable) && !corpse.Destroyed) { rot.RotImmediately(); rot.CompTickRare(); } // pushed by a game event
                r.ground.Add("the body wears away " + open.ToString("0.##", inv) + " a day outdoors, " + shut.ToString("0.##", inv) + " in a closed room; after 5 days it is " + (corpse.Destroyed ? "gone" : corpse.GetRotStage() == RotStage.Fresh ? "fresh" : corpse.GetRotStage() == RotStage.Rotting ? "rotten" : "dry bones"));
            }
            foreach (var m in Log.Messages.Where(x => !b.log.Contains(x) && x.type == LogMessageType.Error)) if (r.errors.Count < 6) { var z = m.text.Substring(0, Math.Min(300, m.text.Length)); if (!r.errors.Contains(z)) r.errors.Add(z); }
        }
        static string More(Dictionary<string, int> had) { var l = Floor().Where(q => { had.TryGetValue(q.Key, out int n); return q.Value > n; }).Select(q => { had.TryGetValue(q.Key, out int n); return q.Key + " x" + (q.Value - n); }).ToList(); return l.Count > 0 ? string.Join(", ", l) : null; }
        /// <summary>Four generations of a herd: the ones born different have the next babies, like a breeder would do.</summary>
        static IEnumerable<int> Breed(ThingDef race, Report r)
        {
            r.how = "breed"; var herd = new List<Pawn>(); for (int i = 0; i < 6; i++) herd.Add(Animal(race, At(10 + i * 2, -3), i % 2 == 0 ? Gender.Female : Gender.Male, true)); yield return 60;
            for (int g = 2; g <= 5; g++)
            {
                var born = new List<Pawn>(); for (int n = 0; n < 30 && born.Count < 24; n++)
                {
                    var f = herd.Where(x => x.gender == Gender.Female && !x.Dead).RandomElementWithFallback(); var m = herd.Where(x => x.gender == Gender.Male && !x.Dead).RandomElementWithFallback(); if (f == null || m == null) break;
                    var was = map.mapPawns.AllPawnsSpawned.ToList(); Hediff_Pregnant.DoBirthSpawn(f, m); born.AddRange(map.mapPawns.AllPawnsSpawned.Where(x => !was.Contains(x)));
                }
                cast.AddRange(born.Where(x => !cast.Contains(x))); yield return 60;
                var known = new HashSet<HediffDef>(herd.SelectMany(Changes).Select(h => h.def)); var got = born.SelectMany(Changes).GroupBy(h => h.def).Select(q => q.Key.label + " x" + q.Count() + (known.Contains(q.Key) ? "" : " (new)")).ToList();
                r.self.Add("generation " + g + ": " + born.Count + " born, " + born.Count(x => Changes(x).Count > 0) + " different" + (got.Count > 0 ? ": " + string.Join(", ", got) : ""));
                foreach (var x in born) { x.ageTracker.AgeBiologicalTicks = (long)((race.race.lifeStageAges.Last().minAge + 1f) * 3600000f); x.Drawer.renderer.SetAllGraphicsDirty(); }
                var next = born.OrderByDescending(x => Changes(x).Count).ToList(); var keep = next.Where(x => x.gender == Gender.Female).Take(4).Concat(next.Where(x => x.gender == Gender.Male).Take(4)).ToList(); if (!keep.Any(x => x.gender == Gender.Female) || !keep.Any(x => x.gender == Gender.Male)) keep.AddRange(herd);
                foreach (var x in cast.ToList()) if (!keep.Contains(x) && !x.Destroyed) { x.Destroy(); cast.Remove(x); } herd = keep;
            }
            for (int i = 0; i < herd.Count; i++) { var x = herd[i]; if (!x.Spawned) continue; x.Position = At(11 + (i % 4) * 4, i < 4 ? 2 : -2); x.Notify_Teleported(); x.jobs.StartJob(JobMaker.MakeJob(JobDefOf.Wait, 60000), JobCondition.InterruptForced); }
            look(At(17).ToVector3Shifted(), 8f); yield return 2; foreach (var x in herd) x.Rotation = Rot4.East; yield return Photo;
            var star = herd.OrderByDescending(x => Changes(x).Count).First(); r.note = "a family tree and its button"; foreach (var c in star.AllComps.Where(c => c.GetType().Name == "CompStudioEvolve")) { r.ground.Add(c.CompInspectStringExtra() ?? ""); var b = c.CompGetGizmosExtra().OfType<Command_Action>().FirstOrDefault(); if (b == null) r.errors.Add("no family button"); else { b.action(); yield return 1; r.pic = ""; yield return Photo; Find.WindowStack.TryRemove(Find.WindowStack.Windows.Last()); } }
        }
        /// <summary>A weapon's whole life: it kills one after another, the second one is somebody's leader.</summary>
        static IEnumerable<int> Career(Pawn p, ThingWithComps w, Report r)
        {
            r.how = "career"; string last = w.LabelNoCount; r.self.Add(last); float dmg = w.GetStatValue(w.def.IsRangedWeapon ? StatDefOf.RangedWeapon_DamageMultiplier : StatDefOf.MeleeWeapon_DamageMultiplier);
            for (int i = 1; i <= 125; i++)
            {
                var v = Person(At(17), true); if (i == 2) foe.leader = v; p.mindState.lastAttackedTarget = v; v.TakeDamage(new DamageInfo(DamageDefOf.Cut, 9999f, 9f, -1f, p, null, w.def)); if (!v.Dead) { v.Kill(new DamageInfo(DamageDefOf.Cut, 9999f, 9f, -1f, p, null, w.def)); }
                if (i % 5 == 0) yield return 1; if (v.Corpse != null && !v.Corpse.Destroyed) v.Corpse.Destroy(); cast.Remove(v);
                if (w.LabelNoCount != last) { last = w.LabelNoCount; r.self.Add("after " + i + ": " + last); }
            }
            foreach (var c in w.AllComps.Where(c => c.GetType().Name == "CompStudioLife")) r.ground.AddRange((c.GetDescriptionPart() ?? "").Split('\n'));
            r.note = "125 kills in its owner's hands"; Heal(p); look(p.DrawPos, 4f); yield return 5; yield return Photo; p.TakeDamage(new DamageInfo(DamageDefOf.Cut, 9999f, 9f)); if (!p.Dead) p.Kill(null); foreach (var c in w.AllComps.Where(c => c.GetType().Name == "CompStudioLife")) r.ground.Add("its last line: " + (c.GetDescriptionPart() ?? "").Split('\n').Last());
        }

        static IEnumerable<int> Shoot(Pawn p, Report r)
        {
            r.how = "shoot"; var verb = p.equipment.PrimaryEq.PrimaryVerb; float range = verb.verbProps.range; int d = Mathf.Clamp(Mathf.RoundToInt(range * 0.6f), Mathf.CeilToInt(verb.verbProps.minRange) + 1, 20);
            Pawn a = Person(At(14 + d), true), b1 = Person(At(16 + d), true), c1 = Person(At(14 + d, 2), true); look(At(14 + d / 2 + 1).ToVector3Shifted(), Mathf.Max(7f, d * 0.42f)); var b = Now(); float w0 = 0f; int last = verb.LastShotTick; var fx = p.equipment.Primary.AllComps.Any(q => q.GetType().Name == "CompStudioGunFx") ? p.equipment.Primary.AllComps.First(q => q.GetType().Name == "CompStudioGunFx").GetType().Assembly.GetTypes().First(q => q.Name == "StudioGunFx").GetField("Thrown") : null; int fx0 = fx == null ? 0 : (int)fx.GetValue(null);
            p.drafter.FireAtWill = true; p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.AttackStatic, a), JobCondition.InterruptForced); bool photo = false;
            for (int i = 0; i < 1500; i++)
            {
                yield return 1; if (verb.LastShotTick != last) { last = verb.LastShotTick; r.shots++; if (!photo) { photo = true; yield return fx != null ? 4 : 3; yield return Photo; } }
                float w = cast.Where(x => x != p).Sum(Wounds); if (w > w0 + 0.1f) { r.hits++; w0 = w; }
                foreach (var x in new[] { a, b1, c1 }) if (x.Spawned && !x.Downed && !x.InMentalState && x.CurJobDef != JobDefOf.Wait) Still(x);
                if (a.Dead || a.Downed) break;
                if (p.Spawned && !p.Downed && p.CurJobDef != JobDefOf.AttackStatic) p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.AttackStatic, a), JobCondition.InterruptForced);
            }
            if (fx != null) r.log.Add("little pictures of its shots = " + ((int)fx.GetValue(null) - fx0) + ", casings on the floor = " + map.listerThings.AllThings.Count(q => q.def.defName.EndsWith("_Filth_Casings")));
            yield return 240; r.damage = cast.Where(x => x != p).Sum(Wounds); After(r, b, p); if (a.Dead || a.Downed) r.note = "the first enemy is out of the fight";
        }

        static IEnumerable<int> Cast(Pawn p, Ability a, Report r)
        {
            r.how = "cast"; Pawn e1 = Person(At(19), true), e2 = Person(At(20, 2), true), ally = Person(At(15, 2), false); foreach (var x in new[] { p, e1, ally }) { Hurt(x, 9f, null); Hurt(x, 5f, null, DamageDefOf.Burn); }
            GenPlace.TryPlaceThing(With(ThingDefOf.Silver, 300), At(11), map, ThingPlaceMode.Near); p.inventory.innerContainer.TryAdd(With(ThingDefOf.Silver, 200)); p.inventory.innerContainer.TryAdd(With(ThingDefOf.MedicineHerbal, 20)); yield return 10;
            var tries = new List<LocalTargetInfo>(); if (!a.def.targetRequired) tries.Add(p); if (a.def.hostile) tries.AddRange(new LocalTargetInfo[] { e1, At(19, 1), ally, p }); else tries.AddRange(new LocalTargetInfo[] { ally, p, e1, At(17, -2) });
            var t = LocalTargetInfo.Invalid; foreach (var x in tries) if ((!a.def.targetRequired || a.verb.ValidateTarget(x, false)) && a.CanApplyOn(x)) { t = x; break; }
            if (!t.IsValid) { r.note = "it accepts no target here"; yield break; } r.note = "on " + (t.Thing == p ? "itself" : t.Thing == ally ? "a friend" : t.Thing == e1 ? "an enemy" : "a place");
            var can = a.CanCast; if (!can.Accepted) r.errors.Add("cannot be cast: " + can.Reason);
            var b = Now(); bool stop = false; var was = Fld(a, "lastCastTick"); p.jobs.StartJob(a.GetJob(t, t), JobCondition.InterruptForced);
            for (int i = 0; i < 90 && !stop; i++) { yield return 10; if (a.CooldownTicksRemaining > 0 || !Equals(was, Fld(a, "lastCastTick"))) stop = true; }
            if (!stop) r.errors.Add("it was never cast"); else r.shots = 1;
            yield return Photo; After(r, b, p); b = Now(); yield return 360; After(r, b, p, "later: "); if (stop && a.CooldownTicksRemaining > 0) r.log.Add("rests " + a.CooldownTicksRemaining + " ticks more");
        }
        static Thing With(ThingDef d, int n) { var t = ThingMaker.MakeThing(d); t.stackCount = n; return t; }

        // everything that wakes a power by itself, one after another
        static IEnumerable<int> Life(Pawn p, Report r)
        {
            r.how = "life"; Pawn e = Person(At(16), true), ally = Person(At(13, 1), false); Hurt(ally, 9f, null);
            var b = Now(); Hurt(p, 4f, null); for (int i = 0; i < 6; i++) { if (e.Spawned && !e.Downed && !e.InMentalState) Still(e); yield return 60; } yield return Photo; After(r, b, p, "near: ");
            Heal(p); if (e.Dead || e.Downed || !e.Spawned) e = Person(At(16, 1), true); b = Now(); e.Position = p.Position + IntVec3.East; e.Notify_Teleported(); Still(e); p.jobs.StartJob(JobMaker.MakeJob(JobDefOf.AttackMelee, e), JobCondition.InterruptForced); for (int i = 0; i < 12 && !e.Downed; i++) yield return 60; After(r, b, p, "strike: ");
            Heal(p); if (e.Dead || e.Downed || !e.Spawned) e = Person(At(17, 1), true); b = Now(); for (int i = 0; i < 3; i++) { Hurt(p, 5f, e); yield return 70; } After(r, b, p, "hurt: ");
            Heal(p); if (e.Dead || !e.Spawned) e = Person(At(17, -1), true); b = Now(); for (int i = 0; i < 8 && !e.Dead; i++) { Hurt(e, 45f, p); yield return 5; } yield return 120; After(r, b, p, "kill: ");
            Heal(p); e = Person(At(17, 1), true); b = Now(); for (int i = 0; i < 30 && !p.Dead && !p.Downed; i++) { p.TakeDamage(new DamageInfo(DamageDefOf.Cut, 6f, 2f, -1f, e)); yield return 40; } yield return 240; After(r, b, p, "last: ");
        }
        static void Heal(Pawn p) { if (p.Dead) ResurrectionUtility.TryResurrect(p); foreach (var h in p.health.hediffSet.hediffs.Where(x => x is Hediff_Injury || x is Hediff_MissingPart || x.def == HediffDefOf.BloodLoss).ToList()) p.health.RemoveHediff(h); if (p.drafter != null && !p.Downed) p.drafter.Drafted = true; }
    }

    // ============================================================ CHECKS of a whole game: two mods together, a save without its mod
    // check=1: what every colonist got from Studio mods (parts, buttons, right-click options), and what a tick costs (time=N ticks);
    // save=NAME writes the game at the end; load=NAME opens that save first.
    public static class SaveCheck
    {
        public static bool loaded; static readonly List<string> parts = new List<string>(), buttons = new List<string>(), options = new List<string>(); static int left = -1, n, people, things; static double ms, worst;
        public static void Look(Map map)
        {
            things = map.listerThings.AllThings.Count; var studio = map.listerThings.AllThings.Where(t => t.Spawned && !(t is Pawn p0 && p0.RaceProps.Humanlike) && (t.def.modContentPack?.assemblies?.loadedAssemblies.Any(a => a.GetName().Name.StartsWith("RMS_")) ?? false)).Take(60).ToList();
            foreach (var p in map.mapPawns.FreeColonistsSpawned.Take(3).ToList())
            {
                people++; foreach (var c in p.AllComps.Where(c => c.GetType().FullName.StartsWith("RMS_"))) parts.Add(p.LabelShort + ": " + c.GetType().FullName);
                try { foreach (var g in p.GetGizmos().OfType<Command>()) buttons.Add(p.LabelShort + ": " + (g.defaultLabel ?? "?").Replace("\n", " ")); } catch (Exception e) { buttons.Add("ERROR " + e.Message); }
                foreach (var t in studio) try { foreach (var o in FloatMenuMakerMap.GetOptions(new List<Pawn> { p }, t.DrawPos, out _)) options.Add(p.LabelShort + " > " + t.ThingID + ": " + o.Label); } catch (Exception e) { options.Add("ERROR " + t.def.defName + " " + e.Message); }
            }
        }
        public static bool Time()
        {
            if (left < 0) int.TryParse(Request.Get("time", "3000"), out left);
            for (int i = 0; i < 100 && left > 0; i++, left--) { var w = System.Diagnostics.Stopwatch.StartNew(); Find.TickManager.DoSingleTick(); double t = w.Elapsed.TotalMilliseconds; ms += t; n++; if (t > worst) worst = t; }
            return left <= 0;
        }
        public static string Json(Func<string, string> Q, Func<float, string> F) => "{\"people\":" + people + ",\"things\":" + things + ",\"ticks\":" + n + ",\"us\":" + F(n > 0 ? (float)(ms * 1000 / n) : 0f) + ",\"worst\":" + F((float)worst) + ",\"parts\":[" + string.Join(",", parts.Select(Q)) + "],\"buttons\":[" + string.Join(",", buttons.Select(Q)) + "],\"options\":[" + string.Join(",", options.Take(400).Select(Q)) + "]}";
    }
}
