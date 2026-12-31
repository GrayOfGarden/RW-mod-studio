// Studio Events, part 5: psycasts and abilities that can do anything (made from what the installed psycast / gene
// mods do: summons that last a while, teleports, pushes, resurrection, projectiles, costs paid in hunger, blood, rest,
// a body part, another pawn or items, and actions that wait between steps).
// Compiled with the other Studio Events files into the mod (namespace __NS__). Licence: MIT (this file only).
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    // ---------------------------------------------------------------------------------------------------------
    // What an ability costs (alongside the psycast's own psyfocus and heat, or instead of them)
    // ---------------------------------------------------------------------------------------------------------

    public enum PartChoice { Chosen, RandomOuter }

    public class CompProperties_AbilityStudioCost : CompProperties_AbilityEffect
    {
        public float hunger = 0f;            // 0..1 of the food need
        public float rest = 0f;              // 0..1 of the rest need
        public float mood = 0f;              // 0..1 of mood
        public float hemogen = 0f;           // Biotech hemogen (0..1); without it: blood loss instead
        public float bloodLoss = 0f;         // severity of blood loss added
        public BodyPartDef sacrificePart;    // this body part is lost (the first one that is still there)
        public bool consumeTarget = false;   // the targeted pawn is consumed (dies, its body is gone)
        public ThingDef item; public int itemCount = 1;   // taken from the caster's inventory or the floor around
        public CompProperties_AbilityStudioCost() { compClass = typeof(CompAbilityEffect_StudioCost); }
    }

    public class CompAbilityEffect_StudioCost : CompAbilityEffect
    {
        new CompProperties_AbilityStudioCost Props => (CompProperties_AbilityStudioCost)props;
        Pawn Caster => parent.pawn;
        int paidAt = -1;

        public override bool GizmoDisabled(out string reason)
        {
            reason = null;
            var p = Caster; var x = Props;
            if (p == null) return false;
            if (x.hunger > 0 && (p.needs?.food == null || p.needs.food.CurLevelPercentage < x.hunger)) { reason = "Too hungry"; return true; }
            if (x.rest > 0 && (p.needs?.rest == null || p.needs.rest.CurLevelPercentage < x.rest)) { reason = "Too tired"; return true; }
            if (x.mood > 0 && (p.needs?.mood == null || p.needs.mood.CurLevelPercentage < x.mood)) { reason = "Mood too low"; return true; }
            if (x.hemogen > 0 && ModsConfig.BiotechActive)
            {
                var hg = p.genes?.GetFirstGeneOfType<Gene_Hemogen>();
                if (hg != null && hg.Value < x.hemogen) { reason = "Not enough hemogen"; return true; }
            }
            if (x.sacrificePart != null && !p.health.hediffSet.GetNotMissingParts().Any(b => b.def == x.sacrificePart)) { reason = "No " + x.sacrificePart.label + " left to give"; return true; }
            if (x.item != null && ItemsAround(p).Sum(t => t.stackCount) < x.itemCount) { reason = "Needs " + x.itemCount + " " + x.item.label; return true; }
            return false;
        }

        public override bool CanApplyOn(LocalTargetInfo target, LocalTargetInfo dest)
        {
            if (Props.consumeTarget && !(target.Thing is Pawn)) return false;
            return base.CanApplyOn(target, dest);
        }

        IEnumerable<Thing> ItemsAround(Pawn p)
        {
            var x = Props;
            if (p.inventory != null) foreach (var t in p.inventory.innerContainer) if (t.def == x.item) yield return t;
            if (p.Spawned) foreach (var t in GenRadial.RadialDistinctThingsAround(p.Position, p.Map, 2.9f, true)) if (t.def == x.item) yield return t;
        }

        public override void Apply(LocalTargetInfo target, LocalTargetInfo dest)
        {
            base.Apply(target, dest);
            var p = Caster; var x = Props;
            if (p == null || paidAt == Find.TickManager.TicksGame) return;   // an ability with an area comes here once per target: it is paid once
            paidAt = Find.TickManager.TicksGame;
            if (x.hunger > 0 && p.needs?.food != null) p.needs.food.CurLevelPercentage -= x.hunger;
            if (x.rest > 0 && p.needs?.rest != null) p.needs.rest.CurLevelPercentage -= x.rest;
            if (x.mood > 0 && p.needs?.mood != null) p.needs.mood.CurLevelPercentage -= x.mood;
            if (x.hemogen > 0)
            {
                var hg = ModsConfig.BiotechActive ? p.genes?.GetFirstGeneOfType<Gene_Hemogen>() : null;
                if (hg != null) GeneUtility.OffsetHemogen(p, -x.hemogen); else AddBloodLoss(p, x.hemogen);
            }
            if (x.bloodLoss > 0) AddBloodLoss(p, x.bloodLoss);
            if (x.sacrificePart != null)
            {
                var part = p.health.hediffSet.GetNotMissingParts().FirstOrDefault(b => b.def == x.sacrificePart);
                if (part != null) { var h = (Hediff_MissingPart)HediffMaker.MakeHediff(HediffDefOf.MissingBodyPart, p, part); h.lastInjury = HediffDefOf.Cut; h.IsFresh = true; p.health.AddHediff(h, part); }
            }
            if (x.item != null)
            {
                int left = x.itemCount;
                foreach (var t in ItemsAround(p).ToList()) { if (left <= 0) break; int take = Math.Min(left, t.stackCount); t.SplitOff(take).Destroy(); left -= take; }
            }
            if (x.consumeTarget && target.Thing is Pawn victim && victim != p)
            {
                if (victim.Spawned) FleckMaker.Static(victim.Position, victim.Map, FleckDefOf.PsycastAreaEffect, 1.5f);
                if (!victim.Dead) victim.Kill(null);
                victim.Corpse?.Destroy(DestroyMode.Vanish);
            }
        }

        static void AddBloodLoss(Pawn p, float sev)
        {
            var h = HediffMaker.MakeHediff(HediffDefOf.BloodLoss, p);
            h.Severity = sev;
            p.health.AddHediff(h);
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Things that last a while (summons): they vanish when their time is up
    // ---------------------------------------------------------------------------------------------------------

    public class GameComponent_Temporary : GameComponent
    {
        public List<Thing> things = new List<Thing>();
        public List<int> until = new List<int>();
        public GameComponent_Temporary(Game game) { }
        public static void Add(Thing t, int ticks)
        {
            var c = Current.Game.GetComponent<GameComponent_Temporary>();
            if (c == null || t == null || ticks <= 0) return;
            c.things.Add(t); c.until.Add(Find.TickManager.TicksGame + ticks);
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            if (Find.TickManager.TicksGame % 60 != 13) return;
            int now = Find.TickManager.TicksGame;
            for (int i = things.Count - 1; i >= 0; i--)
            {
                var t = things[i];
                if (t == null || t.Destroyed) { things.RemoveAt(i); until.RemoveAt(i); continue; }
                if (now < until[i]) continue;
                if (Prefs.DevMode) Log.Message("[Studio Events] time is up, vanishes: " + t.LabelShort);
                if (t.Spawned) FleckMaker.Static(t.Position, t.Map, FleckDefOf.PsycastSkipInnerExit, 1.2f);
                if (t is Pawn p && !p.Dead) { if (p.Spawned) p.DeSpawn(); p.Destroy(DestroyMode.Vanish); }
                else t.Destroy(DestroyMode.Vanish);
                things.RemoveAt(i); until.RemoveAt(i);
            }
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref things, "studioTemporary", LookMode.Reference);
            Scribe_Collections.Look(ref until, "studioTemporaryUntil", LookMode.Value);
            if (things == null) things = new List<Thing>();
            if (until == null) until = new List<int>();
            if (Scribe.mode == LoadSaveMode.PostLoadInit) for (int i = things.Count - 1; i >= 0; i--) if (things[i] == null) { things.RemoveAt(i); if (i < until.Count) until.RemoveAt(i); }
        }
    }

    /// <summary>Summons creatures or people that fight for the caster for some hours, then vanish (like the Alpha
    /// Genes summons; the ability's cooldown decides when it can be done again).</summary>
    public class Action_Summon : EventAction
    {
        public PawnKindDef kind; public IntRange count = new IntRange(1, 1); public float hours = 24f;
        public bool forCaster = true;            // joins the caster's side (the player's when the caster is a colonist)
        public StudioPool pool;                  // S-d: a random kind from a pool ("every animal", by size, wildness, mod...) - each one rolled
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map; var cell = c.cell;
            if (map == null || (kind == null && pool == null) || !cell.IsValid) return;
            var fac = forCaster ? (c.holder?.Faction ?? Faction.OfPlayer) : null;
            for (int i = count.RandomInRange; i > 0; i--)
            {
                var k = kind;
                if (pool != null) { var pk = pool.RollOne(); k = pk?.def as PawnKindDef ?? (pk?.def is ThingDef rd && rd.race != null ? DefDatabase<PawnKindDef>.AllDefsListForReading.FirstOrDefault(x => x.race == rd) : null) ?? kind; }
                if (k == null) continue;
                var p = PawnGenerator.GeneratePawn(new PawnGenerationRequest(k, k.RaceProps.Animal && fac != null && !fac.IsPlayer ? null : fac));
                if (fac == Faction.OfPlayer && p.Faction != Faction.OfPlayer) p.SetFaction(Faction.OfPlayer);
                var at = CellFinder.RandomClosewalkCellNear(cell, map, 2);
                GenSpawn.Spawn(p, at, map);
                FleckMaker.Static(at, map, FleckDefOf.PsycastSkipInnerExit, 1f);
                if (p.training != null && fac == Faction.OfPlayer && c.holder != null)
                    foreach (var td in DefDatabase<TrainableDef>.AllDefs) if (p.training.CanAssignToTrain(td).Accepted) p.training.Train(td, c.holder, true);
                if (hours > 0) GameComponent_Temporary.Add(p, Mathf.RoundToInt(hours * 2500));
                if (Prefs.DevMode) Log.Message("[Studio Events] summoned " + p.LabelShort + " for " + hours + " hours");
            }
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // More actions
    // ---------------------------------------------------------------------------------------------------------

    public enum TeleportWhat { SelfToTarget, TargetToSelf, TargetAway, SwapPlaces }

    /// <summary>A skip: the caster to the target, the target to the caster, the target far away, or swap places.</summary>
    public class Action_Teleport : EventAction
    {
        public TeleportWhat what = TeleportWhat.SelfToTarget; public float distance = 15f;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map; var me = c.holder; var other = c.other;
            if (map == null) return;
            void Move(Thing th, IntVec3 to)
            {
                if (th == null || !th.Spawned || !to.IsValid) return;
                FleckMaker.Static(th.Position, map, FleckDefOf.PsycastSkipFlashEntry, 1f);
                var cell = CellFinder.StandableCellNear(to, map, 3f);
                if (!cell.IsValid) return;
                th.Position = cell;
                if (th is Pawn p) { p.Notify_Teleported(); p.pather?.StopDead(); }
                FleckMaker.Static(cell, map, FleckDefOf.PsycastSkipInnerExit, 1f);
            }
            switch (what)
            {
                case TeleportWhat.SelfToTarget: Move(me, other != null ? other.Position : c.cell); break;
                case TeleportWhat.TargetToSelf: if (me != null) Move(other, me.Position); break;
                case TeleportWhat.TargetAway: if (other != null) Move(other, CellFinder.RandomClosewalkCellNear(other.Position, map, Mathf.RoundToInt(distance))); break;
                case TeleportWhat.SwapPlaces: if (me != null && other != null && other.Spawned) { var a = me.Position; var b = other.Position; Move(me, b); Move(other, a); } break;
            }
        }
    }

    /// <summary>Pushes the target away from the source (negative = pulls it closer).</summary>
    public class Action_Push : EventAction
    {
        public int cells = 4;
        public override void Do(EventContext c, Thing t)
        {
            var src = c.Source;
            if (t == null || !t.Spawned || src == null || t == src) return;
            var map = t.Map;
            var dir = (t.Position - src.Position).ToVector3();
            if (dir.sqrMagnitude < 0.01f) dir = new Vector3(1, 0, 0);
            dir.Normalize();
            var cur = t.Position; var start = t.Position.ToVector3Shifted();
            for (int i = 0; i < Math.Abs(cells); i++)
            {
                // (measured from where it started: step by step the rounding kept slanted pushes in place)
                var next = (start + dir * (Math.Sign(cells) * (i + 1))).ToIntVec3();
                if (next == src.Position || !next.InBounds(map) || !next.Standable(map)) break;
                cur = next;
            }
            if (cur != t.Position) { t.Position = cur; if (t is Pawn p) { p.Notify_Teleported(false, true); p.pather?.StopDead(); } FleckMaker.ThrowDustPuff(cur, map, 1f); }
        }
    }

    /// <summary>Brings a dead pawn back (the target's corpse, or the dead pawn itself).</summary>
    public class Action_Resurrect : EventAction
    {
        public override void Do(EventContext c, Thing t)
        {
            Pawn p = (t as Corpse)?.InnerPawn ?? t as Pawn;
            if (p == null || !p.Dead) return;
            ResurrectionUtility.TryResurrect(p);
        }
    }

    /// <summary>Launches a projectile from the source at the target (a bolt, a fireball, a spear...).</summary>
    public class Action_Projectile : EventAction
    {
        public ThingDef projectile; public int shots = 1;
        public override void Do(EventContext c, Thing t)
        {
            var src = c.Source;
            if (projectile == null || src == null || !src.Spawned || t == null) return;
            for (int i = 0; i < Math.Max(1, shots); i++)
            {
                var proj = (Projectile)GenSpawn.Spawn(projectile, src.Position, src.Map);
                proj.Launch(src, src.DrawPos, new LocalTargetInfo(t), new LocalTargetInfo(t), ProjectileHitFlags.IntendedTarget);
            }
        }
    }

    public class Action_Inspiration : EventAction
    {
        public InspirationDef inspiration;
        public override void Do(EventContext c, Thing t)
        {
            if (!(t is Pawn p) || p.mindState?.inspirationHandler == null) return;
            var def = inspiration ?? p.mindState.inspirationHandler.GetRandomAvailableInspirationDef();
            if (def != null) p.mindState.inspirationHandler.TryStartInspiration(def);
        }
    }

    /// <summary>A visual effect (an EffecterDef) on the target, for a moment.</summary>
    public class Action_Effecter : EventAction
    {
        public EffecterDef effecter;
        public override void Do(EventContext c, Thing t)
        {
            if (effecter == null || t == null || !t.Spawned) return;
            var e = effecter.Spawn();
            e.Trigger(new TargetInfo(t), new TargetInfo(t));
            e.Cleanup();
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Waiting between steps: an action with delayTicks runs later (a psycast can be a chain of steps)
    // ---------------------------------------------------------------------------------------------------------

    public class GameComponent_Delayed : GameComponent
    {
        class Item { public int at; public EventAction a; public EventContext c; }
        readonly List<Item> items = new List<Item>();
        public GameComponent_Delayed(Game game) { }
        public static void Add(EventAction a, EventContext c, int ticks)
        {
            var g = Current.Game.GetComponent<GameComponent_Delayed>();
            if (g == null) return;
            g.items.Add(new Item { at = Find.TickManager.TicksGame + ticks, a = a, c = c });
        }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            if (items.Count == 0) return;
            int now = Find.TickManager.TicksGame;
            foreach (var it in items.Where(x => x.at <= now).ToList())
            {
                items.Remove(it);
                if (Prefs.DevMode) Log.Message("[Studio Events] delayed step runs: " + it.a.GetType().Name);
                try { Runner.DoAction(it.a, it.c); }
                catch (Exception e) { Log.ErrorOnce("[Studio Events] delayed " + it.a.GetType().Name + ": " + e, it.a.GetHashCode()); }
            }
        }
    }
}
