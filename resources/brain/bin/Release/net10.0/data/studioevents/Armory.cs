// Studio Events, part 22: PROJECTILES THAT DO ANYTHING - "what does the projectile do" + "how does it fly".
// thingClass Projectile_Studio (a bullet of the game: its own damage, extra damages and the battle log stay) and
// ModExtension_StudioProjectile on the projectile's def:
//   - effects: a list of what happens to what it hits, each with its chance and who it touches: damage of any kind
//     (sharp, blunt, burn, frost, EMP...), a hediff (a disease, sleep...), a mood memory, a gene, fire, an explosion,
//     something appears (an item, a creature), gas, filth, stun, push back, pull in, teleport, a mental state, heal,
//     a need up or down, a hediff taken away, a skill learned or forgotten, a trait, years older or younger, joining
//     the shooter's side, a kill chance, heat or cold, a flash;
//   - flight: instant (it hits the moment it is fired), passes through (hits everything in its path - a laser beam),
//     how many it can pass through, through walls or not, to the weapon's full range, a trail behind it (smoke, fire,
//     sparks, glow, filth, gas) and a beam line drawn from the shooter (a laser's look).
// The projectile's own explosion (explosionRadius) still works with this class.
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
    public enum HitKind
    {
        Damage, Hediff, Mood, Gene, Fire, Explosion, Spawn, SpawnCreature, Gas, Filth, Stun, Push, Pull, Teleport,
        MentalState, Heal, Need, RemoveHediff, Skill, Trait, Age, JoinShooter, Kill, Heat, Flash,
        // round V (stand helpers and more): turn into a thing (gold, a statue - no corpse), repair things (and heal people),
        // a mark that bursts later (the "then" list, after `amount` seconds), a field left on the ground for a while
        // (area denial: the "then" list every second on who stands in it), chain lightning (jumps to `count` more nearby,
        // `radius` cells), split into `count` projectiles (`thing`) on impact, roll a pool (`pool`) and do the pick
        TurnInto, Repair, Delayed, Field, Chain, Split, Pool
    }
    public enum HitWho { Anyone, People, Animals, Mechs, Enemies, Friends, Things }
    public enum TrailKind { None, Smoke, Fire, Sparks, Glow, Filth, Gas }

    public class StudioHitEffect : IExposable
    {
        public HitKind kind = HitKind.Damage;
        public float chance = 1f;
        public HitWho who = HitWho.Anyone;
        public float amount = 10f;            // damage, severity, mood power, cells, ticks, heat, years, xp, seconds... (the kind says)
        public float armorPenetration = -1f;
        public float radius = 2.9f;
        public int count = 1;
        public DamageDef damage;
        public HediffDef hediff;
        public ThoughtDef thought;
        public GeneDef gene;
        public bool xenogene = true;
        public ThingDef thing;
        public ThingDef stuff;                // TurnInto: the material (a gold statue)
        public PawnKindDef pawnKind;
        public bool hostileCreature = false;  // a creature that appears: on the shooter's side (false) or wild and angry (true)
        public MentalStateDef mentalState;
        public NeedDef need;
        public SkillDef skill;
        public TraitDef trait;
        public string gas = "BlindSmoke";      // BlindSmoke, ToxGas, RotStink, DeadlifeDust; Field: its look (Fire, Smoke, Sparks, Glow, Ice, Gas)
        public BodyPartDef part;              // a hediff on this part (empty: where it hit or the whole body)
        public List<StudioHitEffect> then;    // Delayed / Field / Chain: what happens then
        public StudioPoolDef pool;            // Pool: the pool rolled
        public FleckDef fleck;                // Chain: the line drawn between jumps (empty: sparks)

        public void ExposeData()
        {
            Scribe_Values.Look(ref kind, "kind"); Scribe_Values.Look(ref chance, "chance", 1f); Scribe_Values.Look(ref who, "who");
            Scribe_Values.Look(ref amount, "amount", 10f); Scribe_Values.Look(ref armorPenetration, "ap", -1f); Scribe_Values.Look(ref radius, "radius", 2.9f);
            Scribe_Values.Look(ref count, "count", 1); Scribe_Values.Look(ref xenogene, "xenogene", true); Scribe_Values.Look(ref hostileCreature, "hostile");
            Scribe_Values.Look(ref gas, "gas", "BlindSmoke");
            Scribe_Defs.Look(ref damage, "damage"); Scribe_Defs.Look(ref hediff, "hediff"); Scribe_Defs.Look(ref thought, "thought"); Scribe_Defs.Look(ref gene, "gene");
            Scribe_Defs.Look(ref thing, "thing"); Scribe_Defs.Look(ref stuff, "stuff"); Scribe_Defs.Look(ref pawnKind, "pawnKind"); Scribe_Defs.Look(ref mentalState, "mentalState");
            Scribe_Defs.Look(ref need, "need"); Scribe_Defs.Look(ref skill, "skill"); Scribe_Defs.Look(ref trait, "trait"); Scribe_Defs.Look(ref part, "part");
            Scribe_Defs.Look(ref pool, "pool"); Scribe_Defs.Look(ref fleck, "fleck");
            Scribe_Collections.Look(ref then, "then", LookMode.Deep);
        }
    }

    public class ModExtension_StudioProjectile : DefModExtension
    {
        public List<StudioHitEffect> effects = new List<StudioHitEffect>();
        // how it flies
        public bool instant = false;          // hits at once (a laser, a lightning bolt)
        public bool pierce = false;           // goes on through everything in its path, hitting each
        public int maxHits = 0;               // 0 = no limit
        public bool throughWalls = false;     // a wall stops it (false) or it burns through (true)
        public bool fullRange = false;        // flies on to the weapon's full range instead of stopping at the target
        public float length = 0f;             // that range (0 = the weapon's)
        public bool hitFriends = false;       // passing through: friends are hit too
        public TrailKind trail = TrailKind.None;
        public float trailEvery = 1f;         // cells between trail puffs
        public ThingDef trailFilth;
        public string trailGas = "BlindSmoke";
        public FleckDef beam;                 // a line from the shooter to where it stopped (a laser's look)
        public float beamWidth = 1f;
        public float beamPiece = 0f;          // cells one drawing of the line covers, repeated along it (0 = one drawing, stretched)
        // round V
        public bool homing = false;           // follows its target (it always aims at the one it was fired at)
        public int splitCount = 0;            // splits in the air into this many (0 = never)
        public float splitAt = 0.5f;          // when: this part of the way (0.5 = half way)
        public ThingDef splitInto;            // into these projectiles (empty: copies of itself that don't split again)
        public float splitSpread = 30f;       // the angle the pieces spread over (degrees)
        public float speedFactor = 1f;        // its speed x this (rolled guns change it per gun)
        public ModExtension_StudioProjectile Copy() { var c = (ModExtension_StudioProjectile)MemberwiseClone(); c.effects = new List<StudioHitEffect>(effects); return c; }
    }

    public class Projectile_Studio : Bullet
    {
        ModExtension_StudioProjectile x;
        public ModExtension_StudioProjectile X => x ??= def.GetModExtension<ModExtension_StudioProjectile>() ?? new ModExtension_StudioProjectile();
        HashSet<Thing> hit = new HashSet<Thing>();
        float trailLeft;
        Vector3 startPos;
        public int generation;                // pieces of a split (they don't split again)
        float total = -1f;                    // ticks for the whole way when its speed differs from the def's
        bool splitDone; int flown; float firstTotal = -1f;
        Color? tint;
        public Thing Equipment => equipment;
        float Total => total > 0f ? total : StartingTicksToImpact;

        public override void Launch(Thing launcher, Vector3 origin, LocalTargetInfo usedTarget, LocalTargetInfo intendedTarget, ProjectileHitFlags hitFlags, bool preventFriendlyFire = false, Thing equipment = null, ThingDef targetCoverDef = null)
        {
            // a rolled gun (the magic random gun) adds its own bullet effects, speed and colour to this shot
            var roll = equipment?.TryGetComp<CompStudioRoll>();
            if (roll != null) { x = roll.BulletFor(X); if (roll.TintBullet) tint = roll.Color; }
            if (X.homing && intendedTarget.HasThing) usedTarget = intendedTarget;
            base.Launch(launcher, origin, usedTarget, intendedTarget, hitFlags, preventFriendlyFire, equipment, targetCoverDef);
            startPos = origin;
            if (X.fullRange)
            {
                float range = X.length > 0f ? X.length : (equipmentDef?.Verbs?.FirstOrDefault()?.range ?? 0f);
                var dir = (destination - this.origin).Yto0();
                if (range > 0f && dir.sqrMagnitude > 0.01f)
                {
                    var end = this.origin + dir.normalized * range;
                    end.x = Mathf.Clamp(end.x, 0.5f, Map.Size.x - 0.5f); end.z = Mathf.Clamp(end.z, 0.5f, Map.Size.z - 0.5f);
                    destination = end;
                    ticksToImpact = Mathf.CeilToInt(StartingTicksToImpact);
                }
            }
            Speed();
            firstTotal = Total;
            if (X.instant) ticksToImpact = 1;
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.fired++;
        }
        void Speed()
        {
            float f = Mathf.Max(0.05f, X.speedFactor);
            if (Mathf.Approximately(f, 1f)) { total = -1f; return; }
            total = StartingTicksToImpact / f;
            ticksToImpact = Mathf.Max(1, Mathf.CeilToInt(total));
        }
        public override Vector3 ExactPosition => total > 0f ? origin.Yto0() + (destination - origin).Yto0() * Mathf.Clamp01(1f - ticksToImpact / total) + Vector3.up * def.Altitude : base.ExactPosition;

        static readonly Dictionary<(ThingDef, Color), Material> tinted = new Dictionary<(ThingDef, Color), Material>();
        public override Material DrawMat
        {
            get
            {
                if (!tint.HasValue || def.graphic == null) return base.DrawMat;
                var k = (def, tint.Value);
                if (!tinted.TryGetValue(k, out var m)) tinted[k] = m = def.graphic.GetColoredVersion(def.graphic.Shader, tint.Value, tint.Value).MatSingle;
                return m;
            }
        }

        Vector3 PosAt(int ticksLeft) => origin.Yto0() + (destination - origin).Yto0() * Mathf.Clamp01(1f - ticksLeft / Mathf.Max(0.001f, Total));

        protected override void TickInterval(int delta)
        {
            if (!landed && Spawned)
            {
                // homing: aims again at where its target is now
                if (X.homing && !X.instant && intendedTarget.Thing is Thing tg && tg.Spawned && tg.Map == Map && !(tg is Pawn tp && tp.Dead) && this.IsHashIntervalTick(3, delta) && ticksToImpact > 2)
                {
                    var here = ExactPosition;
                    // (both on the ground: with their heights left in, the way never gets shorter than the height between them and the bullet never arrives)
                    origin = here.Yto0(); destination = tg.DrawPos.Yto0();
                    total = -1f; ticksToImpact = Mathf.Max(1, Mathf.CeilToInt(StartingTicksToImpact)); Speed();
                    if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.homed++;
                }
                // splitting in the air
                // (counted in ticks flown since it was fired, so a homing bullet that keeps aiming again splits too)
                flown += delta;
                if (X.splitCount > 0 && generation == 0 && !splitDone && flown >= Mathf.Max(1f, firstTotal) * X.splitAt) { SplitNow(); return; }
                var from = ExactPosition; var to = PosAt(ticksToImpact - delta);
                if (X.pierce && !PassThrough(from, to)) return;
                if (X.trail != TrailKind.None) Trail(from, to);
            }
            if (!Destroyed) base.TickInterval(delta);
        }
        void SplitNow()
        {
            splitDone = true;
            var map = Map; var here = ExactPosition;
            var into = X.splitInto ?? def;
            var dir = (destination - here).Yto0(); float dist = dir.magnitude;
            if (dist < 1f) dist = 1f;
            for (int i = 0; i < X.splitCount; i++)
            {
                float a = X.splitCount == 1 ? 0f : -X.splitSpread / 2f + X.splitSpread * i / (X.splitCount - 1);
                var d = Quaternion.AngleAxis(a, Vector3.up) * dir.normalized * dist;
                var cell = (here + d).ToIntVec3().ClampInsideMap(map);
                StudioHits.Launch(into, here, cell, map, launcher, equipment, generation + 1, intendedTarget);
            }
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.splits++;
            Destroy();
        }

        // ---- through everything in its path ----
        bool Allowed(Thing t)
        {
            if (t == launcher || hit.Contains(t) || t == this) return false;
            if (t is Pawn p) return !p.Dead && (X.hitFriends || launcher == null || launcher.Faction == null || p.Faction != launcher.Faction || p.HostileTo(launcher));
            return t.def.useHitPoints && (t.def.category == ThingCategory.Building || t.def.category == ThingCategory.Plant);
        }
        /// <summary>false = it was stopped (by a wall, or it hit as many as it can).</summary>
        bool PassThrough(Vector3 a, Vector3 b)
        {
            var map = Map;
            foreach (var c in GenSight.PointsOnLineOfSight(a.ToIntVec3(), b.ToIntVec3()).Concat(new[] { b.ToIntVec3() }))
            {
                if (!c.InBounds(map)) continue;
                foreach (var t in c.GetThingList(map).ToList())
                {
                    if (!Allowed(t)) continue;
                    bool wall = t.def.category == ThingCategory.Building && t.def.passability == Traversability.Impassable;
                    if (wall && !X.throughWalls) { Position = c; Stop(t); return false; }
                    if (t.Destroyed) continue;
                    hit.Add(t);
                    HitOne(t);
                    if (X.maxHits > 0 && hit.Count >= X.maxHits) { Position = c; Stop(null); return false; }
                }
            }
            return true;
        }
        void Stop(Thing last)
        {
            if (last != null) { hit.Add(last); HitOne(last); }
            Finish(Position);
            if (!Destroyed) Destroy();
        }
        /// <summary>One thing in the path: the bullet's own damage + the effects.</summary>
        void HitOne(Thing t)
        {
            bool guilty = !(launcher is Pawn pp) || !pp.Drafted;
            var d = new DamageInfo(DamageDef, DamageAmount, ArmorPenetration, ExactRotation.eulerAngles.y, launcher, null, equipmentDef, DamageInfo.SourceCategory.ThingOrUnknown, intendedTarget.Thing, guilty);
            if (DamageAmount > 0) t.TakeDamage(d);
            Effects(t, t.PositionHeld, t.MapHeld ?? Map);
        }

        // ---- trail ----
        void Trail(Vector3 a, Vector3 b)
        {
            trailLeft -= (b - a).MagnitudeHorizontal();
            if (trailLeft > 0f) return;
            trailLeft = Mathf.Max(0.2f, X.trailEvery);
            var map = Map; var c = b.ToIntVec3();
            if (!c.InBounds(map)) return;
            switch (X.trail)
            {
                case TrailKind.Smoke: FleckMaker.ThrowSmoke(b, map, 0.7f); break;
                case TrailKind.Fire: if (Rand.Chance(0.3f)) FireUtility.TryStartFireIn(c, map, 0.3f, launcher); FleckMaker.ThrowFireGlow(b, map, 0.8f); break;
                case TrailKind.Sparks: FleckMaker.ThrowMicroSparks(b, map); break;
                case TrailKind.Glow: FleckMaker.ThrowFireGlow(b, map, 0.5f); break;
                case TrailKind.Filth: FilthMaker.TryMakeFilth(c, map, X.trailFilth ?? ThingDefOf.Filth_Ash); break;
                case TrailKind.Gas: if (Enum.TryParse(X.trailGas, out GasType g)) GasUtility.AddGas(c, map, g, 20); break;
            }
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.trail++;
        }

        // ---- the end ----
        protected override void Impact(Thing hitThing, bool blockedByShield = false)
        {
            var map = Map; var at = Position;
            if (X.pierce && hitThing != null && hit.Contains(hitThing)) hitThing = null;   // already hit on the way
            if (X.pierce && map != null)
            {
                // an instant beam covers its whole line in its one tick
                PassThroughAll(map);
            }
            base.Impact(hitThing, blockedByShield);
            if (map == null || blockedByShield) return;
            if (hitThing != null) Effects(hitThing, at, map);
            else Effects(null, at, map);
            if (def.projectile.explosionRadius > 0f)
                GenExplosion.DoExplosion(at, map, def.projectile.explosionRadius, DamageDef, launcher, DamageAmount, ArmorPenetration, def.projectile.soundExplode, equipmentDef, def, intendedTarget.Thing,
                    def.projectile.postExplosionSpawnThingDef, def.projectile.postExplosionSpawnChance, def.projectile.postExplosionSpawnThingCount, def.projectile.postExplosionGasType,
                    applyDamageToExplosionCellsNeighbors: def.projectile.applyDamageToExplosionCellsNeighbors, chanceToStartFire: def.projectile.explosionChanceToStartFire, damageFalloff: def.projectile.explosionDamageFalloff);
            Finish(at, map);
        }
        void PassThroughAll(Map map)
        {
            foreach (var c in GenSight.PointsOnLineOfSight(origin.ToIntVec3(), destination.ToIntVec3()))
            {
                if (!c.InBounds(map)) continue;
                foreach (var t in c.GetThingList(map).ToList())
                {
                    if (!Allowed(t) || t.Destroyed) continue;
                    if (t.def.category == ThingCategory.Building && t.def.passability == Traversability.Impassable && !X.throughWalls) { hit.Add(t); HitOne(t); return; }
                    hit.Add(t); HitOne(t);
                    if (X.maxHits > 0 && hit.Count >= X.maxHits) return;
                }
            }
        }
        bool finished;
        void Finish(IntVec3 at, Map map = null)
        {
            if (finished) return;
            finished = true;
            map = map ?? Map;
            if (map != null && X.beam != null)
            {
                Vector3 up = Vector3.up * AltitudeLayer.MoteOverhead.AltitudeFor(), a = startPos.Yto0() + up, b = at.ToVector3Shifted().Yto0() + up;
                int n = X.beamPiece > 0.05f ? Mathf.Clamp(Mathf.RoundToInt((b - a).MagnitudeHorizontal() / X.beamPiece), 1, 200) : 1;
                for (int i = 0; i < n; i++) FleckMaker.ConnectingLine(Vector3.Lerp(a, b, (float)i / n), Vector3.Lerp(a, b, (i + 1f) / n), X.beam, map, X.beamWidth);
            }
        }

        // ---- what it does ----
        void Effects(Thing t, IntVec3 at, Map map)
        {
            foreach (var e in X.effects)
            {
                if (e == null) continue;
                if (e.kind == HitKind.Split && generation > 0) continue;   // pieces don't split again
                StudioHits.Try(e, t, at, map, launcher, equipmentDef, ExactRotation.eulerAngles.y, startPos, this);
            }
        }
    }

    /// <summary>What a hit does - shared by projectiles, rules ("do a hit effect"), pools, delayed marks and fields.</summary>
    public static class StudioHits
    {
        public static bool OnPlace(HitKind k) => k == HitKind.Fire || k == HitKind.Explosion || k == HitKind.Spawn || k == HitKind.SpawnCreature || k == HitKind.Gas || k == HitKind.Filth || k == HitKind.Heat || k == HitKind.Flash || k == HitKind.Field || k == HitKind.Split || k == HitKind.Repair || k == HitKind.Pool;
        public static bool Touches(StudioHitEffect e, Thing t, Thing launcher)
        {
            var p = t as Pawn;
            switch (e.who)
            {
                case HitWho.People: return p != null && p.RaceProps.Humanlike;
                case HitWho.Animals: return p != null && p.RaceProps.Animal;
                case HitWho.Mechs: return p != null && p.RaceProps.IsMechanoid;
                case HitWho.Enemies: return p != null && launcher != null && p.HostileTo(launcher);
                case HitWho.Friends: return p != null && launcher != null && launcher.Faction != null && p.Faction == launcher.Faction;
                case HitWho.Things: return p == null;
                default: return true;
            }
        }
        /// <summary>The checks (who it touches, its chance), then the effect.</summary>
        public static void Try(StudioHitEffect e, Thing t, IntVec3 at, Map map, Thing launcher, ThingDef weapon, float angle, Vector3 from, Projectile_Studio proj = null)
        {
            // effects on a place (fire, gas, an explosion...) work without a target; the rest need one it touches
            bool onPlace = OnPlace(e.kind);
            if (!onPlace && (t == null || !Touches(e, t, launcher))) return;
            if (onPlace && t != null && e.who != HitWho.Anyone && !Touches(e, t, launcher)) return;
            if (!onPlace && t != null && t == Runner.Dying) return;   // it is dying right now: hurting it again breaks its death
            if (!Rand.Chance(e.chance)) return;
            try { Apply(e, t, at, map, launcher, weapon, angle, from, proj); if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.Did(e.kind); }
            catch (Exception ex) { Log.WarningOnce("[Studio Events] hit effect " + e.kind + " failed: " + ex.Message, 7700 + (int)e.kind); }
        }
        public static void Apply(StudioHitEffect e, Thing t, IntVec3 at, Map map, Thing launcher, ThingDef weapon, float angle, Vector3 from, Projectile_Studio proj = null)
        {
            var p = t as Pawn;
            if (map == null) return;
            switch (e.kind)
            {
                case HitKind.Damage:
                    t?.TakeDamage(new DamageInfo(e.damage ?? DamageDefOf.Blunt, e.amount, e.armorPenetration, angle, launcher, null, weapon, DamageInfo.SourceCategory.ThingOrUnknown, t));
                    break;
                case HitKind.Hediff:
                    if (p == null || e.hediff == null) break;
                    {
                        BodyPartRecord part = e.part != null ? p.health.hediffSet.GetNotMissingParts().FirstOrDefault(r => r.def == e.part) : null;
                        var h = p.health.hediffSet.GetFirstHediffOfDef(e.hediff);
                        if (h != null && part == null) h.Severity += e.amount;
                        else { h = HediffMaker.MakeHediff(e.hediff, p, part); h.Severity = e.amount; p.health.AddHediff(h, part); }
                    }
                    break;
                case HitKind.Mood:
                    if (p?.needs?.mood?.thoughts?.memories == null || e.thought == null) break;
                    { var m = ThoughtMaker.MakeThought(e.thought, null); if (m is Thought_Memory tm) p.needs.mood.thoughts.memories.TryGainMemory(tm, launcher as Pawn); }
                    break;
                case HitKind.Gene:
                    if (p?.genes == null || e.gene == null || p.genes.HasActiveGene(e.gene)) break;
                    p.genes.AddGene(e.gene, e.xenogene);
                    break;
                case HitKind.Fire:
                    if (p != null) p.TryAttachFire(Mathf.Clamp01(e.amount / 10f), launcher);
                    else FireUtility.TryStartFireIn(at, map, Mathf.Clamp01(e.amount / 10f), launcher);
                    break;
                case HitKind.Explosion:
                    GenExplosion.DoExplosion(at, map, e.radius, e.damage ?? DamageDefOf.Bomb, launcher, Mathf.RoundToInt(e.amount), e.armorPenetration);
                    break;
                case HitKind.Spawn:
                    if (e.thing == null) break;
                    {
                        var s = ThingMaker.MakeThing(e.thing, e.stuff ?? GenStuff.DefaultStuffFor(e.thing));
                        s.stackCount = Mathf.Clamp(e.count, 1, e.thing.stackLimit);
                        GenPlace.TryPlaceThing(s, at, map, ThingPlaceMode.Near);
                    }
                    break;
                case HitKind.SpawnCreature:
                    if (e.pawnKind == null) break;
                    for (int i = 0; i < Mathf.Max(1, e.count); i++)
                    {
                        var fac = e.hostileCreature ? null : (e.pawnKind.RaceProps.Humanlike || e.pawnKind.RaceProps.IsMechanoid ? launcher?.Faction : null);
                        var c = (Pawn)GenSpawn.Spawn(PawnGenerator.GeneratePawn(new PawnGenerationRequest(e.pawnKind, fac)), CellFinder.RandomClosewalkCellNear(at, map, 2), map);
                        if (e.hostileCreature && c.RaceProps.Animal) c.mindState.mentalStateHandler.TryStartMentalState(MentalStateDefOf.ManhunterPermanent);
                        else if (!e.hostileCreature && c.RaceProps.Animal && launcher?.Faction != null) c.SetFaction(launcher.Faction);
                    }
                    break;
                case HitKind.Gas:
                    if (Enum.TryParse(e.gas, out GasType g)) GasUtility.AddGas(at, map, g, e.radius);
                    break;
                case HitKind.Filth:
                    for (int i = 0; i < Mathf.Max(1, e.count); i++) FilthMaker.TryMakeFilth(CellFinder.RandomClosewalkCellNear(at, map, Mathf.CeilToInt(e.radius)), map, e.thing ?? ThingDefOf.Filth_Ash);
                    break;
                case HitKind.Stun:
                    if (p != null) p.stances?.stunner?.StunFor(Mathf.RoundToInt(e.amount * 60f), launcher);
                    break;
                case HitKind.Push:
                case HitKind.Pull:
                    if (p == null || !p.Spawned) break;
                    {
                        var src = launcher != null && launcher.SpawnedOrAnyParentSpawned ? launcher.PositionHeld.ToVector3Shifted() : from;
                        var dir = (p.DrawPos - src).Yto0().normalized;
                        if (e.kind == HitKind.Pull) dir = -dir;
                        var dest = p.Position;
                        for (int i = 1; i <= Mathf.RoundToInt(e.amount); i++)
                        {
                            var c = (p.Position.ToVector3Shifted() + dir * i).ToIntVec3();
                            if (!c.InBounds(map) || !c.Standable(map) || (launcher != null && c == launcher.PositionHeld)) break;
                            dest = c;
                        }
                        if (dest != p.Position) Move(p, dest);
                    }
                    break;
                case HitKind.Teleport:
                    if (p == null || !p.Spawned) break;
                    { var c = CellFinder.RandomClosewalkCellNear(p.Position, map, Mathf.Max(3, Mathf.RoundToInt(e.radius))); Move(p, c); }
                    break;
                case HitKind.MentalState:
                    if (p?.mindState?.mentalStateHandler != null && e.mentalState != null) p.mindState.mentalStateHandler.TryStartMentalState(e.mentalState, "hit", true);
                    break;
                case HitKind.Heal:
                    if (p == null) break;
                    HealBy(p, e.amount);
                    break;
                case HitKind.Need:
                    if (p?.needs == null || e.need == null) break;
                    { var n = p.needs.TryGetNeed(e.need); if (n != null) n.CurLevel = Mathf.Clamp(n.CurLevel + e.amount, 0f, n.MaxLevel); }
                    break;
                case HitKind.RemoveHediff:
                    if (p == null || e.hediff == null) break;
                    foreach (var h in p.health.hediffSet.hediffs.Where(h => h.def == e.hediff).ToList()) p.health.RemoveHediff(h);
                    break;
                case HitKind.Skill:
                    if (p?.skills == null || e.skill == null) break;
                    p.skills.Learn(e.skill, e.amount, true);
                    break;
                case HitKind.Trait:
                    if (p?.story?.traits == null || e.trait == null || p.story.traits.HasTrait(e.trait)) break;
                    p.story.traits.GainTrait(new Trait(e.trait, e.count == 1 ? 0 : e.count));
                    break;
                case HitKind.Age:
                    if (p?.ageTracker == null) break;
                    p.ageTracker.AgeBiologicalTicks = Math.Max(0L, p.ageTracker.AgeBiologicalTicks + (long)(e.amount * 3600000f));
                    break;
                case HitKind.JoinShooter:
                    if (p == null || launcher?.Faction == null || p.Faction == launcher.Faction || p.Dead) break;
                    if (p.RaceProps.Humanlike && launcher.Faction == Faction.OfPlayer) RecruitUtility.Recruit(p, Faction.OfPlayer, launcher as Pawn);
                    else p.SetFaction(launcher.Faction, launcher as Pawn);
                    break;
                case HitKind.Kill:
                    if (p != null && !p.Dead) p.Kill(new DamageInfo(e.damage ?? DamageDefOf.Bomb, 9999f, 999f, -1f, launcher));
                    else if (t != null && !t.Destroyed && t.def.useHitPoints) t.TakeDamage(new DamageInfo(DamageDefOf.Bomb, t.HitPoints + 1, 999f, -1f, launcher));
                    break;
                case HitKind.Heat:
                    GenTemperature.PushHeat(at, map, e.amount * 10f);
                    break;
                case HitKind.Flash:
                    FleckMaker.Static(at, map, FleckDefOf.ExplosionFlash, Mathf.Max(1f, e.radius * 2f));
                    break;
                case HitKind.TurnInto: TurnInto(e, t, at, map, launcher); break;
                case HitKind.Repair:
                {
                    // the one hit (a person is healed, a thing mended) and, with a radius, every damaged thing around
                    if (p != null) HealBy(p, e.amount);
                    else if (t != null) Mend(t, e.amount);
                    if (e.radius > 0f)
                        foreach (var c in GenRadial.RadialCellsAround(at, e.radius, true))
                        {
                            if (!c.InBounds(map)) continue;
                            foreach (var th in c.GetThingList(map).ToList()) if (th != t && !(th is Pawn) && th.def.useHitPoints && th.HitPoints < th.MaxHitPoints) Mend(th, e.amount);
                        }
                    FleckMaker.Static(at, map, FleckDefOf.PsycastAreaEffect, Mathf.Max(1f, e.radius));
                    break;
                }
                case HitKind.Delayed:
                    // without a "then" list: it bursts (an explosion of `radius`, `damage` - bomb, power `count` x 10)
                    GameComponent_StudioHits.AddDelayed(t, at, map, Mathf.Max(1, Mathf.RoundToInt(e.amount * 60f)), e.then != null && e.then.Count > 0 ? e.then : new List<StudioHitEffect> { new StudioHitEffect { kind = HitKind.Explosion, radius = Mathf.Max(0.9f, e.radius), damage = e.damage ?? DamageDefOf.Bomb, amount = Mathf.Max(1, e.count) * 10f } }, launcher);
                    if (t != null && t.Spawned) MoteMaker.ThrowText(t.DrawPos, map, "!", Color.yellow, 2.5f);
                    break;
                case HitKind.Field:
                    // without a "then" list: each second its `damage` (power `count`) and / or its `hediff` (+0.05) on who stands in it
                    {
                        var th = e.then;
                        if (th == null || th.Count == 0)
                        {
                            th = new List<StudioHitEffect>();
                            if (e.damage != null || e.hediff == null) th.Add(new StudioHitEffect { kind = HitKind.Damage, damage = e.damage ?? DamageDefOf.Burn, amount = Mathf.Max(1, e.count), who = e.who });
                            if (e.hediff != null) th.Add(new StudioHitEffect { kind = HitKind.Hediff, hediff = e.hediff, amount = 0.05f, who = e.who });
                        }
                        GameComponent_StudioHits.AddField(at, map, e.radius, Mathf.Max(60, Mathf.RoundToInt(e.amount * 60f)), th, launcher, e.gas);
                    }
                    break;
                case HitKind.Chain: Chain(e, t, at, map, launcher, weapon); break;
                case HitKind.Split:
                {
                    var into = e.thing ?? proj?.def;
                    if (into?.projectile == null) break;
                    for (int i = 0; i < Mathf.Max(1, e.count); i++)
                    {
                        var c = CellFinder.RandomClosewalkCellNear(at, map, Mathf.Max(1, Mathf.RoundToInt(e.radius)));
                        Launch(into, at.ToVector3Shifted(), c, map, launcher, proj?.Equipment, (proj?.generation ?? 0) + 1, LocalTargetInfo.Invalid);
                    }
                    break;
                }
                case HitKind.Pool:
                {
                    if (e.pool == null) break;
                    var ctx = new EventContext { self = launcher, holder = launcher as Pawn, other = t, map = map, cell = at };
                    foreach (var pick in e.pool.Roll()) StudioPools.Apply(pick, t ?? launcher, ctx, null);
                    break;
                }
            }
        }

        public static void HealBy(Pawn p, float amount)
        {
            float left = amount <= 0f ? 9999f : amount;
            foreach (var inj in p.health.hediffSet.hediffs.OfType<Hediff_Injury>().ToList()) { if (left <= 0f) break; float h = Mathf.Min(left, inj.Severity); inj.Heal(h); left -= h; }
        }
        public static void Mend(Thing t, float amount)
        {
            if (!t.def.useHitPoints) return;
            t.HitPoints = Mathf.Min(t.MaxHitPoints, t.HitPoints + (amount <= 0f ? t.MaxHitPoints : Mathf.RoundToInt(amount)));
            if (t.Spawned) t.Map.listerBuildingsRepairable?.Notify_BuildingRepaired(t as Building);
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.mended++;
        }
        /// <summary>Turned into a thing (gold, a statue...): no corpse, the thing appears where it stood.</summary>
        static void TurnInto(StudioHitEffect e, Thing t, IntVec3 at, Map map, Thing launcher)
        {
            if (t == null || e.thing == null || t.Destroyed) return;
            var p = t as Pawn;
            float size = p != null ? p.BodySize : 1f;
            int n = Mathf.Max(1, e.count + (e.amount > 0f && e.amount < 999f ? Mathf.RoundToInt(e.amount * size) : 0));
            var cell = t.PositionHeld;
            if (p != null)
            {
                if (!p.Dead) p.Kill(new DamageInfo(DamageDefOf.Bomb, 9999f, 999f, -1f, launcher));
                p.Corpse?.Destroy();
            }
            else t.Destroy(DestroyMode.Vanish);
            var stuff = e.thing.MadeFromStuff ? (e.stuff ?? GenStuff.DefaultStuffFor(e.thing)) : null;
            Thing made = ThingMaker.MakeThing(e.thing, stuff);
            made.TryGetComp<CompArt>()?.InitializeArt(ArtGenerationContext.Colony);
            if (made.def.Minifiable) made = MinifyUtility.MakeMinified(made);
            else made.stackCount = Mathf.Clamp(n, 1, e.thing.stackLimit);
            GenPlace.TryPlaceThing(made, cell, map, ThingPlaceMode.Near);
            FleckMaker.Static(cell, map, FleckDefOf.PsycastAreaEffect, 1.5f);
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.turned++;
        }
        /// <summary>Chain lightning: from the one hit to the next nearest, `count` times, `radius` cells each jump.</summary>
        static void Chain(StudioHitEffect e, Thing t, IntVec3 at, Map map, Thing launcher, ThingDef weapon)
        {
            var done = new HashSet<Thing>(); if (t != null) done.Add(t);
            Vector3 from = t != null && t.Spawned ? t.DrawPos : at.ToVector3Shifted();
            float dmg = e.amount;
            for (int i = 0; i < Mathf.Max(1, e.count); i++)
            {
                var near = map.mapPawns.AllPawnsSpawned.Where(q => !q.Dead && !done.Contains(q) && q != launcher && q.Position.DistanceTo(from.ToIntVec3()) <= e.radius && (launcher == null || launcher.Faction == null || q.HostileTo(launcher)))
                    .OrderBy(q => q.Position.DistanceToSquared(from.ToIntVec3())).FirstOrDefault();
                if (near == null) break;
                done.Add(near);
                var to = near.DrawPos;
                if (e.fleck != null) FleckMaker.ConnectingLine(from.Yto0() + Vector3.up * AltitudeLayer.MoteOverhead.AltitudeFor(), to.Yto0() + Vector3.up * AltitudeLayer.MoteOverhead.AltitudeFor(), e.fleck, map, 1f);
                else for (float f = 0f; f <= 1f; f += 0.2f) FleckMaker.ThrowMicroSparks(Vector3.Lerp(from, to, f), map);
                FleckMaker.ThrowLightningGlow(to, map, 1f);
                near.TakeDamage(new DamageInfo(e.damage ?? DamageDefOf.Burn, dmg, e.armorPenetration, -1f, launcher, null, weapon));
                if (e.then != null) foreach (var x in e.then) Try(x, near, near.Position, map, launcher, weapon, -1f, from);
                from = to; dmg *= 0.8f;
                if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.chained++;
            }
        }
        /// <summary>Fires a projectile from a point to a cell (split pieces).</summary>
        public static void Launch(ThingDef def, Vector3 from, IntVec3 to, Map map, Thing launcher, Thing equipment, int generation, LocalTargetInfo intended)
        {
            if (def?.projectile == null || map == null) return;
            var at = from.ToIntVec3().ClampInsideMap(map);
            var pr = (Projectile)GenSpawn.Spawn(def, at, map);
            if (pr is Projectile_Studio ps) ps.generation = generation;
            pr.Launch(launcher, from, new LocalTargetInfo(to), intended.IsValid ? intended : new LocalTargetInfo(to), ProjectileHitFlags.All, false, equipment);
        }
        public static void Move(Pawn p, IntVec3 c)
        {
            p.pather?.StopDead();
            p.Position = c;
            p.Notify_Teleported(true, false);
        }
    }

    /// <summary>Marks that burst later and fields on the ground (saved with the game).</summary>
    public class GameComponent_StudioHits : GameComponent
    {
        public class Later : IExposable
        {
            public Thing thing; public IntVec3 cell; public Map map; public int at, until, every = 60; public Thing launcher; public float radius; public string look;
            public List<StudioHitEffect> effects = new List<StudioHitEffect>();
            public bool field;
            public void ExposeData()
            {
                Scribe_References.Look(ref thing, "thing"); Scribe_Values.Look(ref cell, "cell"); Scribe_References.Look(ref map, "map");
                Scribe_Values.Look(ref at, "at"); Scribe_Values.Look(ref until, "until"); Scribe_References.Look(ref launcher, "launcher");
                Scribe_Values.Look(ref radius, "radius"); Scribe_Values.Look(ref look, "look"); Scribe_Values.Look(ref field, "field");
                Scribe_Collections.Look(ref effects, "effects", LookMode.Deep);
                if (effects == null) effects = new List<StudioHitEffect>();
            }
        }
        public List<Later> items = new List<Later>();
        public GameComponent_StudioHits(Game game) { }
        static GameComponent_StudioHits Me => Current.Game?.GetComponent<GameComponent_StudioHits>();
        public static void AddDelayed(Thing t, IntVec3 cell, Map map, int ticks, List<StudioHitEffect> then, Thing launcher)
        {
            if (then == null || then.Count == 0 || Me == null) return;
            Me.items.Add(new Later { thing = t, cell = cell, map = map, at = Find.TickManager.TicksGame + ticks, launcher = launcher, effects = then });
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.marked++;
        }
        public static void AddField(IntVec3 cell, Map map, float radius, int ticks, List<StudioHitEffect> then, Thing launcher, string look)
        {
            if (Me == null) return;
            int now = Find.TickManager.TicksGame;
            Me.items.Add(new Later { cell = cell, map = map, at = now + 60, until = now + ticks, launcher = launcher, effects = then ?? new List<StudioHitEffect>(), radius = Mathf.Max(0.9f, radius), look = look, field = true });
            if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.fields++;
        }
        public override void GameComponentTick()
        {
            if (items.Count == 0) return;
            int now = Find.TickManager.TicksGame;
            using (Perf.Measure())
                for (int i = items.Count - 1; i >= 0; i--)
                {
                    var it = items[i];
                    if (it.map == null || !Find.Maps.Contains(it.map)) { items.RemoveAt(i); continue; }
                    if (it.field)
                    {
                        if (now % 20 == 0) FieldLook(it);
                        if (now >= it.until) { items.RemoveAt(i); continue; }
                        if (now < it.at) continue;
                        it.at = now + it.every;
                        foreach (var p in it.map.mapPawns.AllPawnsSpawned.ToList())
                            if (p.Position.DistanceTo(it.cell) <= it.radius)
                                foreach (var e in it.effects) if (!StudioHits.OnPlace(e.kind)) StudioHits.Try(e, p, p.Position, it.map, it.launcher, null, -1f, it.cell.ToVector3Shifted());
                        // effects on a place: one random cell of the field each second
                        var c = it.cell + GenRadial.RadialPattern[Rand.Range(0, GenRadial.NumCellsInRadius(it.radius))];
                        if (c.InBounds(it.map)) foreach (var e in it.effects) if (StudioHits.OnPlace(e.kind) && e.kind != HitKind.Field) StudioHits.Try(e, null, c, it.map, it.launcher, null, -1f, it.cell.ToVector3Shifted());
                        if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.fieldTicks++;
                        continue;
                    }
                    if (now < it.at) continue;
                    items.RemoveAt(i);
                    // the mark bursts where its target is now (a pawn that walked away takes it along)
                    var t = it.thing; var map = it.map; var cell = it.cell;
                    if (t != null && t.SpawnedOrAnyParentSpawned && t.MapHeld != null) { map = t.MapHeld; cell = t.PositionHeld; }
                    if (t != null && (t.Destroyed || (t is Pawn dp && dp.Dead))) t = null;
                    foreach (var e in it.effects) StudioHits.Try(e, t, cell, map, it.launcher, null, -1f, cell.ToVector3Shifted());
                    if (Prefs.DevMode && SelfTest.On) StudioArmoryTest.burst++;
                }
        }
        static void FieldLook(Later it)
        {
            var c = it.cell + GenRadial.RadialPattern[Rand.Range(0, GenRadial.NumCellsInRadius(it.radius))];
            if (!c.InBounds(it.map)) return;
            var v = c.ToVector3Shifted();
            switch (it.look)
            {
                case "Fire": FleckMaker.ThrowFireGlow(v, it.map, 1f); break;
                case "Sparks": FleckMaker.ThrowMicroSparks(v, it.map); break;
                case "Glow": FleckMaker.ThrowLightningGlow(v, it.map, 0.8f); break;
                case "Ice": FleckMaker.ThrowAirPuffUp(v, it.map); break;
                case "Gas": FleckMaker.ThrowDustPuffThick(v, it.map, 1.2f, new Color(0.5f, 0.8f, 0.3f, 0.6f)); break;
                default: FleckMaker.ThrowSmoke(v, it.map, 1f); break;
            }
        }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Collections.Look(ref items, "studioHits", LookMode.Deep);
            if (items == null) items = new List<Later>();
            if (Scribe.mode == LoadSaveMode.PostLoadInit) items.RemoveAll(x => x == null || x.map == null);
        }
    }

    // ---- self test (StudioSelfTest.txt): turrets and guns with Studio projectiles fire at a target dummy row ----
    public class StudioArmoryTest : GameComponent
    {
        public static int fired, trail, homed, splits, mended, turned, chained, marked, burst, fields, fieldTicks;
        public static Dictionary<HitKind, int> did = new Dictionary<HitKind, int>();
        public static void Did(HitKind k) => did[k] = (did.TryGetValue(k, out int n) ? n : 0) + 1;
        public StudioArmoryTest(Game game) { }
        int at = -1, step;
        List<Building_TurretGun> turrets = new List<Building_TurretGun>();
        List<Pawn> targets = new List<Pawn>();
        public override void FinalizeInit()
        {
            base.FinalizeInit();
            bool any = DefDatabase<ThingDef>.AllDefsListForReading.Any(d => d.HasModExtension<ModExtension_StudioProjectile>() || (d.building?.turretGunDef != null && d.modContentPack != null && !d.modContentPack.IsOfficialMod));
            at = SelfTest.On && any ? Find.TickManager.TicksGame + 1500 : -1;
        }
        public override void GameComponentTick()
        {
            if (at < 0 || Find.TickManager.TicksGame < at) return;
            var map = Find.CurrentMap ?? Find.Maps.FirstOrDefault();
            if (map == null) { at = -1; return; }
            try { Step(map); } catch (Exception e) { Log.Error("[Studio Events] self test: armory failed: " + e); at = -1; }
        }
        void Step(Map map)
        {
            int now = Find.TickManager.TicksGame;
            if (step == 0)
            {
                // every turret of the mod in a row, enemies 15 cells in front of them
                var defs = DefDatabase<ThingDef>.AllDefsListForReading.Where(d => d.building?.turretGunDef != null && d.modContentPack != null && !d.modContentPack.IsOfficialMod && d.thingClass != null && typeof(Building_TurretGun).IsAssignableFrom(d.thingClass)).ToList();
                var enemy = Find.FactionManager.AllFactions.FirstOrDefault(f => !f.IsPlayer && f.HostileTo(Faction.OfPlayer) && f.def.humanlikeFaction && !f.temporary && !f.Hidden);
                var baseCell = CellFinder.RandomClosewalkCellNear(map.Center, map, 20, c => c.x > 25 && c.z > 25 && c.x < map.Size.x - 40 && c.z < map.Size.z - 40);
                int i = 0;
                foreach (var d in defs)
                {
                    var c = baseCell + new IntVec3(i * 4, 0, 0); i++;
                    if (!c.InBounds(map)) continue;
                    foreach (var z in GenAdj.OccupiedRect(c, Rot4.North, d.size).ExpandedBy(1)) if (z.InBounds(map)) foreach (var th in z.GetThingList(map).Where(th => th.def.destroyable && !(th is Pawn) && !(th is Mote) && !th.Destroyed).ToList()) th.Destroy();
                    var b = (Building_TurretGun)GenSpawn.Spawn(ThingMaker.MakeThing(d, GenStuff.DefaultStuffFor(d)), c, map, Rot4.North);
                    b.SetFaction(Faction.OfPlayer);
                    if (b.TryGetComp<CompPowerTrader>() is CompPowerTrader pt) pt.PowerOn = true;
                    b.TryGetComp<CompRefuelable>()?.Refuel(b.TryGetComp<CompRefuelable>().Props.fuelCapacity);
                    // a turret someone sits at: a colonist mans it
                    if (b.TryGetComp<CompMannable>() != null)
                    {
                        var gunner = map.mapPawns.FreeColonistsSpawned.FirstOrDefault(p => !p.Downed && p.GetLord() == null && !p.WorkTagIsDisabled(WorkTags.Violent) && !turrets.Any(t => t.TryGetComp<CompMannable>()?.ManningPawn == p));
                        if (gunner != null) gunner.jobs.TryTakeOrderedJob(JobMaker.MakeJob(JobDefOf.ManTurret, b), JobTag.Misc);
                    }
                    turrets.Add(b);
                    if (enemy != null)
                        for (int k = 0; k < 2; k++)
                        {
                            var tc = c + new IntVec3(k, 0, 15);
                            if (!tc.InBounds(map) || !tc.Standable(map)) tc = CellFinder.RandomClosewalkCellNear(c + new IntVec3(0, 0, 15), map, 3);
                            var t = PawnGenerator.GeneratePawn(new PawnGenerationRequest(enemy.RandomPawnKind(), enemy));
                            GenSpawn.Spawn(t, tc, map);
                            t.equipment?.DestroyAllEquipment();
                            t.stances.stunner.StunFor(2400, null, false);
                            targets.Add(t);
                        }
                }
                Log.Message("[Studio Events] self test: armory: " + turrets.Count + " turrets placed (" + string.Join(", ", turrets.Select(t => t.def.defName + (t.TryGetComp<CompMannable>() != null ? " manned" : "") + (t.TryGetComp<CompPowerTrader>() != null ? " powered" : "") + (t.TryGetComp<CompRefuelable>() != null ? " ammo" : "") + " shoots " + t.def.building.turretGunDef.Verbs.FirstOrDefault()?.defaultProjectile?.defName)) + "), " + targets.Count + " stunned enemies in front");
                // minimum range: a turret with one can't aim at what is closer (the game's own rule)
                foreach (var tu in turrets.Where(x => (x.AttackVerb?.verbProps.minRange ?? 0f) > 0f))
                {
                    var v = tu.AttackVerb; float mr = v.verbProps.minRange;
                    var near = tu.Position + new IntVec3(0, 0, Mathf.Max(1, Mathf.FloorToInt(mr) - 2));
                    var far = tu.Position + new IntVec3(0, 0, Mathf.CeilToInt(mr) + 4);
                    Log.Message("[Studio Events] self test: turret " + tu.def.defName + " minimum range " + mr + ": can aim " + near.DistanceTo(tu.Position).ToString("F0") + " cells away " + v.CanHitTarget(near) + ", " + far.DistanceTo(tu.Position).ToString("F0") + " cells away " + v.CanHitTarget(far));
                }
                step = 1; at = now + 1800; return;
            }
            Log.Message("[Studio Events] self test: armory after 30 s: Studio projectiles fired " + fired + ", trail puffs " + trail + ", effects " + string.Join(", ", did.Select(kv => kv.Key + " x" + kv.Value)) + "; enemies hurt " + targets.Count(t => t.Dead || t.health.hediffSet.hediffs.Any(h => h is Hediff_Injury)) + "/" + targets.Count + ", dead " + targets.Count(t => t.Dead));
            foreach (var t in turrets) Log.Message("[Studio Events] self test: turret " + t.def.defName + ": " + (t.TryGetComp<CompRefuelable>() is CompRefuelable r ? "ammo left " + r.Fuel.ToString("F0") + "/" + r.Props.fuelCapacity : "no ammo needed") + (t.TryGetComp<CompMannable>() is CompMannable m ? ", manned by " + (m.ManningPawn?.LabelShort ?? "nobody") : ""));
            foreach (var t in targets.Where(t => t.Spawned && !t.Dead)) t.Destroy();
            at = -1;
        }
    }
}
