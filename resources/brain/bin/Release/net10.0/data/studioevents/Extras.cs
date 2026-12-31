// Studio Events: rules in more places of the game (step 8 of plan 3).
//  - CompTargetEffect_Rules: an item used ON someone (the game's "choose a target" items) runs the item's own rules
//    with the trigger UsedOn: Holder = who used it, Other = the one it was used on.
//  - ScenPart_StudioRules: a scenario part of your own (a ScenPartDef with rules): when the game starts, for each person
//    who starts, and every so often while that game is played.
//  - RitualOutcomeEffectWorker_Rules: what a ritual leaves, besides the mood: rules for its best / good / bad / worst ending.
//  - PreceptComp_StudioRules: "when a believer does this deed": rules on a precept (rule field "deed" = a HistoryEventDef).
//  - LandingOutcomeWorker_Rules: what can go wrong when a gravship lands badly (Odyssey).
// All of them keep their rules in the def's ModExtension_Events. Compiled with the other files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using Verse;

namespace __NS__
{
    /// <summary>Goes next to the game's CompProperties_Targetable: the item's rules run on whoever it was used on.</summary>
    public class CompTargetEffect_Rules : CompTargetEffect
    {
        public override void DoEffectOn(Pawn user, Thing target) => parent.GetComp<CompEvents>()?.FireUsedOn(user, target);
    }

    /// <summary>A scenario part with rules. In the game's scenario editor it is one more part, with its name and description.</summary>
    public class ScenPart_StudioRules : ScenPart
    {
        RuleState st = new RuleState(); bool downed, fleeing;
        List<EventRule> Rules => def?.GetModExtension<ModExtension_Events>()?.rules;
        public override string Summary(Scenario scen) => def.description.NullOrEmpty() ? (string)def.LabelCap : def.description;
        public override bool CanCoexistWith(ScenPart other) => other.def != def;
        public override void ExposeData() { base.ExposeData(); Scribe_Deep.Look(ref st, "studioRules"); if (st == null) st = new RuleState(); }
        // the scenario of a new game is a copy: it must not share its marks with the one in the list
        protected override ScenPart CopyForEditingInner() { var c = (ScenPart_StudioRules)base.CopyForEditingInner(); c.st = new RuleState(); return c; }
        static EventContext Ctx(Pawn p, Map map) => new EventContext { self = p, holder = p, map = map, cell = p != null && p.Spawned ? p.Position : map != null ? map.Center : IntVec3.Invalid };
        public override void PostGameStart()
        {
            base.PostGameStart();
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault(m => m.IsPlayerHome);
            // people in drop pods are on the map but not standing on it yet: they count too
            var people = map == null ? new List<Pawn>() : map.mapPawns.FreeColonists.ToList();
            if (people.Count == 0) people = PawnsFinder.AllMapsCaravansAndTravellingTransporters_Alive_FreeColonists.ToList();
            Runner.Fire(Rules, st, Trigger.GameStart, Ctx(people.FirstOrDefault(), map));
            foreach (var p in people) Runner.Fire(Rules, st, Trigger.GameStartEach, Ctx(p, map));
        }
        public override void Tick()
        {
            base.Tick();
            if (Find.TickManager.TicksGame % 60 != 0 || Rules == null) return;
            var map = Find.AnyPlayerHomeMap; if (map == null) return;
            var c = Ctx(null, map); var p = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(); if (p != null) { c.self = p; c.holder = p; c.cell = p.Position; }
            Runner.Tick(Rules, st, c, ref downed, ref fleeing);
        }
    }

    /// <summary>The ending of a ritual: the game's own (quality, mood, letter) and then the rules of its RitualOutcomeEffectDef.</summary>
    public class RitualOutcomeEffectWorker_Rules : RitualOutcomeEffectWorker_FromQuality
    {
        static readonly RuleState shared = new RuleState();
        public RitualOutcomeEffectWorker_Rules() { }
        public RitualOutcomeEffectWorker_Rules(RitualOutcomeEffectDef def) : base(def) { }
        protected override void ApplyExtraOutcome(Dictionary<Pawn, int> totalPresence, LordJob_Ritual jobRitual, RitualOutcomePossibility outcome, out string extraOutcomeDesc, ref LookTargets letterLookTargets)
        {
            base.ApplyExtraOutcome(totalPresence, jobRitual, outcome, out extraOutcomeDesc, ref letterLookTargets);
            Run(def, outcome, jobRitual.Organizer ?? totalPresence.Keys.FirstOrDefault(), totalPresence.Keys.ToList(), jobRitual.selectedTarget.Map, jobRitual.selectedTarget.Cell);
        }
        /// <summary>Good / Bad run for every ending on that side, Best / Worst only for the one at the end. RitualEach: once per person who took part.</summary>
        public static void Run(RitualOutcomeEffectDef def, RitualOutcomePossibility o, Pawn leader, List<Pawn> people, Map map, IntVec3 cell)
        {
            var rules = def.GetModExtension<ModExtension_Events>()?.rules; if (rules == null) return;
            EventContext C(Pawn p) => new EventContext { self = p, holder = p, other = leader, map = map, cell = cell };
            int best = def.outcomeChances.Max(x => x.positivityIndex), worst = def.outcomeChances.Min(x => x.positivityIndex);
            Runner.Fire(rules, shared, o.Positive ? Trigger.RitualGood : Trigger.RitualBad, C(leader));
            if (o.positivityIndex == best) Runner.Fire(rules, shared, Trigger.RitualBest, C(leader));
            if (o.positivityIndex == worst) Runner.Fire(rules, shared, Trigger.RitualWorst, C(leader));
            if (o.Positive) foreach (var p in people) Runner.Fire(rules, shared, Trigger.RitualEach, C(p));
        }
    }

    /// <summary>On a precept: when somebody who believes in it does a deed (ate meat, was married, cut a tree...), its rules run on them.</summary>
    public class PreceptComp_StudioRules : PreceptComp
    {
        static readonly Dictionary<PreceptDef, RuleState> states = new Dictionary<PreceptDef, RuleState>();
        public override IEnumerable<string> GetDescriptions() { if (!description.NullOrEmpty()) yield return description.CapitalizeFirst(); }
        public override void Notify_MemberTookAction(HistoryEvent ev, Precept precept, bool canApplySelfTookThoughts)
        {
            var d = precept?.def ?? preceptDef; var rules = d?.GetModExtension<ModExtension_Events>()?.rules;
            if (rules == null || !rules.Any(r => r.on == Trigger.DidDeed && r.deed == ev.def)) return;
            if (!ev.args.TryGetArg(HistoryEventArgsNames.Doer, out Pawn doer) || doer == null || doer.Dead) return;
            Thing other = null;
            if (ev.args.TryGetArg(HistoryEventArgsNames.Victim, out Pawn victim)) other = victim;
            if (!states.TryGetValue(d, out var st)) states[d] = st = new RuleState();
            var c = new EventContext { self = doer, holder = doer, other = other, deed = ev.def, map = doer.MapHeld, cell = doer.SpawnedOrAnyParentSpawned ? doer.PositionHeld : IntVec3.Invalid };
            Runner.Fire(rules, st, Trigger.DidDeed, c);
        }
    }

    /// <summary>A bad gravship landing of your own: the letter of its LandingOutcomeDef, and its rules around the grav engine.</summary>
    public class LandingOutcomeWorker_Rules : LandingOutcomeWorker
    {
        static readonly RuleState shared = new RuleState();
        readonly LandingOutcomeDef own;
        public LandingOutcomeWorker_Rules(LandingOutcomeDef def) : base(def) { own = def; }
        public override void ApplyOutcome(Gravship gravship)
        {
            base.ApplyOutcome(gravship);
            Run(own, gravship.Engine, gravship.Engine?.launchInfo?.pilot);
        }
        public static void Run(LandingOutcomeDef d, Thing engine, Pawn pilot)
        {
            var c = new EventContext { self = engine, holder = pilot, other = pilot, map = engine?.MapHeld, cell = engine != null ? engine.PositionHeld : IntVec3.Invalid };
            Runner.Fire(d.GetModExtension<ModExtension_Events>()?.rules, shared, Trigger.Landed, c);
        }
    }

    // ---- the real-game self test (StudioSelfTest.txt in the mod folder) ----
    public class StudioExtrasTest : GameComponent
    {
        public StudioExtrasTest(Game g) { }
        int at = -1;
        static void Say(string s) => Log.Message("[Studio Events] self test: " + s);
        static bool Mine(Def d) => d.modContentPack != null && d.modContentPack.assemblies.loadedAssemblies.Contains(typeof(StudioExtrasTest).Assembly);
        public override void FinalizeInit() { base.FinalizeInit(); at = SelfTest.On ? Find.TickManager.TicksGame + 500 : -1; }
        public override void GameComponentTick()
        {
            if (held != null) Watch();
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            at = -1; var map = VT.Map; if (map == null) return;
            Try("used on", () => UsedOn(map)); Try("scenario part", () => Scen(map)); Try("ritual", () => Ritual(map)); Try("precept", () => Deeds(map)); Try("landing", () => Landing(map));
            Try("menu groups", Menus); Try("styles", () => Styles(map)); Try("fish", Fish); Try("settings", Tuned);
            if (StudioMod.Settings != null && DefDatabase<StudioSettingsDef>.AllDefsListForReading.Any(d => d.settings.Any(s => s.changes != null))) { Find.WindowStack.Add(new Dialog_ModSettings(LoadedModManager.GetMod<StudioMod>())); opened = UnityEngine.Time.realtimeSinceStartup; }
        }
        // the settings page as the player sees it: a picture of it for the Studio (the clock closes the window later)
        float opened = -1f;
        public override void GameComponentUpdate()
        {
            if (opened < 0f || UnityEngine.Time.realtimeSinceStartup < opened + 1.2f) return;
            opened = -1f; var dir = System.IO.Path.Combine(GenFilePaths.SaveDataFolderPath, "StudioTest"); System.IO.Directory.CreateDirectory(dir);
            UnityEngine.ScreenCapture.CaptureScreenshot(System.IO.Path.Combine(dir, "settings.png")); Say("picture of the settings page");
            var touched = DefDatabase<StudioSettingsDef>.AllDefsListForReading.SelectMany(d => d.settings).Where(s => s.kind != SettingKind.Title && StudioSettings.Get(s.key) != s.defaultValue).Select(s => s.key).ToList();
            Say("opening the settings page changed: " + (touched.Count == 0 ? "nothing" : string.Join(", ", touched.ToArray())));
        }
        static void Try(string what, Action a) { try { a(); } catch (Exception e) { Log.Error("[Studio Events] self test: " + what + " failed: " + e); } }
        // every setting of the mod: moved, read as the game reads it, and put back
        static void Tuned()
        {
            foreach (var s in DefDatabase<StudioSettingsDef>.AllDefsListForReading.SelectMany(d => d.settings))
            {
                if (s.changes == null) continue;
                float to = s.kind == SettingKind.Switch ? 1f - s.defaultValue : s.max;
                var a = s.changes.Select(Tweaks.Read).ToList(); StudioSettings.Set(s.key, to); Tweaks.Apply();
                var b = s.changes.Select(Tweaks.Read).ToList();
                var costs = string.Join(", ", s.changes.Select(c => DefDatabase<RecipeDef>.GetNamedSilentFail("Make_" + c.def)).Where(r => r != null).Distinct().Select(r => r.defName + " needs " + string.Join("+", r.ingredients.Select(i => i.GetBaseCount()))));
                StudioSettings.Set(s.key, s.defaultValue); Tweaks.Apply(); var z = s.changes.Select(Tweaks.Read).ToList();
                for (int i = 0; i < a.Count; i++) Say($"setting {s.key} to {to}: {s.changes[i].def} {s.changes[i].field}: {a[i]} -> {b[i]} -> back {z[i]}; {costs}");
            }
        }
        static int Ran(RuleState st) => st.times.Sum();

        // the first ritual of the mod is really held: people come, do each step, and it ends by itself
        static LordJob_Ritual held; static List<Pawn> guests; static int stage, since; static string heldName;
        static void Hold(Precept_Ritual pr, Ideo ideo, Map map)
        {
            var spot = GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.PartySpot), VT.Open(map, map.Center, 10), map); spot.SetFaction(Faction.OfPlayer);
            guests = map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed && !p.Dead).Take(8).ToList(); foreach (var p in guests) if (p.Ideo != ideo) p.ideo.SetIdeo(ideo);
            var target = new TargetInfo(spot); var who = new RitualRoleAssignments(pr, target); who.Setup(guests.ToList(), new List<Pawn>()); who.FillPawns(null, target);
            string no = pr.behavior.CanStartRitualNow(target, pr);
            pr.behavior.TryExecuteOn(target, who.Participants.FirstOrDefault(), pr, null, who, true);
            held = Find.IdeoManager.GetActiveRituals(map).FirstOrDefault(x => x.Ritual == pr); heldName = pr.def.ritualPatternBase.defName; stage = -1; since = Find.TickManager.TicksGame;
            Say($"holding {heldName}: {(held != null ? "started" : "NOT STARTED: " + (no ?? "no reason given"))}, {who.Participants.Count} people, speaker {who.FirstAssignedPawn("leader")?.LabelShort ?? "nobody"}");
        }
        static void Watch()
        {
            int now = Find.TickManager.TicksGame;
            if (held.lord?.Map != null && held.lord.Map.lordManager.lords.Contains(held.lord))
            {
                if (held.StageIndex != stage) { stage = held.StageIndex; since = now; }
                if (now == since + 150) Say($"holding {heldName}: step {stage + 1}, {held.Progress:P0} done, people do {string.Join("+", guests.Select(p => p.mindState.duty?.def.defName ?? "nothing").Distinct())}");
                if (now < since + 60000) return;
                Say($"holding {heldName}: STUCK in step {stage + 1}"); held = null; return;
            }
            var end = held.Ritual.outcomeEffect.def; Say($"held {heldName}: cancelled {held.cancelled}, {held.Progress:P0} done; they remember {string.Join(", ", guests.SelectMany(p => p.needs.mood.thoughts.memories.Memories).Where(m => end.outcomeChances.Any(o => o.memory == m.def)).GroupBy(m => m.def.defName).Select(g => g.Key + " x" + g.Count()))}");
            held = null;
        }

        static void UsedOn(Map map)
        {
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Where(x => Mine(x) && x.HasComp(typeof(CompTargetEffect_Rules))))
            {
                var user = VT.NewColonist(map, map.Center); var target = VT.Dummy(map, map.Center);
                var t = (ThingWithComps)GenSpawn.Spawn(ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d)), VT.Open(map, map.Center, 5), map);
                var tg = t.GetComp<CompTargetable>(); int before = target.health.hediffSet.hediffs.Count;
                t.GetComp<CompTargetEffect_Rules>().DoEffectOn(user, target);
                Say($"{d.defName} used on {target.LabelShort}: targets with {tg?.GetType().Name ?? "NOTHING"}, usable {t.GetComp<CompUsable>() != null}, hediffs {before} -> {target.health.hediffSet.hediffs.Count}");
                if (!t.Destroyed) t.Destroy(); target.Destroy();
            }
        }
        static void Scen(Map map)
        {
            foreach (var d in DefDatabase<ScenPartDef>.AllDefsListForReading.Where(Mine))
            {
                int things = map.listerThings.AllThings.Count, hediffs = map.mapPawns.FreeColonists.Sum(p => p.health.hediffSet.hediffs.Count);
                var part = ScenarioMaker.MakeScenPart(d); part.PostGameStart();
                Say($"scenario part {d.defName} ({part.GetType().Name}): \"{part.Summary(Find.Scenario)}\"; things {things} -> {map.listerThings.AllThings.Count}, hediffs {hediffs} -> {map.mapPawns.FreeColonists.Sum(p => p.health.hediffSet.hediffs.Count)}; in this game's scenario: {Find.Scenario.AllParts.Any(x => x.def == d)}");
            }
        }
        static void Ritual(Map map)
        {
            foreach (var d in DefDatabase<RitualPatternDef>.AllDefsListForReading.Where(Mine))
            {
                var o = d.ritualOutcomeEffect; var leader = VT.NewColonist(map, map.Center); var two = VT.NewColonist(map, map.Center);
                var ps = DefDatabase<PreceptDef>.AllDefsListForReading.FirstOrDefault(x => x.ritualPatternBase == d);
                string has = "no precept uses it";
                if (ps != null && ModsConfig.IdeologyActive)
                {
                    var ideo = Faction.OfPlayer.ideos.PrimaryIdeo; var pr = PreceptMaker.MakePrecept(ps) as Precept_Ritual;
                    ideo.AddPrecept(pr, true, null, d); pr.behavior?.GetType();
                    has = $"in the ideoligion as \"{pr.Label}\", {pr.behavior.def.stages.Count} stage(s), roles {string.Join("+", pr.behavior.def.roles?.Select(r => r.id) ?? new string[0])}, target {pr.obligationTargetFilter?.def.defName ?? "NONE"}";
                }
                foreach (var end in o.outcomeChances.OrderBy(x => x.positivityIndex))
                {
                    int h = leader.health.hediffSet.hediffs.Count + two.health.hediffSet.hediffs.Count;
                    if (o.workerClass == typeof(RitualOutcomeEffectWorker_Rules)) RitualOutcomeEffectWorker_Rules.Run(o, end, leader, new List<Pawn> { leader, two }, map, leader.Position);
                    if (end.memory != null && leader.needs.mood != null) leader.needs.mood.thoughts.memories.TryGainMemory(end.memory);
                    Say($"ritual {d.defName}: ending \"{end.label}\" ({end.positivityIndex}): hediffs {h} -> {leader.health.hediffSet.hediffs.Count + two.health.hediffSet.hediffs.Count}");
                }
                Say($"ritual {d.defName}: worker {o.workerClass.Name}, {has}");
                if (held == null && ps != null && ModsConfig.IdeologyActive) { var id = Faction.OfPlayer.ideos.PrimaryIdeo; if (id.PreceptsListForReading.FirstOrDefault(x => x.def == ps) is Precept_Ritual mine) { foreach (var p in new[] { leader, two }) foreach (var m in p.needs.mood.thoughts.memories.Memories.Where(m => o.outcomeChances.Any(q => q.memory == m.def)).ToList()) p.needs.mood.thoughts.memories.RemoveMemory(m); Hold(mine, id, map); } }
            }
        }
        static void Deeds(Map map)
        {
            if (!ModsConfig.IdeologyActive) { Say("no Ideology: precepts not tested"); return; }
            var ideo = Faction.OfPlayer.ideos.PrimaryIdeo;
            foreach (var m in DefDatabase<MemeDef>.AllDefsListForReading.Where(Mine))
            {
                var made = IdeoGenerator.GenerateIdeo(new IdeoGenerationParms(Faction.OfPlayer.def, forcedMemes: new List<MemeDef> { DefDatabase<MemeDef>.AllDefs.First(x => x.category == MemeCategory.Structure), m }));
                Say($"meme {m.defName}: an ideoligion with it has {made.PreceptsListForReading.Count} precepts, of this mod: {string.Join(", ", made.PreceptsListForReading.Where(p => Mine(p.def)).Select(p => p.def.defName))}; styles {string.Join(", ", made.thingStyleCategories.Select(s => s.category.defName))}");
            }
            foreach (var d in DefDatabase<PreceptDef>.AllDefsListForReading.Where(x => Mine(x) && x.ritualPatternBase == null))
            {
                var pr = PreceptMaker.MakePrecept(d);
                foreach (var old in ideo.PreceptsListForReading.Where(p => p.def.issue == d.issue).ToList()) ideo.RemovePrecept(old);
                ideo.AddPrecept(pr, true);
                var deeds = d.comps.OfType<PreceptComp_SelfTookMemoryThought>().Select(x => x.eventDef).Concat(d.GetModExtension<ModExtension_Events>()?.rules.Where(r => r.deed != null).Select(r => r.deed) ?? new List<HistoryEventDef>()).Distinct().ToList();
                foreach (var deed in deeds)
                {
                    var p = VT.NewColonist(map, map.Center); p.ideo.SetIdeo(ideo); int mem = p.needs.mood.thoughts.memories.Memories.Count, h = p.health.hediffSet.hediffs.Count;
                    Find.HistoryEventsManager.RecordEvent(new HistoryEvent(deed, p.Named(HistoryEventArgsNames.Doer)), true);
                    Say($"precept {d.defName}: after {deed.defName}: memories {mem} -> {p.needs.mood.thoughts.memories.Memories.Count}, hediffs {h} -> {p.health.hediffSet.hediffs.Count}");
                }
            }
        }
        static void Landing(Map map)
        {
            foreach (var d in DefDatabase<LandingOutcomeDef>.AllDefsListForReading.Where(Mine))
            {
                var p = VT.NewColonist(map, map.Center); var e = GenSpawn.Spawn(ThingMaker.MakeThing(ThingDefOf.Campfire), VT.Open(map, map.Center, 8), map);
                int filth = map.listerThings.AllThings.Count; Func<int> smoke = () => GenRadial.RadialCellsAround(e.Position, 8, true).Where(c => c.InBounds(map)).Sum(c => (int)map.gasGrid.DensityAt(c, GasType.BlindSmoke)); int gas = smoke();
                if (d.Worker is LandingOutcomeWorker_Rules) LandingOutcomeWorker_Rules.Run(d, e, p);
                Say($"landing {d.defName}: {d.Worker.GetType().Name}, things {filth} -> {map.listerThings.AllThings.Count}, smoke {gas} -> {smoke()}");
                if (!e.Destroyed) e.Destroy();
            }
        }
        static void Menus()
        {
            foreach (var g in DefDatabase<DesignatorDropdownGroupDef>.AllDefsListForReading.Where(Mine))
            {
                var drop = DefDatabase<DesignationCategoryDef>.AllDefsListForReading.SelectMany(c => c.AllResolvedDesignators).OfType<Designator_Dropdown>().Where(d => d.Elements.OfType<Designator_Place>().Any(x => x.PlacingDef.designatorDropdown == g)).ToList();
                Say($"menu group {g.defName}: {drop.Count} button(s) with {string.Join(", ", drop.SelectMany(d => d.Elements).OfType<Designator_Place>().Select(x => x.PlacingDef.defName))}");
            }
            foreach (var c in DefDatabase<GeneCategoryDef>.AllDefsListForReading.Where(Mine)) Say($"gene section {c.defName}: {string.Join(", ", DefDatabase<GeneDef>.AllDefs.Where(g => g.displayCategory == c).Select(g => g.defName))}");
            foreach (var c in DefDatabase<AbilityGroupDef>.AllDefsListForReading.Where(Mine)) Say($"ability group {c.defName}: {string.Join(", ", DefDatabase<AbilityDef>.AllDefs.Where(g => g.groupDef == c).Select(g => g.defName))}");
            foreach (var c in DefDatabase<XenotypeIconDef>.AllDefsListForReading.Where(Mine)) Say($"xenotype icon {c.defName}: picture {(c.Icon != null && c.Icon != BaseContent.BadTex ? c.Icon.width + "x" + c.Icon.height : "MISSING")}");
            foreach (var c in DefDatabase<TipSetDef>.AllDefsListForReading.Where(Mine)) Say($"tips {c.defName}: {c.tips.Count}");
        }
        static void Styles(Map map)
        {
            foreach (var s in DefDatabase<StyleCategoryDef>.AllDefsListForReading.Where(Mine))
                foreach (var x in s.thingDefStyles ?? new List<ThingDefStyle>())
                {
                    string look = "cannot be styled";
                    if (x.ThingDef.CanBeStyled()) { var t = ThingMaker.MakeThing(x.ThingDef, GenStuff.DefaultStuffFor(x.ThingDef)); t.SetStyleDef(x.StyleDef); look = "drawn with " + t.Graphic?.path; }
                    Say($"style {s.defName}: {x.ThingDef.defName} as {x.StyleDef.defName}: {look}");
                }
        }
        static void Fish()
        {
            if (!ModsConfig.OdysseyActive) return;
            foreach (var b in DefDatabase<BiomeDef>.AllDefsListForReading.Where(b => b.fishTypes != null))
            {
                var f = b.fishTypes; var mine = new[] { f.freshwater_Common, f.freshwater_Uncommon, f.saltwater_Common, f.saltwater_Uncommon }.SelectMany(l => l).Where(x => Mine(x.fishDef)).Select(x => x.fishDef.defName + " " + x.chance).ToList();
                if (mine.Count > 0) Say($"fish in {b.defName}: {string.Join(", ", mine)}");
            }
        }
    }
}
