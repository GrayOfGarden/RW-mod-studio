// Studio Events, part 11: world events you shape, skills past 20, and a few actions for event stories.
//  - GameCondition_Studio + ModExtension_StudioCondition: a world event (GameConditionDef) that darkens the sky (dark enough,
//    outdoor plants stop growing: they need light), forces a weather (fog, smoke…) and gives pawns outdoors a thought now
//    and then ("it smells like fireworks").
//  - Action_StartCondition / Action_EndCondition: start or end any world event from a rule or a story.
//  - Action_RotCorpse: the corpse rots (or dries to bones) at once - use it on "when it dies".
//  - HediffCompProperties_StudioSkill: while a pawn has the hediff, a skill counts as a higher level for every stat that
//    uses it (shooting 40: accuracy and aiming as if the level were 40), past the game's limit of 20.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public class ModExtension_StudioCondition : DefModExtension
    {
        public float skyGlow = -1f;                        // 0..1: how bright the day gets at most (-1 = no change; under 0.5 outdoor plants stop)
        public Color skyColor = new Color(0.55f, 0.5f, 0.45f);
        public float skyStrength = 1f;                     // 0..1: how much of the sky this event takes over
        public WeatherDef weather;                         // a weather forced while it lasts
        public ThoughtDef outdoorThought;                  // pawns under the open sky get this memory
        public float thoughtEveryHours = 4f;
        public int everyDays;                              // comes by itself every so many days (0 = only when something starts it); the last day of each round
        public float fromHour = 20f, forHours = 10f;       // at this hour, for so long
        [MustTranslate] public string saysStart;           // a message when it begins
        public HediffDef gives; public float givesChance = 0.05f;   // people under the open sky when it begins may get this
    }

    public class GameCondition_Studio : GameCondition
    {
        ModExtension_StudioCondition X => def.GetModExtension<ModExtension_StudioCondition>() ?? new ModExtension_StudioCondition();
        public override WeatherDef ForcedWeather() => X.weather;
        public override void Init()
        {
            base.Init(); var x = X; if (!x.saysStart.NullOrEmpty()) Messages.Message(x.saysStart, MessageTypeDefOf.NeutralEvent); if (x.gives == null) return;
            foreach (var map in AffectedMaps) foreach (var p in map.mapPawns.AllPawnsSpawned.ToList()) if (p.RaceProps.Humanlike && !p.Dead && !p.Position.Roofed(map) && !p.health.hediffSet.HasHediff(x.gives) && Rand.Chance(x.givesChance)) p.health.AddHediff(x.gives);
        }
        public override float SkyTargetLerpFactor(Map map) => X.skyGlow < 0f ? 0f : GameConditionUtility.LerpInOutValue(this, 5000f, X.skyStrength);
        public override SkyTarget? SkyTarget(Map map)
        {
            var x = X;
            if (x.skyGlow < 0f) return null;
            var c = x.skyColor;
            return new SkyTarget(x.skyGlow, new SkyColorSet(c, new Color(c.r * 0.6f, c.g * 0.6f, c.b * 0.6f), new Color(c.r * 0.8f, c.g * 0.8f, c.b * 0.8f, 1f), 0.8f), 1f, 1f);
        }
        public override void GameConditionTick()
        {
            base.GameConditionTick();
            var x = X;
            if (x.outdoorThought == null) return;
            int every = Mathf.Max(250, Mathf.RoundToInt(x.thoughtEveryHours * 2500f));
            if (Find.TickManager.TicksGame % every != 0) return;
            foreach (var map in AffectedMaps)
                foreach (var p in map.mapPawns.AllPawnsSpawned)
                    if (p.RaceProps.Humanlike && !p.Dead && p.needs?.mood?.thoughts?.memories != null && !p.Position.Roofed(map) && (p.GetRoom()?.PsychologicallyOutdoors ?? true))
                        p.needs.mood.thoughts.memories.TryGainMemory(x.outdoorThought);
        }
    }

    public class Action_StartCondition : EventAction
    {
        public GameConditionDef condition; public FloatRange days = new FloatRange(3f, 6f);
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map ?? Find.AnyPlayerHomeMap;
            if (condition == null || map == null || map.gameConditionManager.ConditionIsActive(condition)) return;
            var gc = GameConditionMaker.MakeCondition(condition, Mathf.RoundToInt(days.RandomInRange * 60000f));
            map.gameConditionManager.RegisterCondition(gc);
            if (Prefs.DevMode) Log.Message("[Studio Events] world event started: " + condition.defName);
        }
    }

    public class Action_EndCondition : EventAction
    {
        public GameConditionDef condition;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            foreach (var map in Find.Maps)
            {
                var gc = map.gameConditionManager.GetActiveCondition(condition);
                if (gc != null) { gc.End(); if (Prefs.DevMode) Log.Message("[Studio Events] world event ended: " + condition.defName); }
            }
            var w = Find.World?.gameConditionManager?.GetActiveCondition(condition); w?.End();
        }
    }

    public class Action_RotCorpse : EventAction
    {
        public bool toBones = false;
        public override bool Once => false;
        public override void Do(EventContext c, Thing t)
        {
            var corpse = t as Corpse ?? (t as Pawn)?.Corpse ?? (c.self as Pawn)?.Corpse;
            var rot = corpse?.TryGetComp<CompRottable>();
            if (rot == null) return;
            rot.RotProgress = toBones ? rot.PropsRot.TicksToDessicated + 1 : rot.PropsRot.TicksToRotStart + 1;
            if (Prefs.DevMode) Log.Message("[Studio Events] " + corpse.LabelShort + " rotted at once");
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Skills past 20
    // ---------------------------------------------------------------------------------------------------------

    public class HediffCompProperties_StudioSkill : HediffCompProperties
    {
        public SkillDef skill; public int level = 30;
        public HediffCompProperties_StudioSkill() { compClass = typeof(HediffComp_StudioSkill); }
    }
    public class HediffComp_StudioSkill : HediffComp
    {
        public HediffCompProperties_StudioSkill Props => (HediffCompProperties_StudioSkill)props;
        public override string CompLabelInBracketsExtra => Props.skill == null ? null : Props.skill.label + " " + Props.level;
    }

    /// <summary>The stat as if the skill were at the hediff's level (it extends the game's per-level numbers past 20).</summary>
    public class StatPart_StudioSkill : StatPart
    {
        public SkillDef skill;
        static int Super(Pawn p, SkillDef s)
        {
            int best = 0;
            if (p?.health?.hediffSet == null) return 0;
            foreach (var h in p.health.hediffSet.hediffs)
                if (h is HediffWithComps hw) foreach (var c in hw.comps) if (c is HediffComp_StudioSkill k && k.Props.skill == s && k.Props.level > best) best = k.Props.level;
            return best;
        }
        static readonly System.Reflection.FieldInfo BaseValue = typeof(SkillNeed_BaseBonus).GetField("baseValue", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public);
        static readonly System.Reflection.FieldInfo BonusPerLevel = typeof(SkillNeed_BaseBonus).GetField("bonusPerLevel", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public);
        static float At(SkillNeed n, float level)
        {
            if (n is SkillNeed_BaseBonus b) return (float)(BaseValue?.GetValue(b) ?? 0f) + (float)(BonusPerLevel?.GetValue(b) ?? 0f) * level;
            if (n is SkillNeed_Direct d && d.valuesPerLevel != null && d.valuesPerLevel.Count > 1)
            {
                var v = d.valuesPerLevel; int last = v.Count - 1;
                if (level <= last) return v[Mathf.Clamp(Mathf.RoundToInt(level), 0, last)];
                return v[last] + (v[last] - v[last - 1]) * (level - last);   // keeps going the same way
            }
            return float.NaN;
        }
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn p) || p.skills == null) return;
            int super = Super(p, skill);
            int cur = p.skills.GetSkill(skill)?.Level ?? 0;
            if (super <= cur) return;
            if (parentStat.skillNeedOffsets != null) foreach (var n in parentStat.skillNeedOffsets) if (n.skill == skill) { float a = At(n, cur), b = At(n, super); if (!float.IsNaN(a) && !float.IsNaN(b)) val += b - a; }
            if (parentStat.skillNeedFactors != null) foreach (var n in parentStat.skillNeedFactors) if (n.skill == skill) { float a = At(n, cur), b = At(n, super); if (!float.IsNaN(a) && !float.IsNaN(b) && Mathf.Abs(a) > 0.0001f) val *= b / a; }
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (!(req.Thing is Pawn p)) return null;
            int super = Super(p, skill);
            return super > (p.skills?.GetSkill(skill)?.Level ?? 0) ? skill.LabelCap + ": " + super + " (past 20)" : null;
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioSkillStartup
    {
        static StudioSkillStartup()
        {
            var skills = DefDatabase<HediffDef>.AllDefsListForReading.Where(h => h.comps != null).SelectMany(h => h.comps.OfType<HediffCompProperties_StudioSkill>()).Select(c => c.skill).Where(s => s != null).Distinct().ToList();
            int n = 0;
            foreach (var s in skills)
                foreach (var stat in DefDatabase<StatDef>.AllDefsListForReading)
                {
                    bool uses = (stat.skillNeedOffsets?.Any(x => x.skill == s) ?? false) || (stat.skillNeedFactors?.Any(x => x.skill == s) ?? false);
                    if (!uses) continue;
                    if (stat.parts == null) stat.parts = new List<StatPart>();
                    stat.parts.Add(new StatPart_StudioSkill { parentStat = stat, skill = s });
                    n++;
                }
            if (n > 0 && Prefs.DevMode) Log.Message("[Studio Events] skills past 20 (" + string.Join(", ", skills.Select(s => s.defName)) + ") on " + n + " stats");
        }
    }
}

namespace __NS__
{
    /// <summary>Self test (StudioSelfTest.txt): shows a pawn with a skill past 20 and what its stats became.</summary>
    public class GameComponent_StudioSkillTest : GameComponent
    {
        bool done; Pawn victim; int killAt = -1;
        public GameComponent_StudioSkillTest(Game game) { }
        public override void GameComponentTick()
        {
            // then: kill it, so its "when it dies" rules and the story's "if dead" branch can be seen
            if (victim != null && killAt > 0 && Find.TickManager.TicksGame >= killAt) { killAt = -1; Log.Message("[Studio Events] self test: killing " + victim.LabelShort); victim.Kill(null); }
            if (done || !SelfTest.On || Find.TickManager.TicksGame % 500 != 0) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned)
                {
                    var k = p.health?.hediffSet?.hediffs.OfType<HediffWithComps>().SelectMany(h => h.comps).OfType<HediffComp_StudioSkill>().FirstOrDefault();
                    if (k == null || p.skills == null) continue;
                    done = true;
                    victim = p; killAt = Find.TickManager.TicksGame + 1500;
                    var stats = DefDatabase<StatDef>.AllDefsListForReading.Where(s => s.parts != null && s.parts.Any(x => x is StatPart_StudioSkill ss && ss.skill == k.Props.skill)).Take(4);
                    Log.Message("[Studio Events] self test: " + p.LabelShort + " " + k.Props.skill.defName + " " + p.skills.GetSkill(k.Props.skill).Level + " -> " + k.Props.level + ": " +
                        string.Join(", ", stats.Select(s => s.defName + " " + s.ValueToString(p.GetStatValue(s)))) + "; damage taken x" + p.GetStatValue(StatDefOf.IncomingDamageFactor).ToString("0.###") +
                        "; faction " + (p.Faction?.Name ?? "none") + (p.HostileTo(Faction.OfPlayer) ? " (hostile)" : " (not hostile)") + "; head drawn: " + !(p.apparel?.WornApparel.Any(a => a.def.apparel.renderSkipFlags?.Any(f => f.defName == "Head") ?? false) ?? false));
                    return;
                }
        }
    }
}
