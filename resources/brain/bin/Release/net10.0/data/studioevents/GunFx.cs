// WHAT ITS SHOTS LOOK LIKE (card "💥 Look of its shots", app/renderer/gunfx.js): the flash, the smoke, the casings that fall, the trail of the bullet and where it lands.
//  - CompProperties_StudioGunFx on a gun (or the gun of a turret): for every shot of that gun, whatever bullet it fires. On a projectile: for whoever fires it.
//  - Only little pictures that fly for a moment (flecks): they change nothing of the damage. The flash of the game itself is muzzleFlashScale, in the gun.
//  - Every projectile gets a small part that remembers who fired it (only when a gun of the mod asks for it): that is how turrets, animals and people all work.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using RimWorld;
using UnityEngine;
using Verse;

namespace __NS__
{
    public enum GunFxWhen { Shot, Casing, Trail, Impact }      // at the muzzle · beside the gun · behind the bullet as it flies · where it lands
    public enum GunFxWay { Forward, Back, Side, Around, Up }

    /// <summary>One kind of little picture.</summary>
    public class StudioGunPuff
    {
        public GunFxWhen when = GunFxWhen.Shot;
        public FleckDef fleck;
        public IntRange count = new IntRange(1, 1);
        public FloatRange size = new FloatRange(0.6f, 0.9f), speed = new FloatRange(0.2f, 0.6f);      // cells · cells each second
        public GunFxWay way = GunFxWay.Forward; public float spread = 20f;      // degrees to each side
        public float ahead = 0.9f;                         // how far from the middle of the shooter (cells); for a trail and an impact it does nothing
        public Color color = Color.white;
        public float chance = 1f;                          // of each time
        public int every = 2;                              // a trail: each how many ticks
        public float spin;                                 // how fast it turns (degrees a second, to either side)
        public bool along;                                 // it points where it goes (flashes, sparks)
        public ThingDef leaves; public float leavesChance = 0.2f;      // dirt that stays on the floor (casings, ash)
    }

    public class CompProperties_StudioGunFx : CompProperties
    {
        public List<StudioGunPuff> puffs = new List<StudioGunPuff>();
        public float shake;                                // the screen shakes a little (0.02 a cannon, 0.1 a lot)
        public CompProperties_StudioGunFx() { compClass = typeof(CompStudioGunFx); }
        public override IEnumerable<string> ConfigErrors(ThingDef d) { foreach (var e in base.ConfigErrors(d)) yield return e; if (puffs.Any(p => p.fleck == null)) yield return "one of the looks of its shots has no fleck"; }
    }
    public class CompStudioGunFx : ThingComp { }

    public class CompProperties_StudioGunFxShot : CompProperties { public CompProperties_StudioGunFxShot() { compClass = typeof(CompStudioGunFxShot); } }
    public class CompStudioGunFxShot : ThingComp
    {
        static readonly FieldInfo Gun = typeof(Projectile).GetField("equipmentDef", BindingFlags.Instance | BindingFlags.NonPublic), From = typeof(Projectile).GetField("origin", BindingFlags.Instance | BindingFlags.NonPublic), To = typeof(Projectile).GetField("destination", BindingFlags.Instance | BindingFlags.NonPublic);
        bool asked, shot; List<CompProperties_StudioGunFx> looks; Vector3 last;
        List<CompProperties_StudioGunFx> Looks { get { if (!asked) { asked = true; looks = new List<CompProperties_StudioGunFx>(); foreach (var d in new[] { Gun.GetValue(parent) as ThingDef, parent.def }) if (d?.GetCompProperties<CompProperties_StudioGunFx>() is CompProperties_StudioGunFx f) looks.Add(f); } return looks; } }
        float Angle { get { var v = (Vector3)To.GetValue(parent) - (Vector3)From.GetValue(parent); return v.Yto0().sqrMagnitude < 0.0001f ? 0f : v.AngleFlat(); } }

        void Shoot(Map map)
        {
            if (shot) return; shot = true; if (map == null) return; var by = (parent as Projectile)?.Launcher; var at = (Vector3)From.GetValue(parent); last = at;
            foreach (var f in Looks)
            {
                // a shotgun fires many bullets at once: one flash
                if (by != null && !StudioGunFx.First(by, f)) continue; if (f.shake > 0f && map == Find.CurrentMap) Find.CameraDriver.shaker.DoShake(f.shake);
                foreach (var p in f.puffs) if (p.when == GunFxWhen.Shot || p.when == GunFxWhen.Casing) StudioGunFx.Throw(p, at, map, Angle);
            }
        }
        public override void CompTick()
        {
            base.CompTick(); if (!parent.Spawned || From.GetValue(parent) is Vector3 o && o == Vector3.zero) return; Shoot(parent.Map); if (Looks.Count == 0) return; var at = parent.DrawPos;
            foreach (var f in Looks) foreach (var p in f.puffs) if (p.when == GunFxWhen.Trail && Find.TickManager.TicksGame % Mathf.Max(1, p.every) == 0)
            {
                // a fast bullet crosses many cells in a tick: the trail has no holes
                float far = (at - last).MagnitudeHorizontal(); int n = Mathf.Clamp(Mathf.CeilToInt(far / 0.8f), 1, 6); for (int i = 1; i <= n; i++) StudioGunFx.Throw(p, Vector3.Lerp(last, at, i / (float)n), parent.Map, Angle);
            }
            if (Find.TickManager.TicksGame % 2 == 0) last = at;
        }
        public override void PostDestroy(DestroyMode mode, Map map)
        {
            base.PostDestroy(mode, map); if (map == null) return; Shoot(map); var at = parent.DrawPos; if (!at.InBounds(map)) return; foreach (var f in Looks) foreach (var p in f.puffs) if (p.when == GunFxWhen.Impact) StudioGunFx.Throw(p, at, map, Angle);
        }
    }

    [StaticConstructorOnStartup]
    public static class StudioGunFx
    {
        static readonly Dictionary<int, int> lately = new Dictionary<int, int>(); public static int Thrown;
        static StudioGunFx()
        {
            var all = DefDatabase<ThingDef>.AllDefsListForReading; if (!all.Any(d => d.comps != null && d.comps.Any(c => c is CompProperties_StudioGunFx))) return;
            foreach (var d in all) if (d.projectile != null && typeof(ThingWithComps).IsAssignableFrom(d.thingClass)) { if (d.comps == null) d.comps = new List<CompProperties>(); d.comps.Add(new CompProperties_StudioGunFxShot()); if (d.tickerType == TickerType.Never) d.tickerType = TickerType.Normal; }
        }
        /// <summary>Only the first bullet of the same moment shows the flash.</summary>
        public static bool First(Thing by, CompProperties_StudioGunFx f)
        {
            int key = Gen.HashCombineInt(by.thingIDNumber, f.GetHashCode()), t = Find.TickManager.TicksGame; if (lately.TryGetValue(key, out int was) && was == t) return false; if (lately.Count > 400) lately.Clear(); lately[key] = t; return true;
        }
        public static void Throw(StudioGunPuff p, Vector3 at, Map map, float angle)
        {
            if (p.fleck == null || map == null || !Rand.Chance(p.chance)) return; bool gun = p.when == GunFxWhen.Shot || p.when == GunFxWhen.Casing;
            if (gun) at += Vector3Utility.HorizontalVectorFromAngle(angle) * p.ahead; if (!at.InBounds(map)) return; at.y = p.fleck.altitudeLayer.AltitudeFor();
            if (at.ShouldSpawnMotesAt(map)) for (int n = p.count.RandomInRange; n > 0; n--)
            {
                float a = p.way == GunFxWay.Around ? Rand.Range(0f, 360f) : (p.way == GunFxWay.Up ? 0f : p.way == GunFxWay.Back ? angle + 180f : p.way == GunFxWay.Side ? angle + (angle > 180f ? -90f : 90f) : angle) + Rand.Range(-p.spread, p.spread);
                var d = FleckMaker.GetDataStatic(at, map, p.fleck, p.size.RandomInRange); d.velocityAngle = a; d.velocitySpeed = p.speed.RandomInRange; d.rotation = p.along ? a : p.spin == 0f && p.when == GunFxWhen.Casing ? Rand.Range(0f, 360f) : p.spin != 0f ? Rand.Range(0f, 360f) : 0f; d.rotationRate = p.spin * Rand.Sign * Rand.Range(0.6f, 1.2f);
                if (p.color != Color.white) d.instanceColor = p.color; map.flecks.CreateFleck(d); Thrown++;
            }
            if (p.leaves != null && Rand.Chance(p.leavesChance)) { var c = (at + Vector3Utility.HorizontalVectorFromAngle(angle + 90f) * Rand.Range(-1f, 1f)).ToIntVec3(); if (c.InBounds(map) && c.Walkable(map)) FilthMaker.TryMakeFilth(c, map, p.leaves); }
        }
    }

    /// <summary>A rule or a story shows one of these looks (the flash of a gun, its smoke...) on somebody or somewhere.</summary>
    public class Action_GunFx : EventAction
    {
        public ThingDef gun;      // the thing that has the look
        public GunFxWhen moment = GunFxWhen.Impact;
        public override void Do(EventContext c, Thing t)
        {
            var map = t?.MapHeld; var f = gun?.GetCompProperties<CompProperties_StudioGunFx>(); if (map == null || f == null) return; float a = t is Pawn p ? p.Rotation.AsAngle : 0f; foreach (var q in f.puffs) if (q.when == moment) StudioGunFx.Throw(q, t.PositionHeld.ToVector3Shifted(), map, a);
        }
    }
}
