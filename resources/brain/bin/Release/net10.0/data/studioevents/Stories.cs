// Studio Stories: events and quests made of nodes (RW-mod studio's node editor), as long as you like.
// A StoryDef is a graph: each node does something (a letter, a choice window, a person who arrives and wants to
// talk, a place on the world map, a raid, any Studio Events action...) and then goes on to the next node(s);
// checks branch (yes / no / timeout), so failing is not always the end. A game component runs every story.
// Compiled together with StudioEvents.cs into the mod (namespace __NS__). Licence: MIT (this file only).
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
    public enum StartKind { Incident, GameStart, Rule, Never, Watch }
    // Watch: the story starts by itself when this is true (checked every few hours)
    public enum WatchKind { ColonistsDownedShare, ColonistsAtMost, ColonistsAtLeast, EnemiesAtLeast, WealthAtLeast, DaysPassed, Night, FactionHere }

    /// <summary>One story (event or quest). Started by the storyteller (its IncidentDef), at a new game, or by a rule.</summary>
    public class StoryDef : Def
    {
        public StartKind start = StartKind.Incident;
        public string startNode;                 // the first node (empty = the first in the list)
        public bool repeatable = true;           // can happen again after it ended
        public bool onlyOne = true;              // never two copies at the same time
        public JobDef talkJob;                   // "Talk to": the colonist walks over first (the Studio writes this JobDef with the story)
        public WatchKind watch = WatchKind.ColonistsDownedShare; public float watchValue = 0.5f;   // start = Watch
        public FactionDef watchFaction;          // watch = FactionHere: somebody of this faction has been on your map, and nobody is attacking now
        public float watchEveryHours = 1f, watchChance = 1f, cooldownDays = 0f;
        public List<StoryNode> nodes = new List<StoryNode>();
        [Unsaved] Dictionary<string, StoryNode> byId;
        public StoryNode Node(string id)
        {
            if (byId == null) { byId = new Dictionary<string, StoryNode>(); foreach (var n in nodes) if (n?.id != null && !byId.ContainsKey(n.id)) byId[n.id] = n; }
            return id != null && byId.TryGetValue(id, out var r) ? r : null;
        }
        public override IEnumerable<string> ConfigErrors()
        {
            foreach (var e in base.ConfigErrors()) yield return e;
            var ids = new HashSet<string>();
            foreach (var n in nodes)
            {
                if (n == null) { yield return "a node is empty"; continue; }
                if (string.IsNullOrEmpty(n.id)) yield return n.GetType().Name + " has no id";
                else if (!ids.Add(n.id)) yield return "two nodes are called " + n.id;
            }
            foreach (var n in nodes) if (n?.next != null) foreach (var x in n.next) if (!string.IsNullOrEmpty(x) && Node(x) == null) yield return n.id + " goes to a node that does not exist: " + x;
        }
    }

    /// <summary>On the IncidentDef that lets the storyteller start a story.</summary>
    public class ModExtension_Story : DefModExtension { public StoryDef story; }

    public class IncidentWorker_Story : IncidentWorker
    {
        StoryDef Story => def.GetModExtension<ModExtension_Story>()?.story;
        protected override bool CanFireNowSub(IncidentParms parms) => Story != null && StoryRunner.CanStart(Story);
        protected override bool TryExecuteWorker(IncidentParms parms) => StoryRunner.Start(Story, parms.target as Map, null) != null;
    }

    /// <summary>A Studio Events action that starts a story (the rule's person becomes the role "source").</summary>
    public class Action_StartStory : EventAction
    {
        public StoryDef story;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t) { if (story != null) StoryRunner.Start(story, c.map, c.holder); }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Running stories
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>Where one branch of a story is: its node, since when, and what the node remembers.</summary>
    public class StoryCursor : IExposable
    {
        public string node; public int entered; public int phase; public int choice = -1; public int until;
        public void ExposeData()
        {
            Scribe_Values.Look(ref node, "node"); Scribe_Values.Look(ref entered, "entered"); Scribe_Values.Look(ref phase, "phase");
            Scribe_Values.Look(ref choice, "choice", -1); Scribe_Values.Look(ref until, "until");
        }
    }

    /// <summary>One running story: its branches, its people (roles), places and numbers.</summary>
    public class StoryRun : IExposable
    {
        public StoryDef def; public int started; public bool done; public Map map;
        public List<StoryCursor> cursors = new List<StoryCursor>();
        public Dictionary<string, Pawn> roles = new Dictionary<string, Pawn>();
        public Dictionary<string, Faction> homeFactions = new Dictionary<string, Faction>();
        public Dictionary<string, WorldObject> places = new Dictionary<string, WorldObject>();
        public Dictionary<string, float> vars = new Dictionary<string, float>();
        public List<string> placesFilled = new List<string>();
        List<string> k1, k2, k3, k4; List<Pawn> v1; List<Faction> v2; List<WorldObject> v3; List<float> v4;

        public Pawn Role(string r) => r != null && roles.TryGetValue(r, out var p) ? p : null;
        public Map Map => map ?? Find.AnyPlayerHomeMap;
        public void ExposeData()
        {
            Scribe_Defs.Look(ref def, "def"); Scribe_Values.Look(ref started, "started"); Scribe_Values.Look(ref done, "done");
            Scribe_References.Look(ref map, "map");
            Scribe_Collections.Look(ref cursors, "cursors", LookMode.Deep);
            Scribe_Collections.Look(ref roles, "roles", LookMode.Value, LookMode.Reference, ref k1, ref v1);
            Scribe_Collections.Look(ref homeFactions, "homeFactions", LookMode.Value, LookMode.Reference, ref k2, ref v2);
            Scribe_Collections.Look(ref places, "places", LookMode.Value, LookMode.Reference, ref k3, ref v3);
            Scribe_Collections.Look(ref vars, "vars", LookMode.Value, LookMode.Value, ref k4, ref v4);
            Scribe_Collections.Look(ref placesFilled, "placesFilled", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit)
            {
                if (cursors == null) cursors = new List<StoryCursor>();
                if (roles == null) roles = new Dictionary<string, Pawn>();
                if (homeFactions == null) homeFactions = new Dictionary<string, Faction>();
                if (places == null) places = new Dictionary<string, WorldObject>();
                if (vars == null) vars = new Dictionary<string, float>();
                if (placesFilled == null) placesFilled = new List<string>();
            }
        }
        // {name} in texts becomes the role's name; {PAWN} the first role.
        public string Fill(string s)
        {
            if (string.IsNullOrEmpty(s)) return s ?? "";
            foreach (var kv in roles) if (kv.Value != null) s = s.Replace("{" + kv.Key + "}", kv.Value.LabelShort);
            var first = roles.Values.FirstOrDefault(p => p != null);
            return s.Replace("{PAWN}", first?.LabelShort ?? "");
        }
    }

    public class GameComponent_Stories : GameComponent
    {
        public List<StoryRun> runs = new List<StoryRun>();
        public List<StoryDef> ended = new List<StoryDef>();
        public GameComponent_Stories(Game game) { }
        public override void StartedNewGame()
        {
            base.StartedNewGame();
            foreach (var s in DefDatabase<StoryDef>.AllDefs) if (s.start == StartKind.GameStart) StoryRunner.Start(s, Find.AnyPlayerHomeMap, null);
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            if (Find.TickManager.TicksGame % 250 == 0) Watch();   // before the next line: 250 is not a multiple of 60
            if (Find.TickManager.TicksGame % 60 != 0) return;
            foreach (var run in runs.ToList()) StoryRunner.Step(run);
            runs.RemoveAll(r => r.done);
        }
        // factions somebody of yours has seen at home: visitors, traders, raiders, or their dead
        List<FactionDef> met = new List<FactionDef>(); List<FactionDef> toMeet;
        public bool Met(FactionDef f) => met.Contains(f);
        void Meet()
        {
            toMeet = toMeet ?? DefDatabase<StoryDef>.AllDefs.Where(s => s.start == StartKind.Watch && s.watch == WatchKind.FactionHere && s.watchFaction != null).Select(s => s.watchFaction).Distinct().ToList();
            foreach (var f in toMeet) if (!met.Contains(f) && Find.Maps.Any(m => m.IsPlayerHome && (m.mapPawns.AllPawnsSpawned.Any(p => p.Faction?.def == f) || m.listerThings.ThingsInGroup(ThingRequestGroup.Corpse).Any(c => (c as Corpse)?.InnerPawn?.Faction?.def == f)))) { met.Add(f); if (Prefs.DevMode) Log.Message("[Studio Stories] you have met " + f.defName); }
        }
        readonly Dictionary<StoryDef, int> lastWatchStart = new Dictionary<StoryDef, int>();
        // stories that start by themselves when something happens in the colony
        void Watch()
        {
            Meet(); int now = Find.TickManager.TicksGame;
            foreach (var s in DefDatabase<StoryDef>.AllDefs)
            {
                if (s.start != StartKind.Watch) continue;
                int every = Mathf.Max(250, Mathf.RoundToInt(s.watchEveryHours * 2500f));
                if (now % every >= 250) continue;
                if (lastWatchStart.TryGetValue(s, out var last) && now - last < s.cooldownDays * 60000f) continue;
                if (!StoryRunner.CanStart(s)) continue;
                foreach (var map in Find.Maps.Where(m => m.IsPlayerHome))
                {
                    if (!StoryRunner.Watching(s, map) || !Rand.Chance(s.watchChance)) continue;
                    lastWatchStart[s] = now;
                    StoryRunner.Start(s, map, null);
                    break;
                }
            }
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref runs, "studioStories", LookMode.Deep);
            Scribe_Collections.Look(ref ended, "studioStoriesEnded", LookMode.Def);
            Scribe_Collections.Look(ref met, "studioStoriesMet", LookMode.Def); met = met ?? new List<FactionDef>(); met.RemoveAll(f => f == null);
            if (runs == null) runs = new List<StoryRun>();
            if (ended == null) ended = new List<StoryDef>();
            runs.RemoveAll(r => r == null || r.def == null);
        }
    }

    public static class StoryRunner
    {
        public static GameComponent_Stories Comp => Current.Game?.GetComponent<GameComponent_Stories>();
        static int Now => Find.TickManager.TicksGame;
        static void Dev(string s) { if (Prefs.DevMode) Log.Message("[Studio Stories] " + s); }

        public static bool Watching(StoryDef s, Map m)
        {
            var cols = m.mapPawns.FreeColonistsSpawned;
            switch (s.watch)
            {
                case WatchKind.ColonistsDownedShare: return cols.Count > 0 && (float)cols.Count(p => p.Downed) / cols.Count >= s.watchValue;
                case WatchKind.ColonistsAtMost: return cols.Count <= s.watchValue;
                case WatchKind.ColonistsAtLeast: return cols.Count >= s.watchValue;
                case WatchKind.EnemiesAtLeast: return m.mapPawns.AllPawnsSpawned.Count(p => p.HostileTo(Faction.OfPlayer) && !p.Downed && !p.Dead) >= s.watchValue;
                case WatchKind.WealthAtLeast: return m.wealthWatcher.WealthTotal >= s.watchValue;
                case WatchKind.DaysPassed: return GenDate.DaysPassedFloat >= s.watchValue;
                case WatchKind.FactionHere: return s.watchFaction != null && Comp.Met(s.watchFaction) && !GenHostility.AnyHostileActiveThreatToPlayer(m, false);
                default: { int h = GenLocalDate.HourOfDay(m); return h >= 22 || h < 5; }
            }
        }

        public static bool CanStart(StoryDef s)
        {
            var c = Comp;
            if (c == null || s == null || s.nodes.Count == 0) return false;
            if (s.onlyOne && c.runs.Any(r => r.def == s && !r.done)) return false;
            if (!s.repeatable && c.ended.Contains(s)) return false;
            return true;
        }

        public static StoryRun Start(StoryDef s, Map map, Pawn source)
        {
            if (!CanStart(s)) return null;
            var run = new StoryRun { def = s, started = Now, map = map ?? Find.AnyPlayerHomeMap };
            if (source != null) run.roles["source"] = source;
            var first = s.Node(s.startNode) ?? s.nodes[0];
            run.cursors.Add(new StoryCursor { node = first.id, entered = Now });
            Comp.runs.Add(run);
            Dev("started " + s.defName + " at " + first.id);
            Step(run);
            return run;
        }

        // Runs every branch as far as it can go now (at most 30 nodes in one go, so a loop cannot freeze the game).
        public static void Step(StoryRun run)
        {
            if (run.done) return;
            foreach (var cur in run.cursors.ToList())
            {
                for (int guard = 0; guard < 30 && run.cursors.Contains(cur) && !run.done; guard++)
                {
                    var node = run.def.Node(cur.node);
                    if (node == null) { run.cursors.Remove(cur); break; }
                    int r;
                    try { r = node.Step(run, cur); }
                    catch (Exception e) { Log.ErrorOnce("[Studio Stories] " + run.def.defName + "/" + node.id + ": " + e, node.GetHashCode()); r = -2; }
                    if (r == -1) break;                                   // waiting
                    if (r <= -2) { run.cursors.Remove(cur); break; }      // this branch ends
                    string to = r < node.next.Count ? node.next[r] : null;
                    if (string.IsNullOrEmpty(to) || run.def.Node(to) == null) { run.cursors.Remove(cur); break; }
                    Dev(run.def.defName + ": " + node.id + " -> " + to);
                    cur.node = to; cur.entered = Now; cur.phase = 0; cur.choice = -1; cur.until = 0;
                }
            }
            WatchPlaces(run);
            if (run.cursors.Count == 0 && !run.done) Finish(run);
        }

        public static void Finish(StoryRun run)
        {
            run.done = true;
            if (!Comp.ended.Contains(run.def)) Comp.ended.Add(run.def);
            Dev("ended " + run.def.defName);
        }

        // Places on the world map: the first time a caravan opens the map, its monster and item appear there.
        static void WatchPlaces(StoryRun run)
        {
            foreach (var kv in run.places)
            {
                if (run.placesFilled.Contains(kv.Key) || !(kv.Value is MapParent mp) || !mp.HasMap) continue;
                run.placesFilled.Add(kv.Key);
                var node = run.def.nodes.OfType<Node_Place>().FirstOrDefault(n => n.place == kv.Key);
                node?.Fill(run, mp.Map);
            }
        }

        // ---- talking: "Talk to ..." on people a Talk node waits for ----
        public static IEnumerable<(StoryRun run, StoryCursor cur, Node_Talk node)> TalksFor(Pawn p)
        {
            var c = Comp;
            if (c == null || p == null) yield break;
            foreach (var run in c.runs)
                foreach (var cur in run.cursors)
                    if (run.def.Node(cur.node) is Node_Talk t && cur.phase == 0 && run.Role(t.role) == p) yield return (run, cur, t);
        }
    }

    /// <summary>Gives every humanlike race the "Talk to" menu when a story has a Talk node (added at game start-up, no Harmony).</summary>
    [StaticConstructorOnStartup]
    public static class StoryStartup
    {
        static StoryStartup()
        {
            if (!DefDatabase<StoryDef>.AllDefs.Any(s => s.nodes.Any(n => n is Node_Talk))) return;
            foreach (var d in DefDatabase<ThingDef>.AllDefs.Where(d => d.race != null && d.race.Humanlike))
            {
                if (d.comps == null) d.comps = new List<CompProperties>();
                if (!d.comps.Any(c => c.compClass == typeof(CompStoryTalk))) d.comps.Add(new CompProperties(typeof(CompStoryTalk)));
            }
        }
    }

    public class CompStoryTalk : ThingComp
    {
        public override IEnumerable<FloatMenuOption> CompFloatMenuOptions(Pawn selPawn)
        {
            foreach (var x in StoryRunner.TalksFor(parent as Pawn).ToList())
            {
                var t = x;
                var target = parent as Pawn;
                yield return new FloatMenuOption(t.run.Fill(string.IsNullOrEmpty(t.node.buttonLabel) ? "Talk to {" + t.node.role + "}" : t.node.buttonLabel), () =>
                {
                    // the colonist walks to the person first, then the window opens (JobDriver_StoryTalk); without the job: at once
                    if (t.run.def.talkJob != null && selPawn.CanReach(target, Verse.AI.PathEndMode.Touch, Danger.Deadly)) selPawn.jobs.TryTakeOrderedJob(JobMaker.MakeJob(t.run.def.talkJob, target), JobTag.Misc);
                    else t.node.Open(t.run, t.cur, selPawn);
                });
            }
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Nodes. Step() returns: -1 = wait, -2 = this branch ends, k = go on through next[k].
    // ---------------------------------------------------------------------------------------------------------

    public abstract class StoryNode
    {
        [TranslationHandle] public string id;    // translations point at the id, so they stay right when nodes are added or removed
        public List<string> next = new List<string>();
        public float x, y;                       // where the node sits in the Studio's editor
        public string note;                      // the modder's own note (the game never shows it)
        public abstract int Step(StoryRun run, StoryCursor cur);
        protected static int Now => Find.TickManager.TicksGame;
        protected static LookTargets Look(Thing t) => t != null && t.SpawnedOrAnyParentSpawned ? new LookTargets(t) : null;
    }

    /// <summary>A letter.</summary>
    public class Node_Message : StoryNode
    {
        [MustTranslate] public string label; [MustTranslate] public string text; public LetterDef letter; public string role;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            Find.LetterStack.ReceiveLetter(run.Fill(label ?? run.def.LabelCap), run.Fill(text ?? ""), letter ?? LetterDefOf.NeutralEvent, Look(run.Role(role)));
            return 0;
        }
    }

    public class StoryOption
    {
        [MustTranslate] public string text;
        public int silver;                       // the colony pays this much silver to pick it
        public string needsRole;                 // only when this role is alive
        public ThingDef item; public int itemCount = 1;   // the colony gives these things to pick it
        public bool later;                       // "not yet": closes the window, and they can be asked again (a choice window comes back in some hours)
        public static int Has(Map m, ThingDef d) => m == null || d == null ? 0 : m.listerThings.ThingsOfDef(d).Where(t => !t.Position.Fogged(m) && !t.IsForbidden(Faction.OfPlayer)).Sum(t => t.stackCount);
        public static void Pay(Map m, ThingDef d, int n)
        {
            if (m == null || d == null) return;
            foreach (var t in m.listerThings.ThingsOfDef(d).Where(t => !t.Position.Fogged(m) && !t.IsForbidden(Faction.OfPlayer)).ToList()) { if (n <= 0) break; int take = Math.Min(n, t.stackCount); t.SplitOff(take).Destroy(); n -= take; }
        }
    }

    /// <summary>A window with buttons; each button goes on through its own next.</summary>
    public class Node_Choice : StoryNode
    {
        [MustTranslate] public string title; [MustTranslate] public string text;
        public List<StoryOption> options = new List<StoryOption>();
        public override int Step(StoryRun run, StoryCursor cur)
        {
            if (cur.choice >= 0) return cur.choice;
            if (cur.phase == 0 && Now >= cur.until) { cur.phase = 1; Open(run, cur, null); }
            return -1;
        }
        public void Open(StoryRun run, StoryCursor cur, Pawn talker)
        {
            cur.phase = 1;
            var dn = new DiaNode(run.Fill(text ?? ""));
            for (int i = 0; i < options.Count; i++)
            {
                int k = i; var o = options[i];
                var opt = new DiaOption(run.Fill(o.text ?? "…") + (o.silver > 0 ? " (" + o.silver + " " + ThingDefOf.Silver.label + ")" : "") + (o.item != null ? " (" + o.item.label + (o.itemCount > 1 ? " x" + o.itemCount : "") + ")" : ""));
                opt.action = () => { if (o.later) { cur.phase = 0; cur.until = Now + 15000; return; } if (o.silver > 0) PaySilver(run.Map, o.silver); if (o.item != null) StoryOption.Pay(run.Map, o.item, o.itemCount); cur.choice = k; };
                opt.resolveTree = true;
                if (o.silver > 0 && SilverIn(run.Map) < o.silver) opt.Disable(ThingDefOf.Silver.label + " " + SilverIn(run.Map) + "/" + o.silver);
                if (o.item != null && StoryOption.Has(run.Map, o.item) < o.itemCount) opt.Disable(o.item.label + " " + StoryOption.Has(run.Map, o.item) + "/" + o.itemCount);
                if (!string.IsNullOrEmpty(o.needsRole) && (run.Role(o.needsRole) == null || run.Role(o.needsRole).Dead)) opt.Disable(o.needsRole + " is not here");
                dn.options.Add(opt);
            }
            if (options.Count == 0) dn.options.Add(new DiaOption("OK") { action = () => cur.choice = 0, resolveTree = true });
            Find.WindowStack.Add(new Dialog_NodeTree(dn, true, false, run.Fill(title ?? run.def.LabelCap)));
        }
        static int SilverIn(Map m) => m == null ? 0 : m.listerThings.ThingsOfDef(ThingDefOf.Silver).Where(t => !t.Position.Fogged(m)).Sum(t => t.stackCount);
        static void PaySilver(Map m, int n)
        {
            if (m == null) return;
            foreach (var t in m.listerThings.ThingsOfDef(ThingDefOf.Silver).ToList())
            {
                if (n <= 0) break;
                int take = Math.Min(n, t.stackCount);
                t.SplitOff(take).Destroy();
                n -= take;
            }
        }
    }

    /// <summary>"A person comes to ask": like a choice, but it opens when a colonist talks to the role (right-click them).
    /// If nobody talks before the timeout, it goes on through the extra next after the options.</summary>
    public class Node_Talk : Node_Choice
    {
        public string role = "visitor";
        [MustTranslate] public string buttonLabel;
        public float timeoutDays = 0;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            if (cur.choice >= 0) return cur.choice;
            var p = run.Role(role);
            if (p == null || p.Dead || p.Destroyed) return options.Count;          // the person is gone
            if (cur.phase == 0 && timeoutDays > 0 && Now - cur.entered > timeoutDays * 60000) return options.Count;
            return -1;
        }
    }

    /// <summary>Waits some hours (a random time between the two numbers).</summary>
    public class Node_Wait : StoryNode
    {
        public FloatRange hours = new FloatRange(24, 48);
        public override int Step(StoryRun run, StoryCursor cur)
        {
            if (cur.until == 0) cur.until = Now + Mathf.Max(1, Mathf.RoundToInt(hours.RandomInRange * 2500));
            return Now >= cur.until ? 0 : -1;
        }
    }

    public enum CheckKind
    {
        Chance, ColonyHasItem, RoleAlive, RoleDead, RoleDowned, RoleInColony, RoleHasHediff, RoleGone,
        VarAtLeast, DaysPassed, ColonistsAtLeast, PlaceGone, PlaceVisited, PlaceCleared,
    }

    /// <summary>A check: yes -> next[0], no -> next[1]. With "wait" it waits until yes; with a timeout, no comes after it.</summary>
    public class Node_Check : StoryNode
    {
        public CheckKind check = CheckKind.Chance;
        public float chance = 0.5f;
        public string role; public string place; public string var;
        public ThingDef thing; public HediffDef hediff;
        public float value = 1f;
        public bool wait = false; public float timeoutHours = 0;
        public bool not = false;                 // the opposite: yes when it is NOT so
        public override int Step(StoryRun run, StoryCursor cur)
        {
            bool ok = Eval(run) != not;
            if (!wait) return ok ? 0 : 1;
            if (ok) return 0;
            if (timeoutHours > 0 && Now - cur.entered >= timeoutHours * 2500) return 1;
            return -1;
        }
        bool Eval(StoryRun run)
        {
            var p = run.Role(role);
            var m = run.Map;
            run.places.TryGetValue(place ?? "", out var wo);
            switch (check)
            {
                case CheckKind.Chance: return Rand.Chance(chance);
                case CheckKind.ColonyHasItem: return m != null && thing != null && m.listerThings.ThingsOfDef(thing).Sum(t => t.stackCount) >= value;
                case CheckKind.RoleAlive: return p != null && !p.Dead;
                case CheckKind.RoleDead: return p != null && p.Dead;
                case CheckKind.RoleDowned: return p != null && !p.Dead && p.Downed;
                case CheckKind.RoleInColony: return p != null && !p.Dead && p.Faction == Faction.OfPlayer && p.SpawnedOrAnyParentSpawned;
                case CheckKind.RoleHasHediff: return p != null && hediff != null && p.health.hediffSet.GetFirstHediffOfDef(hediff) != null;
                case CheckKind.RoleGone: return p == null || p.Destroyed || (!p.SpawnedOrAnyParentSpawned && !p.IsCaravanMember());
                case CheckKind.VarAtLeast: return run.vars.TryGetValue(var ?? "", out var v) && v >= value;
                case CheckKind.DaysPassed: return (Now - run.started) / 60000f >= value;
                case CheckKind.ColonistsAtLeast: return m != null && m.mapPawns.FreeColonistsSpawnedCount >= value;
                case CheckKind.PlaceGone: return wo == null || wo.Destroyed || !Find.WorldObjects.Contains(wo);
                case CheckKind.PlaceVisited: return wo is MapParent mp && (mp.HasMap || run.placesFilled.Contains(place));
                case CheckKind.PlaceCleared: return wo is MapParent mp2 && mp2.HasMap && !mp2.Map.mapPawns.AllPawnsSpawned.Any(x => x.HostileTo(Faction.OfPlayer) && !x.Downed && !x.Dead);
            }
            return false;
        }
    }

    public enum ArriveKind { WalkIn, DropPod, Near }
    public enum JoinKind { Visit, JoinColony, Hostile, Wild }

    /// <summary>Someone arrives: a visitor who stays some days, someone who joins, an enemy, a wild creature.</summary>
    public class Node_Person : StoryNode
    {
        public string role = "visitor";
        public PawnKindDef kind; public int count = 1;
        public FactionChoice faction = FactionChoice.None; public FactionDef factionDef;
        public ArriveKind arrive = ArriveKind.WalkIn; public JoinKind join = JoinKind.Visit;
        public float stayDays = 3;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            var map = run.Map;
            if (map == null || kind == null) return 1;
            Faction fac = Runner.FactionFor(faction, factionDef, new EventContext { map = map });
            if (join == JoinKind.Hostile && (fac == null || !fac.HostileTo(Faction.OfPlayer))) fac = Find.FactionManager.RandomEnemyFaction(false, false, false);
            if (join == JoinKind.Visit && (fac == null || fac == Faction.OfPlayer || fac.HostileTo(Faction.OfPlayer)) && kind.RaceProps.Humanlike) fac = Find.FactionManager.RandomNonHostileFaction(false, false, false);
            if (join == JoinKind.Wild) fac = null;
            if (!CellFinder.TryFindRandomEdgeCellWith(c => map.reachability.CanReachColony(c) && !c.Fogged(map), map, CellFinder.EdgeRoadChance_Neutral, out var edge)) edge = CellFinder.RandomEdgeCell(map);
            var pawns = new List<Pawn>();
            for (int i = 0; i < Math.Max(1, count); i++)
            {
                var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, join == JoinKind.JoinColony ? Faction.OfPlayer : fac));
                pawns.Add(p);
                if (i == 0) { run.roles[role] = p; if (fac != null) run.homeFactions[role] = fac; }
            }
            if (arrive == ArriveKind.DropPod) DropPodUtility.DropThingsNear(DropCellFinder.TradeDropSpot(map), map, pawns.Cast<Thing>());
            else foreach (var p in pawns) GenSpawn.Spawn(p, arrive == ArriveKind.Near ? CellFinder.RandomClosewalkCellNear(map.Center, map, 10) : CellFinder.RandomClosewalkCellNear(edge, map, 4), map);
            if (join == JoinKind.Visit && fac != null && arrive != ArriveKind.DropPod)
            {
                if (!RCellFinder.TryFindRandomSpotJustOutsideColony(edge, map, out var chill)) chill = map.Center;
                LordMaker.MakeNewLord(fac, new LordJob_VisitColony(fac, chill, Mathf.RoundToInt(stayDays * 60000)), map, pawns);
            }
            if (join == JoinKind.Hostile && fac != null) LordMaker.MakeNewLord(fac, new LordJob_AssaultColony(fac), map, pawns);
            return 0;
        }
    }

    /// <summary>The role leaves the map (a colonist who joined for a while goes back to their faction).</summary>
    public class Node_Leave : StoryNode
    {
        public string role = "visitor";
        public override int Step(StoryRun run, StoryCursor cur)
        {
            var p = run.Role(role);
            if (p == null || p.Dead || !p.Spawned) return 0;
            if (p.Faction == Faction.OfPlayer)
            {
                run.homeFactions.TryGetValue(role, out var home);
                p.SetFaction(home ?? Find.FactionManager.RandomNonHostileFaction(false, false, false));
            }
            p.GetLord()?.RemovePawn(p);
            LordMaker.MakeNewLord(p.Faction, new LordJob_ExitMapBest(LocomotionUrgency.Walk, true), p.Map, new List<Pawn> { p });
            return 0;
        }
    }

    public enum RolePick { RandomColonist, RandomPrisoner, RandomColonyAnimal, Source }

    /// <summary>Picks someone already here for a role ("a random colonist gets sick"). No one -> next[1].</summary>
    public class Node_SetRole : StoryNode
    {
        public string role = "chosen"; public RolePick pick = RolePick.RandomColonist;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            var m = run.Map;
            Pawn p = null;
            if (m != null)
                switch (pick)
                {
                    case RolePick.RandomColonist: p = m.mapPawns.FreeColonistsSpawned.Where(x => !run.roles.Values.Contains(x)).RandomElementWithFallback() ?? m.mapPawns.FreeColonistsSpawned.RandomElementWithFallback(); break;   // somebody new to the story, if there is anybody
                    case RolePick.RandomPrisoner: p = m.mapPawns.PrisonersOfColonySpawned.RandomElementWithFallback(); break;
                    case RolePick.RandomColonyAnimal: p = m.mapPawns.SpawnedColonyAnimals.RandomElementWithFallback(); break;
                    case RolePick.Source: p = run.Role("source"); break;
                }
            if (p == null) return 1;
            run.roles[role] = p;
            return 0;
        }
    }

    /// <summary>Any Studio Events actions, done to a role (or around the colony when the role is empty).</summary>
    public class Node_Do : StoryNode
    {
        public string role;
        public List<EventAction> actions = new List<EventAction>();
        public override int Step(StoryRun run, StoryCursor cur)
        {
            var p = run.Role(role);
            var m = p?.MapHeld ?? run.Map;
            var c = new EventContext { self = p, holder = p, map = m, cell = p != null && p.SpawnedOrAnyParentSpawned ? p.PositionHeld : (m != null ? DropCellFinder.TradeDropSpot(m) : IntVec3.Invalid) };
            foreach (var a in actions)
            {
                if (a == null || (a.chance < 1f && !Rand.Chance(a.chance))) continue;
                try { if (a.Once || p == null && a.target != Target.NearbyPawns && a.target != Target.NearbyEnemies && a.target != Target.NearbyAllies) a.Do(c, p); else foreach (var t in Runner.Targets(a, c).ToList()) a.Do(c, t); }
                catch (Exception e) { Log.ErrorOnce("[Studio Stories] " + a.GetType().Name + ": " + e, a.GetHashCode()); }
            }
            return 0;
        }
    }

    /// <summary>A game event: a raid, visitors, a trader, a disease... (any IncidentDef). Failed -> next[1].</summary>
    public class Node_Incident : StoryNode
    {
        public IncidentDef incident; public float pointsFactor = 1f; public FactionDef faction;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            var m = run.Map;
            if (incident == null || m == null) return 1;
            var parms = StorytellerUtility.DefaultParmsNow(incident.category, m);
            parms.points *= pointsFactor; parms.forced = true;
            if (faction != null) parms.faction = Find.FactionManager.FirstFactionOfDef(faction);
            return incident.Worker.TryExecute(parms) ? 0 : 1;
        }
    }

    /// <summary>A place on the world map (a camp, a monster's lair, a stash...). When a caravan opens it, the monster
    /// (a role) and the item appear there. Checks "visited", "cleared" and "gone" look at it. No tile found -> next[1].</summary>
    public class Node_Place : StoryNode
    {
        public string place = "place";
        public SitePartDef sitePart; public bool hostile = false; public float threatPoints = 300;
        public int minTiles = 3, maxTiles = 9;
        public PawnKindDef monster; public string monsterRole = "monster"; public int monsterCount = 1;
        public ThingDef item; public int itemCount = 1;
        [MustTranslate] public string label; [MustTranslate] public string text;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            if (sitePart == null) return 1;
            if (!TileFinder.TryFindNewSiteTile(out var tile, minTiles, maxTiles)) return 1;
            var fac = hostile ? Find.FactionManager.RandomEnemyFaction(false, false, false) : null;
            var site = SiteMaker.MakeSite(sitePart, tile, fac, true, threatPoints);
            if (!string.IsNullOrEmpty(label)) site.customLabel = run.Fill(label);
            Find.WorldObjects.Add(site);
            run.places[place] = site;
            if (!string.IsNullOrEmpty(text)) Find.LetterStack.ReceiveLetter(run.Fill(label ?? run.def.LabelCap), run.Fill(text), LetterDefOf.NeutralEvent, new LookTargets(site));
            return 0;
        }
        public void Fill(StoryRun run, Map map)
        {
            if (monster != null)
                for (int i = 0; i < Math.Max(1, monsterCount); i++)
                {
                    var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(monster, monster.RaceProps.Humanlike ? Find.FactionManager.RandomEnemyFaction(false, false, false) : null));
                    GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(map.Center, map, 12), map);
                    if (!p.RaceProps.Humanlike) p.mindState?.mentalStateHandler?.TryStartMentalState(MentalStateDefOf.ManhunterPermanent, null, true);
                    if (i == 0 && !string.IsNullOrEmpty(monsterRole)) run.roles[monsterRole] = p;
                }
            if (item != null)
            {
                var t = ThingMaker.MakeThing(item, item.MadeFromStuff ? GenStuff.DefaultStuffFor(item) : null);
                t.stackCount = Math.Max(1, Math.Min(itemCount, item.stackLimit));
                GenPlace.TryPlaceThing(t, CellFinder.RandomClosewalkCellNear(map.Center, map, 6), map, ThingPlaceMode.Near);
            }
        }
    }

    /// <summary>Sets or adds to a number the story remembers (checks can look at it).</summary>
    public class Node_SetVar : StoryNode
    {
        public string var = "points"; public float value = 1; public bool add = true;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            run.vars.TryGetValue(var ?? "", out var v);
            run.vars[var ?? ""] = add ? v + value : value;
            return 0;
        }
    }

    /// <summary>Goes on through every next at once (branches that run side by side).</summary>
    public class Node_Split : StoryNode
    {
        public override int Step(StoryRun run, StoryCursor cur)
        {
            for (int i = 1; i < next.Count; i++) if (run.def.Node(next[i]) != null) run.cursors.Add(new StoryCursor { node = next[i], entered = Now });
            return 0;
        }
    }

    /// <summary>The end of the story (every branch stops), with an optional letter.</summary>
    public class Node_End : StoryNode
    {
        [MustTranslate] public string label; [MustTranslate] public string text; public bool success = true;
        public override int Step(StoryRun run, StoryCursor cur)
        {
            if (!string.IsNullOrEmpty(text)) Find.LetterStack.ReceiveLetter(run.Fill(label ?? run.def.LabelCap), run.Fill(text), success ? LetterDefOf.PositiveEvent : LetterDefOf.NegativeEvent, Look(run.roles.Values.FirstOrDefault(p => p != null && p.Spawned)));
            run.cursors.Clear();
            StoryRunner.Finish(run);
            return -2;
        }
    }
}

namespace __NS__
{
    /// <summary>"Talk to …": walk to the person, then open the Talk node's window (if it still waits for them).</summary>
    public class JobDriver_StoryTalk : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedOrNull(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var talk = ToilMaker.MakeToil("StudioStoryTalk");
            talk.initAction = () =>
            {
                var who = job.targetA.Thing as Pawn;
                foreach (var x in StoryRunner.TalksFor(who).ToList()) { x.node.Open(x.run, x.cur, pawn); break; }
            };
            talk.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return talk;
        }
    }
}
