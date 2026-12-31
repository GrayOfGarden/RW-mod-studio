// Studio Events, part 3: weapons "when it hits", gas clouds, things that crash from the sky, drop pods, and a crash
// event the storyteller can start (a ship part with any creatures, a drop pod with items or people).
// Compiled with StudioEvents.cs and Stories.cs into the mod (namespace __NS__). Licence: MIT (this file only).
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    // ---------------------------------------------------------------------------------------------------------
    // "When it hits": the rules live on the weapon (its CompProperties_Events, trigger Hit)
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>A bullet that tells its gun's rules what it hit (the bullet's thingClass).</summary>
    public class Bullet_Events : Bullet
    {
        protected override void Impact(Thing hitThing, bool blockedByShield = false)
        {
            var attacker = launcher as Pawn;
            ThingWithComps gun = attacker?.equipment?.Primary;
            if (gun == null || (equipmentDef != null && gun.def != equipmentDef)) gun = (launcher as Building_TurretGun)?.gun as ThingWithComps;
            var map = Map; var pos = Position;
            base.Impact(hitThing, blockedByShield);
            if (hitThing == null || gun == null) return;
            gun.GetComp<CompEvents>()?.FireHit(hitThing, attacker);
        }
    }

    /// <summary>A melee attack that tells its weapon's rules what it hit (the ManeuverDef's verbClass; damage stays the game's).</summary>
    public class Verb_MeleeEvents : Verb_MeleeAttackDamage
    {
        protected override DamageWorker.DamageResult ApplyMeleeDamageToTarget(LocalTargetInfo target)
        {
            var res = base.ApplyMeleeDamageToTarget(target);
            var weapon = EquipmentSource;
            if (weapon != null && target.Thing != null) weapon.GetComp<CompEvents>()?.FireHit(target.Thing, CasterPawn);
            return res;
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Actions
    // ---------------------------------------------------------------------------------------------------------

    public enum Gas { BlindSmoke, Toxic, Rot, DeadlifeDust }

    /// <summary>A cloud of gas around it (smoke, toxic gas, rot stink, deadlife dust). Its radius can grow every day.</summary>
    public class Action_Gas : EventAction
    {
        public Gas gas = Gas.BlindSmoke; public int amount = 120;
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map; var center = c.cell;
            if (map == null || !center.IsValid) return;
            float r = Mathf.Min(RadiusNow(c), GenRadial.MaxRadialPatternRadius - 1);
            var type = (GasType)Enum.Parse(typeof(GasType), gas.ToString());
            foreach (var cell in GenRadial.RadialCellsAround(center, r, true))
                if (cell.InBounds(map) && !cell.Filled(map)) GasUtility.AddGas(cell, map, type, amount);
        }
    }

    public enum JoinAs { Own, Player, Hostile, Wild }

    /// <summary>Drop pods land with people or creatures of any kind (the game's or yours) and/or items.</summary>
    public class Action_DropPods : EventAction
    {
        public PawnKindDef kind; public IntRange count = new IntRange(1, 1); public JoinAs join = JoinAs.Own; public bool manhunter = false;
        public ThingDef item; public IntRange itemCount = new IntRange(0, 0);
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map ?? Find.AnyPlayerHomeMap;
            if (map == null) return;
            var things = new List<Thing>();
            var pawns = Crash.MakePawns(kind, count.RandomInRange, join, map);
            things.AddRange(pawns);
            things.AddRange(Crash.MakeItems(item, itemCount.RandomInRange));
            if (things.Count == 0) return;
            var cell = c.cell.IsValid && target != Target.Self ? c.cell : DropCellFinder.RandomDropSpot(map);
            DropPodUtility.DropThingsNear(cell, map, things, 110, false, false, true, false);
            if (manhunter) Crash.Angry(pawns);
        }
    }

    /// <summary>Something crashes from the sky (a ship part, a chunk, a meteorite...) with creatures and items inside.</summary>
    public class Action_Skyfaller : EventAction
    {
        public ThingDef thing; public ThingDef skyfaller;
        public PawnKindDef kind; public IntRange count = new IntRange(0, 0); public JoinAs join = JoinAs.Hostile; public bool manhunter = true;
        public ThingDef item; public IntRange itemCount = new IntRange(0, 0);
        public override bool Once => true;
        public override void Do(EventContext c, Thing t)
        {
            var map = c.map ?? Find.AnyPlayerHomeMap;
            if (map == null) return;
            Crash.Drop(map, c.cell, thing, skyfaller, kind, count.RandomInRange, join, manhunter, item, itemCount.RandomInRange);
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // The crash event: an IncidentDef with workerClass IncidentWorker_Crash and a ModExtension_Crash
    // ---------------------------------------------------------------------------------------------------------

    public class ModExtension_Crash : DefModExtension
    {
        public ThingDef thing;                   // what crashes (a building like a ship part, or nothing)
        public ThingDef skyfaller;               // how it falls (empty: a ship part falls as the game's ship part, drop pods otherwise)
        public PawnKindDef kind;                 // creatures or people inside (the game's or yours)
        public IntRange count = new IntRange(0, 0);
        public bool countFromPoints = false;     // how many from the storyteller's threat points (like a raid)
        public float pointsFactor = 1f;
        public JoinAs join = JoinAs.Hostile; public bool manhunter = true;
        public ThingDef item; public IntRange itemCount = new IntRange(0, 0);
    }

    public class IncidentWorker_Crash : IncidentWorker
    {
        ModExtension_Crash X => def.GetModExtension<ModExtension_Crash>();
        protected override bool CanFireNowSub(IncidentParms parms) => X != null && parms.target is Map;
        protected override bool TryExecuteWorker(IncidentParms parms)
        {
            var x = X; var map = (Map)parms.target;
            if (x == null) return false;
            int n = x.count.RandomInRange;
            if (x.countFromPoints && x.kind != null) n = Math.Max(1, Mathf.RoundToInt(parms.points * x.pointsFactor / Math.Max(1f, x.kind.combatPower)));
            var at = Crash.Drop(map, IntVec3.Invalid, x.thing, x.skyfaller, x.kind, n, x.join, x.manhunter, x.item, x.itemCount.RandomInRange);
            if (!at.IsValid) return false;
            SendStandardLetter(parms, new TargetInfo(at, map));
            return true;
        }
    }

    public static class Crash
    {
        public static List<Pawn> MakePawns(PawnKindDef kind, int n, JoinAs join, Map map)
        {
            var list = new List<Pawn>();
            if (kind == null || n <= 0) return list;
            Faction fac = null;
            if (join == JoinAs.Player) fac = Faction.OfPlayer;
            else if (join == JoinAs.Hostile) fac = kind.RaceProps.Humanlike || kind.RaceProps.IsMechanoid ? (kind.RaceProps.IsMechanoid ? Faction.OfMechanoids : Find.FactionManager.RandomEnemyFaction(false, false, false)) : null;
            else if (join == JoinAs.Own) fac = kind.defaultFactionDef != null ? Find.FactionManager.FirstFactionOfDef(kind.defaultFactionDef) : null;
            if (fac == null && kind.RaceProps.Humanlike && join != JoinAs.Wild) fac = Find.FactionManager.RandomNonHostileFaction(false, false, false);
            for (int i = 0; i < n; i++) list.Add(PawnGenerator.GeneratePawn(new PawnGenerationRequest(kind, fac)));
            return list;
        }
        public static IEnumerable<Thing> MakeItems(ThingDef item, int n)
        {
            if (item == null) yield break;
            while (n > 0)
            {
                var th = ThingMaker.MakeThing(item, item.MadeFromStuff ? GenStuff.DefaultStuffFor(item) : null);
                th.stackCount = Math.Min(n, Math.Max(1, item.stackLimit));
                n -= th.stackCount;
                yield return th;
            }
        }
        public static void Angry(IEnumerable<Pawn> pawns)
        {
            foreach (var p in pawns) if (!p.RaceProps.Humanlike) p.mindState?.mentalStateHandler?.TryStartMentalState(MentalStateDefOf.ManhunterPermanent, null, true);
        }
        // Crashes a thing (and creatures, items) at cell or at a good spot; returns where.
        public static IntVec3 Drop(Map map, IntVec3 cell, ThingDef thing, ThingDef skyfaller, PawnKindDef kind, int n, JoinAs join, bool manhunter, ThingDef item, int items)
        {
            var sky = skyfaller ?? (thing != null && thing.category == ThingCategory.Building ? ThingDef.Named("CrashedShipPartIncoming") : ThingDefOf.DropPodIncoming);
            if (!cell.IsValid && !CellFinderLoose.TryFindSkyfallerCell(sky, map, TerrainAffordanceDefOf.Walkable, out cell, 10, map.Center, 999999)) cell = DropCellFinder.RandomDropSpot(map);
            var inside = new List<Thing>();
            if (thing != null) inside.Add(ThingMaker.MakeThing(thing, thing.MadeFromStuff ? GenStuff.DefaultStuffFor(thing) : null));
            var pawns = MakePawns(kind, n, join, map);
            inside.AddRange(MakeItems(item, items));
            if (inside.Count > 0) SkyfallerMaker.SpawnSkyfaller(sky, inside, cell, map);
            // creatures land in drop pods around the crash (they come out ready to fight, like the game's ship defenders)
            if (pawns.Count > 0)
            {
                DropPodUtility.DropThingsNear(cell, map, pawns.Cast<Thing>(), 110, false, false, true, false);
                if (manhunter) Angry(pawns);
                if (join == JoinAs.Hostile)
                {
                    var people = pawns.Where(p => p.Faction != null && p.Faction.HostileTo(Faction.OfPlayer)).ToList();
                    if (people.Count > 0) Verse.AI.Group.LordMaker.MakeNewLord(people[0].Faction, new LordJob_AssaultColony(people[0].Faction), map, people);
                }
            }
            return cell;
        }
    }
}
