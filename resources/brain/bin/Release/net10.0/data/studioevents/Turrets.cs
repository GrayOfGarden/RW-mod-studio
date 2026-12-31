// Studio Events, part 30: TURRETS, FURTHER (round V) - thingClass Building_StudioTurret (a Building_TurretGun of the game)
// and ModExtension_StudioTurret:
//  - what it shoots at (friend-or-foe): enemies (the game's way), enemies but not animals, only people, only mechanoids,
//    only animals, only insects, enemies and wild animals in the home area (a hunting turret), hold fire - a button
//    on the turret picks one of the modes you allow;
//  - overheating: each burst heats it, it cools by itself; too hot, it stops until it cools (and can warm the room);
//  - bars drawn on the turret: its fuel / ammo and its heat;
//  - where it can hit: when selected, the cells it can really shoot (line of sight, roofs for shells over walls) are
//    outlined, with the closest it can shoot.
// CompProperties_StudioUpgrade on any building: an "Upgrade to …" button places the better building over it (both share a
// replace tag, so your people build it in place; an upgrade kit can be part of its cost).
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
    public enum TurretMode { Enemies, EnemiesNotAnimals, OnlyPeople, OnlyMechs, OnlyAnimals, OnlyInsects, HuntWild, HoldFire }

    public class ModExtension_StudioTurret : DefModExtension
    {
        public List<TurretMode> modes;        // the modes the player can pick (empty: all)
        public TurretMode mode = TurretMode.Enemies;
        public float heatPerBurst = 0f;       // 0 = never overheats
        public float maxHeat = 100f;
        public float coolPerSecond = 5f;
        public float resumeAt = 0.4f;         // starts again when cooled to this part of maxHeat
        public float heatToRoom = 0f;         // heat pushed into the room per burst
        public bool showBars = true;
        public bool showSight = true;
    }

    [StaticConstructorOnStartup]
    public class Building_StudioTurret : Building_TurretGun
    {
        public TurretMode mode; bool modeSet; public float heat; public bool overheated;
        ModExtension_StudioTurret x;
        public ModExtension_StudioTurret X => x ??= def.GetModExtension<ModExtension_StudioTurret>() ?? new ModExtension_StudioTurret();
        List<IntVec3> sight; int sightAt = -9999;

        public override void SpawnSetup(Map map, bool respawningAfterLoad) { base.SpawnSetup(map, respawningAfterLoad); if (!modeSet) { modeSet = true; mode = X.mode; } }
        public override void ExposeData()
        {
            base.ExposeData();
            Scribe_Values.Look(ref mode, "studioMode"); Scribe_Values.Look(ref modeSet, "studioModeSet");
            Scribe_Values.Look(ref heat, "studioHeat"); Scribe_Values.Look(ref overheated, "studioOverheated");
        }

        // ---- what it shoots at ----
        public override LocalTargetInfo TryFindNewTarget()
        {
            if (mode == TurretMode.HoldFire) return LocalTargetInfo.Invalid;
            if (mode == TurretMode.Enemies) return base.TryFindNewTarget();
            if (mode == TurretMode.HuntWild) { var t = base.TryFindNewTarget(); if (t.IsValid) return t; }
            var verb = AttackVerb; if (verb == null) return LocalTargetInfo.Invalid;
            bool overhead = verb.ProjectileFliesOverhead();
            Pawn best = null; float bestD = float.MaxValue;
            foreach (var p in Map.mapPawns.AllPawnsSpawned)
            {
                if (p.Dead || p.Downed || !Fits(p)) continue;
                if (overhead && Map.roofGrid.RoofAt(p.Position) is RoofDef r && r.isThickRoof) continue;
                float d = p.Position.DistanceToSquared(Position);
                if (d >= bestD || !verb.CanHitTarget(p)) continue;
                best = p; bestD = d;
            }
            return best != null ? (LocalTargetInfo)best : LocalTargetInfo.Invalid;
        }
        bool Fits(Pawn p)
        {
            bool hostile = p.HostileTo(this);
            switch (mode)
            {
                case TurretMode.EnemiesNotAnimals: return hostile && !p.RaceProps.Animal;
                case TurretMode.OnlyPeople: return hostile && p.RaceProps.Humanlike;
                case TurretMode.OnlyMechs: return hostile && p.RaceProps.IsMechanoid;
                case TurretMode.OnlyAnimals: return hostile && p.RaceProps.Animal;
                case TurretMode.OnlyInsects: return hostile && p.RaceProps.FleshType == FleshTypeDefOf.Insectoid;
                case TurretMode.HuntWild: return p.RaceProps.Animal && p.Faction == null && !p.InMentalState && Map.areaManager.Home[p.Position];
            }
            return hostile;
        }

        // ---- overheating ----
        protected override void BeginBurst()
        {
            if (overheated) { burstCooldownTicksLeft = Mathf.Max(burstCooldownTicksLeft, 30); return; }
            base.BeginBurst();
            if (X.heatPerBurst > 0f)
            {
                heat += X.heatPerBurst;
                if (X.heatToRoom > 0f) GenTemperature.PushHeat(Position, Map, X.heatToRoom);
                if (heat >= X.maxHeat) { overheated = true; if (Faction == Faction.OfPlayer) MoteMaker.ThrowText(DrawPos, Map, "Overheated", Color.red, 3f); if (Prefs.DevMode && SelfTest.On) StudioTurretTest.overheats++; }
            }
        }
        protected override void Tick()
        {
            base.Tick();
            if (heat > 0f) { heat = Mathf.Max(0f, heat - X.coolPerSecond / 60f); if (overheated && heat <= X.maxHeat * X.resumeAt) overheated = false; }
            if (Prefs.DevMode && SelfTest.On && this.IsHashIntervalTick(250)) StudioTurretTest.Seen(this);
        }

        // ---- bars and markers ----
        static readonly Material FuelMat = SolidColorMaterials.SimpleSolidColorMaterial(new Color(0.9f, 0.75f, 0.2f));
        static readonly Material HeatMat = SolidColorMaterials.SimpleSolidColorMaterial(new Color(1f, 0.45f, 0.1f));
        static readonly Material HotMat = SolidColorMaterials.SimpleSolidColorMaterial(new Color(1f, 0.1f, 0.1f));
        static readonly Material EmptyMat = SolidColorMaterials.SimpleSolidColorMaterial(new Color(0.15f, 0.15f, 0.15f, 0.7f));
        protected override void DrawAt(Vector3 drawLoc, bool flip = false)
        {
            base.DrawAt(drawLoc, flip);
            if (!X.showBars) return;
            float y = -def.size.z / 2f - 0.05f;
            var fuel = GetComp<CompRefuelable>();
            if (fuel != null) Bar(drawLoc + new Vector3(0f, 0f, y), fuel.FuelPercentOfMax, FuelMat);
            if (X.heatPerBurst > 0f) Bar(drawLoc + new Vector3(0f, 0f, y - 0.14f), heat / Mathf.Max(1f, X.maxHeat), overheated ? HotMat : HeatMat);
        }
        void Bar(Vector3 at, float fill, Material m)
        {
            at.y = AltitudeLayer.MetaOverlays.AltitudeFor();
            GenDraw.DrawFillableBar(new GenDraw.FillableBarRequest { center = at, size = new Vector2(Mathf.Max(0.8f, def.size.x * 0.8f), 0.1f), fillPercent = Mathf.Clamp01(fill), filledMat = m, unfilledMat = EmptyMat, margin = 0.02f, rotation = Rot4.North });
        }
        public override void DrawExtraSelectionOverlays()
        {
            base.DrawExtraSelectionOverlays();
            if (!X.showSight || AttackVerb == null) return;
            if (sight == null || Find.TickManager.TicksGame - sightAt > 120)
            {
                sightAt = Find.TickManager.TicksGame;
                var verb = AttackVerb; float range = verb.EffectiveRange, min = verb.verbProps.EffectiveMinRange(true);
                bool overhead = verb.ProjectileFliesOverhead();
                sight = GenRadial.RadialCellsAround(Position, Mathf.Min(range, GenRadial.MaxRadialPatternRadius - 1f), true)
                    .Where(c => c.InBounds(Map) && c.DistanceTo(Position) >= min && (overhead ? !(Map.roofGrid.RoofAt(c)?.isThickRoof ?? false) : GenSight.LineOfSight(Position, c, Map, true))).ToList();
            }
            GenDraw.DrawFieldEdges(sight, new Color(0.3f, 1f, 0.4f, 0.6f));
        }
        public override string GetInspectString()
        {
            var s = base.GetInspectString();
            var extra = "Shoots at: " + ModeLabel(mode);
            if (X.heatPerBurst > 0f) extra += "\nHeat: " + (heat / Mathf.Max(1f, X.maxHeat)).ToStringPercent() + (overheated ? " - overheated, cooling down" : "");
            return s.NullOrEmpty() ? extra : s + "\n" + extra;
        }
        public static string ModeLabel(TurretMode m)
        {
            switch (m)
            {
                case TurretMode.EnemiesNotAnimals: return "enemies, not animals";
                case TurretMode.OnlyPeople: return "only people";
                case TurretMode.OnlyMechs: return "only mechanoids";
                case TurretMode.OnlyAnimals: return "only animals";
                case TurretMode.OnlyInsects: return "only insects";
                case TurretMode.HuntWild: return "enemies and wild animals at home";
                case TurretMode.HoldFire: return "nothing (hold fire)";
            }
            return "enemies";
        }
        public override IEnumerable<Gizmo> GetGizmos()
        {
            foreach (var g in base.GetGizmos()) yield return g;
            if (Faction != Faction.OfPlayer) yield break;
            var allowed = X.modes != null && X.modes.Count > 0 ? X.modes : Enum.GetValues(typeof(TurretMode)).Cast<TurretMode>().ToList();
            if (allowed.Count > 1)
                yield return new Command_Action
                {
                    defaultLabel = "Shoots at: " + ModeLabel(mode), defaultDesc = "Choose who this turret shoots at.", icon = def.uiIcon ?? BaseContent.BadTex,
                    action = () => Find.WindowStack.Add(new FloatMenu(allowed.Select(m => new FloatMenuOption(ModeLabel(m).CapitalizeFirst(), () => { mode = m; currentTargetInt = LocalTargetInfo.Invalid; })).ToList()))
                };
        }
    }

    // ---- upgrades: a better building placed over this one ----
    public class CompProperties_StudioUpgrade : CompProperties
    {
        public ThingDef into;
        [MustTranslate] public string label = "Upgrade to {0}";
        public string iconPath;
        public CompProperties_StudioUpgrade() { compClass = typeof(CompStudioUpgrade); }
    }
    public class CompStudioUpgrade : ThingComp
    {
        public CompProperties_StudioUpgrade Props => (CompProperties_StudioUpgrade)props;
        public bool Place()
        {
            var d = Props.into; var map = parent.Map;
            if (d == null || map == null) return false;
            var stuff = d.MadeFromStuff ? (parent.Stuff != null && d.stuffCategories != null && parent.Stuff.stuffProps.CanMake(d) ? parent.Stuff : GenStuff.DefaultStuffFor(d)) : null;
            var ok = GenConstruct.CanPlaceBlueprintAt(d, parent.Position, parent.Rotation, map, false, null, null, stuff);
            if (!ok.Accepted) { Messages.Message(ok.Reason, parent, MessageTypeDefOf.RejectInput, false); return false; }
            GenConstruct.PlaceBlueprintForBuild(d, parent.Position, map, parent.Rotation, Faction.OfPlayer, stuff);
            if (Prefs.DevMode && SelfTest.On) StudioTurretTest.upgrades++;
            return true;
        }
        public override IEnumerable<Gizmo> CompGetGizmosExtra()
        {
            if (parent.Faction != Faction.OfPlayer || Props.into == null) yield break;
            var c = new Command_Action
            {
                defaultLabel = Props.label.Replace("{0}", Props.into.label), defaultDesc = Props.into.description,
                icon = Props.iconPath.NullOrEmpty() ? Props.into.uiIcon ?? BaseContent.BadTex : ContentFinder<Texture2D>.Get(Props.iconPath, false) ?? BaseContent.BadTex,
                action = () => Place()
            };
            if (!Props.into.IsResearchFinished) c.Disable("needs research");
            if (parent.Map != null && parent.Position.GetThingList(parent.Map).Any(t => t is Blueprint || t is Frame)) c.Disable("already placed");
            yield return c;
        }
    }
}
