// Studio Events, part 23: MOUNTS (ride any creature: an animal, a mech, a vehicle that is a creature) and VEHICLE AREAS.
// Like Giddy-Up, the creature is not worn: it stays a real creature on the map. The rider remembers which one is theirs
// and the creature gets a "mounted" job that, every tick, puts it on the rider's cell, turned the same way, moving as
// smoothly as the rider; the rider goes at the creature's speed (a stat part on MoveSpeed). Without Harmony the creature
// is drawn a little lower and under people, so the rider shows on its back; with the mod's Harmony part (Use Harmony)
// the rider is drawn higher, sitting on it (data/studioevents/harmony).
// Riding rules (shared with vehicles): they keep riding during the jobs you tick (battle, hunting, fleeing, hauling,
// taking animals to the pen), otherwise they get off when they stop to work; they get off when downed, on fire or in a
// mental break (fleeing in panic keeps riding). A trained mount (or any ridden creature with "fights") attacks enemies
// next to it. Areas: "No vehicles or mounts" (they get off at its edge and walk in) and "Vehicle parking" (they leave the
// vehicle or mount there when it is near where they go).
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using RimWorld.Planet;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.Sound;
using Verse.AI.Group;

namespace __NS__
{
    public enum MountWho { Colonists, Faction, Anyone }

    /// <summary>On a creature's race: it can be ridden.</summary>
    public class CompProperties_StudioMount : CompProperties
    {
        public float speed = 0f;                 // cells per second while ridden (0 = the creature's own speed x speedFactor)
        public float speedFactor = 1f;
        public MountWho who = MountWho.Colonists;
        public TrainableDef training;            // an animal must have learned this first (empty: none)
        public int minAnimals = 0;               // the rider's Animals skill at least
        public float maxRiderSize = 0f;          // riders up to this body size (0 = any)
        public bool autoUse = true;              // colonists ride it to far work by themselves
        public float autoMinCells = 30f, autoMaxWalk = 25f;
        public List<string> keepFor = new List<string> { "Battle", "Hunting", "Fleeing", "Hauling", "Penning" };
        public bool fights = true;               // attacks enemies next to it while ridden
        public float mountDrawLower = 0.22f;     // without Harmony: drawn this much lower so the rider shows on its back
        public Vector3 riderOffset = new Vector3(0f, 0f, 0.32f);   // with Harmony: the rider drawn this much higher
        public bool drawUnderRider = true;       // drawn under people (so riders show on top)
        public float fuelPerCell = 0f;           // a vehicle-creature with a refuelable part: fuel per cell ridden
        public bool waitsForRider = true;        // it waits near its rider when they get off to work
        // raiders arrive on it
        public float enemyChance = 0f;           // per raider (0 = never)
        public float enemyMinPoints = 0f;
        public int enemyMaxPerRaid = 3;
        public List<FactionDef> enemyFactions;   // only these (empty: any hostile faction of at least enemyMinTech)
        public TechLevel enemyMinTech = TechLevel.Neolithic;
        // round V: the rider's accuracy while riding (mounted archery 0.8 = 20 % worse; a trained warhorse 1)
        public float riderShooting = 1f, riderMelee = 1f;
        public CompProperties_StudioMount() { compClass = typeof(CompStudioMount); }
    }

    [StaticConstructorOnStartup]
    public static class StudioMountTex
    {
        public static readonly Texture2D Off = ContentFinder<Texture2D>.Get("UI/Commands/ReleaseAnimals", false) ?? BaseContent.BadTex;
    }
    public class CompStudioMount : ThingComp, IThingHolder
    {
        public CompProperties_StudioMount Props => (CompProperties_StudioMount)props;
        // round V: saddles and barding it carries (MountGear.cs)
        public ThingOwner<Thing> gear;
        public CompStudioMount() { gear = new ThingOwner<Thing>(this); }
        public IThingHolder ParentHolder => parent as IThingHolder;
        public ThingOwner GetDirectlyHeldThings() => gear;
        public void GetChildHolders(List<IThingHolder> outChildren) => ThingOwnerUtility.AppendThingHoldersFromThings(outChildren, gear);
        public override List<PawnRenderNode> CompRenderNodes() => StudioMountGear.Nodes(this);
        public override void PostExposeData() { base.PostExposeData(); Scribe_Deep.Look(ref gear, "studioGear", this); if (gear == null) gear = new ThingOwner<Thing>(this); }
        public override void PostDestroy(DestroyMode mode, Map previousMap) { base.PostDestroy(mode, previousMap); if (previousMap != null && gear.Count > 0) gear.TryDropAll(parent.PositionHeld, previousMap, ThingPlaceMode.Near); }
        public override void Notify_Killed(Map prevMap, DamageInfo? dinfo = null) { base.Notify_Killed(prevMap, dinfo); if (prevMap != null && gear.Count > 0) { gear.TryDropAll(parent.PositionHeld, prevMap, ThingPlaceMode.Near); StudioMountGear.Dirty(Creature); } }
        public Pawn Creature => parent as Pawn;
        public Pawn Rider => StudioMounts.RiderOf(Creature);
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            var r = Rider;
            if (parent.Faction == Faction.OfPlayer)
                foreach (var t in gear.ToList()) yield return new Command_Action { defaultLabel = "Take off " + t.LabelShort, icon = t.def.uiIcon ?? BaseContent.BadTex, action = () => StudioMountGear.TakeOff(Creature, t) };
            if (r != null && r.Faction == Faction.OfPlayer)
                yield return new Command_Action { defaultLabel = "Rider gets off", defaultDesc = r.LabelShort + " gets off " + parent.LabelShort + ".", icon = StudioMountTex.Off, action = () => StudioMounts.Dismount(r, "ordered") };
        }
        public override string CompInspectStringExtra() => string.Join("\n", new[] { Rider != null ? "Ridden by " + Rider.LabelShort : null, gear.Count > 0 ? "Wears: " + string.Join(", ", gear.Select(t => t.LabelShort)) : null }.Where(s => s != null));
    }

    /// <summary>On every person (added at start-up when a mod has mounts): the "Get off" button.</summary>
    public class CompStudioRider : ThingComp
    {
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            foreach (var g in base.CompGetGizmosExtra()) yield return g;
            var p = parent as Pawn;
            var m = StudioMounts.MountOf(p);
            if (m != null && p.Faction == Faction.OfPlayer)
                yield return new Command_Action { defaultLabel = "Get off " + m.LabelShort, defaultDesc = "Get off and leave it here.", icon = StudioMountTex.Off, action = () => StudioMounts.Dismount(p, "ordered") };
        }
    }

    /// <summary>Riding rules shared by vehicles and mounts.</summary>
    public static class StudioRideRules
    {
        static readonly Dictionary<string, string[]> jobs = new Dictionary<string, string[]>
        {
            { "Battle", new[] { "AttackMelee", "AttackStatic", "Wait_Combat", "UseVerbOnThing", "UseVerbOnThingStatic" } },
            { "Hunting", new[] { "Hunt" } },
            { "Fleeing", new[] { "Flee", "FleeAndCower" } },
            { "Hauling", new[] { "HaulToCell", "HaulToContainer", "HaulToTransporter", "HaulCorpseToPublicPlace" } },
            { "Penning", new[] { "RopeToPen", "RopeRoamerToUnenclosedPen", "RopeRoamerToHitchingPost", "ReleaseAnimalToWild" } },
        };
        /// <summary>Does this pawn keep riding / driving now (a job of a ticked kind)?</summary>
        public static bool Keeps(Pawn p, List<string> keepFor)
        {
            if (keepFor == null || keepFor.Count == 0 || p == null) return false;
            if (keepFor.Contains("Battle") && p.Drafted) return true;
            if (keepFor.Contains("Fleeing") && p.MentalStateDef == MentalStateDefOf.PanicFlee) return true;
            var d = p.CurJobDef?.defName;
            if (d == null) return false;
            foreach (var k in keepFor) if (jobs.TryGetValue(k, out var list) && list.Contains(d)) return true;
            return false;
        }
        /// <summary>T4: get off / out now (on fire, a mental break other than fleeing in panic, downed).</summary>
        public static string MustGetOff(Pawn p)
        {
            if (p == null || p.Dead) return "dead";
            if (p.Downed) return "downed";
            if (p.IsBurning()) return "on fire";
            if (p.InMentalState && p.MentalStateDef != MentalStateDefOf.PanicFlee) return "a mental break";
            return null;
        }
        public static bool NoVehicles(IntVec3 c, Map map) => c.IsValid && map != null && c.InBounds(map) && StudioAreas.NoVehicles(map) is Area a && a[c];
        /// <summary>The parking cell nearest to where they go (within 18 cells of it), or Invalid.</summary>
        public static IntVec3 ParkingNear(Map map, IntVec3 dest, Pawn p)
        {
            var a = StudioAreas.Parking(map);
            if (a == null || a.TrueCount == 0) return IntVec3.Invalid;
            IntVec3 best = IntVec3.Invalid; float bd = 18f * 18f;
            foreach (var c in a.ActiveCells)
            {
                float d = c.DistanceToSquared(dest);
                if (d < bd && c.Standable(map) && c.GetFirstItem(map) == null && p.CanReach(c, PathEndMode.OnCell, Danger.Some)) { bd = d; best = c; }
            }
            return best;
        }
    }

    public static class StudioMounts
    {
        public static GameComponent_StudioMounts C => Current.Game?.GetComponent<GameComponent_StudioMounts>();
        public static bool harmonyDraw;          // the mod's Harmony part draws riders on their mounts
        public static Pawn MountOf(Pawn rider) => rider != null && C != null && C.mountOf.TryGetValue(rider, out var m) ? m : null;
        public static Pawn RiderOf(Pawn mount) => mount != null && C != null && C.riderOf.TryGetValue(mount, out var r) ? r : null;
        public static CompStudioMount Comp(Pawn a) => a?.TryGetComp<CompStudioMount>();
        public static bool CanRide(Pawn r, Pawn a, out string why)
        {
            why = null;
            var c = Comp(a);
            if (c == null) { why = "not rideable"; return false; }
            if (a.Dead || a.Downed || a.InMentalState || a.IsBurning()) { why = "it can't now"; return false; }
            if (RiderOf(a) != null && RiderOf(a) != r) { why = "already ridden"; return false; }
            if (MountOf(r) != null) { why = "already riding"; return false; }
            if (StudioVehicles.Of(r) != null) { why = "driving a vehicle"; return false; }
            if (!r.RaceProps.Humanlike || r.Downed || r.InMentalState) { why = "can't ride"; return false; }
            switch (c.Props.who)
            {
                case MountWho.Colonists: if (!r.IsColonist || a.Faction != r.Faction) { why = "not ours"; return false; } break;
                case MountWho.Faction: if (a.Faction != r.Faction) { why = "not ours"; return false; } break;
            }
            if (c.Props.training != null && a.training != null && !a.training.HasLearned(c.Props.training)) { why = "needs training: " + c.Props.training.label; return false; }
            if (c.Props.minAnimals > 0 && (r.skills?.GetSkill(SkillDefOf.Animals)?.Level ?? 0) < c.Props.minAnimals) { why = "needs Animals " + c.Props.minAnimals; return false; }
            if (c.Props.maxRiderSize > 0f && r.BodySize > c.Props.maxRiderSize) { why = "too big for it"; return false; }
            if (a.TryGetComp<CompRefuelable>() is CompRefuelable f && !f.HasFuel) { why = "no fuel"; return false; }
            return true;
        }
        public static JobDef MountJob => StudioVehicles.Job(typeof(JobDriver_StudioMount));
        public static JobDef MountedJob => StudioVehicles.Job(typeof(JobDriver_StudioMounted));
        public static void Mount(Pawn r, Pawn a)
        {
            var c = C; if (c == null || MountedJob == null) return;
            c.mountOf[r] = a; c.riderOf[a] = r;
            a.pather?.StopDead();
            a.jobs.StartJob(JobMaker.MakeJob(MountedJob, r), JobCondition.InterruptForced);
            r.Drawer?.tweener?.ResetTweenedPosToRoot();
            if (Prefs.DevMode && SelfTest.On) StudioMountTest.mounted++;
        }
        public static void Dismount(Pawn r, string why, bool wait = false)
        {
            var c = C; if (c == null || r == null || !c.mountOf.TryGetValue(r, out var a)) return;
            c.mountOf.Remove(r); if (a != null) c.riderOf.Remove(a);
            c.parkAt.Remove(r); c.resumeTo.Remove(r);
            if (a != null && !a.Dead && a.Spawned && a.CurJobDef == MountedJob) a.jobs.EndCurrentJob(JobCondition.InterruptForced);
            // a raider's mount joins the raid when they get off
            if (a != null && a.Spawned && a.Faction != null && !a.Faction.IsPlayer && r.GetLord() is Lord lord && a.GetLord() == null) lord.AddPawn(a);
            // it waits near its rider (when they got off to work)
            if (wait && a != null && a.Spawned && Comp(a)?.Props.waitsForRider != false) StudioMountWait.Start(a, r);
            if (Prefs.DevMode && SelfTest.On) { StudioMountTest.dismounts++; Log.Message("[Studio Events] " + r.LabelShort + " gets off " + a?.LabelShort + " (" + why + ")"); }
        }
    }

    public class GameComponent_StudioMounts : GameComponent
    {
        public Dictionary<Pawn, Pawn> mountOf = new Dictionary<Pawn, Pawn>(), riderOf = new Dictionary<Pawn, Pawn>();
        public Dictionary<Pawn, IntVec3> parkAt = new Dictionary<Pawn, IntVec3>(), resumeTo = new Dictionary<Pawn, IntVec3>();   // riding to a parking place
        List<Pawn> tmpR, tmpM;
        public GameComponent_StudioMounts(Game game) { }
        public override void ExposeData()
        {
            base.ExposeData();
            if (Scribe.mode == LoadSaveMode.Saving) { tmpR = mountOf.Keys.ToList(); tmpM = mountOf.Values.ToList(); }
            Scribe_Collections.Look(ref tmpR, "studioRiders", LookMode.Reference);
            Scribe_Collections.Look(ref tmpM, "studioMounts", LookMode.Reference);
            if (Scribe.mode == LoadSaveMode.PostLoadInit)
            {
                mountOf.Clear(); riderOf.Clear();
                if (tmpR != null && tmpM != null) for (int i = 0; i < Math.Min(tmpR.Count, tmpM.Count); i++) if (tmpR[i] != null && tmpM[i] != null) { mountOf[tmpR[i]] = tmpM[i]; riderOf[tmpM[i]] = tmpR[i]; }
            }
        }
        public override void GameComponentTick()
        {
            if (mountOf.Count == 0 || Find.TickManager.TicksGame % 5 != 0) return;
            foreach (var kv in mountOf.ToList())
            {
                var r = kv.Key; var a = kv.Value;
                // the rider left with a caravan: the mount goes with them
                if (r != null && !r.Spawned && !r.Dead && r.GetCaravan() is Caravan car && a != null && a.Spawned && a.Faction == r.Faction)
                {
                    mountOf.Remove(r); riderOf.Remove(a);
                    a.jobs?.StopAll();
                    a.DeSpawnOrDeselect();
                    if (!a.IsWorldPawn()) Find.WorldPawns.PassToWorld(a);   // caravan members are world pawns
                    car.AddPawn(a, true);
                    if (Prefs.DevMode && SelfTest.On) { StudioMountTest.caravans++; Log.Message("[Studio Events] " + a.LabelShort + " joins the caravan with " + r.LabelShort); }
                    continue;
                }
                // riding to a parking place: get off there, walk on
                if (r != null && r.Spawned && parkAt.TryGetValue(r, out var pk) && r.Position.DistanceTo(pk) <= 1.5f)
                {
                    var back = resumeTo.TryGetValue(r, out var b) ? b : IntVec3.Invalid;
                    StudioMounts.Dismount(r, "parking", true);
                    if (a != null && a.Spawned && pk.Standable(a.Map)) { a.Position = pk; a.Notify_Teleported(false, true); }
                    if (back.IsValid) r.pather.StartPath(back, PathEndMode.OnCell);
                    if (Prefs.DevMode && SelfTest.On) StudioVehicleRoadTest.parkingUsed++;
                    continue;
                }
                // T4: off when downed, on fire, in a mental break; or the creature can't go on
                string why = StudioRideRules.MustGetOff(r) ?? (a == null || a.Dead || a.Downed || a.IsBurning() || (a.InMentalState && a.MentalStateDef != MentalStateDefOf.PanicFlee) ? "the mount can't go on" : null);
                if (why == null && (!r.Spawned || !a.Spawned || r.Map != a.Map)) why = "left the map";
                if (why == null && a.Faction != r.Faction) why = "not theirs any more";
                if (why != null) { StudioMounts.Dismount(r, why); continue; }
                // its own animal mind took it away (fleeing danger...): back under its rider
                if (a.CurJobDef != StudioMounts.MountedJob) { a.jobs.StartJob(JobMaker.MakeJob(StudioMounts.MountedJob, r), JobCondition.InterruptForced); StudioMountTest.pulledBack++; }
            }
        }
    }

    /// <summary>The rider walks to the creature and gets on: A = the creature.</summary>
    public class JobDriver_StudioMount : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(TargetA, job, 1, -1, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDespawnedOrNull(TargetIndex.A);
            this.FailOn(() => !StudioMounts.CanRide(pawn, (Pawn)TargetA.Thing, out _));
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var on = ToilMaker.MakeToil("GetOn");
            on.initAction = () => StudioMounts.Mount(pawn, (Pawn)TargetA.Thing);
            on.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return on;
        }
    }

    /// <summary>The creature while ridden: on its rider's cell every tick (A = the rider). It fights enemies next to it.</summary>
    public class JobDriver_StudioMounted : JobDriver
    {
        IntVec3 last = IntVec3.Invalid;
        public Pawn Rider => TargetA.Thing as Pawn;
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        // without Harmony: drawn a little lower than its cell, so the rider (drawn over it) shows on its back
        public override Vector3 ForcedBodyOffset => StudioMounts.harmonyDraw ? Vector3.zero : new Vector3(0f, 0f, -(StudioMounts.Comp(pawn)?.Props.mountDrawLower ?? 0.2f));
        protected override IEnumerable<Toil> MakeNewToils()
        {
            var ride = ToilMaker.MakeToil("Mounted");
            ride.tickAction = () =>
            {
                var r = Rider;
                if (r == null || StudioMounts.MountOf(r) != pawn) { EndJobWith(JobCondition.InterruptForced); return; }
                if (!r.Spawned || r.Map != pawn.Map) return;
                if (pawn.Position != r.Position) pawn.Position = r.Position;
                pawn.Rotation = r.Rotation;
                pawn.Drawer.tweener = r.Drawer.tweener;   // moves as smoothly as the rider (like Giddy-Up)
                var c = StudioMounts.Comp(pawn);
                // a vehicle-creature with fuel: used per cell ridden
                if (c != null && c.Props.fuelPerCell > 0f && last.IsValid && pawn.Position != last && pawn.TryGetComp<CompRefuelable>() is CompRefuelable f) f.ConsumeFuel(c.Props.fuelPerCell * pawn.Position.DistanceTo(last));
                last = pawn.Position;
                // T5: fights enemies next to it
                if (c != null && c.Props.fights && pawn.IsHashIntervalTick(30) && !pawn.stances.FullBodyBusy)
                {
                    var foe = GenAdj.CellsAdjacent8Way(pawn).Where(x => x.InBounds(pawn.Map)).SelectMany(x => x.GetThingList(pawn.Map)).OfType<Pawn>().FirstOrDefault(e => !e.Dead && !e.Downed && e.HostileTo(r));
                    if (foe != null && pawn.meleeVerbs.TryMeleeAttack(foe, null, true) && Prefs.DevMode && SelfTest.On) StudioMountTest.attacks++;
                }
            };
            ride.defaultCompleteMode = ToilCompleteMode.Never;
            // its own tweener again (the mounts' keeper puts it back under the rider if it is still ridden)
            ride.AddFinishAction(() => { pawn.Drawer.tweener = new PawnTweener(pawn); });
            yield return ride;
        }
    }

    /// <summary>MoveSpeed: a rider goes at the mount's speed.</summary>
    public class StatPart_StudioMountSpeed : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (!(req.Thing is Pawn p)) return;
            var m = StudioMounts.MountOf(p); if (m == null) return;
            var c = StudioMounts.Comp(m); if (c == null) return;
            if (m.TryGetComp<CompRefuelable>() is CompRefuelable f && !f.HasFuel) { val = Mathf.Min(val, 1f); return; }
            val = c.Props.speed > 0f ? c.Props.speed : m.GetStatValue(StatDefOf.MoveSpeed) * c.Props.speedFactor;
            // a vehicle-creature that lost parts goes slower, step by step
            if (m.TryGetComp<CompStudioVehicleParts>() is CompStudioVehicleParts parts) val *= parts.SpeedFactor;
            val *= StudioMountGear.SpeedFactor(m);
        }
        public override string ExplanationPart(StatRequest req) => req.Thing is Pawn p && StudioMounts.MountOf(p) is Pawn m ? "riding " + m.LabelShort : null;
    }

    // ---- right-click a rideable creature: Ride it ----
    public class FloatMenuOptionProvider_StudioMount : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clicked, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            if (me == null || clicked == me || StudioMounts.Comp(clicked) == null || StudioMounts.MountJob == null) yield break;
            if (StudioMounts.MountOf(me) == clicked) { yield return new FloatMenuOption("Get off " + clicked.LabelShort, () => StudioMounts.Dismount(me, "ordered")); yield break; }
            if (!StudioMounts.CanRide(me, clicked, out var why)) { yield return new FloatMenuOption("Ride " + clicked.LabelShort + ": " + why, null); yield break; }
            yield return new FloatMenuOption("Ride " + clicked.LabelShort, () => me.jobs.TryTakeOrderedJob(JobMaker.MakeJob(StudioMounts.MountJob, clicked), JobTag.Misc));
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioMountsStartup
    {
        static StudioMountsStartup()
        {
            var mounts = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race != null && d.HasComp(typeof(CompStudioMount))).ToList();
            if (mounts.Count == 0) return;
            // drawn under people, so riders show on top
            foreach (var d in mounts) if (d.GetCompProperties<CompProperties_StudioMount>()?.drawUnderRider ?? true) d.altitudeLayer = AltitudeLayer.LayingPawn;
            // the "Get off" button on every person
            foreach (var d in DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.race != null && d.race.Humanlike))
            {
                if (d.comps == null) d.comps = new List<CompProperties>();
                if (!d.comps.Any(c => c.compClass == typeof(CompStudioRider))) d.comps.Add(new CompProperties(typeof(CompStudioRider)));
            }
            var stat = StatDefOf.MoveSpeed;
            if (stat.parts == null) stat.parts = new List<StatPart>();
            if (!stat.parts.Any(q => q.GetType().Name == "StatPart_StudioMountSpeed")) stat.parts.Add(new StatPart_StudioMountSpeed { parentStat = stat });
            if (Prefs.DevMode) Log.Message("[Studio Events] mounts ready: " + string.Join(", ", mounts.Select(m => m.defName)));
        }
    }

    // ======================================================== vehicle areas ========================================================
    public class Area_StudioNoVehicles : Area
    {
        public Area_StudioNoVehicles() { }
        public Area_StudioNoVehicles(AreaManager m) : base(m) { }
        public override string Label => "No vehicles or mounts";
        public override Color Color => new Color(0.9f, 0.3f, 0.3f);
        public override int ListPriority => 3100;
        public override string GetUniqueLoadID() => "Area_" + ID + "_StudioNoVehicles";
    }
    public class Area_StudioParking : Area
    {
        public Area_StudioParking() { }
        public Area_StudioParking(AreaManager m) : base(m) { }
        public override string Label => "Vehicle parking";
        public override Color Color => new Color(0.3f, 0.6f, 1f);
        public override int ListPriority => 3101;
        public override string GetUniqueLoadID() => "Area_" + ID + "_StudioParking";
    }
    /// <summary>Keeps the two areas of each map. They are NOT in the game's own list of areas: a class of a mod in that list leaves a hole
    /// in the save when the mod is taken out, and the game's path finder then fails on every tick, for ever.</summary>
    public class MapComponent_StudioAreas : MapComponent
    {
        public Area_StudioNoVehicles noVehicles; public Area_StudioParking parking;
        public MapComponent_StudioAreas(Map map) : base(map) { }
        public override void ExposeData()
        {
            base.ExposeData();
            if (Scribe.mode == LoadSaveMode.Saving) Collect();
            Scribe_Deep.Look(ref noVehicles, "noVehicles"); Scribe_Deep.Look(ref parking, "parking");
            if (Scribe.mode == LoadSaveMode.LoadingVars) { if (noVehicles != null) noVehicles.areaManager = map.areaManager; if (parking != null) parking.areaManager = map.areaManager; }
        }
        public override void FinalizeInit() { base.FinalizeInit(); Collect(); }
        // saves made before this: the areas were in the game's list
        void Collect()
        {
            var all = map.areaManager.AllAreas; var a = all.OfType<Area_StudioNoVehicles>().FirstOrDefault(); var b = all.OfType<Area_StudioParking>().FirstOrDefault();
            if (a == null && b == null) return;
            noVehicles = a ?? noVehicles; parking = b ?? parking; all.RemoveAll(x => x is Area_StudioNoVehicles || x is Area_StudioParking);
        }
        public override void MapComponentUpdate() { noVehicles?.AreaUpdate(); parking?.AreaUpdate(); }
    }
    public static class StudioAreas
    {
        static bool? used;
        public static bool Used => used ?? (used = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioVehicle>() || (d.race != null && d.HasComp(typeof(CompStudioMount))))).Value;
        static MapComponent_StudioAreas last;
        static MapComponent_StudioAreas Of(Map map)
        {
            if (map?.areaManager == null || !Used) return null; if (last?.map == map) return last;
            var c = map.GetComponent<MapComponent_StudioAreas>(); if (c == null) map.components.Add(c = new MapComponent_StudioAreas(map)); return last = c;
        }
        public static Area NoVehicles(Map map) { var c = Of(map); return c == null ? null : c.noVehicles ?? (c.noVehicles = new Area_StudioNoVehicles(map.areaManager)); }
        public static Area Parking(Map map) { var c = Of(map); return c == null ? null : c.parking ?? (c.parking = new Area_StudioParking(map.areaManager)); }
    }
    public abstract class Designator_StudioArea : Designator_Cells
    {
        protected abstract Area AreaOf(Map map);
        protected abstract bool Adds { get; }
        public override bool DragDrawMeasurements => true;
        public override DrawStyleCategoryDef DrawStyleCategory => DrawStyleCategoryDefOf.Areas;
        protected Designator_StudioArea()
        {
            soundDragSustain = SoundDefOf.Designate_DragAreaAdd; soundDragChanged = null; soundSucceeded = SoundDefOf.Designate_ZoneAdd; useMouseIcon = true;
        }
        public override AcceptanceReport CanDesignateCell(IntVec3 c) => c.InBounds(Map) && !c.Fogged(Map) && AreaOf(Map) is Area a && a[c] != Adds;
        public override void DesignateSingleCell(IntVec3 c) { var a = AreaOf(Map); if (a != null) a[c] = Adds; }
        public override void SelectedUpdate() { GenUI.RenderMouseoverBracket(); AreaOf(Map)?.MarkForDraw(); }
    }
    public class Designator_StudioNoVehiclesExpand : Designator_StudioArea
    {
        public Designator_StudioNoVehiclesExpand() { defaultLabel = "No vehicles or mounts"; defaultDesc = "Paint where vehicles and mounts don't go: riders get off at its edge and walk in (inside the base)."; icon = ContentFinder<Texture2D>.Get("UI/Designators/NoRoofArea"); }
        protected override Area AreaOf(Map map) => StudioAreas.NoVehicles(map);
        protected override bool Adds => true;
    }
    public class Designator_StudioNoVehiclesClear : Designator_StudioArea
    {
        public Designator_StudioNoVehiclesClear() { defaultLabel = "Clear no vehicles"; defaultDesc = "Vehicles and mounts may go here again."; icon = ContentFinder<Texture2D>.Get("UI/Designators/NoRoofAreaClear", false) ?? ContentFinder<Texture2D>.Get("UI/Designators/Deconstruct"); }
        protected override Area AreaOf(Map map) => StudioAreas.NoVehicles(map);
        protected override bool Adds => false;
    }
    public class Designator_StudioParkingExpand : Designator_StudioArea
    {
        public Designator_StudioParkingExpand() { defaultLabel = "Vehicle parking"; defaultDesc = "Paint where vehicles and mounts are left when it is near where the rider goes."; icon = ContentFinder<Texture2D>.Get("UI/Designators/HomeAreaOn"); }
        protected override Area AreaOf(Map map) => StudioAreas.Parking(map);
        protected override bool Adds => true;
    }
    public class Designator_StudioParkingClear : Designator_StudioArea
    {
        public Designator_StudioParkingClear() { defaultLabel = "Clear vehicle parking"; defaultDesc = "Not a parking place any more."; icon = ContentFinder<Texture2D>.Get("UI/Designators/HomeAreaOff"); }
        protected override Area AreaOf(Map map) => StudioAreas.Parking(map);
        protected override bool Adds => false;
    }

    // ---- self test (StudioSelfTest.txt): colonists ride each kind of mount far, it follows every tick, fights, off on fire ----
    public class StudioMountTest : GameComponent
    {
        public static int mounted, dismounts, attacks, pulledBack, caravans, waited, saddled, saddleNodes;
        public StudioMountTest(Game game) { }
        int at = -1, step; bool retried; Caravan car;
        List<Pawn> riders = new List<Pawn>(), mounts = new List<Pawn>(); List<IntVec3> fars = new List<IntVec3>(); List<float> walks = new List<float>();
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.race != null && d.HasComp(typeof(CompStudioMount))) ? Find.TickManager.TicksGame + 2600 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: mounts failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                // one of each kind of mount (up to 3: a game animal made rideable, a vehicle-creature...)
                var kinds = DefDatabase<PawnKindDef>.AllDefsListForReading.Where(k => k.race != null && k.race.HasComp(typeof(CompStudioMount))).GroupBy(k => k.race).Select(g => g.First()).Take(3).ToList();
                var free = map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed && p.GetLord() == null && StudioVehicles.Of(p) == null && StudioMounts.MountOf(p) == null && !p.apparel.WornApparel.Any(a => a is Apparel_StudioWearable) && p.health.capacities.CapableOf(PawnCapacityDefOf.Moving) && !p.WorkTagIsDisabled(WorkTags.Violent)).ToList();
                for (int i = 0; i < kinds.Count && i < free.Count; i++)
                {
                    var r = free[i];
                    var m = PawnGenerator.GeneratePawn(new PawnGenerationRequest(kinds[i], Faction.OfPlayer));
                    GenSpawn.Spawn(m, CellFinder.RandomClosewalkCellNear(r.Position, map, 3), map);
                    if (m.training != null) foreach (var td in DefDatabase<TrainableDef>.AllDefsListForReading) if (m.training.CanAssignToTrain(td).Accepted) m.training.Train(td, null, true);
                    walks.Add(r.GetStatValue(StatDefOf.MoveSpeed));
                    bool ok = StudioMounts.CanRide(r, m, out var why);
                    Log.Message("[Studio Events] self test: mount " + kinds[i].race.defName + " next to " + r.LabelShort + ": can ride " + ok + (why != null ? " (" + why + ")" : "") + "; drawn at " + m.def.altitudeLayer + ", fuel " + (m.TryGetComp<CompRefuelable>()?.Fuel.ToString("F0") ?? "none"));
                    r.drafter.Drafted = false;
                    r.jobs.StopAll();
                    r.jobs.TryTakeOrderedJob(JobMaker.MakeJob(StudioMounts.MountJob, m), JobTag.Misc);
                    riders.Add(r); mounts.Add(m);
                }
                if (riders.Count == 0) { at = -1; return; }
                step = 1; at = now + 800; return;
            }
            if (step == 1 && !retried && riders.Where((r, i) => StudioMounts.MountOf(r) != mounts[i]).Any())
            {
                // someone was busy (manning a turret...): once more
                retried = true;
                for (int i = 0; i < riders.Count; i++) if (StudioMounts.MountOf(riders[i]) != mounts[i]) { riders[i].jobs.StopAll(); riders[i].jobs.TryTakeOrderedJob(JobMaker.MakeJob(StudioMounts.MountJob, mounts[i]), JobTag.Misc); }
                at = now + 800; return;
            }
            if (step == 1)
            {
                for (int i = 0; i < riders.Count; i++)
                {
                    var r = riders[i]; var m = mounts[i];
                    Log.Message("[Studio Events] self test: " + r.LabelShort + " on " + m.def.defName + ": mounted " + (StudioMounts.MountOf(r) == m) + ", the mount's job " + m.CurJobDef?.defName + ", speed walking " + walks[i].ToString("F1") + " -> riding " + r.GetStatValue(StatDefOf.MoveSpeed).ToString("F1") + " cells/s");
                    var far = CellFinder.RandomClosewalkCellNear(r.Position, map, 40, c => c.DistanceTo(r.Position) > 25 && r.CanReach(c, PathEndMode.OnCell, Danger.Deadly));
                    fars.Add(far);
                    r.drafter.Drafted = true;                 // drafted: battle keeps riding
                    r.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, far), JobTag.Misc);
                }
                step = 2; at = now + 400; return;
            }
            if (step == 2)
            {
                var enemy = Find.FactionManager.AllFactions.FirstOrDefault(f => !f.IsPlayer && f.HostileTo(Faction.OfPlayer) && f.def.humanlikeFaction && !f.temporary && !f.Hidden);
                for (int i = 0; i < riders.Count; i++)
                {
                    var r = riders[i]; var m = mounts[i];
                    Log.Message("[Studio Events] self test: riding " + m.def.defName + ": rider " + r.Position.DistanceTo(fars[i]).ToString("F0") + " cells from the place, the mount " + m.Position.DistanceTo(r.Position).ToString("F1") + " cells from its rider, still mounted " + (StudioMounts.MountOf(r) == m) + ", fuel " + (m.TryGetComp<CompRefuelable>()?.Fuel.ToString("F1") ?? "none"));
                    if (enemy == null) continue;
                    var foe = PawnGenerator.GeneratePawn(new PawnGenerationRequest(enemy.RandomPawnKind(), enemy));
                    GenSpawn.Spawn(foe, CellFinder.RandomClosewalkCellNear(r.Position, map, 1, c => c != r.Position), map);
                    foe.equipment?.DestroyAllEquipment(); foe.stances.stunner.StunFor(600, null, false);
                }
                step = 3; at = now + 300; return;
            }
            if (step == 3)
            {
                Log.Message("[Studio Events] self test: mounts attacked enemies " + attacks + " time(s) (fighting mounts only)");
                foreach (var r in riders) r.TryAttachFire(0.4f, null);   // T4: the riders catch fire
                step = 4; at = now + 120; return;
            }
            for (int i = 0; i < riders.Count && step == 4; i++)
            {
                var r = riders[i];
                Log.Message("[Studio Events] self test: " + r.LabelShort + " on fire -> still mounted " + (StudioMounts.MountOf(r) == mounts[i]));
                r.drafter.Drafted = false;
                var fire = r.GetAttachment(ThingDefOf.Fire); if (fire != null) fire.Destroy();
            }
            if (step == 4) Log.Message("[Studio Events] self test: mounts: got on " + mounted + " time(s), got off " + dismounts + " time(s), pulled back under the rider " + pulledBack + " time(s)");
            if (step == 4)
            {
                // a caravan: a new colonist on a new mount of the first kind leaves with a caravan - the mount goes with them
                var r0 = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer);
                GenSpawn.Spawn(r0, CellFinder.RandomClosewalkCellNear(map.Center, map, 10), map);
                var m0 = PawnGenerator.GeneratePawn(new PawnGenerationRequest(mounts[0].kindDef, Faction.OfPlayer));
                GenSpawn.Spawn(m0, r0.Position, map);
                mounts[0] = m0;
                {
                    StudioMounts.Mount(r0, m0);
                    r0.DeSpawnOrDeselect();
                    car = CaravanMaker.MakeCaravan(new List<Pawn> { r0 }, Faction.OfPlayer, map.Tile, true);
                    step = 5; at = now + 120; return;
                }
            }
            if (step == 5 && car != null) Log.Message("[Studio Events] self test: caravan: the mount went with its rider " + car.PawnsListForReading.Contains(mounts[0]) + " (caravans joined " + caravans + "); mounts waited for riders " + waited + " time(s)");
            at = -1;
        }
    }
}
