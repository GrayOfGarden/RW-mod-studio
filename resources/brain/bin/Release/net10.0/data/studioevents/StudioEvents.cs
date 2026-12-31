// Studio Events: "when this happens -> do that" for RimWorld, made by RW-mod studio.
// This file is compiled into each mod that uses it, with its own namespace (__NS__ is replaced by the mod's
// prefix), so two mods made with the Studio never share or fight over it. No Harmony: every trigger comes
// from the game's own hooks (thing comps, hediff comps, gene classes, ability comps, a game component).
// Licence: MIT (this file only). It works the same on RimWorld 1.6 and 1.7.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.Sound;

namespace __NS__
{
    // ---------------------------------------------------------------------------------------------------------
    // The data written in the XML
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>What starts a rule.</summary>
    public enum Trigger
    {
        Spawned, Destroyed, Damaged, Died, Eaten, Equipped, Unequipped, Used, EveryTicks, Fleeing, Downed,
        Added, Removed, SeverityReached, SeverityFull, ImmunityFull, Cast, Hit, PawnNear, Made, HolderDied, TabButton, PartAdded, GrewUp, GaveBirth, Collected, KeyPressed,
        UsedOn, GameStart, GameStartEach, RitualGood, RitualBad, RitualBest, RitualWorst, RitualEach, DidDeed, Landed,   // step 8 (Extras.cs)
        Killed,   // round V: the person (or the holder of the thing) killed someone - Other = the one killed
        NestWoke, NestBorn, NestDied, NestAllDead, NestNeedsCare, NestCared, NestGave, NestSpread, NestGrown,   // the moments of a living nest (Nests.cs)
        HealthFalls, HealthRises, HediffReached, HediffGone, HolderHit, EventStarts, EventEnds, IncidentHappens, NightFalls, MorningComes,   // things that become true (Runner.Levels)
        Enjoyed,   // somebody comes to admire it, or to have fun with it (a sculpture, a game table) - Other = that person
        Stored, TakenOut,   // a pile is put in a storage, or leaves it (Storage.cs) - Other = who carries it
        Sown, Harvested,   // a plant - Other = who did it
        AgeFilled, AgeReady, AgeTaken,   // a building where things age (Aging.cs): something is put in, it is ready, it is taken out - Other = who did it
        AteLiked, AteDisliked, AteSame, AteVaried,   // a person and a meal (Kitchen.cs): their favourite taste, the one they cannot stand, the same again, something new each time - Other = the dish
        MagazineEmpty, OutOfAmmo, Reloaded,   // a gun (Ammo.cs): its magazine is empty, and there is nothing left to load, it is loaded again - Other = the gun
        LessonDone,   // somebody has learnt a lesson (School.cs) - Other = the place, or the master
        RoutineStarts, RoutineStep, RoutineDone,   // several steps in a row (Routines.cs): somebody begins, ends one step, ends it all - Other = what they had to do with
        ClassStarts, ClassEnds,   // a place where they learn (School.cs) - Other = the teacher
        Portrayed, PortrayedDied,   // a statue takes the look of somebody, and that person dies (Portraits.cs) - Other = that person
    }

    /// <summary>Who an action is done to.</summary>
    public enum Target
    {
        Self,            // the thing or person the rule belongs to (a hediff's or gene's person)
        Holder,          // the person wearing or holding the thing (for a person: themselves)
        Other,           // the other one in the event: attacker, killer, eater, wearer, user, the one hit or targeted
        NearbyPawns, NearbyEnemies, NearbyAllies,
    }

    public enum FactionChoice { None, SameAsSource, Player, Hostile, Def }
    public enum Near { Any, Colonist, Enemy, Animal, Person }

    /// <summary>Who somebody is for somebody else.</summary>
    public enum Bond { Any, Same, Lover, Family, Friend, Rival }

    public static class StudioBonds
    {
        public static Func<Thing, Pawn> Shown;     // set by Portraits.cs, when the mod has statues of people
        /// <summary>The person a rule is about: the one a statue shows, or who has the thing (or the person of the rule).</summary>
        public static Pawn About(EventContext c) => (c.self != null && Shown != null ? Shown(c.self) : null) ?? c.holder;
        public static bool Is(Bond b, Pawn who, Pawn of)
        {
            if (b == Bond.Any) return true; if (who == null || of == null) return false;
            if (b == Bond.Same) return who == of; if (who == of || who.relations == null || of.relations == null) return false;
            switch (b)
            {
                case Bond.Lover: return LovePartnerRelationUtility.LovePartnerRelationExists(who, of) || LovePartnerRelationUtility.ExLovePartnerRelationExists(who, of) && of.Dead;
                case Bond.Family: return who.relations.FamilyByBlood.Contains(of) || who.GetSpouses(true).Contains(of);
                case Bond.Friend: return who.relations.OpinionOf(of) >= Pawn_RelationsTracker.FriendOpinionThreshold;
                case Bond.Rival: return who.relations.OpinionOf(of) <= Pawn_RelationsTracker.RivalOpinionThreshold;
                default: return true;
            }
        }
    }

    /// <summary>A condition about the thing of the rule (StudioThingWhen in Colours.cs).</summary>
    public abstract class RuleWhen { public abstract bool Is(Thing t, Pawn holder); }

    /// <summary>One rule: a trigger, a few conditions, and the actions done in order.</summary>
    public class EventRule
    {
        public Trigger on = Trigger.EveryTicks;
        public int interval = 2500;          // EveryTicks: how often (2500 ticks = 1 in-game hour)
        public float value = 0.5f;           // SeverityReached: the severity to reach
        public float chance = 1f;            // 0..1
        public int cooldownTicks = 0;        // the least time between two runs
        public int maxTimes = -1;            // -1 = no limit
        public HediffDef hediff;             // HediffReached, HediffGone: which one (value = the severity to reach)
        public GameConditionDef condition;   // EventStarts, EventEnds: which world event
        public IncidentDef incident;         // IncidentHappens: which event of the storyteller
        public bool ofHolder = false;        // HealthFalls, HealthRises on something worn or held: the health of who has it, not its own
        public Near nearWho = Near.Enemy;    // PawnNear: who counts (value = how far, in cells)
        public bool onlyPlayer = false;      // only for people of the player's colony
        public bool onlyHumanlike = false;
        public HediffDef needsHediff;        // only when the person has this hediff
        public float minSeverity = -1f, maxSeverity = -1f;   // hediff rules: only inside this severity
        public string minQuality, maxQuality;   // things with quality: only for this quality range (Awful, Poor, Normal, Good, Excellent, Masterwork, Legendary)
        public string button;                   // TabButton: which button of its tab (or of the unit) - "mode:Guard" = when set to that mode, "arrived" = a unit got where it was sent
        public string mode;                     // units (CompStudioUnit): only while in this mode
        public string gender;                   // only for Male or Female pawns (empty: anyone)
        public HistoryEventDef deed;            // DidDeed (precepts): the deed that starts the rule
        public string setting; public float settingAtLeast = 0.5f;   // only while this mod setting (Options) is at least this (a switch: on)
        // round V: conditions on the other one (the one killed, hit, near...) and on the holder's health
        public Near otherIs = Near.Any;         // the other one is: anyone, a colonist, an enemy, an animal, a person
        public Bond otherBond = Bond.Any;       // who the other one is for the one of the rule (or for the one a statue shows): the same, a lover, family, a friend, a rival
        public HediffDef otherNeedsHediff;      // the other one has this hediff (a stand user killed by a stand user...)
        public GeneDef otherNeedsGene, needsGene;   // the other one / the holder has this gene
        public float healthBelow = -1f;         // only while the holder's health is below this (0.3 = badly hurt; -1 = any)
        public float healthAbove = -1f;
        public List<RuleWhen> when;             // conditions about the thing itself: night, damaged, without power, how many live in its nest... (all of them)
        [MustTranslate] public string label; // a name for the player (shown nowhere in the game, kept for the Studio)
        public List<EventAction> actions = new List<EventAction>();
    }

    /// <summary>What a rule does. Each action has its own chance and target.</summary>
    public abstract class EventAction
    {
        public float chance = 1f;
        public Target target = Target.Self;
        public float radius = 6f;            // nearby targets
        public int delayTicks = 0;           // wait this long after the rule starts (2500 = an hour, 60 = a second)
        public float radiusPerDay = 0f;      // the radius grows every day since the thing appeared (a spreading cloud)
        public float maxRadius = 0f;         // 0 = no limit
        public float RadiusNow(EventContext c) { float r = radius + radiusPerDay * c.ageDays; return maxRadius > 0 ? Math.Min(r, maxRadius) : r; }
        public abstract void Do(EventContext c, Thing t);
        // Actions that do not need a target (a message, an incident) say so: they run once.
        public virtual bool Once => false;
    }

    /// <summary>Where and to whom something happened.</summary>
    public class EventContext
    {
        public bool again;   // the same cast reaching one more target of its area
        public Thing self;                   // the thing or person the rule belongs to
        public Pawn holder;                  // its wearer/holder (or the person itself)
        public Thing other;                  // the other one in the event
        public Hediff hediff;                // hediff rules: the hediff
        public Map map;
        public IntVec3 cell;
        public Thing Source => (Thing)holder ?? self;
        public float ageDays;                // days since the rule's host first ran (for growing radii)
        public string button;                // TabButton: the button pressed
        public HistoryEventDef deed;         // DidDeed: what was done
        public string pick;                  // what the last "pick from a pool" gave ({PICK} in messages)
    }

    // ---------------------------------------------------------------------------------------------------------
    // Running the rules
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>Per host: when each rule last ran, how many times, and the "already reached" marks.</summary>
    public class RuleState : IExposable
    {
        public List<int> last = new List<int>();
        public List<int> times = new List<int>();
        public List<bool> armed = new List<bool>();
        public int born = -1;                // when the host first ran (for growing radii)
        public Dictionary<int, HashSet<int>> near = new Dictionary<int, HashSet<int>>();   // PawnNear: who was near last time (not saved)
        public int lastNear = -999999, lastLevel = -999999, lastHarm = int.MinValue, lastEnjoyed = -999999;   // not saved
        public HashSet<int> enjoying = new HashSet<int>();                                 // Enjoyed: who is there now (not saved)
        public Dictionary<int, int> happened = new Dictionary<int, int>();                // IncidentHappens: the last one seen (not saved)
        public void Fit(int n)
        {
            if (born < 0) born = Runner.Now;
            while (last.Count < n) last.Add(-999999);
            while (times.Count < n) times.Add(0);
            while (armed.Count < n) armed.Add(true);
        }
        public void ExposeData()
        {
            Scribe_Collections.Look(ref last, "last", LookMode.Value);
            Scribe_Collections.Look(ref times, "times", LookMode.Value);
            Scribe_Collections.Look(ref armed, "armed", LookMode.Value);
            Scribe_Values.Look(ref born, "born", -1);
            if (last == null) last = new List<int>();
            if (times == null) times = new List<int>();
            if (armed == null) armed = new List<bool>();
        }
    }

    public static class Runner
    {
        public static int Now => Find.TickManager?.TicksGame ?? 0;

        /// <summary>Runs every rule of this trigger whose conditions hold.</summary>
        /// <summary>Whoever is being killed while the "killed" rules run: the game is still in the middle of its death, so those rules leave it alone.</summary>
        public static Thing Dying;
        public static void Fire(List<EventRule> rules, RuleState st, Trigger on, EventContext c)
        {
            if (rules == null) return;
            if (on != Trigger.Killed) { FireAll(rules, st, on, c); return; }
            var before = Dying; Dying = c.other;
            try { FireAll(rules, st, on, c); } finally { Dying = before; }
        }
        static void FireAll(List<EventRule> rules, RuleState st, Trigger on, EventContext c)
        {
            st.Fit(rules.Count);
            for (int i = 0; i < rules.Count; i++)
            {
                var r = rules[i];
                if (r.on != on) continue;
                if (!Allowed(r, st, i, c)) continue;
                Run(r, st, i, c);
            }
        }

        public static bool Allowed(EventRule r, RuleState st, int i, EventContext c)
        {
            if (r.maxTimes >= 0 && st.times[i] >= r.maxTimes) return false;
            if (r.when != null && c.self != null) foreach (var w in r.when) if (w != null && !w.Is(c.self, c.holder)) return false;
            if (r.cooldownTicks > 0 && Now - st.last[i] < r.cooldownTicks) return false;
            var p = c.holder;
            if (r.onlyPlayer && (p == null || p.Faction != Faction.OfPlayer)) return false;
            if (r.onlyHumanlike && (p == null || !p.RaceProps.Humanlike)) return false;
            if (!string.IsNullOrEmpty(r.setting) && StudioSettings.Get(r.setting) < r.settingAtLeast) return false;
            if (!string.IsNullOrEmpty(r.gender) && (p == null || !string.Equals(p.gender.ToString(), r.gender, StringComparison.OrdinalIgnoreCase))) return false;
            if (r.on == Trigger.TabButton && !string.Equals(r.button ?? "", c.button ?? "", StringComparison.OrdinalIgnoreCase)) return false;
            if (r.on == Trigger.DidDeed && r.deed != c.deed) return false;
            if (!string.IsNullOrEmpty(r.mode) && !string.Equals(c.self?.TryGetComp<CompStudioUnit>()?.ModeLabel ?? "", r.mode, StringComparison.OrdinalIgnoreCase)) return false;
            if (r.needsHediff != null && (p == null || p.health.hediffSet.GetFirstHediffOfDef(r.needsHediff) == null)) return false;
            if (r.needsGene != null && (p?.genes == null || !p.genes.HasActiveGene(r.needsGene))) return false;
            if (r.healthBelow >= 0f && (p == null || p.health.summaryHealth.SummaryHealthPercent >= r.healthBelow)) return false;
            if (r.healthAbove >= 0f && (p == null || p.health.summaryHealth.SummaryHealthPercent <= r.healthAbove)) return false;
            var op = c.other as Pawn;
            if (r.otherIs != Near.Any && (op == null || !NearMatches(r.otherIs, op, c))) return false;
            if (r.otherBond != Bond.Any && !StudioBonds.Is(r.otherBond, op, StudioBonds.About(c))) return false;
            if (r.otherNeedsHediff != null && (op == null || op.health.hediffSet.GetFirstHediffOfDef(r.otherNeedsHediff) == null)) return false;
            if (r.otherNeedsGene != null && (op?.genes == null || !op.genes.HasActiveGene(r.otherNeedsGene))) return false;
            if (c.hediff != null && r.minSeverity >= 0 && c.hediff.Severity < r.minSeverity) return false;
            if (c.hediff != null && r.maxSeverity >= 0 && c.hediff.Severity > r.maxSeverity) return false;
            if (!string.IsNullOrEmpty(r.minQuality) || !string.IsNullOrEmpty(r.maxQuality))
            {
                var q = c.self?.TryGetComp<CompQuality>();
                if (q == null) return false;
                if (!string.IsNullOrEmpty(r.minQuality) && Enum.TryParse<QualityCategory>(r.minQuality, out var lo) && q.Quality < lo) return false;
                if (!string.IsNullOrEmpty(r.maxQuality) && Enum.TryParse<QualityCategory>(r.maxQuality, out var hi) && q.Quality > hi) return false;
            }
            if (r.chance < 1f && !Rand.Chance(r.chance)) { st.last[i] = Now; return false; }
            return true;
        }

        public static void Run(EventRule r, RuleState st, int i, EventContext c)
        {
            st.last[i] = Now;
            st.times[i]++;
            if (r.on == Trigger.Killed && Prefs.DevMode && SelfTest.On) StudioStandTest.killedRules++;
            c.ageDays = st.born >= 0 ? (Now - st.born) / 60000f : 0f;
            // dev mode: one line per rule run, so a modder can see their rules work (Debug log)
            if (Prefs.DevMode) Log.Message("[Studio Events] " + r.on + " on " + (c.self?.LabelShort ?? "?") + (c.other != null ? " (other: " + c.other.LabelShort + ")" : "") + ": " + r.actions.Count + " action(s)");
            if (c.map == null) { c.map = c.Source?.MapHeld; }
            if (!c.cell.IsValid && c.Source != null) c.cell = c.Source.PositionHeld;
            // the actions in order; one with delayTicks waits (counted from the start of the rule), so a rule can be a chain of steps
            foreach (var a in r.actions)
            {
                if (a != null && c.again && a.target != Target.Other) continue;
                if (a == null || (a.chance < 1f && !Rand.Chance(a.chance))) continue;
                if (a.delayTicks > 0) { GameComponent_Delayed.Add(a, c, a.delayTicks); continue; }
                try { DoAction(a, c); }
                catch (Exception e) { Log.ErrorOnce("[Studio Events] " + a.GetType().Name + ": " + e, a.GetHashCode()); }
            }
        }

        public static void DoAction(EventAction a, EventContext c)
        {
            if (a.Once) { a.Do(c, c.Source); return; }
            foreach (var t in Targets(a, c).ToList()) a.Do(c, t);
        }

        public static IEnumerable<Thing> Targets(EventAction a, EventContext c)
        {
            switch (a.target)
            {
                case Target.Self: if (c.self != null) yield return c.self; break;
                case Target.Holder: if (c.holder != null) yield return c.holder; else if (c.self != null) yield return c.self; break;
                case Target.Other: if (c.other != null) yield return c.other; break;
                default:
                {
                    if (c.map == null || !c.cell.IsValid) yield break;
                    var src = c.Source;                                   // a pawn, or a thing with a faction (a trap)
                    foreach (var p in c.map.mapPawns.AllPawnsSpawned.ToList())
                    {
                        if (p == c.Source || p == Dying || p.Position.DistanceTo(c.cell) > a.RadiusNow(c)) continue;
                        bool hostile = src != null && p.HostileTo(src);
                        if (a.target == Target.NearbyEnemies && !hostile) continue;
                        if (a.target == Target.NearbyAllies && (hostile || src == null || src.Faction == null || p.Faction != src.Faction)) continue;
                        yield return p;
                    }
                    break;
                }
            }
        }

        // Periodic and "became true" triggers, the same for every host (things, hediffs, genes, traits).
        public static void Tick(List<EventRule> rules, RuleState st, EventContext c, ref bool wasDowned, ref bool wasFleeing)
        {
            if (rules == null) return;
            st.Fit(rules.Count);
            int now = Now;
            var p = c.holder;
            for (int i = 0; i < rules.Count; i++)
            {
                var r = rules[i];
                if (r.on == Trigger.EveryTicks && now - st.last[i] >= Math.Max(1, r.interval))
                {
                    if (st.last[i] < -100000) { st.last[i] = now; continue; }   // the first interval starts now
                    if (Allowed(r, st, i, c)) Run(r, st, i, c); else st.last[i] = now;
                }
            }
            // PawnNear: someone (of the chosen kind) comes within "value" cells; looked at once a second
            if (now - st.lastNear >= 60 && c.map != null && c.cell.IsValid && rules.Any(x => x.on == Trigger.PawnNear))
            {
                st.lastNear = now;
                var all = c.map.mapPawns.AllPawnsSpawned.ToList();
                for (int i = 0; i < rules.Count; i++)
                {
                    var r = rules[i];
                    if (r.on != Trigger.PawnNear) continue;
                    var set = new HashSet<int>();
                    st.near.TryGetValue(i, out var before);
                    foreach (var q in all)
                    {
                        if (q == c.Source || q.Dead || q.Position.DistanceTo(c.cell) > r.value || !NearMatches(r.nearWho, q, c)) continue;
                        set.Add(q.thingIDNumber);
                        if (before != null && before.Contains(q.thingIDNumber)) continue;
                        var cc = new EventContext { self = c.self, holder = c.holder, other = q, hediff = c.hediff, map = c.map, cell = c.cell };
                        if (Allowed(r, st, i, cc)) Run(r, st, i, cc);
                    }
                    st.near[i] = set;
                }
            }
            // Enjoyed: someone is here for their free time (looking at the art, playing); once for each visit
            if (now - st.lastEnjoyed >= 60 && c.self != null && c.map != null && c.self.Spawned && rules.Any(x => x.on == Trigger.Enjoyed))
            {
                st.lastEnjoyed = now; var here = new HashSet<int>(); var come = new List<Pawn>();
                foreach (var q in c.map.mapPawns.AllPawnsSpawned)
                {
                    var j = q.CurJob; if (j == null || j.def.joyKind == null || q.pather == null || q.pather.Moving) continue;
                    if (j.targetA.Thing != c.self && j.targetB.Thing != c.self && j.targetC.Thing != c.self) continue;
                    here.Add(q.thingIDNumber); if (!st.enjoying.Contains(q.thingIDNumber)) come.Add(q);
                }
                st.enjoying = here;
                foreach (var q in come) Fire(rules, st, Trigger.Enjoyed, new EventContext { self = c.self, holder = c.holder, other = q, hediff = c.hediff, map = c.map, cell = c.cell });
            }
            if (now - st.lastLevel >= 60) { st.lastLevel = now; Levels(rules, st, c); }
            if (p != null)
            {
                bool downed = p.Downed;
                if (downed && !wasDowned) Fire(rules, st, Trigger.Downed, c);
                wasDowned = downed;
                bool fleeing = p.MentalStateDef == MentalStateDefOf.PanicFlee || (p.CurJobDef != null && p.CurJobDef.defName.Contains("Flee"));
                if (fleeing && !wasFleeing) Fire(rules, st, Trigger.Fleeing, c);
                wasFleeing = fleeing;
            }
        }

        public static bool Night(Map map) => GenCelestial.CurCelestialSunGlow(map) < 0.35f;
        static float Health(EventRule r, EventContext c) => c.self != null && !(c.self is Pawn) && !r.ofHolder ? (c.self.def.useHitPoints ? c.self.HitPoints / (float)c.self.MaxHitPoints : 1f) : c.holder != null ? c.holder.health.summaryHealth.SummaryHealthPercent : 1f;
        /// <summary>The events started by rules (the game only remembers those of the storyteller).</summary>
        public static readonly Dictionary<string, int> Happened = new Dictionary<string, int>();
        static int LastTime(Map map, IncidentDef d) { int a = map.StoryState.lastFireTicks.TryGetValue(d, out var x) ? x : -1; return Happened.TryGetValue(map.uniqueID + "|" + d.defName, out var y) && y <= Now ? Math.Max(a, y) : a; }
        /// <summary>The triggers of things that become true (health at X%, an event begins...): once each time it happens. Looked at once a second, and at once when it is hurt.</summary>
        public static void Levels(List<EventRule> rules, RuleState st, EventContext c)
        {
            if (rules == null) return; st.Fit(rules.Count); var p = c.holder; if (p != null && p.Dead) return;
            for (int i = 0; i < rules.Count; i++)
            {
                var r = rules[i]; bool on, end = false;
                switch (r.on)
                {
                    case Trigger.HealthFalls: on = Health(r, c) <= r.value; break;
                    case Trigger.HealthRises: on = Health(r, c) < r.value; end = true; break;
                    case Trigger.HediffReached: case Trigger.HediffGone: { if (r.hediff == null || p == null) continue; var h = p.health.hediffSet.GetFirstHediffOfDef(r.hediff); end = r.on == Trigger.HediffGone; on = h != null && (end || h.Severity >= r.value); break; }
                    case Trigger.EventStarts: case Trigger.EventEnds: if (r.condition == null || c.map == null) continue; on = c.map.gameConditionManager.ConditionIsActive(r.condition); end = r.on == Trigger.EventEnds; break;
                    case Trigger.NightFalls: case Trigger.MorningComes: if (c.map == null) continue; on = Night(c.map); end = r.on == Trigger.MorningComes; break;
                    case Trigger.IncidentHappens:
                    {
                        if (r.incident == null || c.map == null) continue; int t = LastTime(c.map, r.incident); bool known = st.happened.TryGetValue(i, out var seen); st.happened[i] = t;
                        if (known && t > seen && Allowed(r, st, i, c)) Run(r, st, i, c); continue;
                    }
                    default: continue;
                }
                // an end is told only after it was seen on
                bool go = end ? !on && !st.armed[i] : on && st.armed[i]; st.armed[i] = !on;
                if (go && Allowed(r, st, i, c)) Run(r, st, i, c); if (p != null && p.Dead || c.self != null && c.self.Destroyed) return;
            }
            if (p?.mindState != null) { int harm = p.mindState.lastHarmTick; if (st.lastHarm != int.MinValue && harm > st.lastHarm) { var who = new EventContext { self = c.self, holder = p, other = p.mindState.meleeThreat ?? p.mindState.enemyTarget, hediff = c.hediff, map = c.map, cell = c.cell }; st.lastHarm = harm; Fire(rules, st, Trigger.HolderHit, who); } else st.lastHarm = harm; }
        }

        public static bool NearMatches(Near who, Pawn q, EventContext c)
        {
            switch (who)
            {
                case Near.Colonist: return q.IsColonist;
                case Near.Enemy: return q.HostileTo(Faction.OfPlayer) || (c.Source != null && c.Source.Faction != null && q.HostileTo(c.Source.Faction));
                case Near.Animal: return q.RaceProps.Animal;
                case Near.Person: return q.RaceProps.Humanlike;
                default: return true;
            }
        }

        public static Faction FactionFor(FactionChoice f, FactionDef def, EventContext c)
        {
            switch (f)
            {
                case FactionChoice.SameAsSource: return c.Source?.Faction;
                case FactionChoice.Player: return Faction.OfPlayer;
                case FactionChoice.Hostile: return Find.FactionManager.RandomEnemyFaction(false, false, false);
                case FactionChoice.Def: return def != null ? Find.FactionManager.FirstFactionOfDef(def) : null;
                default: return null;
            }
        }
        public static IntVec3 CellOf(Thing t, EventContext c) => t != null && t.SpawnedOrAnyParentSpawned ? t.PositionHeld : c.cell;
        public static Map MapOf(Thing t, EventContext c) => t != null && t.MapHeld != null ? t.MapHeld : c.map;
    }

    // ---------------------------------------------------------------------------------------------------------
    // Hosts: where the rules live
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>On any thing: items, weapons, apparel, buildings, animals and people (race comps).</summary>
    public class CompProperties_Events : CompProperties
    {
        public List<EventRule> rules = new List<EventRule>();
        public CompProperties_Events() { compClass = typeof(CompEvents); }
    }

    public class CompEvents : ThingComp
    {
        RuleState st = new RuleState();
        bool wasDowned, wasFleeing;
        public CompProperties_Events Props => (CompProperties_Events)props;
        Pawn Holder => parent as Pawn ?? (parent.ParentHolder as Pawn_ApparelTracker)?.pawn ?? (parent.ParentHolder as Pawn_EquipmentTracker)?.pawn ?? (parent.ParentHolder as Pawn_InventoryTracker)?.pawn;
        EventContext Ctx(Thing other = null) => new EventContext { self = parent, holder = Holder, other = other, map = parent.MapHeld, cell = parent.SpawnedOrAnyParentSpawned ? parent.PositionHeld : IntVec3.Invalid };
        void Fire(Trigger on, Thing other = null) => Runner.Fire(Props.rules, st, on, Ctx(other));
        public void FireButton(string button) { var c = Ctx(); c.button = button; Runner.Fire(Props.rules, st, Trigger.TabButton, c); }
        public void FireExternal(Trigger on, Thing other) => Fire(on, other);
        /// <summary>The item was used on someone: Holder = who used it, Other = the one it was used on.</summary>
        public void FireUsedOn(Pawn user, Thing target) { var c = Ctx(target); c.holder = user; c.map = target?.MapHeld ?? user?.MapHeld; c.cell = target != null && target.SpawnedOrAnyParentSpawned ? target.PositionHeld : c.cell; Runner.Fire(Props.rules, st, Trigger.UsedOn, c); }
        public bool Has(Trigger on) => Props.rules.Any(r => r.on == on);
        // a weapon (or apparel) whose holder killed someone: the game says who held it, the one killed is their last target
        public override void Notify_KilledPawn(Pawn pawn) { base.Notify_KilledPawn(pawn); if (parent != pawn && Has(Trigger.Killed)) { var c = Ctx(pawn?.LastAttackedTarget.Thing); if (pawn != null) c.holder = pawn; Runner.Fire(Props.rules, st, Trigger.Killed, c); } }

        Pawn madeBy; bool madeDone;
        public override void PostSpawnSetup(bool respawningAfterLoad)
        {
            base.PostSpawnSetup(respawningAfterLoad);
            if (respawningAfterLoad) return;
            Fire(Trigger.Spawned);
            // "made": a crafted item when it is first put down (its quality is set by then); a building when it is finished
            if (!madeDone && (madeBy != null || parent.def.category == ThingCategory.Building)) { madeDone = true; var by = madeBy; madeBy = null; Fire(Trigger.Made, by); }
        }
        public override void Notify_RecipeProduced(Pawn pawn) { base.Notify_RecipeProduced(pawn); madeBy = pawn; }
        public override void Notify_WearerDied() { base.Notify_WearerDied(); var c = Ctx(); Runner.Fire(Props.rules, st, Trigger.HolderDied, c); }
        public override void PostDestroy(DestroyMode mode, Map previousMap)
        {
            base.PostDestroy(mode, previousMap);
            if (mode == DestroyMode.Vanish || mode == DestroyMode.WillReplace) return;
            var c = Ctx(); c.map = previousMap; if (!c.cell.IsValid) c.cell = parent.Position;
            Runner.Fire(Props.rules, st, Trigger.Destroyed, c);
        }
        public override void PostPostApplyDamage(DamageInfo dinfo, float totalDamageDealt) { base.PostPostApplyDamage(dinfo, totalDamageDealt); Fire(Trigger.Damaged, dinfo.Instigator); if (!parent.Destroyed && (Has(Trigger.HealthFalls) || Has(Trigger.HealthRises))) Runner.Levels(Props.rules, st, Ctx(dinfo.Instigator)); }
        public override void Notify_Killed(Map prevMap, DamageInfo? dinfo = null)
        {
            base.Notify_Killed(prevMap, dinfo);
            var c = Ctx(dinfo?.Instigator); c.map = prevMap; if (!c.cell.IsValid) c.cell = parent.Position;
            Runner.Fire(Props.rules, st, Trigger.Died, c);
        }
        public override void PostIngested(Pawn ingester) { base.PostIngested(ingester); var c = Ctx(ingester); c.holder = ingester; c.map = ingester.MapHeld; c.cell = ingester.PositionHeld; Runner.Fire(Props.rules, st, Trigger.Eaten, c); }
        public override void Notify_Equipped(Pawn pawn) { base.Notify_Equipped(pawn); var c = Ctx(pawn); c.holder = pawn; Runner.Fire(Props.rules, st, Trigger.Equipped, c); }
        public override void Notify_Unequipped(Pawn pawn)
        {
            base.Notify_Unequipped(pawn);
            var c = Ctx(pawn); c.holder = pawn;
            // a weapon drops when its holder dies: that is "holder died", not "dropped"
            if (pawn != null && pawn.Dead) { c.map = pawn.MapHeld ?? c.map; c.cell = pawn.PositionHeld; Runner.Fire(Props.rules, st, Trigger.HolderDied, c); }
            else Runner.Fire(Props.rules, st, Trigger.Unequipped, c);
        }
        public override void Notify_Downed() { base.Notify_Downed(); }
        public override void CompTick() { base.CompTick(); DoTick(); }
        public override void CompTickRare() { base.CompTickRare(); DoTick(); }
        public override void CompTickLong() { base.CompTickLong(); if (!sownDone && parent is Plant g && g.sown && g.Growth > 0f) WasSown(null); DoTick(); }
        bool sownDone; public void WasSown(Pawn by) { if (sownDone) return; sownDone = true; Fire(Trigger.Sown, by); }
        public override IEnumerable<ThingDefCountClass> GetAdditionalHarvestYield() { Fire(Trigger.Harvested, parent.MapHeld?.mapPawns.AllPawnsSpawned.FirstOrDefault(p => p.CurJob != null && p.CurJob.targetA.Thing == parent && p.Position.InHorDistOf(parent.PositionHeld, 3f))); yield break; }
        public override void CompTickInterval(int delta) { base.CompTickInterval(delta); DoTick(); }
        void DoTick() { if (parent.MapHeld == null) return; Runner.Tick(Props.rules, st, Ctx(), ref wasDowned, ref wasFleeing); }
        // "When it hits" (a weapon's bullet or melee attack landed): Other = the one hit, Holder = who attacked
        public void FireHit(Thing hit, Pawn attacker)
        {
            var c = Ctx(hit); if (attacker != null) c.holder = attacker;
            c.map = hit?.MapHeld ?? parent.MapHeld; c.cell = hit != null && hit.SpawnedOrAnyParentSpawned ? hit.PositionHeld : c.cell;
            Runner.Fire(Props.rules, st, Trigger.Hit, c);
        }
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref sownDone, "studioSown"); Scribe_Deep.Look(ref st, "studioEvents"); if (st == null) st = new RuleState(); Scribe_Values.Look(ref madeDone, "studioMadeDone"); Scribe_References.Look(ref madeBy, "studioMadeBy"); }
    }

    /// <summary>"When used" (a serum, a button): the person who used it is Other and Holder.</summary>
    public class CompProperties_UseEvents : CompProperties_UseEffect
    {
        public List<EventRule> rules = new List<EventRule>();
        public CompProperties_UseEvents() { compClass = typeof(CompUseEvents); }
    }
    public class CompUseEvents : CompUseEffect
    {
        RuleState st = new RuleState();
        public override void DoEffect(Pawn usedBy)
        {
            base.DoEffect(usedBy);
            var c = new EventContext { self = parent, holder = usedBy, other = usedBy, map = usedBy.MapHeld, cell = usedBy.PositionHeld };
            Runner.Fire(((CompProperties_UseEvents)props).rules, st, Trigger.Used, c);
        }
        public override void PostExposeData() { base.PostExposeData(); Scribe_Deep.Look(ref st, "studioUseEvents"); if (st == null) st = new RuleState(); }
    }

    /// <summary>On a hediff: added, removed, severity reached, full severity, immunity won, died, damaged, every so often.</summary>
    public class HediffCompProperties_Events : HediffCompProperties
    {
        public List<EventRule> rules = new List<EventRule>();
        public HediffCompProperties_Events() { compClass = typeof(HediffComp_Events); }
    }
    public class HediffComp_Events : HediffComp
    {
        RuleState st = new RuleState();
        bool wasDowned, wasFleeing, fullDone, immuneDone;
        public HediffCompProperties_Events Props => (HediffCompProperties_Events)props;
        EventContext Ctx(Thing other = null) => new EventContext { self = Pawn, holder = Pawn, other = other, hediff = parent, map = Pawn.MapHeld, cell = Pawn.SpawnedOrAnyParentSpawned ? Pawn.PositionHeld : IntVec3.Invalid };
        // "100%": the lethal severity when there is one, else the most it can reach (1 when the def sets none)
        float Full => parent.def.lethalSeverity > 0 ? parent.def.lethalSeverity : (parent.def.maxSeverity < 1000f ? parent.def.maxSeverity : 1f);

        public void FireExternal(Trigger on, Thing other) { if (Pawn != null) Runner.Fire(Props.rules, st, on, Ctx(other)); }
        public override void CompPostPostAdd(DamageInfo? dinfo) { base.CompPostPostAdd(dinfo); Runner.Fire(Props.rules, st, Trigger.Added, Ctx(dinfo?.Instigator)); }
        public override void CompPostPostRemoved() { base.CompPostPostRemoved(); Runner.Fire(Props.rules, st, Trigger.Removed, Ctx()); }
        public override void Notify_PawnDied(DamageInfo? dinfo, Hediff culprit = null) { base.Notify_PawnDied(dinfo, culprit); Runner.Fire(Props.rules, st, Trigger.Died, Ctx(dinfo?.Instigator)); }
        public override void Notify_PawnPostApplyDamage(DamageInfo dinfo, float totalDamageDealt) { base.Notify_PawnPostApplyDamage(dinfo, totalDamageDealt); Runner.Fire(Props.rules, st, Trigger.Damaged, Ctx(dinfo.Instigator)); }
        public override void Notify_KilledPawn(Pawn victim, DamageInfo? dinfo) { base.Notify_KilledPawn(victim, dinfo); Runner.Fire(Props.rules, st, Trigger.Killed, Ctx(victim)); }
        public override void CompPostTick(ref float severityAdjustment) { base.CompPostTick(ref severityAdjustment); DoTick(); }
        public override void CompPostTickInterval(ref float severityAdjustment, int delta) { base.CompPostTickInterval(ref severityAdjustment, delta); DoTick(); }
        void DoTick()
        {
            if (Pawn == null || Pawn.Dead) return;
            var rules = Props.rules;
            st.Fit(rules.Count);
            var c = Ctx();
            Runner.Tick(rules, st, c, ref wasDowned, ref wasFleeing);
            float sev = parent.Severity;
            for (int i = 0; i < rules.Count; i++)
            {
                var r = rules[i];
                if (r.on != Trigger.SeverityReached) continue;
                if (sev >= r.value && st.armed[i]) { st.armed[i] = false; if (Runner.Allowed(r, st, i, c)) Runner.Run(r, st, i, c); }
                else if (sev < r.value) st.armed[i] = true;
            }
            if (!fullDone && sev >= Full - 0.0001f) { fullDone = true; Runner.Fire(rules, st, Trigger.SeverityFull, Ctx()); }
            if (!immuneDone && Pawn.health?.immunity != null && Pawn.health.immunity.GetImmunity(parent.def) >= 0.999f) { immuneDone = true; Runner.Fire(rules, st, Trigger.ImmunityFull, Ctx()); }
        }
        public override void CompExposeData()
        {
            base.CompExposeData();
            Scribe_Deep.Look(ref st, "studioEvents"); if (st == null) st = new RuleState();
            Scribe_Values.Look(ref fullDone, "studioFullDone");
            Scribe_Values.Look(ref immuneDone, "studioImmuneDone");
        }
    }

    /// <summary>Rules on a def that has no comps of its own (genes, traits, damage kinds).</summary>
    public class ModExtension_Events : DefModExtension
    {
        public List<EventRule> rules = new List<EventRule>();
    }

    /// <summary>A gene with rules (its GeneDef has geneClass = this and a ModExtension_Events).</summary>
    public class Gene_Events : Gene
    {
        RuleState st = new RuleState();
        bool wasDowned, wasFleeing;
        List<EventRule> Rules => def.GetModExtension<ModExtension_Events>()?.rules;
        EventContext Ctx(Thing other = null) => new EventContext { self = pawn, holder = pawn, other = other, map = pawn.MapHeld, cell = pawn.SpawnedOrAnyParentSpawned ? pawn.PositionHeld : IntVec3.Invalid };
        public override void PostAdd() { base.PostAdd(); if (pawn != null) Runner.Fire(Rules, st, Trigger.Added, Ctx()); }
        public override void PostRemove() { base.PostRemove(); if (pawn != null) Runner.Fire(Rules, st, Trigger.Removed, Ctx()); }
        public override void Notify_PawnDied(DamageInfo? dinfo, Hediff culprit = null) { base.Notify_PawnDied(dinfo, culprit); Runner.Fire(Rules, st, Trigger.Died, Ctx(dinfo?.Instigator)); }
        public override void Notify_IngestedThing(Thing thing, int numTaken) { base.Notify_IngestedThing(thing, numTaken); Runner.Fire(Rules, st, Trigger.Eaten, Ctx(thing)); }
        public void FireExternal(Trigger on, Thing other) { if (pawn != null && Active) Runner.Fire(Rules, st, on, Ctx(other)); }
        public override void Tick() { base.Tick(); DoTick(); }
        public override void TickInterval(int delta) { base.TickInterval(delta); DoTick(); }
        void DoTick() { if (pawn == null || pawn.Dead || !Active) return; Runner.Tick(Rules, st, Ctx(), ref wasDowned, ref wasFleeing); }
        public override void ExposeData() { base.ExposeData(); Scribe_Deep.Look(ref st, "studioEvents"); if (st == null) st = new RuleState(); }
    }

    /// <summary>A psycast or ability with rules: "when cast" (Other = the target).</summary>
    public class CompProperties_AbilityEvents : CompProperties_AbilityEffect
    {
        public List<EventRule> rules = new List<EventRule>();
        public CompProperties_AbilityEvents() { compClass = typeof(CompAbilityEffect_Events); }
    }
    public class CompAbilityEffect_Events : CompAbilityEffect
    {
        RuleState st = new RuleState(); int castAt = -1;
        public override void Apply(LocalTargetInfo target, LocalTargetInfo dest)
        {
            base.Apply(target, dest);
            var caster = parent.pawn;
            // an ability with an area comes here once for every target in it: what is not for the target itself is done only once
            bool again = castAt == Find.TickManager.TicksGame; castAt = Find.TickManager.TicksGame;
            var c = new EventContext { again = again, self = caster, holder = caster, other = target.Thing, map = caster.MapHeld, cell = target.IsValid ? target.Cell : caster.PositionHeld };
            Runner.Fire(((CompProperties_AbilityEvents)props).rules, st, Trigger.Cast, c);
        }
    }

    /// <summary>"When it hits": a damage kind whose worker runs the DamageDef's rules on the one hit (Other = the attacker).</summary>
    public class DamageWorker_Events : DamageWorker_AddInjury
    {
        static readonly RuleState shared = new RuleState();
        public override DamageResult Apply(DamageInfo dinfo, Thing victim)
        {
            var res = base.Apply(dinfo, victim);
            var rules = def.GetModExtension<ModExtension_Events>()?.rules;
            if (rules != null && victim != null)
            {
                var c = new EventContext { self = victim, holder = victim as Pawn, other = dinfo.Instigator, map = victim.MapHeld, cell = victim.PositionHeld };
                Runner.Fire(rules, shared, Trigger.Hit, c);
            }
            return res;
        }
    }

    /// <summary>What a shot asks before and while it is fired (set by Ammo.cs; without it nothing changes).</summary>
    public static class ShotHook
    {
        public static Func<Verb, bool> can; public static Func<Verb, ThingDef> fires; public static Func<Verb, Func<bool>, bool> cast;
        public static bool Can(Verb v) => can == null || can(v);
        public static ThingDef Fires(Verb v) => fires?.Invoke(v);
        public static bool Cast(Verb v, Func<bool> shoot) => cast == null ? shoot() : cast(v, shoot);
    }

    /// <summary>Tells everything a person carries (body, genes, traits, hediffs, clothes, weapon) that something happened to them.</summary>
    public static class StudioPeople
    {
        public static void Tell(Pawn p, Trigger on, Thing other)
        {
            if (p == null) return; Current.Game?.GetComponent<GameComponent_Events>()?.Tell(p, on, other);
            foreach (var h in p.health.hediffSet.hediffs.OfType<HediffWithComps>().ToList()) foreach (var c in h.comps.OfType<HediffComp_Events>().ToList()) c.FireExternal(on, other);
            foreach (var t in (p.apparel?.WornApparel ?? new List<Apparel>()).Cast<ThingWithComps>().Concat(p.equipment?.AllEquipmentListForReading ?? new List<ThingWithComps>()).ToList()) t.GetComp<CompEvents>()?.FireExternal(on, other);
        }
    }

    /// <summary>Traits (and any def with ModExtension_Events that has no hook): looked at every 250 ticks.</summary>
    public class GameComponent_Events : GameComponent
    {
        readonly Dictionary<string, RuleState> states = new Dictionary<string, RuleState>();
        readonly Dictionary<string, bool[]> flags = new Dictionary<string, bool[]>();
        public GameComponent_Events(Game game) { }
        // dev mode: how many defs carry rules of this mod (proof that the DLL and the XML found each other)
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            if (!Prefs.DevMode) return;
            int things = DefDatabase<ThingDef>.AllDefs.Count(d => d.comps != null && d.comps.Any(x => x is CompProperties_Events || x is CompProperties_UseEvents));
            int hediffs = DefDatabase<HediffDef>.AllDefs.Count(d => d.comps != null && d.comps.Any(x => x is HediffCompProperties_Events));
            int others = DefDatabase<GeneDef>.AllDefs.Count(d => d.GetModExtension<ModExtension_Events>() != null) + DefDatabase<TraitDef>.AllDefs.Count(d => d.GetModExtension<ModExtension_Events>() != null);
            int abilities = DefDatabase<AbilityDef>.AllDefs.Count(d => d.comps != null && d.comps.Any(x => x is CompProperties_AbilityEvents));
            Log.Message("[Studio Events] " + typeof(GameComponent_Events).Namespace + " ready: rules on " + things + " things, " + hediffs + " hediffs, " + others + " genes/traits, " + abilities + " abilities");
            // the Studio's real-game check: a StudioSelfTest.txt in the mod folder lets time run by itself
            if (SelfTest.On && Find.TickManager != null) { Find.TickManager.CurTimeSpeed = TimeSpeed.Superfast; Log.Message("[Studio Events] self test: time is running"); }
            // the language the game runs in and how this mod's texts read in it (translations from Languages\…\DefInjected)
            if (SelfTest.On)
            {
                var me = typeof(SelfTest).Assembly;
                var pack = LoadedModManager.RunningModsListForReading.FirstOrDefault(m => m.assemblies.loadedAssemblies.Contains(me));
                var labels = DefDatabase<HediffDef>.AllDefsListForReading.Cast<Def>().Concat(DefDatabase<ThingDef>.AllDefsListForReading).Where(d => d.modContentPack == pack && !d.label.NullOrEmpty()).Take(6).Select(d => d.defName + " = " + d.label);
                Log.Message("[Studio Events] self test: language " + LanguageDatabase.activeLanguage?.folderName + "; labels: " + string.Join(" | ", labels));
            }
            // what got built on the map (procedural places): the buildings by kind and material
            if (SelfTest.On && Find.Maps.Count > 0)
            {
                var built = Find.Maps[0].listerThings.ThingsInGroup(ThingRequestGroup.BuildingArtificial).GroupBy(b => b.def.defName + (b.Stuff != null ? "(" + b.Stuff.defName + ")" : "")).OrderByDescending(g => g.Count()).Take(12);
                Log.Message("[Studio Events] self test: map buildings: " + string.Join(", ", built.Select(g => g.Key + " x" + g.Count())));
            }
        }
        public override void GameComponentTick() { using (Perf.Measure()) { if (Find.TickManager.TicksGame % 60 == 7) KillWatch(); PerfTick(); } }
        // "kills someone" for people, genes and traits (hediffs and weapons hear it from the game itself): the game counts each
        // person's kills; when the count goes up, the one killed is the last one they attacked
        static bool? watch;
        readonly Dictionary<int, int> kills = new Dictionary<int, int>();
        static bool HasKilled(List<EventRule> r) => r != null && r.Any(x => x.on == Trigger.Killed);
        void KillWatch()
        {
            if (watch == null) watch = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.race != null && d.comps != null && d.comps.OfType<CompProperties_Events>().Any(x => HasKilled(x.rules)))
                || DefDatabase<GeneDef>.AllDefsListForReading.Any(d => HasKilled(d.GetModExtension<ModExtension_Events>()?.rules))
                || DefDatabase<TraitDef>.AllDefsListForReading.Any(d => HasKilled(d.GetModExtension<ModExtension_Events>()?.rules));
            if (!watch.Value) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned)
                {
                    if (p.records == null || p.Dead) continue;
                    int k = p.records.GetAsInt(RecordDefOf.Kills);
                    if (!kills.TryGetValue(p.thingIDNumber, out int old)) { kills[p.thingIDNumber] = k; continue; }
                    if (k <= old) continue;
                    kills[p.thingIDNumber] = k;
                    var victim = p.LastAttackedTarget.Thing;
                    Tell(p, Trigger.Killed, victim);
                }
        }
        /// <summary>Something happened to a person: the rules of their body, genes and traits hear it.</summary>
        public void Tell(Pawn p, Trigger on, Thing other)
        {
            foreach (var ce in p.AllComps.OfType<CompEvents>().ToList()) ce.FireExternal(on, other);
            if (p.genes != null) foreach (var g in p.genes.GenesListForReading.OfType<Gene_Events>().ToList()) g.FireExternal(on, other);
            var others = new List<Def>();
            if (p.story?.traits != null) others.AddRange(p.story.traits.allTraits.Select(t => (Def)t.def));
            if (p.genes != null) others.AddRange(p.genes.GenesListForReading.Where(g => !(g is Gene_Events) && g.Active).Select(g => (Def)g.def));
            foreach (var d in others)
            {
                var ext = d.GetModExtension<ModExtension_Events>(); if (ext?.rules == null || !ext.rules.Any(x => x.on == on)) continue;
                string key = p.ThingID + "|" + d.defName;
                if (!states.ContainsKey(key)) Look(p, d);
                var c = Ctx(p); c.other = other;
                Runner.Fire(ext.rules, states[key], on, c);
            }
        }
        void PerfTick()
        {
            if (Find.TickManager.TicksGame % 250 != 0) return;
            // who had rules for "dies" and is dead now (the game tells traits nothing about it)
            if (mortal.Count > 0) foreach (var kv in mortal.ToList()) if (kv.Key.Dead || kv.Key.Destroyed) { mortal.Remove(kv.Key); if (kv.Key.Dead) foreach (var d in kv.Value) if (states.TryGetValue(kv.Key.ThingID + "|" + d.defName, out var st)) { var c = Ctx(kv.Key); c.map = kv.Key.MapHeld; c.cell = kv.Key.PositionHeld; Runner.Fire(d.GetModExtension<ModExtension_Events>().rules, st, Trigger.Died, c); } }
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    var traits = p.story?.traits?.allTraits;
                    if (traits != null)
                        foreach (var tr in traits) Look(p, tr.def);
                    // genes that keep their own gene class (hemogen, psychic...) instead of Gene_Events
                    var genes = p.genes?.GenesListForReading;
                    if (genes != null)
                        foreach (var g in genes) if (!(g is Gene_Events) && g.Active) Look(p, g.def);
                }
        }
        readonly Dictionary<Pawn, HashSet<Def>> mortal = new Dictionary<Pawn, HashSet<Def>>();
        void Look(Pawn p, Def def)
        {
            var ext = def.GetModExtension<ModExtension_Events>();
            if (ext == null) return;
            string key = p.ThingID + "|" + def.defName;
            if (!states.TryGetValue(key, out var st)) { st = states[key] = new RuleState(); flags[key] = new bool[2]; Runner.Fire(ext.rules, st, Trigger.Added, Ctx(p)); }
            if (ext.rules.Any(r => r.on == Trigger.Died)) { if (!mortal.TryGetValue(p, out var l)) mortal[p] = l = new HashSet<Def>(); l.Add(def); }
            var f = flags[key];
            bool d = f[0], fl = f[1];
            Runner.Tick(ext.rules, st, Ctx(p), ref d, ref fl);
            f[0] = d; f[1] = fl;
        }
        static EventContext Ctx(Pawn p) => new EventContext { self = p, holder = p, map = p.Map, cell = p.Position };
    }

    // ---------------------------------------------------------------------------------------------------------
    // Actions
    // ---------------------------------------------------------------------------------------------------------

    public class Action_SpawnThing : EventAction
    {
        public ThingDef thing; public ThingDef stuff; public IntRange count = new IntRange(1, 1);
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c);
            if (map == null || thing == null) return;
            int left = count.RandomInRange;
            while (left > 0)
            {
                var th = ThingMaker.MakeThing(thing, thing.MadeFromStuff ? (stuff ?? GenStuff.DefaultStuffFor(thing)) : null);
                th.stackCount = Math.Min(left, Math.Max(1, thing.stackLimit));
                left -= th.stackCount;
                GenPlace.TryPlaceThing(th, cell, map, ThingPlaceMode.Near);
            }
        }
    }

    public class Action_SpawnPawn : EventAction
    {
        public PawnKindDef kind; public IntRange count = new IntRange(1, 1);
        public FactionChoice faction = FactionChoice.None; public FactionDef factionDef;
        public bool manhunter = false;
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c);
            if (map == null || kind == null) return;
            var fac = Runner.FactionFor(faction, factionDef, c);
            if (fac == null && kind.RaceProps.Humanlike) fac = Find.FactionManager.RandomEnemyFaction(false, false, false);
            for (int i = count.RandomInRange; i > 0; i--)
            {
                var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, fac));
                GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(cell, map, 3), map);
                if (manhunter) p.mindState?.mentalStateHandler?.TryStartMentalState(MentalStateDefOf.ManhunterPermanent, null, true);
            }
        }
    }

    public class Action_SpawnFilth : EventAction
    {
        public ThingDef filth; public IntRange count = new IntRange(1, 3);
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c);
            if (map == null || filth == null) return;
            for (int i = count.RandomInRange; i > 0; i--) FilthMaker.TryMakeFilth(CellFinder.RandomClosewalkCellNear(cell, map, 2), map, filth);
        }
    }

    public class Action_GiveHediff : EventAction
    {
        public HediffDef hediff; public float severity = -1f; public BodyPartDef part;
        public string partLabel;              // which one when there are several (its custom label, like "left eye")
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || hediff == null || p.Dead) return;
            BodyPartRecord rec = part != null ? p.RaceProps.body.GetPartsWithDef(part).Where(b => string.IsNullOrEmpty(partLabel) || string.Equals(b.customLabel, partLabel, StringComparison.OrdinalIgnoreCase)).DefaultIfEmpty(p.RaceProps.body.GetPartsWithDef(part).FirstOrDefault()).FirstOrDefault() : null;
            var h = HediffMaker.MakeHediff(hediff, p, rec);
            if (severity >= 0) h.Severity = severity;
            p.health.AddHediff(h, rec);
        }
    }

    public class Action_RemoveHediff : EventAction
    {
        public HediffDef hediff;     // empty = the rule's own hediff
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p)) return;
            var h = hediff != null ? p.health.hediffSet.GetFirstHediffOfDef(hediff) : (c.hediff != null && c.hediff.pawn == p ? c.hediff : null);
            if (h != null) p.health.RemoveHediff(h);
        }
    }

    /// <summary>A condition that comes little by little: gives it when it is not there, then adds to it each time.</summary>
    public class Action_Grow : EventAction
    {
        public HediffDef hediff; public float amount = 0.05f;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || hediff == null || p.Dead) return;
            var h = p.health.hediffSet.GetFirstHediffOfDef(hediff); if (h == null) { h = p.health.AddHediff(hediff); if (h != null) h.Severity = Mathf.Max(0.001f, amount); } else h.Severity += amount;
        }
    }

    public class Action_Severity : EventAction
    {
        public HediffDef hediff; public float amount = -0.1f;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p)) return;
            var h = hediff != null ? p.health.hediffSet.GetFirstHediffOfDef(hediff) : c.hediff;
            if (h != null) h.Severity += amount;
        }
    }

    public class Action_Explode : EventAction
    {
        public DamageDef damage; public float explosionRadius = 2.9f; public int amount = -1; public SoundDef sound; public ThingDef spawnAfter;
        public override void Do(EventContext c, Thing t)
        {
            var map = Runner.MapOf(t, c); var cell = Runner.CellOf(t, c);
            if (map == null || !cell.IsValid) return;
            GenExplosion.DoExplosion(cell, map, explosionRadius, damage ?? DamageDefOf.Bomb, c.Source, amount, -1f, sound, null, null, null, spawnAfter, 1f);
        }
    }

    public class Action_Damage : EventAction
    {
        public DamageDef damage; public float amount = 10f;
        public override void Do(EventContext c, Thing t)
        {
            if (t == null || t.Destroyed) return;
            t.TakeDamage(new DamageInfo(damage ?? DamageDefOf.Blunt, amount, 0f, -1f, c.Source));
        }
    }

    public class Action_Message : EventAction
    {
        [MustTranslate] public string text; public MessageTypeDef type;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            if (string.IsNullOrEmpty(text)) return;
            Messages.Message(Fill(text, c), t != null && t.SpawnedOrAnyParentSpawned ? new LookTargets(t) : LookTargets.Invalid, type ?? MessageTypeDefOf.NeutralEvent);
        }
        public static string Fill(string s, EventContext c) => s.Replace("{PAWN}", c.holder?.LabelShort ?? c.self?.LabelShort ?? "").Replace("{OTHER}", c.other?.LabelShort ?? "").Replace("{THING}", c.self?.LabelShort ?? "").Replace("{PICK}", c.pick ?? "");
    }

    public class Action_Letter : EventAction
    {
        [MustTranslate] public string label; [MustTranslate] public string text; public LetterDef letter;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            Find.LetterStack.ReceiveLetter(Action_Message.Fill(label ?? "", c), Action_Message.Fill(text ?? "", c), letter ?? LetterDefOf.NeutralEvent, t != null && t.SpawnedOrAnyParentSpawned ? new LookTargets(t) : null);
        }
    }

    public class Action_Sound : EventAction
    {
        public SoundDef sound;
        public override void Do(EventContext c, Thing t) { var map = Runner.MapOf(t, c); if (sound != null && map != null) sound.PlayOneShot(new TargetInfo(Runner.CellOf(t, c), map)); }
    }

    public class Action_Fleck : EventAction
    {
        public FleckDef fleck; public float scale = 1f;
        public override void Do(EventContext c, Thing t) { var map = Runner.MapOf(t, c); if (fleck != null && map != null) FleckMaker.Static(Runner.CellOf(t, c), map, fleck, scale); }
    }

    public class Action_Thought : EventAction
    {
        public ThoughtDef thought;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && thought != null) p.needs?.mood?.thoughts?.memories?.TryGainMemory(thought, c.other as Pawn); }
    }

    public class Action_Need : EventAction
    {
        public NeedDef need; public float amount = 0.2f;
        public override void Do(EventContext c, Thing t) { var n = (t as Pawn)?.needs?.TryGetNeed(need); if (n != null) n.CurLevel += amount; }
    }

    public class Action_Kill : EventAction
    {
        public override void Do(EventContext c, Thing t)
        {
            if (t is Pawn p) { if (!p.Dead) p.Kill(null); }
            else if (t != null && !t.Destroyed) t.Destroy(DestroyMode.KillFinalize);
        }
    }

    public class Action_Heal : EventAction
    {
        public bool diseasesToo = false;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p)) return;
            foreach (var h in p.health.hediffSet.hediffs.ToList())
                if (h is Hediff_Injury || (diseasesToo && h.TryGetComp<HediffComp_Immunizable>() != null)) p.health.RemoveHediff(h);
        }
    }

    public class Action_AddGene : EventAction
    {
        public GeneDef gene; public bool xenogene = true;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && gene != null && p.genes != null && !p.genes.HasActiveGene(gene)) p.genes.AddGene(gene, xenogene); }
    }

    public class Action_GiveAbility : EventAction
    {
        public AbilityDef ability;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && ability != null) p.abilities?.GainAbility(ability); }
    }

    /// <summary>Casts an ability (the person gets it if they do not have it) at the event's other one, or at themselves.</summary>
    public class Action_CastAbility : EventAction
    {
        public AbilityDef ability; public bool atOther = true;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || ability == null || p.abilities == null) return;
            var ab = p.abilities.GetAbility(ability, true);
            if (ab == null) { p.abilities.GainAbility(ability); ab = p.abilities.GetAbility(ability, true); }
            if (ab == null) return;
            var target = atOther && c.other != null ? new LocalTargetInfo(c.other) : new LocalTargetInfo(p);
            ab.Activate(target, target);
        }
    }

    /// <summary>Turns into another kind (a werewolf, an insect...): a new one of that kind takes its place.</summary>
    public class Action_Transform : EventAction
    {
        public PawnKindDef kind; public bool keepName = true; public bool keepFaction = true;
        [MustTranslate] public string message;
        // for a while: the person waits and comes back (empty = for good, the old one is gone)
        public float hours; public GameConditionDef whileEvent; public bool untilMorning;
        public bool angry; public bool diesWithIt = true; [MustTranslate] public string backMessage;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || kind == null || !p.Spawned) return;
            var map = p.Map; var cell = p.Position;
            var fac = keepFaction ? p.Faction : null;
            var np = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, fac));
            if (keepName && p.Name != null && np.RaceProps.Humanlike) np.Name = p.Name;
            if (!string.IsNullOrEmpty(message)) Messages.Message(Action_Message.Fill(message, c), new LookTargets(cell, map), MessageTypeDefOf.NeutralEvent);
            if (hours > 0f || whileEvent != null || untilMorning) GameComponent_StudioChanged.It?.Turn(p, np, new StudioChanged { until = hours > 0f ? Runner.Now + Mathf.RoundToInt(hours * 2500f) : -1, whileEvent = whileEvent, untilMorning = untilMorning, dies = diesWithIt, says = backMessage });
            else
            {
                p.DeSpawn();
                GenSpawn.Spawn(np, cell, map);
                if (!p.Destroyed) p.Destroy(DestroyMode.Vanish);
            }
            if (angry && np.Spawned) np.mindState.mentalStateHandler.TryStartMentalState(np.RaceProps.Humanlike ? MentalStateDefOf.Berserk : MentalStateDefOf.ManhunterPermanent, null, true);
        }
    }

    public class Action_MentalState : EventAction
    {
        public MentalStateDef state;
        public override void Do(EventContext c, Thing t) { if (t is Pawn p && state != null) p.mindState?.mentalStateHandler?.TryStartMentalState(state, null, true); }
    }

    /// <summary>Joins another faction: the player's colony, an enemy (a traitor), or a chosen one.</summary>
    public class Action_SetFaction : EventAction
    {
        public FactionChoice faction = FactionChoice.Player; public FactionDef factionDef;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p)) return;
            var f = Runner.FactionFor(faction, factionDef, c);
            if (f != null && p.Faction != f) p.SetFaction(f);
        }
    }

    public class Action_Incident : EventAction
    {
        public IncidentDef incident; public float pointsFactor = 1f;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map ?? Find.AnyPlayerHomeMap;
            if (incident == null || map == null) return;
            var parms = StorytellerUtility.DefaultParmsNow(incident.category, map);
            parms.points *= pointsFactor;
            parms.forced = true;
            if (incident.Worker.TryExecute(parms)) Runner.Happened[map.uniqueID + "|" + incident.defName] = Runner.Now;
        }
    }
}

namespace __NS__
{
    /// <summary>The Studio's real-game check: on when dev mode is on and the mod folder has StudioSelfTest.txt (only the
    /// Studio's own test run puts it there; exported mods never have it).</summary>
    /// <summary>Self test: if the game's time stops (a window that pauses, a forced pause), the log says what stopped it and
    /// time goes on (checked every frame, also while paused).</summary>
    public class GameComponent_StudioSelfTestClock : GameComponent
    {
        public GameComponent_StudioSelfTestClock(Game game) { }
        float nextCheck; int lastTick = -1; int reported;
        public override void GameComponentUpdate()
        {
            if (!SelfTest.On || Find.TickManager == null || UnityEngine.Time.realtimeSinceStartup < nextCheck) return;
            nextCheck = UnityEngine.Time.realtimeSinceStartup + 3f;
            int now = Find.TickManager.TicksGame;
            if (now == lastTick && reported < 5)
            {
                reported++;
                var wins = string.Join(", ", Find.WindowStack.Windows.Select(w => w.GetType().Name + (w.forcePause ? " (pauses)" : "")));
                Log.Message("[Studio Events] self test: time stopped at tick " + now + " (speed " + Find.TickManager.CurTimeSpeed + ", forced pause " + Find.TickManager.Paused + "); windows: " + wins);
                foreach (var w in Find.WindowStack.Windows.Where(w => w.forcePause || w is Dialog_MessageBox).ToList()) w.Close(false);
                Find.TickManager.CurTimeSpeed = TimeSpeed.Superfast;
            }
            lastTick = now;
        }
    }

    public static class SelfTest
    {
        static bool? on;
        public static bool On
        {
            get
            {
                if (on == null)
                {
                    on = false;
                    try
                    {
                        var mod = LoadedModManager.RunningModsListForReading.FirstOrDefault(m => m.assemblies.loadedAssemblies.Contains(typeof(SelfTest).Assembly));
                        on = Prefs.DevMode && mod != null && System.IO.File.Exists(System.IO.Path.Combine(mod.RootDir, "StudioSelfTest.txt"));
                    }
                    catch { }
                }
                return on.Value;
            }
        }
    }
}
