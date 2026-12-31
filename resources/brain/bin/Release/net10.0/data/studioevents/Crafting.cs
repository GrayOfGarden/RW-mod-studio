// Studio Events, part 4: crafting and tools.
//  - Harvest a body part from a corpse that still has it (a special ingredient filter + a recipe worker that marks the
//    part missing on the corpse instead of destroying it).
//  - A shield while a weapon / tool is held (the game's shield only works worn or built in: the pawn gets a small part
//    that uses the energy of the held item).
//  - Tool bonuses while carried in the inventory (a hediff with stat offsets while the item is carried or held).
// "Made" (crafted / built, with its quality) and "HolderDied" are triggers of CompEvents (StudioEvents.cs).
// Compiled with the other Studio Events files into the mod (namespace __NS__). Licence: MIT (this file only).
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
    // Harvest a part from a corpse
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>On a SpecialThingFilterDef: the body part a corpse must still have (and whether it must be fresh).</summary>
    public class ModExtension_PartFilter : DefModExtension
    {
        public BodyPartDef part;
        public bool fresh = true;
    }

    /// <summary>Matches corpses that LACK the part (or are not fresh): use it in specialFiltersToDisallow so only
    /// corpses that still have it can be ingredients.</summary>
    public class SpecialThingFilterWorker_CorpseLacksPart : SpecialThingFilterWorker
    {
        ModExtension_PartFilter ext;
        ModExtension_PartFilter Ext => ext ?? (ext = DefDatabase<SpecialThingFilterDef>.AllDefs.FirstOrDefault(d => d.workerClass == GetType() && d.Worker == this)?.GetModExtension<ModExtension_PartFilter>());
        public override bool Matches(Thing t)
        {
            if (!(t is Corpse c) || c.InnerPawn == null) return false;
            var x = Ext;
            if (x == null) return false;
            if (x.fresh && c.GetRotStage() != RotStage.Fresh) return true;
            return x.part != null && !c.InnerPawn.health.hediffSet.GetNotMissingParts().Any(p => p.def == x.part);
        }
        public override bool CanEverMatch(ThingDef def) => def.IsCorpse;
    }

    /// <summary>The recipe's worker (RecipeDef workerClass + ModExtension_PartFilter): the corpse is not destroyed, its
    /// part (with everything attached to it) is marked missing, so it can give its other parts later.</summary>
    public class RecipeWorker_HarvestPart : RecipeWorker
    {
        public override void ConsumeIngredient(Thing ingredient, RecipeDef recipe, Map map)
        {
            var x = recipe.GetModExtension<ModExtension_PartFilter>();
            if (ingredient is Corpse c && c.InnerPawn != null && x?.part != null)
            {
                var part = c.InnerPawn.health.hediffSet.GetNotMissingParts().FirstOrDefault(p => p.def == x.part);
                if (part != null)
                {
                    var missing = (Hediff_MissingPart)HediffMaker.MakeHediff(HediffDefOf.MissingBodyPart, c.InnerPawn, part);
                    missing.lastInjury = HediffDefOf.SurgicalCut;
                    missing.IsFresh = false;
                    c.InnerPawn.health.AddHediff(missing, part);
                    return;
                }
            }
            base.ConsumeIngredient(ingredient, recipe, map);
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Shield while held
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>On a weapon / tool: while it is held, bullets and explosions hit this energy first.</summary>
    public class CompProperties_HeldShield : CompProperties
    {
        public float energyMax = 1.1f;            // the game's shield belt: 1.1 (x100 = points of damage)
        public float rechargePerSecond = 0.13f;    // energy back per second
        public int resetTicks = 3200;              // after it breaks
        public float damageFactor = 0.033f;        // energy lost per point of damage (the belt: 0.033)
        public bool blocksMelee = false;
        public CompProperties_HeldShield() { compClass = typeof(CompHeldShield); }
    }

    public class CompHeldShield : ThingComp
    {
        public float energy = -1f; public int brokenUntil; int lastTick;
        public CompProperties_HeldShield Props => (CompProperties_HeldShield)props;
        // energy grows back with time (worked out when it is asked for: a held item does not tick)
        public float Energy
        {
            get
            {
                int now = Find.TickManager.TicksGame;
                if (energy < 0) energy = Props.energyMax;
                if (now < brokenUntil) { lastTick = now; return 0f; }
                if (lastTick > 0 && now > lastTick) energy = Mathf.Min(Props.energyMax, energy + Props.rechargePerSecond * (now - lastTick) / 60f);
                lastTick = now;
                return energy;
            }
        }
        // true when it took the hit
        public bool Absorb(Pawn holder, ref DamageInfo dinfo)
        {
            if (dinfo.Def == null || (!dinfo.Def.isRanged && !dinfo.Def.isExplosive && !Props.blocksMelee)) return false;
            if (Energy <= 0f) return false;
            energy -= dinfo.Amount * Props.damageFactor;
            var map = holder.Map;
            if (energy < 0f)
            {
                brokenUntil = Find.TickManager.TicksGame + Props.resetTicks; energy = 0f;
                if (map != null) { SoundDefOf.EnergyShield_Reset.PlayOneShot(new TargetInfo(holder.Position, map)); FleckMaker.Static(holder.TrueCenter(), map, FleckDefOf.ExplosionFlash, 12f); }
            }
            else if (map != null) { SoundDefOf.EnergyShield_AbsorbDamage.PlayOneShot(new TargetInfo(holder.Position, map)); FleckMaker.Static(holder.TrueCenter(), map, FleckDefOf.ExplosionFlash, 4f); }
            return true;
        }
        public override string CompInspectStringExtra() => "Shield: " + Mathf.RoundToInt(Energy * 100f) + " / " + Mathf.RoundToInt(Props.energyMax * 100f);
        public override void PostExposeData() { base.PostExposeData(); Scribe_Values.Look(ref energy, "heldShieldEnergy", -1f); Scribe_Values.Look(ref brokenUntil, "heldShieldBroken"); }
    }

    /// <summary>The pawn's own part that lets a held shield take hits (added at start-up to every tool-using race,
    /// only when a mod has a weapon with CompProperties_HeldShield).</summary>
    public class CompShieldUser : ThingComp
    {
        public override void PostPreApplyDamage(ref DamageInfo dinfo, out bool absorbed)
        {
            absorbed = false;
            if (!(parent is Pawn p) || p.equipment?.Primary == null) return;
            var s = p.equipment.Primary.GetComp<CompHeldShield>();
            if (s != null && s.Absorb(p, ref dinfo)) absorbed = true;
        }
    }

    [StaticConstructorOnStartup]
    public static class CraftingStartup
    {
        static CraftingStartup()
        {
            if (!DefDatabase<ThingDef>.AllDefs.Any(d => d.comps != null && d.comps.Any(c => c is CompProperties_HeldShield))) return;
            foreach (var d in DefDatabase<ThingDef>.AllDefs.Where(d => d.race != null && d.race.ToolUser))
            {
                if (d.comps == null) d.comps = new List<CompProperties>();
                if (!d.comps.Any(c => c.compClass == typeof(CompShieldUser))) d.comps.Add(new CompProperties(typeof(CompShieldUser)));
            }
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Tool bonuses while carried
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>On an item: while a pawn carries it (inventory) or holds it, the pawn has this hediff (its stages give
    /// the bonuses: mining speed, yield, anything). Looked at every 250 ticks.</summary>
    public class CompProperties_CarriedTool : CompProperties
    {
        public HediffDef hediff;
        public bool alsoWhenHeld = true;
        public CompProperties_CarriedTool() { compClass = typeof(CompCarriedTool); }
    }
    public class CompCarriedTool : ThingComp { public CompProperties_CarriedTool Props => (CompProperties_CarriedTool)props; }

    public class GameComponent_CarriedTools : GameComponent
    {
        static List<HediffDef> toolHediffs;
        public GameComponent_CarriedTools(Game game) { }
        public override void GameComponentTick() { using (Perf.Measure()) PerfTick(); }
        void PerfTick()
        {
            if (Find.TickManager.TicksGame % 250 != 7) return;
            if (toolHediffs == null) toolHediffs = DefDatabase<ThingDef>.AllDefs.SelectMany(d => d.comps ?? new List<CompProperties>()).OfType<CompProperties_CarriedTool>().Select(c => c.hediff).Where(h => h != null).Distinct().ToList();
            if (toolHediffs.Count == 0) return;
            foreach (var map in Find.Maps)
                foreach (var p in map.mapPawns.AllPawnsSpawned.ToList())
                {
                    if (p.Dead) continue;
                    var want = new HashSet<HediffDef>();
                    if (p.inventory != null) foreach (var t in p.inventory.innerContainer) { var c = t.TryGetComp<CompCarriedTool>(); if (c?.Props.hediff != null) want.Add(c.Props.hediff); }
                    var held = p.equipment?.Primary?.TryGetComp<CompCarriedTool>();
                    if (held?.Props.hediff != null && held.Props.alsoWhenHeld) want.Add(held.Props.hediff);
                    foreach (var h in toolHediffs)
                    {
                        var has = p.health.hediffSet.GetFirstHediffOfDef(h);
                        if (want.Contains(h) && has == null) p.health.AddHediff(h);
                        else if (!want.Contains(h) && has != null) p.health.RemoveHediff(has);
                    }
                }
        }
    }

    // ---------------------------------------------------------------------------------------------------------
    // Action: turn into something else (things)
    // ---------------------------------------------------------------------------------------------------------

    /// <summary>The thing turns into another thing (same place, same stack size when it can; quality kept when both have one).</summary>
    public class Action_Replace : EventAction
    {
        public ThingDef thing; public bool keepStack = true;
        [MustTranslate] public string message;
        public override void Do(EventContext c, Thing t)
        {
            if (t == null || t is Pawn || thing == null || t.Destroyed) return;
            var map = t.MapHeld; var cell = t.PositionHeld;
            if (map == null) return;
            var n = ThingMaker.MakeThing(thing, thing.MadeFromStuff ? (t.Stuff != null && thing.stuffCategories != null && t.Stuff.stuffProps?.categories?.Any(x => thing.stuffCategories.Contains(x)) == true ? t.Stuff : GenStuff.DefaultStuffFor(thing)) : null);
            if (keepStack) n.stackCount = Math.Max(1, Math.Min(t.stackCount, thing.stackLimit));
            var q1 = t.TryGetComp<CompQuality>(); var q2 = n.TryGetComp<CompQuality>();
            if (q1 != null && q2 != null) q2.SetQuality(q1.Quality, ArtGenerationContext.Colony);
            if (!string.IsNullOrEmpty(message)) Messages.Message(Action_Message.Fill(message, c), new LookTargets(cell, map), MessageTypeDefOf.NeutralEvent);
            var rot = t.Rotation;
            t.Destroy(DestroyMode.Vanish);
            GenSpawn.Spawn(n, cell, map, rot, WipeMode.VanishOrMoveAside);
        }
    }
}
