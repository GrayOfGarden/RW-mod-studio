// Studio Events, part 32: MOUNTS, FURTHER (round V) - saddles, barding and riders.
//  - ModExtension_StudioSaddle on an item: it is put ON a mount (animals wear no clothes in the game, so the mount keeps
//    it in its own gear): a slot (saddle, barding...: one item per slot), stats for the mount (armour, speed, carrying),
//    the riding speed x, stats for the rider while riding (shooting accuracy for mounted archers...), which creatures it
//    fits (kinds, or a body size range), and a picture drawn on the mount (no Harmony: a render node of the game).
//  - Right-click a mount with a colonist: "Put <saddle> on <mount>" (they fetch it and put it on); the mount has a button
//    to take each one off.
//  - CompProperties_StudioMount.riderShooting / riderMelee: the rider's accuracy x while riding (mounted archery).
//  - Foals that inherit their parents' speed: the Studio writes an inherited value (Values.cs) on the mount's race.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;

namespace __NS__
{
    public class ModExtension_StudioSaddle : DefModExtension
    {
        public string slot = "saddle";
        public List<StatModifier> statOffsets = new List<StatModifier>();      // the mount's stats
        public List<StatModifier> statFactors = new List<StatModifier>();
        public float speedFactor = 1f;                                         // riding speed x
        public List<StatModifier> riderStatOffsets = new List<StatModifier>(); // the rider's stats while riding
        public List<ThingDef> races = new List<ThingDef>();                    // fits these (empty: any mount within the size range)
        public float minSize = 0f, maxSize = 99f;
        public string texPath;                                                  // drawn on the mount (Graphic_Multi: _north, _east, _south)
        public float drawScale = 1f;
        public Color color = Color.white;
        public bool Fits(Pawn m) => (races == null || races.Count == 0 || races.Contains(m.def)) && m.BodySize >= minSize && m.BodySize <= maxSize;
    }

    public static class StudioMountGear
    {
        public static ModExtension_StudioSaddle X(Thing t) => t?.def.GetModExtension<ModExtension_StudioSaddle>();
        public static IEnumerable<Thing> Gear(Pawn m) => (StudioMounts.Comp(m)?.gear as IEnumerable<Thing>) ?? Enumerable.Empty<Thing>();
        public static bool SlotFree(Pawn m, string slot) => !Gear(m).Any(t => X(t)?.slot == slot);
        public static JobDef SaddleJob => StudioVehicles.Job(typeof(JobDriver_StudioSaddle));
        public static void PutOn(Pawn m, Thing item)
        {
            var c = StudioMounts.Comp(m); if (c == null || item == null) return;
            if (item.holdingOwner != null) item.holdingOwner.Remove(item);
            if (item.Spawned) item.DeSpawn();
            c.gear.TryAdd(item);
            Dirty(m);
            if (Prefs.DevMode && SelfTest.On) StudioMountTest.saddled++;
        }
        public static void TakeOff(Pawn m, Thing item)
        {
            var c = StudioMounts.Comp(m); if (c == null || item == null || !c.gear.Contains(item)) return;
            if (m.Spawned) c.gear.TryDrop(item, m.Position, m.Map, ThingPlaceMode.Near, out _); else c.gear.Remove(item);
            Dirty(m);
        }
        public static void Dirty(Pawn m) { m.Drawer?.renderer?.SetAllGraphicsDirty(); StatsDirty(m); }
        static void StatsDirty(Pawn m) { }
        public static float SpeedFactor(Pawn m) { float f = 1f; foreach (var t in Gear(m)) { var x = X(t); if (x != null) f *= x.speedFactor; } return f; }
        public static List<PawnRenderNode> Nodes(CompStudioMount c)
        {
            var m = c.Creature; var list = new List<PawnRenderNode>();
            if (m == null || c.gear == null || c.gear.Count == 0) return list;
            var size = m.ageTracker?.CurKindLifeStage?.bodyGraphicData?.drawSize ?? Vector2.one;
            int i = 0;
            foreach (var t in c.gear)
            {
                var x = X(t); if (x == null || x.texPath.NullOrEmpty()) continue;
                var props = new PawnRenderNodeProperties
                {
                    debugLabel = "Studio " + x.slot, texPath = x.texPath, pawnType = PawnRenderNodeProperties.RenderNodePawnType.Any,
                    baseLayer = 30 + i++, overrideMeshSize = size * x.drawScale, color = x.color, parentTagDef = null
                };
                try { list.Add(new PawnRenderNode(m, props, m.Drawer.renderer.renderTree)); }
                catch (Exception e) { Log.WarningOnce("[Studio Events] saddle picture " + x.texPath + ": " + e.Message, x.texPath.GetHashCode()); }
            }
            if (Prefs.DevMode && SelfTest.On) StudioMountTest.saddleNodes += list.Count;
            return list;
        }
    }

    /// <summary>The mount's stats from its gear.</summary>
    public class StatPart_StudioSaddle : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn m)) return;
            foreach (var t in StudioMountGear.Gear(m))
            {
                var x = StudioMountGear.X(t); if (x == null) continue;
                val += x.statOffsets.GetStatOffsetFromList(parentStat);
                val *= x.statFactors.GetStatFactorFromList(parentStat);
            }
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (!(req.Thing is Pawn m)) return null;
            var l = StudioMountGear.Gear(m).Where(t => StudioMountGear.X(t) is ModExtension_StudioSaddle x && (x.statOffsets.Any(s => s.stat == parentStat) || x.statFactors.Any(s => s.stat == parentStat))).Select(t => t.LabelCap.ToString()).ToList();
            return l.Count == 0 ? null : "Gear: " + string.Join(", ", l);
        }
    }
    /// <summary>The rider's stats while riding: the gear's rider stats and the mount's riderShooting / riderMelee.</summary>
    public class StatPart_StudioRider : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn r)) return;
            var m = StudioMounts.MountOf(r); if (m == null) return;
            var c = StudioMounts.Comp(m); if (c == null) return;
            if (parentStat == StatDefOf.ShootingAccuracyPawn) val *= c.Props.riderShooting;
            if (parentStat == StatDefOf.MeleeHitChance) val *= c.Props.riderMelee;
            foreach (var t in StudioMountGear.Gear(m)) { var x = StudioMountGear.X(t); if (x != null) val += x.riderStatOffsets.GetStatOffsetFromList(parentStat); }
        }
        public override string ExplanationPart(StatRequest req) => req.Thing is Pawn r && StudioMounts.MountOf(r) is Pawn m ? "riding " + m.LabelShort : null;
    }

    [StaticConstructorOnStartup]
    public static class StudioMountGearStartup
    {
        static void Add(StatDef s, StatPart p) { if (s == null) return; if (s.parts == null) s.parts = new List<StatPart>(); if (s.parts.Any(q => q.GetType() == p.GetType())) return; p.parentStat = s; s.parts.Add(p); }
        static StudioMountGearStartup()
        {
            var mounts = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race != null && d.HasComp(typeof(CompStudioMount))).ToList();
            if (mounts.Count == 0) return;
            var saddles = DefDatabase<ThingDef>.AllDefsListForReading.Select(d => d.GetModExtension<ModExtension_StudioSaddle>()).Where(x => x != null).ToList();
            foreach (var s in saddles.SelectMany(x => x.statOffsets.Concat(x.statFactors)).Select(m => m.stat).Distinct()) Add(s, new StatPart_StudioSaddle());
            var riderStats = new HashSet<StatDef>(saddles.SelectMany(x => x.riderStatOffsets).Select(m => m.stat).Where(s => s != null));
            if (mounts.Any(d => d.GetCompProperties<CompProperties_StudioMount>() is CompProperties_StudioMount p && !Mathf.Approximately(p.riderShooting, 1f))) riderStats.Add(StatDefOf.ShootingAccuracyPawn);
            if (mounts.Any(d => d.GetCompProperties<CompProperties_StudioMount>() is CompProperties_StudioMount p && !Mathf.Approximately(p.riderMelee, 1f))) riderStats.Add(StatDefOf.MeleeHitChance);
            foreach (var s in riderStats) Add(s, new StatPart_StudioRider());
            if (Prefs.DevMode && saddles.Count > 0) Log.Message("[Studio Events] mount gear: " + saddles.Count + " kinds");
        }
    }

    /// <summary>Fetch a saddle (A) and put it on a mount (B).</summary>
    public class JobDriver_StudioSaddle : JobDriver
    {
        Thing Item => TargetA.Thing; Pawn Mount => TargetB.Thing as Pawn;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(TargetA, job, 1, 1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDestroyedOrNull(TargetIndex.A);
            this.FailOn(() => Mount == null || Mount.Dead || !Mount.Spawned);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.ClosestTouch).FailOnSomeonePhysicallyInteracting(TargetIndex.A);
            yield return Toils_Haul.StartCarryThing(TargetIndex.A, false, false, true);
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.Touch);
            var wait = Toils_General.Wait(150, TargetIndex.B).WithProgressBarToilDelay(TargetIndex.B);
            wait.AddPreInitAction(() => Mount?.pather?.StopDead());
            yield return wait;
            var put = ToilMaker.MakeToil("StudioPutOn");
            put.initAction = () =>
            {
                var it = pawn.carryTracker.CarriedThing;
                if (it == null || Mount == null || StudioMountGear.X(it) == null) return;
                pawn.carryTracker.innerContainer.Remove(it);
                StudioMountGear.PutOn(Mount, it);
            };
            yield return put;
        }
    }

    public class FloatMenuOptionProvider_StudioSaddle : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            if (me == null || clicked == me || StudioMounts.Comp(clicked) == null || clicked.Faction != me.Faction || StudioMountGear.SaddleJob == null) yield break;
            var seen = new HashSet<ThingDef>();
            foreach (var t in clicked.Map.listerThings.AllThings.Where(t => t.Spawned && StudioMountGear.X(t) is ModExtension_StudioSaddle x && x.Fits(clicked) && StudioMountGear.SlotFree(clicked, x.slot) && !t.IsForbidden(me)).OrderBy(t => t.Position.DistanceToSquared(me.Position)).ToList())
            {
                if (!seen.Add(t.def)) continue;
                if (!me.CanReserveAndReach(t, PathEndMode.ClosestTouch, Danger.Deadly)) continue;
                var item = t;
                yield return new FloatMenuOption("Put " + t.LabelShort + " on " + clicked.LabelShort, () => me.jobs.TryTakeOrderedJob(JobMaker.MakeJob(StudioMountGear.SaddleJob, item, clicked), JobTag.Misc));
            }
        }
    }
}
