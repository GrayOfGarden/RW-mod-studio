// Studio Events, part 17: VEHICLES - cars, bikes, tanks, boats, bicycles, a bike with a turret.
// No Harmony: a vehicle is something the driver WEARS (an apparel of its own class on its own layer). Worn, it is drawn
// under the driver (a bike: the rider shows on it, turned with it) or over the driver (a car or tank: the roof hides them),
// it sets the driver's speed (a stat part on MoveSpeed), takes the hits meant for the driver (its own hit points and
// armour), carries passengers and cargo inside (they tick inside it like in a transport pod) and fires its turret:
//  - a gun (any weapon's shot: a bike with a machine gun) - slower with fewer crew than it needs;
//  - mortar shells from its own cargo or the crew's inventories: the fire button asks which kind when there are several
//    (like wood / steel for a chair); autofire picks kinds at random; the cannon turns like a turret before it fires.
// Fuel: the game's refuelable part (any items as fuel, any amount each) used up per cell driven. A bicycle needs no fuel
// but tires its rider. Boats: slow on land, fast on shallow water, and AFLOAT on water nobody can walk: the boat is put in
// the water with the crew inside and sails cell by cell (its own path), then the driver wears it again at the shore.
// Parked, it is an item on the ground: right-click it to drive it, get in as a passenger or load shells.
// Compiled with the other Studio Events files (namespace __NS__). MIT.
using System;
using System.Collections.Generic;
using System.Linq;
using RimWorld;
using UnityEngine;
using Verse;
using Verse.AI;
using Verse.Sound;
using Verse.AI.Group;

namespace __NS__
{
    public enum StudioRider { OnTop, Hidden }

    /// <summary>On the vehicle's ThingDef (thingClass Apparel_StudioVehicle).</summary>
    public class ModExtension_StudioVehicle : DefModExtension
    {
        public float speed = 9f;                 // cells per second (people walk about 4.6)
        public bool speedIsFactor = false;       // a bicycle: a factor of the rider's own speed (1.8 = 80 % faster)
        public bool boat = false;                // water: slow on land (speed), fast on water (waterSpeed), afloat on deep water
        public float waterSpeed = 12f;
        public int seats = 0;                    // passengers besides the driver
        public StudioRider rider = StudioRider.OnTop;
        public bool showPassengers = true;       // passengers drawn on it (only when the rider shows)
        public Vector3 passengerOffset = new Vector3(0f, 0f, -0.35f);
        public float fuelPerCell = 0.05f;        // fuel used per cell driven (with a refuelable part)
        public float restFactor = 1f;            // a bicycle: the rider tires this much faster while riding (2 = twice)
        public float protect = 1f;               // the chance a hit on the driver lands on the vehicle
        public float armor = 0.4f;               // the part of that damage the vehicle ignores
        public float outOfFuelSpeed = 1.2f;      // pushing it, without fuel
        // the turret
        public string turretTexPath; public float turretSize = 2f; public Vector3 turretOffset = Vector3.zero;
        public List<Vector3> turretAt;           // where it sits when the vehicle looks north, east and south (empty: turretOffset, turned with it)
        // whoever drives an open one sits in it: the near half of the vehicle, drawn over their legs, and where they sit (north, east, south)
        public string overTexPath; public List<Vector3> seatAt;
        public float turretTurn = 3f;            // degrees per tick
        public ThingDef gun;                     // shoots like this weapon (its first verb)
        public bool mortar = false;              // shoots mortar shells (cargo or the crew's inventories)
        public int crewToFire = 1;               // people needed to fire normally (driver + gunners)
        public float soloSlower = 2.5f;          // with fewer: this many times slower (0 = can't fire)
        public float range = 45f, minRange = 0f, missRadius = 0f;
        public int mortarCooldownTicks = 300;
        public float drawAbove = 0.06f;          // altitude over / under the driver
        public ThingDef projectile;              // the gun shoots this instead of its own bullet (any projectile: a laser, a cannonball...)
        // S2: enemies arrive in it
        public float enemyChance = 0f;           // the chance a raider arrives in one (0 = enemies never use it)
        public float enemyMinPoints = 0f;        // only in raids at least this strong
        public int enemyMaxPerRaid = 2;
        public List<FactionDef> enemyFactions;   // only these factions (empty = any hostile faction with enemyMinTech)
        public TechLevel enemyMinTech = TechLevel.Industrial;
        public int enemyPassengers = 0;          // raiders riding inside besides the crew it needs
        public int enemyShells = 12;             // a mortar brings this many high-explosive shells
        // S3: caravans
        public float caravanSpeed = 0f;          // caravan speed factor while driven (0 = from its speed)
        public float caravanFuelPerTile = 0f;    // fuel per world tile (0 = 40 x fuelPerCell)
        public float carryMass = 0f;             // driven, it weighs nothing and carries this much more (a trunk: kg)
        public List<string> keepFor = new List<string> { "Battle", "Hunting", "Fleeing", "Hauling", "Penning" };   // T3: keep driving during these jobs
        public float ramDamage = 0f;             // T5: hits enemies it drives into (0 = never)
        public DamageDef ramDamageDef;           // (empty: blunt)
        // riding to far work by themselves
        public bool autoUse = true;
        public float autoMinCells = 30f;         // only for trips at least this long
        public float autoMaxWalk = 30f;          // they walk at most this far to the vehicle
        // round V (VehiclesMore.cs): lights, horn, towing
        public float lightRadius = 0f;           // lights the way at night (0 = no lights)
        public Color lightColor = new Color(1f, 0.95f, 0.8f);
        public bool lightAlways = false;         // also by day
        public float hornRadius = 0f;            // a horn that scares animals away (0 = no horn)
        public SoundDef hornSound;
        public bool hornScaresTame = false;
        public bool canTow = false;              // can hitch a trailer
        public bool towAny = false;              // ... or any parked vehicle (a broken one)
        public bool trailer = false;             // a trailer: only towed, never driven
        public float towOffset = 1.7f;           // how far behind it rolls
        public float towSpeedFactor = 0.85f;     // towing slows it this much
        public float CaravanFactor => caravanSpeed > 0f ? caravanSpeed : boat ? 1f : speedIsFactor ? Mathf.Max(1f, speed) : Mathf.Clamp(speed / 4.6f, 1f, 3f);
        public float FuelPerTile => caravanFuelPerTile > 0f ? caravanFuelPerTile : fuelPerCell * 40f;
    }

    public static class StudioVehicles
    {
        public static readonly HashSet<Apparel_StudioVehicle> live = new HashSet<Apparel_StudioVehicle>();
        public static bool harmonyTrunks;   // the Harmony part adds trunk room to the driver's carrying room
        public static Apparel_StudioVehicle Of(Pawn p)
        {
            var l = p?.apparel?.WornApparel;
            if (l == null) return null;
            for (int i = 0; i < l.Count; i++) if (l[i] is Apparel_StudioVehicle v) return v;
            return null;
        }
        public static bool IsShell(ThingDef d) => d?.projectileWhenLoaded?.projectile != null && d.projectileWhenLoaded.projectile.flyOverhead;
        public static JobDef Job(Type driver) => DefDatabase<JobDef>.AllDefsListForReading.FirstOrDefault(j => j.driverClass == driver);
        public static bool Watery(IntVec3 c, Map map) => c.InBounds(map) && c.GetTerrain(map) is TerrainDef t && t.IsWater;
        // fuel: item by item (Fuel.cs)
        public static Thing FindFuel(Pawn p, Thing host) => StudioFuel.FindFuel(p, host);
        public static Job FuelJob(Thing host, Thing fuel) => StudioFuel.FuelJob(host, fuel);
    }

    /// <summary>A vehicle: worn by its driver, parked as an item, afloat (boats) as a thing that sails.</summary>
    public class Apparel_StudioVehicle : Apparel, IThingHolder, ISuspendableThingHolder
    {
        // the people inside wait, frozen like in a cryptosleep casket (no jobs while hidden, no hunger), until they get out
        public bool IsContentsSuspended => true;
        public ThingOwner<Thing> cargo;
        public float turretAngle;
        public bool autoFire = false;
        public bool lightsOn = true; public int hornReady;
        public Apparel_StudioVehicle Towed => cargo.OfType<Apparel_StudioVehicle>().FirstOrDefault();
        public float TrunkRoom => Mathf.Max(0f, X.carryMass) + Mathf.Max(0f, Towed?.X.carryMass ?? 0f);
        public LocalTargetInfo forced = LocalTargetInfo.Invalid;
        public ThingDef forcedShell;
        int nextFire, burstLeft, nextBurstShot;
        IntVec3 lastCell = IntVec3.Invalid;
        bool keepCargo, toldNoFuel, toldNoAmmo;
        // afloat (boats)
        public Pawn helm;
        List<IntVec3> route = new List<IntVec3>();
        int stepLeft, stepTotal;
        IntVec3 fromCell = IntVec3.Invalid;
        LocalTargetInfo lastTarget = LocalTargetInfo.Invalid;
        ModExtension_StudioVehicle x;
        public ModExtension_StudioVehicle X => x ??= def.GetModExtension<ModExtension_StudioVehicle>() ?? new ModExtension_StudioVehicle();

        public Apparel_StudioVehicle() { cargo = new ThingOwner<Thing>(this); }
        public ThingOwner GetDirectlyHeldThings() => cargo;
        public void GetChildHolders(List<IThingHolder> outChildren) => ThingOwnerUtility.AppendThingHoldersFromThings(outChildren, cargo);

        public IEnumerable<Pawn> Passengers => cargo.OfType<Pawn>().Where(p => p != helm);
        public int SeatsFree => X.seats - Passengers.Count();
        public Pawn Driver => Wearer ?? helm;
        public int Crew => (Driver != null && !Driver.Downed ? 1 : 0) + Passengers.Count(p => !p.Downed && !p.Dead);
        public bool Afloat => Spawned && helm != null;
        public CompRefuelable Fuel => GetComp<CompRefuelable>();
        public bool HasFuel => Fuel == null || Fuel.HasFuel;
        Thing Shooter => Wearer != null ? (Thing)Wearer : (Afloat ? this : null);
        Map ShooterMap => Shooter?.MapHeld;

        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Deep.Look(ref cargo, "studioCargo", this);
            Scribe_Values.Look(ref turretAngle, "studioTurret");
            Scribe_Values.Look(ref autoFire, "studioAutoFire");
            Scribe_Values.Look(ref lightsOn, "studioLights", true);
            Scribe_TargetInfo.Look(ref forced, "studioForced");
            Scribe_Defs.Look(ref forcedShell, "studioShell");
            Scribe_References.Look(ref helm, "studioHelm");
            Scribe_Collections.Look(ref route, "studioRoute", LookMode.Value);
            if (Scribe.mode == LoadSaveMode.PostLoadInit) { if (cargo == null) cargo = new ThingOwner<Thing>(this); if (route == null) route = new List<IntVec3>(); }
        }

        // ---- the speed (StatPart_StudioVehicle asks) ----
        public float Speed(Pawn p, float own)
        {
            if (!HasFuel) return Mathf.Min(own, X.outOfFuelSpeed);
            float s = X.speedIsFactor ? own * X.speed : X.speed;
            if (X.boat) s = p.Spawned && StudioVehicles.Watery(p.Position, p.Map) ? X.waterSpeed : X.speed;
            if (def.useHitPoints && HitPoints < MaxHitPoints * 0.3f) s *= 0.7f;
            if (Towed != null) s *= X.towSpeedFactor;
            return s;
        }

        // ---- worn / taken off ----
        public override void Notify_Equipped(Pawn pawn)
        {
            base.Notify_Equipped(pawn);
            StudioVehicles.live.Add(this);
            // kept on: the outfit rules don't take a vehicle off (it isn't clothing)
            pawn.outfits?.forcedHandler?.SetForced(this, true);
            lastCell = pawn.Position;
            if (Spawned == false && helm == pawn) helm = null;
        }
        public override void Notify_Unequipped(Pawn pawn)
        {
            base.Notify_Unequipped(pawn);
            if (keepCargo) return;
            // parked: the passengers stay inside (they can get out with the button), downed ones are carried out
            pawn.outfits?.forcedHandler?.SetForced(this, false);
        }

        /// <summary>The driver gets out: the vehicle is parked where they are; passengers get out next to it.</summary>
        public void Exit(Pawn p, bool everyone = true)
        {
            var map = p.MapHeld; var at = p.PositionHeld;
            if (p.apparel != null && p.apparel.WornApparel.Contains(this))
            {
                if (!p.apparel.TryDrop(this, out _, at, false)) p.apparel.Remove(this);
            }
            if (!Spawned && map != null) GenPlace.TryPlaceThing(this, at, map, ThingPlaceMode.Near);
            this.SetForbidden(false, false);
            if (everyone && map != null) EjectAll(map, PositionHeld);
        }
        /// <summary>Parked by someone who rode it to work: not in a doorway, next to where they stand.</summary>
        public void Park(Pawn p)
        {
            var map = p.MapHeld; var at = p.PositionHeld;
            if (map == null) return;
            if (p.apparel != null && p.apparel.WornApparel.Contains(this)) p.apparel.Remove(this);
            p.outfits?.forcedHandler?.SetForced(this, false);
            if (!Spawned) GenPlace.TryPlaceThing(this, at, map, ThingPlaceMode.Near, null, c => c.GetDoor(map) == null && c.Standable(map));
            this.SetForbidden(false, false);
        }
        // raiders riding inside leave their raid group while hidden (the game's raid AI would look for them on the map) and
        // join it again when they get out
        public Dictionary<Pawn, Lord> crewLords = new Dictionary<Pawn, Lord>();
        public void TakeCrew(Pawn q)
        {
            var lord = q.GetLord();
            if (lord != null) { lord.RemovePawn(q); crewLords[q] = lord; }
            q.DeSpawnOrDeselect();
            cargo.TryAdd(q);
        }
        public void EjectAll(Map map, IntVec3 at)
        {
            foreach (var t in cargo.OfType<Pawn>().ToList())
            {
                if (t == helm) continue;
                cargo.TryDrop(t, at, map, ThingPlaceMode.Near, out _);
                if (t.Spawned && !t.Dead && t.Faction != null && !t.Faction.IsPlayer && t.GetLord() == null)
                {
                    crewLords.TryGetValue(t, out var lord);
                    if (lord == null || !map.lordManager.lords.Contains(lord)) lord = Wearer?.GetLord();
                    if (lord != null && map.lordManager.lords.Contains(lord)) lord.AddPawn(t);
                    else if (t.HostileTo(Faction.OfPlayer)) LordMaker.MakeNewLord(t.Faction, new LordJob_AssaultColony(t.Faction), map, new List<Pawn> { t });
                }
                crewLords.Remove(t);
            }
        }

        // ---- drawing ----
        float Alt(bool over) => over ? X.drawAbove : -X.drawAbove;
        public override void DrawWornExtras()
        {
            base.DrawWornExtras();
            var w = Wearer;
            if (w == null || !w.Spawned) return;
            StudioVehicles.live.Add(this);
            DrawBody(w.DrawPos, w.Rotation, X.rider == StudioRider.Hidden, false, true);
            var tw = Towed;
            if (tw != null) tw.DrawTowed(w.DrawPos - w.Rotation.FacingCell.ToVector3() * X.towOffset, w.Rotation);
        }
        public void DrawTowed(Vector3 at, Rot4 rot) => DrawBody(at, rot, false);
        protected override void DrawAt(Vector3 drawLoc, bool flip = false)
        {
            if (Afloat) { DrawBody(AfloatPos(), Rotation, X.rider == StudioRider.Hidden, true, helm != null); return; }
            base.DrawAt(drawLoc, flip);
            DrawTurret(drawLoc + new Vector3(0, 0.01f, 0));
        }
        Graphic overG;
        void DrawBody(Vector3 at, Rot4 rot, bool over, bool drawHelm = false, bool driven = false)
        {
            var g = Graphic;
            var loc = at; loc.y += Alt(over);
            bool sits = driven && X.rider == StudioRider.OnTop;
            if (sits && X.seatAt != null && X.seatAt.Count == 3) { var s = X.seatAt[rot == Rot4.North ? 0 : rot == Rot4.South ? 2 : 1]; loc.x -= rot == Rot4.West ? -s.x : s.x; loc.z -= s.z; }
            if (drawHelm && helm != null && X.rider == StudioRider.OnTop) DrawPawn(helm, at, rot);
            g?.Draw(loc, rot, this);
            // passengers sit on it (behind the driver) when riders show
            if (X.rider == StudioRider.OnTop && X.showPassengers)
            {
                int k = 0;
                foreach (var p in Passengers.Take(4))
                {
                    k++;
                    var off = X.passengerOffset * k;
                    var r = off.RotatedBy(rot);
                    DrawPawn(p, at + new Vector3(r.x, -0.01f * k, r.z), rot);
                }
            }
            if (sits && !X.overTexPath.NullOrEmpty())
            {
                if (overG == null) overG = new GraphicData { texPath = X.overTexPath, graphicClass = typeof(Graphic_Multi), shaderType = def.graphicData.shaderType, drawSize = def.graphicData.drawSize }.Graphic;
                loc.y = at.y + X.drawAbove; overG.GetColoredVersion(overG.Shader, DrawColor, DrawColorTwo).Draw(loc, rot, this);
            }
            DrawTurret(loc + new Vector3(0, 0.005f, 0));
        }
        static void DrawPawn(Pawn p, Vector3 at, Rot4 rot)
        {
            try
            {
                var r = p.Drawer.renderer;
                r.DynamicDrawPhaseAt(DrawPhase.EnsureInitialized, at, rot, true);
                r.DynamicDrawPhaseAt(DrawPhase.ParallelPreDraw, at, rot, true);
                r.DynamicDrawPhaseAt(DrawPhase.Draw, at, rot, true);
            }
            catch { }
        }
        Graphic turretG;
        void DrawTurret(Vector3 at)
        {
            if (X.turretTexPath.NullOrEmpty()) return;
            // the cannon / gun on top, turned to where it aims (a single picture pointing north)
            if (turretG == null) turretG = new GraphicData { texPath = X.turretTexPath, graphicClass = typeof(Graphic_Single), drawSize = new Vector2(X.turretSize, X.turretSize) }.Graphic;
            var rot = Driver?.Rotation ?? Rotation;
            var off = X.turretOffset.RotatedBy(rot);
            if (X.turretAt != null && X.turretAt.Count == 3) { off = X.turretAt[rot == Rot4.North ? 0 : rot == Rot4.South ? 2 : 1]; if (rot == Rot4.West) off.x = -off.x; }
            turretG.Draw(at + off + new Vector3(0, 0.02f, 0), Rot4.North, this, turretAngle);
        }

        // ---- hits on the driver land on the vehicle ----
        public override bool CheckPreAbsorbDamage(DamageInfo dinfo)
        {
            if (Wearer == null || !def.useHitPoints || !Rand.Chance(X.protect)) return false;
            if (dinfo.Def == null || !dinfo.Def.harmsHealth) return false;
            int dmg = Mathf.Max(1, Mathf.RoundToInt(dinfo.Amount * (1f - X.armor)));
            var w = Wearer;
            HitPoints -= dmg;
            if (HitPoints <= 0)
            {
                // wrecked: everyone falls out, it burns away
                var map = w.MapHeld; var at = w.PositionHeld;
                if (map != null) EjectAll(map, at);
                w.apparel.Remove(this);
                if (map != null) { GenExplosion.DoExplosion(at, map, 1.9f, DamageDefOf.Flame, null, 5); FilthMaker.TryMakeFilth(at, map, ThingDefOf.Filth_Ash, 3); }
                Messages.Message(LabelShortCap + " was wrecked.", new TargetInfo(at, map), MessageTypeDefOf.NegativeEvent);
                Destroy(DestroyMode.KillFinalize);
            }
            return true;
        }

        // ---- every tick (worn, parked or afloat) ----
        protected override void Tick()
        {
            base.Tick();
            var w = Wearer;
            if (w != null && w.Spawned) WornTick(w);
            else if (Afloat) AfloatTick();
            if (X.gun != null || X.mortar) TurretTick();
        }

        Dictionary<Pawn, int> rammed = new Dictionary<Pawn, int>();
        public IntVec3 parkAt = IntVec3.Invalid, resumeTo = IntVec3.Invalid; PathEndMode resumeMode = PathEndMode.OnCell;
        void WornTick(Pawn w)
        {
            if (w.Downed || w.Dead) { Exit(w); return; }
            // T4: out of it when on fire or in a mental break (fleeing in panic keeps driving)
            var off = StudioRideRules.MustGetOff(w);
            if (off != null && w.Spawned) { if (w.Faction == Faction.OfPlayer) Messages.Message(w.LabelShort + " gets out of " + LabelShort + " (" + off + ").", w, MessageTypeDefOf.NeutralEvent, false); Exit(w); return; }
            // T2: not into "no vehicles" (when not drafted: they park at its edge and walk in); the parking place near where they go
            if (!w.Drafted && w.pather != null && w.pather.Moving && w.Faction == Faction.OfPlayer)
            {
                var next = w.pather.nextCell;
                if (parkAt.IsValid && (next == parkAt || w.Position == parkAt))
                {
                    var at = parkAt; var back = resumeTo; var mode = resumeMode; parkAt = IntVec3.Invalid;
                    Park(w);
                    if (Spawned && Position != at && at.Standable(Map) && at.GetFirstItem(Map) == null) Position = at;
                    if (back.IsValid) w.pather.StartPath(back, mode);
                    return;
                }
                if (StudioRideRules.NoVehicles(next, w.Map) && !StudioRideRules.NoVehicles(w.Position, w.Map)) { Park(w); if (Prefs.DevMode && SelfTest.On) StudioVehicleRoadTest.edgeParks++; return; }
            }
            // T5: ramming enemies in the way
            if (X.ramDamage > 0f && w.pather != null && w.pather.Moving && w.IsHashIntervalTick(5)) Ram(w);
            if (lastCell.IsValid && w.Position != lastCell)
            {
                float cells = w.Position.DistanceTo(lastCell);
                if (Fuel != null && X.fuelPerCell > 0f) Fuel.ConsumeFuel(X.fuelPerCell * cells);
                if (!HasFuel && !toldNoFuel && w.Faction == Faction.OfPlayer) { toldNoFuel = true; Messages.Message(LabelShortCap + " is out of fuel: refuel it (park it and let your people bring fuel).", w, MessageTypeDefOf.CautionInput, false); }
            }
            if (HasFuel) toldNoFuel = false;
            lastCell = w.Position;
            // a bicycle tires its rider while moving
            if (X.restFactor > 1f && w.pather != null && w.pather.Moving && w.needs?.rest != null && w.IsHashIntervalTick(60))
                w.needs.rest.CurLevel = Mathf.Max(0f, w.needs.rest.CurLevel - 0.00095f * (X.restFactor - 1f));
        }

        void Ram(Pawn w)
        {
            int now = Find.TickManager.TicksGame;
            foreach (var c in new[] { w.Position, w.pather.nextCell })
            {
                if (!c.InBounds(w.Map)) continue;
                foreach (var e in c.GetThingList(w.Map).OfType<Pawn>().ToList())
                {
                    if (e == w || e.Dead || e.Downed || !e.HostileTo(w)) continue;
                    if (rammed.TryGetValue(e, out int t) && now - t < 90) continue;
                    rammed[e] = now;
                    float f = Mathf.Clamp(Speed(w, 4.6f) / 9f, 0.3f, 2f);
                    e.TakeDamage(new DamageInfo(X.ramDamageDef ?? DamageDefOf.Blunt, X.ramDamage * f, 0.2f, w.Rotation.AsAngle, w, null, def));
                    e.stances?.stunner?.StunFor(45, w, false);
                    if (Prefs.DevMode && SelfTest.On) StudioVehicleRoadTest.rams++;
                }
            }
        }

        // ---- the turret ----
        IEnumerable<Thing> AmmoSources()
        {
            foreach (var t in cargo) if (!(t is Pawn)) yield return t;
            var d = Driver;
            if (d?.inventory != null) foreach (var t in d.inventory.innerContainer) yield return t;
            foreach (var p in Passengers) if (p.inventory != null) foreach (var t in p.inventory.innerContainer) yield return t;
        }
        public Dictionary<ThingDef, int> ShellsHere()
        {
            var d = new Dictionary<ThingDef, int>();
            foreach (var t in AmmoSources()) if (StudioVehicles.IsShell(t.def)) d[t.def] = (d.TryGetValue(t.def, out int n) ? n : 0) + t.stackCount;
            return d;
        }
        bool TakeShell(ThingDef kind)
        {
            var t = AmmoSources().FirstOrDefault(s => s.def == kind);
            if (t == null) return false;
            t.SplitOff(1).Destroy();
            return true;
        }
        bool CanFire(out string why)
        {
            why = null;
            if (Crew < X.crewToFire && X.soloSlower <= 0f) { why = "needs " + X.crewToFire + " people inside"; return false; }
            if (X.mortar && ShellsHere().Count == 0) { why = "no mortar shells (in it or carried by the crew)"; return false; }
            return true;
        }
        float RangeOf() => X.gun?.Verbs?.FirstOrDefault()?.range ?? X.range;
        bool InRange(Thing from, LocalTargetInfo t)
        {
            float d = from.Position.DistanceTo(t.Cell);
            return d <= (X.mortar ? X.range : RangeOf()) && d >= X.minRange && (X.mortar || GenSight.LineOfSight(from.Position, t.Cell, from.Map));
        }
        LocalTargetInfo FindTarget(Thing from)
        {
            Pawn me = Driver; Thing best = null; float bd = float.MaxValue;
            foreach (var p in from.Map.mapPawns.AllPawnsSpawned)
            {
                if (p.Downed || p.Dead || me == null || !p.HostileTo(me)) continue;
                if (!InRange(from, p)) continue;
                float d = p.Position.DistanceToSquared(from.Position);
                if (d < bd) { bd = d; best = p; }
            }
            return best == null ? LocalTargetInfo.Invalid : new LocalTargetInfo(best);
        }
        void TurretTick()
        {
            var from = Shooter;
            if (from == null || !from.Spawned) return;
            // the target: the one you gave, else (autofire) the nearest enemy now and then
            if (forced.IsValid && (forced.HasThing && (forced.Thing.Destroyed || !forced.Thing.Spawned || (forced.Thing is Pawn fp && (fp.Dead || fp.Downed))))) forced = LocalTargetInfo.Invalid;
            if (!forced.IsValid && autoFire && from.IsHashIntervalTick(30)) lastTarget = FindTarget(from);
            if (!autoFire && !forced.IsValid) lastTarget = LocalTargetInfo.Invalid;
            var target = forced.IsValid ? forced : lastTarget;
            if (target.HasThing && (target.Thing.Destroyed || !target.Thing.Spawned)) { lastTarget = LocalTargetInfo.Invalid; return; }
            float want = target.IsValid ? (target.CenterVector3 - from.DrawPos).AngleFlat() : (Driver?.Rotation ?? Rotation).AsAngle;
            turretAngle = Mathf.MoveTowardsAngle(turretAngle, want, X.turretTurn);
            if (!target.IsValid) return;
            int now = Find.TickManager.TicksGame;
            if (burstLeft > 0) { if (now >= nextBurstShot) { Shoot(from, target, null); burstLeft--; nextBurstShot = now + (X.gun?.Verbs?.FirstOrDefault()?.ticksBetweenBurstShots ?? 8); } return; }
            if (now < nextFire || Mathf.Abs(Mathf.DeltaAngle(turretAngle, want)) > 6f || !InRange(from, target)) return;
            if (!CanFire(out var why))
            {
                if (forced.IsValid && !toldNoAmmo) { toldNoAmmo = true; Messages.Message(LabelShortCap + " can't fire: " + why + ".", this, MessageTypeDefOf.RejectInput, false); forced = LocalTargetInfo.Invalid; }
                return;
            }
            toldNoAmmo = false;
            float slower = Crew < X.crewToFire ? X.soloSlower : 1f;
            if (X.mortar)
            {
                var have = ShellsHere().Keys.ToList();
                var kind = forced.IsValid && forcedShell != null && have.Contains(forcedShell) ? forcedShell : have.RandomElement();
                if (!TakeShell(kind)) return;
                Shoot(from, target, kind.projectileWhenLoaded);
                nextFire = now + Mathf.RoundToInt(X.mortarCooldownTicks * slower);
            }
            else
            {
                var v = X.gun.Verbs.First();
                Shoot(from, target, null);
                burstLeft = Mathf.Max(0, v.burstShotCount - 1);
                nextBurstShot = now + v.ticksBetweenBurstShots;
                float cd = X.gun.GetStatValueAbstract(StatDefOf.RangedWeapon_Cooldown) + v.warmupTime;
                nextFire = now + Mathf.RoundToInt(Mathf.Max(0.3f, cd) * 60f * slower);
            }
        }
        void Shoot(Thing from, LocalTargetInfo target, ThingDef projDef)
        {
            var map = from.Map;
            var v = X.gun?.Verbs?.FirstOrDefault();
            projDef = projDef ?? X.projectile ?? v?.defaultProjectile;
            if (projDef == null) return;
            var cell = target.Cell;
            float miss = X.mortar ? Mathf.Max(X.missRadius, 4f) : X.missRadius;
            if (miss > 0f) cell = cell + GenRadial.RadialPattern[Rand.Range(0, GenRadial.NumCellsInRadius(miss))];
            if (!cell.InBounds(map)) cell = target.Cell;
            var proj = (Projectile)GenSpawn.Spawn(projDef, from.Position, map, WipeMode.Vanish);
            var launcher = (Thing)Driver ?? from;
            var origin = from.DrawPos + new Vector3(0, 0, 0).RotatedBy(turretAngle);
            var used = cell == target.Cell ? target : new LocalTargetInfo(cell);
            proj.Launch(launcher, origin, used, target, ProjectileHitFlags.All, false, this);
            (v?.soundCast ?? (X.mortar ? DefDatabase<SoundDef>.GetNamedSilentFail("Mortar_LaunchA") : null))?.PlayOneShot(new TargetInfo(from.Position, map));
            FleckMaker.Static(origin, map, FleckDefOf.ShotFlash, X.mortar ? 12f : 6f);
            if (Prefs.DevMode && SelfTest.On) { StudioVehicleTest.shots++; StudioVehicleTest.by[def.defName] = (StudioVehicleTest.by.TryGetValue(def.defName, out int k) ? k : 0) + 1; }
        }

        // ---- boats afloat ----
        public bool CanSail => X.boat;
        public int RouteLength => route.Count;
        public int WaterCellsOnRoute => MapHeld == null ? 0 : route.Count(c => StudioVehicles.Watery(c, MapHeld));
        /// <summary>The driver puts the boat in the water: it becomes a thing that sails (crew inside) to the cell.</summary>
        public bool StartSailing(IntVec3 dest)
        {
            var w = Wearer; if (w == null || !w.Spawned) return false;
            var map = w.Map; var at = w.Position;
            var path = Route(map, at, dest);
            if (path == null) { Messages.Message("The boat can't get there.", MessageTypeDefOf.RejectInput, false); return false; }
            bool sel = Find.Selector.IsSelected(w);
            keepCargo = true;
            w.apparel.Remove(this);
            keepCargo = false;
            w.jobs?.StopAll();
            w.pather?.StopDead();
            w.DeSpawnOrDeselect();
            cargo.TryAdd(w);
            helm = w;
            Rotation = w.Rotation;
            GenSpawn.Spawn(this, at, map, w.Rotation, WipeMode.Vanish);
            route = path; stepLeft = stepTotal = 0; fromCell = at;
            if (sel) Find.Selector.Select(this, false);
            return true;
        }
        public void SailTo(IntVec3 dest)
        {
            if (!Afloat) return;
            var path = Route(Map, Position, dest);
            if (path == null) { Messages.Message("The boat can't get there.", MessageTypeDefOf.RejectInput, false); return; }
            route = path; stepLeft = stepTotal = 0; fromCell = Position;
        }
        /// <summary>Back on its driver at the shore (the cell it is on or one next to it where people can stand).</summary>
        public bool GoAshore()
        {
            if (!Afloat) return false;
            var map = Map; var at = Position;
            IntVec3 land = at.Standable(map) ? at : GenAdj.CellsAdjacent8Way(this).Where(c => c.InBounds(map) && c.Standable(map)).DefaultIfEmpty(IntVec3.Invalid).First();
            if (!land.IsValid) { Messages.Message("No shore next to the boat.", this, MessageTypeDefOf.RejectInput, false); return false; }
            bool sel = Find.Selector.IsSelected(this);
            var p = helm; helm = null; route.Clear();
            DeSpawn();
            cargo.Remove(p);
            GenSpawn.Spawn(p, land, map);
            p.apparel.Wear(this, false);
            EjectAll(map, land);
            if (sel) Find.Selector.Select(p, false);
            return true;
        }
        int StepTicks(IntVec3 c) => Mathf.Max(1, Mathf.RoundToInt(60f / Mathf.Max(0.2f, HasFuel ? (StudioVehicles.Watery(c, Map) ? X.waterSpeed : X.speed) : X.outOfFuelSpeed)));
        Vector3 AfloatPos()
        {
            var to = Position.ToVector3Shifted();
            if (stepTotal <= 0 || !fromCell.IsValid) return to;
            var f = fromCell.ToVector3Shifted();
            return Vector3.Lerp(to, f, (float)stepLeft / stepTotal);
        }
        public override Vector3 DrawPos => Afloat ? AfloatPos() : base.DrawPos;
        void AfloatTick()
        {
            if (stepLeft > 0) { stepLeft--; return; }
            if (route.Count == 0)
            {
                // arrived: ashore by itself when it can stand there
                if (Position.Standable(Map) && helm != null && !StudioVehicles.Watery(Position, Map)) GoAshore();
                return;
            }
            var next = route[0]; route.RemoveAt(0);
            if (Fuel != null && X.fuelPerCell > 0f) Fuel.ConsumeFuel(X.fuelPerCell * next.DistanceTo(Position));
            fromCell = Position;
            Rotation = Rot4.FromIntVec3(next - Position);
            Position = next;
            stepLeft = stepTotal = StepTicks(next);
            if (route.Count == 0 && Position.Standable(Map) && !StudioVehicles.Watery(Position, Map)) { stepLeft = stepTotal = 0; GoAshore(); }
        }
        /// <summary>Its own path: any water (deep too) is cheap, land is dear, walls and buildings block.</summary>
        public List<IntVec3> Route(Map map, IntVec3 start, IntVec3 dest)
        {
            if (!dest.InBounds(map)) return null;
            bool Ok(IntVec3 c) => c.InBounds(map) && (StudioVehicles.Watery(c, map) ? (c.GetEdifice(map) == null) : c.Standable(map));
            if (!Ok(dest)) return null;
            var cost = new Dictionary<IntVec3, int> { [start] = 0 };
            var prev = new Dictionary<IntVec3, IntVec3>();
            var open = new SortedSet<(int, int, int)>();   // (cost + h, x, z)
            int H(IntVec3 c) => Mathf.RoundToInt(c.DistanceTo(dest) * 10);
            open.Add((H(start), start.x, start.z));
            int guard = 0;
            while (open.Count > 0 && guard++ < 40000)
            {
                var top = open.Min; open.Remove(top);
                var c = new IntVec3(top.Item2, 0, top.Item3);
                if (c == dest) break;
                int cc = cost[c];
                for (int i = 0; i < 8; i++)
                {
                    var n = c + GenAdj.AdjacentCells[i];
                    if (!Ok(n)) continue;
                    int step = (i < 4 ? 10 : 14) * (StudioVehicles.Watery(n, map) ? 1 : 6);
                    int nc = cc + step;
                    if (cost.TryGetValue(n, out int old) && old <= nc) continue;
                    if (cost.ContainsKey(n)) open.Remove((old + H(n), n.x, n.z));
                    cost[n] = nc; prev[n] = c;
                    open.Add((nc + H(n), n.x, n.z));
                }
            }
            if (!prev.ContainsKey(dest) && dest != start) return null;
            var path = new List<IntVec3>();
            for (var c = dest; c != start; c = prev[c]) path.Add(c);
            path.Reverse();
            return path;
        }

        // ---- buttons ----
        IEnumerable<Gizmo> Buttons(bool worn)
        {
            var icon = def.uiIcon ?? BaseContent.BadTex;
            foreach (var g in StudioVehicleExtras.Buttons(this, worn)) yield return g;
            if (worn && Wearer != null)
                yield return new Command_Action { defaultLabel = "Get out", defaultDesc = "Park " + LabelShort + " here (passengers get out too).", icon = icon, action = () => Exit(Wearer) };
            if (Passengers.Any())
                yield return new Command_Action { defaultLabel = "Everyone out (" + Passengers.Count() + ")", icon = icon, action = () => EjectAll(MapHeld, PositionHeld) };
            if (Afloat)
            {
                yield return new Command_Target
                {
                    defaultLabel = "Sail to…", icon = icon, targetingParams = new TargetingParameters { canTargetLocations = true, canTargetPawns = false, canTargetBuildings = false },
                    action = (LocalTargetInfo t) => SailTo(t.Cell)
                };
                yield return new Command_Action { defaultLabel = "Go ashore", icon = icon, action = () => GoAshore() };
            }
            if ((X.gun != null || X.mortar) && (worn || Afloat))
            {
                var fire = new Command_Target
                {
                    defaultLabel = X.mortar ? "Fire shells" : "Fire", defaultDesc = X.mortar ? "Fire mortar shells at a place (it asks which kind when there are several)." : "Shoot at a target.",
                    icon = icon, targetingParams = new TargetingParameters { canTargetLocations = X.mortar, canTargetPawns = true, canTargetBuildings = true },
                    action = (LocalTargetInfo t) => OrderFire(t)
                };
                if (!CanFire(out var why)) fire.Disable(why);
                yield return fire;
                if (forced.IsValid) yield return new Command_Action { defaultLabel = "Stop firing", icon = icon, action = () => forced = LocalTargetInfo.Invalid };
                yield return new Command_Toggle { defaultLabel = "Autofire", defaultDesc = "Fire at enemies by itself" + (X.mortar ? " (shell kinds at random)." : "."), icon = icon, isActive = () => autoFire, toggleAction = () => autoFire = !autoFire };
            }
        }
        void OrderFire(LocalTargetInfo t)
        {
            if (!X.mortar) { forced = t; return; }
            var kinds = ShellsHere();
            if (kinds.Count <= 1) { forced = t; forcedShell = kinds.Keys.FirstOrDefault(); return; }
            // several kinds: pick one, like wood or steel for a chair
            var opts = kinds.Select(kv => new FloatMenuOption(kv.Key.LabelCap + " (x" + kv.Value + ")", () => { forced = t; forcedShell = kv.Key; }, kv.Key)).ToList();
            Find.WindowStack.Add(new FloatMenu(opts));
        }
        public override IEnumerable<Gizmo> GetWornGizmos()
        {
            foreach (var g in base.GetWornGizmos()) yield return g;
            foreach (var g in Buttons(true)) yield return g;
            var f = Fuel; if (f != null) foreach (var g in f.CompGetGizmosExtra()) yield return g;
        }
        public override IEnumerable<Gizmo> GetGizmos()
        {
            foreach (var g in base.GetGizmos()) yield return g;
            foreach (var g in Buttons(false)) yield return g;
        }
        public override string GetInspectString()
        {
            var s = base.GetInspectString();
            var extra = new List<string>();
            if (Passengers.Any()) extra.Add("Inside: " + string.Join(", ", Passengers.Select(p => p.LabelShort)));
            if (helm != null) extra.Add("At the helm: " + helm.LabelShort);
            if (X.mortar) { var k = ShellsHere(); extra.Add("Shells: " + (k.Count == 0 ? "none" : string.Join(", ", k.Select(kv => kv.Key.label + " x" + kv.Value)))); }
            if (X.seats > 0) extra.Add("Seats free: " + SeatsFree);
            return string.Join("\n", new[] { s }.Concat(extra).Where(z => !z.NullOrEmpty()));
        }

        // ---- right-click on the parked vehicle ----
        public override IEnumerable<FloatMenuOption> GetFloatMenuOptions(Pawn p)
        {
            foreach (var o in base.GetFloatMenuOptions(p)) yield return o;
            if (!Spawned || Afloat || p.Faction != Faction.OfPlayer) yield break;
            if (!p.CanReach(this, PathEndMode.Touch, Danger.Deadly)) { yield return new FloatMenuOption(LabelShort + ": no path", null); yield break; }
            if (StudioVehicles.Of(p) == null && !X.trailer)
                yield return new FloatMenuOption("Drive " + LabelShort, () => { var j = JobMaker.MakeJob(JobDefOf.Wear, this); p.jobs.TryTakeOrderedJob(j, JobTag.Misc); });
            var board = StudioVehicles.Job(typeof(JobDriver_StudioBoard));
            if (board != null && SeatsFree > 0)
                yield return new FloatMenuOption("Get in " + LabelShort + " (passenger)", () => p.jobs.TryTakeOrderedJob(JobMaker.MakeJob(board, this), JobTag.Misc));
            var load = StudioVehicles.Job(typeof(JobDriver_StudioLoadVehicle));
            // fuel: the game only refuels things of a faction, so vehicles carry their own fuel job
            if (Fuel != null && load != null && !Fuel.IsFull)
            {
                var fuel = StudioVehicles.FindFuel(p, this);
                yield return fuel == null ? new FloatMenuOption("Refuel " + LabelShort + ": no " + StudioFuel.Describe(def), null)
                    : new FloatMenuOption("Refuel " + LabelShort + " with " + fuel.def.label, () => p.jobs.TryTakeOrderedJob(StudioVehicles.FuelJob(this, fuel), JobTag.Misc));
            }
            if (X.mortar && load != null)
            {
                var shell = GenClosest.ClosestThingReachable(p.Position, p.Map, ThingRequest.ForGroup(ThingRequestGroup.HaulableEver), PathEndMode.Touch, TraverseParms.For(p), 999f, t => StudioVehicles.IsShell(t.def) && !t.IsForbidden(p) && p.CanReserve(t));
                if (shell != null) yield return new FloatMenuOption("Load " + shell.def.label + " into " + LabelShort, () => { var j = JobMaker.MakeJob(load, shell, this); j.count = Mathf.Min(shell.stackCount, 10); p.jobs.TryTakeOrderedJob(j, JobTag.Misc); });
            }
        }

        public override void Destroy(DestroyMode mode = DestroyMode.Vanish)
        {
            var map = MapHeld; var at = PositionHeld;
            if (map != null) foreach (var t in cargo.ToList()) cargo.TryDrop(t, at, map, ThingPlaceMode.Near, out _);
            StudioVehicles.live.Remove(this);
            base.Destroy(mode);
        }
    }

    /// <summary>MoveSpeed: a driver goes at the vehicle's speed (added to the stat at start-up).</summary>
    public class StatPart_StudioVehicle : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (req.Thing is Pawn p && StudioVehicles.Of(p) is Apparel_StudioVehicle v) val = v.Speed(p, val);
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (req.Thing is Pawn p && StudioVehicles.Of(p) is Apparel_StudioVehicle v) return "driving " + v.LabelShort;
            return null;
        }
    }

    /// <summary>Mass: a vehicle being driven rolls on its own (0 kg) and its trunk makes room (negative mass = carry capacity).</summary>
    public class StatPart_StudioVehicleMass : StatPart
    {
        public override void TransformValue(StatRequest req, ref float val)
        {
            if (req.Thing is Apparel_StudioVehicle v && v.Wearer != null) val = 0f;   // the game's mass can't go below 0: trunk room is added to the driver's carrying room by the Harmony part
        }
        public override string ExplanationPart(StatRequest req)
        {
            if (req.Thing is Apparel_StudioVehicle v && v.Wearer != null) return "driven: it carries itself" + (v.TrunkRoom > 0f ? (StudioVehicles.harmonyTrunks ? " and " + v.TrunkRoom.ToString("F0") + " kg more" : " (its trunk needs the mod's Harmony part)") : "");
            return null;
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioVehiclesStartup
    {
        static StudioVehiclesStartup()
        {
            if (!DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioVehicle>())) return;
            var stat = StatDefOf.MoveSpeed;
            if (stat.parts == null) stat.parts = new List<StatPart>();
            if (!stat.parts.Any(q => q.GetType().Name == "StatPart_StudioVehicle")) stat.parts.Add(new StatPart_StudioVehicle { parentStat = stat });
            // S3: a driven vehicle weighs nothing (and carries its trunk) - else one driver's caravan is overloaded
            var ms = StatDefOf.Mass;
            if (ms.parts == null) ms.parts = new List<StatPart>();
            if (!ms.parts.Any(q => q.GetType().Name == "StatPart_StudioVehicleMass")) ms.parts.Add(new StatPart_StudioVehicleMass { parentStat = ms });
            // S3: drivers give their caravan the game's speed bonus
            var cs = StatDefOf.CaravanBonusSpeedFactor;
            if (cs.parts == null) cs.parts = new List<StatPart>();
            if (!cs.parts.Any(q => q.GetType().Name == "StatPart_StudioVehicleCaravan")) cs.parts.Add(new StatPart_StudioVehicleCaravan { parentStat = cs });
        }
    }

    // ---- right-click on someone driving: ride with them; boats: sail somewhere ----
    public class FloatMenuOptionProvider_StudioVehicle : FloatMenuOptionProvider
    {
        protected override bool Drafted => true;
        protected override bool Undrafted => true;
        protected override bool Multiselect => false;
        public override IEnumerable<FloatMenuOption> GetOptionsFor(Pawn clickedPawn, FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            var v = StudioVehicles.Of(clickedPawn);
            if (me == null || v == null || clickedPawn == me || v.SeatsFree <= 0 || me.Faction != Faction.OfPlayer || clickedPawn.Faction != Faction.OfPlayer) yield break;
            var board = StudioVehicles.Job(typeof(JobDriver_StudioBoard));
            if (board == null || StudioVehicles.Of(me) != null) yield break;
            yield return new FloatMenuOption("Ride with " + clickedPawn.LabelShort + " (" + v.LabelShort + ")", () => me.jobs.TryTakeOrderedJob(JobMaker.MakeJob(board, clickedPawn), JobTag.Misc));
        }
        public override IEnumerable<FloatMenuOption> GetOptions(FloatMenuContext context)
        {
            var me = context.FirstSelectedPawn;
            var v = StudioVehicles.Of(me);
            if (v == null || !v.CanSail || !me.Spawned) yield break;
            var c = context.ClickedCell;
            if (!StudioVehicles.Watery(c, context.map) && !c.GetTerrain(context.map).IsWater) yield break;
            yield return new FloatMenuOption("Sail here (" + v.LabelShort + ")", () => v.StartSailing(c)) { autoTakeable = true, autoTakeablePriority = 20f };   // a plain right-click on water sails (no menu)
        }
    }

    // ---- jobs ----
    /// <summary>Get in a vehicle as a passenger: A = the parked vehicle or its driver.</summary>
    public class JobDriver_StudioBoard : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => true;
        Apparel_StudioVehicle V => TargetA.Thing is Pawn d ? StudioVehicles.Of(d) : TargetA.Thing as Apparel_StudioVehicle;
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOn(() => V == null || V.SeatsFree <= 0);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.Touch);
            var inside = ToilMaker.MakeToil("Board");
            inside.initAction = () =>
            {
                var v = V; if (v == null || v.SeatsFree <= 0) return;
                var me = pawn;
                bool sel = Find.Selector.IsSelected(me);
                if (me.Spawned) me.DeSpawnOrDeselect();
                v.cargo.TryAdd(me);
                if (sel && v.Driver != null && v.Driver.Spawned) Find.Selector.Select(v.Driver, false);
            };
            inside.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return inside;
        }
    }

    /// <summary>Carry shells into a parked vehicle: A = the shells, B = the vehicle (job.count = how many).</summary>
    public class JobDriver_StudioLoadVehicle : JobDriver
    {
        public override bool TryMakePreToilReservations(bool errorOnFailed) => pawn.Reserve(TargetA, job, 1, job.count, null, errorOnFailed);
        protected override IEnumerable<Toil> MakeNewToils()
        {
            this.FailOnDestroyedOrNull(TargetIndex.B);
            yield return Toils_Goto.GotoThing(TargetIndex.A, PathEndMode.ClosestTouch).FailOnSomeonePhysicallyInteracting(TargetIndex.A);
            yield return Toils_Haul.StartCarryThing(TargetIndex.A);
            yield return Toils_Goto.GotoThing(TargetIndex.B, PathEndMode.Touch);
            var put = ToilMaker.MakeToil("Load");
            put.initAction = () =>
            {
                var host = TargetB.Thing;
                var v = host as Apparel_StudioVehicle;
                var t = pawn.carryTracker.CarriedThing;
                if (host == null || t == null) return;
                // fuel goes in the tank (each item gives its own amount), anything else into a vehicle's cargo
                if (host.TryGetComp<CompRefuelable>() != null && StudioFuel.Allows(host, t)) { StudioFuel.Refuel(host, t); return; }
                if (v != null) pawn.carryTracker.innerContainer.TryTransferToContainer(t, v.cargo, t.stackCount);
            };
            put.defaultCompleteMode = ToilCompleteMode.Instant;
            yield return put;
        }
    }

    /// <summary>Haulers refuel parked vehicles - and buildings with a Studio fuel list - by themselves (below their auto-refuel level).</summary>
    public class WorkGiver_StudioRefuelVehicle : WorkGiver_Scanner
    {
        public override ThingRequest PotentialWorkThingRequest => ThingRequest.ForGroup(ThingRequestGroup.Refuelable);
        public override PathEndMode PathEndMode => PathEndMode.Touch;
        public override bool HasJobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            var c = t.TryGetComp<CompRefuelable>();
            if (c == null || !t.Spawned || t.IsForbidden(pawn)) return false;
            if (t is Apparel_StudioVehicle v) { if (v.Afloat) return false; }
            else if (t is Pawn mp) { if (mp.Faction != pawn.Faction || mp == pawn || StudioFuel.Of(t.def) == null || mp.IsBurning() || StudioMounts.RiderOf(mp) != null) return false; }   // a vehicle-creature
            else if (!(t is Building) || t.Faction != pawn.Faction || StudioFuel.Of(t.def) == null || t.IsBurning()) return false;
            if (!forced && (!c.allowAutoRefuel || !c.ShouldAutoRefuelNow || StudioFuel.Of(t.def)?.autoRefuel == false)) return false;
            if (c.IsFull || !pawn.CanReserve(t, 1, -1, null, forced)) return false;
            return StudioFuel.FindFuel(pawn, t) != null;
        }
        public override Job JobOnThing(Pawn pawn, Thing t, bool forced = false)
        {
            var f = StudioFuel.FindFuel(pawn, t);
            return f == null ? null : StudioFuel.FuelJob(t, f);
        }
    }

    // ---- self test (StudioSelfTest.txt): each vehicle is driven, shoots, a boat sails ----
    public class StudioVehicleTest : GameComponent
    {
        public static int shots;
        public static Dictionary<string, int> by = new Dictionary<string, int>();
        public StudioVehicleTest(Game game) { }
        int at = -1, step;
        List<Pawn> drivers = new List<Pawn>();
        List<Apparel_StudioVehicle> made = new List<Apparel_StudioVehicle>();
        Dictionary<Pawn, IntVec3> startPos = new Dictionary<Pawn, IntVec3>();
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            at = SelfTest.On && DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioVehicle>()) ? Find.TickManager.TicksGame + 500 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: vehicles failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            var defs = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.HasModExtension<ModExtension_StudioVehicle>()).ToList();
            if (step == 0)
            {
                var colonists = map.mapPawns.FreeColonistsSpawned.Where(p => !p.Downed).ToList();
                int i = 0;
                foreach (var d in defs)
                {
                    var p = i < colonists.Count ? colonists[i] : PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer);
                    if (!p.Spawned) GenSpawn.Spawn(p, CellFinder.RandomClosewalkCellNear(map.Center, map, 12), map);
                    i++;
                    var v = (Apparel_StudioVehicle)ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d));
                    var f = v.Fuel; if (f != null) f.Refuel(f.Props.fuelCapacity);
                    GenSpawn.Spawn(v, p.Position, map);
                    p.apparel.Wear(v, false);
                    drivers.Add(p); made.Add(v);
                    float own = p.GetStatValue(StatDefOf.MoveSpeed, true, 0);
                    Log.Message("[Studio Events] self test: vehicle " + d.defName + " worn by " + p.LabelShort + ": speed " + own.ToString("F1") + " cells/s, fuel " + (f == null ? "none" : f.Fuel.ToString("F0")) + ", seats " + v.X.seats + (v.X.gun != null ? ", gun " + v.X.gun.defName : "") + (v.X.mortar ? ", mortar" : ""));
                    // a passenger when it has seats, shells for a mortar, autofire on
                    if (v.X.seats > 0)
                    {
                        var q = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Faction.OfPlayer);
                        v.cargo.TryAdd(q);
                    }
                    if (v.X.mortar)
                    {
                        foreach (var sd in DefDatabase<ThingDef>.AllDefsListForReading.Where(StudioVehicles.IsShell).Take(2)) { var s = ThingMaker.MakeThing(sd); s.stackCount = 5; v.cargo.TryAdd(s); }
                    }
                    if (v.X.gun != null || v.X.mortar) v.autoFire = true;
                    // drive somewhere
                    var dest = CellFinder.RandomClosewalkCellNear(p.Position, map, 25);
                    startPos[p] = p.Position;
                    p.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.Goto, dest), JobTag.Misc);
                }
                // an enemy to shoot at, if a vehicle fires
                if (made.Any(v => v.X.gun != null || v.X.mortar))
                {
                    var foe = PawnGenerator.GeneratePawn(PawnKindDefOf.Colonist, Find.FactionManager.RandomEnemyFaction(false, false, false));
                    var c = CellFinder.RandomClosewalkCellNear(map.Center, map, 20);
                    GenSpawn.Spawn(foe, c, map);
                    Log.Message("[Studio Events] self test: vehicles: an enemy appears at " + c);
                }
                step = 1; at = now + 1200;
                return;
            }
            if (step == 1)
            {
                for (int k = 0; k < made.Count; k++)
                {
                    var v = made[k]; var p = drivers[k];
                    float moved = startPos.TryGetValue(p, out var s) ? s.DistanceTo(p.PositionHeld) : 0;
                    Log.Message("[Studio Events] self test: vehicle " + v.def.defName + " after 20 s: moved " + moved.ToString("F0") + " cells, still worn " + (StudioVehicles.Of(p) == v) + ", fuel " + (v.Fuel == null ? "none" : v.Fuel.Fuel.ToString("F1")) + ", hp " + v.HitPoints + "/" + v.MaxHitPoints + ", passengers " + v.Passengers.Count());
                }
                Log.Message("[Studio Events] self test: vehicles fired " + shots + " shot(s): " + string.Join(", ", by.Select(kv => kv.Key + " x" + kv.Value)));
                // a boat: into the water and out again (a small lake of deep water is dug when the map has none)
                var bi = made.FindIndex(v => v.X.boat);
                if (bi >= 0)
                {
                    var v = made[bi]; var p = drivers[bi];
                    // a lake: deep water in the middle, shallow at its edges, east of the boat; the boat sails across to land
                    var at = p.Position;
                    var lake = CellRect.CenteredOn(at + new IntVec3(9, 0, 0), 6, 4).ClipInsideMap(map);
                    foreach (var c in lake.ExpandedBy(1).ClipInsideMap(map).Cells)
                    {
                        foreach (var t in c.GetThingList(map).ToList()) if (!(t is Pawn) && !(t is Mote) && !t.Destroyed && t.def.destroyable && t != v) t.Destroy();
                        map.terrainGrid.SetTerrain(c, lake.Contains(c) ? TerrainDefOf.WaterDeep : TerrainDefOf.WaterShallow);
                    }
                    var far = new IntVec3(lake.maxX + 3, 0, lake.CenterCell.z);
                    if (!far.InBounds(map) || !far.Standable(map)) far = CellFinder.RandomClosewalkCellNear(new IntVec3(lake.maxX + 4, 0, lake.CenterCell.z), map, 3);
                    bool ok = v.StartSailing(far);
                    Log.Message("[Studio Events] self test: boat " + v.def.defName + " sails across a lake of deep water to " + far + ": " + (ok ? "afloat" : "can't get there") + ", route " + v.RouteLength + " cells, " + v.WaterCellsOnRoute + " of them water");
                }
                // getting out parks it, with the passengers out
                var ci = made.FindIndex(v => v.X.seats > 0 && !v.X.boat);
                if (ci >= 0) { made[ci].Exit(drivers[ci]); Log.Message("[Studio Events] self test: " + made[ci].def.defName + " parked: spawned " + made[ci].Spawned + ", passengers inside " + made[ci].Passengers.Count()); }
                step = 2; at = now + 1500;
                return;
            }
            var b = made.FirstOrDefault(v => v.X.boat);
            if (b != null && b.Afloat) Log.Message("[Studio Events] self test: boat still afloat at " + b.Position + " (" + b.Position.GetTerrain(b.Map).defName + ")");
            if (b != null) Log.Message("[Studio Events] self test: boat after 25 s: afloat " + b.Afloat + ", at " + b.PositionHeld + " (" + (b.MapHeld != null ? b.PositionHeld.GetTerrain(b.MapHeld).defName : "-") + "), worn again " + (b.Wearer != null));
            Log.Message("[Studio Events] self test: vehicles fired " + shots + " shot(s) in all: " + string.Join(", ", by.Select(kv => kv.Key + " x" + kv.Value)));
            at = -1;
        }
    }
}
